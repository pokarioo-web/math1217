// 화면 1: 홈 (5~6학년 11개 단원 대시보드, PRD 6.2)

import { Character } from '../components/Character';
import { ProgressBar } from '../components/ProgressBar';
import { hasUnitData } from '../data/registry';
import { UNIT_CATALOG, type UnitMeta } from '../data/unitCatalog';
import { unitStatus, type UnitStatus } from '../engine/remediation';
import type { ProgressData } from '../types/progress';

interface Props {
  progress: ProgressData;
  onOpenUnit: (unitId: string) => void;
  onResume: () => void;
  onDiscardSession: () => void;
  onChangeCharacter: () => void;
  onResetProgress: () => void;
}

const STATUS_CLASS: Record<UnitStatus, string> = {
  notStarted: 'status-none',
  remediating: 'status-remediating',
  passedPending: 'status-passed-pending',
  passed: 'status-passed',
  mastered: 'status-mastered',
};

function UnitCard({ meta, progress, onOpen }: { meta: UnitMeta; progress: ProgressData; onOpen: () => void }) {
  const record = progress.unitRecords[meta.id];
  const status = unitStatus(record);
  const ready = hasUnitData(meta.id);
  const mastered = record?.masteredNodes.length ?? 0;
  const remaining = record?.activeRemediationQueue.length ?? 0;
  const total = mastered + remaining;
  const inSession = progress.activeSession?.unitId === meta.id;

  return (
    <button
      type="button"
      className={`unit-card ${STATUS_CLASS[status]}${inSession ? ' unit-in-session' : ''}`}
      onClick={onOpen}
      disabled={!ready}
    >
      <span className="unit-meta">
        {meta.grade}-{meta.semester}
      </span>
      <span className="unit-title">{meta.title}</span>
      <span className="unit-foot">
        {!ready ? (
          <span className="muted">준비 중</span>
        ) : record?.lastScore != null ? (
          <span className="unit-score">
            최근 <strong>{record.lastScore}</strong>/10
          </span>
        ) : (
          <span className="unit-go">진단평가 시작하기</span>
        )}
      </span>
      {total > 0 && <ProgressBar value={mastered} max={total} label={`${meta.title} 선수 계열 정복 진행률`} />}
    </button>
  );
}

export function HomeScreen({ progress, onOpenUnit, onResume, onDiscardSession, onChangeCharacter, onResetProgress }: Props) {
  const session = progress.activeSession;
  const sessionUnit = session && UNIT_CATALOG.find((u) => u.id === session.unitId);

  return (
    <main className="screen home">
      <section className="home-hero card">
        <Character kind={progress.character} mood="hello" size={140} />
        <div>
          <h1>오늘은 어떤 단원을 점검해 볼까?</h1>
          <p className="muted">단원을 고르면 10문항 진단평가가 시작돼요. 틀린 문제는 기초부터 차근차근 다시 다져요.</p>
        </div>
      </section>

      {session && sessionUnit && (
        <section className="resume card" aria-live="polite">
          <p>
            <strong>
              {sessionUnit.grade}-{sessionUnit.semester} {sessionUnit.title}
            </strong>{' '}
            {session.kind === 'diagnostic'
              ? `진단평가를 풀다가 멈췄어요. (${Object.keys(session.answers).length}/${session.questionIds.length}문항 입력)`
              : '선수학습 계단을 오르는 중이에요.'}
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn-primary cta" onClick={onResume}>
              이어서 풀기
            </button>
            {session.kind === 'diagnostic' && (
              <button type="button" className="btn btn-ghost" onClick={onDiscardSession}>
                처음부터 다시
              </button>
            )}
          </div>
        </section>
      )}

      {[5, 6].map((grade) => (
        <section key={grade} className="grade-section">
          <h2>{grade}학년</h2>
          <div className="unit-grid">
            {UNIT_CATALOG.filter((u) => u.grade === grade).map((u) => (
              <UnitCard key={u.id} meta={u} progress={progress} onOpen={() => onOpenUnit(u.id)} />
            ))}
          </div>
        </section>
      ))}

      <footer className="home-footer">
        <button type="button" className="btn btn-ghost" onClick={onChangeCharacter}>
          캐릭터 바꾸기
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (window.confirm('모든 학습 기록을 지울까요? 지운 기록은 되돌릴 수 없어요.')) onResetProgress();
          }}
        >
          학습 기록 지우기
        </button>
      </footer>
    </main>
  );
}
