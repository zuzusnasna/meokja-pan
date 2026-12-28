import { defineConfig, devices } from '@playwright/test'

const PORT = 3210

/** 배포할 때와 같은 빌드로 시험한다. 먼저 npm run build. API 키 없이 저장해 둔 판으로 돈다. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    trace: 'retain-on-failure',
    contextOptions: { reducedMotion: 'reduce' },
    // 처음 온 사람에게 열리는 놀이 설명서는 이미 읽은 것으로 시작한다. 설명서는 guide.spec.ts가 본다
    storageState: { cookies: [], origins: [{ origin: `http://localhost:${PORT}`, localStorage: [{ name: 'meokja-pan:1:guide', value: 'true' }] }] },
    launchOptions: { env: { ...(process.env as Record<string, string>), LANG: 'C.UTF-8' } },
  },
  projects: [
    { name: '휴대폰', use: { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 } } },
    { name: '컴퓨터', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { GENRANK_API_KEY: '' },
  },
})
