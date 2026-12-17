// 진단 문항 출제기 (PRD 3.2, 8, 10.6)
//
// - 직전까지 본 문항(seenIds)을 빼고 고른다.
// - 안 본 문항이 모자라면 남은 문항을 모두 넣고 나머지를 본 문항에서 채운 뒤,
//   '본 문항' 기록을 이번 회차 문항으로 초기화한다.
// - 난이도 쉬움:보통:어려움 = 4:4:2, 같은 난이도 안에서는 소단원(skillTag)을 고르게 섞는다.

import type { Difficulty, Question } from '../types/curriculum';
import { defaultRng, shuffle, type Rng } from './random';

export const DIAGNOSTIC_COUNT = 10;
/** 10문항 기준 난이도별 목표 문항 수 (10.6) */
export const DIFFICULTY_QUOTA: Record<Difficulty, number> = { 1: 4, 2: 4, 3: 2 };

export interface Selection<Q> {
  questions: Q[];
  /** 저장할 새 seenQuestionIds */
  nextSeenIds: string[];
  /** 문항이 고갈되어 기록을 초기화했는지 */
  recycled: boolean;
}

function scaledQuota(count: number): Record<Difficulty, number> {
  const total = DIFFICULTY_QUOTA[1] + DIFFICULTY_QUOTA[2] + DIFFICULTY_QUOTA[3];
  const q2 = Math.round((count * DIFFICULTY_QUOTA[2]) / total);
  const q3 = Math.round((count * DIFFICULTY_QUOTA[3]) / total);
  return { 1: count - q2 - q3, 2: q2, 3: q3 };
}

/** 소단원 사용 횟수가 가장 적은 문항부터 n개 고른다 */
function pickBalanced<Q extends Question>(pool: Q[], n: number, tagCount: Map<string, number>): Q[] {
  const picked: Q[] = [];
  const rest = [...pool];
  while (picked.length < n && rest.length > 0) {
    let best = 0;
    let bestCount = Infinity;
    rest.forEach((q, i) => {
      const c = tagCount.get(q.skillTag ?? '') ?? 0;
      if (c < bestCount) {
        best = i;
        bestCount = c;
      }
    });
    const [q] = rest.splice(best, 1) as [Q];
    picked.push(q);
    const tag = q.skillTag ?? '';
    tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  }
  return picked;
}

/** 후보 풀에서 난이도 비율과 소단원 균형을 맞춰 n개를 고른다 */
function pickWithQuota<Q extends Question>(candidates: Q[], n: number, rng: Rng, tagCount: Map<string, number>): Q[] {
  const shuffled = shuffle(candidates, rng);
  const quota = scaledQuota(n);
  const picked: Q[] = [];
  for (const d of [1, 2, 3] as Difficulty[]) {
    const pool = shuffled.filter((q) => q.difficulty === d);
    picked.push(...pickBalanced(pool, quota[d], tagCount));
  }
  // 난이도 표시가 없거나 특정 난이도가 모자라면 남은 문항으로 채운다
  if (picked.length < n) {
    const used = new Set(picked);
    picked.push(...pickBalanced(shuffled.filter((q) => !used.has(q)), n - picked.length, tagCount));
  }
  return picked;
}

export function selectDiagnostic<Q extends Question>(
  bank: readonly Q[],
  seenIds: readonly string[],
  rng: Rng = defaultRng,
  count = DIAGNOSTIC_COUNT,
): Selection<Q> {
  if (bank.length < count) {
    throw new Error(`문항 뱅크가 ${count}문항보다 적습니다 (${bank.length}문항).`);
  }
  const seen = new Set(seenIds);
  const unseen = bank.filter((q) => !seen.has(q.qid));
  const tagCount = new Map<string, number>();

  if (unseen.length >= count) {
    const picked = pickWithQuota(unseen, count, rng, tagCount);
    return {
      questions: shuffle(picked, rng),
      nextSeenIds: [...seenIds, ...picked.map((q) => q.qid)],
      recycled: false,
    };
  }

  // 고갈: 안 본 문항을 모두 쓰고 나머지는 본 문항에서 채운다 (8장)
  const fromUnseen = pickBalanced(unseen, unseen.length, tagCount);
  const fromSeen = pickWithQuota(
    bank.filter((q) => seen.has(q.qid)),
    count - fromUnseen.length,
    rng,
    tagCount,
  );
  const picked = [...fromUnseen, ...fromSeen];
  return {
    questions: shuffle(picked, rng),
    nextSeenIds: picked.map((q) => q.qid),
    recycled: true,
  };
}

/** 노드의 체크·확인 퀴즈처럼 작은 풀에서 안 본 문항 우선으로 n개 고른다 */
export function selectFromPool<Q extends Question>(
  pool: readonly Q[],
  seenIds: readonly string[],
  n: number,
  rng: Rng = defaultRng,
): Selection<Q> {
  if (pool.length < n) throw new Error(`문항 풀이 ${n}문항보다 적습니다 (${pool.length}문항).`);
  const seen = new Set(seenIds);
  const unseen = shuffle(
    pool.filter((q) => !seen.has(q.qid)),
    rng,
  );
  if (unseen.length >= n) {
    const picked = unseen.slice(0, n);
    return { questions: picked, nextSeenIds: [...seenIds, ...picked.map((q) => q.qid)], recycled: false };
  }
  const fill = shuffle(
    pool.filter((q) => seen.has(q.qid)),
    rng,
  ).slice(0, n - unseen.length);
  const picked = [...unseen, ...fill];
  return { questions: picked, nextSeenIds: picked.map((q) => q.qid), recycled: true };
}
