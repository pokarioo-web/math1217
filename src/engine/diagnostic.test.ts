import { describe, expect, it } from 'vitest';
import { PREREQUISITE_NODES } from '../data/nodes';
import unit from '../data/units/u6-1-1';
import { createEmptyProgress, type ProgressData } from '../types/progress';
import { finishDiagnostic, gradeAttempt, skipRemediation, startDiagnostic } from './diagnostic';
import { seededRng } from './random';

const correctOf = (qid: string) => unit.diagnosticQuestions.find((q) => q.qid === qid)!.correctAnswer;

function answerAll(qids: string[], wrong: string[] = []): Record<string, string> {
  return Object.fromEntries(qids.map((id) => [id, wrong.includes(id) ? '999' : correctOf(id)]));
}

describe('진단평가 흐름', () => {
  it('10문항으로 시작하고 완료 전에는 본 문항 기록을 바꾸지 않는다', () => {
    const p = createEmptyProgress();
    const s = startDiagnostic(unit, p, seededRng(1));
    expect(s.questionIds).toHaveLength(10);
    expect(s.nextSeenIds).toHaveLength(10);
    expect(p.unitRecords).toEqual({});
  });

  it('형식 오류·빈칸 답은 오답으로 센다 (결과 확인 시점)', () => {
    const s = startDiagnostic(unit, createEmptyProgress(), seededRng(2));
    const r = gradeAttempt(unit, s.questionIds, {});
    expect(r.score).toBe(0);
    expect(r.verdict).toBe('failed');
  });

  it('10/10이면 완전 정복, 단원 노드도 정복 처리, 진행 중 세션은 지운다', () => {
    const p0 = createEmptyProgress();
    const s = startDiagnostic(unit, p0, seededRng(3));
    const p1: ProgressData = { ...p0, activeSession: { ...s, answers: answerAll(s.questionIds) } };
    const { progress, result } = finishDiagnostic(unit, PREREQUISITE_NODES, p1, p1.activeSession as typeof s);
    expect(result.score).toBe(10);
    expect(result.verdict).toBe('mastered');
    expect(progress.unitRecords['6-1-1']?.fullyMastered).toBe(true);
    expect(progress.unitRecords['6-1-1']?.activeRemediationQueue).toEqual([]);
    expect(progress.nodeProgress['6-1-1']?.isMastered).toBe(true);
    expect(progress.activeSession).toBeUndefined();
    expect(progress.unitRecords['6-1-1']?.seenQuestionIds).toEqual(s.nextSeenIds);
  });

  it('D7: 많이 틀린 노드부터 큐에 넣는다 (같으면 4학년 → 5-1 → 5-2)', () => {
    const p0 = createEmptyProgress();
    const s = startDiagnostic(unit, p0, seededRng(4));
    const qs = s.questionIds.map((id) => unit.diagnosticQuestions.find((q) => q.qid === id)!);
    const wrongIds = qs.map((q) => q.qid); // 전부 틀림
    const { progress, result } = finishDiagnostic(unit, PREREQUISITE_NODES, p0, {
      ...s,
      answers: answerAll(s.questionIds, wrongIds),
    });
    expect(result.score).toBe(0);
    const queue = progress.unitRecords['6-1-1']!.activeRemediationQueue;
    const count = (id: string) => qs.filter((q) => q.targetNodeId === id).length;
    const curriculum = ['n-4-frac-as-quotient', '5-1-4', '5-2-2'];
    const expected = curriculum
      .filter((id) => count(id) > 0)
      .sort((a, b) => count(b) - count(a) || curriculum.indexOf(a) - curriculum.indexOf(b));
    expect(queue).toEqual(expected);
  });

  it('8~9점은 역추적을 미룰 수 있다', () => {
    const p0 = createEmptyProgress();
    const s = startDiagnostic(unit, p0, seededRng(5));
    const { progress, result } = finishDiagnostic(unit, PREREQUISITE_NODES, p0, {
      ...s,
      answers: answerAll(s.questionIds, [s.questionIds[0]!]),
    });
    expect(result.verdict).toBe('passed');
    expect(skipRemediation(progress, '6-1-1').unitRecords['6-1-1']?.remediationSkipped).toBe(true);
  });

  it('재응시 때는 직전 문항을 빼고 출제한다', () => {
    const p0 = createEmptyProgress();
    const s1 = startDiagnostic(unit, p0, seededRng(6));
    const { progress } = finishDiagnostic(unit, PREREQUISITE_NODES, p0, { ...s1, answers: answerAll(s1.questionIds) });
    const s2 = startDiagnostic(unit, progress, seededRng(7));
    expect(s2.questionIds.filter((id) => s1.questionIds.includes(id))).toEqual([]);
  });
});
