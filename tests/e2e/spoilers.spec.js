import { test, expect } from '@playwright/test';
import { SINGLE, watch } from './helpers.js';

test('modo sin spoilers: oculta regiones, jefes y finales posteriores', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '6'); // Great Desert
  // La lista de spoilers ya no nombra regiones más allá de la siguiente.
  const opts = await page.locator('#spoiler-sel option').allTextContents();
  expect(opts.join('|')).toContain('Abyss Levoire (la siguiente)');
  expect(opts.join('|')).not.toContain('Spire 4');
  expect(opts.join('|')).toContain('región 9 (oculta)');
  // Lista: lo de Spire 4 no aparece y se avisa cuántos objetos se ocultaron.
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Moonwell');
  await expect(page.locator('#cb-c-moonwell')).toHaveCount(0);
  await expect(page.locator('.list-summary')).toContainText('ocultos por el modo sin spoilers');
  const regs = await page.locator('#f-region option').allTextContents();
  expect(regs.join('|')).toContain('Región 9 (oculta)');
  expect(regs.join('|')).not.toContain('Spire 4');
  // Texto de una entrada visible: el nombre de la región posterior se reemplaza.
  await page.fill('#f-q', "Sentinel 95's Regret");
  await page.locator('[data-open="m-sentinel-95-s-regret"]').click();
  await expect(page.locator('#detalle')).toContainText('Región 7');
  await expect(page.locator('#detalle')).not.toContainText('Abyss Levoire');
  await page.keyboard.press('Escape');
  // Trofeos de jefes y finales posteriores ocultos; el mapa no ofrece regiones posteriores.
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso')).not.toContainText('Belial');
  await expect(page.locator('#view-progreso')).not.toContainText('Vuelta a la Colonia');
  await expect(page.locator('#view-progreso')).toContainText('Trofeo oculto (spoiler)');
  await page.click('.tabs button[data-view=mapa]');
  const mapRegs = await page.locator('#m-region option').allTextContents();
  expect(mapRegs).not.toContain('Spire 4');
  expect(mapRegs).toContain('Great Desert');
  // Sin límite vuelve todo.
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '');
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso')).toContainText('Belial');
  expect(w.errors).toEqual([]);
});

test('registro de la barra de Lily por partida', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=progreso]');
  await page.fill('#lily-pct', '87.5');
  await page.locator('#lily-pct').blur();
  await expect(page.locator('#mec-lily-registro')).toContainText('Te falta 12.5% para el 100%');
  await expect(page.locator('#mec-finales')).toBeVisible();
  await expect(page.locator('#mec-puntos-de-no-retorno')).toContainText("Orcal's Testimony");
});
