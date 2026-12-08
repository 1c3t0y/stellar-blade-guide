import { defineConfig } from '@playwright/test';

// Pruebas en navegador sobre los builds:
//  - "single": dist-single/index.html abierto como archivo (igual que el artifact, sin servidor).
//  - "pages": dist/ servido con vite preview (PWA con service worker).
// Antes de correrlas: npm run build && npm run build:single
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  reporter: [['list']],
  use: { browserName: 'chromium' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  projects: [
    { name: 'movil', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: 'escritorio', use: { viewport: { width: 1280, height: 860 } } },
  ],
});
