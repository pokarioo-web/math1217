// 한 문항 풀기 + 즉시 채점 피드백 (계단 체크·대표 예제·기초 연습·확인 퀴즈 공용)

import { useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { grade, type GradeResult } from '../engine/grade';
import type { InvalidReason } from '../engine/parse';
import type { BlankAnswer, Question } from '../types/curriculum';
import { AnswerBox } from './AnswerBox';
import { CharacterPopup } from './CharacterPopup';
import { KeyboardActive } from './keyboardActive';
import {
  EMPTY_INPUT,
  keyFromKeyboard,
  pressKey,
  selectField,
  serialize,
  type AnswerInputState,
  type KeypadKey,
} from './answerInput';
import { MathKeypad } from './MathKeypad';
import { MathText } from './MathText';

const INVALID_MESSAGE: Record<InvalidReason, string> = {
  empty: '답을 입력해 주세요.',
  syntax: '입력한 모양을 다시 확인해 주세요.',
  zeroDenominator: '분모에는 0을 쓸 수 없어요.',
  leadingZero: '수의 맨 앞자리에는 0을 쓰지 않아요.',
};

const CATEGORY_LABEL = { concept: '개념 부족', calculation: '계산 부족' } as const;

type Gradable = (Question | (BlankAnswer & { questionText?: string; unit?: string })) & { hint?: string };

interface Props {
  question: Gradable;
  /** 문항 위에 붙일 머리말 (예: "문제 2 / 3") */
  heading?: ReactNode;
  /** 문항 지문 대신 보여 줄 내용 (대표 예제처럼 풀이를 먼저 보여 줄 때) */
  body?: ReactNode;
  /** 채점 직후 한 번 호출 */
  onGraded?: (correct: boolean, result: GradeResult, answer: string) => void;
  /** 피드백을 본 뒤 '다음' */
  onNext: (correct: boolean) => void;
  nextLabel?: string;
  /** 틀리면 다음으로 넘어가지 않고 다시 풀게 한다 (대표 예제) */
  retryOnWrong?: boolean;
}

export function SolveCard({ question, heading, body, onGraded, onNext, nextLabel = '다음', retryOnWrong = false }: Props) {
  const [input, setInput] = useState<AnswerInputState>(EMPTY_INPUT);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [message, setMessage] = useState('');
  const [shake, setShake] = useState(0);
  const correct = result?.status === 'correct';
  const graded = result !== null && result.status !== 'invalid';

  const reset = () => {
    setInput(EMPTY_INPUT);
    setResult(null);
    setMessage('');
  };

  const submit = useCallback(() => {
    if (graded) {
      if (!correct && retryOnWrong) reset();
      else onNext(correct);
      return;
    }
    const answer = serialize(input);
    const r = grade(question, answer);
    if (r.status === 'invalid') {
      setMessage(INVALID_MESSAGE[r.reason]);
      setShake((n) => n + 1);
      return;
    }
    setResult(r);
    setMessage('');
    onGraded?.(r.status === 'correct', r, answer);
  }, [correct, graded, input, onGraded, onNext, question, retryOnWrong]);

  const onKey = useCallback(
    (k: KeypadKey) => {
      if (graded) return;
      setMessage('');
      setInput((s) => pressKey(s, k));
    },
    [graded],
  );

  const keyboardActive = useContext(KeyboardActive);
  useEffect(() => {
    if (!keyboardActive) return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keyFromKeyboard(e);
      if (!k) return;
      e.preventDefault();
      if (k === 'submit') submit();
      else onKey(k);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [keyboardActive, onKey, submit]);

  const actionLabel = !graded ? '확인' : !correct && retryOnWrong ? '다시 풀어보기' : nextLabel;

  return (
    <div className="solve-layout">
      <section className="question-card card">
        {heading && <p className="question-no">{heading}</p>}
        {body ?? (
          <p className="question-text">
            <MathText text={question.questionText ?? ''} />
          </p>
        )}
        <AnswerBox
          key={shake}
          input={input}
          unit={question.unit}
          shake={shake > 0}
          status={graded ? (correct ? 'correct' : 'incorrect') : undefined}
          onSelectField={(f) => setInput((s) => selectField(s, f))}
        />
        <div className="feedback" role="status" aria-live="polite">
          {message && <p className="input-message">{message}</p>}
        </div>
        {/* D14: 채점 결과는 캐릭터와 함께 팝업으로 */}
        {result?.status === 'correct' && (
          <CharacterPopup mood="ureka" tone="correct" title="정답이에요!" actions={[{ label: actionLabel, onClick: submit, primary: true }]} />
        )}
        {result?.status === 'incorrect' && (
          <CharacterPopup
            mood="question"
            tone="incorrect"
            title={retryOnWrong ? '다시 한번 생각해 봐요' : '아쉬워요, 같이 확인해 봐요'}
            actions={[{ label: actionLabel, onClick: submit, primary: true }]}
          >
            {retryOnWrong ? (
              // D16: 다시 풀 때는 정답을 숨기고 힌트만 준다
              <div className="popup-hint">
                <p className="popup-hint-label">힌트</p>
                <p>
                  <MathText text={result.feedback} emphasize />
                </p>
                {question.hint && question.hint !== result.feedback && (
                  <p>
                    <MathText text={question.hint} emphasize />
                  </p>
                )}
              </div>
            ) : (
              <p>
                {result.category && <strong className={`category category-${result.category}`}>{CATEGORY_LABEL[result.category]}</strong>}{' '}
                <MathText text={result.feedback} emphasize />
              </p>
            )}
            {!retryOnWrong && (
              <p className="feedback-answer">
                정답 <b><MathText text={question.correctAnswer} /></b>
                {question.unit && ` ${question.unit}`}
              </p>
            )}
          </CharacterPopup>
        )}
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={submit}>
            {actionLabel}
          </button>
        </div>
      </section>
      <MathKeypad mixedMode={input.mode === 'mixed'} slotMode={input.mode !== 'simple'} onKey={onKey} onSubmit={submit} submitLabel={actionLabel} />
    </div>
  );
}
