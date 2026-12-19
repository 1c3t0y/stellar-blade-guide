import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SINGLE, PAGES, watch } from './helpers.js';

// Simulates the Claude artifact runtime: claude.use("sample" | "db" | "user").
function mockClaude(mode = 'ok') {
  return ({ mode }) => {
    window.__dbWrites = [];
    window.__calls = [];
    // The simulated account lives in Node (conCuenta), outside the browser; without it, in memory.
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
          if (mode === 'spoiler') {
            // What Claude would read with the limit at Xion.
            const err = async (f) => { try { await f(); return ''; } catch (e) { return e.message; } };
            window.__spoiler = {
              descripciones: JSON.stringify(opts.tools.map(({ description, inputSchema }) => ({ description, inputSchema }))),
              caja: JSON.stringify(await T.buscar.execute({ texto: 'b-xi-10' })),
              region: await err(() => T.progreso.execute({ region: 'Great Desert' })),
              marcar: await err(() => T.marcar.execute({ ids: ['c-starwell'] })),
              contexto: input[0].content,
            };
            return { text: 'Listo.', truncated: false };
          }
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

test('assistant with a simulated sample: tools, confirmation, map and ID buttons', async ({ page }) => {
  const w = watch(page);
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await expect(page.locator('#view-claude #asistente')).toBeVisible(); // inside Claude, the guide opens in the chat
  await page.fill('#asistente textarea', 'Estoy junto al teatro, ¿qué me falta?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  // The marcar tool waits for the player's confirmation.
  await expect(page.locator('#asistente .confirm')).toBeVisible();
  await expect(page.locator('#asistente .confirm')).toContainText('Starwell');
  await page.click('#asist-confirmar');
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('Marqué Starwell');
  // Text is shown as text, never as HTML.
  await expect(page.locator('#asistente .msg.msg-bot b')).toHaveCount(0);
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('<b>no es html</b>');
  // IDs become "Ver en el mapa" buttons.
  await expect(page.locator('#asistente .id-btn[data-id="c-starwell"]')).toBeVisible();
  const r = await page.evaluate(() => window.__toolResults);
  expect(r.r3.ok).toBe(true);
  expect(r.r2.items.length).toBeGreaterThan(0);
  expect(r.r4.mostrados).toBe(1);
  // mostrar_en_mapa doesn't take the player out of the chat: it leaves a button
  await expect(page.locator('#view-claude')).toBeVisible();
  await page.click('.ver-mapa');
  await expect(page.locator('#view-mapa')).toBeVisible();
  await expect(page.locator('.pin.pulse').first()).toBeVisible();
  await expect(page.locator('#leaflet')).toHaveAttribute('data-zoom', 'cerca'); // zoomed in on the point
  // marcar saved the progress and it synced with db at data/users/<uid>/progress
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
  // The ID button centers the map; the conversation is still in the Claude tab
  await page.click('.tabs button[data-view=claude]');
  await page.click('#asistente .id-btn[data-id="c-starwell"]');
  await expect(page.locator('.leaflet-popup')).toContainText('Starwell');
  expect(w.errors).toEqual([]);
});

test('if the player says "No", nothing gets marked', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await page.fill('#asistente textarea', 'Ya tengo Starwell');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await page.click('#asist-cancelar');
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('Listo');
  const r = await page.evaluate(() => window.__toolResults.r3);
  expect(r.ok).toBe(false);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sbg.progreso.v1') || 'null'));
  expect(stored?.perfiles?.[0]?.checked?.['c-starwell']).toBeFalsy();
});

test('not_granted hides the panel; rate_limited warns and does not retry', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'not_granted' });
  await page.goto(SINGLE);
  await page.fill('#asistente textarea', 'hola');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.locator('#asistente')).toBeHidden();
  await expect(page.locator('#btn-preguntar')).toBeHidden();
  await expect(page.locator('#cl-pregunta')).toHaveValue('hola'); // "Llevar a Claude" takes over, with the question

  const p2 = await page.context().newPage();
  await p2.addInitScript(mockClaude(), { mode: 'rate_limited' });
  await p2.goto(SINGLE);
  await p2.fill('#asistente textarea', 'hola');
  await p2.getByRole('button', { name: 'Enviar' }).click();
  await expect(p2.locator('#asistente .msg.msg-bot')).toContainText('esperar');
  await p2.waitForTimeout(500);
  expect(await p2.evaluate(() => window.__calls.length)).toBe(1);
});

test('if sample is null or claude.use is missing, the assistant does not appear and the page works the same', async ({ page }) => {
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

test('Llevar a Claude: copies the text and opens claude.ai/new?q=', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; });
  await page.goto(PAGES);
  await page.click('.tabs button[data-view=cerca]');
  await page.selectOption('#c-region', 'great-desert');
  await page.selectOption('#c-camp', 'cp-crumbling-rooftop-legion-camp');
  await page.click('#btn-llevar');
  await page.fill('#hc-pregunta', '¿Hace falta algo antes de lanzarme por el tubo?');
  await page.click('#hc-abrir');
  // It copies first and then opens: wait for it.
  await expect.poll(() => page.evaluate(() => window.__opened[0] || '')).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('Crumbling Rooftop');
  expect(clip).toContain('¿Hace falta algo antes de lanzarme por el tubo?');
  expect(clip.length).toBeLessThanOrEqual(14000);
  await expect(page.locator('#dlg-claude [role=status]')).toContainText('Texto copiado');
});

const CUENTA = { perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: { 'p-koi': true, 'c-pixie': true } }], perfilActivo: 'p1', checked: { 'p-koi': true, 'c-pixie': true }, updatedAt: 1 };
/** Account stored outside the browser, so a reload can't lose it. */
async function conCuenta(page, doc) {
  const cuenta = { doc };
  await page.exposeFunction('__leer', () => cuenta.doc);
  await page.exposeFunction('__guardar', (d) => { cuenta.doc = d; });
  return cuenta;
}
const marcas = (page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sbg.progreso.v1')).perfiles[0].checked).sort());

test('account: opening the guide writes nothing and loads what is saved; respects marks added or removed elsewhere', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  const cuenta = await conCuenta(page, CUENTA);
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('#perfil')).toContainText('NG+');
  expect(await marcas(page)).toEqual(['c-pixie', 'p-koi']);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.__dbWrites.length)).toBe(0);
  // Claude, from a chat, removes one mark and adds another in `checked`.
  await page.evaluate((d) => window.__remoto({ ...d, checked: { 'p-koi': true, 'c-starwell': true } }), CUENTA);
  await expect.poll(() => marcas(page)).toEqual(['c-starwell', 'p-koi']);
  // A change here keeps the rest, and a mark removed elsewhere doesn't come back on reload.
  await page.fill('#f-q', 'Koi');
  await page.locator('#cb-p-koi').click();
  await expect.poll(() => page.evaluate(() => window.__dbWrites.length)).toBe(1);
  expect(Object.keys(cuenta.doc.checked)).toEqual(['c-starwell']);
  await page.reload();
  await page.waitForTimeout(900);
  expect(await marcas(page)).toEqual(['c-starwell']);
  expect(Object.keys(cuenta.doc.checked)).toEqual(['c-starwell']);
});

test('account: without a server answer nothing is written', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'sin-red' });
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Koi');
  await page.locator('#cb-p-koi').click();
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.__dbWrites.length)).toBe(0);
  expect(await marcas(page)).toEqual(['p-koi']);
});

test('switching language keeps the conversation and the draft, and the assistant answers in English', async ({ page }) => {
  await page.addInitScript(mockClaude(), { mode: 'rate_limited' });
  await page.goto(SINGLE);
  await page.fill('#asistente textarea', '¿Qué sigue?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.locator('.msg-bot')).toContainText('Claude pidió esperar');
  await page.fill('#asistente textarea', 'my draft');
  await page.locator('#idioma').dispatchEvent('click');
  await expect(page.locator('#asistente')).toBeVisible();
  await expect(page.locator('.msg-user')).toHaveText('¿Qué sigue?');
  await expect(page.locator('#asistente textarea')).toHaveValue('my draft');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('#asistente')).toContainText('Claude asked to wait. Try again in');
});

test('Claude tab in an artifact: suggestions, start tab, place and floating panel', async ({ page, isMobile, viewport }) => {
  const w = watch(page);
  const telefono = isMobile || viewport.width < 900;
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((x) => x.id)).toEqual([]);
  expect(await page.evaluate(() => window.__calls.length)).toBe(0); // nothing is asked until the player taps
  // "Acabo de conseguir…" only fills the box; the other suggestions are sent.
  await page.getByRole('button', { name: 'Acabo de conseguir…' }).click();
  await expect(page.locator('#asistente textarea')).toHaveValue('Acabo de conseguir ');
  expect(await page.evaluate(() => window.__calls.length)).toBe(0);
  await page.getByRole('button', { name: '¿Qué me falta cerca de donde estoy?' }).click();
  await expect(page.locator('.welcome')).toBeHidden();
  // A change waiting for confirmation is still there after going to another tab.
  await expect(page.locator('#asist-confirmar')).toBeVisible();
  await page.click('.tabs button[data-view=lista]');
  await expect(page.locator('#asistente')).toBeHidden();
  await page.click('#btn-preguntar');
  await page.click('#asist-cancelar');
  await expect(page.locator('.msg-bot')).toContainText('Listo');
  expect(await page.evaluate(() => window.__calls.length)).toBe(1);
  // The place chosen in the Claude tab is the one in "Cerca".
  await page.getByRole('button', { name: 'Cerrar el asistente' }).click();
  await page.click('.tabs button[data-view=claude]');
  await page.selectOption('#cl-camp', 'cp-oasis-supply-camp');
  await page.click('.tabs button[data-view=cerca]');
  await expect(page.locator('#c-camp')).toHaveValue('cp-oasis-supply-camp');
  // Questions from "Cerca" and from an entry are written in the box, not sent.
  await page.getByRole('button', { name: 'Pedirle una ruta a Claude' }).click();
  await expect(page.locator('#asistente textarea')).toHaveValue(/Arma una ruta con lo que me falta cerca de aquí\.$/);
  await page.fill('#asistente textarea', '');
  await page.getByRole('button', { name: 'Cerrar el asistente' }).click();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Starwell');
  await page.locator('[data-open="c-starwell"]').click();
  await page.click('#dlg-claude-btn');
  await expect(page.locator('#detalle')).toBeHidden();
  await expect(page.locator('#asistente textarea')).toHaveValue(/Starwell.*\(c-starwell\)/);
  await expect(page.locator('#asistente textarea')).toBeFocused();
  expect(await page.evaluate(() => window.__calls.length)).toBe(1);
  // On a phone, going to a point closes the panel so the map can be seen; on a computer they share the screen.
  await page.locator('#asistente .id-btn[data-id="c-starwell"]').click();
  await expect(page.locator('#view-mapa')).toBeVisible();
  if (telefono) await expect(page.locator('#asistente')).toBeHidden(); else await expect(page.locator('#asistente')).toBeVisible();
  // A reload stays in the same tab; a new visit starts in Claude.
  await page.reload();
  await expect(page.locator('#view-mapa')).toBeVisible();
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(page.locator('#view-claude')).toBeVisible();
  expect(w.errors).toEqual([]);
});

test('Claude tab on the web: opens in the list; the tab has "Llevar a Claude" with the chosen place', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(PAGES);
  await expect(page.locator('#view-lista')).toBeVisible();
  await page.click('.tabs button[data-view=claude]');
  await expect(page.locator('#asistente')).toBeHidden();
  await expect(page.locator('#btn-llevar')).toBeHidden(); // the tab already has it
  await page.getByRole('button', { name: '¿Qué me falta cerca de donde estoy?' }).click();
  await page.selectOption('#cl-region', 'great-desert');
  await page.selectOption('#cl-camp', 'cp-oasis-supply-camp');
  await expect(page.locator('#cl-pregunta')).toHaveValue('¿Qué me falta cerca de donde estoy?');
  await page.click('#cl-copiar');
  await expect(page.locator('#claude-llevar [role=status]')).toContainText('Texto copiado');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('en el campamento Oasis Supply Camp');
  expect(clip).toContain('¿Qué me falta cerca de donde estoy?');
  // From an entry, the question goes to the dialog.
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Starwell');
  await page.locator('[data-open="c-starwell"]').click();
  await page.click('#dlg-claude-btn');
  await expect(page.locator('#hc-pregunta')).toHaveValue(/Starwell.*\(c-starwell\)/);
});

test('inside Claude, marks that arrive from the account open the home screen, unless the player already started', async ({ page, context }) => {
  const cuenta = { perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: { 'c-starwell': true, 's-base-black-wave': true } }], perfilActivo: 'p1', checked: { 'c-starwell': true, 's-base-black-wave': true } };
  // The browser's storage starts empty and the account answers a moment later.
  await context.addInitScript((d) => { window.__leer = () => new Promise((r) => setTimeout(() => r(d), 600)); }, cuenta);
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await expect(page.locator('#view-claude')).toBeVisible();
  await expect(page.locator('#view-inicio')).toBeVisible();
  await expect(page.locator('#view-inicio')).toContainText('¡Hola de nuevo!');
  await expect(page.locator('#view-inicio')).toContainText('2 / ');
  // A new visit where the player taps a tab before the account answers: it stays there.
  const p2 = await context.newPage();
  await p2.addInitScript(mockClaude(), { mode: 'ok' });
  await p2.goto(SINGLE);
  await p2.click('.tabs button[data-view=lista]');
  await expect(p2.locator('#f-cat')).toBeVisible();
  await p2.waitForTimeout(1000);
  await expect(p2.locator('#view-lista')).toBeVisible();
  await expect(p2.locator('#view-inicio')).toBeHidden();
});

test('spoiler-free mode reaches Claude: its tools cover what is later, and "Llevar a Claude" says so', async ({ page, context }) => {
  await page.addInitScript(mockClaude('spoiler'), { mode: 'spoiler' });
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=mas]');
  await page.selectOption('#spoiler-sel', '2'); // up to Xion
  await page.click('.tabs button[data-view=claude]');
  await page.fill('#asistente textarea', '¿Qué me falta?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.locator('#asistente .msg.msg-bot')).toContainText('Listo.');
  const r = await page.evaluate(() => window.__spoiler);
  for (const parte of [r.descripciones, r.caja, r.region, r.marcar]) {
    for (const oculta of ['Wasteland', 'Great Desert', 'Matrix 11', 'Spire 4']) expect(parte).not.toContain(oculta);
  }
  expect(r.caja).toContain('b-xi-10');
  expect(r.region).toContain('modo sin spoilers');
  expect(r.marcar).toContain('c-starwell'); // a Great Desert can: as if it didn't exist
  expect(r.contexto).toContain('avísale primero que es spoiler');
  // On the web, the text for claude.ai carries the line and covers the names.
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const web = await context.newPage();
  await web.goto(PAGES);
  await web.click('.tabs button[data-view=mas]');
  await web.selectOption('#spoiler-sel', '2');
  await web.click('.tabs button[data-view=claude]');
  await web.selectOption('#cl-region', 'xion');
  const texto = await web.locator('#cl-texto').inputValue();
  expect(texto).toContain('Estoy en modo sin spoilers: he llegado hasta Eidos 7, Xion.');
  for (const oculta of ['Wasteland', 'Great Desert', 'Matrix 11']) expect(texto).not.toContain(oculta);
});

test('a whole history in one NG+: Home and Progress ask which outfits are from before; the account keeps the move', async ({ page }) => {
  const ng = ['s-base-black-rose', 's-base-photogenic', 's-base-la-vie-en-rose'];
  const aqui = ['s-base-cybernetic-bondage', 's-base-daily-sailor', 's-base-black-wave', 's-base-planet-diving-suit-6th', 's-base-punk-top'];
  const todas = Object.fromEntries([...ng, ...aqui].map((id) => [id, true]));
  const cuenta = await conCuenta(page, { perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: todas }], perfilActivo: 'p1', checked: todas, updatedAt: 1 });
  await page.addInitScript(mockClaude(), { mode: 'ok' });
  await page.goto(SINGLE);
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#prog-anterior')).toContainText('Tienes 8 trajes con variantes marcados en NG+');
  await page.click('.tabs button[data-view=inicio]');
  const aviso = page.locator('#inicio-anterior');
  await expect(aviso).toContainText('una nueva «Primera partida»');
  await page.click('#inicio-anterior-elegir');
  const dlg = page.locator('#dlg-anterior');
  await expect(dlg.locator('input[type=checkbox]')).toHaveCount(8);
  await expect(dlg.locator('input:checked')).toHaveCount(0); // no variant marked: none is sure
  await page.click('#ant-mover');
  await expect(page.locator('#ant-error')).toHaveText('Elige al menos uno.');
  for (const id of ng) await page.check('#ant-' + id);
  await page.click('#ant-mover');
  await expect(page.locator('#toast')).toContainText('3 trajes pasaron a «Primera partida»');
  await expect(aviso).toHaveCount(0);
  // The account: a first playthrough on top, the three there, and `checked` equal to the NG+ one.
  await expect.poll(() => cuenta.doc.perfiles.map((p) => p.partida).join()).toBe('ng,ngp');
  expect(Object.keys(cuenta.doc.perfiles[0].checked).sort()).toEqual([...ng].sort());
  expect(cuenta.doc.perfilActivo).toBe('p1');
  expect(cuenta.doc.checked).toEqual(cuenta.doc.perfiles[1].checked);
  // After reloading: Angelic Rose is pending now; Autonetic Bondage still waits (Cybernetic Bondage is from this NG+).
  await page.reload();
  await page.click('.tabs button[data-view=lista]');
  await page.fill('#f-q', 'Angelic Rose');
  const fila = (id) => page.locator('#lista-items li.item').filter({ has: page.locator(`[data-open="${id}"]`) });
  await expect(fila('s-ngp-angelic-rose').locator('.badge.var')).toHaveCount(0);
  await page.fill('#f-q', 'Autonetic');
  await expect(fila('s-ngp-autonetic-bondage').locator('.badge.var')).toHaveText('En esta partida ya sacaste Cybernetic Bondage de ahí');
  await page.click('.tabs button[data-view=progreso]');
  await expect(page.locator('#prog-anterior')).toHaveCount(0);
});
