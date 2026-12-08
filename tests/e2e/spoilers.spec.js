import { test, expect } from '@playwright/test';
import { SINGLE, watch } from './helpers.js';

test('spoiler-free mode: hides later regions, bosses and endings', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '6'); // Great Desert
  // The spoiler list no longer names regions past the next one.
  const opts = await page.locator('#spoiler-sel option').allTextContents();
  expect(opts.join('|')).toContain('Abyss Levoire (la siguiente)');
  expect(opts.join('|')).not.toContain('Spire 4');
  expect(opts.join('|')).toContain('región 9 (oculta)');
  // List: Spire 4 items don't appear and a notice says how many items were hidden.
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Moonwell');
  await expect(page.locator('#cb-c-moonwell')).toHaveCount(0);
  await expect(page.locator('.list-summary')).toContainText('ocultos por el modo sin spoilers');
  const regs = await page.locator('#f-region option').allTextContents();
  expect(regs.join('|')).toContain('Región 9 (oculta)');
  expect(regs.join('|')).not.toContain('Spire 4');
  // Text of a visible entry: the later region's name is replaced.
  await page.fill('#f-q', "Sentinel 95's Regret");
  await page.locator('[data-open="m-sentinel-95-s-regret"]').click();
  await expect(page.locator('#detalle')).toContainText('Región 7');
  await expect(page.locator('#detalle')).not.toContainText('Abyss Levoire');
  await page.keyboard.press('Escape');
  // Trophies for later bosses and endings are hidden; the map doesn't offer later regions.
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso')).not.toContainText('Belial');
  await expect(page.locator('#view-progreso')).not.toContainText('Vuelta a la Colonia');
  await expect(page.locator('#view-progreso')).toContainText('Trofeo oculto (spoiler)');
  await page.click('.tabs button[data-view=mapa]');
  const mapRegs = await page.locator('#m-region option').allTextContents();
  expect(mapRegs).not.toContain('Spire 4');
  expect(mapRegs).toContain('Great Desert');
  // With no limit, everything comes back.
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '');
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso')).toContainText('Belial');
  expect(w.errors).toEqual([]);
});

test('Lily bar log per playthrough', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=progreso]');
  await page.fill('#lily-pct', '87.5');
  await page.locator('#lily-pct').blur();
  await expect(page.locator('#mec-lily-registro')).toContainText('Te falta 12.5% para el 100%');
  await expect(page.locator('#mec-finales')).toBeVisible();
  await expect(page.locator('#mec-puntos-de-no-retorno')).toContainText("Orcal's Testimony");
});
