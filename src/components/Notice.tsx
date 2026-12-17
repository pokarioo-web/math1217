// 진행 알림 팝업 (D14): 예전 상단 토스트 자리. 캐릭터와 함께 가운데 팝업으로 보여 준다.

import type { ReactNode } from 'react';
import type { Mood } from './Character';
import { CharacterPopup } from './CharacterPopup';

export interface Notice {
  mood: Mood;
  title: ReactNode;
  body?: ReactNode;
  /** 확인 버튼 문구 */
  okLabel?: string;
}

export function NoticePopup({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  if (!notice) return null;
  return (
    <CharacterPopup
      mood={notice.mood}
      tone={notice.mood === 'ureka' ? 'correct' : 'info'}
      title={notice.title}
      actions={[{ label: notice.okLabel ?? '좋아요', onClick: onClose, primary: true }]}
      onClose={onClose}
    >
      {notice.body && <p>{notice.body}</p>}
    </CharacterPopup>
  );
}
