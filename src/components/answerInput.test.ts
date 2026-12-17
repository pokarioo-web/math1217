import { describe, expect, it } from 'vitest';
import { EMPTY_INPUT, fromString, keyFromKeyboard, pressKey, selectField, serialize, type KeypadKey } from './answerInput';

const type = (keys: KeypadKey[], s = EMPTY_INPUT) => keys.reduce(pressKey, s);

describe('일반 모드', () => {
  it('키를 이어 붙인다', () => {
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

describe('분수 모드 (D24: 분모 먼저)', () => {
  it("'분수'를 먼저 누르면 분모 칸부터 입력한다", () => {
    const s = type(['/']);
    expect(s).toMatchObject({ mode: 'fraction', field: 'den' });
    expect(serialize(type(['4', '/', '3'], s))).toBe('3/4');
  });

  it('숫자를 먼저 쳤으면 그 숫자는 분자, 커서는 분모 칸', () => {
    const s = type(['3', '/']);
    expect(s).toMatchObject({ mode: 'fraction', num: '3', field: 'den' });
    expect(serialize(type(['4'], s))).toBe('3/4');
  });

  it('분자 칸이 비었을 때 지우기를 누르면 분모 칸으로 돌아간다', () => {
    expect(type(['/', '5', '/', 'back'])).toMatchObject({ den: '', field: 'den' });
  });

  it('빈 분모 칸에서 지우기를 누르면 분수 칸을 닫고 먼저 친 숫자를 돌려준다', () => {
    expect(type(['3', '/', 'back'])).toEqual({ ...EMPTY_INPUT, simple: '3' });
    expect(type(['/', 'back'])).toEqual(EMPTY_INPUT);
  });

  it('칸을 눌러 분자부터 쓸 수도 있다', () => {
    const s = selectField(type(['/']), 'num');
    expect(serialize(type(['2'], s))).toBe('2/');
    expect(selectField(s, 'whole').field).toBe('num'); // 분수에는 자연수 칸이 없다
  });

  it('전체 지우기(C)를 누르면 분수 모드가 꺼진다', () => {
    expect(type(['/', '4', '/', '3', 'clear'])).toEqual(EMPTY_INPUT);
    expect(type(['/', 'clear'])).toEqual(EMPTY_INPUT);
  });

  it('대분수 모드에서도 C를 누르면 대분수 모드가 꺼진다', () => {
    expect(type(['mixed', '1', '/', '4', 'clear'])).toEqual(EMPTY_INPUT);
    expect(type(['mixed', 'clear'])).toEqual(EMPTY_INPUT);
  });

  it('비·소수를 쓰는 중에는 / 를 글자로 이어 붙인다', () => {
    expect(serialize(type(['1', ':', '2', '/', '3']))).toBe('1:2/3');
    expect(serialize(type(['0', '.', '5', '/']))).toBe('0.5/');
  });

  it('분수를 쓰다 대분수 키를 누르면 분모·분자는 두고 자연수 칸으로', () => {
    const s = type(['/', '4', '/', '3', 'mixed']);
    expect(s).toMatchObject({ mode: 'mixed', field: 'whole', den: '4', num: '3' });
    expect(serialize(type(['2'], s))).toBe('2 3/4');
  });
});

describe('대분수 모드', () => {
  it('자연수 → 분모 → 분자 순서로 입력한다 (D24)', () => {
    expect(serialize(type(['mixed', '1', '/', '4', '/', '1']))).toBe('1 1/4');
  });

  it('먼저 친 자연수를 자연수 칸으로 옮기고 분모 칸으로', () => {
    const s = type(['2', 'mixed']);
    expect(s).toMatchObject({ mode: 'mixed', whole: '2', field: 'den' });
    expect(serialize(type(['5', '/', '3'], s))).toBe('2 3/5');
  });

  it('빈 칸에서 지우기를 누르면 앞 칸으로 돌아가 지운다', () => {
    const s = type(['mixed', '1', '2', '/', 'back']);
    expect(s).toMatchObject({ whole: '1', field: 'whole' });
  });

  it('칸을 눌러 선택할 수 있다', () => {
    const s = selectField(type(['mixed', '1', '/', '3', '/', '2']), 'num');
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
    expect(fromString('3/4').mode).toBe('fraction');
    expect(serialize(fromString('1:2'))).toBe('1:2');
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
