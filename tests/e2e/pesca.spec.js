import { test, expect } from '@playwright/test';
import { SINGLE, watch } from './helpers.js';

test('the map has the fishing spots, with their fish, bait and checkboxes', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  for (const [region, n] of [['great-desert', 1], ['xion', 1], ['wasteland', 2], ['eidos-7', 2], ['eidos-9', 1], ['spire-4', 0]]) {
    await page.selectOption('#m-region', region);
    await expect(page.locator('.pin.spot')).toHaveCount(n);
  }
  // The item sheet opens the chosen spot, even if it isn't the main one.
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Koi');
  await page.locator('[data-open="p-koi"]').click();
  await expect(page.locator('#detalle')).toContainText('Wriggling Insect');
  await page.getByRole('button', { name: 'Ver Estanque del reloj gigante de Eidos 7 en el mapa' }).click();
  await expect(page.locator('#m-region')).toHaveValue('eidos-7');
  await expect(page.locator('.spot-popup')).toContainText('reloj gigante');
  await expect(page.locator('.spot-popup li.hit')).toContainText('Koi');
  // Marking doesn't close the popup.
  await page.locator('.spot-popup input[data-pez="p-koi"]').click();
  await expect(page.locator('.spot-popup input[data-pez="p-koi"]')).toBeChecked();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(s.perfiles[0].checked['p-koi']).toBe(true);
  expect(w.errors).toEqual([]);
});

test('filtering by region includes the fish caught there; spoiler-free mode does not name Eidos 9', async ({ page }) => {
  await page.goto(SINGLE);
  await page.selectOption('#f-region', 'eidos-9');
  await page.selectOption('#f-cat', 'pez');
  await expect(page.locator('#lista-items .item')).toHaveCount(5);
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '6');
  await page.click('.tabs button[data-view=lista]');
  await page.selectOption('#f-region', '');
  await page.fill('#f-q', 'Pirarucu');
  await page.locator('[data-open="p-pirarucu"]').click();
  await expect(page.locator('#detalle')).toContainText('Oasis');
  await expect(page.locator('#detalle')).not.toContainText('Eidos 9');
});
