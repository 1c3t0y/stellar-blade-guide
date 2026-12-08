import { test, expect } from '@playwright/test';
import { SINGLE, PAGES, watch } from './helpers.js';

// Simula el runtime de artifacts de Claude: claude.use("sample" | "db" | "user").
function mockClaude(mode = 'ok') {
  return ({ mode }) => {
    window.__dbWrites = [];
    window.__calls = [];
    // La cuenta simulada vive en Node (conCuenta), fuera del navegador; sin eso, en memoria.
    let mem = null;
    const leer = async () => (window.__leer ? window.__leer() : mem);
    const guardar = async (d) => { if (window.__guardar) await window.__guardar(d); else mem = d; };
    const snap = (d) => ({ exists: !!d, data: () => d, metadata: { fromCache: mode === 'sin-red', hasPendingWrites: false } });
    const subs = [];
    window.__remoto = async (d) => { await guardar(d); subs.forEach((f) => f(snap(d))); };
    const db = {
      doc(path) {
        return {
          get: async () => snap(await leer()),
          set: async (v) => { await window.__remoto(v); window.__dbWrites.push({ path, v: JSON.parse(JSON.stringify(v)) }); },
          onSnapshot: (f) => { subs.push(f); return () => {}; },
        };
      },
    };
    window.claude = {
      use: async (name) => {
        if (name === 'db') return db;
        if (name === 'user') return { id: async () => 'jugador-1' };
        if (name !== 'sample' || mode === 'null') return null;
        const fn = async (input, opts) => {
          window.__calls.push({ ultimo: input[input.length - 1].content, n: input.length, cache: opts.cache, tools: opts.tools.map((t) => t.name), tieneSignal: !!opts.signal });
          if (mode === 'not_granted') throw { code: 'not_granted', message: 'sin permiso' };
          if (mode === 'rate_limited') throw { code: 'rate_limited', message: 'espera' };
          const T = Object.fromEntries(opts.tools.map((t) => [t.name, t]));
          const r1 = await T.progreso.execute({ region: 'Great Desert' });
          const r2 = await T.pendientes_cerca.execute({ region: 'Great Desert', campamento: 'Crumbling Rooftop' });
          const r3 = await T.marcar.execute({ ids: ['c-starwell'] });
          const r4 = await T.mostrar_en_mapa.execute({ ids: ['c-starwell'] });
          window.__toolResults = { r1, r2, r3, r4 };
          opts.onText({ text: 'Listo…', delta: 'Listo…' });
          return { text: `Listo. Marqué Starwell (c-starwell). Lo más cercano: ${r2.items[0].nombre} (${r2.items[0].id}). <b>no es html</b>`, truncated: false };
        };
        fn.json = async () => ({});
        return fn;
      },
    };
  };
}

test('asistente con sample simulado: herramientas, confirmación, mapa y botones de IDs', async ({ page }) => {
  const w = watch(page);
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await expect(page.locator('#btn-preguntar')).toBeVisible();
  await page.click('#btn-preguntar');
  await page.fill('#asistente textarea', 'Estoy junto al teatro, ¿qué me falta?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  // La herramienta marcar espera la confirmación del jugador.
  await expect(page.locator('#asistente .confirm')).toBeVisible();
  await expect(page.locator('#asistente .confirm')).toContainText('Starwell');
  await page.click('#asist-confirmar');
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('Marqué Starwell');
  // El texto se muestra como texto, nunca como HTML.
  await expect(page.locator('#asistente .msg.msg-bot b')).toHaveCount(0);
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('<b>no es html</b>');
  // Los IDs se vuelven botones "Ver en el mapa".
  await expect(page.locator('#asistente .id-btn[data-id="c-starwell"]')).toBeVisible();
  const r = await page.evaluate(() => window.__toolResults);
  expect(r.r3.ok).toBe(true);
  expect(r.r2.items.length).toBeGreaterThan(0);
  expect(r.r4.mostrados).toBe(1);
  // mostrar_en_mapa abrió el mapa en el punto
  await expect(page.locator('#view-mapa')).toBeVisible();
  await expect(page.locator('.pin.pulse').first()).toBeVisible();
  // marcar guardó el progreso y se sincronizó con db en data/users/<uid>/progress
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1')));
  expect(stored.perfiles[0].checked['c-starwell']).toBe(true);
  await expect.poll(async () => page.evaluate(() => window.__dbWrites.filter((x) => x.v.checked['c-starwell']).length)).toBeGreaterThan(0);
  const dbw = await page.evaluate(() => window.__dbWrites.at(-1));
  expect(dbw.path).toBe('data/users/jugador-1/progress');
  expect(Array.isArray(dbw.v.perfiles)).toBe(true);
  const calls = await page.evaluate(() => window.__calls);
  expect(calls[0].cache).toBe(false);
  expect(calls[0].tieneSignal).toBe(true);
  expect(calls[0].tools).toEqual(['buscar', 'pendientes_cerca', 'progreso', 'marcar', 'desmarcar', 'mostrar_en_mapa']);
  expect(calls[0].ultimo).toBe('Estoy junto al teatro, ¿qué me falta?');
  // Botón del ID centra el mapa
  await page.click('#asistente .id-btn[data-id="c-starwell"]');
  await expect(page.locator('.leaflet-popup')).toContainText('Starwell');
  expect(w.errors).toEqual([]);
});

test('si el jugador dice "No", no se marca nada', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await page.click('#btn-preguntar');
  await page.fill('#asistente textarea', 'Ya tengo Starwell');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await page.click('#asist-cancelar');
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('Listo');
  const r = await page.evaluate(() => window.__toolResults.r3);
  expect(r.ok).toBe(false);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1') || 'null'));
  expect(stored?.perfiles?.[0]?.checked?.['c-starwell']).toBeFalsy();
});

test('not_granted oculta el panel; rate_limited avisa y no reintenta', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'not_granted' });
  await page.goto(SINGLE);
  await page.click('#btn-preguntar');
  await page.fill('#asistente textarea', 'hola');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.locator('#asistente')).toBeHidden();
  await expect(page.locator('#btn-preguntar')).toBeHidden();

  const p2 = await page.context().newPage();
  await p2.addInitScript(mockClaude(), { mode: 'rate_limited' });
  await p2.goto(SINGLE);
  await p2.click('#btn-preguntar');
  await p2.fill('#asistente textarea', 'hola');
  await p2.getByRole('button', { name: 'Enviar' }).click();
  await expect(p2.locator('#asistente .msg.msg-bot')).toContainText('esperar');
  await p2.waitForTimeout(500);
  expect(await p2.evaluate(() => window.__calls.length)).toBe(1);
});

test('si sample es null o claude.use no existe, no aparece el asistente y la página funciona igual', async ({ page }) => {
  const w = watch(page);
  await page.addInitScript(mockClaude(), { mode: 'null' });
  await page.goto(SINGLE);
  await page.waitForTimeout(300);
  await expect(page.locator('#btn-preguntar')).toBeHidden();
  const p2 = await page.context().newPage();
  await p2.goto(PAGES);
  await p2.waitForTimeout(300);
  await expect(p2.locator('#btn-preguntar')).toBeHidden();
  await expect(p2.locator('#btn-llevar')).toBeVisible();
  expect(w.errors).toEqual([]);
});

test('Llevar a Claude: copia el texto y abre claude.ai/new?q=', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; });
  await page.goto(PAGES);
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'great-desert');
  await page.selectOption('#c-camp', 'cp-crumbling-rooftop-legion-camp');
  await page.click('#btn-llevar');
  await page.fill('#hc-pregunta', '¿Hace falta algo antes de lanzarme por el tubo?');
  await page.click('#hc-abrir');
  // Primero copia y luego abre: hay que esperar.
  await expect.poll(() => page.evaluate(() => window.__opened[0] || '')).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('Crumbling Rooftop');
  expect(clip).toContain('¿Hace falta algo antes de lanzarme por el tubo?');
  expect(clip.length).toBeLessThanOrEqual(14000);
  await expect(page.locator('#dlg-claude [role=status]')).toContainText('Texto copiado');
});

const CUENTA = { perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: { 'p-koi': true, 'c-pixie': true } }], perfilActivo: 'p1', checked: { 'p-koi': true, 'c-pixie': true }, updatedAt: 1 };
/** Cuenta guardada fuera del navegador, para que una recarga no pueda perderla. */
async function conCuenta(page, doc) {
  const cuenta = { doc };
  await page.exposeFunction('__leer', () => cuenta.doc);
  await page.exposeFunction('__guardar', (d) => { cuenta.doc = d; });
  return cuenta;
}
const marcas = (page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sbg.progreso.v1')).perfiles[0].checked).sort());

test('cuenta: abrir la guía no escribe nada y trae lo guardado; respeta marcas y desmarcas de otro lado', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  const cuenta = await conCuenta(page, CUENTA);
  await page.goto(SINGLE);
  await expect(page.locator('#perfil')).toContainText('NG+');
  expect(await marcas(page)).toEqual(['c-pixie', 'p-koi']);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.__dbWrites.length)).toBe(0);
  // Claude, desde un chat, quita una marca y pone otra en `checked`.
  await page.evaluate((d) => window.__remoto({ ...d, checked: { 'p-koi': true, 'c-starwell': true } }), CUENTA);
  await expect.poll(() => marcas(page)).toEqual(['c-starwell', 'p-koi']);
  // Un cambio aquí conserva lo demás, y la desmarca de otro lado no revive al recargar.
  await page.fill('#f-q', 'Koi');
  await page.locator('#cb-p-koi').click();
  await expect.poll(() => page.evaluate(() => window.__dbWrites.length)).toBe(1);
  expect(Object.keys(cuenta.doc.checked)).toEqual(['c-starwell']);
  await page.reload();
  await page.waitForTimeout(900);
  expect(await marcas(page)).toEqual(['c-starwell']);
  expect(Object.keys(cuenta.doc.checked)).toEqual(['c-starwell']);
});

test('cuenta: sin respuesta del servidor no se escribe nada', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'sin-red' });
  await page.goto(SINGLE);
  await page.fill('#f-q', 'Koi');
  await page.locator('#cb-p-koi').click();
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.__dbWrites.length)).toBe(0);
  expect(await marcas(page)).toEqual(['p-koi']);
});
