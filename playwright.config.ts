import { defineConfig, devices } from '@playwright/test';

const gpu = { launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } };
// GitHub의 우분투 서버에도 Chrome이 설치되어 있어 브라우저를 따로 받지 않는다.
const channel = 'chrome';
// CI에는 GPU가 없어 그리기가 느리다. 화면 배율은 검사 항목이 아니므로 1로 낮춘다.
const scale = process.env.CI ? { deviceScaleFactor: 1 } : {};

const viewport = { width: 1280, height: 720 };

// E2E_URL을 주면 내 컴퓨터 대신 공개된 사이트를 검사한다. 끝에 /가 있어야 한다.
const liveUrl = process.env.E2E_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: process.env.CI ? 150_000 : 45_000,
  fullyParallel: true,
  workers: process.env.CI ? 1 : 3,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: liveUrl ?? 'http://127.0.0.1:4173', ...gpu },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], channel, viewport, ...gpu } },
    // ALL_BROWSERS=1이면 다른 브라우저도 검사한다. firefox와 webkit은 `npx playwright install`이 필요하다.
    ...(process.env.ALL_BROWSERS
      ? [
          { name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport, ...gpu } },
          { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport, launchOptions: {} } },
          { name: 'webkit', use: { ...devices['Desktop Safari'], viewport, launchOptions: {} } },
        ]
      : []),
    { name: 'mobile', use: { ...devices['Pixel 7 landscape'], ...scale, channel, ...gpu } },
  ],
  webServer: liveUrl ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
