import { describe, expect, it } from 'vitest';
import { formKey, normalizeInput, parseAnswer } from './parse';

describe('normalizeInput', () => {
  it('공백을 지우고 대분수의 공백 하나만 남긴다', () => {
    expect(normalizeInput(' 1 2 ')).toBe('12');
    expect(normalizeInput(' 3 / 4 ')).toBe('3/4');
    expect(normalizeInput('1   1 / 4')).toBe('1 1/4');
    expect(normalizeInput('3 : 2')).toBe('3:2');
  });

  it('전각 숫자와 기호를 반각으로 바꾼다', () => {
    expect(normalizeInput('１／２')).toBe('1/2');
    expect(normalizeInput('３：２')).toBe('3:2');
  });
});

describe('parseAnswer: 형식 오류는 흔들림 처리 (8장)', () => {
  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['1//2', 'syntax'],
    ['1..5', 'syntax'],
    ['3/0', 'zeroDenominator'],
    ['1 1/0', 'zeroDenominator'],
    ['05', 'leadingZero'],
    ['.5', 'syntax'],
    ['5.', 'syntax'],
    [':3', 'syntax'],
    ['1:2:3', 'syntax'],
    ['abc', 'syntax'],
    ['0 1/2', 'syntax'],
  ])('"%s" → %s', (raw, reason) => {
    expect(parseAnswer(raw)).toEqual({ ok: false, reason });
  });
});

describe('parseAnswer: 정상 입력', () => {
  it('자연수, 소수, 분수, 대분수, 비를 구분한다', () => {
    const kinds = ['12', '0', '1.5', '0.25', '3/4', '1 1/4', '3:2', '1/2:1/3'].map((s) => {
      const r = parseAnswer(s);
      if (!r.ok) throw new Error(s);
      return r.answer.kind;
    });
    expect(kinds).toEqual(['integer', 'integer', 'decimal', 'decimal', 'fraction', 'mixed', 'ratio', 'ratio']);
  });

  it('입력 모양을 그대로 보존한다 (2/4 와 1/2 는 다른 모양)', () => {
    const a = parseAnswer('2/4');
    const b = parseAnswer('1/2');
    if (!a.ok || !b.ok) throw new Error();
    expect(formKey(a.answer)).toBe('2/4');
    expect(formKey(b.answer)).toBe('1/2');
    expect(a.answer.kind !== 'ratio' && b.answer.kind !== 'ratio' && a.answer.value).toEqual({ n: 1, d: 2 });
  });

  it('대분수 값을 계산한다', () => {
    const r = parseAnswer('2 3/4');
    if (!r.ok || r.answer.kind !== 'mixed') throw new Error();
    expect(r.answer.value).toEqual({ n: 11, d: 4 });
  });
});
