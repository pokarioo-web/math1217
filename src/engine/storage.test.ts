import { describe, expect, it } from 'vitest';
import { BACKUP_KEY, STORAGE_KEY, createEmptyProgress } from '../types/progress';
import { MemoryStore, ProgressStorage, type KeyValueStore } from './storage';

describe('ProgressStorage', () => {
  it('저장한 데이터를 다시 읽는다', () => {
    const store = new MemoryStore();
    const s = new ProgressStorage(store);
    const data = { ...createEmptyProgress(), theme: 'dark' as const, character: 'boy' as const };
    expect(s.save(data)).toBe(true);
    expect(new ProgressStorage(store).load()).toEqual({ data, recovered: false });
  });

  it('처음이면 빈 데이터', () => {
    expect(new ProgressStorage(new MemoryStore()).load()).toEqual({
      data: createEmptyProgress(),
      recovered: false,
    });
  });

  it('스키마 버전 필드가 없는 초기 데이터(7.2)도 읽는다', () => {
    const store = new MemoryStore();
    store.setItem(STORAGE_KEY, JSON.stringify({ theme: 'dark', unitRecords: {}, nodeProgress: {} }));
    const { data, recovered } = new ProgressStorage(store).load();
    expect(recovered).toBe(false);
    expect(data.theme).toBe('dark');
    expect(data.schemaVersion).toBe(1);
  });

  it('깨진 데이터는 백업하고 새로 시작한다', () => {
    const store = new MemoryStore();
    store.setItem(STORAGE_KEY, '{not json');
    const { data, recovered } = new ProgressStorage(store).load();
    expect(recovered).toBe(true);
    expect(data).toEqual(createEmptyProgress());
    expect(store.getItem(BACKUP_KEY)).toBe('{not json');
    expect(store.getItem(STORAGE_KEY)).toBeNull();
  });

  it('모르는 버전도 백업하고 새로 시작한다', () => {
    const store = new MemoryStore();
    store.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 99, unitRecords: {}, nodeProgress: {} }));
    expect(new ProgressStorage(store).load().recovered).toBe(true);
  });

  it('localStorage를 못 쓰면 메모리에 저장하고 persistent=false', () => {
    const s = new ProgressStorage(null);
    expect(s.persistent).toBe(false);
    expect(s.save(createEmptyProgress())).toBe(true);
  });

  it('용량 초과 등 저장 실패는 false', () => {
    const failing: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };
    expect(new ProgressStorage(failing).save(createEmptyProgress())).toBe(false);
  });

  it('학습 기록 지우기는 테마·캐릭터를 유지한다', () => {
    const s = new ProgressStorage(new MemoryStore());
    const fresh = s.reset({ theme: 'dark', character: 'girl' });
    expect(fresh.unitRecords).toEqual({});
    expect(fresh.theme).toBe('dark');
    expect(fresh.character).toBe('girl');
  });
});
