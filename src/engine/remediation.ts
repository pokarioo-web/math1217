// 진단 판정 · 정복 큐 · 계단 하강 로직 (PRD 3.1, 3.2, D1~D3, 10.2, 10.7)

import type { DiagnosticQuestion, PrerequisiteNode, Unit } from '../types/curriculum';
import { createEmptyUnitRecord, type UnitRecord } from '../types/progress';

export const PASS_SCORE = 8;
export const FULL_SCORE = 10;

export type DiagnosticVerdict = 'mastered' | 'passed' | 'failed';

export function judgeDiagnostic(score: number): DiagnosticVerdict {
  if (score >= FULL_SCORE) return 'mastered';
  if (score >= PASS_SCORE) return 'passed';
  return 'failed';
}

/** D1: 미통과(7점 이하)만 역추적이 필수, 8~9점은 건너뛸 수 있다 */
export function canSkipRemediation(score: number): boolean {
  return judgeDiagnostic(score) === 'passed';
}

// ───────────────────────── 정복 큐 ─────────────────────────

export interface QueueEntry {
  nodeId: string;
  /** 이 노드가 놓인 계단 (하강 시작점) */
  step: 1 | 2 | 3;
}

export function curriculumOrder(a: PrerequisiteNode, b: PrerequisiteNode): number {
  return a.grade - b.grade || a.semester - b.semester || a.catalogOrder - b.catalogOrder;
}

export type QueueOrder = 'mostWrong' | 'lowGrade';

/**
 * 정복 큐 순서를 바꾼다 (D10).
 * mostWrong: 틀린 문항 많은 노드 먼저(같으면 교육과정 순), lowGrade: 낮은 학년·학기부터 교육과정 순.
 */
export function orderQueue(
  queue: readonly string[],
  order: QueueOrder,
  nodes: Readonly<Record<string, PrerequisiteNode>>,
  wrongCount: (nodeId: string) => number,
): string[] {
  const byCurriculum = (a: string, b: string) => {
    const na = nodes[a];
    const nb = nodes[b];
    return na && nb ? curriculumOrder(na, nb) : 0;
  };
  return [...queue].sort((a, b) =>
    order === 'lowGrade' ? byCurriculum(a, b) : wrongCount(b) - wrongCount(a) || byCurriculum(a, b),
  );
}

/** 선수 노드별로 틀린 진단 문항 수 */
export function countWrongByNode(wrongQuestions: readonly DiagnosticQuestion[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const q of wrongQuestions) counts.set(q.targetNodeId, (counts.get(q.targetNodeId) ?? 0) + 1);
  return counts;
}

/**
 * 틀린 문항들의 targetNodeId를 모아 정복 큐를 만든다. 이미 정복한 노드는 뺀다 (D2).
 * 정렬: 틀린 문항이 많은 노드 먼저 (D7), 같으면 교육과정 앞 단원 먼저.
 */
export function buildRemediationQueue(
  wrongQuestions: readonly DiagnosticQuestion[],
  nodes: Readonly<Record<string, PrerequisiteNode>>,
  isMastered: (nodeId: string) => boolean,
): QueueEntry[] {
  const byNode = new Map<string, QueueEntry>();
  for (const q of wrongQuestions) {
    if (isMastered(q.targetNodeId)) continue;
    if (!nodes[q.targetNodeId]) throw new Error(`문항 ${q.qid}의 노드 ${q.targetNodeId}가 없습니다.`);
    const prev = byNode.get(q.targetNodeId);
    if (!prev || q.targetStep < prev.step) byNode.set(q.targetNodeId, { nodeId: q.targetNodeId, step: q.targetStep });
  }
  const counts = countWrongByNode(wrongQuestions);
  return [...byNode.values()].sort(
    (x, y) =>
      (counts.get(y.nodeId) ?? 0) - (counts.get(x.nodeId) ?? 0) || curriculumOrder(nodes[x.nodeId]!, nodes[y.nodeId]!),
  );
}

// ───────────────────────── 계단 하강 ─────────────────────────

export interface DescentState {
  entry: QueueEntry;
  /** 지금 체크 중인 계단 */
  currentStep: number;
  /** 현재 계단에서 아직 체크하지 않은 노드 */
  pending: string[];
  /** 계단별로 체크를 틀린 노드 */
  failedByStep: Record<number, string[]>;
  done: boolean;
  /** done일 때 4스텝 학습할 노드 순서 (아래 계단부터) */
  learnPlan: string[];
}

function chainNodes(unit: Unit, step: number): string[] {
  return unit.prerequisiteChain.find((s) => s.step === step)?.nodeIds ?? [];
}

function finish(state: DescentState): DescentState {
  const steps = Object.keys(state.failedByStep)
    .map(Number)
    .sort((a, b) => b - a); // 아래 계단부터 위로 (D3)
  return { ...state, pending: [], done: true, learnPlan: steps.flatMap((s) => state.failedByStep[s] ?? []) };
}

/** 큐 항목 하나의 하강을 시작한다. 시작 노드를 이미 정복했다면 바로 끝난다. */
export function startDescent(entry: QueueEntry, isMastered: (nodeId: string) => boolean): DescentState {
  const state: DescentState = {
    entry,
    currentStep: entry.step,
    pending: isMastered(entry.nodeId) ? [] : [entry.nodeId],
    failedByStep: {},
    done: false,
    learnPlan: [],
  };
  return state.pending.length === 0 ? finish(state) : state;
}

export function nextCheckNode(state: DescentState): string | null {
  return state.done ? null : (state.pending[0] ?? null);
}

/**
 * 노드 하나의 체크(2문항) 결과를 반영한다.
 * - 계단의 모든 노드를 통과하면 하강을 멈춘다.
 * - 하나라도 틀리면 다음 아래 계단으로 내려간다 (최대 3계단).
 */
export function recordCheck(
  state: DescentState,
  unit: Unit,
  nodeId: string,
  passed: boolean,
  isMastered: (nodeId: string) => boolean,
): DescentState {
  if (state.done || !state.pending.includes(nodeId)) throw new Error(`지금 체크할 노드가 아닙니다: ${nodeId}`);

  const failedByStep = { ...state.failedByStep };
  if (!passed) failedByStep[state.currentStep] = [...(failedByStep[state.currentStep] ?? []), nodeId];
  const next: DescentState = { ...state, failedByStep, pending: state.pending.filter((id) => id !== nodeId) };
  if (next.pending.length > 0) return next;

  const failedHere = (failedByStep[state.currentStep] ?? []).length > 0;
  if (!failedHere || state.currentStep >= 3) return finish(next);

  // 아래 계단으로: 정복한 노드는 통과로 본다
  for (let step = state.currentStep + 1; step <= 3; step++) {
    const below = chainNodes(unit, step);
    if (below.length === 0) break;
    const toCheck = below.filter((id) => !isMastered(id));
    if (toCheck.length === 0) break;
    return { ...next, currentStep: step, pending: toCheck };
  }
  return finish(next);
}

// ───────────────────────── 단원 기록 ─────────────────────────

export type UnitStatus = 'notStarted' | 'remediating' | 'passedPending' | 'passed' | 'mastered';

/** 홈 카드 상태 (10.2) */
export function unitStatus(r: UnitRecord | undefined): UnitStatus {
  if (!r || r.attempts === 0) return 'notStarted';
  if (r.fullyMastered) return 'mastered';
  const score = r.lastScore ?? 0;
  if (score < PASS_SCORE) return 'remediating';
  if (r.activeRemediationQueue.length === 0) return 'passed';
  return r.remediationSkipped ? 'passedPending' : 'remediating';
}

/** 진단 결과를 단원 기록에 반영한다 */
export function applyDiagnosticResult(
  prev: UnitRecord | undefined,
  score: number,
  nextSeenIds: string[],
  queue: readonly QueueEntry[],
): UnitRecord {
  const r = prev ?? createEmptyUnitRecord();
  const verdict = judgeDiagnostic(score);
  return {
    ...r,
    attempts: r.attempts + 1,
    lastScore: score,
    bestScore: Math.max(r.bestScore ?? 0, score),
    passed: r.passed || verdict !== 'failed',
    fullyMastered: r.fullyMastered || verdict === 'mastered',
    seenQuestionIds: nextSeenIds,
    activeRemediationQueue: queue.map((e) => e.nodeId),
    remediationSkipped: false,
    checkPassedNodes: [],
  };
}

/**
 * 화면에 보이는 계단 번호 (D11): 가장 낮은 학년 쪽이 1계단.
 * 내부 step은 현재 단원에서 가까운 쪽이 1이므로 뒤집어 보여 준다.
 */
export function displayStep(unit: Unit, step: number): number {
  return unit.prerequisiteChain.length - step + 1;
}

/** 미통과 단원은 정복 큐를 모두 끝내야 재응시할 수 있다 (10.7) */
export function canRetake(r: UnitRecord | undefined): boolean {
  if (!r || r.attempts === 0) return true;
  if ((r.lastScore ?? 0) >= PASS_SCORE) return true;
  return r.activeRemediationQueue.length === 0;
}

/** 단원을 완전 정복하면 그 단원에 대응하는 선수 노드도 정복 처리한다 (10.2) */
export function nodesLinkedToUnit(unitId: string, nodes: Readonly<Record<string, PrerequisiteNode>>): string[] {
  return Object.values(nodes)
    .filter((n) => n.linkedUnitId === unitId)
    .map((n) => n.id);
}
