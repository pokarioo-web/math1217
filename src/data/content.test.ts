// 콘텐츠 데이터 검증 (PRD 10.6). 문항을 추가할 때마다 이 테스트가 데이터 실수를 잡는다.

import { describe, expect, it } from 'vitest';
import { GENERATORS } from '../engine/generators';
import { grade } from '../engine/grade';
import { isGeneratorRef } from '../types/curriculum';
import { parseAnswer } from '../engine/parse';
import { DIFFICULTY_QUOTA } from '../engine/selector';
import { PREREQUISITE_NODES } from './nodes';
import { loadAllUnits } from './registry';
import { UNIT_CATALOG } from './unitCatalog';

const MIN_BANK = 20;

const units = await loadAllUnits();

describe('노드 카탈로그', () => {
  it('ID와 키가 일치한다', () => {
    for (const [key, n] of Object.entries(PREREQUISITE_NODES)) expect(n.id).toBe(key);
  });

  it('단원과 연결된 노드는 실제 단원 ID를 가리킨다', () => {
    const unitIds = new Set(UNIT_CATALOG.map((u) => u.id));
    for (const n of Object.values(PREREQUISITE_NODES)) {
      if (n.linkedUnitId) expect(unitIds).toContain(n.linkedUnitId);
    }
  });
});

const nodesWithContent = Object.values(PREREQUISITE_NODES).filter((n) => n.conceptSteps.length > 0);

describe.each(nodesWithContent.map((n) => [n.id, n] as const))('노드 콘텐츠 %s (10.6)', (_id, node) => {
  it('D15: 생활 예시·그림·규칙·실수 주의·생각해 보기 카드를 모두 갖춘다', () => {
    const kinds = new Set(node.conceptSteps.map((c) => c.kind ?? 'idea'));
    for (const k of ['life', 'picture', 'rule', 'caution', 'think'] as const) expect(kinds, k).toContain(k);
    for (const c of node.conceptSteps) if (c.kind === 'think') expect(c.reveal, c.text).toBeTruthy();
  });

  it('개념 카드 6~10장 (D15), 체크 6문항, 확인 퀴즈 9문항 이상', () => {
    expect(node.conceptSteps.length).toBeGreaterThanOrEqual(6);
    expect(node.conceptSteps.length).toBeLessThanOrEqual(10);
    expect(node.checkQuestions.length).toBeGreaterThanOrEqual(6);
    expect(node.masteryQuiz.length).toBeGreaterThanOrEqual(9);
  });

  it('문항 ID가 겹치지 않고 정답이 정답으로 채점된다', () => {
    const all = [...node.checkQuestions, ...node.masteryQuiz];
    expect(new Set(all.map((q) => q.qid)).size).toBe(all.length);
    for (const q of all) expect(grade(q, q.correctAnswer).status).toBe('correct');
  });

  it('대표 예제 빈칸 정답이 정답으로 채점된다', () => {
    const b = node.workedExample?.blank;
    expect(b).toBeDefined();
    expect(grade(b!, b!.correctAnswer).status).toBe('correct');
  });

  it('연습 풀: 생성기 1개 이상 또는 고정 20문항 이상', () => {
    const gens = node.practicePool.filter(isGeneratorRef);
    expect(gens.length >= 1 || node.practicePool.length >= 20).toBe(true);
    for (const g of gens) expect(GENERATORS).toHaveProperty(g.generator);
  });
});

describe.each(units.map((u) => [u.id, u] as const))('단원 %s', (_id, unit) => {
  it('선수 계열의 모든 노드에 4스텝 콘텐츠가 있다', () => {
    for (const s of unit.prerequisiteChain) {
      for (const id of s.nodeIds) expect(PREREQUISITE_NODES[id]?.conceptSteps.length, id).toBeGreaterThan(0);
    }
  });

  const qs = unit.diagnosticQuestions;

  it('단원 목록에 있고 제목이 같다', () => {
    expect(UNIT_CATALOG.find((u) => u.id === unit.id)?.title).toBe(unit.title);
  });

  it(`진단 문항이 ${MIN_BANK}문항 이상이고 ID가 겹치지 않는다`, () => {
    expect(qs.length).toBeGreaterThanOrEqual(MIN_BANK);
    expect(new Set(qs.map((q) => q.qid)).size).toBe(qs.length);
    for (const q of qs) expect(q.qid.startsWith(`${unit.id}-`)).toBe(true);
  });

  it('난이도별 문항 수가 2회 응시 분량(4:4:2 × 2) 이상이다', () => {
    for (const d of [1, 2, 3] as const) {
      expect(qs.filter((q) => q.difficulty === d).length).toBeGreaterThanOrEqual(DIFFICULTY_QUOTA[d] * 2);
    }
  });

  it('선수 계열의 모든 노드가 카탈로그에 있다', () => {
    for (const s of unit.prerequisiteChain) for (const id of s.nodeIds) expect(PREREQUISITE_NODES).toHaveProperty(id);
  });

  it.each(qs.map((q) => [q.qid, q] as const))('%s: 정답·오답 패턴·노드 연결이 올바르다', (_qid, q) => {
    // 정답 표기가 해석되고, 채점기가 그 정답을 정답으로 인정한다
    expect(parseAnswer(q.correctAnswer).ok).toBe(true);
    expect(grade(q, q.correctAnswer).status).toBe('correct');

    // 예상 오답은 해석 가능하고, 정답으로 채점되지 않으며, 패턴으로 잡힌다
    for (const p of q.errorPatterns ?? []) {
      expect(parseAnswer(p.wrongValue).ok).toBe(true);
      const r = grade(q, p.wrongValue);
      expect(r.status).toBe('incorrect');
      expect(r.status === 'incorrect' && r.ruleId).toBe('pattern');
      expect(p.feedback.length).toBeGreaterThan(0);
    }

    // targetNodeId가 선수 계열의 targetStep 계단에 있다
    const step = unit.prerequisiteChain.find((s) => s.step === q.targetStep);
    expect(step?.nodeIds).toContain(q.targetNodeId);

    // 계산형 문항은 예상 오답 패턴이 1개 이상 (10.6)
    expect((q.errorPatterns ?? []).length).toBeGreaterThanOrEqual(1);
    expect(q.skillTag).toBeTruthy();
  });
});
