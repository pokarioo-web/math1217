// 채점 + 1계층 규칙 기반 오답 분석 (PRD 3.3, 3.4, 10.4)

import type { AnswerFormat, AnswerType, ErrorCategory, ErrorPattern } from '../types/curriculum';
import { formKey, parseAnswer, type InvalidReason, type NumberAnswer, type ParsedAnswer } from './parse';
import { div, eq, gcd, isInteger, mul, pow10, rational, sameRatio, type Rational } from './rational';

export interface Gradable {
  answerType: AnswerType;
  answerFormat?: AnswerFormat;
  correctAnswer: string;
  errorPatterns?: ErrorPattern[];
  hint?: string;
}

export type GradeResult =
  | { status: 'invalid'; reason: InvalidReason }
  | { status: 'correct' }
  | {
      status: 'incorrect';
      /** null이면 규칙으로 분류하지 못한 오답 (2계층 AI 대상) */
      category: ErrorCategory | null;
      feedback: string;
      /** 어떤 규칙이 잡았는지: 'pattern' 또는 자동 규칙 이름 */
      ruleId: string;
    };

const DEFAULT_FORMAT: Record<AnswerType, AnswerFormat> = {
  integer: 'integer',
  decimal: 'decimal',
  fraction: 'fraction.reduced',
  ratio: 'ratio.simplest',
  percent: 'percent',
};

export const GENERIC_FEEDBACK = '다시 한 번 차근차근 계산해 보자.';

export function resolveFormat(q: Pick<Gradable, 'answerType' | 'answerFormat'>): AnswerFormat {
  return q.answerFormat ?? DEFAULT_FORMAT[q.answerType];
}

function parseCorrect(q: Gradable): ParsedAnswer {
  const r = parseAnswer(q.correctAnswer);
  if (!r.ok) throw new Error(`문항 데이터 오류: 정답 "${q.correctAnswer}"을(를) 해석할 수 없습니다 (${r.reason}).`);
  return r.answer;
}

/** 분수 부분이 기약인지 */
function isReducedFraction(a: NumberAnswer): boolean {
  if (a.kind === 'fraction' || a.kind === 'mixed') return gcd(a.num, a.den) === 1;
  return true;
}

function hasTrailingZero(a: NumberAnswer): boolean {
  return a.kind === 'decimal' && a.fractionDigits.endsWith('0');
}

/** 값이 같다는 전제에서, 입력 모양이 형식 규칙에 맞는지 */
function isAcceptableForm(a: NumberAnswer, format: AnswerFormat): boolean {
  const v = a.value;
  switch (format) {
    case 'integer':
      return a.kind === 'integer';
    case 'decimal':
    case 'percent':
      return a.kind === 'integer' || (a.kind === 'decimal' && !hasTrailingZero(a));
    case 'fraction.reduced':
    case 'fraction.improper':
    case 'fraction.mixed': {
      if (isInteger(v)) return a.kind === 'integer';
      if (a.kind === 'fraction') {
        if (!isReducedFraction(a)) return false;
        const proper = a.num < a.den;
        return format !== 'fraction.mixed' || proper;
      }
      if (a.kind === 'mixed') {
        if (!isReducedFraction(a) || a.num >= a.den) return false;
        return format !== 'fraction.improper';
      }
      return false;
    }
    default:
      return false;
  }
}

function termsAreNatural(a: NumberAnswer, b: NumberAnswer): boolean {
  return a.kind === 'integer' && b.kind === 'integer';
}

function isCorrect(a: ParsedAnswer, c: ParsedAnswer, format: AnswerFormat): boolean {
  if (c.kind === 'ratio') {
    if (a.kind !== 'ratio') return false;
    if (format === 'ratio.simplest') {
      return (
        termsAreNatural(a.left, a.right) &&
        eq(a.left.value, c.left.value) &&
        eq(a.right.value, c.right.value)
      );
    }
    // ratio.exact: 각 항의 값이 같으면 정답 ("0.5:1"과 "1/2:1"은 같은 비)
    return eq(a.left.value, c.left.value) && eq(a.right.value, c.right.value);
  }
  if (a.kind === 'ratio') return false;
  return eq(a.value, c.value) && isAcceptableForm(a, format);
}

type Incorrect = Extract<GradeResult, { status: 'incorrect' }>;

function calc(ruleId: string, feedback: string): Incorrect {
  return { status: 'incorrect', category: 'calculation', feedback, ruleId };
}
function concept(ruleId: string, feedback: string): Incorrect {
  return { status: 'incorrect', category: 'concept', feedback, ruleId };
}

/** 값은 같지만 모양이 틀린 경우의 정리 피드백 */
function formRules(a: NumberAnswer, format: AnswerFormat): Incorrect | null {
  if (hasTrailingZero(a)) return calc('trailingZero', '소수점 아래 맨 끝자리 0은 생략해서 나타내요.');

  const wantsFraction = format.startsWith('fraction');
  const wantsDecimal = format === 'decimal' || format === 'percent';
  if (wantsFraction && a.kind === 'decimal') return calc('needFraction', '값은 맞지만 분수로 나타내야 해요.');
  if (wantsDecimal && (a.kind === 'fraction' || a.kind === 'mixed'))
    return calc('needDecimal', '값은 맞지만 소수로 나타내야 해요.');

  if (!isReducedFraction(a)) return calc('notReduced', '크기는 같지만 약분을 끝까지 하지 않았어요.');
  if ((a.kind === 'fraction' || a.kind === 'mixed') && isInteger(a.value))
    return calc('needInteger', '분수가 아니라 자연수로 나타낼 수 있어요.');
  if (a.kind === 'mixed' && a.num >= a.den)
    return calc('mixedImproperPart', '대분수의 분수 부분은 진분수여야 해요.');
  if (format === 'fraction.mixed' && a.kind === 'fraction' && a.num > a.den)
    return calc('needMixed', '가분수를 대분수로 나타내야 해요.');
  if (format === 'fraction.improper' && a.kind === 'mixed')
    return calc('needImproper', '대분수를 가분수로 나타내야 해요.');
  return null;
}

function ratioRules(a: ParsedAnswer, c: Extract<ParsedAnswer, { kind: 'ratio' }>, format: AnswerFormat): Incorrect | null {
  if (a.kind !== 'ratio') {
    const ratioValue = div(c.left.value, c.right.value);
    if (eq(a.value, ratioValue)) return calc('needRatioSign', '비는 \':\' 기호를 써서 나타내요.');
    return null;
  }
  if (a.right.value.n === 0) return null;
  const same = sameRatio(a.left.value, a.right.value, c.left.value, c.right.value);
  if (same) {
    if (format === 'ratio.simplest') {
      if (!termsAreNatural(a.left, a.right)) return calc('ratioNotNatural', '비의 각 항을 자연수로 나타내요.');
      return calc('ratioNotSimplest', '비의 전항과 후항을 더 간단히 나타낼 수 있어요.');
    }
    return calc('ratioNotExact', '비율은 같지만 문제에서 요구한 비로 나타내야 해요.');
  }
  if (sameRatio(a.left.value, a.right.value, c.right.value, c.left.value)) {
    return concept('ratioReversed', '전항과 후항의 순서가 바뀌었어요. 기준량은 \':\' 뒤(후항)에 써요.');
  }
  return null;
}

/** 값이 다른 경우의 자동 규칙 */
function valueRules(a: NumberAnswer, cv: Rational, q: Gradable, format: AnswerFormat): Incorrect | null {
  const v = a.value;
  if (format === 'percent' && cv.n !== 0 && eq(v, div(cv, rational(100)))) {
    return concept('percentNotScaled', '비율을 백분율로 나타낼 때는 100을 곱해요.');
  }
  if ((q.answerType === 'decimal' || q.answerType === 'percent') && cv.n !== 0 && v.n !== 0) {
    for (const k of [-3, -2, -1, 1, 2, 3]) {
      if (eq(v, mul(cv, pow10(k)))) return calc('decimalShift', '소수점의 위치를 다시 확인해 보세요.');
    }
  }
  if (q.answerType === 'fraction' && cv.n !== 0 && v.n !== 0 && !isInteger(cv) && eq(v, rational(cv.d, cv.n))) {
    return concept('reciprocal', '분자와 분모가 뒤바뀌었어요. 어느 수가 분모가 되어야 하는지 다시 생각해 보자.');
  }
  return null;
}

export function grade(q: Gradable, raw: string): GradeResult {
  const parsed = parseAnswer(raw);
  if (!parsed.ok) return { status: 'invalid', reason: parsed.reason };
  const a = parsed.answer;
  const c = parseCorrect(q);
  const format = resolveFormat(q);

  if (isCorrect(a, c, format)) return { status: 'correct' };

  // 1) 문항에 정의된 예상 오답 패턴 (입력 모양 그대로 비교)
  const key = formKey(a);
  for (const p of q.errorPatterns ?? []) {
    const pr = parseAnswer(p.wrongValue);
    if (pr.ok && formKey(pr.answer) === key) {
      return { status: 'incorrect', category: p.category, feedback: p.feedback, ruleId: 'pattern' };
    }
  }

  // 2) 공통 자동 규칙
  let auto: Incorrect | null = null;
  if (c.kind === 'ratio') {
    auto = ratioRules(a, c, format);
  } else if (a.kind === 'ratio') {
    auto = calc('unexpectedRatio', '이 문제는 비가 아니라 수로 답해요.');
  } else if (eq(a.value, c.value)) {
    auto = formRules(a, format);
  } else {
    auto = valueRules(a, c.value, q, format);
  }
  if (auto) return auto;

  return { status: 'incorrect', category: null, feedback: q.hint ?? GENERIC_FEEDBACK, ruleId: 'unclassified' };
}
