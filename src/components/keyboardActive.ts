// 키보드 입력을 받을지 여부 (D19 복습)
// 복습 중에는 하던 단계 화면을 숨겨 두는데, 그 안의 문제 카드·팝업이 키 입력을 가로채지 않도록 false로 감싼다.

import { createContext } from 'react';

export const KeyboardActive = createContext(true);
