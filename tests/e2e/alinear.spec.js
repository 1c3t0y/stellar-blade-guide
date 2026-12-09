import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { SINGLE, ROOT, watch } from './helpers.js';

const CAMPS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/campamentos.json'), 'utf8')).items.map((c) => [c.id, c]));
const LATAS = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/latas.json'), 'utf8')).items.map((c) => [c.id, c]));
// A made-up "real map", 1600 x 900: where each schematic point falls, as a fraction of the image.
const real = (p) => ({ x: 0.1 + (p.x / 1000) * 0.75, y: 0.08 + (p.y / 1000) * 0.85 });

/** Draws a test picture in the browser and returns it as a file. `tono` changes its content. */
async function imagen(page, { w = 1600, h = 900, tono = 0, tipo = 'image/png' } = {}) {
  const url = await page.evaluate(({ w, h, tono, tipo }) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(${(i * 40 + tono) % 360} 50% ${20 + ((i * 3 + j * 5 + tono) % 8) * 8}%)`; g.fillRect((i * w) / 8, (j * h) / 8, w / 8 + 1, h / 8 + 1); }
    return c.toDataURL(tipo, 0.6);
  }, { w, h, tono, tipo });
  return { name: 'mapa', mimeType: tipo, buffer: Buffer.from(url.split(',')[1], 'base64') };
}
const capa = (page) => page.locator('.leaflet-image-layer').first();
async function cargar(page, file) {
  if (await page.locator('#m-fondo-panel').isHidden()) await page.click('#m-fondo');
  await page.setInputFiles('#m-fondo-file', file);
}
async function tocar(page, f) {
  let b = await capa(page).boundingBox();
  // Like a player, scroll until that part of the map is on screen.
  const alto = page.viewportSize().height;
  const y = b.y + f.y * b.height;
  if (y < 60 || y > alto - 20) {
    await page.evaluate((d) => window.scrollBy(0, d), y - alto / 2);
    b = await capa(page).boundingBox();
  }
  await page.mouse.click(b.x + f.x * b.width, b.y + f.y * b.height);
}
/** The map's area on the made-up image: where the schematic's corners fall. */
async function marcarArea(page) {
  await page.click('#m-marco');
  await expect(page.locator('#m-alinear-panel [role=status]')).toContainText('esquina de arriba a la izquierda');
  await tocar(page, real({ x: 0, y: 0 }));
  await expect(page.locator('#m-alinear-panel [role=status]')).toContainText('abajo a la derecha');
  await tocar(page, real({ x: 1000, y: 1000 }));
  await expect(page.locator('#m-alinear-panel [role=status]')).not.toContainText('esquina');
}
async function ubicar(page, n) {
  for (let i = 0; i < n; i++) {
    const id = await page.locator('#m-alinear-ref').inputValue();
    await tocar(page, real(CAMPS[id].pos));
    await expect(page.locator('.pin.ref.puesto')).toHaveCount(i + 1);
  }
}
/** Distance, in fractions of the image's width, between an item's marker and where it should be. */
async function error(page, nombre, f) {
  const b = await capa(page).boundingBox();
  const m = await page.locator(`.leaflet-marker-icon[title^="${nombre}"]`).first().boundingBox();
  return Math.hypot(m.x + m.width / 2 - b.x - f.x * b.width, m.y + m.height / 2 - b.y - f.y * b.height) / b.width;
}
const alin = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('sbg.puntos.v1')).alin['great-desert']);

test('align: the points are on the image right away; the area and a few camps make them fit', async ({ page }) => {
  const w = watch(page);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'great-desert');
  await cargar(page, await imagen(page));
  // No questions: the image keeps its proportions and the points are already on top.
  await expect(page.locator('#toast')).toContainText('Tus puntos ya están sobre tu imagen');
  await expect(capa(page)).toHaveAttribute('alt', 'Fondo propio');
  const b = await capa(page).boundingBox();
  expect(b.width / b.height).toBeCloseTo(16 / 9, 1);
  await expect(page.locator('.leaflet-marker-icon[title^="Starwell"]')).toBeVisible();
  const estirado = await error(page, 'Starwell', real(LATAS['c-starwell'].pos));
  // Camps already activated come first in the list.
  await page.evaluate(() => localStorage.setItem('sbg.progreso.v1', JSON.stringify({ perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 'cp-oasis-supply-camp': true } }], perfilActivo: 'p1' })));
  await page.reload();
  await page.click('.tabs button[data-view=mapa]');
  await page.click('#m-fondo');
  await page.click('#m-alinear');
  await expect(page.locator('#m-alinear-ref optgroup').first()).toHaveAttribute('label', 'Campamentos que ya activaste');
  await expect(page.locator('#m-alinear-ref')).toHaveValue('cp-oasis-supply-camp');
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.leaflet-container').analyze();
  expect(r.violations.map((x) => x.id)).toEqual([]);
  // Marking the map's area is enough for this image, whose map is a straight stretch of the schematic.
  await marcarArea(page);
  await page.click('#m-alinear-listo');
  const conArea = await error(page, 'Starwell', real(LATAS['c-starwell'].pos));
  expect(conArea).toBeLessThan(0.012);
  expect(estirado).toBeGreaterThan(conArea * 3);
  // Camps placed by tapping, with "Siguiente" to skip one.
  await page.click('#m-fondo');
  await page.click('#m-alinear');
  const antes = await page.locator('#m-alinear-ref').inputValue();
  await page.click('#m-alinear-otro');
  expect(await page.locator('#m-alinear-ref').inputValue()).not.toBe(antes);
  await ubicar(page, 4);
  await expect(page.locator('#m-alinear-panel')).toContainText('4 acomodados');
  // The last one, undone and placed again.
  await page.click('#m-deshacer');
  await expect(page.locator('.pin.ref.puesto')).toHaveCount(3);
  await expect(page.locator('#m-alinear-panel')).toContainText('3 acomodados');
  await tocar(page, real(CAMPS[await page.locator('#m-alinear-ref').inputValue()].pos));
  await expect(page.locator('#m-alinear-panel')).toContainText('4 acomodados');
  await page.click('#m-alinear-listo');
  expect(await error(page, 'Starwell', real(LATAS['c-starwell'].pos))).toBeLessThan(0.02);
  // "Cerca de mí" measures from the tapped spot of the image.
  await page.click('#m-cerca');
  const vacio = { x: 90, y: 800 }; // a spot of the desert without points
  await tocar(page, real(vacio));
  await expect(page.locator('#m-near .near-item').first()).toBeVisible();
  const origen = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.ui.v1')).cerca.origen);
  expect(Math.hypot(origen.x - vacio.x, origen.y - vacio.y)).toBeLessThan(35); // on a phone, one pixel is several units
  // After a reload, the image and the alignment are still there; the schematic is one tap away.
  await page.reload();
  await page.click('.tabs button[data-view=mapa]');
  await expect(capa(page)).toHaveAttribute('alt', 'Fondo propio');
  await page.click('#m-fondo');
  await page.check('#m-ver-esquema');
  await expect(capa(page)).toHaveAttribute('alt', /Esquema/i);
  await page.uncheck('#m-ver-esquema');
  // The same picture recompressed is recognized; a different one starts over, without asking anything.
  await cargar(page, await imagen(page, { w: 800, h: 450, tipo: 'image/jpeg' }));
  await expect(page.locator('#toast')).toContainText('Ya habías alineado esta imagen');
  expect(Object.keys((await alin(page)).pares)).toHaveLength(4);
  await cargar(page, await imagen(page, { tono: 170 }));
  await expect(page.locator('#toast')).toContainText('Tus puntos ya están sobre tu imagen');
  await page.click('#m-alinear');
  await expect(page.locator('.pin.ref.puesto')).toHaveCount(0);
  await page.click('#m-alinear-listo');
  await page.click('#m-fondo');
  await page.click('#m-fondo-quitar');
  await expect(page.locator('#m-alinear')).toHaveCount(0);
  expect(w.errors).toEqual([]);
  expect(w.external).toEqual([]);
});

test('align: a point dragged on the image stays there, also corrects the schematic and can be undone', async ({ page }) => {
  // The can farthest from the others, so that the drag doesn't grab a neighbor.
  const latas = Object.values(LATAS).filter((l) => l.region === 'great-desert' && l.pos);
  const aire = (l) => Math.min(...latas.filter((o) => o !== l).map((o) => Math.hypot(o.pos.x - l.pos.x, o.pos.y - l.pos.y)));
  const sola = latas.reduce((m, l) => (aire(l) > aire(m) ? l : m));
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'great-desert');
  await cargar(page, await imagen(page));
  await page.click('#m-alinear');
  await ubicar(page, 5);
  await page.click('#m-alinear-listo');
  await page.click('#m-capas');
  await page.getByRole('button', { name: 'Solo campamentos' }).click();
  await page.check('#m-capas-panel input[value=lata]');
  await page.uncheck('#m-capas-panel input[value=campamento]');
  await page.click('#m-capas');
  await page.click('#m-editar');
  await page.locator('#leaflet').scrollIntoViewIfNeeded();
  const pin = page.locator(`.leaflet-marker-icon[title^="${sola.nombre_en}"]`);
  const m = await pin.boundingBox();
  const b = await capa(page).boundingBox();
  const [x, y] = [m.x + m.width / 2, m.y + m.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 30, y + 20, { steps: 5 });
  await page.mouse.up();
  const f = { x: (x - 30 - b.x) / b.width, y: (y + 20 - b.y) / b.height };
  expect(await error(page, sola.nombre_en, f)).toBeLessThan(0.012);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.puntos.v1')));
  expect(st.alin['great-desert'].fijos[sola.id]).toBeTruthy();
  const pos = sola.pos;
  expect(st.mover[sola.id].x).toBeLessThan(pos.x);
  expect(st.mover[sola.id].y).toBeGreaterThan(pos.y);
  const corregidos = () => page.evaluate(() => { const p = JSON.parse(localStorage.getItem('sbg.puntos.v1')); return [Object.keys(p.mover), Object.keys(p.alin['great-desert'].fijos)]; });
  // A move by accident: "Deshacer" puts everything back as it was, the point included.
  await page.click('#m-deshacer');
  await expect(page.locator('#toast')).toContainText('Cambio deshecho');
  expect(await corregidos()).toEqual([[], []]);
  const vuelta = await pin.boundingBox();
  expect(Math.hypot(vuelta.x - m.x, vuelta.y - m.y)).toBeLessThan(2);
  // The point's own card also puts it back where the guide has it.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 30, y + 20, { steps: 5 });
  await page.mouse.up();
  expect((await corregidos())[0]).toEqual([sola.id]);
  await pin.click();
  await page.getByRole('button', { name: 'Volver a la posición de la guía' }).click();
  expect(await corregidos()).toEqual([[], []]);
});

test('align: Xion uses its shops and places, the account keeps the alignment but never the image', async ({ page }) => {
  await page.addInitScript(() => {
    const docs = {};
    window.__docs = docs;
    const db = { doc: (p) => ({ get: async () => ({ exists: !!docs[p], data: () => docs[p], metadata: { fromCache: false } }), set: async (v) => { docs[p] = JSON.parse(JSON.stringify(v)); }, onSnapshot: () => () => {} }) };
    if (window.name) docs['data/users/u1/mapa'] = JSON.parse(window.name);
    window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : null) };
  });
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'xion');
  await cargar(page, await imagen(page));
  await page.click('#m-alinear');
  await expect(page.locator('#m-alinear-ref')).toContainText("Lyle's shop (Tienda de Lyle)");
  for (const [i, [x, y]] of [[0.2, 0.2], [0.8, 0.3], [0.5, 0.8]].entries()) {
    await tocar(page, { x, y });
    await expect(page.locator('.pin.ref.puesto')).toHaveCount(i + 1);
  }
  await expect.poll(() => page.evaluate(() => Object.keys(window.__docs['data/users/u1/mapa']?.alin?.xion?.pares || {}).length), { timeout: 8000 }).toBe(3);
  const doc = await page.evaluate(() => JSON.stringify(window.__docs['data/users/u1/mapa']));
  expect(doc.length).toBeLessThan(2000); // coordinates only
  // Another device: no local data, only the account.
  await page.evaluate((d) => { window.name = d; localStorage.clear(); }, doc);
  await page.reload();
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sbg.puntos.v1') || '{}').alin?.xion?.pares || {}).length)).toBe(3);
});
