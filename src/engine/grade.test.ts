import { describe, expect, it } from 'vitest';
import { grade, type Gradable } from './grade';

const frac = (correctAnswer: string, extra: Partial<Gradable> = {}): Gradable => ({
  answerType: 'fraction',
  correctAnswer,
  ...extra,
});
const dec = (correctAnswer: string): Gradable => ({ answerType: 'decimal', correctAnswer });
const ratio = (correctAnswer: string, extra: Partial<Gradable> = {}): Gradable => ({
  answerType: 'ratio',
  correctAnswer,
  ...extra,
});

function ruleOf(q: Gradable, raw: string) {
  const r = grade(q, raw);
  return r.status === 'incorrect' ? r.ruleId : r.status;
}

describe('정답 판정', () => {
  it('자연수', () => {
    expect(grade({ answerType: 'integer', correctAnswer: '12' }, ' 1 2 ').status).toBe('correct');
  });

  it('기약분수: 가분수와 대분수 모두 정답 (fraction.reduced)', () => {
    expect(grade(frac('5/4'), '5/4').status).toBe('correct');
    expect(grade(frac('5/4'), '1 1/4').status).toBe('correct');
  });

  it('fraction.improper 는 가분수만, fraction.mixed 는 대분수만', () => {
    expect(ruleOf(frac('5/4', { answerFormat: 'fraction.improper' }), '1 1/4')).toBe('needImproper');
    expect(ruleOf(frac('5/4', { answerFormat: 'fraction.mixed' }), '5/4')).toBe('needMixed');
    expect(grade(frac('1 1/4', { answerFormat: 'fraction.mixed' }), '1 1/4').status).toBe('correct');
    expect(grade(frac('3/4', { answerFormat: 'fraction.mixed' }), '3/4').status).toBe('correct');
  });

  it('값이 자연수인 분수 문항은 자연수로 답해야 한다', () => {
    expect(grade(frac('2'), '2').status).toBe('correct');
    expect(ruleOf(frac('2'), '2/1')).toBe('needInteger');
    expect(ruleOf(frac('2'), '4/2')).toBe('notReduced');
  });

  it('소수: 끝자리 0 생략형만 정답', () => {
    expect(grade(dec('1.5'), '1.5').status).toBe('correct');
    expect(grade(dec('2'), '2').status).toBe('correct');
  });

  it('비: 가장 간단한 자연수의 비', () => {
    expect(grade(ratio('3:2'), '3 : 2').status).toBe('correct');
    expect(grade(ratio('6:4', { answerFormat: 'ratio.exact' }), '6:4').status).toBe('correct');
  });

  it('백분율은 숫자만 입력', () => {
    expect(grade({ answerType: 'percent', correctAnswer: '40' }, '40').status).toBe('correct');
  });
});

describe('형식 오류는 채점하지 않는다 (흔들림)', () => {
  it.each(['', '1//2', '1..5', '3/0'])('"%s"', (raw) => {
    expect(grade(frac('1/2'), raw).status).toBe('invalid');
  });
});

describe('PRD 3.3 정리 피드백 (계산/정리 부족)', () => {
  it('약분 미완료: 2/4, 3/6 → notReduced', () => {
    for (const raw of ['2/4', '3/6']) {
      const r = grade(frac('1/2'), raw);
      expect(r).toMatchObject({
        status: 'incorrect',
        category: 'calculation',
        ruleId: 'notReduced',
        feedback: '크기는 같지만 약분을 끝까지 하지 않았어요.',
      });
    }
  });

  it('대분수의 분수 부분이 약분되지 않음', () => {
    expect(ruleOf(frac('3/2'), '1 2/4')).toBe('notReduced');
  });

  it('소수 끝자리 0: 1.50 → trailingZero', () => {
    expect(grade(dec('1.5'), '1.50')).toMatchObject({
      status: 'incorrect',
      category: 'calculation',
      ruleId: 'trailingZero',
      feedback: '소수점 아래 맨 끝자리 0은 생략해서 나타내요.',
    });
  });

  it('분수/소수 형태 불일치', () => {
    expect(ruleOf(frac('1/2'), '0.5')).toBe('needFraction');
    expect(ruleOf(dec('0.5'), '1/2')).toBe('needDecimal');
  });

  it('비를 더 간단히 할 수 있음', () => {
    expect(ruleOf(ratio('3:2'), '6:4')).toBe('ratioNotSimplest');
    expect(ruleOf(ratio('3:2'), '1.5:1')).toBe('ratioNotNatural');
    expect(ruleOf(ratio('3:2'), '1.5')).toBe('needRatioSign');
  });
});

describe('PRD 3.4 규칙 기반 오답 분석', () => {
  it('문항별 예상 오답 패턴이 자동 규칙보다 먼저 적용된다', () => {
    const q = frac('15/8', {
      errorPatterns: [
        { wrongValue: '6/20', category: 'concept', feedback: '역수를 곱하지 않았어요.' },
        { wrongValue: '3/10', category: 'concept', feedback: '나누는 수의 역수를 곱해요.' },
      ],
    });
    expect(grade(q, '6/20')).toEqual({
      status: 'incorrect',
      category: 'concept',
      feedback: '역수를 곱하지 않았어요.',
      ruleId: 'pattern',
    });
    expect(grade(q, '3 / 10')).toMatchObject({ ruleId: 'pattern', feedback: '나누는 수의 역수를 곱해요.' });
  });

  it('분모끼리 더한 오답(1/2+1/3=2/5)은 패턴으로 잡는다', () => {
    const q = frac('5/6', {
      errorPatterns: [{ wrongValue: '2/5', category: 'concept', feedback: '분모끼리 더하면 안 돼요.' }],
    });
    expect(grade(q, '2/5')).toMatchObject({ category: 'concept', ruleId: 'pattern' });
  });

  it('소수점 위치 오류: 0.12 대신 1.2 → decimalShift', () => {
    expect(grade(dec('0.12'), '1.2')).toMatchObject({ category: 'calculation', ruleId: 'decimalShift' });
    expect(ruleOf(dec('3.6'), '36')).toBe('decimalShift');
  });

  it('전항과 후항 역전: 3:2 대신 2:3 → 개념 부족', () => {
    expect(grade(ratio('3:2'), '2:3')).toMatchObject({ category: 'concept', ruleId: 'ratioReversed' });
    expect(ruleOf(ratio('3:2'), '4:6')).toBe('ratioReversed');
  });

  it('백분율에 100을 곱하지 않음', () => {
    expect(ruleOf({ answerType: 'percent', correctAnswer: '40' }, '0.4')).toBe('percentNotScaled');
  });

  it('분수의 분자·분모 뒤바뀜', () => {
    expect(ruleOf(frac('3/4'), '4/3')).toBe('reciprocal');
  });

  it('분류되지 않는 오답은 category null + 힌트', () => {
    expect(grade(frac('3/4', { hint: '분모를 먼저 같게 만들어 보자.' }), '5/7')).toEqual({
      status: 'incorrect',
      category: null,
      feedback: '분모를 먼저 같게 만들어 보자.',
      ruleId: 'unclassified',
    });
  });

  it('정답 데이터가 깨졌으면 오류를 던진다', () => {
    expect(() => grade(frac('1//2'), '1/2')).toThrow(/문항 데이터 오류/);
  });
});
