import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { SINGLE, PAGES, ROOT, watch } from './helpers.js';

const VISTAS = ['claude', 'lista', 'mapa', 'cerca', 'progreso', 'mas'];

for (const [nombre, url] of [['un solo archivo', SINGLE], ['GitHub Pages', PAGES]]) {
  test(`${nombre}: every view loads with no errors or external requests`, async ({ page }) => {
    const w = watch(page);
    await page.goto(url);
    await expect(page.locator('.disclaimer')).toContainText('Guía no oficial, sin relación con Shift Up ni Sony');
    for (const v of VISTAS) {
      await page.click(`.tabs button[data-view=${v}]`);
      await expect(page.locator(`#view-${v}`)).toBeVisible();
    }
    await page.click('.tabs button[data-view=mapa]');
    await expect(page.locator('.leaflet-image-layer').first()).toBeVisible();
    expect(w.errors).toEqual([]);
    expect(w.external).toEqual([]);
  });
}

test('importing progress from the interface marks the right items', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('#ir-importar'); // shortcut from the List when nothing is marked
  await expect(page.locator('.file-btn')).toBeInViewport();
  await page.click('#imp-pegar summary');
  const legacy = fs.readFileSync(path.join(ROOT, 'tests/fixtures/progreso-legado.json'), 'utf8');
  await page.fill('#imp-text', legacy);
  await page.getByRole('button', { name: 'Importar texto' }).click();
  await expect(page.locator('#imp-res')).toContainText('11 marcas nuevas de 11');
  await expect(page.locator('#imp-res')).toContainText('1 IDs desconocidos conservados');
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('#ir-importar')).toHaveCount(0);
  await page.fill('#f-q', 'Starwell');
  await expect(page.locator('#cb-c-starwell')).toBeChecked();
  await page.fill('#f-q', 'Técnica minuciosa');
  await expect(page.locator('#cb-t-tecnica-minuciosa')).toBeChecked();
  expect(w.errors).toEqual([]);
});

test('importing contexto/mi-progreso.json (if present) loses no marks', async ({ page }) => {
  const file = path.join(ROOT, 'contexto/mi-progreso.json');
  test.skip(!fs.existsSync(file), 'personal file not present');
  const mine = JSON.parse(fs.readFileSync(file, 'utf8'));
  const n = Object.keys(mine.checked).length;
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.locator('#imp-file').setInputFiles(file);
  await expect(page.locator('#imp-res')).toContainText(`${n} marcas nuevas de ${n}`);
  await expect(page.locator('#imp-res')).toContainText('0 IDs desconocidos');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  const active = stored.perfiles.find((p) => p.id === stored.perfilActivo);
  const alias = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter((x) => x.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
    for (const it of doc.items || []) for (const a of it.alias || []) alias.set(a, it.id);
  }
  for (const id of Object.keys(mine.checked)) {
    expect(active.checked[alias.get(id) || id], `marca ${id}`).toBe(true);
  }
});

test('the PWA works offline after the first visit', async ({ page, context }) => {
  await page.goto(PAGES);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForTimeout(300);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.disclaimer')).toBeVisible();
  await page.click('.tabs button[data-view=mapa]');
  await expect(page.locator('.leaflet-image-layer').first()).toBeVisible();
  await context.setOffline(false);
});

test('manifest with original icons', async ({ request }) => {
  const res = await request.get(PAGES + 'manifest.webmanifest');
  expect(res.ok()).toBeTruthy();
  const m = await res.json();
  expect(m.display).toBe('standalone');
  expect(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBeTruthy();
});

test('playthroughs: choosing the type changes the name and saves by itself', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.getByLabel('Tipo de partida').first().selectOption('ngp');
  await expect(page.getByLabel('Nombre')).toHaveValue('NG+');
  await page.reload();
  await expect(page.getByLabel('Nombre')).toHaveValue('NG+');
  await expect(page.locator('#perfil')).toContainText('NG+');
});
