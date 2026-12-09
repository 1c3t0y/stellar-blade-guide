import { test, expect } from '@playwright/test';
import { SINGLE, watch } from './helpers.js';

test('Near me by camp lists pending items and "Ver en el mapa" centers the point', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'great-desert');
  await page.selectOption('#c-camp', 'cp-crumbling-rooftop-legion-camp');
  const items = page.locator('#c-results .near-item');
  await expect(items.first()).toBeVisible();
  expect(await items.count()).toBeGreaterThan(10);
  await expect(page.locator('#c-results')).toContainText('Desde el campamento Crumbling Rooftop');
  // Marking it from the list removes it from pending
  const first = await items.first().locator('.linklike').textContent();
  await items.first().locator('input[type=checkbox]').click();
  await expect(page.locator('#c-results .near-item').first().locator('.linklike')).not.toHaveText(first);
  // See on the map
  await page.locator('#c-results .near-item').first().getByRole('button', { name: /en el mapa/ }).click();
  await expect(page.locator('#view-mapa')).toBeVisible();
  await expect(page.locator('.pin.pulse').first()).toBeVisible();
  await expect(page.locator('.leaflet-popup')).toBeVisible();
  expect(w.errors).toEqual([]);
});

test('tapping the map in Near me mode measures from that point', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'great-desert');
  await page.click('#m-cerca');
  const map = page.locator('#leaflet');
  const box = await map.boundingBox();
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.8); // clear of the zoom and center buttons
  await expect(page.locator('#m-near .near-item').first()).toBeVisible();
  await expect(page.locator('#m-near')).toContainText('el punto que tocaste');
  await expect(page.locator('.pin.me')).toBeVisible();
  expect(w.errors).toEqual([]);
});

test('edit mode: dragging a point saves the correction and it can be exported', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'great-desert');
  await page.click('#m-editar');
  const pin = page.locator('.leaflet-marker-draggable').first();
  const b = await pin.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 60, b.y + 40, { steps: 5 });
  await page.mouse.up();
  const puntos = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.puntos.v1')));
  expect(Object.keys(puntos.mover).length).toBe(1);
  await page.click('#m-fondo');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar correcciones' }).first().click()]);
  expect(dl.suggestedFilename()).toBe('correcciones-mapa.json');
});
