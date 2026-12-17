// 선수 계단 기초학습 4스텝 (PRD 4.2, 10.7)
//   ① 핵심 개념 한눈에 보기 → ② 대표 예제 → ③ 기초 연습(정답 3개 + 더 풀기) → ④ 확인 퀴즈(3문항 모두 정답)

import { useEffect, useMemo, useRef, useState } from 'react';
import { CharacterPopup } from '../components/CharacterPopup';
import { Diagram } from '../components/Diagram';
import { MathText } from '../components/MathText';
import { KeyboardActive } from '../components/keyboardActive';
import { SolveCard } from '../components/SolveCard';
import { nextPracticeQuestion } from '../engine/generators';
import { selectFromPool } from '../engine/selector';
import type { ConceptKind, ConceptStep, PrerequisiteNode, Question } from '../types/curriculum';

export const MINI_CHALLENGE = 3;
export const RETRY_PRACTICE = 2;
export const QUIZ_SIZE = 3;

type Step = 1 | 2 | 3 | 4;

const STEP_NAMES = ['개념 보기', '대표 예제', '기초 연습', '확인 퀴즈'] as const;

interface Props {
  node: PrerequisiteNode;
  initialStep: Step;
  seenQuizIds: string[];
  onStep: (s: Step) => void;
  onPracticeSolved: () => void;
  onSeenQuiz: (ids: string[]) => void;
  onAnswer: (correct: boolean) => void;
  onMastered: () => void;
}

/**
 * D19: 끝낸 단계(진행 단계보다 앞)는 눌러서 다시 볼 수 있다. 진행 중인 단계를 누르면 돌아온다.
 * step: 실제 진행 단계, viewing: 지금 화면에 보이는 단계
 */
function StepIndicator({ step, viewing, onSelect }: { step: Step; viewing: Step; onSelect: (s: Step) => void }) {
  return (
    <ol className="steps" aria-label="학습 단계">
      {STEP_NAMES.map((name, i) => {
        const n = (i + 1) as Step;
        const done = n < step;
        const cls = [done ? 'step-done' : n === step ? 'step-now' : '', n === viewing && 'step-viewing'].filter(Boolean).join(' ');
        // D23: 통과 = 초록 + ✓, 지금 = 파랑, 아직 = 회색
        const content = (
          <>
            <span className="step-no" aria-hidden={done || undefined}>
              {done ? '✓' : n}
            </span>{' '}
            {name}
            {done && <span className="sr-only"> (통과)</span>}
          </>
        );
        return (
          <li key={name}>
            {done || (n === step && viewing !== step) ? (
              <button
                type="button"
                className={`step-pill step-button ${cls}`}
                aria-current={n === viewing ? 'step' : undefined}
                title={done ? `${name} 다시 보기` : '지금 단계로 돌아가기'}
                onClick={() => onSelect(n)}
              >
                {content}
              </button>
            ) : (
              <span className={`step-pill ${cls}`} aria-current={n === viewing ? 'step' : undefined}>
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** 복습 중일 때 위에 붙는 안내 줄 */
function ReviewBar({ name, onBack }: { name: string; onBack: () => void }) {
  return (
    <div className="review-bar" role="status">
      <span>
        <strong>복습 중</strong> · 이미 끝낸 「{name}」 단계를 다시 보고 있어요.
      </span>
      <button type="button" className="btn btn-primary" onClick={onBack}>
        하던 단계로 돌아가기
      </button>
    </div>
  );
}

const KIND_LABEL: Record<ConceptKind, string> = {
  idea: '핵심 개념',
  life: '생활 속 예시',
  picture: '그림으로 보기',
  rule: '규칙 정리',
  caution: '이런 실수 조심',
  think: '생각해 보기',
};

function ConceptCard({ step, no, scrollOnShow = false }: { step: ConceptStep; no: number; scrollOnShow?: boolean }) {
  const kind = step.kind ?? 'idea';
  const [revealed, setRevealed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  // '다음 개념 보기'로 새로 나온 카드는 머리가 헤더 바로 아래 오도록 스크롤한다.
  // 버튼은 화면 아래에 붙어 있으므로(.concept-actions) 카드를 읽고 바로 누를 수 있다.
  useEffect(() => {
    if (scrollOnShow) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [scrollOnShow]);
  return (
    <article ref={ref} className={`concept-card card concept-${kind}`}>
      <span className="concept-no">{no}</span>
      <p className="concept-kind">{KIND_LABEL[kind]}</p>
      <p>
        <MathText text={step.text} emphasize />
      </p>
      {step.diagram && <Diagram diagram={step.diagram} />}
      {step.reveal &&
        (revealed ? (
          <p className="concept-reveal">
            <MathText text={step.reveal} emphasize />
          </p>
        ) : (
          <button type="button" className="btn btn-ghost concept-reveal-btn" onClick={() => setRevealed(true)}>
            답 확인하기
          </button>
        ))}
    </article>
  );
}

function ConceptView({ node, onDone, review = false }: { node: PrerequisiteNode; onDone: () => void; review?: boolean }) {
  const [shown, setShown] = useState(review ? node.conceptSteps.length : 1);
  const all = shown >= node.conceptSteps.length;
  return (
    <section className="concept">
      {node.conceptSteps.slice(0, shown).map((c, i) => (
        <ConceptCard key={i} step={c} no={i + 1} scrollOnShow={!review && i > 0 && i === shown - 1} />
      ))}
      <div className="btn-row concept-actions">
        {all ? (
          <button type="button" className="btn btn-primary cta" onClick={onDone}>
            {review ? '하던 단계로 돌아가기' : '대표 예제 풀어 보기'}
          </button>
        ) : (
          <button type="button" className="btn btn-primary cta" onClick={() => setShown((n) => n + 1)}>
            다음 개념 보기 ({shown}/{node.conceptSteps.length})
          </button>
        )}
      </div>
    </section>
  );
}

function ExampleView({ node, onDone, review = false }: { node: PrerequisiteNode; onDone: () => void; review?: boolean }) {
  const ex = node.workedExample;
  const [shown, setShown] = useState(review ? (ex?.steps.length ?? 1) : 1);
  if (!ex) {
    return (
      <button type="button" className="btn btn-primary cta" onClick={onDone}>
        기초 연습으로
      </button>
    );
  }
  const all = shown >= ex.steps.length;
  const body = (
    <>
      <p className="question-text">
        <MathText text={ex.questionText} />
      </p>
      <ol className="example-steps">
        {ex.steps.slice(0, shown).map((s, i) => (
          <li key={i}>
            <MathText text={s} emphasize />
          </li>
        ))}
      </ol>
    </>
  );
  if (!all) {
    return (
      <section className="question-card card">
        <p className="question-no">대표 예제</p>
        {body}
        <button type="button" className="btn btn-primary cta" onClick={() => setShown((n) => n + 1)}>
          풀이 다음 단계 보기
        </button>
      </section>
    );
  }
  return (
    <SolveCard
      question={{ ...ex.blank, questionText: ex.questionText }}
      heading="대표 예제: 마지막 답을 직접 입력해 보세요"
      body={body}
      retryOnWrong
      nextLabel={review ? '하던 단계로 돌아가기' : '기초 연습 시작'}
      onNext={(correct) => correct && onDone()}
    />
  );
}

function PracticeView({
  node,
  target,
  onAnswer,
  onSolved,
  onQuiz,
  review = false,
}: {
  node: PrerequisiteNode;
  target: number;
  onAnswer: (correct: boolean) => void;
  onSolved: () => void;
  onQuiz: () => void;
  /** 복습: 목표 없이 연습 문제를 풀고, onQuiz 대신 하던 단계로 돌아간다 */
  review?: boolean;
}) {
  const [question, setQuestion] = useState<Question>(() => nextPracticeQuestion(node.practicePool));
  const [correctCount, setCorrectCount] = useState(0);
  const [extra, setExtra] = useState(review);
  const [extraCount, setExtraCount] = useState(0);
  const cleared = correctCount >= target;

  const next = () => setQuestion((q) => nextPracticeQuestion(node.practicePool, undefined, q.questionText));

  if (cleared && !extra) {
    return (
      <CharacterPopup
        mood="ureka"
        tone="correct"
        title="미니 챌린지 완료!"
        actions={[
          { label: '확인 퀴즈 풀기', onClick: onQuiz, primary: true },
          {
            label: '연습 문제 더 풀기',
            onClick: () => {
              setExtra(true);
              next();
            },
          },
        ]}
      >
        <p>정답 {target}개를 모두 채웠어요. 확인 퀴즈로 가거나, 더 연습하고 싶으면 계속 풀어도 돼요.</p>
      </CharacterPopup>
    );
  }

  return (
    <>
      {extra && !review && (
        <div className="practice-extra">
          <span>추가 연습 {extraCount}문제</span>
          <button type="button" className="btn btn-primary cta" onClick={onQuiz}>
            확인 퀴즈 풀기
          </button>
        </div>
      )}
      <SolveCard
        key={question.qid}
        question={question}
        heading={
          extra ? '연습 문제' : (
            <>
              미니 챌린지 · 정답 <b>{correctCount}</b> / {target}
            </>
          )
        }
        onGraded={(correct) => {
          onAnswer(correct);
          if (extra) setExtraCount((n) => n + 1);
          if (correct) onSolved();
        }}
        onNext={(correct) => {
          // 정답 피드백을 본 뒤에 개수를 올려야 마지막 문제의 '정답이에요!'가 가려지지 않는다
          if (correct) setCorrectCount((n) => n + 1);
          next();
        }}
        nextLabel="다음 문제"
        // D16: 기초 연습은 틀려도 정답을 보여 주지 않고 힌트를 보고 같은 문제를 다시 푼다
        retryOnWrong
      />
    </>
  );
}

function QuizView({
  node,
  seenQuizIds,
  onSeenQuiz,
  onAnswer,
  onPassed,
  onFailed,
}: {
  node: PrerequisiteNode;
  seenQuizIds: string[];
  onSeenQuiz: (ids: string[]) => void;
  onAnswer: (correct: boolean) => void;
  onPassed: () => void;
  onFailed: () => void;
}) {
  // 퀴즈를 시작할 때 한 번만 문항을 고른다
  const selection = useMemo(() => selectFromPool(node.masteryQuiz, seenQuizIds, QUIZ_SIZE), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [finished, setFinished] = useState(false);
  const question = selection.questions[index]!;

  if (finished) {
    return (
      <CharacterPopup
        mood="fighting"
        title={`${QUIZ_SIZE}문항 중 ${right}개 맞혔어요`}
        actions={[{ label: '연습하러 가기', onClick: onFailed, primary: true }]}
      >
        <p>조금만 더! 연습 문제 {RETRY_PRACTICE}개를 더 맞히고 새 퀴즈에 다시 도전해요.</p>
      </CharacterPopup>
    );
  }

  return (
    <SolveCard
      key={question.qid}
      question={question}
      heading={`확인 퀴즈 ${index + 1} / ${QUIZ_SIZE}`}
      onGraded={(correct) => {
        if (index === 0) onSeenQuiz(selection.nextSeenIds);
        onAnswer(correct);
        if (correct) setRight((n) => n + 1);
      }}
      onNext={(correct) => {
        if (index < QUIZ_SIZE - 1) {
          setIndex((i) => i + 1);
          return;
        }
        const total = right; // 마지막 문항 정답은 onGraded에서 이미 더해졌다
        if (total === QUIZ_SIZE && correct) onPassed();
        else setFinished(true);
      }}
      nextLabel={index < QUIZ_SIZE - 1 ? '다음 문제' : '결과 보기'}
    />
  );
}

export function NodeLearning({ node, initialStep, seenQuizIds, onStep, onPracticeSolved, onSeenQuiz, onAnswer, onMastered }: Props) {
  const [step, setStepState] = useState<Step>(initialStep);
  const [practiceTarget, setPracticeTarget] = useState(MINI_CHALLENGE);
  const [round, setRound] = useState(0); // 퀴즈·연습을 새로 시작할 때 화면을 초기화
  const setStep = (s: Step) => {
    setStepState(s);
    onStep(s);
    window.scrollTo({ top: 0 });
  };

  // D19: 끝낸 단계 복습. 하던 단계 화면은 숨겨 둔 채 유지해서 정답 개수 같은 진행이 사라지지 않게 한다.
  const [review, setReview] = useState<Step | null>(null);
  const viewing = review ?? step;
  const selectStep = (s: Step) => {
    setReview(s < step ? s : null);
    window.scrollTo({ top: 0 });
  };
  const backToCurrent = () => selectStep(step);

  return (
    <div className="node-learning">
      <StepIndicator step={step} viewing={viewing} onSelect={selectStep} />
      {review !== null && (
        <div className="review">
          <ReviewBar name={STEP_NAMES[review - 1]!} onBack={backToCurrent} />
          {review === 1 && <ConceptView node={node} review onDone={backToCurrent} />}
          {review === 2 && <ExampleView node={node} review onDone={backToCurrent} />}
          {review === 3 && (
            <PracticeView node={node} target={0} review onAnswer={onAnswer} onSolved={onPracticeSolved} onQuiz={backToCurrent} />
          )}
        </div>
      )}
      <KeyboardActive.Provider value={review === null}>
        <div hidden={review !== null}>
      {step === 1 && <ConceptView node={node} onDone={() => setStep(2)} />}
      {step === 2 && <ExampleView node={node} onDone={() => setStep(3)} />}
      {step === 3 && (
        <PracticeView
          key={`p${round}`}
          node={node}
          target={practiceTarget}
          onAnswer={onAnswer}
          onSolved={onPracticeSolved}
          onQuiz={() => {
            setRound((r) => r + 1);
            setStep(4);
          }}
        />
      )}
      {step === 4 && (
        <QuizView
          key={`q${round}`}
          node={node}
          seenQuizIds={seenQuizIds}
          onSeenQuiz={onSeenQuiz}
          onAnswer={onAnswer}
          onPassed={onMastered}
          onFailed={() => {
            setPracticeTarget(RETRY_PRACTICE);
            setRound((r) => r + 1);
            setStep(3);
          }}
        />
      )}
        </div>
      </KeyboardActive.Provider>
    </div>
  );
}
