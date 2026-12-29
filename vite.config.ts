import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 상대 경로라서 GitHub Pages의 저장소 이름이 무엇이든 동작한다.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
