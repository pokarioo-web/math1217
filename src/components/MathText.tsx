// 문장 속 분수("3/4", "2 2/5")를 세로 분수(frac-bar)로 그린다 (PRD 5.1)

import type { ReactNode } from 'react';
import { splitKeyTerms } from './keyTerms';

/** 화면낭독기용 읽기: "2와 4분의 1" */
function spoken(num: ReactNode, den: ReactNode, whole?: ReactNode): string | undefined {
  const plain = (v: ReactNode) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : null);
  const n = plain(num);
  const d = plain(den);
  if (!n || !d) return undefined;
  const w = plain(whole ?? '');
  return `${w ? `${w}와 ` : ''}${d}분의 ${n}`;
}

export function Fraction({ num, den, whole }: { num: ReactNode; den: ReactNode; whole?: ReactNode }) {
  const label = spoken(num, den, whole);
  return (
    <span className="frac-wrap" role={label ? 'img' : undefined} aria-label={label}>
      {whole !== undefined && whole !== '' && <span className="frac-whole">{whole}</span>}
      <span className="frac">
        <span className="frac-num">{num}</span>
        <span className="frac-bar" aria-hidden="true" />
        <span className="frac-den">{den}</span>
      </span>
    </span>
  );
}

// "(2 × 3)/5", "(2 × 3)/(3 × 4)" 같은 식 분수도 세로 분수로 그린다
const TOKEN = /(\([^()]+\)\/(?:\([^()]+\)|\d+)|\d+ \d+\/\d+|\d+\/\d+)/g;
const EXPR = /^\(([^()]+)\)\/(?:\(([^()]+)\)|(\d+))$/;

/**
 * emphasize: 설명 글(개념·예제 풀이·힌트)에서 중요한 수학 용어를 굵게 (D25).
 * 문제 글에는 쓰지 않는다 (굵은 글씨가 힌트처럼 보일 수 있다).
 */
export function MathText({ text, emphasize = false }: { text: string; emphasize?: boolean }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) {
          if (!emphasize) return part;
          return splitKeyTerms(part).map((p, j) =>
            p.key ? (
              <strong key={`${i}-${j}`} className="key-term">
                {p.text}
              </strong>
            ) : (
              p.text
            ),
          );
        }
        const expr = EXPR.exec(part);
        if (expr) return <Fraction key={i} num={expr[1]} den={expr[2] ?? expr[3]} />;
        const mixed = /^(\d+) (\d+)\/(\d+)$/.exec(part);
        if (mixed) return <Fraction key={i} whole={mixed[1]} num={mixed[2]} den={mixed[3]} />;
        const [num, den] = part.split('/');
        return <Fraction key={i} num={num} den={den} />;
      })}
    </>
  );
}
