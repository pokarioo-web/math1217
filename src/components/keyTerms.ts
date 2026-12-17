// 설명 글 속 중요한 수학 용어 (D25)
// 개념 카드·예제 풀이·힌트에서 이 낱말들을 굵게 보여 준다.
// '분수', '곱셈', '나눗셈'처럼 단원 이름 자체이고 거의 모든 문장에 나오는 말은 넣지 않는다 (다 굵으면 오히려 안 보인다).

export const KEY_TERMS = [
  '분모',
  '분자',
  '약분',
  '통분',
  '기약분수',
  '진분수',
  '가분수',
  '대분수',
  '단위분수',
  '자연수',
  '역수',
  '약수',
  '배수',
  '공약수',
  '최대공약수',
  '공배수',
  '최소공배수',
  '몫',
  '나머지',
  '비율',
  '백분율',
  '기준량',
  '비교하는 양',
  '소수점',
  '자릿값',
] as const;

// 긴 낱말을 먼저 찾아야 '공약수' 안의 '약수', '기약분수' 안의 '약분'이 따로 잡히지 않는다
const PATTERN = new RegExp(
  `(${[...KEY_TERMS].sort((a, b) => b.length - a.length).join('|')})`,
  'g',
);

export type TermPart = { text: string; key: boolean };

/** 글을 '보통 글'과 '중요 용어'로 나눈다 */
export function splitKeyTerms(text: string): TermPart[] {
  return text
    .split(PATTERN)
    .map((t, i) => ({ text: t, key: i % 2 === 1 }))
    .filter((p) => p.text !== '');
}
