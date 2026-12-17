// 캐릭터 팝업 (D14): 캐릭터가 나오는 안내·피드백·알림은 화면 가운데 팝업으로 크게 보여 준다.
//
// 열려 있는 동안 키보드 입력을 가로채 아래 화면(문제 입력)으로 새지 않게 한다.
// Enter는 주 버튼(onEnter), Esc는 onClose가 있을 때만 닫기.

import { useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import { Character, type Mood } from './Character';
import { KeyboardActive } from './keyboardActive';

export interface PopupAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

interface Props {
  mood: Mood;
  title: ReactNode;
  children?: ReactNode;
  actions: PopupAction[];
  /** 팝업의 테두리 색 */
  tone?: 'correct' | 'incorrect' | 'info';
  onClose?: () => void;
}

export function CharacterPopup({ mood, title, children, actions, tone = 'info', onClose }: Props) {
  const titleId = useId();
  const primaryRef = useRef<HTMLButtonElement>(null);
  const primary = actions.find((a) => a.primary) ?? actions[0];

  // 최신 핸들러를 ref로 들고 있어서 리스너를 한 번만 건다
  const latest = useRef({ primary, onClose });
  latest.current = { primary, onClose };

  const keyboardActive = useContext(KeyboardActive);
  useEffect(() => {
    if (!keyboardActive) return;
    primaryRef.current?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return; // 팝업 안 버튼 사이 이동은 허용
      e.stopImmediatePropagation();
      if (e.key === 'Enter' || e.key === ' ') {
        // 포커스된 버튼이 있으면 그 버튼, 없으면 주 버튼. 기본 동작(버튼 클릭)은 막아 두 번 눌리지 않게 한다.
        e.preventDefault();
        const focused = e.target instanceof HTMLButtonElement ? e.target : null;
        if (focused && focused.closest('.popup')) focused.click();
        else latest.current.primary?.onClick();
      } else if (e.key === 'Escape' && latest.current.onClose) {
        e.preventDefault();
        latest.current.onClose();
      }
    };
    // 캡처 단계에서 먼저 받아 아래 화면의 keydown 처리기를 막는다
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [keyboardActive]);

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div
        className={`popup card popup-${tone}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-character">
          <Character mood={mood} size={200} decorative />
        </div>
        <h2 id={titleId} className="popup-title">
          {title}
        </h2>
        {children && <div className="popup-body">{children}</div>}
        <div className="popup-actions">
          {actions.map((a) => (
            <button
              key={a.label}
              ref={a === primary ? primaryRef : undefined}
              type="button"
              className={`btn ${a === primary ? 'btn-primary cta' : 'btn-ghost'}`}
              onClick={a.onClick}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
