// 문항 생성기 (PRD 10.5: '연습 문제 더 풀기' 무한 반복 공급)
//
// 생성기는 정답과 대표 오답 패턴을 함께 만든다. 정답 표기는 채점기 규칙(기약분수 등)을 따른다.

import type { ErrorPattern, GeneratorRef, PracticeItem, Question } from '../types/curriculum';
import { isGeneratorRef } from '../types/curriculum';
import { parseAnswer } from './parse';
import { defaultRng, type Rng } from './random';
import { eq, gcd, rational, type Rational } from './rational';

export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** 유리수를 데이터 표기로: 자연수면 "3", 아니면 기약 가분수 "5/4" */
export function fracText(r: Rational): string {
  return r.d === 1 ? String(r.n) : `${r.n}/${r.d}`;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

type Generator = (rng: Rng, params: Record<string, unknown>) => Omit<Question, 'qid'>;

function valueOf(text: string): Rational | null {
  const r = parseAnswer(text);
  return r.ok && r.answer.kind !== 'ratio' ? r.answer.value : null;
}

/** 정답과 값이 같은 오답 패턴은 넣지 않는다 (모양만 다른 답은 채점기 자동 규칙이 잡는다) */
function patterns(correct: string, list: ErrorPattern[]): ErrorPattern[] {
  const cv = valueOf(correct);
  const seen = new Set<string>();
  const out: ErrorPattern[] = [];
  for (const p of list) {
    const v = valueOf(p.wrongValue);
    if (!v || (cv && eq(v, cv)) || seen.has(p.wrongValue)) continue;
    seen.add(p.wrongValue);
    out.push(p);
  }
  return out;
}

export const GENERATORS: Record<string, Generator> = {
  /** (분수)×(자연수) */
  fracTimesNat: (rng) => {
    const b = randInt(rng, 3, 9);
    const a = randInt(rng, 1, b - 1);
    const n = randInt(rng, 2, 6);
    const correct = fracText(rational(a * n, b));
    return {
      questionText: `${a}/${b} × ${n} 의 값을 구하세요.`,
      answerType: 'fraction',
      correctAnswer: correct,
      skillTag: 'frac-times-nat',
      hint: '(분수)×(자연수)는 분자에 자연수를 곱해요.',
      errorPatterns: patterns(correct, [
        {
          wrongValue: `${a}/${b * n}`,
          category: 'concept',
          feedback: '자연수를 분모에 곱했어요. 분수를 여러 번 더한 것이므로 분자에 곱해요.',
        },
        {
          wrongValue: `${a * n}/${b * n}`,
          category: 'concept',
          feedback: '분자와 분모에 모두 곱하면 크기가 같은 분수가 될 뿐이에요. 분자에만 곱해요.',
        },
      ]),
    };
  },

  /** (분수)×(분수) */
  fracTimesFrac: (rng) => {
    const b = randInt(rng, 2, 9);
    const d = randInt(rng, 2, 9);
    const a = randInt(rng, 1, b - 1);
    const c = randInt(rng, 1, d - 1);
    const correct = fracText(rational(a * c, b * d));
    return {
      questionText: `${a}/${b} × ${c}/${d} 의 값을 구하세요.`,
      answerType: 'fraction',
      correctAnswer: correct,
      skillTag: 'frac-times-frac',
      hint: '분자는 분자끼리, 분모는 분모끼리 곱해요.',
      errorPatterns: patterns(correct, [
        {
          wrongValue: fracText(rational(a * d, b * c)),
          category: 'concept',
          feedback: '뒤의 분수를 뒤집어서 곱했어요. 그건 나눗셈 방법이에요. 곱셈은 분자끼리, 분모끼리 곱해요.',
        },
        {
          wrongValue: `${a + c}/${b + d}`,
          category: 'concept',
          feedback: '분자끼리, 분모끼리 더했어요. 곱셈은 분자끼리, 분모끼리 곱해요.',
        },
      ]),
    };
  },

  /** 기약분수로 나타내기 (약분) */
  reduceFraction: (rng) => {
    let p = 1;
    let q = 2;
    do {
      q = randInt(rng, 2, 9);
      p = randInt(rng, 1, q - 1);
    } while (gcd(p, q) !== 1);
    const k = randInt(rng, 2, 6);
    return {
      questionText: `다음 분수를 기약분수로 나타내세요. ${p * k}/${q * k}`,
      answerType: 'fraction',
      correctAnswer: `${p}/${q}`,
      skillTag: 'reduce',
      hint: '분자와 분모를 최대공약수로 나누면 한 번에 기약분수가 돼요.',
      errorPatterns: patterns(`${p}/${q}`, [
        {
          wrongValue: `${q}/${p}`,
          category: 'concept',
          feedback: '분자와 분모의 자리가 바뀌었어요. 약분해도 분자는 분자, 분모는 분모 자리에 있어요.',
        },
      ]),
    };
  },

  /** 가장 작은 공통분모 구하기 (통분) */
  commonDenominator: (rng) => {
    let b = 2;
    let d = 2;
    do {
      b = randInt(rng, 2, 12);
      d = randInt(rng, 2, 12);
    } while (b === d || gcd(b, d) === 1 || b % d === 0 || d % b === 0);
    const correct = String(lcm(b, d));
    return {
      questionText: `1/${b} 과 1/${d} 을 가장 작은 공통분모로 통분할 때, 공통분모는 얼마인가요?`,
      answerType: 'integer',
      correctAnswer: correct,
      skillTag: 'common-denominator',
      hint: '두 분모의 최소공배수가 가장 작은 공통분모예요.',
      errorPatterns: patterns(correct, [
        {
          wrongValue: String(b * d),
          category: 'concept',
          feedback: '두 분모의 곱도 공통분모이지만 가장 작은 공통분모는 두 분모의 최소공배수예요.',
        },
        {
          wrongValue: String(gcd(b, d)),
          category: 'concept',
          feedback: '최대공약수를 구했어요. 공통분모는 두 분모의 공배수, 가장 작은 것은 최소공배수예요.',
        },
      ]),
    };
  },

  /** (자연수)÷(자연수)의 몫을 분수로 */
  natDivAsFraction: (rng) => {
    let a = 1;
    let b = 2;
    do {
      a = randInt(rng, 1, 9);
      b = randInt(rng, 2, 9);
    } while (a === b || gcd(a, b) !== 1);
    const correct = `${a}/${b}`;
    return {
      questionText: `${a} ÷ ${b} 의 몫을 분수로 나타내세요.`,
      answerType: 'fraction',
      correctAnswer: correct,
      skillTag: 'nat-div',
      hint: '나누어지는 수가 분자, 나누는 수가 분모가 돼요.',
      errorPatterns: patterns(correct, [
        {
          wrongValue: `${b}/${a}`,
          category: 'concept',
          feedback: '분자와 분모를 바꾸어 썼어요. 나누어지는 수가 분자, 나누는 수가 분모예요.',
        },
      ]),
    };
  },
};

let counter = 0;

export function generate(ref: GeneratorRef, rng: Rng = defaultRng): Question {
  const g = GENERATORS[ref.generator];
  if (!g) throw new Error(`알 수 없는 문항 생성기: ${ref.generator}`);
  counter += 1;
  return { qid: `gen-${ref.generator}-${Date.now().toString(36)}-${counter}`, ...g(rng, ref.params ?? {}) };
}

/** 연습 풀에서 한 문항을 뽑는다. 직전 문항과 같은 문제는 피한다. */
export function nextPracticeQuestion(pool: readonly PracticeItem[], rng: Rng = defaultRng, avoidText?: string): Question {
  if (pool.length === 0) throw new Error('연습 문항 풀이 비어 있습니다.');
  for (let tries = 0; tries < 20; tries++) {
    const item = pool[Math.floor(rng() * pool.length)]!;
    const q = isGeneratorRef(item) ? generate(item, rng) : item;
    if (q.questionText !== avoidText) return q;
  }
  const item = pool[0]!;
  return isGeneratorRef(item) ? generate(item, rng) : item;
}

/**
 * 생성기로 고정 문항 세트를 만든다 (진단 체크·확인 퀴즈용).
 * 같은 시드면 늘 같은 문항과 qid가 나온다.
 */
export function materialize(prefix: string, plan: { generator: string; count: number }[], seed: number, rng: (s: number) => Rng): Question[] {
  const r = rng(seed);
  const out: Question[] = [];
  const texts = new Set<string>();
  for (const { generator, count } of plan) {
    const g = GENERATORS[generator];
    if (!g) throw new Error(`알 수 없는 문항 생성기: ${generator}`);
    let made = 0;
    for (let tries = 0; made < count && tries < count * 50; tries++) {
      const q = g(r, {});
      if (texts.has(q.questionText)) continue;
      texts.add(q.questionText);
      made += 1;
      out.push({ qid: `${prefix}${String(out.length + 1).padStart(2, '0')}`, ...q });
    }
    if (made < count) throw new Error(`${generator}로 서로 다른 문항 ${count}개를 만들지 못했습니다.`);
  }
  return out;
}
