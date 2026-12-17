// 5~6학년 대상 11개 단원 목록 (PRD 2.1). 문항·선수 계열 데이터는 3단계부터 단원별 파일로 추가한다.

export interface UnitMeta {
  id: string;
  grade: 5 | 6;
  semester: 1 | 2;
  order: number;
  title: string;
}

export const UNIT_CATALOG: readonly UnitMeta[] = [
  { id: '5-1-1', grade: 5, semester: 1, order: 1, title: '자연수의 혼합 계산' },
  { id: '5-1-2', grade: 5, semester: 1, order: 2, title: '약수와 배수' },
  { id: '5-1-3', grade: 5, semester: 1, order: 3, title: '규칙과 대응' },
  { id: '5-1-4', grade: 5, semester: 1, order: 4, title: '약분과 통분' },
  { id: '5-1-5', grade: 5, semester: 1, order: 5, title: '분수의 덧셈과 뺄셈' },
  { id: '5-2-2', grade: 5, semester: 2, order: 6, title: '분수의 곱셈' },
  { id: '5-2-4', grade: 5, semester: 2, order: 7, title: '소수의 곱셈' },
  { id: '6-1-1', grade: 6, semester: 1, order: 8, title: '분수의 나눗셈' },
  { id: '6-1-3', grade: 6, semester: 1, order: 9, title: '소수의 나눗셈' },
  { id: '6-1-4', grade: 6, semester: 1, order: 10, title: '비와 비율' },
  { id: '6-2-4', grade: 6, semester: 2, order: 11, title: '비례식과 비례배분' },
];
