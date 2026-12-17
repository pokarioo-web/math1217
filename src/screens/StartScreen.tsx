// 초기화면 (D9, D20)
//   background.png(제목·소개·'캐릭터 선택하기' 버튼이 그려진 그림)를 잘리지 않게 통째로 보여 주고,
//   그림 속 버튼 자리에 투명한 진짜 버튼을 겹쳐 둔다. 누르면 캐릭터 선택 팝업이 열린다.

import { useEffect, useRef, useState } from 'react';
import { characterSrc } from '../components/Character';
import type { Character as CharacterKind } from '../types/progress';

interface Props {
  current: CharacterKind | null;
  onStart: (c: CharacterKind) => void;
}

const OPTIONS: CharacterKind[] = ['girl', 'boy'];

const BG_ALT =
  '스스로 진단하고 차근차근 채우는 수학 계단. 수와 연산 계열성 진단·기초학습. ' +
  '내 실력을 진단하고, 부족한 기초부터 계단을 오르듯 튼튼하게 공부해요! ' +
  '10문항 진단평가, 맞춤형 계열성 선수학습, 2연속 콤보와 기초 훈련.';

function CharacterPicker({ current, onStart, onClose }: Props & { onClose: () => void }) {
  const [picked, setPicked] = useState<CharacterKind | null>(current);
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div
        className="popup card picker-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pick-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="pick-title" className="popup-title">
          함께 공부할 친구를 골라 주세요
        </h2>
        <div className={`picker-options${picked ? '' : ' picker-waiting'}`} role="radiogroup" aria-labelledby="pick-title">
          {OPTIONS.map((c, i) => (
            <button
              key={c}
              ref={i === 0 ? firstRef : undefined}
              type="button"
              role="radio"
              aria-checked={picked === c}
              aria-label={`캐릭터 ${i + 1}`}
              className={`picker-option${picked === c ? ' picker-selected' : ''}`}
              onClick={() => setPicked(c)}
            >
              <img src={characterSrc(c, 'hello')} alt="" width={160} height={160} />
              {picked === c && (
                <span className="picker-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="popup-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            닫기
          </button>
          <button type="button" className="btn btn-primary cta" disabled={!picked} onClick={() => picked && onStart(picked)}>
            이 친구와 시작하기
          </button>
        </div>
      </div>
    </div>
  );
}

export function StartScreen({ current, onStart }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <main className="start-bg">
      <div className="start-art">
        <img className="start-art-img" src={`${import.meta.env.BASE_URL}start-bg.jpg`} alt={BG_ALT} width={2304} height={1728} />
        {/* 그림 속 '캐릭터 선택하기' 버튼 위치 (원본 2304×1728 기준 x 144~677, y 1270~1394) */}
        <button type="button" className="start-hotspot" onClick={() => setOpen(true)}>
          캐릭터 선택하기
        </button>
      </div>
      {open && <CharacterPicker current={current} onStart={onStart} onClose={() => setOpen(false)} />}
    </main>
  );
}
