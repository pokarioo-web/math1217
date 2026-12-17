// 캐릭터 이미지 (D6, D13)
//   hello: 초기화면·홈, question: 문제 풀이·오답·계단 확인, fighting: 격려·미통과, ureka: 정답·통과·정복

import { createContext, useContext } from 'react';
import type { Character as CharacterKind } from '../types/progress';

export type Mood = 'hello' | 'question' | 'fighting' | 'ureka';

const ALT: Record<Mood, string> = {
  hello: '손을 흔드는 친구',
  question: '고민하는 친구',
  fighting: '힘내라고 응원하는 친구',
  ureka: '기뻐하는 친구',
};

/** 학생이 고른 캐릭터. App에서 한 번 넣어 주면 하위 화면 어디서나 쓸 수 있다. */
export const CharacterContext = createContext<CharacterKind | null>(null);

export function characterSrc(kind: CharacterKind, mood: Mood): string {
  return `${import.meta.env.BASE_URL}characters/${mood}_${kind}.png`;
}

interface Props {
  /** 생략하면 CharacterContext 값을 쓴다 */
  kind?: CharacterKind | null;
  mood: Mood;
  size?: number;
  /** 장식용이면 화면낭독기에서 숨긴다 */
  decorative?: boolean;
}

export function Character({ kind, mood, size = 96, decorative = false }: Props) {
  const fromContext = useContext(CharacterContext);
  const k = kind === undefined ? fromContext : kind;
  if (!k) return null;
  return (
    <img
      key={mood}
      className="character"
      src={characterSrc(k, mood)}
      alt={decorative ? '' : ALT[mood]}
      width={size}
      height={size}
    />
  );
}
