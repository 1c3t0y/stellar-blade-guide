import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, emptyState } from '../../src/core/progress.js';
import { createTools } from '../../src/core/tools.js';
import { buildHandoffText, claudeUrl, MAX_CHARS } from '../../src/core/handoff.js';

const catalog = loadCatalog();
function setup({ confirm = true } = {}) {
  const progress = new Progress(catalog, emptyState());
  const shown = [];
  const tools = createTools({ catalog, progress, confirm: async () => confirm, show: (ids) => { shown.push(ids); return { mostrados: ids.length }; } });
  const T = Object.fromEntries(tools.map((t) => [t.name, t]));
  return { progress, T, shown, tools };
}

test('tools have a name, description, schema and execute', () => {
  const { tools } = setup();
  assert.deepEqual(tools.map((t) => t.name), ['buscar', 'pendientes_cerca', 'progreso', 'marcar', 'desmarcar', 'mostrar_en_mapa']);
  for (const t of tools) { assert.ok(t.description.length > 20); assert.equal(typeof t.execute, 'function'); assert.equal(t.inputSchema.type, 'object'); }
});

test('buscar finds by name and returns sources with URLs', () => {
  const { T } = setup();
  const r = T.buscar.execute({ texto: 'Black Wave' });
  assert.equal(r.resultados[0].id, 's-base-black-wave');
  assert.ok(r.resultados[0].fuentes[0].startsWith('https://'));
  assert.equal(r.resultados[0].estado, 'pendiente');
  assert.throws(() => T.buscar.execute({ texto: '' }));
});

test('pendientes_cerca accepts a camp name and a region as text', () => {
  const { T } = setup();
  const r = T.pendientes_cerca.execute({ region: 'Great Desert', campamento: 'Crumbling Rooftop' });
  assert.match(r.desde, /Crumbling Rooftop/);
  assert.ok(r.items.length > 0 && r.items.length <= 12);
  assert.throws(() => T.pendientes_cerca.execute({ region: 'Marte' }), /Región desconocida/);
  const p = T.pendientes_cerca.execute({ region: 'great-desert', x: 819, y: 442, categorias: ['lata'] });
  assert.ok(p.items.every((i) => i.categoria === 'Lata'));
});

test('marcar asks for confirmation and respects a "no"', async () => {
  const no = setup({ confirm: false });
  const r1 = await no.T.marcar.execute({ ids: ['c-starwell'] });
  assert.equal(r1.ok, false);
  assert.equal(no.progress.isDone('c-starwell'), false);
  const si = setup({ confirm: true });
  const r2 = await si.T.marcar.execute({ ids: ['c-starwell', 't-tecnica-rigurosa', 'nada'] });
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.desconocidos, ['nada']);
  assert.ok(si.progress.isDone('c-starwell') && si.progress.isDone('t-tecnica-minuciosa'));
  const r3 = await si.T.desmarcar.execute({ ids: ['c-starwell'] });
  assert.equal(r3.ok, true);
  assert.equal(si.progress.isDone('c-starwell'), false);
});

test('progreso and mostrar_en_mapa', () => {
  const { T, shown } = setup();
  const r = T.progreso.execute({ region: 'Great Desert' });
  assert.match(r.conteos.Latas, /^0\/16$/);
  assert.ok(r.pendientes_prioritarios.length > 0);
  const m = T.mostrar_en_mapa.execute({ ids: ['c-starwell', 'b-wl-46'] });
  assert.deepEqual(shown[0], ['c-starwell', 'b-wl-46']);
  assert.deepEqual(m.sin_punto, ['b-wl-46']);
});

test('the "Llevar a Claude" text has playthrough, place, pending items with IDs and question, and stays under 14,000', () => {
  const progress = new Progress(catalog, emptyState());
  for (const it of catalog.items.slice(0, 300)) progress.set(it.id, true);
  const text = buildHandoffText({ catalog, progress, region: 'great-desert', campamento: 'cp-crumbling-rooftop-legion-camp', pregunta: '¿Qué sigue?' });
  assert.ok(text.length <= MAX_CHARS, `largo ${text.length}`);
  assert.match(text, /Primera partida/);
  assert.match(text, /Crumbling Rooftop/);
  assert.match(text, /c-starwell/);
  assert.match(text, /¿Qué sigue\?/);
  assert.match(text, /IDs que ya tengo marcados/);
  const { url, completo } = claudeUrl(text);
  assert.ok(url.startsWith('https://claude.ai/new?q='));
  if (!completo) assert.match(decodeURIComponent(url), /Pega aquí/);
  assert.equal(claudeUrl('hola').completo, true);
});

// Spoiler-free mode as the app does it, for a player who has reached Xion (region 2).
function sinSpoilers(limite) {
  const vis = (rid) => !rid || rid === 'global' || (catalog.REG.get(rid)?.orden ?? 0) <= limite;
  const visible = (it) => !!it && vis(it.region) && !(it.spoiler && it.region === 'global');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tapar = (text) => {
    let out = String(text);
    for (const term of catalog.mecanicas.spoilers) if (!vis(term.region)) out = out.replace(new RegExp(esc(term.termino), 'gi'), '▒▒▒');
    for (const r of catalog.regiones) if (!vis(r.id)) out = out.replace(new RegExp(esc(r.nombre), 'gi'), `Región ${r.orden}`);
    return out;
  };
  const ocultas = catalog.regiones.filter((r) => !vis(r.id)).map((r) => r.nombre);
  return { visible, tapar, ocultas };
}

test('spoiler-free mode: Claude\'s tools never name what is past the limit, nor touch it', async () => {
  const { visible, tapar, ocultas } = sinSpoilers(2);
  const progress = new Progress(catalog, emptyState());
  const tools = createTools({ catalog, progress, visible, tapar, confirm: async () => true, show: (ids) => ({ mostrados: ids.length }) });
  const T = Object.fromEntries(tools.map((t) => [t.name, t]));
  const nombra = (x) => ocultas.find((r) => JSON.stringify(x).includes(r));
  // The descriptions don't use a later region as example.
  assert.equal(nombra(tools.map(({ description, inputSchema }) => ({ description, inputSchema }))), undefined);
  // A Xion box whose steps mention a later region: it comes covered.
  const r = await T.buscar.execute({ texto: 'b-xi-10' });
  assert.equal(r.resultados[0].id, 'b-xi-10');
  assert.equal(nombra(r), undefined);
  assert.match(JSON.stringify(r), /Región \d+/);
  // A hidden region, asked by name: an error that doesn't repeat it.
  for (const tool of ['buscar', 'progreso', 'pendientes_cerca']) {
    await assert.rejects(async () => T[tool].execute({ texto: 'lata', region: 'Great Desert', campamento: 'Oasis' }), (e) => /spoiler/i.test(e.message) && !nombra(e.message));
  }
  // An unknown region: the list only has the ones the player has reached.
  await assert.rejects(async () => T.pendientes_cerca.execute({ region: 'Narnia', campamento: 'x' }), (e) => /Eidos 7, Xion/.test(e.message) && !nombra(e.message));
  // An item of a hidden region, by ID or name, can't be marked or shown: as if it didn't exist.
  const oculto = catalog.items.find((i) => i.region === 'great-desert' && i.cat === 'lata');
  await assert.rejects(async () => T.marcar.execute({ ids: [oculto.id, oculto.nombre_en] }), (e) => !e.message.includes(oculto.nombre_en) || e.message.includes(oculto.id));
  assert.equal(progress.isDone(oculto.id), false);
  await assert.rejects(async () => T.mostrar_en_mapa.execute({ ids: [oculto.id] }));
  // Without the mode, everything as before.
  const libres = Object.fromEntries(createTools({ catalog, progress, confirm: async () => true, show: () => ({}) }).map((t) => [t.name, t]));
  assert.match(JSON.stringify(await libres.buscar.execute({ texto: 'b-xi-10' })), /Great Desert/);
});

test('spoiler-free mode in "Take it to Claude": it says so, covers names and leaves out hidden IDs', () => {
  const { visible, tapar, ocultas } = sinSpoilers(2);
  const progress = new Progress(catalog, emptyState());
  const oculto = catalog.items.find((i) => i.region === 'great-desert' && i.cat === 'lata');
  const vista = catalog.items.find((i) => i.region === 'eidos-7' && i.cat === 'lata');
  progress.setMany([vista.id, oculto.id], true);
  const text = buildHandoffText({ catalog, progress, region: 'xion', pregunta: '¿Qué hay en Great Desert?', visible, tapar, sinSpoilers: 'Eidos 7, Xion' });
  assert.match(text, /modo sin spoilers: he llegado hasta Eidos 7, Xion/);
  assert.match(text, /avísame primero que es spoiler/);
  assert.match(text, /¿Qué hay en Great Desert\?/); // the player's question, as they wrote it
  assert.equal(ocultas.find((r) => text.replace('¿Qué hay en Great Desert?', '').includes(r)), undefined);
  assert.ok(text.includes(vista.id));
  assert.equal(text.includes(oculto.id), false);
  // Without the mode, no line about it.
  assert.doesNotMatch(buildHandoffText({ catalog, progress, region: 'xion' }), /sin spoilers/);
});
