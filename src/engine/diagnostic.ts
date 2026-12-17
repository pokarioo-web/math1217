// 진단평가 시작·채점·완료 처리 (PRD 3.1, 3.2)

import type { DiagnosticQuestion, PrerequisiteNode, Unit } from '../types/curriculum';
import {
  createEmptyNodeProgress,
  createEmptyUnitRecord,
  type AttemptRecord,
  type DiagnosticSession,
  type ProgressData,
} from '../types/progress';
import { grade, type GradeResult } from './grade';
import { defaultRng, type Rng } from './random';
import {
  applyDiagnosticResult,
  buildRemediationQueue,
  judgeDiagnostic,
  nodesLinkedToUnit,
  type DiagnosticVerdict,
} from './remediation';
import { selectDiagnostic } from './selector';

export interface GradedItem {
  question: DiagnosticQuestion;
  answer: string;
  result: GradeResult;
}

export interface AttemptResult {
  unitId: string;
  score: number;
  total: number;
  verdict: DiagnosticVerdict;
  items: GradedItem[];
}

export function isNodeMastered(progress: ProgressData, nodeId: string): boolean {
  return progress.nodeProgress[nodeId]?.isMastered === true;
}

export function startDiagnostic(
  unit: Unit,
  progress: ProgressData,
  rng: Rng = defaultRng,
  now: Date = new Date(),
): DiagnosticSession {
  const seen = progress.unitRecords[unit.id]?.seenQuestionIds ?? [];
  const sel = selectDiagnostic(unit.diagnosticQuestions, seen, rng);
  return {
    kind: 'diagnostic',
    unitId: unit.id,
    questionIds: sel.questions.map((q) => q.qid),
    answers: {},
    currentIndex: 0,
    nextSeenIds: sel.nextSeenIds,
    updatedAt: now.toISOString(),
  };
}

export function gradeAttempt(unit: Unit, questionIds: readonly string[], answers: Readonly<Record<string, string>>): AttemptResult {
  const byId = new Map(unit.diagnosticQuestions.map((q) => [q.qid, q]));
  const items = questionIds.map((qid): GradedItem => {
    const question = byId.get(qid);
    if (!question) throw new Error(`문항을 찾을 수 없습니다: ${qid}`);
    const answer = answers[qid] ?? '';
    return { question, answer, result: grade(question, answer) };
  });
  const score = items.filter((i) => i.result.status === 'correct').length;
  return { unitId: unit.id, score, total: items.length, verdict: judgeDiagnostic(score), items };
}

/** 진단을 마치고 기록을 갱신한다. 새 ProgressData와 채점 결과를 돌려준다. */
export function finishDiagnostic(
  unit: Unit,
  nodes: Readonly<Record<string, PrerequisiteNode>>,
  progress: ProgressData,
  session: DiagnosticSession,
  now: Date = new Date(),
): { progress: ProgressData; result: AttemptResult } {
  const result = gradeAttempt(unit, session.questionIds, session.answers);
  const wrong = result.items.filter((i) => i.result.status !== 'correct').map((i) => i.question);
  const queue = buildRemediationQueue(wrong, nodes, (id) => isNodeMastered(progress, id));

  const attempt: AttemptRecord = {
    questionIds: session.questionIds,
    answers: session.answers,
    finishedAt: now.toISOString(),
  };
  const record = {
    ...applyDiagnosticResult(progress.unitRecords[unit.id], result.score, session.nextSeenIds, queue),
    lastAttempt: attempt,
  };

  const nodeProgress = { ...progress.nodeProgress };
  if (result.verdict === 'mastered') {
    // 10.2: 단원을 완전 정복하면 대응 선수 노드도 정복
    for (const id of nodesLinkedToUnit(unit.id, nodes)) {
      nodeProgress[id] = { ...(nodeProgress[id] ?? createEmptyNodeProgress()), isMastered: true };
    }
  }

  const { activeSession: _done, ...rest } = progress;
  return {
    progress: { ...rest, unitRecords: { ...progress.unitRecords, [unit.id]: record }, nodeProgress },
    result,
  };
}

/** D1: 8~9점 학생이 역추적을 나중으로 미룬다 */
export function skipRemediation(progress: ProgressData, unitId: string): ProgressData {
  const r = progress.unitRecords[unitId] ?? createEmptyUnitRecord();
  return { ...progress, unitRecords: { ...progress.unitRecords, [unitId]: { ...r, remediationSkipped: true } } };
}
