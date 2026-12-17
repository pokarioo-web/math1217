// 교육과정·문항 정적 데이터 타입 (PRD 7.1, 10.3~10.5)

export type AnswerType = 'integer' | 'decimal' | 'fraction' | 'ratio' | 'percent';

export type AnswerFormat =
  | 'integer'
  | 'decimal'
  | 'fraction.reduced'
  | 'fraction.improper'
  | 'fraction.mixed'
  | 'ratio.simplest'
  | 'ratio.exact'
  | 'percent';

/** 취약 구분: 개념 부족 / 계산(정리) 부족 */
export type ErrorCategory = 'concept' | 'calculation';

export interface ErrorPattern {
  /** 데이터 표기 규칙(10.4)을 따른 예상 오답. 대분수는 "1 1/4" */
  wrongValue: string;
  category: ErrorCategory;
  feedback: string;
}

export type Difficulty = 1 | 2 | 3;

export interface Question {
  qid: string;
  questionText: string;
  answerType: AnswerType;
  /** 생략 시 answerType 기본값(fraction → fraction.reduced) */
  answerFormat?: AnswerFormat;
  correctAnswer: string;
  /** 입력칸 바깥에 고정 표기할 단위 (예: "cm", "%") */
  unit?: string;
  errorPatterns?: ErrorPattern[];
  difficulty?: Difficulty;
  skillTag?: string;
  hint?: string;
}

export interface DiagnosticQuestion extends Question {
  /** 오답 시 역추적을 시작할 계단(1~3) */
  targetStep: 1 | 2 | 3;
  /** 오답 시 연결할 선수 노드 (D2) */
  targetNodeId: string;
}

export interface ChainStep {
  step: 1 | 2 | 3;
  /** 한 계단에 노드가 여러 개일 수 있다 (D2) */
  nodeIds: string[];
}

export interface Unit {
  /** "<학년>-<학기>-<순번>" */
  id: string;
  grade: 5 | 6;
  semester: 1 | 2;
  /** 홈 화면 정렬 순서 (1~11) */
  order: number;
  title: string;
  prerequisiteChain: ChainStep[];
  diagnosticQuestions: DiagnosticQuestion[];
}

export type DiagramType = 'numberLine' | 'fractionBar' | 'areaModel' | 'ratioBar' | 'pie';

/**
 * 개념 카드 종류 (D15): 한 노드의 개념을 여러 방식으로 보여 준다.
 * idea 핵심 개념 · life 생활 속 예시 · picture 그림으로 보기 · rule 규칙 정리 · caution 이런 실수 조심 · think 생각해 보기
 */
export type ConceptKind = 'idea' | 'life' | 'picture' | 'rule' | 'caution' | 'think';

export interface ConceptStep {
  /** 생략하면 idea */
  kind?: ConceptKind;
  text: string;
  diagram?: { type: DiagramType; params: Record<string, unknown> };
  /** think 카드: '답 보기'를 눌러야 보이는 답과 설명 */
  reveal?: string;
}

export interface BlankAnswer {
  answerType: AnswerType;
  answerFormat?: AnswerFormat;
  correctAnswer: string;
}

export interface WorkedExample {
  questionText: string;
  steps: string[];
  blank: BlankAnswer;
}

export interface GeneratorRef {
  generator: string;
  params?: Record<string, unknown>;
}

export type PracticeItem = Question | GeneratorRef;

export interface PrerequisiteNode {
  id: string;
  title: string;
  /** 화면 표시용 (예: "4학년") */
  gradeLabel: string;
  /** 교과서 학년-학기 참고 표기 (검정 교과서마다 다를 수 있음) */
  textbookRef?: string;
  /** 교육과정 순서 정렬 키: 학년 → 학기 → 카탈로그 순서 (10.7) */
  grade: number;
  semester: 1 | 2;
  catalogOrder: number;
  /** 5~6학년 단원 자체가 노드인 경우 그 단원 ID (10.2) */
  linkedUnitId?: string;
  checkQuestions: Question[];
  conceptSteps: ConceptStep[];
  workedExample?: WorkedExample;
  practicePool: PracticeItem[];
  masteryQuiz: Question[];
}

export interface CurriculumData {
  units: Unit[];
  prerequisiteNodes: Record<string, PrerequisiteNode>;
}

export function isGeneratorRef(item: PracticeItem): item is GeneratorRef {
  return 'generator' in item;
}
