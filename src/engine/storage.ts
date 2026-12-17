// localStorage 저장소 (PRD 7.2, 10.8)
//
// - localStorage를 쓸 수 없으면 메모리에 임시 저장하고 persistent=false로 알린다.
// - 읽은 데이터가 깨졌거나 버전을 모르면 백업 키로 옮기고 새로 시작한다.

import {
  BACKUP_KEY,
  SCHEMA_VERSION,
  STORAGE_KEY,
  createEmptyProgress,
  type ProgressData,
} from '../types/progress';

/** localStorage와 같은 최소 인터페이스 (테스트에서 교체) */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStore implements KeyValueStore {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

export interface LoadResult {
  data: ProgressData;
  /** 손상된 데이터를 백업하고 새로 시작했는지 */
  recovered: boolean;
}

/** 브라우저 localStorage가 실제로 쓰기 가능한지 확인한다 */
export function detectLocalStorage(): KeyValueStore | null {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return null;
    const probe = '__math_ladder_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

/** 이전 버전 데이터를 현재 버전으로 올린다. 모르는 버전이면 null. */
function migrate(raw: unknown): ProgressData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Partial<ProgressData>;
  const version = obj.schemaVersion ?? 1; // 7.2 초기 스키마에는 버전 필드가 없었다
  if (version !== SCHEMA_VERSION) return null;
  if (typeof obj.unitRecords !== 'object' || typeof obj.nodeProgress !== 'object') return null;
  const base = createEmptyProgress();
  return {
    ...base,
    ...obj,
    schemaVersion: SCHEMA_VERSION,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
    character: obj.character === 'boy' || obj.character === 'girl' ? obj.character : null,
  } as ProgressData;
}

export class ProgressStorage {
  readonly persistent: boolean;
  private store: KeyValueStore;

  constructor(store: KeyValueStore | null = detectLocalStorage()) {
    this.persistent = store !== null;
    this.store = store ?? new MemoryStore();
  }

  load(): LoadResult {
    let text: string | null = null;
    try {
      text = this.store.getItem(STORAGE_KEY);
    } catch {
      return { data: createEmptyProgress(), recovered: false };
    }
    if (text === null) return { data: createEmptyProgress(), recovered: false };

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = undefined;
    }
    const data = parsed === undefined ? null : migrate(parsed);
    if (data) return { data, recovered: false };

    try {
      this.store.setItem(BACKUP_KEY, text);
      this.store.removeItem(STORAGE_KEY);
    } catch {
      /* 백업 실패는 무시하고 새로 시작 */
    }
    return { data: createEmptyProgress(), recovered: true };
  }

  /** 저장 성공 여부를 돌려준다 (용량 초과 등은 false) */
  save(data: ProgressData): boolean {
    try {
      this.store.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  /** 학습 기록 지우기 (설정 화면). 테마·캐릭터 설정은 유지한다. */
  reset(keep: Pick<ProgressData, 'theme' | 'character'>): ProgressData {
    const fresh = { ...createEmptyProgress(), ...keep };
    this.save(fresh);
    return fresh;
  }
}
