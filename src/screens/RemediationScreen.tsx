// 화면 4: 선수학습 계단 (계단별 진단 체크 → 4스텝 기초학습, PRD 3.1 3~5단계, 6.5)

import { useState } from 'react';
import { CharacterPopup } from '../components/CharacterPopup';
import { LadderMap } from '../components/LadderMap';
import { ProgressBar } from '../components/ProgressBar';
import { SolveCard } from '../components/SolveCard';
import { PREREQUISITE_NODES, nodeLabel } from '../data/nodes';
import {
  addPracticeSolved,
  completeNode,
  currentNodeId,
  currentPhase,
  remediationProgress,
  setLearningStep,
  setSeenQuizIds,
  submitCheck,
  type FlowResult,
} from '../engine/remediationFlow';
import { displayStep } from '../engine/remediation';
import { selectFromPool } from '../engine/selector';
import type { PrerequisiteNode, Unit } from '../types/curriculum';
import type { Notice } from '../components/Notice';
import type { ProgressData } from '../types/progress';
import { NodeLearning } from './NodeLearning';

export const CHECK_SIZE = 2;

interface Props {
  unit: Unit;
  progress: ProgressData;
  update: (fn: (p: ProgressData) => ProgressData) => void;
  onAnswer: (correct: boolean) => void;
  onNotice: (n: Notice) => void;
  onRetake: () => void;
  onHome: () => void;
}

function CheckPhase({
  node,
  step,
  seenIds,
  onDone,
}: {
  node: PrerequisiteNode;
  step: number;
  seenIds: string[];
  onDone: (passed: boolean, nextSeenIds: string[]) => void;
}) {
  const [selection] = useState(() => selectFromPool(node.checkQuestions, seenIds, CHECK_SIZE));
  const [index, setIndex] = useState(0);
  const [allRight, setAllRight] = useState(true);
  const q = selection.questions[index]!;
  return (
    <>
      <p className="phase-intro">
        <span>
          <strong>{step}계단</strong> {nodeLabel(node.id)} · 잘 알고 있는지 {CHECK_SIZE}문제로 확인해요.
        </span>
      </p>
      <SolveCard
        key={q.qid}
        question={q}
        heading={`${step}계단 진단 체크 ${index + 1} / ${CHECK_SIZE}`}
        onGraded={(correct) => {
          if (!correct) setAllRight(false);
        }}
        onNext={(correct) => {
          if (index < CHECK_SIZE - 1) setIndex((i) => i + 1);
          else onDone(allRight && correct, selection.nextSeenIds);
        }}
        nextLabel={index < CHECK_SIZE - 1 ? '다음 문제' : '계속'}
      />
    </>
  );
}

/** 지금 세션에서 다음에 할 일 안내 문장 */
export function describeNext(unit: Unit, p: ProgressData): string | null {
  const s = p.activeSession;
  if (s?.kind !== 'remediation' || s.unitId !== unit.id) return null;
  const id = currentNodeId(s);
  if (!id) return null;
  return currentPhase(s) === 'check'
    ? `${displayStep(unit, s.descent.currentStep)}계단 「${nodeLabel(id)}」을 잘 알고 있는지 ${CHECK_SIZE}문제로 확인해요.`
    : `「${nodeLabel(id)}」 기초를 개념 → 예제 → 연습 → 퀴즈 4단계로 차근차근 다져요.`;
}

/** 역추적 진행 이벤트를 팝업 안내로 (D14). allDone은 완료 화면 팝업이 대신한다. */
function noticeFor(unit: Unit, r: FlowResult): Notice | null {
  if (r.events.some((e) => e.type === 'allDone')) return null;
  const next = describeNext(unit, r.progress);
  for (const e of r.events) {
    if (e.type === 'nodeMastered')
      return { mood: 'ureka', title: `${displayStep(unit, e.step)}계단 기초 다지기 완료!`, body: next ? `잘했어요! 이제 ${next}` : undefined };
    if (e.type === 'descended')
      return { mood: 'fighting', title: '한 계단 더 내려가 볼게요', body: next ?? undefined };
    if (e.type === 'checkPassed') return { mood: 'ureka', title: '이 계단은 탄탄해요! 통과!', body: next ?? undefined };
  }
  // 마지막 계단까지 확인을 못 넘으면 이벤트 없이 학습이 시작된다
  const s = r.progress.activeSession;
  if (s?.kind === 'remediation' && currentPhase(s) === 'learn' && next)
    return { mood: 'fighting', title: '여기서부터 기초를 다져요', body: next };
  return null;
}

export function RemediationScreen({ unit, progress, update, onAnswer, onNotice, onRetake, onHome }: Props) {
  const session = progress.activeSession?.kind === 'remediation' && progress.activeSession.unitId === unit.id ? progress.activeSession : null;
  const record = progress.unitRecords[unit.id];
  const queue = record?.activeRemediationQueue ?? [];
  const { done, total } = remediationProgress(unit, progress);

  const apply = (r: FlowResult) => {
    update(() => r.progress);
    const n = noticeFor(unit, r);
    if (n) onNotice(n);
    window.scrollTo({ top: 0 });
  };

  if (!session) {
    return (
      <main className="screen remediation">
        <LadderMap unit={unit} queue={queue} progress={progress} />
        <CharacterPopup
          mood="ureka"
          tone="correct"
          title="선수 계단을 모두 정복했어요!"
          actions={[
            { label: '새 문제로 다시 응시', onClick: onRetake, primary: true },
            { label: '홈으로', onClick: onHome },
          ]}
        >
          <p>
            이제 {unit.grade}-{unit.semester} {unit.title} 단원에 새 문제로 다시 도전해 봐요.
          </p>
        </CharacterPopup>
      </main>
    );
  }

  const phase = currentPhase(session);
  const nodeId = currentNodeId(session)!;
  const node = PREREQUISITE_NODES[nodeId]!;
  const nodeProgress = progress.nodeProgress[nodeId];

  return (
    <main className="screen remediation">
      <div className="remed-top">
        <span className="remed-count">
          계단 정복 <strong>{done}</strong> / {Math.max(total, 1)}
        </span>
        <ProgressBar value={done} max={Math.max(total, 1)} label="계단 정복 진행률" />
      </div>

      <div className="remed-layout">
        <div className="remed-main">
          {phase === 'check' ? (
            <CheckPhase
              key={`${nodeId}-${session.descent.currentStep}`}
              node={node}
              step={displayStep(unit, session.descent.currentStep)}
              seenIds={nodeProgress?.seenCheckIds ?? []}
              onDone={(passed, seen) => apply(submitCheck(unit, progress, nodeId, passed, seen))}
            />
          ) : (
            <>
              <p className="phase-intro">
                <span>
                  <strong>{nodeLabel(nodeId)}</strong> 기초를 차근차근 다져요.
                </span>
              </p>
              <NodeLearning
                key={nodeId}
                node={node}
                initialStep={nodeProgress?.currentStep ?? 1}
                seenQuizIds={nodeProgress?.seenQuizIds ?? []}
                onStep={(s) => update((p) => setLearningStep(p, nodeId, s))}
                onPracticeSolved={() => update((p) => addPracticeSolved(p, nodeId))}
                onSeenQuiz={(ids) => update((p) => setSeenQuizIds(p, nodeId, ids))}
                onAnswer={onAnswer}
                onMastered={() => apply(completeNode(unit, progress, nodeId))}
              />
            </>
          )}
        </div>
        <aside className="remed-map">
          <LadderMap
            unit={unit}
            queue={queue}
            progress={progress}
            currentNodeId={nodeId}
            learnPlan={session.descent.done ? session.descent.learnPlan : []}
            compact
          />
        </aside>
      </div>
    </main>
  );
}
