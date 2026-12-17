// 개념 도식 SVG (PRD 4.2: 수직선, 분수 막대, 넓이 모델, 비례 막대)

import type { ConceptStep } from '../types/curriculum';
import { MathText } from './MathText';

interface Bar {
  parts: number;
  shaded: number;
  label?: string;
}

function FractionBars({ bars }: { bars: Bar[] }) {
  const W = 300;
  const H = 34;
  return (
    <div className="diagram diagram-bars">
      {bars.map((b, i) => {
        // 1보다 큰 양(가분수)은 막대 여러 개로 나눠 그린다
        const wholes = Math.max(1, Math.ceil(b.shaded / b.parts));
        return (
          <div key={i} className="bar-row">
            <svg viewBox={`0 0 ${W} ${wholes * (H + 6)}`} width="100%" role="img" aria-label={b.label ?? `${b.parts}칸 중 ${b.shaded}칸`}>
              {Array.from({ length: wholes }, (_, w) =>
                Array.from({ length: b.parts }, (_, k) => {
                  const idx = w * b.parts + k;
                  return (
                    <rect
                      key={`${w}-${k}`}
                      x={(k * W) / b.parts + 1}
                      y={w * (H + 6) + 1}
                      width={W / b.parts - 2}
                      height={H - 2}
                      rx={4}
                      className={idx < b.shaded ? 'cell-on' : 'cell-off'}
                    />
                  );
                }),
              )}
            </svg>
            {b.label && (
              <span className="bar-label">
                <MathText text={b.label} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function AreaModel({ cols, rows, shadedCols, shadedRows }: { cols: number; rows: number; shadedCols: number; shadedRows: number }) {
  const S = 220;
  const cw = S / cols;
  const rh = S / rows;
  return (
    <div className="diagram">
      <svg viewBox={`0 0 ${S + 2} ${S + 2}`} width={S} role="img" aria-label={`가로 ${cols}칸 중 ${shadedCols}칸, 세로 ${rows}칸 중 ${shadedRows}칸이 겹친 넓이`}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const inCol = c < shadedCols;
            const inRow = r < shadedRows;
            const cls = inCol && inRow ? 'cell-on' : inCol || inRow ? 'cell-half' : 'cell-off';
            return <rect key={`${r}-${c}`} x={c * cw + 1} y={r * rh + 1} width={cw - 2} height={rh - 2} rx={3} className={cls} />;
          }),
        )}
      </svg>
    </div>
  );
}

function NumberLine({ max, parts, mark }: { max: number; parts: number; mark: number }) {
  const W = 320;
  const pad = 16;
  const unit = (W - pad * 2) / max;
  const total = max * parts;
  return (
    <div className="diagram">
      <svg viewBox={`0 0 ${W} 64`} width="100%" role="img" aria-label={`0부터 ${max}까지를 ${parts}칸씩 나눈 수직선`}>
        <line x1={pad} y1={30} x2={W - pad} y2={30} className="axis" />
        <line x1={pad} y1={30} x2={pad + (mark / parts) * unit} y2={30} className="axis-on" />
        {Array.from({ length: total + 1 }, (_, i) => {
          const x = pad + (i / parts) * unit;
          const major = i % parts === 0;
          return (
            <g key={i}>
              <line x1={x} y1={major ? 20 : 24} x2={x} y2={major ? 40 : 36} className="tick" />
              {major && (
                <text x={x} y={58} textAnchor="middle" className="tick-label">
                  {i / parts}
                </text>
              )}
            </g>
          );
        })}
        <circle cx={pad + (mark / parts) * unit} cy={30} r={6} className="mark" />
      </svg>
    </div>
  );
}

interface Pie {
  parts: number;
  shaded: number;
}

/** 피자·케이크처럼 둥근 것을 똑같이 나눈 그림 */
function Pies({ pies, label }: { pies: Pie[]; label?: string }) {
  const R = 44;
  const S = R * 2 + 8;
  const slice = (i: number, n: number) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const c = S / 2;
    const p = (a: number) => `${c + R * Math.cos(a)} ${c + R * Math.sin(a)}`;
    return n === 1 ? `M ${c - R} ${c} a ${R} ${R} 0 1 0 ${R * 2} 0 a ${R} ${R} 0 1 0 ${-R * 2} 0` : `M ${c} ${c} L ${p(a0)} A ${R} ${R} 0 0 1 ${p(a1)} Z`;
  };
  return (
    <div className="diagram diagram-pies">
      <div className="pie-row">
        {pies.map((pie, k) => (
          <svg key={k} viewBox={`0 0 ${S} ${S}`} width={S} role="img" aria-label={`${pie.parts}조각 중 ${pie.shaded}조각`}>
            {Array.from({ length: pie.parts }, (_, i) => (
              <path key={i} d={slice(i, pie.parts)} className={i < pie.shaded ? 'cell-on' : 'cell-off'} />
            ))}
          </svg>
        ))}
      </div>
      {label && (
        <p className="pie-label">
          <MathText text={label} />
        </p>
      )}
    </div>
  );
}

export function Diagram({ diagram }: { diagram: NonNullable<ConceptStep['diagram']> }) {
  const p = diagram.params as Record<string, unknown>;
  switch (diagram.type) {
    case 'fractionBar':
      return <FractionBars bars={(p.bars as Bar[]) ?? [{ parts: Number(p.parts), shaded: Number(p.shaded), label: p.label as string }]} />;
    case 'areaModel':
      return (
        <AreaModel
          cols={Number(p.cols)}
          rows={Number(p.rows)}
          shadedCols={Number(p.shadedCols)}
          shadedRows={Number(p.shadedRows)}
        />
      );
    case 'numberLine':
      return <NumberLine max={Number(p.max)} parts={Number(p.parts)} mark={Number(p.mark)} />;
    case 'pie':
      return <Pies pies={p.pies as Pie[]} label={p.label as string | undefined} />;
    default:
      return null; // ratioBar는 비와 비율 단원 콘텐츠를 만들 때 추가
  }
}
