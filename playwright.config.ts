import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:5377'
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 30000,
  workers: 3,
  use: { baseURL, viewport: { width: 1440, height: 900 } },
  webServer: {
    command: 'pnpm exec vite --mode e2e --port 5377 --strictPort --bypass-lock',
    env: { VITE_YANDEX_MAPS_KEY: 'test-only' },
    url: baseURL,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
