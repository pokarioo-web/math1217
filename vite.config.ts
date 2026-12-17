/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 오픈그래프 주소 채우기 (D21)
 * 카카오톡·페이스북 등은 og:image, og:url이 https://로 시작하는 전체 주소여야 미리보기 그림을 가져온다.
 * index.html의 %SITE_URL%을 .env의 SITE_URL(예: https://example.com/math/)로 바꾼다.
 * 비어 있으면 상대 주소(./)로 남는다 — 화면은 문제없지만 카카오톡 미리보기 그림은 안 나온다.
 */
function siteUrl(url: string): Plugin {
  const base = url ? (url.endsWith('/') ? url : `${url}/`) : './';
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', base),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    // 상대 경로로 빌드해 어떤 정적 호스팅 하위 경로에서도 동작하게 한다.
    base: './',
    plugins: [react(), siteUrl((env.SITE_URL ?? '').trim())],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
