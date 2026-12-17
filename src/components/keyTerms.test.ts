import { describe, expect, it } from 'vitest';
import { splitKeyTerms } from './keyTerms';

const keys = (t: string) => splitKeyTerms(t).filter((p) => p.key).map((p) => p.text);

describe('중요 용어 찾기 (D25)', () => {
  it('분모·분자·약분을 찾는다', () => {
    expect(keys('분모는 그대로 두고 분자끼리 곱한 뒤 약분해요.')).toEqual(['분모', '분자', '약분']);
  });

  it('긴 낱말을 먼저 잡는다', () => {
    expect(keys('최대공약수로 나누면 기약분수가 돼요. 공약수, 약수')).toEqual(['최대공약수', '기약분수', '공약수', '약수']);
  });

  it('다른 낱말 한가운데 든 글자는 굵게 하지 않는다 (공통분모 속 통분·분모)', () => {
    expect(keys('두 분수를 통분하면 공통분모가 생겨요.')).toEqual(['통분']);
    expect(keys('공통분모는 두 분모의 공배수예요.')).toEqual(['분모', '공배수']);
  });

  it('뒤에 조사가 붙어도 찾는다', () => {
    expect(keys('분모를 같게 통분해요. (분자)')).toEqual(['분모', '통분', '분자']);
  });

  it('단원 이름 같은 흔한 말은 굵게 하지 않는다', () => {
    expect(keys('분수의 곱셈과 나눗셈')).toEqual([]);
  });

  it('나눈 조각을 이으면 원래 글이 된다', () => {
    const t = '대분수를 가분수로 바꾸고 역수를 곱해요. 몫과 나머지';
    expect(splitKeyTerms(t).map((p) => p.text).join('')).toBe(t);
  });
});
