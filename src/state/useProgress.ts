// 학습 기록 상태 + localStorage 자동 저장

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProgressStorage } from '../engine/storage';
import type { ProgressData } from '../types/progress';

export interface ProgressStore {
  progress: ProgressData;
  update: (fn: (p: ProgressData) => ProgressData) => void;
  /** localStorage에 저장되지 않는 환경 (10.8) */
  persistent: boolean;
  /** 손상된 기록을 백업하고 새로 시작했는지 */
  recovered: boolean;
  reset: () => void;
}

export function useProgress(): ProgressStore {
  const storage = useMemo(() => new ProgressStorage(), []);
  const initial = useRef(storage.load());
  const [progress, setProgress] = useState<ProgressData>(initial.current.data);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!storage.save(progress));
  }, [progress, storage]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = progress.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', progress.theme === 'dark' ? '#0F172A' : '#F7FAFC');
  }, [progress.theme]);

  const update = useCallback((fn: (p: ProgressData) => ProgressData) => setProgress(fn), []);
  const reset = useCallback(() => {
    setProgress((p) => storage.reset({ theme: p.theme, character: p.character }));
  }, [storage]);

  return {
    progress,
    update,
    persistent: storage.persistent && !saveFailed,
    recovered: initial.current.recovered,
    reset,
  };
}
