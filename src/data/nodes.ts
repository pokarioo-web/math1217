// 선수 노드 카탈로그 (PRD 10.3). 4스텝 학습 콘텐츠는 5단계에서 채운다.

import type { PrerequisiteNode } from '../types/curriculum';
import { NODE_CONTENT } from './nodeContent';

type NodeSeed = Pick<PrerequisiteNode, 'id' | 'title' | 'grade' | 'semester' | 'catalogOrder' | 'textbookRef' | 'linkedUnitId'>;

const seeds: NodeSeed[] = [
  { id: 'n-2-times-table', title: '곱셈구구', grade: 2, semester: 2, catalogOrder: 1, textbookRef: '2-2' },
  { id: 'n-2-pattern', title: '규칙 찾기', grade: 2, semester: 1, catalogOrder: 2, textbookRef: '2-1' },
  { id: 'n-3-addsub-mul-basic', title: '덧셈·뺄셈과 곱셈 기초', grade: 3, semester: 1, catalogOrder: 3, textbookRef: '3-1' },
  { id: 'n-3-div-basic', title: '나눗셈과 곱셈의 관계', grade: 3, semester: 1, catalogOrder: 4, textbookRef: '3-1' },
  { id: 'n-3-frac-part-whole', title: '분수 (전체의 부분, 단위분수)', grade: 3, semester: 1, catalogOrder: 5, textbookRef: '3-1' },
  { id: 'n-3-decimal-place', title: '소수의 자릿값과 크기 비교', grade: 3, semester: 1, catalogOrder: 6, textbookRef: '3-1' },
  { id: 'n-3-mul-2by1', title: '곱셈 (두 자리 수×한 자리 수)', grade: 3, semester: 2, catalogOrder: 7, textbookRef: '3-2' },
  { id: 'n-3-div-remainder', title: '나머지가 있는 나눗셈', grade: 3, semester: 2, catalogOrder: 8, textbookRef: '3-2' },
  { id: 'n-3-frac-types', title: '진분수·가분수·대분수', grade: 3, semester: 2, catalogOrder: 9, textbookRef: '3-2' },
  { id: 'n-4-large-num-mul', title: '큰 수와 자연수의 곱셈', grade: 4, semester: 1, catalogOrder: 10, textbookRef: '4-1' },
  { id: 'n-4-mul-div', title: '곱셈과 나눗셈 (세 자리 수×두 자리 수, 나눗셈)', grade: 4, semester: 1, catalogOrder: 11, textbookRef: '4-1' },
  { id: 'n-4-pattern', title: '수와 계산식의 규칙', grade: 4, semester: 1, catalogOrder: 12, textbookRef: '4-1' },
  { id: 'n-4-frac-equivalent', title: '크기가 같은 분수 기초', grade: 4, semester: 2, catalogOrder: 13, textbookRef: '4-2' },
  { id: 'n-4-frac-same-denom', title: '분모가 같은 분수의 덧셈과 뺄셈', grade: 4, semester: 2, catalogOrder: 14, textbookRef: '4-2' },
  { id: 'n-4-frac-as-quotient', title: '분수의 의미와 나눗셈의 몫', grade: 4, semester: 2, catalogOrder: 15, textbookRef: '4-2' },
  { id: 'n-4-decimal-addsub', title: '소수의 덧셈과 뺄셈', grade: 4, semester: 2, catalogOrder: 16, textbookRef: '4-2' },
  { id: 'n-4-frac-decimal-convert', title: '수량 비교와 분수·소수 변환', grade: 4, semester: 2, catalogOrder: 17, textbookRef: '4-2' },
  // 5~6학년 단원 자체가 노드로 쓰이는 경우 (ID = 단원 ID)
  { id: '5-1-2', title: '약수와 배수', grade: 5, semester: 1, catalogOrder: 2, textbookRef: '5-1', linkedUnitId: '5-1-2' },
  { id: '5-1-4', title: '약분과 통분', grade: 5, semester: 1, catalogOrder: 4, textbookRef: '5-1', linkedUnitId: '5-1-4' },
  { id: '5-1-5', title: '분수의 덧셈과 뺄셈', grade: 5, semester: 1, catalogOrder: 5, textbookRef: '5-1', linkedUnitId: '5-1-5' },
  { id: '5-2-2', title: '분수의 곱셈', grade: 5, semester: 2, catalogOrder: 6, textbookRef: '5-2', linkedUnitId: '5-2-2' },
  { id: '5-2-4', title: '소수의 곱셈', grade: 5, semester: 2, catalogOrder: 7, textbookRef: '5-2', linkedUnitId: '5-2-4' },
  { id: '6-1-1', title: '분수의 나눗셈', grade: 6, semester: 1, catalogOrder: 8, textbookRef: '6-1', linkedUnitId: '6-1-1' },
  { id: '6-1-4', title: '비와 비율', grade: 6, semester: 1, catalogOrder: 10, textbookRef: '6-1', linkedUnitId: '6-1-4' },
];

export const PREREQUISITE_NODES: Readonly<Record<string, PrerequisiteNode>> = Object.fromEntries(
  seeds.map((s) => [
    s.id,
    {
      ...s,
      gradeLabel: `${s.grade}학년`,
      checkQuestions: [],
      conceptSteps: [],
      practicePool: [],
      masteryQuiz: [],
      ...NODE_CONTENT[s.id],
    } satisfies PrerequisiteNode,
  ]),
);

/** 화면 표시용 이름: "4-2 분수의 의미와 나눗셈의 몫" */
export function nodeLabel(id: string): string {
  const n = PREREQUISITE_NODES[id];
  if (!n) return id;
  return `${n.textbookRef ?? n.gradeLabel} ${n.title}`;
}
