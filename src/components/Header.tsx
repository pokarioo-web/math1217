// 상단 공통 헤더 (PRD 6.1, D17)
//   왼쪽: 로고(계단) + 앱 이름 '수학 계단 오르기' (누르면 홈) / 지금 보고 있는 단원·화면
//   오른쪽: 연속 정답 배지, 라이트·다크 전환 버튼

import type { Theme } from '../types/progress';

export const APP_NAME = '수학 계단 오르기';

export interface Crumb {
  label: string;
  onClick?: () => void;
  /** 글자 앞에 붙일 아이콘 */
  icon?: 'home';
}

interface Props {
  crumbs: Crumb[];
  theme: Theme;
  onToggleTheme: () => void;
  /** 로고를 눌렀을 때 (없으면 로고는 그냥 글자) */
  onHome?: () => void;
  /** 오른쪽 홈 버튼 (테마 버튼 옆, D22). 없으면 숨긴다. label은 마우스를 올렸을 때·화면 읽기용 설명 */
  homeButton?: { onClick: () => void; label: string };
  /** 학습 중 연속 정답 수. 2 이상일 때만 표시 (4.1) */
  combo?: number;
}

/** 파비콘과 같은 그림 (fabicon.png에서 잘라 만든 public/logo.png, D18) */
function StairsLogo() {
  return <img className="logo-mark" src={`${import.meta.env.BASE_URL}logo.png`} alt="" width={36} height={36} />;
}

function HomeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="crumb-icon">
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9v10.5h5v-6h3v6h5V9" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="theme-icon">
      <circle cx="12" cy="12" r="4.2" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <line key={i} x1={12 + Math.cos(a) * 7} y1={12 + Math.sin(a) * 7} x2={12 + Math.cos(a) * 9.5} y2={12 + Math.sin(a) * 9.5} />;
      })}
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="theme-icon">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

export function Header({ crumbs, theme, onToggleTheme, onHome, homeButton, combo = 0 }: Props) {
  const dark = theme === 'dark';
  const brand = (
    <>
      <StairsLogo />
      <span className="app-title">{APP_NAME}</span>
    </>
  );
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-left">
          {onHome ? (
            <button type="button" className="brand brand-link" onClick={onHome} aria-label={`${APP_NAME} 홈으로`}>
              {brand}
            </button>
          ) : (
            <span className="brand">{brand}</span>
          )}
          {crumbs.length > 0 && (
            <nav className="breadcrumb" aria-label="현재 위치">
              {crumbs.map((c, i) => (
                <span key={i} className="crumb">
                  {c.onClick ? (
                    <button type="button" className="crumb-link" onClick={c.onClick}>
                      {c.icon === 'home' && <HomeIcon />}
                      {c.label}
                    </button>
                  ) : (
                    <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
        </div>
        <div className="header-right">
          {combo >= 2 && <span className="combo">{combo}연속 정답!</span>}
          {homeButton && (
            <button type="button" className="icon-button" aria-label={homeButton.label} title={homeButton.label} onClick={homeButton.onClick}>
              <HomeIcon size={20} />
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={dark}
            aria-label="어두운 화면"
            title={dark ? '밝은 화면으로' : '어두운 화면으로'}
            className="icon-button theme-toggle"
            onClick={onToggleTheme}
          >
            {dark ? <MoonIcon /> : <SunIcon />}
          </button>
        </div>
      </div>
    </header>
  );
}
