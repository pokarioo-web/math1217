// 화면 3: 진단 결과 및 계단형 선수학습 맵 (PRD 6.4)

import { CharacterPopup } from '../components/CharacterPopup';
import { LadderMap } from '../components/LadderMap';
import { nodeLabel } from '../data/nodes';
import type { AttemptResult, GradedItem } from '../engine/diagnostic';
import { useState } from 'react';
import { PREREQUISITE_NODES } from '../data/nodes';
import { canRetake, canSkipRemediation, orderQueue, type QueueOrder } from '../engine/remediation';
import type { Unit } from '../types/curriculum';
import type { ProgressData } from '../types/progress';

interface Props {
  unit: Unit;
  result: AttemptResult;
  progress: ProgressData;
  onHome: () => void;
  onRetake: () => void;
  onSkip: () => void;
  /** queue: 학생이 고른 순서의 정복 큐. 진행 중인 선수학습을 이어 할 때는 undefined */
  onStartRemediation: (queue?: string[]) => void;
}

const ORDER_OPTIONS: { value: QueueOrder; label: string }[] = [
  { value: 'mostWrong', label: '많이 틀린 것부터' },
  { value: 'lowGrade', label: '낮은 학년부터' },
];

const VERDICT = {
  mastered: { title: '단원 완전 정복!', text: '10문항을 모두 맞혔어요. 정말 멋져요!', cls: 'verdict-mastered' },
  passed: {
    title: '단원 통과!',
    text: '통과했어요. 틀린 문제의 뿌리 개념까지 다지면 완전 정복할 수 있어요.',
    cls: 'verdict-passed',
  },
  failed: {
    title: '조금 더 다져 볼까요?',
    text: '틀린 문제와 이어진 기초 단원부터 차근차근 올라가 봐요.',
    cls: 'verdict-failed',
  },
} as const;

/**
 * D8: 진단평가 결과는 몇 번 문항을 틀렸는지만 보여 준다.
 * 정답·내 답·문제 내용은 보여 주지 않는다 (재응시 문항 노출 방지).
 */
function AnswerSheet({ items }: { items: readonly GradedItem[] }) {
  return (
    <ol className="answer-sheet" aria-label="문항별 채점 결과">
      {items.map((item, i) => {
        const ok = item.result.status === 'correct';
        return (
          <li key={item.question.qid} className={`sheet-cell ${ok ? 'sheet-ok' : 'sheet-wrong'}`}>
            <span className="sheet-no">{i + 1}번</span>
            <span className="sheet-mark" aria-label={ok ? '맞음' : '틀림'}>
              {ok ? '○' : '✕'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function ResultScreen({ unit, result, progress, onHome, onRetake, onSkip, onStartRemediation }: Props) {
  const record = progress.unitRecords[unit.id];
  const queue = record?.activeRemediationQueue ?? [];
  const wrong = result.items
    .map((item, i) => ({ item, no: i + 1 }))
    .filter(({ item }) => item.result.status !== 'correct');
  // 선수 노드별로 틀린 문항 번호
  const wrongNos = (nodeId: string) => wrong.filter(({ item }) => item.question.targetNodeId === nodeId).map(({ no }) => no);
  const inProgress = progress.activeSession?.kind === 'remediation' && progress.activeSession.unitId === unit.id;
  // D7/D10: 많이 틀린 순(기본) 또는 낮은 학년부터. 진행 중이면 저장된 순서 그대로
  const [order, setOrder] = useState<QueueOrder>('mostWrong');
  // D14: 결과는 먼저 캐릭터 팝업으로 알려 준다
  const [popupOpen, setPopupOpen] = useState(true);
  const ordered = inProgress ? queue : orderQueue(queue, order, PREREQUISITE_NODES, (id) => wrongNos(id).length);
  const first = ordered[0];
  const v = VERDICT[result.verdict];
  const mood = result.verdict === 'failed' ? 'fighting' : 'ureka';
  const skippable = canSkipRemediation(result.score) && queue.length > 0 && !record?.remediationSkipped;

  return (
    <main className="screen result">
      {popupOpen && (
        <CharacterPopup
          mood={mood}
          tone={result.verdict === 'failed' ? 'info' : 'correct'}
          title={v.title}
          actions={[{ label: '결과 자세히 보기', onClick: () => setPopupOpen(false), primary: true }]}
          onClose={() => setPopupOpen(false)}
        >
          <p className="popup-score">
            <strong>{result.score}</strong> / {result.total}
          </p>
          <p>{v.text}</p>
        </CharacterPopup>
      )}

      <section className={`result-summary card ${v.cls}`}>
        <div className="result-text">
          <p className="result-score">
            <strong>{result.score}</strong> / {result.total}
          </p>
          <h1>{v.title}</h1>
          <p>{v.text}</p>
        </div>
      </section>

      <section className="sheet card">
        <h2>{wrong.length > 0 ? `틀린 문항 ${wrong.length}개` : '모든 문항을 맞혔어요'}</h2>
        <AnswerSheet items={result.items} />
      </section>

      {first && (
        <section className="queue card">
          <h2>부족한 기초를 다져요</h2>
          {!inProgress && ordered.length > 1 && (
            <div className="order-toggle" role="radiogroup" aria-label="학습 순서">
              {ORDER_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={order === o.value}
                  className={`order-option${order === o.value ? ' order-selected' : ''}`}
                  onClick={() => setOrder(o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          <ol className="queue-list">
            {ordered.map((id, i) => {
              const nos = wrongNos(id);
              return (
                <li key={id} className={i === 0 ? 'queue-first' : undefined}>
                  <span className="queue-name">{nodeLabel(id)}</span>
                  {nos.length > 0 && (
                    <span className="queue-count">
                      {nos.length}문항 ({nos.map((n) => `${n}번`).join(', ')})
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary btn-large cta"
              onClick={() => onStartRemediation(inProgress ? undefined : ordered)}
            >
              {inProgress ? '선수학습 이어 하기' : `바로 시작: ${nodeLabel(first)}`}
            </button>
            {skippable && (
              <button type="button" className="btn btn-ghost" onClick={onSkip}>
                나중에 하기
              </button>
            )}
          </div>
        </section>
      )}

      <LadderMap unit={unit} queue={queue} progress={progress} />

      <div className="btn-row result-actions">
        <button type="button" className="btn btn-ghost" onClick={onHome}>
          홈으로
        </button>
        {canRetake(record) ? (
          <button type="button" className="btn btn-primary" onClick={onRetake}>
            새 문제로 다시 응시
          </button>
        ) : (
          <span className="muted">선수학습을 모두 마치면 다시 응시할 수 있어요.</span>
        )}
      </div>
    </main>
  );
}
