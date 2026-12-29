import { defineConfig, devices } from '@playwright/test';

const gpu = { launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } };
// 내 컴퓨터에서는 설치된 Chrome을 쓰고, CI에서는 Playwright의 Chromium을 쓴다.
const channel = process.env.CI ? undefined : 'chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  workers: process.env.CI ? 1 : 3,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://127.0.0.1:4173', ...gpu },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1280, height: 720 }, ...gpu } },
    { name: 'mobile', use: { ...devices['Pixel 7 landscape'], channel, ...gpu } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
});
