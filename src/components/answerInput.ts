// 수학 키패드 입력 상태 (PRD 4.3)
//
// - 일반 모드: 숫자, '/', '.', ':'를 이어 붙인 문자열
// - 대분수 모드: 자연수 칸 / 분자 칸 / 분모 칸을 따로 입력. '/' 키는 다음 칸으로 이동.

export type MixedField = 'whole' | 'num' | 'den';

export interface AnswerInputState {
  mode: 'simple' | 'mixed';
  simple: string;
  whole: string;
  num: string;
  den: string;
  field: MixedField;
}

export type KeypadKey =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '/' | '.' | ':' | 'mixed' | 'back' | 'clear';

export const MAX_SIMPLE_LENGTH = 14;
export const MAX_FIELD_LENGTH = 4;

export const EMPTY_INPUT: AnswerInputState = {
  mode: 'simple',
  simple: '',
  whole: '',
  num: '',
  den: '',
  field: 'whole',
};

const FIELD_ORDER: MixedField[] = ['whole', 'num', 'den'];

function isDigit(k: KeypadKey): boolean {
  return k.length === 1 && k >= '0' && k <= '9';
}

export function pressKey(s: AnswerInputState, key: KeypadKey): AnswerInputState {
  if (key === 'clear') return { ...EMPTY_INPUT, mode: s.mode };

  if (key === 'mixed') {
    if (s.mode === 'mixed') return { ...EMPTY_INPUT };
    // 이미 입력한 자연수가 있으면 자연수 칸으로 옮기고 분자 칸으로 이동
    const whole = /^\d{1,4}$/.test(s.simple) ? s.simple : '';
    return { ...EMPTY_INPUT, mode: 'mixed', whole, field: whole ? 'num' : 'whole' };
  }

  if (s.mode === 'simple') {
    if (key === 'back') return { ...s, simple: s.simple.slice(0, -1) };
    if (s.simple.length >= MAX_SIMPLE_LENGTH) return s;
    return { ...s, simple: s.simple + key };
  }

  // 대분수 모드
  const idx = FIELD_ORDER.indexOf(s.field);
  if (key === 'back') {
    if (s[s.field]) return { ...s, [s.field]: s[s.field].slice(0, -1) };
    if (idx === 0) return s;
    const prev = FIELD_ORDER[idx - 1]!;
    return { ...s, field: prev, [prev]: s[prev].slice(0, -1) };
  }
  if (key === '/') {
    return idx < FIELD_ORDER.length - 1 ? { ...s, field: FIELD_ORDER[idx + 1]! } : s;
  }
  if (isDigit(key)) {
    if (s[s.field].length >= MAX_FIELD_LENGTH) return s;
    return { ...s, [s.field]: s[s.field] + key };
  }
  return s; // 대분수 칸에는 '.', ':'를 넣지 않는다
}

export function selectField(s: AnswerInputState, field: MixedField): AnswerInputState {
  return s.mode === 'mixed' ? { ...s, field } : s;
}

/** 채점기에 넘길 문자열. 대분수는 "1 1/4" */
export function serialize(s: AnswerInputState): string {
  if (s.mode === 'simple') return s.simple;
  if (!s.whole && !s.num && !s.den) return '';
  return `${s.whole} ${s.num}/${s.den}`;
}

/** 저장된 답을 다시 불러올 때 */
export function fromString(raw: string): AnswerInputState {
  const m = /^(\d+) (\d*)\/(\d*)$/.exec(raw);
  if (m) return { ...EMPTY_INPUT, mode: 'mixed', whole: m[1]!, num: m[2]!, den: m[3]!, field: 'den' };
  return { ...EMPTY_INPUT, simple: raw };
}

/** 물리 키보드 → 키패드 키 (PC 접근성, 10.9) */
export function keyFromKeyboard(e: Pick<KeyboardEvent, 'key'>): KeypadKey | 'submit' | null {
  const k = e.key;
  if (/^[0-9]$/.test(k)) return k as KeypadKey;
  if (k === '/' || k === '.' || k === ':') return k;
  if (k === 'Backspace') return 'back';
  if (k === 'Escape' || k === 'Delete') return 'clear';
  if (k === ' ') return 'mixed';
  if (k === 'Enter') return 'submit';
  return null;
}
