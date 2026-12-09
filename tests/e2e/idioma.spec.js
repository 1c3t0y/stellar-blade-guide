import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SINGLE, watch } from './helpers.js';

const VISTAS = ['inicio', 'claude', 'lista', 'mapa', 'cerca', 'progreso', 'mas'];
// Spanish letters or words that never appear in the English interface.
const ESPANOL = /[áéíóúñ¿¡]|\b(de|la|el|los|las|una?|con|sin|para|en|del|por|al|junto|listad[oa])\b/i;
// Fine in English: proper names, the button that offers Spanish and Spanish names quoted in a note.
const limpio = (s) => s.replace(/^EN$|ES \/ EN · Cambiar a español|Eliteguías|Banco de datos de EVE|café|La Vie en Rose|"[^"]*" in Spanish/gi, '');

test('the ES / EN button switches everything without reloading, keeps progress and is remembered', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await page.fill('#f-q', 'Starwell');
  await page.locator('#cb-c-starwell').check();
  await page.click('#idioma');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Stellar Blade 100% Guide (unofficial)');
  await expect(page.locator('.disclaimer')).toHaveText('Unofficial guide, not affiliated with Shift Up or Sony.');
  await expect(page.locator('#perfil')).toContainText('First playthrough');
  await expect(page.locator('#f-q')).toHaveValue('Starwell');
  await expect(page.locator('#cb-c-starwell')).toBeChecked();
  // Names can be searched in both languages.
  await page.fill('#f-q', 'Técnica minuciosa');
  await expect(page.locator('[data-open="t-tecnica-minuciosa"]')).toContainText('Thorough Technician');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.click('#idioma');
  await expect(page.locator('.tabs')).toContainText('Progreso');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(st.perfiles[0].nombre).toBe('Primera partida');
  expect(st.perfiles[0].checked).toEqual({ 'c-starwell': true });
  expect(w.errors).toEqual([]);
});

test('in English, the views, the entries and the map have no Spanish left', async ({ page }) => {
  test.setTimeout(60_000);
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('#idioma');
  const malos = [];
  const revisar = async (sel, donde) => {
    const textos = await page.evaluate((s) => {
      const out = [];
      const root = document.querySelector(s);
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) out.push(walk.currentNode.data);
      for (const el of root.querySelectorAll('[aria-label], [title], [placeholder]')) out.push(...['aria-label', 'title', 'placeholder'].map((a) => el.getAttribute(a) || ''));
      return [...new Set(out.map((x) => x.trim()).filter(Boolean))];
    }, sel);
    for (const x of textos) if (ESPANOL.test(limpio(x))) malos.push(`${donde}: ${x.slice(0, 120)}`);
  };
  for (const v of VISTAS) {
    await page.click(`.tabs button[data-view=${v}]`);
    if (v === 'cerca') await page.selectOption('#c-camp', 'cp-oasis-supply-camp');
    if (v === 'lista') for (let i = 0; i < 12 && await page.locator('[data-more]').count(); i++) await page.click('[data-more]');
    if (v === 'mapa') { await page.click('#m-capas'); await page.click('#m-fondo'); await page.click('#m-cerca'); }
    await revisar('body', v);
  }
  await page.click('.tabs button[data-view=lista]');
  for (const id of ['c-starwell', 'p-koi', 's-base-black-wave', 't-tecnica-minuciosa', 'b-gd-40']) {
    await page.fill('#f-q', id);
    await page.locator(`[data-open="${id}"]`).click();
    await revisar('#detalle', id);
    await page.keyboard.press('Escape');
  }
  await page.click('#btn-llevar');
  await revisar('#dlg-claude', 'handoff');
  await expect(page.locator('#hc-texto')).toHaveValue(/In English, clear and in steps/);
  await page.keyboard.press('Escape');
  // The schematic: no Spanish labels.
  await page.click('.tabs button[data-view=mapa]');
  for (const r of ['great-desert', 'zona-final', 'spire-4']) {
    await page.selectOption('#m-region', r);
    const svg = await page.evaluate(() => fetch(document.querySelector('.leaflet-image-layer').src).then((x) => x.text()));
    expect(svg).toContain('approximate schematic, unofficial');
    for (const m of svg.matchAll(/>([^<>]+)</g)) if (ESPANOL.test(limpio(m[1]))) malos.push(`svg ${r}: ${m[1]}`);
  }
  expect(malos).toEqual([]);
  expect(w.errors).toEqual([]);
});

test('AA accessibility in English', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('#idioma');
  for (const v of ['claude', 'lista', 'cerca', 'progreso', 'mas']) {
    await page.click(`.tabs button[data-view=${v}]`);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(r.violations.map((x) => x.id)).toEqual([]);
  }
});

test.describe('browser in another language', () => {
  test.use({ locale: 'en-US' });
  test('a new visit starts in English; a browser that already had the guide stays in Spanish', async ({ page }) => {
    await page.goto(SINGLE);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.reload(); // it remembers what it detected
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('sbg.ui.v1', '{"vista":"progreso"}'); });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});
