// 전용 수학 키패드 (PRD 4.3)

import type { KeypadKey } from './answerInput';

interface Props {
  mixedMode: boolean;
  /** 분수·대분수 칸에 입력 중이면 '분수' 키가 '다음 칸'이 된다 */
  slotMode?: boolean;
  onKey: (k: KeypadKey) => void;
  onSubmit: () => void;
  submitLabel?: string;
}

const ROWS: { key: KeypadKey; label: string; aria?: string; cls?: string }[][] = [
  [
    { key: '7', label: '7' },
    { key: '8', label: '8' },
    { key: '9', label: '9' },
    { key: 'back', label: '⌫', aria: '한 글자 지우기', cls: 'key-fn' },
  ],
  [
    { key: '4', label: '4' },
    { key: '5', label: '5' },
    { key: '6', label: '6' },
    { key: 'clear', label: 'C', aria: '전체 지우기', cls: 'key-fn' },
  ],
  [
    { key: '1', label: '1' },
    { key: '2', label: '2' },
    { key: '3', label: '3' },
    { key: '/', label: '분수', cls: 'key-sym key-word' },
  ],
  [
    { key: '0', label: '0' },
    { key: '.', label: '.', aria: '소수점', cls: 'key-sym' },
    { key: ':', label: ':', aria: '비', cls: 'key-sym' },
    { key: 'mixed', label: '대분수', aria: '대분수 입력 전환', cls: 'key-sym key-word' },
  ],
];

export function MathKeypad({ mixedMode, slotMode = mixedMode, onKey, onSubmit, submitLabel = '확인' }: Props) {
  return (
    <div className="keypad" role="group" aria-label="수학 키패드">
      {ROWS.flat().map(({ key, label, aria, cls }) => (
        <button
          key={key}
          type="button"
          className={`key ${cls ?? ''}${key === 'mixed' && mixedMode ? ' key-on' : ''}`}
          aria-label={aria ?? label}
          aria-pressed={key === 'mixed' ? mixedMode : undefined}
          // 터치 시 포커스로 인한 OS 키보드 팝업·확대를 막는다
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => onKey(key)}
        >
          {key === '/' && slotMode ? '다음 칸' : label}
        </button>
      ))}
      <button type="button" className="key key-submit" onPointerDown={(e) => e.preventDefault()} onClick={onSubmit}>
        {submitLabel}
      </button>
    </div>
  );
}
