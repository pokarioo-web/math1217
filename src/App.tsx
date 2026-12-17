import { useCallback, useEffect, useState } from 'react';
import { Header, type Crumb } from './components/Header';
import { PREREQUISITE_NODES } from './data/nodes';
import { loadUnit } from './data/registry';
import { UNIT_CATALOG } from './data/unitCatalog';
import { finishDiagnostic, gradeAttempt, skipRemediation, startDiagnostic, type AttemptResult } from './engine/diagnostic';
import { CharacterContext } from './components/Character';
import { NoticePopup, type Notice } from './components/Notice';
import { canRetake } from './engine/remediation';
import { beginRemediation, currentPhase } from './engine/remediationFlow';
import { DiagnosticScreen } from './screens/DiagnosticScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RemediationScreen, describeNext } from './screens/RemediationScreen';
import { ResultScreen } from './screens/ResultScreen';
import { StartScreen } from './screens/StartScreen';
import { useProgress } from './state/useProgress';
import type { Unit } from './types/curriculum';
import type { DiagnosticSession, ProgressData } from './types/progress';

type Screen =
  | { name: 'start' }
  | { name: 'home' }
  | { name: 'diagnostic' | 'remediation'; unit: Unit }
  | { name: 'result'; unit: Unit; result: AttemptResult };

const SCREEN_LABEL = { diagnostic: '진단평가', result: '진단 결과', remediation: '선수학습' } as const;

function withoutSession(p: ProgressData): ProgressData {
  const { activeSession: _s, ...rest } = p;
  return rest;
}

export default function App() {
  const { progress, update, persistent, recovered, reset } = useProgress();
  // 앱을 열 때마다 초기화면부터 시작한다
  const [screen, setScreen] = useState<Screen>({ name: 'start' });
  const [error, setError] = useState('');
  // 콤보는 저장하지 않는다: 앱을 다시 열면 0부터 (10.7)
  const [combo, setCombo] = useState(0);
  // D14: 진행 알림은 캐릭터 팝업으로
  const [notice, setNotice] = useState<Notice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);
  const onAnswer = useCallback((correct: boolean) => setCombo((c) => (correct ? c + 1 : 0)), []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen.name]);

  const goHome = useCallback(() => setScreen({ name: 'home' }), []);

  const beginDiagnostic = useCallback(
    (unit: Unit) => {
      update((p) => ({ ...p, activeSession: startDiagnostic(unit, p) }));
      setScreen({ name: 'diagnostic', unit });
    },
    [update],
  );

  const withUnit = useCallback(async (unitId: string, fn: (u: Unit) => void) => {
    try {
      setError('');
      fn(await loadUnit(unitId));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const openUnit = (unitId: string) =>
    withUnit(unitId, (unit) => {
      const session = progress.activeSession;
      if (session?.unitId === unitId) {
        setScreen({ name: session.kind, unit });
        return;
      }
      const attempt = progress.unitRecords[unitId]?.lastAttempt;
      if (attempt) {
        setScreen({ name: 'result', unit, result: gradeAttempt(unit, attempt.questionIds, attempt.answers) });
        return;
      }
      if (session && !window.confirm('다른 단원 학습을 진행하던 중이에요. 그 진행 기록을 지우고 새로 시작할까요?')) return;
      beginDiagnostic(unit);
    });

  const resume = () => {
    const s = progress.activeSession;
    if (s) withUnit(s.unitId, (unit) => setScreen({ name: s.kind, unit }));
  };

  /** queue: 학생이 고른 순서로 정렬한 정복 큐 (D10). 진행 중인 선수학습을 이어 할 때는 무시한다. */
  const startRemediation = (unit: Unit, queue?: string[]) => {
    const session = progress.activeSession;
    if (session && session.unitId !== unit.id) {
      if (!window.confirm('다른 단원 학습을 진행하던 중이에요. 그 진행 기록을 지우고 시작할까요?')) return;
    }
    let base = session?.unitId === unit.id ? progress : withoutSession(progress);
    const record = base.unitRecords[unit.id];
    if (queue && record && base.activeSession?.kind !== 'remediation') {
      base = { ...base, unitRecords: { ...base.unitRecords, [unit.id]: { ...record, activeRemediationQueue: queue } } };
    }
    const resuming = base.activeSession?.kind === 'remediation';
    const r = beginRemediation(unit, base);
    update(() => r.progress);
    setScreen({ name: 'remediation', unit });
    const next = describeNext(unit, r.progress);
    if (next) setNotice({ mood: 'hello', title: resuming ? '다시 이어서 해 볼까요?' : '선수학습을 시작해요!', body: next, okLabel: '시작하기' });
  };

  const discardAndRestart = () => {
    const s = progress.activeSession;
    if (!s) return;
    update(withoutSession);
    withUnit(s.unitId, beginDiagnostic);
  };

  const onFinish = (unit: Unit, session: DiagnosticSession) => {
    const done = finishDiagnostic(unit, PREREQUISITE_NODES, progress, session);
    update(() => done.progress);
    setScreen({ name: 'result', unit, result: done.result });
  };

  const meta = 'unit' in screen ? UNIT_CATALOG.find((u) => u.id === screen.unit.id) : undefined;
  const crumbs: Crumb[] =
    !('unit' in screen)
      ? []
      : [
          { label: '홈', onClick: goHome, icon: 'home' },
          { label: `${meta?.grade}-${meta?.semester} ${meta?.title}` },
          { label: SCREEN_LABEL[screen.name] },
        ];

  const session = progress.activeSession;

  return (
    <CharacterContext.Provider value={progress.character}>
      <Header
        crumbs={crumbs}
        onHome={screen.name === 'start' || screen.name === 'home' ? undefined : goHome}
        homeButton={
          screen.name === 'start'
            ? undefined
            : screen.name === 'home'
              ? { onClick: () => setScreen({ name: 'start' }), label: '처음 화면으로' }
              : { onClick: goHome, label: '단원 고르기 화면으로' }
        }
        theme={progress.theme}
        onToggleTheme={() => update((p) => ({ ...p, theme: p.theme === 'light' ? 'dark' : 'light' }))}
        combo={
          screen.name === 'remediation' && progress.activeSession?.kind === 'remediation' && currentPhase(progress.activeSession) === 'learn'
            ? combo
            : 0
        }
      />
      <NoticePopup notice={notice} onClose={clearNotice} />

      {!persistent && <div className="banner banner-caution">이 기기에서는 학습 기록이 저장되지 않아요.</div>}
      {recovered && <div className="banner banner-caution">저장된 기록을 읽을 수 없어 새로 시작했어요.</div>}
      {error && <div className="banner banner-error">{error}</div>}

      {screen.name === 'start' && (
        <StartScreen
          current={progress.character}
          onStart={(c) => {
            update((p) => ({ ...p, character: c }));
            goHome();
          }}
        />
      )}

      {screen.name === 'home' && (
        <HomeScreen
          progress={progress}
          onOpenUnit={openUnit}
          onResume={resume}
          onDiscardSession={discardAndRestart}
          onChangeCharacter={() => setScreen({ name: 'start' })}
          onResetProgress={reset}
        />
      )}

      {screen.name === 'diagnostic' && session?.kind === 'diagnostic' && session.unitId === screen.unit.id && (
        <DiagnosticScreen
          unit={screen.unit}
          session={session}
          onChange={(s) => update((p) => ({ ...p, activeSession: s }))}
          onFinish={(s) => onFinish(screen.unit, s)}
        />
      )}

      {screen.name === 'result' && (
        <ResultScreen
          unit={screen.unit}
          result={screen.result}
          progress={progress}
          onHome={goHome}
          onRetake={() => {
            if (canRetake(progress.unitRecords[screen.unit.id])) beginDiagnostic(screen.unit);
          }}
          onSkip={() => {
            update((p) => skipRemediation(p, screen.unit.id));
            goHome();
          }}
          onStartRemediation={(queue) => startRemediation(screen.unit, queue)}
        />
      )}

      {screen.name === 'remediation' && (
        <RemediationScreen
          unit={screen.unit}
          progress={progress}
          update={update}
          onAnswer={onAnswer}
          onNotice={setNotice}
          onHome={goHome}
          onRetake={() => {
            if (canRetake(progress.unitRecords[screen.unit.id])) beginDiagnostic(screen.unit);
          }}
        />
      )}

    </CharacterContext.Provider>
  );
}
