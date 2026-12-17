// 역추적 진행 (PRD 3.1 2~5단계, D1~D3, 10.7)
//
// 정복 큐 → (항목마다) 계단 하강 체크 → 학습 계획의 노드를 아래 계단부터 4스텝 학습 → 다음 항목
// 모든 함수는 ProgressData를 받아 새 ProgressData를 돌려주는 순수 함수다.

import type { PrerequisiteNode, Unit } from '../types/curriculum';
import {
  createEmptyNodeProgress,
  createEmptyUnitRecord,
  type NodeProgress,
  type ProgressData,
  type RemediationSession,
} from '../types/progress';
import { isNodeMastered } from './diagnostic';
import { curriculumOrder, nextCheckNode, recordCheck, startDescent, type QueueEntry } from './remediation';

export type FlowEvent =
  | { type: 'checkPassed'; nodeId: string }
  | { type: 'descended'; step: number }
  | { type: 'nodeMastered'; nodeId: string; step: number }
  | { type: 'entryDone'; nodeId: string }
  | { type: 'allDone' };

export interface FlowResult {
  progress: ProgressData;
  events: FlowEvent[];
}

/** 노드가 단원 선수 계열의 몇 계단에 있는지 */
export function stepOfNode(unit: Unit, nodeId: string): 1 | 2 | 3 {
  return unit.prerequisiteChain.find((s) => s.nodeIds.includes(nodeId))?.step ?? 1;
}

export function currentNodeId(s: RemediationSession): string | null {
  return s.descent.done ? (s.descent.learnPlan[s.learnIndex] ?? null) : nextCheckNode(s.descent);
}

export function currentPhase(s: RemediationSession): 'check' | 'learn' {
  return s.descent.done ? 'learn' : 'check';
}

function now(): string {
  return new Date().toISOString();
}

function withSession(p: ProgressData, s: RemediationSession | undefined): ProgressData {
  const { activeSession: _old, ...rest } = p;
  return s ? { ...rest, activeSession: s } : rest;
}

function nodeProgressOf(p: ProgressData, id: string): NodeProgress {
  return p.nodeProgress[id] ?? createEmptyNodeProgress();
}

function setNodeProgress(p: ProgressData, id: string, patch: Partial<NodeProgress>): ProgressData {
  return { ...p, nodeProgress: { ...p.nodeProgress, [id]: { ...nodeProgressOf(p, id), ...patch } } };
}

/**
 * 큐의 다음 항목으로 세션을 연다. 이미 정복한 노드나 체크가 필요 없는 항목은 건너뛴다.
 * 큐가 비면 세션을 닫고 allDone 이벤트를 낸다.
 */
function openNextEntry(unit: Unit, p: ProgressData, events: FlowEvent[]): FlowResult {
  let progress = p;
  for (;;) {
    const record = progress.unitRecords[unit.id] ?? createEmptyUnitRecord();
    const queue = record.activeRemediationQueue.filter((id) => !isNodeMastered(progress, id));
    if (queue.length !== record.activeRemediationQueue.length) {
      progress = { ...progress, unitRecords: { ...progress.unitRecords, [unit.id]: { ...record, activeRemediationQueue: queue } } };
    }
    const head = queue[0];
    if (!head) {
      return { progress: withSession(progress, undefined), events: [...events, { type: 'allDone' }] };
    }
    const entry: QueueEntry = { nodeId: head, step: stepOfNode(unit, head) };
    const descent = startDescent(entry, (id) => isNodeMastered(progress, id));
    const session: RemediationSession = {
      kind: 'remediation',
      unitId: unit.id,
      entryNodeId: head,
      descent,
      learnIndex: 0,
      updatedAt: now(),
    };
    if (!descent.done || descent.learnPlan.length > 0) return { progress: withSession(progress, session), events };
    progress = removeFromQueue(unit, progress, head);
    events = [...events, { type: 'entryDone', nodeId: head }];
  }
}

function removeFromQueue(unit: Unit, p: ProgressData, nodeId: string): ProgressData {
  const record = p.unitRecords[unit.id] ?? createEmptyUnitRecord();
  return {
    ...p,
    unitRecords: {
      ...p.unitRecords,
      [unit.id]: { ...record, activeRemediationQueue: record.activeRemediationQueue.filter((id) => id !== nodeId) },
    },
  };
}

/** 결과 화면의 '선수학습 시작' (진행 중인 세션이 이 단원 것이면 그대로 이어 간다) */
export function beginRemediation(unit: Unit, p: ProgressData): FlowResult {
  if (p.activeSession?.kind === 'remediation' && p.activeSession.unitId === unit.id) return { progress: p, events: [] };
  const record = p.unitRecords[unit.id] ?? createEmptyUnitRecord();
  const base: ProgressData = {
    ...withSession(p, undefined),
    unitRecords: { ...p.unitRecords, [unit.id]: { ...record, remediationSkipped: false } },
  };
  return openNextEntry(unit, base, []);
}

/** 계단 체크(2문항) 결과 반영 */
export function submitCheck(unit: Unit, p: ProgressData, nodeId: string, passed: boolean, seenCheckIds: string[]): FlowResult {
  const s = p.activeSession;
  if (s?.kind !== 'remediation') throw new Error('진행 중인 역추적이 없습니다.');
  let progress = setNodeProgress(p, nodeId, { seenCheckIds });
  if (passed) {
    const record = progress.unitRecords[unit.id] ?? createEmptyUnitRecord();
    const passedNodes = record.checkPassedNodes ?? [];
    if (!passedNodes.includes(nodeId)) {
      progress = {
        ...progress,
        unitRecords: { ...progress.unitRecords, [unit.id]: { ...record, checkPassedNodes: [...passedNodes, nodeId] } },
      };
    }
  }
  const before = s.descent.currentStep;
  const descent = recordCheck(s.descent, unit, nodeId, passed, (id) => isNodeMastered(progress, id));
  const events: FlowEvent[] = [];
  if (passed) events.push({ type: 'checkPassed', nodeId });
  if (!descent.done && descent.currentStep > before) events.push({ type: 'descended', step: descent.currentStep });

  const session: RemediationSession = { ...s, descent, learnIndex: 0, updatedAt: now() };
  progress = withSession(progress, session);
  if (descent.done && descent.learnPlan.length === 0) {
    // 시작 노드 체크를 통과: 이 항목은 보완할 것이 없다
    progress = removeFromQueue(unit, progress, s.entryNodeId);
    return openNextEntry(unit, progress, [...events, { type: 'entryDone', nodeId: s.entryNodeId }]);
  }
  return { progress, events };
}

/** 4스텝 중 현재 스텝 저장 (중단 후 재개용) */
export function setLearningStep(p: ProgressData, nodeId: string, step: 1 | 2 | 3 | 4): ProgressData {
  const s = p.activeSession;
  const withStep = setNodeProgress(p, nodeId, { currentStep: step });
  return s?.kind === 'remediation' ? withSession(withStep, { ...s, updatedAt: now() }) : withStep;
}

export function addPracticeSolved(p: ProgressData, nodeId: string): ProgressData {
  return setNodeProgress(p, nodeId, { practiceSolvedCount: nodeProgressOf(p, nodeId).practiceSolvedCount + 1 });
}

export function setSeenQuizIds(p: ProgressData, nodeId: string, seenQuizIds: string[]): ProgressData {
  return setNodeProgress(p, nodeId, { seenQuizIds });
}

/** 확인 퀴즈 통과: 노드 정복 → 다음 학습 노드 → 항목 끝나면 큐에서 빼고 다음 항목 */
export function completeNode(unit: Unit, p: ProgressData, nodeId: string): FlowResult {
  const s = p.activeSession;
  if (s?.kind !== 'remediation' || currentPhase(s) !== 'learn' || currentNodeId(s) !== nodeId) {
    throw new Error(`지금 학습 중인 노드가 아닙니다: ${nodeId}`);
  }

  let progress = setNodeProgress(p, nodeId, { isMastered: true, currentStep: 1 });
  const record = progress.unitRecords[unit.id] ?? createEmptyUnitRecord();
  if (!record.masteredNodes.includes(nodeId)) {
    progress = {
      ...progress,
      unitRecords: { ...progress.unitRecords, [unit.id]: { ...record, masteredNodes: [...record.masteredNodes, nodeId] } },
    };
  }
  const events: FlowEvent[] = [{ type: 'nodeMastered', nodeId, step: stepOfNode(unit, nodeId) }];

  const learnIndex = s.learnIndex + 1;
  if (learnIndex < s.descent.learnPlan.length) {
    return { progress: withSession(progress, { ...s, learnIndex, updatedAt: now() }), events };
  }
  progress = removeFromQueue(unit, progress, s.entryNodeId);
  return openNextEntry(unit, progress, [...events, { type: 'entryDone', nodeId: s.entryNodeId }]);
}

/** 맵 표시용: 이 단원 계열에서 정복한 노드 수 / 전체 보완 대상 수 */
export function remediationProgress(unit: Unit, p: ProgressData): { done: number; total: number } {
  const record = p.unitRecords[unit.id];
  const done = record?.masteredNodes.length ?? 0;
  const s = p.activeSession;
  const planned = new Set<string>(record?.activeRemediationQueue ?? []);
  if (s?.kind === 'remediation' && s.unitId === unit.id) s.descent.learnPlan.forEach((id) => planned.add(id));
  record?.masteredNodes.forEach((id) => planned.delete(id));
  return { done, total: done + planned.size };
}

/** 계단 맵 정렬용 */
export function sortNodes(ids: string[], nodes: Readonly<Record<string, PrerequisiteNode>>): string[] {
  return [...ids].sort((a, b) => curriculumOrder(nodes[a]!, nodes[b]!));
}
