import { describe, expect, it } from 'vitest';
import type { Difficulty, Question } from '../types/curriculum';
import { seededRng } from './random';
import { selectDiagnostic, selectFromPool } from './selector';

function makeBank(n: number): Question[] {
  // 난이도 1:2:3 = 8:8:4, 소단원 4종
  return Array.from({ length: n }, (_, i) => ({
    qid: `q${String(i + 1).padStart(2, '0')}`,
    questionText: `문항 ${i + 1}`,
    answerType: 'integer' as const,
    correctAnswer: String(i),
    difficulty: ((i % 5) < 2 ? 1 : (i % 5) < 4 ? 2 : 3) as Difficulty,
    skillTag: `skill-${i % 4}`,
  }));
}

const ids = (qs: Question[]) => qs.map((q) => q.qid);

describe('selectDiagnostic', () => {
  const bank = makeBank(20);

  it('서로 다른 10문항을 뽑는다', () => {
    const s = selectDiagnostic(bank, [], seededRng(1));
    expect(s.questions).toHaveLength(10);
    expect(new Set(ids(s.questions)).size).toBe(10);
    expect(s.recycled).toBe(false);
    expect(s.nextSeenIds).toHaveLength(10);
  });

  it('난이도 4:4:2 비율을 지킨다', () => {
    const s = selectDiagnostic(bank, [], seededRng(2));
    const count = (d: number) => s.questions.filter((q) => q.difficulty === d).length;
    expect([count(1), count(2), count(3)]).toEqual([4, 4, 2]);
  });

  it('소단원을 고르게 섞는다 (4종이면 각 2~3문항)', () => {
    const s = selectDiagnostic(bank, [], seededRng(3));
    const tags = new Map<string, number>();
    for (const q of s.questions) tags.set(q.skillTag!, (tags.get(q.skillTag!) ?? 0) + 1);
    for (const c of tags.values()) expect(c).toBeGreaterThanOrEqual(2);
    expect(Math.max(...tags.values())).toBeLessThanOrEqual(3);
  });

  it('재응시 때 직전 회차 문항을 빼고 새 10문항을 낸다', () => {
    const first = selectDiagnostic(bank, [], seededRng(4));
    const second = selectDiagnostic(bank, first.nextSeenIds, seededRng(5));
    const overlap = ids(second.questions).filter((id) => first.nextSeenIds.includes(id));
    expect(overlap).toEqual([]);
    expect(second.nextSeenIds).toHaveLength(20);
  });

  it('뱅크가 고갈되면 기록을 이번 회차 문항으로 초기화한다 (8장)', () => {
    const first = selectDiagnostic(bank, [], seededRng(6));
    const second = selectDiagnostic(bank, first.nextSeenIds, seededRng(7));
    const third = selectDiagnostic(bank, second.nextSeenIds, seededRng(8));
    expect(third.recycled).toBe(true);
    expect(third.questions).toHaveLength(10);
    expect(new Set(ids(third.questions)).size).toBe(10);
    expect([...third.nextSeenIds].sort()).toEqual([...ids(third.questions)].sort());
  });

  it('안 본 문항이 일부만 남으면 그 문항을 모두 포함한다', () => {
    const seen = ids(bank).slice(0, 15);
    const s = selectDiagnostic(bank, seen, seededRng(9));
    expect(s.recycled).toBe(true);
    for (const id of ids(bank).slice(15)) expect(ids(s.questions)).toContain(id);
  });

  it('난이도 표시가 없어도 10문항을 채운다', () => {
    const plain = makeBank(12).map(({ difficulty: _d, ...q }) => q);
    expect(selectDiagnostic(plain, [], seededRng(10)).questions).toHaveLength(10);
  });

  it('뱅크가 10문항 미만이면 오류', () => {
    expect(() => selectDiagnostic(makeBank(9), [])).toThrow();
  });
});

describe('selectFromPool (체크·확인 퀴즈)', () => {
  const pool = makeBank(6);

  it('안 본 문항을 우선 고른다', () => {
    const s = selectFromPool(pool, ['q01', 'q02', 'q03', 'q04'], 2, seededRng(1));
    expect(ids(s.questions).sort()).toEqual(['q05', 'q06']);
  });

  it('모자라면 본 문항으로 채우고 기록을 초기화한다', () => {
    const s = selectFromPool(pool, ['q01', 'q02', 'q03', 'q04', 'q05'], 2, seededRng(2));
    expect(s.recycled).toBe(true);
    expect(ids(s.questions)).toContain('q06');
    expect(s.nextSeenIds).toHaveLength(2);
  });
});
