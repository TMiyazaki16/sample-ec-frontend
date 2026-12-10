import { defineConfig, devices } from '@playwright/test'

// E2E は MSW のモック API（`npm run mock`）に対して実行する。実バックエンドには接続しない。
const PORT = 5173
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    locale: 'ja-JP',
  },
  // 既定（CI 含む）は chromium のみ。chromium を起動できないローカル環境では
  // `E2E_FIREFOX=1 npx playwright test --project=firefox` で firefox に切り替えられる。
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(process.env.E2E_FIREFOX ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }] : []),
  ],
  webServer: {
    command: `npm run mock -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // vite.config.ts の server.open: true でブラウザが開かないようにする
    env: { BROWSER: 'none' },
  },
})
