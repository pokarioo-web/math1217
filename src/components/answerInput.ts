// 수학 키패드 입력 상태 (PRD 4.3)
//
// - 일반 모드: 숫자, '.', ':'를 이어 붙인 문자열 (비·소수 안의 분수는 '/'를 그대로 이어 붙인다)
// - 분수 모드: 분모 칸 → 분자 칸 순서로 입력 (D24: 교실에서 쓰는 순서대로 분모부터)
// - 대분수 모드: 자연수 칸 → 분모 칸 → 분자 칸. '/' 키는 다음 칸으로 이동.
//   칸은 눌러서 아무 순서로나 고칠 수 있다.

export type MixedField = 'whole' | 'num' | 'den';

export interface AnswerInputState {
  mode: 'simple' | 'fraction' | 'mixed';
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

/** 칸 입력 순서 (D24: 분모 먼저) */
export function fieldOrder(mode: AnswerInputState['mode']): MixedField[] {
  return mode === 'mixed' ? ['whole', 'den', 'num'] : ['den', 'num'];
}

function isDigit(k: KeypadKey): boolean {
  return k.length === 1 && k >= '0' && k <= '9';
}

export function pressKey(s: AnswerInputState, key: KeypadKey): AnswerInputState {
  // 전체 지우기: 분수 칸은 닫고 일반 입력으로 (대분수는 '대분수' 키로 켜고 끄므로 칸을 비우기만 한다)
  if (key === 'clear') return s.mode === 'mixed' ? { ...EMPTY_INPUT, mode: 'mixed' } : { ...EMPTY_INPUT };

  if (key === 'mixed') {
    if (s.mode === 'mixed') return { ...EMPTY_INPUT };
    // 분수를 쓰던 중이면 분모·분자는 두고 자연수 칸으로
    if (s.mode === 'fraction') return { ...s, mode: 'mixed', whole: '', field: 'whole' };
    // 이미 입력한 자연수가 있으면 자연수 칸으로 옮기고 분모 칸으로 이동
    const whole = /^\d{1,4}$/.test(s.simple) ? s.simple : '';
    return { ...EMPTY_INPUT, mode: 'mixed', whole, field: whole ? 'den' : 'whole' };
  }

  if (s.mode === 'simple') {
    if (key === 'back') return { ...s, simple: s.simple.slice(0, -1) };
    // '분수' 키: 비·소수를 쓰는 중이 아니면 분수 칸을 연다. 먼저 친 숫자는 분자로, 커서는 분모 칸.
    if (key === '/' && !/[.:/]/.test(s.simple) && s.simple.length <= MAX_FIELD_LENGTH) {
      return { ...EMPTY_INPUT, mode: 'fraction', num: s.simple, field: 'den' };
    }
    if (s.simple.length >= MAX_SIMPLE_LENGTH) return s;
    return { ...s, simple: s.simple + key };
  }

  // 분수·대분수 모드
  const order = fieldOrder(s.mode);
  const idx = order.indexOf(s.field);
  if (key === 'back') {
    if (s[s.field]) return { ...s, [s.field]: s[s.field].slice(0, -1) };
    if (idx > 0) {
      const prev = order[idx - 1]!;
      return { ...s, field: prev, [prev]: s[prev].slice(0, -1) };
    }
    // 분수 첫 칸(분모)이 비었을 때 지우기: 분수 칸을 닫고 분자로 쓴 숫자는 그대로 돌려준다
    if (s.mode === 'fraction' && !s.den) return { ...EMPTY_INPUT, simple: s.num };
    return s;
  }
  if (key === '/') {
    return idx < order.length - 1 ? { ...s, field: order[idx + 1]! } : s;
  }
  if (isDigit(key)) {
    if (s[s.field].length >= MAX_FIELD_LENGTH) return s;
    return { ...s, [s.field]: s[s.field] + key };
  }
  return s; // 분수·대분수 칸에는 '.', ':'를 넣지 않는다
}

export function selectField(s: AnswerInputState, field: MixedField): AnswerInputState {
  if (s.mode === 'mixed' || (s.mode === 'fraction' && field !== 'whole')) return { ...s, field };
  return s;
}

/** 채점기에 넘길 문자열. 분수는 "3/4", 대분수는 "1 1/4" */
export function serialize(s: AnswerInputState): string {
  if (s.mode === 'simple') return s.simple;
  if (s.mode === 'fraction') return !s.num && !s.den ? '' : `${s.num}/${s.den}`;
  if (!s.whole && !s.num && !s.den) return '';
  return `${s.whole} ${s.num}/${s.den}`;
}

/** 저장된 답을 다시 불러올 때 */
export function fromString(raw: string): AnswerInputState {
  const m = /^(\d+) (\d*)\/(\d*)$/.exec(raw);
  if (m) return { ...EMPTY_INPUT, mode: 'mixed', whole: m[1]!, num: m[2]!, den: m[3]!, field: 'num' };
  const f = /^(\d*)\/(\d*)$/.exec(raw);
  if (f) return { ...EMPTY_INPUT, mode: 'fraction', num: f[1]!, den: f[2]!, field: 'num' };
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
