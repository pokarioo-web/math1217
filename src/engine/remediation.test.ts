import { describe, expect, it } from 'vitest';
import type { DiagnosticQuestion, PrerequisiteNode, Unit } from '../types/curriculum';
import { createEmptyUnitRecord } from '../types/progress';
import {
  applyDiagnosticResult,
  buildRemediationQueue,
  canRetake,
  canSkipRemediation,
  judgeDiagnostic,
  nextCheckNode,
  displayStep,
  nodesLinkedToUnit,
  orderQueue,
  recordCheck,
  startDescent,
  unitStatus,
  type DescentState,
} from './remediation';

function node(id: string, grade: number, semester: 1 | 2, catalogOrder: number, linkedUnitId?: string): PrerequisiteNode {
  return {
    id,
    title: id,
    gradeLabel: `${grade}학년`,
    grade,
    semester,
    catalogOrder,
    linkedUnitId,
    checkQuestions: [],
    conceptSteps: [],
    practicePool: [],
    masteryQuiz: [],
  };
}

// 6-1 비와 비율: 1계단에 노드 2개 (D2 예시)
const nodes: Record<string, PrerequisiteNode> = {
  'n-6-frac-div': node('n-6-frac-div', 6, 1, 1, '6-1-1'),
  'n-5-reduce': node('n-5-reduce', 5, 1, 4, '5-1-4'),
  'n-4-convert': node('n-4-convert', 4, 2, 17),
  'n-3-frac-dec': node('n-3-frac-dec', 3, 1, 7),
};

it('D11: 화면 계단 번호는 가장 낮은 학년 쪽이 1계단', () => {
  const u = { prerequisiteChain: [{ step: 1 }, { step: 2 }, { step: 3 }] } as unknown as Unit;
  expect([1, 2, 3].map((s) => displayStep(u, s))).toEqual([3, 2, 1]);
});

describe('orderQueue (D10)', () => {
  const counts: Record<string, number> = { 'n-6-frac-div': 3, 'n-5-reduce': 1, 'n-3-frac-dec': 1, 'n-4-convert': 2 };
  const q = ['n-6-frac-div', 'n-5-reduce', 'n-4-convert', 'n-3-frac-dec'];
  it('lowGrade: 3학년 → 4-2 → 5-1 → 6-1', () => {
    expect(orderQueue(q, 'lowGrade', nodes, (id) => counts[id] ?? 0)).toEqual([
      'n-3-frac-dec',
      'n-4-convert',
      'n-5-reduce',
      'n-6-frac-div',
    ]);
  });
  it('mostWrong: 틀린 수 내림차순, 같으면 낮은 학년 먼저', () => {
    expect(orderQueue(q, 'mostWrong', nodes, (id) => counts[id] ?? 0)).toEqual([
      'n-6-frac-div',
      'n-4-convert',
      'n-3-frac-dec',
      'n-5-reduce',
    ]);
  });
});

const unit: Unit = {
  id: '6-1-4',
  grade: 6,
  semester: 1,
  order: 10,
  title: '비와 비율',
  prerequisiteChain: [
    { step: 1, nodeIds: ['n-6-frac-div', 'n-5-reduce'] },
    { step: 2, nodeIds: ['n-4-convert'] },
    { step: 3, nodeIds: ['n-3-frac-dec'] },
  ],
  diagnosticQuestions: [],
};

function dq(qid: string, targetNodeId: string, targetStep: 1 | 2 | 3 = 1): DiagnosticQuestion {
  return { qid, questionText: '', answerType: 'integer', correctAnswer: '1', targetNodeId, targetStep };
}

const none = (_id: string) => false;

describe('진단 판정', () => {
  it('10점 완전 정복, 8~9점 통과, 7점 이하 미통과', () => {
    expect([10, 9, 8, 7, 0].map(judgeDiagnostic)).toEqual(['mastered', 'passed', 'passed', 'failed', 'failed']);
  });

  it('D1: 8~9점만 역추적을 건너뛸 수 있다', () => {
    expect([9, 8, 7].map(canSkipRemediation)).toEqual([true, true, false]);
  });
});

describe('정복 큐 (D2)', () => {
  it('D7: 많이 틀린 노드 먼저, 같으면 교육과정 앞 단원 먼저. 중복은 합친다', () => {
    const q = buildRemediationQueue(
      [dq('a', 'n-6-frac-div'), dq('b', 'n-3-frac-dec', 3), dq('c', 'n-5-reduce'), dq('d', 'n-6-frac-div')],
      nodes,
      none,
    );
    expect(q.map((e) => e.nodeId)).toEqual(['n-6-frac-div', 'n-3-frac-dec', 'n-5-reduce']);
  });

  it('틀린 수가 모두 같으면 교육과정 순서', () => {
    const q = buildRemediationQueue([dq('a', 'n-6-frac-div'), dq('b', 'n-3-frac-dec', 3), dq('c', 'n-5-reduce')], nodes, none);
    expect(q.map((e) => e.nodeId)).toEqual(['n-3-frac-dec', 'n-5-reduce', 'n-6-frac-div']);
  });

  it('이미 정복한 노드는 뺀다', () => {
    const q = buildRemediationQueue([dq('a', 'n-6-frac-div'), dq('b', 'n-5-reduce')], nodes, (id) => id === 'n-5-reduce');
    expect(q.map((e) => e.nodeId)).toEqual(['n-6-frac-div']);
  });

  it('없는 노드를 가리키면 오류', () => {
    expect(() => buildRemediationQueue([dq('a', 'missing')], nodes, none)).toThrow();
  });
});

function runChecks(start: DescentState, results: Record<string, boolean>, mastered = none): DescentState {
  let s = start;
  for (let guard = 0; guard < 10; guard++) {
    const id = nextCheckNode(s);
    if (!id) return s;
    s = recordCheck(s, unit, id, results[id] ?? true, mastered);
  }
  throw new Error('무한 루프');
}

describe('계단 하강 (D3, 10.7)', () => {
  const entry = { nodeId: 'n-6-frac-div', step: 1 as const };

  it('시작 노드 체크를 통과하면 학습할 것 없이 끝난다', () => {
    const s = runChecks(startDescent(entry, none), { 'n-6-frac-div': true });
    expect(s.done).toBe(true);
    expect(s.learnPlan).toEqual([]);
  });

  it('1계단 오답 → 2계단 통과 → 1계단만 학습', () => {
    const s = runChecks(startDescent(entry, none), { 'n-6-frac-div': false, 'n-4-convert': true });
    expect(s.learnPlan).toEqual(['n-6-frac-div']);
  });

  it('3계단까지 모두 틀리면 아래 계단부터 위로 학습', () => {
    const s = runChecks(startDescent(entry, none), {
      'n-6-frac-div': false,
      'n-4-convert': false,
      'n-3-frac-dec': false,
    });
    expect(s.learnPlan).toEqual(['n-3-frac-dec', 'n-4-convert', 'n-6-frac-div']);
  });

  it('하강을 시작한 계단에서는 시작 노드만 체크한다', () => {
    const s = startDescent(entry, none);
    expect(s.pending).toEqual(['n-6-frac-div']);
  });

  it('아래 계단에 노드가 여러 개면 모두 체크하고 틀린 노드만 학습한다', () => {
    const multiUnit: Unit = {
      ...unit,
      prerequisiteChain: [
        { step: 1, nodeIds: ['n-4-convert'] },
        { step: 2, nodeIds: ['n-6-frac-div', 'n-5-reduce'] },
        { step: 3, nodeIds: ['n-3-frac-dec'] },
      ],
    };
    let s = startDescent({ nodeId: 'n-4-convert', step: 1 }, none);
    s = recordCheck(s, multiUnit, 'n-4-convert', false, none);
    expect(s.currentStep).toBe(2);
    expect(s.pending).toEqual(['n-6-frac-div', 'n-5-reduce']);
    s = recordCheck(s, multiUnit, 'n-6-frac-div', true, none);
    s = recordCheck(s, multiUnit, 'n-5-reduce', false, none);
    expect(s.currentStep).toBe(3);
    s = recordCheck(s, multiUnit, 'n-3-frac-dec', true, none);
    expect(s.learnPlan).toEqual(['n-5-reduce', 'n-4-convert']);
  });

  it('정복한 아래 계단 노드는 통과로 보고 하강을 멈춘다', () => {
    const mastered = (id: string) => id === 'n-4-convert';
    const s = runChecks(startDescent(entry, mastered), { 'n-6-frac-div': false }, mastered);
    expect(s.learnPlan).toEqual(['n-6-frac-div']);
  });

  it('시작 노드를 이미 정복했으면 바로 끝난다', () => {
    const s = startDescent(entry, (id) => id === 'n-6-frac-div');
    expect(s.done).toBe(true);
    expect(s.learnPlan).toEqual([]);
  });

  it('체크 대상이 아닌 노드를 기록하면 오류', () => {
    expect(() => recordCheck(startDescent(entry, none), unit, 'n-3-frac-dec', true, none)).toThrow();
  });
});

describe('단원 기록과 상태 (10.2)', () => {
  const queue = [{ nodeId: 'n-5-reduce', step: 1 as const }];

  it('미응시', () => {
    expect(unitStatus(undefined)).toBe('notStarted');
  });

  it('7점 → 보완 중, 큐를 끝내기 전에는 재응시 불가', () => {
    const r = applyDiagnosticResult(undefined, 7, ['q1'], queue);
    expect(unitStatus(r)).toBe('remediating');
    expect(canRetake(r)).toBe(false);
    expect(canRetake({ ...r, activeRemediationQueue: [] })).toBe(true);
  });

  it('9점 + 건너뛰기 → 통과(보완 남음), 언제든 재응시 가능', () => {
    const r = { ...applyDiagnosticResult(undefined, 9, [], queue), remediationSkipped: true };
    expect(unitStatus(r)).toBe('passedPending');
    expect(canRetake(r)).toBe(true);
  });

  it('9점 + 보완 완료 → 통과', () => {
    const r = applyDiagnosticResult(undefined, 9, [], []);
    expect(unitStatus(r)).toBe('passed');
  });

  it('완전 정복 기록은 점수가 내려가도 유지된다', () => {
    const r1 = applyDiagnosticResult(undefined, 10, [], []);
    const r2 = applyDiagnosticResult(r1, 6, [], queue);
    expect(unitStatus(r2)).toBe('mastered');
    expect(r2.lastScore).toBe(6);
    expect(r2.bestScore).toBe(10);
    expect(r2.attempts).toBe(2);
  });

  it('재응시하면 건너뛰기 표시를 초기화한다', () => {
    const prev = { ...createEmptyUnitRecord(), attempts: 1, lastScore: 8, remediationSkipped: true };
    expect(applyDiagnosticResult(prev, 7, [], queue).remediationSkipped).toBe(false);
  });

  it('단원과 연결된 선수 노드를 찾는다', () => {
    expect(nodesLinkedToUnit('5-1-4', nodes)).toEqual(['n-5-reduce']);
  });
});
