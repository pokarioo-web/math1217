import { describe, expect, it } from 'vitest';
import { PREREQUISITE_NODES } from '../data/nodes';
import unit from '../data/units/u6-1-1';
import { createEmptyProgress, createEmptyUnitRecord, type ProgressData, type RemediationSession } from '../types/progress';
import {
  beginRemediation,
  completeNode,
  currentNodeId,
  currentPhase,
  remediationProgress,
  submitCheck,
} from './remediationFlow';

// 6-1 분수의 나눗셈: 1계단 5-2-2 → 2계단 5-1-4 → 3계단 n-4-frac-as-quotient
const Q = 'n-4-frac-as-quotient';

function withQueue(queue: string[]): ProgressData {
  return {
    ...createEmptyProgress(),
    unitRecords: { [unit.id]: { ...createEmptyUnitRecord(), attempts: 1, lastScore: 6, activeRemediationQueue: queue } },
  };
}

const session = (p: ProgressData) => p.activeSession as RemediationSession;

describe('역추적 진행', () => {
  it('큐 첫 항목의 체크로 시작한다', () => {
    const { progress } = beginRemediation(unit, withQueue(['5-2-2']));
    expect(currentPhase(session(progress))).toBe('check');
    expect(currentNodeId(session(progress))).toBe('5-2-2');
  });

  it('시작 노드 체크를 통과하면 학습 없이 항목이 끝난다', () => {
    let { progress } = beginRemediation(unit, withQueue(['5-2-2']));
    const r = submitCheck(unit, progress, '5-2-2', true, ['c1', 'c2']);
    progress = r.progress;
    expect(r.events.map((e) => e.type)).toEqual(['checkPassed', 'entryDone', 'allDone']);
    expect(progress.activeSession).toBeUndefined();
    expect(progress.unitRecords[unit.id]?.activeRemediationQueue).toEqual([]);
    expect(progress.nodeProgress['5-2-2']?.seenCheckIds).toEqual(['c1', 'c2']);
  });

  it('1계단 오답 → 2계단 통과 → 1계단 4스텝 학습 → 정복 (D3)', () => {
    let { progress } = beginRemediation(unit, withQueue(['5-2-2']));
    let r = submitCheck(unit, progress, '5-2-2', false, []);
    expect(r.events).toEqual([{ type: 'descended', step: 2 }]);
    expect(currentNodeId(session(r.progress))).toBe('5-1-4');

    r = submitCheck(unit, r.progress, '5-1-4', true, []);
    progress = r.progress;
    expect(currentPhase(session(progress))).toBe('learn');
    expect(currentNodeId(session(progress))).toBe('5-2-2');
    // D12: 확인을 통과한 노드는 맵에 통과 색으로 보이도록 기록
    expect(progress.unitRecords[unit.id]?.checkPassedNodes).toEqual(['5-1-4']);

    r = completeNode(unit, progress, '5-2-2');
    expect(r.events.map((e) => e.type)).toEqual(['nodeMastered', 'entryDone', 'allDone']);
    expect(r.progress.nodeProgress['5-2-2']?.isMastered).toBe(true);
    expect(r.progress.unitRecords[unit.id]?.masteredNodes).toEqual(['5-2-2']);
  });

  it('3계단까지 틀리면 아래부터 차례로 학습한다', () => {
    let p = beginRemediation(unit, withQueue(['5-2-2'])).progress;
    p = submitCheck(unit, p, '5-2-2', false, []).progress;
    p = submitCheck(unit, p, '5-1-4', false, []).progress;
    p = submitCheck(unit, p, Q, false, []).progress;
    expect(session(p).descent.learnPlan).toEqual([Q, '5-1-4', '5-2-2']);

    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      const id = currentNodeId(session(p))!;
      order.push(id);
      p = completeNode(unit, p, id).progress;
    }
    expect(order).toEqual([Q, '5-1-4', '5-2-2']);
    expect(p.activeSession).toBeUndefined();
  });

  it('여러 항목은 큐 순서대로, 앞에서 정복한 노드는 건너뛴다', () => {
    // 큐: 5-1-4 (2계단) → 5-2-2 (1계단)
    let p = beginRemediation(unit, withQueue(['5-1-4', '5-2-2'])).progress;
    expect(currentNodeId(session(p))).toBe('5-1-4');
    p = submitCheck(unit, p, '5-1-4', false, []).progress; // 3계단으로
    p = submitCheck(unit, p, Q, true, []).progress; // 3계단 양호 → 5-1-4 학습
    const r = completeNode(unit, p, '5-1-4');
    expect(r.events.map((e) => e.type)).toEqual(['nodeMastered', 'entryDone']);
    p = r.progress;
    // 다음 항목 5-2-2 체크, 틀리면 2계단 5-1-4는 이미 정복 → 통과로 보고 5-2-2 학습
    expect(currentNodeId(session(p))).toBe('5-2-2');
    p = submitCheck(unit, p, '5-2-2', false, []).progress;
    expect(currentPhase(session(p))).toBe('learn');
    expect(session(p).descent.learnPlan).toEqual(['5-2-2']);
  });

  it('큐에 이미 정복한 노드만 남아 있으면 바로 끝난다', () => {
    const base = withQueue(['5-2-2']);
    base.nodeProgress['5-2-2'] = { currentStep: 1, practiceSolvedCount: 0, seenCheckIds: [], seenQuizIds: [], isMastered: true };
    const r = beginRemediation(unit, base);
    expect(r.events).toEqual([{ type: 'allDone' }]);
    expect(r.progress.unitRecords[unit.id]?.activeRemediationQueue).toEqual([]);
  });

  it('건너뛰었던 단원도 시작하면 건너뛰기 표시를 지운다 (D1)', () => {
    const base = withQueue(['5-2-2']);
    base.unitRecords[unit.id]!.remediationSkipped = true;
    expect(beginRemediation(unit, base).progress.unitRecords[unit.id]?.remediationSkipped).toBe(false);
  });

  it('진행률은 정복 노드 / (정복 + 남은 대상)', () => {
    let p = beginRemediation(unit, withQueue(['5-2-2'])).progress;
    p = submitCheck(unit, p, '5-2-2', false, []).progress;
    p = submitCheck(unit, p, '5-1-4', false, []).progress;
    p = submitCheck(unit, p, Q, true, []).progress; // 학습: 5-1-4, 5-2-2
    expect(remediationProgress(unit, p)).toEqual({ done: 0, total: 2 });
    p = completeNode(unit, p, '5-1-4').progress;
    expect(remediationProgress(unit, p)).toEqual({ done: 1, total: 2 });
  });

  it('학습 중이 아닌 노드를 정복 처리하면 오류', () => {
    const p = beginRemediation(unit, withQueue(['5-2-2'])).progress;
    expect(() => completeNode(unit, p, '5-2-2')).toThrow();
  });
});

it('노드 카탈로그에 콘텐츠가 합쳐진다', () => {
  expect(PREREQUISITE_NODES['5-2-2']?.conceptSteps.length).toBeGreaterThan(0);
});
