import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT, fromString, keyFromKeyboard, pressKey, selectField, serialize, type KeypadKey } from './answerInput';

const type = (keys: KeypadKey[], s = EMPTY_INPUT) => keys.reduce(pressKey, s);

describe('일반 모드', () => {
  it('키를 이어 붙인다', () => {
    expect(serialize(type(['3', '/', '4']))).toBe('3/4');
    expect(serialize(type(['1', '.', '5']))).toBe('1.5');
    expect(serialize(type(['3', ':', '2']))).toBe('3:2');
  });

  it('지우기와 전체 지우기', () => {
    expect(serialize(type(['1', '2', 'back']))).toBe('1');
    expect(serialize(type(['1', '2', 'clear']))).toBe('');
    expect(serialize(type(['back']))).toBe('');
  });

  it('최대 길이를 넘지 않는다', () => {
    const s = type(Array(20).fill('1'));
    expect(serialize(s)).toHaveLength(14);
  });
});

describe('대분수 모드', () => {
  it('자연수 → 분자 → 분모 순서로 입력한다', () => {
    expect(serialize(type(['mixed', '1', '/', '1', '/', '4']))).toBe('1 1/4');
  });

  it('먼저 친 자연수를 자연수 칸으로 옮긴다', () => {
    const s = type(['2', 'mixed']);
    expect(s).toMatchObject({ mode: 'mixed', whole: '2', field: 'num' });
    expect(serialize(type(['3', '/', '5'], s))).toBe('2 3/5');
  });

  it('빈 칸에서 지우기를 누르면 앞 칸으로 돌아가 지운다', () => {
    const s = type(['mixed', '1', '2', '/', 'back']);
    expect(s).toMatchObject({ whole: '1', field: 'whole' });
  });

  it('칸을 눌러 선택할 수 있다', () => {
    const s = selectField(type(['mixed', '1', '/', '2', '/', '3']), 'num');
    expect(serialize(type(['back', '5'], s))).toBe('1 5/3');
  });

  it("'.'와 ':'는 무시한다", () => {
    expect(serialize(type(['mixed', '1', '.', ':']))).toBe('1 /');
  });

  it('대분수 키를 다시 누르면 일반 모드로 돌아가 비운다', () => {
    expect(type(['mixed', '1', 'mixed'])).toEqual(EMPTY_INPUT);
  });

  it('비어 있으면 빈 문자열', () => {
    expect(serialize(type(['mixed']))).toBe('');
  });
});

describe('저장된 답 복원', () => {
  it('대분수와 일반 답을 되돌린다', () => {
    expect(serialize(fromString('1 1/4'))).toBe('1 1/4');
    expect(fromString('1 1/4').mode).toBe('mixed');
    expect(serialize(fromString('3/4'))).toBe('3/4');
  });
});

describe('물리 키보드', () => {
  it.each([
    ['7', '7'],
    ['/', '/'],
    ['Backspace', 'back'],
    ['Escape', 'clear'],
    ['Enter', 'submit'],
    [' ', 'mixed'],
    ['a', null],
  ])('%s → %s', (key, expected) => {
    expect(keyFromKeyboard({ key })).toBe(expected);
  });
});
