// 선수 노드 4스텝 학습 콘텐츠 (PRD 4.2, 10.5, 10.6, D15)
//
// 진단 체크(6문항)와 확인 퀴즈(9문항)는 생성기로 시드 고정 생성한다.
// 같은 시드면 늘 같은 문항·qid가 나오므로 '본 문항' 기록이 유지된다.

import { materialize } from '../engine/generators';
import { seededRng } from '../engine/random';
import type { PrerequisiteNode } from '../types/curriculum';

export type NodeContent = Pick<
  PrerequisiteNode,
  'checkQuestions' | 'conceptSteps' | 'workedExample' | 'practicePool' | 'masteryQuiz'
>;

export const NODE_CONTENT: Record<string, NodeContent> = {
  // ───────── 5-2 분수의 곱셈 ─────────
  '5-2-2': {
    conceptSteps: [
      {
        kind: 'life',
        text: '피자 한 판을 5조각으로 나누었어요. 세 친구가 2조각씩, 즉 2/5 판씩 먹으면 모두 몇 판을 먹었을까요?',
        diagram: { type: 'pie', params: { pies: [{ parts: 5, shaded: 2 }, { parts: 5, shaded: 2 }, { parts: 5, shaded: 2 }], label: '2/5 판이 3개' } },
      },
      {
        kind: 'idea',
        text: '같은 양을 여러 번 더하는 것은 곱셈이에요. 2/5 + 2/5 + 2/5 = 2/5 × 3',
        diagram: {
          type: 'fractionBar',
          params: { bars: [{ parts: 5, shaded: 2, label: '2/5' }, { parts: 5, shaded: 2, label: '2/5' }, { parts: 5, shaded: 2, label: '2/5' }] },
        },
      },
      {
        kind: 'rule',
        text: '(분수)×(자연수): 분모는 그대로, 분자에만 자연수를 곱해요. 2/5 × 3 = (2 × 3)/5 = 6/5 = 1 1/5 판',
        diagram: { type: 'fractionBar', params: { bars: [{ parts: 5, shaded: 6, label: '6/5 = 1 1/5' }] } },
      },
      {
        kind: 'life',
        text: '리본 3/4 m 중에서 2/5 만큼을 잘라 썼어요. "~의 ~만큼"은 곱셈으로 나타내요. 3/4 의 2/5 = 3/4 × 2/5',
      },
      {
        kind: 'picture',
        text: '2/3 × 3/4 를 넓이로 보면: 가로를 3칸 중 2칸, 세로를 4칸 중 3칸 칠해요. 두 번 칠해진 곳이 답이에요.',
        diagram: { type: 'areaModel', params: { cols: 3, rows: 4, shadedCols: 2, shadedRows: 3 } },
      },
      {
        kind: 'rule',
        text: '(분수)×(분수): 분자는 분자끼리, 분모는 분모끼리 곱해요. 2/3 × 3/4 = (2 × 3)/(3 × 4) = 6/12 = 1/2',
      },
      {
        kind: 'rule',
        text: '곱하기 전에 위아래로 약분하면 수가 작아져서 계산이 쉬워요. 3/4 × 2/9 에서 3과 9, 2와 4를 먼저 약분하면 1/2 × 1/3 = 1/6',
      },
      {
        kind: 'caution',
        text: '2/5 × 3 을 6/15 로 쓰면 안 돼요. 자연수는 분자에만 곱해요. 분모까지 곱하면 크기가 그대로인 같은 분수가 될 뿐이에요.',
      },
      {
        kind: 'think',
        text: '1/2 × 1/3 의 값은 1/2 보다 클까요, 작을까요?',
        reveal: '작아요. 1/2 × 1/3 = 1/6. 1보다 작은 수를 곱하면 원래 수보다 작아져요. (1/2 의 1/3 만큼만 가져가니까요)',
      },
    ],    workedExample: {
      questionText: '3/4 × 2/5 의 값을 구하세요.',
      steps: ['분자끼리 곱해요: 3 × 2 = 6', '분모끼리 곱해요: 4 × 5 = 20', '6/20 을 기약분수로 나타내면?'],
      blank: { answerType: 'fraction', correctAnswer: '3/10' },
    },
    practicePool: [{ generator: 'fracTimesNat' }, { generator: 'fracTimesFrac' }],
    checkQuestions: materialize('5-2-2-c', [{ generator: 'fracTimesNat', count: 3 }, { generator: 'fracTimesFrac', count: 3 }], 5221, seededRng),
    masteryQuiz: materialize('5-2-2-m', [{ generator: 'fracTimesNat', count: 4 }, { generator: 'fracTimesFrac', count: 5 }], 5222, seededRng),
  },

  // ───────── 5-1 약분과 통분 ─────────
  '5-1-4': {
    conceptSteps: [
      {
        kind: 'life',
        text: '피자를 8조각으로 나누어 4조각을 먹었어요. 2조각짜리로 나누었다면 1조각을 먹은 것과 같아요. 4/8 판 = 1/2 판',
        diagram: { type: 'pie', params: { pies: [{ parts: 8, shaded: 4 }, { parts: 2, shaded: 1 }], label: '4/8 = 1/2' } },
      },
      {
        kind: 'picture',
        text: '1/2, 2/4, 4/8 은 막대에서 칠한 길이가 똑같아요. 모양은 달라도 크기가 같은 분수예요.',
        diagram: {
          type: 'fractionBar',
          params: { bars: [{ parts: 2, shaded: 1, label: '1/2' }, { parts: 4, shaded: 2, label: '2/4' }, { parts: 8, shaded: 4, label: '4/8' }] },
        },
      },
      {
        kind: 'rule',
        text: '약분: 분모와 분자를 같은 수(공약수)로 나누어요. 크기는 그대로예요. 12/18 → 2로 나누면 6/9 → 3으로 나누면 2/3',
      },
      {
        kind: 'idea',
        text: '분모와 분자의 공약수가 1뿐인 분수를 기약분수라고 해요. 최대공약수로 나누면 한 번에 기약분수가 돼요. 12와 18의 최대공약수는 6 → 12/18 = 2/3',
      },
      {
        kind: 'life',
        text: '우유 1/2 컵과 주스 1/3 컵 중 어느 것이 많을까요? 조각 크기가 달라서 바로 비교하기 어려워요. 같은 크기 조각으로 바꾸어 보아요.',
      },
      {
        kind: 'picture',
        text: '1/2 과 1/3 을 똑같이 6조각으로 나누면 3/6 과 2/6 이에요. 이제 3/6 이 더 크다는 것이 보여요. 이렇게 분모를 같게 만드는 것을 통분이라고 해요.',
        diagram: { type: 'fractionBar', params: { bars: [{ parts: 6, shaded: 3, label: '1/2 = 3/6' }, { parts: 6, shaded: 2, label: '1/3 = 2/6' }] } },
      },
      {
        kind: 'rule',
        text: '공통분모는 두 분모의 공배수예요. 두 분모를 곱해도 되지만, 최소공배수를 쓰면 수가 가장 작아요. 3/4 과 5/6 → 곱하면 24, 최소공배수는 12 → 9/12 과 10/12',
      },
      {
        kind: 'caution',
        text: '분모에만 곱하거나 나누면 안 돼요. 1/3 = 1/6 (✕). 분모에 2를 곱했으면 분자에도 2를 곱해서 2/6 이 돼야 해요.',
      },
      {
        kind: 'think',
        text: '6/8 을 기약분수로 나타내면?',
        reveal: '3/4. 6과 8의 최대공약수 2로 분모와 분자를 나누어요.',
      },
    ],    workedExample: {
      questionText: '16/24 를 기약분수로 나타내세요.',
      steps: ['16과 24의 최대공약수는 8이에요.', '분자와 분모를 8로 나누어요: 16 ÷ 8, 24 ÷ 8', '기약분수는?'],
      blank: { answerType: 'fraction', correctAnswer: '2/3' },
    },
    practicePool: [{ generator: 'reduceFraction' }, { generator: 'commonDenominator' }],
    checkQuestions: materialize('5-1-4-c', [{ generator: 'reduceFraction', count: 3 }, { generator: 'commonDenominator', count: 3 }], 5141, seededRng),
    masteryQuiz: materialize('5-1-4-m', [{ generator: 'reduceFraction', count: 5 }, { generator: 'commonDenominator', count: 4 }], 5142, seededRng),
  },

  // ───────── 4-2 분수의 의미와 나눗셈의 몫 ─────────
  'n-4-frac-as-quotient': {
    conceptSteps: [
      {
        kind: 'life',
        text: '피자 3판을 4명이 똑같이 나누어 먹으려고 해요. 한 판씩 4조각으로 자르면 조각은 모두 12개, 한 명이 3조각씩 가져가요.',
        diagram: { type: 'pie', params: { pies: [{ parts: 4, shaded: 1 }, { parts: 4, shaded: 1 }, { parts: 4, shaded: 1 }], label: '한 명이 받는 양: 1/4 판이 3개 = 3/4 판' } },
      },
      {
        kind: 'idea',
        text: '1 ÷ 4 는 1을 똑같이 4로 나눈 것 중 하나예요. 그래서 1/4 이에요.',
        diagram: { type: 'fractionBar', params: { bars: [{ parts: 4, shaded: 1, label: '1 ÷ 4 = 1/4' }] } },
      },
      {
        kind: 'idea',
        text: '3 ÷ 4 는 1/4 이 3개예요. 그래서 3 ÷ 4 = 3/4 이에요. 피자 예시에서 한 명이 3/4 판을 받은 것과 같아요.',
        diagram: { type: 'fractionBar', params: { bars: [{ parts: 4, shaded: 3, label: '3 ÷ 4 = 3/4' }] } },
      },
      {
        kind: 'picture',
        text: '수직선에서 3 ÷ 4 는 0과 1 사이를 4칸으로 나눈 것 중 3칸만큼 간 곳이에요.',
        diagram: { type: 'numberLine', params: { max: 1, parts: 4, mark: 3 } },
      },
      {
        kind: 'rule',
        text: '■ ÷ ▲ = ■/▲. 나누어지는 수는 분자(위), 나누는 수는 분모(아래)로 가요. 7 ÷ 9 = 7/9',
      },
      {
        kind: 'life',
        text: '끈 5 m를 3명이 똑같이 나누면 한 명은 5 ÷ 3 = 5/3 m, 즉 1 2/3 m를 가져요. 나누어지는 수가 더 크면 1보다 큰 가분수가 돼요.',
        diagram: { type: 'fractionBar', params: { bars: [{ parts: 3, shaded: 5, label: '5/3 = 1 2/3' }] } },
      },
      {
        kind: 'caution',
        text: '3 ÷ 4 를 4/3 으로 쓰면 안 돼요. 4/3 은 1보다 커요. 피자 3판을 4명이 나누는데 한 명이 1판보다 많이 받을 수는 없지요!',
      },
      {
        kind: 'think',
        text: '2 ÷ 7 의 몫을 분수로 나타내면? 그리고 그 값은 1보다 클까요, 작을까요?',
        reveal: '2/7. 나누어지는 수(2)가 나누는 수(7)보다 작으니까 몫은 1보다 작아요.',
      },
    ],    workedExample: {
      questionText: '2 ÷ 5 의 몫을 분수로 나타내세요.',
      steps: ['1 ÷ 5 = 1/5 이에요.', '2 ÷ 5 는 1/5 이 2개예요.', '그래서 몫은?'],
      blank: { answerType: 'fraction', correctAnswer: '2/5' },
    },
    practicePool: [{ generator: 'natDivAsFraction' }],
    checkQuestions: materialize('n-4-frac-as-quotient-c', [{ generator: 'natDivAsFraction', count: 6 }], 4151, seededRng),
    masteryQuiz: materialize('n-4-frac-as-quotient-m', [{ generator: 'natDivAsFraction', count: 9 }], 4152, seededRng),
  },
};

export function hasNodeContent(nodeId: string): boolean {
  return nodeId in NODE_CONTENT;
}
