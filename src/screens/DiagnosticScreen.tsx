// 화면 2: 단원 진단평가 (PRD 6.3)
//
// 진단 중에는 정답·오답을 알려 주지 않고, 10문항을 모두 푼 뒤 결과 화면에서 한꺼번에 보여 준다.
// 형식이 깨진 입력은 오답으로 넘기지 않고 입력창을 흔들어 다시 입력하게 한다 (8장).

import { useCallback, useEffect, useState } from 'react';
import { AnswerBox } from '../components/AnswerBox';
import { CharacterPopup } from '../components/CharacterPopup';
import {
  fromString,
  keyFromKeyboard,
  pressKey,
  selectField,
  serialize,
  type AnswerInputState,
  type KeypadKey,
} from '../components/answerInput';
import { MathKeypad } from '../components/MathKeypad';
import { MathText } from '../components/MathText';
import { ProgressBar } from '../components/ProgressBar';
import { parseAnswer, type InvalidReason } from '../engine/parse';
import type { Unit } from '../types/curriculum';
import type { DiagnosticSession } from '../types/progress';

interface Props {
  unit: Unit;
  session: DiagnosticSession;
  onChange: (s: DiagnosticSession) => void;
  onFinish: (s: DiagnosticSession) => void;
}

const INVALID_MESSAGE: Record<InvalidReason, string> = {
  empty: '답을 입력해 주세요.',
  syntax: '입력한 모양을 다시 확인해 주세요.',
  zeroDenominator: '분모에는 0을 쓸 수 없어요.',
  leadingZero: '수의 맨 앞자리에는 0을 쓰지 않아요.',
};

export function DiagnosticScreen({ unit, session, onChange, onFinish }: Props) {
  const index = session.currentIndex;
  const total = session.questionIds.length;
  const qid = session.questionIds[index]!;
  const question = unit.diagnosticQuestions.find((q) => q.qid === qid)!;
  const isLast = index === total - 1;
  const [resumed] = useState(() => Object.keys(session.answers).length > 0 || index > 0);
  const [intro, setIntro] = useState(true);
  const [cheered, setCheered] = useState(() => index >= total - 3);

  const [input, setInput] = useState<AnswerInputState>(() => fromString(session.answers[qid] ?? ''));
  const [shake, setShake] = useState(0);
  const [message, setMessage] = useState('');

  // 문항이 바뀌면 저장된 답을 불러온다
  useEffect(() => {
    setInput(fromString(session.answers[qid] ?? ''));
    setMessage('');
  }, [qid]); // 같은 문항 안에서 답을 저장할 때는 다시 불러오지 않는다

  const onKey = useCallback((k: KeypadKey) => {
    setMessage('');
    setInput((s) => pressKey(s, k));
  }, []);

  const goTo = useCallback(
    (nextIndex: number, answers = session.answers) => {
      onChange({ ...session, answers, currentIndex: nextIndex, updatedAt: new Date().toISOString() });
    },
    [onChange, session],
  );

  const submit = useCallback(() => {
    const raw = serialize(input);
    const parsed = parseAnswer(raw);
    if (!parsed.ok) {
      setMessage(INVALID_MESSAGE[parsed.reason]);
      setShake((n) => n + 1);
      return;
    }
    const answers = { ...session.answers, [qid]: raw };
    if (isLast) {
      onFinish({ ...session, answers, updatedAt: new Date().toISOString() });
    } else {
      goTo(index + 1, answers);
    }
  }, [goTo, index, input, isLast, onFinish, qid, session]);

  const prev = () => {
    // 이전 문제로 갈 때도 지금 입력한 답은 남겨 둔다
    const raw = serialize(input);
    const answers = raw ? { ...session.answers, [qid]: raw } : session.answers;
    goTo(index - 1, answers);
  };

  // PC 키보드 입력 (10.9)
  useEffect(() => {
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
  }, [onKey, submit]);

  return (
    <main className="screen diagnostic">
      {/* D13·D14: 시작할 때 인사, 마지막 3문제 앞에서 응원 팝업 */}
      {intro && (
        <CharacterPopup
          mood="hello"
          title={resumed ? '이어서 풀어 볼까요?' : `${unit.grade}-${unit.semester} ${unit.title} 진단평가`}
          actions={[{ label: resumed ? '이어서 풀기' : '시작하기', onClick: () => setIntro(false), primary: true }]}
        >
          <p>
            {resumed
              ? `${index + 1}번 문제부터 이어서 풀어요.`
              : `${total}문제를 풀어요. 정답은 다 푼 뒤에 몇 번을 틀렸는지만 알려 줄게요. 천천히 생각해서 풀어 봐요!`}
          </p>
        </CharacterPopup>
      )}
      {!intro && !cheered && index === total - 3 && (
        <CharacterPopup
          mood="fighting"
          title="마지막 3문제! 힘내요"
          actions={[{ label: '계속 풀기', onClick: () => setCheered(true), primary: true }]}
        >
          <p>거의 다 왔어요. 끝까지 집중해 봐요!</p>
        </CharacterPopup>
      )}
      <div className="diag-top">

        <span className="diag-count">
          <strong>{index + 1}</strong> / {total}
        </span>
        <ProgressBar value={index + 1} max={total} label="진단평가 진행" />
      </div>

      <div className="solve-layout">
        <section className="question-card card">
          <p className="question-no">문제 {index + 1}</p>
          <p className="question-text">
            <MathText text={question.questionText} />
          </p>
          <AnswerBox
            key={`${qid}-${shake}`}
            input={input}
            unit={question.unit}
            shake={shake > 0}
            onSelectField={(f) => setInput((s) => selectField(s, f))}
          />
          <p className="input-message" role="alert">
            {message}
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn-ghost" onClick={prev} disabled={index === 0}>
              이전 문제
            </button>
            <button type="button" className="btn btn-primary" onClick={submit}>
              {isLast ? '결과 확인하기' : '다음 문제'}
            </button>
          </div>
        </section>

        <MathKeypad mixedMode={input.mode === 'mixed'} slotMode={input.mode !== 'simple'} onKey={onKey} onSubmit={submit} submitLabel={isLast ? '결과' : '확인'} />
      </div>
    </main>
  );
}
