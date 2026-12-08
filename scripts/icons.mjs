// Generates the PWA PNGs from public/icon.svg (an original icon, not from the game).
// Usage: npm run icons   (needs Playwright's browser: npx playwright install chromium)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const svg = fs.readFileSync(path.join(ROOT, 'public', 'icon.svg'), 'utf8');
const out = path.join(ROOT, 'public', 'icons');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, { pad = 0, bg = 'transparent' } = {}) {
  const inner = size - pad * 2;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${bg}"><div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: path.join(out, file), omitBackground: bg === 'transparent' });
}
await render('icon-192.png', 192);
await render('icon-512.png', 512);
await render('apple-touch-icon.png', 180, { bg: '#14161f' });
await render('maskable-512.png', 512, { pad: 64, bg: '#14161f' });
await browser.close();
console.log('Icons generated in public/icons/');
