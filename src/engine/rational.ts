// 초등 수준 값(분수·소수)을 오차 없이 다루기 위한 유리수 연산

export interface Rational {
  /** 분자 (부호 포함) */
  n: number;
  /** 분모 (항상 양수) */
  d: number;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

/** 약분된 유리수를 만든다. d가 0이면 오류. */
export function rational(n: number, d = 1): Rational {
  if (d === 0) throw new Error('분모는 0이 될 수 없습니다.');
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}

export function eq(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function mul(a: Rational, b: Rational): Rational {
  return rational(a.n * b.n, a.d * b.d);
}

export function div(a: Rational, b: Rational): Rational {
  if (b.n === 0) throw new Error('0으로 나눌 수 없습니다.');
  return rational(a.n * b.d, a.d * b.n);
}

export function isInteger(a: Rational): boolean {
  return a.d === 1;
}

export function pow10(k: number): Rational {
  return k >= 0 ? rational(10 ** k, 1) : rational(1, 10 ** -k);
}

/** 두 비 a:b, c:d의 비율이 같은지 (a×d = b×c) */
export function sameRatio(a: Rational, b: Rational, c: Rational, d: Rational): boolean {
  return eq(mul(a, d), mul(b, c));
}
