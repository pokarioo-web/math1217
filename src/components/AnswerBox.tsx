// 답안 입력 박스: 입력값을 분수·소수·비 모양대로 크게 보여 준다

import type { AnswerInputState, MixedField } from './answerInput';
import { Fraction } from './MathText';

interface Props {
  input: AnswerInputState;
  unit?: string;
  shake: boolean;
  status?: 'correct' | 'incorrect';
  onSelectField: (f: MixedField) => void;
}

function Slot({ value, active, onClick, label }: { value: string; active: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className={`slot${active ? ' slot-active' : ''}`} onClick={onClick} aria-label={label}>
      {value || ' '}
    </button>
  );
}

function renderSimple(text: string) {
  if (text === '') return <span className="answer-placeholder">답을 입력하세요</span>;
  // 비(:)의 양쪽과 분수를 나눠 그린다
  return text.split(/(:)/).map((part, i) => {
    if (part === ':') return <span key={i} className="ratio-colon">:</span>;
    const slash = part.indexOf('/');
    if (slash >= 0) {
      return <Fraction key={i} num={part.slice(0, slash) || ' '} den={part.slice(slash + 1) || ' '} />;
    }
    return <span key={i}>{part}</span>;
  });
}

export function AnswerBox({ input, unit, shake, status, onSelectField }: Props) {
  const cls = ['answer-box', shake && 'shake', status && `answer-${status}`].filter(Boolean).join(' ');
  return (
    <div className={cls} aria-live="polite">
      <div className="answer-value">
        {input.mode === 'simple' ? (
          <>
            {renderSimple(input.simple)}
            <span className="caret" aria-hidden="true" />
          </>
        ) : (
          <span className="frac-wrap">
            {input.mode === 'mixed' && (
              <Slot value={input.whole} active={input.field === 'whole'} onClick={() => onSelectField('whole')} label="자연수 칸" />
            )}
            <span className="frac">
              <Slot value={input.num} active={input.field === 'num'} onClick={() => onSelectField('num')} label="분자 칸" />
              <span className="frac-bar" aria-hidden="true" />
              <Slot value={input.den} active={input.field === 'den'} onClick={() => onSelectField('den')} label="분모 칸" />
            </span>
          </span>
        )}
      </div>
      {unit && <span className="answer-unit">{unit}</span>}
    </div>
  );
}
