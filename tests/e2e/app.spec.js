import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { SINGLE, PAGES, ROOT, watch } from './helpers.js';

const VISTAS = ['inicio', 'claude', 'lista', 'mapa', 'cerca', 'progreso', 'mas'];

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
  await page.getByRole('button', { name: 'Editar «Primera partida»' }).click();
  await page.getByRole('combobox', { name: 'Tipo de partida', exact: true }).selectOption('ngp');
  await expect(page.getByLabel('Nombre')).toHaveValue('NG+');
  await expect(page.locator('#sec-perfiles .profile-name')).toHaveText('NG+');
  await page.reload();
  await expect(page.locator('#perfil')).toContainText('NG+');
  await page.click('.tabs button[data-view=mas]');
  await expect(page.locator('#sec-perfiles .profile-name')).toHaveText('NG+');
});

test('playthroughs: deleting asks first; the only one starts over', async ({ page }) => {
  await page.goto(SINGLE);
  await page.evaluate(() => localStorage.setItem('sbg.progreso.v1', JSON.stringify({ perfiles: [
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 'c-starwell': true } },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: { 'c-liquid-fire': true } }], perfilActivo: 'p2' })));
  await page.reload();
  await page.click('.tabs button[data-view=mas]');
  const tarjetas = page.locator('#sec-perfiles .profile-name');
  await expect(tarjetas).toHaveText(['Primera partida', 'NG+']);
  // Cancel keeps everything.
  await page.getByRole('button', { name: 'Borrar «NG+»' }).click();
  await expect(page.locator('dialog.ask')).toContainText('¿Borrar la partida «NG+»?');
  await page.locator('dialog.ask').getByRole('button', { name: 'Cancelar' }).click();
  await expect(tarjetas).toHaveText(['Primera partida', 'NG+']);
  // Confirming deletes it, and the other one is the one in use.
  await page.getByRole('button', { name: 'Borrar «NG+»' }).click();
  await page.locator('dialog.ask').getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(tarjetas).toHaveText(['Primera partida']);
  await expect(page.locator('#toast')).toContainText('Partida borrada');
  await expect(page.locator('#perfil option')).toHaveCount(1);
  await expect(page.locator('#sec-perfiles .profile.active')).toContainText('Marcadas en esta partida: 1');
  // The only one: it warns and starts over with an empty playthrough.
  await page.getByRole('button', { name: 'Borrar «Primera partida»' }).click();
  await expect(page.locator('dialog.ask')).toContainText('es tu única partida');
  await page.locator('dialog.ask').getByRole('button', { name: 'Borrar y empezar de cero' }).click();
  await expect(page.locator('#sec-perfiles .profile.active')).toContainText('Marcadas en esta partida: 0');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(st.perfiles).toHaveLength(1);
  expect(st.perfiles[0].checked).toEqual({});
});

test('what to track: one profile at a time, and it filters the List, Progress and the search', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await expect(page.locator('#seg-p-todo')).toBeChecked();
  await page.check('#seg-p-platino');
  await expect(page.locator('#seg-p-platino')).toBeChecked();
  await expect(page.locator('#seg-p-trajes')).not.toBeChecked(); // platinum includes the outfits, but it's its own profile
  await expect(page.locator('#seg-p-todo')).not.toBeChecked();
  await expect(page.locator('.seg-perfil.activo')).toContainText('bastan 30 trajes');
  await expect(page.locator('.seg-perfil.activo')).toContainText('Incluye: ');
  await expect(page.locator('#seg-p-platino')).toBeFocused();
  // The list: no requests at all, not even when searching for one by name.
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('#view-lista .cat-chips')).not.toContainText('Peticiones del tablón');
  await expect(page.locator('#f-cat option[value=peticion]')).toHaveCount(0);
  await expect(page.locator('.list-summary')).toContainText('fuera de tu perfil');
  await page.fill('#f-q', 'Lurker Hunt');
  await expect(page.locator('[data-open="r-lurker-hunt"]')).toHaveCount(0);
  await expect(page.locator('.list-summary')).toContainText('1 fuera de tu perfil');
  await page.fill('#f-q', '');
  // Progress counts only that, and links back to the choice.
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso')).toContainText('Sigues: Platino.');
  await page.click('#prog-seguir');
  await expect(page.locator('#sec-seguir h2')).toBeFocused();
  // Kept after reloading, in this playthrough's data.
  await page.reload();
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(st.perfiles[0].seguir).toBe('platino');
  // The Banco de datos de EVE: Stellar Tears and photos, no camps.
  await page.click('.tabs button[data-view=mas]');
  await page.check('#seg-p-eve');
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('#view-lista .cat-chips')).toContainText('Stellar Tears');
  await expect(page.locator('#view-lista .cat-chips')).toContainText('Retos de fotos');
  await expect(page.locator('#view-lista .cat-chips')).not.toContainText('Campamentos');
  // Back to everything.
  await page.click('.tabs button[data-view=mas]');
  await page.check('#seg-p-todo');
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('.list-summary')).not.toContainText('fuera de tu perfil');
});

test('own tracking profiles: create with a name and description, edit, copy a guide profile and delete', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.click('#seg-crear');
  await expect(page.locator('#seg-ed-nombre')).toBeFocused();
  await page.click('#seg-ed-guardar');
  await expect(page.locator('#seg-ed-error')).toHaveText('Ponle un nombre.');
  await expect(page.locator('#seg-ed-nombre')).toBeFocused();
  await page.fill('#seg-ed-nombre', 'Platino y trajes');
  await page.fill('#seg-ed-desc', 'Lo que de verdad quiero sacar.');
  await page.click('#seg-ed-guardar');
  await expect(page.locator('#seg-ed-error')).toHaveText('Elige al menos una categoría.');
  for (const c of ['trofeo', 'traje', 'body-core']) await page.check(`#seg-ed-cat-${c}`);
  await expect(page.locator('.seg-editor')).toContainText('Con esto sigues');
  const r = await new AxeBuilder({ page }).include('#sec-seguir').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((x) => x.id)).toEqual([]);
  await page.click('#seg-ed-guardar');
  const activo = page.locator('.seg-perfil.activo');
  await expect(activo).toContainText('Platino y trajes');
  await expect(activo).toContainText('Tuyo');
  await expect(activo).toContainText('Lo que de verdad quiero sacar.');
  await expect(activo).toContainText('Incluye: Trajes, Body Cores, Trofeos.');
  await expect(activo.locator('input[type=radio]')).toBeFocused();
  // Edit it.
  await activo.getByRole('button', { name: /Editar/ }).click();
  await expect(page.locator('#seg-ed-nombre')).toHaveValue('Platino y trajes');
  await page.fill('#seg-ed-nombre', 'Mi platino');
  await page.uncheck('#seg-ed-cat-body-core');
  await page.click('#seg-ed-guardar');
  await expect(page.locator('.seg-perfil.activo')).toContainText('Mi platino');
  await expect(page.locator('.seg-perfil.activo')).toContainText('Incluye: Trajes, Trofeos.');
  // A guide profile is copied, not changed.
  await page.click('#seg-copiar-eve');
  await expect(page.locator('#seg-ed-nombre')).toHaveValue('Banco de datos de EVE (mi versión)');
  await expect(page.locator('#seg-ed-cat-lagrima')).toBeChecked();
  await expect(page.locator('.seg-editor')).toContainText('Los perfiles de la guía no cambian');
  await page.locator('.seg-editor').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.locator('#seg-crear')).toBeFocused();
  // Kept after reloading; deleting it asks first and goes back to everything.
  await page.reload();
  await page.click('.tabs button[data-view=mas]');
  await page.locator('.seg-perfil.activo').getByRole('button', { name: /Borrar/ }).click();
  await page.locator('dialog.ask').getByRole('button', { name: 'Borrar' }).click();
  await expect(page.locator('#seg-p-todo')).toBeChecked();
  await expect(page.locator('#sec-seguir')).not.toContainText('Mi platino');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(st.seguimientos).toBeUndefined();
});

test('map: the center button brings back the whole region after zooming in', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mapa]');
  const mapa = page.locator('#leaflet');
  await page.waitForTimeout(400); // the map fits the region a moment after it shows
  const inicial = await mapa.getAttribute('data-zoom');
  expect(inicial).not.toBe('cerca');
  for (let i = 0; i < 6; i++) { await page.click('.leaflet-control-zoom-in'); await page.waitForTimeout(350); } // Leaflet ignores clicks mid-animation
  await expect(mapa).toHaveAttribute('data-zoom', 'cerca');
  await page.click('#m-centrar');
  await expect(mapa).toHaveAttribute('data-zoom', inicial);
  await expect(page.locator('#m-centrar')).toHaveAccessibleName('Centrar el mapa: ver toda la región');
});

test('home: a new visit with progress opens a summary, "last time" and the way back; reloads and the setting skip it', async ({ page, context }) => {
  await page.goto(SINGLE);
  await expect(page.locator('#view-lista')).toBeVisible(); // nothing marked: no home screen
  await page.fill('#f-q', 'Starwell');
  await page.locator('#cb-c-starwell').check();
  await page.click('.tabs button[data-view=mapa]');
  await page.selectOption('#m-region', 'great-desert');
  await page.reload();
  await expect(page.locator('#view-mapa')).toBeVisible(); // a reload stays where it was
  // A new visit (new tab, new session).
  const p2 = await context.newPage();
  await p2.goto(SINGLE);
  await expect(p2.locator('#view-inicio')).toBeVisible();
  await expect(p2.locator('#view-inicio')).toContainText('¡Hola de nuevo!');
  await expect(p2.locator('#view-inicio')).toContainText('Starwell');
  await expect(p2.locator('#view-inicio')).toContainText('hace un momento');
  await expect(p2.locator('#view-inicio')).toContainText('Estabas en el Mapa de Great Desert');
  await expect(p2.locator('#view-inicio')).toContainText('Te falta en Great Desert');
  const r = await new AxeBuilder({ page: p2 }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((x) => x.id)).toEqual([]);
  await p2.click('#inicio-seguir');
  await expect(p2.locator('#view-mapa')).toBeVisible();
  // The title goes back home; "Qué me falta cerca" opens Nearby on the item's camp.
  await p2.click('#ir-inicio');
  await expect(p2.locator('#view-inicio')).toBeVisible();
  await p2.click('#inicio-cerca');
  await expect(p2.locator('#view-cerca')).toBeVisible();
  await expect(p2.locator('#c-camp')).not.toHaveValue('');
  // Turned off, the next visit opens where the player was.
  await p2.click('#ir-inicio');
  await p2.uncheck('#inicio-mostrar');
  const p3 = await context.newPage();
  await p3.goto(SINGLE);
  await expect(p3.locator('#view-inicio')).toBeHidden();
});

test('marking in the List or Nearby keeps the page where it was, with the focus on the checkbox', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=lista]');
  const cb = page.locator('#lista-items input[type=checkbox]').nth(40);
  const id = await cb.getAttribute('id');
  await cb.scrollIntoViewIfNeeded();
  const antes = await page.evaluate(() => scrollY);
  expect(antes).toBeGreaterThan(1000);
  await cb.check();
  await expect(page.locator('#' + id)).toBeChecked();
  expect(Math.abs(await page.evaluate(() => scrollY) - antes)).toBeLessThan(5);
  await expect(page.locator('#' + id)).toBeFocused();
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'great-desert');
  await page.selectOption('#c-camp', 'cp-oasis-supply-camp');
  const nc = page.locator('#c-results .near-item input[type=checkbox]').nth(8);
  await nc.scrollIntoViewIfNeeded();
  const a2 = await page.evaluate(() => scrollY);
  await nc.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#c-results .near-item input:focus')).toHaveCount(1); // the one now in its place
  expect(Math.abs(await page.evaluate(() => scrollY) - a2)).toBeLessThan(5);
});

test('from Progress to the List: the filter applies, the chips change and clear it, and marks can be undone', async ({ page }) => {
  await page.goto(SINGLE);
  // Opened the List once first, so its controls already exist when Progress changes the filters.
  await page.click('.tabs button[data-view=lista]');
  await page.click('.tabs button[data-view=progreso]');
  await page.locator('#view-progreso .cat-progress button.linklike', { hasText: 'Latas' }).click();
  await expect(page.locator('#view-lista')).toBeVisible();
  await expect(page.locator('#f-cat')).toHaveValue('lata');
  const ids = () => page.$$eval('#lista-items [data-open]', (els) => els.map((e) => e.dataset.open));
  expect((await ids()).every((id) => id.startsWith('c-'))).toBe(true);
  // Mark and unmark one.
  const cb = page.locator('#cb-c-starwell');
  await cb.check();
  await expect(cb).toBeChecked();
  await cb.uncheck();
  await expect(cb).not.toBeChecked();
  // The chip of the same category clears the filter; another chip filters by it.
  await page.click('#view-lista .cat-chips button[data-cat=lata]');
  await expect(page.locator('#f-cat')).toHaveValue('');
  expect((await ids()).some((id) => !id.startsWith('c-'))).toBe(true);
  if (!(await page.locator('#view-lista .cat-chips button[data-cat=pez]').isVisible())) await page.click('#view-lista .cat-chips .chip-mas'); // folded on phones
  await page.click('#view-lista .cat-chips button[data-cat=pez]');
  await expect(page.locator('#f-cat')).toHaveValue('pez');
  expect((await ids()).every((id) => id.startsWith('p-'))).toBe(true);
  // From a cell of the table: category and region; the region select clears it.
  await page.click('.tabs button[data-view=progreso]');
  await page.locator('#view-progreso button.cell').first().click();
  await expect(page.locator('#f-region')).not.toHaveValue('');
  await page.selectOption('#f-region', '');
  await expect(page.locator('#f-region')).toHaveValue('');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.ui.v1')).filtro);
  expect(st.region).toBe('');
});

test('chip groups fold into aligned rows with "Show all", and the summary bar is one line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=lista]');
  const chips = page.locator('#view-lista .cat-chips');
  const mas = chips.locator('.chip-mas');
  await expect(mas).toHaveText(/Ver todas \(\d+\)/);
  await expect(mas).toHaveAttribute('aria-expanded', 'false');
  const visibles = await chips.locator('button[data-cat]:visible').count();
  expect(visibles).toBeLessThan(await chips.locator('button[data-cat]').count());
  // Every row starts at the same x: a grid, not a strip that runs off the screen.
  const xs = await chips.locator('button:visible').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(Math.max(...xs)).toBeLessThanOrEqual(390);
  await mas.click();
  await expect(mas).toHaveText('Ver menos');
  await expect(mas).toBeFocused();
  expect(await chips.locator('button[data-cat]:visible').count()).toBe(await chips.locator('button[data-cat]').count());
  await mas.click();
  // A category picked in the select shows even when its chip would be folded.
  await page.selectOption('#f-cat', 'documento');
  await expect(chips.locator('button[data-cat=documento]')).toBeVisible();
  await expect(chips.locator('button[data-cat=documento]')).toHaveAttribute('aria-pressed', 'true');
  // The summary: count, bar and percentage, nothing else.
  await expect(page.locator('#view-lista .list-summary')).not.toContainText('null');
  await expect(page.locator('#view-lista .avance-pct')).toHaveText(/^\d+%$/);
  // Progress: the topics fold too, and each category is name, bar and count on one line.
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#view-progreso .toc .chip-mas')).toBeVisible();
  const fila = page.locator('#view-progreso .cat-progress li').first();
  const tops = await fila.locator(':scope > *').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }));
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(6);
});

test('outfit chains: the List, the detail and Nearby follow what each playthrough gives', async ({ page }) => {
  const estado = (perfiles, activo) => ({ version: 1, perfiles, perfilActivo: activo, updatedAt: 1 });
  const ponerPartidas = (st) => page.evaluate((s) => { localStorage.setItem('sbg.progreso.v1', JSON.stringify(s)); sessionStorage.setItem('sbg.inicio', '1'); }, st);
  await page.goto(SINGLE);
  await ponerPartidas(estado([{ id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: {} }], 'p1'));
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Wave');
  const fila = (id) => page.locator('#lista-items li.item').filter({ has: page.locator(`[data-open="${id}"]`) });
  // First playthrough: Black Wave is the one; Wild Wave waits for it.
  await expect(fila('s-base-black-wave').locator('.badge.var')).toHaveCount(0);
  await expect(fila('s-ngp-wild-wave').locator('.badge.var')).toHaveText('Ahí primero te toca Black Wave');
  // Taking Black Wave: this playthrough is done with that chest.
  await page.locator('#cb-s-base-black-wave').check();
  await expect(fila('s-ngp-wild-wave').locator('.badge.var')).toHaveText('En esta partida ya sacaste Black Wave de ahí');
  // The detail shows the chain in order and what you have.
  await page.locator('[data-open="s-ngp-wild-wave"]').click();
  const cad = page.locator('dialog .cadena li');
  await expect(cad).toHaveCount(3);
  await expect(cad.nth(0)).toContainText('Black Wave');
  await expect(cad.nth(0)).toContainText('ya lo tienes');
  await expect(cad.nth(1)).toHaveClass(/actual/);
  await expect(cad.nth(2)).toContainText('War Aegis');
  await page.keyboard.press('Escape');
  // NG+ after a first playthrough with Black Wave: Wild Wave is the one, War Aegis waits for it.
  await ponerPartidas(estado([
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 's-base-black-wave': true } },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: {} }], 'p2'));
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Wild Wave');
  await expect(fila('s-ngp-wild-wave').locator('.badge.var')).toHaveCount(0);
  await page.fill('#f-q', 'War Aegis');
  await expect(fila('s-ngpp-war-aegis').locator('.badge.var')).toHaveText('Ahí primero te toca Wild Wave');
  // Nearby: Wild Wave yes, War Aegis no.
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'great-desert');
  await page.selectOption('#c-camp', 'cp-oasis-supply-camp');
  await page.click('#c-cats button[data-cat=traje]'); // only outfits, so they all fit
  const cerca = page.locator('#c-results');
  await expect(cerca).toContainText('Wild Wave');
  await expect(cerca).not.toContainText('War Aegis');
  await expect(cerca).not.toContainText('Black Wave (Ola negra)'); // already had: its name, not the "variant of" text
});

test('a variant with no point of its own uses its chest\'s: detail, map (side by side) and Nearby', async ({ page }) => {
  await page.goto(SINGLE);
  await page.evaluate(() => {
    localStorage.setItem('sbg.progreso.v1', JSON.stringify({ version: 1, perfilActivo: 'p2', updatedAt: 1, perfiles: [
      { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 's-base-orca-engineer': true } },
      { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: {} }] }));
    sessionStorage.setItem('sbg.inicio', '1');
  });
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Orca Techie');
  await page.locator('[data-open="s-ngp-orca-techie"]').click();
  const dlg = page.locator('dialog#detalle');
  await expect(dlg.locator('.dlg-actions')).toContainText('Punto de otra versión de este traje (mismo cofre, aproximado): Orca Engineer');
  await expect(dlg.locator('.dlg-actions')).not.toContainText('Sin punto en el mapa');
  await dlg.locator('#dlg-via').click(); // the link opens the outfit it comes from
  await expect(dlg.locator('.cadena li.actual')).toContainText('Orca Engineer');
  await dlg.locator('.cadena button', { hasText: 'Orca Techie' }).click();
  await dlg.getByRole('button', { name: /Ver en el mapa/ }).click();
  // On the map: Orca Techie next to Orca Engineer (done, from the first playthrough), not on top of it.
  const techie = page.locator('.leaflet-marker-icon[title^="Orca Techie"]');
  const engineer = page.locator('.leaflet-marker-icon[title^="Orca Engineer"]');
  await expect(techie).toHaveCount(1);
  await expect(engineer.locator('.pin.done')).toHaveCount(1);
  const margen = (l) => l.evaluate((el) => `${el.style.marginLeft},${el.style.marginTop}`);
  expect(await margen(techie)).not.toBe(await margen(engineer));
  await expect(page.locator('.leaflet-popup')).toContainText('Punto de otra versión del traje');
  // Nearby: with a distance, and it says whose point it is.
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'spire-4');
  await page.selectOption('#c-camp', 'cp-s4-3');
  await page.click('#c-cats button[data-cat=traje]');
  const fila = page.locator('#c-results li.near-item').filter({ hasText: 'Orca Techie' });
  await expect(fila).toHaveCount(1);
  await expect(fila.locator('.badge', { hasText: 'punto de otra versión' })).toHaveCount(1);
});

test('map: what you have got can be taken off the map instead of faded; camps stay', async ({ page }) => {
  await page.goto(SINGLE);
  await page.evaluate(() => {
    localStorage.setItem('sbg.progreso.v1', JSON.stringify({ version: 1, perfilActivo: 'p1', perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 'c-starwell': true, 'cp-oasis-supply-camp': true } }] }));
    sessionStorage.setItem('sbg.inicio', '1');
  });
  await page.reload();
  await page.click('.tabs button[data-view=mapa]');
  const starwell = page.locator('.leaflet-marker-icon[title^="Starwell"]');
  const oasis = page.locator('.leaflet-marker-icon[title^="Oasis Supply Camp"]');
  await expect(starwell.locator('.pin.done')).toHaveCount(1); // faded, as before
  await page.click('#m-capas');
  await page.check('#m-quitar-hechos');
  await expect(starwell).toHaveCount(0);
  await expect(oasis).toHaveCount(1);
  await expect(page.locator('#m-leyenda')).not.toContainText('Conseguido');
  // The layers still work: the new box isn't taken for a category.
  await page.uncheck('#m-capas-panel .capas input[value=lata]');
  await page.check('#m-capas-panel .capas input[value=lata]');
  const mapa = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.ui.v1')).mapa);
  expect(mapa.quitarHechos).toBe(true);
  expect(mapa.capas).toContain('lata');
  expect(mapa.capas).not.toContain('on');
  // Marking from a point's popup takes it off and says how to undo it.
  await page.click('#m-capas');
  const otra = page.locator('.leaflet-marker-icon[title^="Milky Pop Zero"]');
  await expect(otra).toHaveCount(1);
  await otra.evaluate((el) => el.click()); // it may sit under the toolbar on a phone: the click is what matters
  await page.locator('.leaflet-popup input[type=checkbox]').click(); // the point (and its popup) goes away at once
  await expect(page.locator('#toast')).toContainText('Ya no se muestra en el mapa');
  await expect(otra).toHaveCount(0);
  // It's remembered; unchecking brings it back faded.
  await page.reload();
  await page.click('.tabs button[data-view=mapa]');
  await expect(starwell).toHaveCount(0);
  await page.click('#m-capas');
  await page.uncheck('#m-quitar-hechos');
  await expect(starwell.locator('.pin.done')).toHaveCount(1);
});

test('earlier playthrough: from an outfit\'s detail, "No" on the notice, and importing into an NG+', async ({ page }) => {
  const ponerPartidas = (st) => page.evaluate((s) => { localStorage.setItem('sbg.progreso.v1', JSON.stringify(s)); sessionStorage.setItem('sbg.inicio', '1'); }, st);
  const unaNGp = (checked) => ({ version: 1, perfilActivo: 'p1', perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked }], updatedAt: 1 });
  await page.goto(SINGLE);
  await ponerPartidas(unaNGp({ 's-base-black-rose': true }));
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Angelic Rose');
  await page.locator('[data-open="s-ngp-angelic-rose"]').click();
  await expect(page.locator('dialog .cadena + .note')).toContainText('En esta partida ya sacaste Black Rose de ahí');
  await page.click('#var-anterior');
  await expect(page.locator('#toast')).toContainText('Black Rose pasó a «Primera partida»');
  await expect(page.locator('dialog .cadena + .note')).toHaveText('En esta partida te toca este.');
  await expect(page.locator('#var-anterior')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.click('.tabs button[data-view=mas]');
  await expect(page.locator('#sec-perfiles .profile').first()).toContainText('Primera partida');
  // "No, I got them here": not asked again, even after reloading.
  await ponerPartidas(unaNGp({ 's-base-black-rose': true }));
  await page.reload();
  await page.click('.tabs button[data-view=inicio]');
  await page.getByRole('button', { name: 'No, los saqué en esta partida' }).click();
  await expect(page.locator('#inicio-anterior')).toHaveCount(0);
  await page.reload();
  await page.click('.tabs button[data-view=inicio]');
  await expect(page.locator('#inicio-anterior')).toHaveCount(0);
  // Importing into an NG+: the guide asks; "An earlier one" goes to a new playthrough above.
  await page.click('.tabs button[data-view=mas]');
  await page.click('#imp-pegar summary');
  await page.fill('#imp-text', JSON.stringify({ checked: { 's-base-photogenic': true, 'c-starwell': true } }));
  await page.getByRole('button', { name: 'Importar texto' }).click();
  await expect(page.locator('dialog.ask')).toContainText('Tu partida activa es NG+');
  await page.getByRole('button', { name: 'De una anterior' }).click();
  await expect(page.locator('#imp-res')).toContainText('2 marcas en una nueva «Primera partida», arriba de NG+');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(st.perfiles.map((p) => p.partida)).toEqual(['ng', 'ngp']);
  expect(st.perfilActivo).toBe('p1');
  expect(Object.keys(st.perfiles[0].checked).sort()).toEqual(['c-starwell', 's-base-photogenic']);
});

test('help for starting NG+ after a first playthrough without the guide, linked from Import', async ({ page }) => {
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  const ayuda = page.locator('#pf-empezar');
  await expect(ayuda.locator('summary')).toHaveText('¿Ya jugaste tu primera partida sin la guía?');
  await expect(ayuda).not.toHaveAttribute('open', '');
  await page.click('#imp-empezar');
  await expect(ayuda).toHaveAttribute('open', '');
  await expect(ayuda.locator('summary')).toBeFocused();
  await expect(ayuda.locator('ol li')).toHaveCount(3);
  await expect(ayuda).toContainText('Agregar una partida');
  await expect(ayuda).toContainText('De una anterior');
  // The steps name the real controls.
  await expect(page.locator('#sec-perfiles .profile-new h3')).toHaveText('Agregar una partida');
});

test('a box and what it holds share a point on the map, side by side', async ({ page }) => {
  await page.goto(SINGLE);
  await page.evaluate(() => {
    localStorage.setItem('sbg.ui.v1', JSON.stringify({ mapa: { capas: 'todas' } }));
    sessionStorage.setItem('sbg.inicio', '1');
  });
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Camouflage');
  await page.locator('[data-open="x-camouflage-type-exospine"]').click();
  await page.locator('dialog#detalle').getByRole('button', { name: /Ver en el mapa/ }).click();
  const caja = page.locator('.leaflet-marker-icon[title^="Supply Box #7"]');
  const exo = page.locator('.leaflet-marker-icon[title^="Camouflage-Type Exospine"]');
  await expect(caja).toHaveCount(1);
  await expect(exo).toHaveCount(1);
  const donde = (l) => l.evaluate((el) => ({ t: el.style.transform, m: `${el.style.marginLeft},${el.style.marginTop}` }));
  const [a, b] = [await donde(caja), await donde(exo)];
  expect(a.t).toBe(b.t); // same point...
  expect(a.m).not.toBe(b.m); // ...and neither hides the other
});
