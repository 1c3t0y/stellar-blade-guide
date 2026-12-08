import { defineConfig } from '@playwright/test';

// Browser tests against the builds:
//  - "single": dist-single/index.html opened as a file (same as the artifact, no server).
//  - "pages": dist/ served with vite preview (PWA with service worker).
// Before running them: npm run build && npm run build:single
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  reporter: [['list']],
  use: { browserName: 'chromium', locale: 'es-MX' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  projects: [
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 860 } } },
  ],
});
