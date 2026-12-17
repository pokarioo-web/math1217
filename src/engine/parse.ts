// 단답형 입력 정규화·파싱 (PRD 3.3, 8, 10.4)
//
// 형식이 깨진 입력(빈칸, "1//2", "1..5", "3/0", "05")은 오답이 아니라
// '재입력 유도(흔들림)' 대상이므로 ok:false 로 돌려준다.

import { rational, type Rational } from './rational';

export type NumberAnswer =
  | { kind: 'integer'; text: string; value: Rational }
  | { kind: 'decimal'; text: string; fractionDigits: string; value: Rational }
  | { kind: 'fraction'; num: number; den: number; value: Rational }
  | { kind: 'mixed'; whole: number; num: number; den: number; value: Rational };

export type ParsedAnswer = NumberAnswer | { kind: 'ratio'; left: NumberAnswer; right: NumberAnswer };

export type InvalidReason = 'empty' | 'syntax' | 'zeroDenominator' | 'leadingZero';

export type ParseResult = { ok: true; answer: ParsedAnswer } | { ok: false; reason: InvalidReason };

const INT = /^\d+$/;
const DEC = /^(\d+)\.(\d+)$/;
const FRAC = /^(\d+)\/(\d+)$/;
const MIXED = /^(\d+) (\d+)\/(\d+)$/;

class InvalidInput extends Error {
  constructor(public reason: InvalidReason) {
    super(reason);
  }
}

/** 전각 문자·유사 기호를 바꾸고 공백을 정리한다. 대분수("1 1/4")의 공백 하나만 남긴다. */
export function normalizeInput(raw: string): string {
  let s = raw
    .normalize('NFKC') // 전각 숫자·기호 → 반각
    .replace(/[∶ː]/g, ':')
    .replace(/[⁄∕÷]/g, '/')
    .trim();
  if (/^\d+\s+\d+\s*\/\s*\d+$/.test(s)) {
    // 대분수: 자연수와 분수 사이 공백 하나만 유지
    s = s.replace(/^(\d+)\s+/, '$1 ').replace(/\s*\/\s*/, '/');
  } else {
    s = s.replace(/\s+/g, '');
  }
  return s;
}

function checkLeadingZero(digits: string): void {
  if (digits.length > 1 && digits.startsWith('0')) throw new InvalidInput('leadingZero');
}

function parseNumber(s: string): NumberAnswer {
  if (INT.test(s)) {
    checkLeadingZero(s);
    return { kind: 'integer', text: s, value: rational(Number(s)) };
  }
  let m = DEC.exec(s);
  if (m) {
    const [, intPart, frac] = m as unknown as [string, string, string];
    checkLeadingZero(intPart);
    return {
      kind: 'decimal',
      text: s,
      fractionDigits: frac,
      value: rational(Number(intPart + frac), 10 ** frac.length),
    };
  }
  m = FRAC.exec(s);
  if (m) {
    const [, a, b] = m as unknown as [string, string, string];
    checkLeadingZero(a);
    checkLeadingZero(b);
    const num = Number(a);
    const den = Number(b);
    if (den === 0) throw new InvalidInput('zeroDenominator');
    return { kind: 'fraction', num, den, value: rational(num, den) };
  }
  m = MIXED.exec(s);
  if (m) {
    const [, w, a, b] = m as unknown as [string, string, string, string];
    checkLeadingZero(w);
    checkLeadingZero(a);
    checkLeadingZero(b);
    const whole = Number(w);
    const num = Number(a);
    const den = Number(b);
    if (den === 0) throw new InvalidInput('zeroDenominator');
    if (whole === 0 || num === 0) throw new InvalidInput('syntax');
    return { kind: 'mixed', whole, num, den, value: rational(whole * den + num, den) };
  }
  throw new InvalidInput('syntax');
}

export function parseAnswer(raw: string): ParseResult {
  const s = normalizeInput(raw);
  if (s === '') return { ok: false, reason: 'empty' };
  try {
    const parts = s.split(':');
    if (parts.length === 1) return { ok: true, answer: parseNumber(s) };
    if (parts.length === 2 && parts[0] && parts[1]) {
      return { ok: true, answer: { kind: 'ratio', left: parseNumber(parts[0]), right: parseNumber(parts[1]) } };
    }
    return { ok: false, reason: 'syntax' };
  } catch (e) {
    if (e instanceof InvalidInput) return { ok: false, reason: e.reason };
    throw e;
  }
}

/** 입력한 모양 그대로의 표기 (예상 오답 패턴 비교용). "2/4"와 "1/2"는 서로 다르다. */
export function formKey(a: ParsedAnswer): string {
  switch (a.kind) {
    case 'integer':
    case 'decimal':
      return a.text;
    case 'fraction':
      return `${a.num}/${a.den}`;
    case 'mixed':
      return `${a.whole} ${a.num}/${a.den}`;
    case 'ratio':
      return `${formKey(a.left)}:${formKey(a.right)}`;
  }
}
