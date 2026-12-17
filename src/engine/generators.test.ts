import { describe, expect, it } from 'vitest';
import { GENERATORS, generate, materialize, nextPracticeQuestion } from './generators';
import { grade } from './grade';
import { parseAnswer } from './parse';
import { seededRng } from './random';

describe.each(Object.keys(GENERATORS))('생성기 %s', (name) => {
  it('200번 만들어도 정답이 정답으로, 오답 패턴은 패턴으로 채점된다', () => {
    const rng = seededRng(name.length * 97);
    for (let i = 0; i < 200; i++) {
      const q = generate({ generator: name }, rng);
      expect(parseAnswer(q.correctAnswer).ok).toBe(true);
      expect(grade(q, q.correctAnswer).status).toBe('correct');
      for (const p of q.errorPatterns ?? []) {
        const r = grade(q, p.wrongValue);
        expect(r.status === 'incorrect' && r.ruleId, `${q.questionText} / ${p.wrongValue}`).toBe('pattern');
      }
    }
  });
});

describe('materialize', () => {
  it('같은 시드면 같은 문항과 qid', () => {
    const a = materialize('x-', [{ generator: 'natDivAsFraction', count: 5 }], 1, seededRng);
    const b = materialize('x-', [{ generator: 'natDivAsFraction', count: 5 }], 1, seededRng);
    expect(a).toEqual(b);
    expect(a.map((q) => q.qid)).toEqual(['x-01', 'x-02', 'x-03', 'x-04', 'x-05']);
  });

  it('문항이 서로 겹치지 않는다', () => {
    const qs = materialize('y-', [{ generator: 'fracTimesNat', count: 10 }], 2, seededRng);
    expect(new Set(qs.map((q) => q.questionText)).size).toBe(10);
  });

  it('없는 생성기는 오류', () => {
    expect(() => materialize('z-', [{ generator: 'nope', count: 1 }], 1, seededRng)).toThrow();
  });
});

it('연습 문항은 직전 문항과 다르게 뽑는다', () => {
  const rng = seededRng(3);
  let prev = '';
  for (let i = 0; i < 30; i++) {
    const q = nextPracticeQuestion([{ generator: 'natDivAsFraction' }], rng, prev);
    expect(q.questionText).not.toBe(prev);
    prev = q.questionText;
  }
});
