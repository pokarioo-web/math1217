// 6-1 분수의 나눗셈 — 진단 문항 뱅크 20문항 (난이도 1:2:3 = 8:8:4)
//
// 선수 계열 (PRD 2.2):
//   1계단 5-2 분수의 곱셈 → 2계단 5-1 약분과 통분 → 3계단 4-2 분수의 의미와 나눗셈의 몫

import type { DiagnosticQuestion, Unit } from '../../types/curriculum';

const MUL = { targetStep: 1, targetNodeId: '5-2-2' } as const;
const REDUCE = { targetStep: 2, targetNodeId: '5-1-4' } as const;
const QUOTIENT = { targetStep: 3, targetNodeId: 'n-4-frac-as-quotient' } as const;

const HINT = {
  natDiv: '(자연수)÷(자연수)의 몫은 나누어지는 수를 분자, 나누는 수를 분모로 하는 분수로 나타낼 수 있어요.',
  fracDivNat: '(분수)÷(자연수)는 (분수)×(1/자연수)로 바꾸어 계산해요.',
  mixedDivNat: '대분수는 먼저 가분수로 바꾼 다음 나누어요.',
  sameDenom: '분모가 같은 분수끼리의 나눗셈은 분자끼리 나눈 것과 같아요.',
  diffDenom: '나누는 분수의 분모와 분자를 바꾼(역수) 분수를 곱해요.',
  natDivFrac: '(자연수)÷(분수)도 나누는 분수의 역수를 곱해서 계산해요.',
};

const mulInstead = (feedback = '나눗셈을 곱셈으로 계산했어요. ÷(자연수)는 ×(1/자연수)로 바꾸어야 해요.') =>
  ({ category: 'concept', feedback }) as const;
const noReciprocal = '나누는 분수를 뒤집지(역수로 만들지) 않고 그대로 곱했어요. 분수의 나눗셈 원리를 다시 확인해 보자!';
const swapped = '나누어지는 수가 분자, 나누는 수가 분모가 돼요. 분자와 분모를 바꾸어 썼어요.';

const questions: DiagnosticQuestion[] = [
  // ── (자연수)÷(자연수)의 몫을 분수로 ──
  {
    qid: '6-1-1-q01',
    questionText: '3 ÷ 4 의 몫을 분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '3/4',
    difficulty: 1,
    skillTag: 'nat-div',
    hint: HINT.natDiv,
    ...QUOTIENT,
    errorPatterns: [{ wrongValue: '4/3', category: 'concept', feedback: swapped }],
  },
  {
    qid: '6-1-1-q02',
    questionText: '5 ÷ 7 의 몫을 분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '5/7',
    difficulty: 1,
    skillTag: 'nat-div',
    hint: HINT.natDiv,
    ...QUOTIENT,
    errorPatterns: [{ wrongValue: '7/5', category: 'concept', feedback: swapped }],
  },
  {
    qid: '6-1-1-q03',
    questionText: '7 ÷ 3 의 몫을 기약분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '7/3',
    difficulty: 2,
    skillTag: 'nat-div',
    hint: HINT.natDiv,
    ...QUOTIENT,
    errorPatterns: [{ wrongValue: '3/7', category: 'concept', feedback: swapped }],
  },
  {
    qid: '6-1-1-q04',
    questionText: '6 ÷ 8 의 몫을 기약분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '3/4',
    difficulty: 2,
    skillTag: 'nat-div',
    hint: HINT.natDiv,
    ...QUOTIENT,
    errorPatterns: [{ wrongValue: '8/6', category: 'concept', feedback: swapped }],
  },
  {
    qid: '6-1-1-q19',
    questionText: '끈 3 m를 4도막으로 똑같이 나누었습니다. 한 도막의 길이는 몇 m인지 분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '3/4',
    unit: 'm',
    difficulty: 1,
    skillTag: 'nat-div',
    hint: HINT.natDiv,
    ...QUOTIENT,
    errorPatterns: [{ wrongValue: '4/3', category: 'concept', feedback: '3 m를 4로 나누므로 3÷4예요. 4÷3으로 계산했어요.' }],
  },

  // ── (분수)÷(자연수) ──
  {
    qid: '6-1-1-q05',
    questionText: '4/5 ÷ 2 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '2/5',
    difficulty: 1,
    skillTag: 'frac-div-nat',
    hint: HINT.fracDivNat,
    ...MUL,
    errorPatterns: [{ wrongValue: '8/5', ...mulInstead() }],
  },
  {
    qid: '6-1-1-q06',
    questionText: '6/7 ÷ 3 을 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '2/7',
    difficulty: 1,
    skillTag: 'frac-div-nat',
    hint: HINT.fracDivNat,
    ...MUL,
    errorPatterns: [{ wrongValue: '18/7', ...mulInstead() }],
  },
  {
    qid: '6-1-1-q07',
    questionText: '3/4 ÷ 2 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '3/8',
    difficulty: 2,
    skillTag: 'frac-div-nat',
    hint: HINT.fracDivNat,
    ...MUL,
    errorPatterns: [
      { wrongValue: '3/2', category: 'concept', feedback: '분모를 2로 나누면 분수가 오히려 커져요. 3/4×1/2처럼 분모에 2를 곱해요.' },
      { wrongValue: '6/4', ...mulInstead() },
    ],
  },
  {
    qid: '6-1-1-q08',
    questionText: '5/6 ÷ 4 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '5/24',
    difficulty: 2,
    skillTag: 'frac-div-nat',
    hint: HINT.fracDivNat,
    ...MUL,
    errorPatterns: [
      { wrongValue: '20/6', ...mulInstead() },
      { wrongValue: '10/3', ...mulInstead() },
    ],
  },
  {
    qid: '6-1-1-q18',
    questionText: '주스 4/5 L를 2명이 똑같이 나누어 마시려고 합니다. 한 명이 마시는 주스는 몇 L인가요?',
    answerType: 'fraction',
    correctAnswer: '2/5',
    unit: 'L',
    difficulty: 1,
    skillTag: 'frac-div-nat',
    hint: HINT.fracDivNat,
    ...MUL,
    errorPatterns: [{ wrongValue: '8/5', ...mulInstead('똑같이 나누므로 4/5÷2를 해야 해요. 곱하면 양이 늘어나요.') }],
  },

  // ── (대분수)÷(자연수) ──
  {
    qid: '6-1-1-q09',
    questionText: '2 2/5 ÷ 3 을 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '4/5',
    difficulty: 2,
    skillTag: 'mixed-div-nat',
    hint: HINT.mixedDivNat,
    ...MUL,
    errorPatterns: [
      { wrongValue: '2 2/15', category: 'concept', feedback: '대분수를 가분수로 바꾸지 않고 분수 부분만 나누었어요. 2 2/5 = 12/5 로 바꾸어 계산해요.' },
    ],
  },
  {
    qid: '6-1-1-q10',
    questionText: '3 1/3 ÷ 5 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '2/3',
    difficulty: 3,
    skillTag: 'mixed-div-nat',
    hint: HINT.mixedDivNat,
    ...MUL,
    errorPatterns: [
      { wrongValue: '3 1/15', category: 'concept', feedback: '대분수를 가분수로 바꾸지 않고 분수 부분만 나누었어요. 3 1/3 = 10/3 으로 바꾸어 계산해요.' },
    ],
  },

  // ── 분모가 같은 (분수)÷(분수) ──
  {
    qid: '6-1-1-q11',
    questionText: '6/7 ÷ 2/7 을 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '3',
    difficulty: 1,
    skillTag: 'same-denom',
    hint: HINT.sameDenom,
    ...QUOTIENT,
    errorPatterns: [
      { wrongValue: '3/7', category: 'concept', feedback: '분모가 같으면 분자끼리 나누면 돼요. 6÷2=3 이므로 답은 자연수 3이에요.' },
    ],
  },
  {
    qid: '6-1-1-q12',
    questionText: '5/9 ÷ 2/9 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '5/2',
    difficulty: 2,
    skillTag: 'same-denom',
    hint: HINT.sameDenom,
    ...QUOTIENT,
    errorPatterns: [
      { wrongValue: '10/81', category: 'concept', feedback: '나눗셈을 곱셈으로 계산했어요. 분모가 같으면 분자끼리 나누어 5÷2로 계산해요.' },
      { wrongValue: '5/9', category: 'concept', feedback: '분자끼리 나눈 몫 5÷2가 답이에요. 분모 9를 그대로 남기지 않아요.' },
    ],
  },

  // ── 분모가 다른 (분수)÷(분수) ──
  {
    qid: '6-1-1-q13',
    questionText: '3/4 ÷ 2/5 를 계산하여 기약분수로 나타내세요.',
    answerType: 'fraction',
    correctAnswer: '15/8',
    difficulty: 2,
    skillTag: 'diff-denom',
    hint: HINT.diffDenom,
    ...REDUCE,
    errorPatterns: [
      { wrongValue: '6/20', category: 'concept', feedback: noReciprocal },
      {
        wrongValue: '3/10',
        category: 'concept',
        feedback: '나눗셈을 곱셈으로 바꿀 때 나누는 수의 역수(분모와 분자 바꿈)를 곱해야 해요.',
      },
    ],
  },
  {
    qid: '6-1-1-q14',
    questionText: '2/3 ÷ 4/9 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '3/2',
    difficulty: 2,
    skillTag: 'diff-denom',
    hint: HINT.diffDenom,
    ...REDUCE,
    errorPatterns: [{ wrongValue: '8/27', category: 'concept', feedback: noReciprocal }],
  },
  {
    qid: '6-1-1-q15',
    questionText: '5/6 ÷ 3/8 을 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '20/9',
    difficulty: 3,
    skillTag: 'diff-denom',
    hint: HINT.diffDenom,
    ...REDUCE,
    errorPatterns: [
      { wrongValue: '15/48', category: 'concept', feedback: noReciprocal },
      { wrongValue: '5/16', category: 'concept', feedback: noReciprocal },
    ],
  },
  {
    qid: '6-1-1-q20',
    questionText: '넓이가 9/10 m²인 직사각형의 가로가 3/5 m입니다. 세로는 몇 m인가요?',
    answerType: 'fraction',
    correctAnswer: '3/2',
    unit: 'm',
    difficulty: 3,
    skillTag: 'diff-denom',
    hint: '(세로) = (넓이) ÷ (가로)예요. ' + HINT.diffDenom,
    ...REDUCE,
    errorPatterns: [
      { wrongValue: '27/50', category: 'concept', feedback: '넓이와 가로를 곱했어요. 세로는 (넓이)÷(가로)로 구해요.' },
    ],
  },

  // ── (자연수)÷(분수) ──
  {
    qid: '6-1-1-q16',
    questionText: '4 ÷ 2/3 을 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '6',
    difficulty: 1,
    skillTag: 'nat-div-frac',
    hint: HINT.natDivFrac,
    ...MUL,
    errorPatterns: [
      { wrongValue: '8/3', category: 'concept', feedback: '4×2/3으로 계산했어요. 나누는 분수의 역수 3/2를 곱해야 해요.' },
    ],
  },
  {
    qid: '6-1-1-q17',
    questionText: '6 ÷ 4/5 를 계산하세요.',
    answerType: 'fraction',
    correctAnswer: '15/2',
    difficulty: 3,
    skillTag: 'nat-div-frac',
    hint: HINT.natDivFrac,
    ...MUL,
    errorPatterns: [
      { wrongValue: '24/5', category: 'concept', feedback: '6×4/5로 계산했어요. 나누는 분수의 역수 5/4를 곱해야 해요.' },
    ],
  },
];

const unit: Unit = {
  id: '6-1-1',
  grade: 6,
  semester: 1,
  order: 8,
  title: '분수의 나눗셈',
  prerequisiteChain: [
    { step: 1, nodeIds: ['5-2-2'] },
    { step: 2, nodeIds: ['5-1-4'] },
    { step: 3, nodeIds: ['n-4-frac-as-quotient'] },
  ],
  diagnosticQuestions: questions,
};

export default unit;
