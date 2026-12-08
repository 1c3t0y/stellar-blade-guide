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

test('las herramientas tienen nombre, descripción, esquema y execute', () => {
  const { tools } = setup();
  assert.deepEqual(tools.map((t) => t.name), ['buscar', 'pendientes_cerca', 'progreso', 'marcar', 'desmarcar', 'mostrar_en_mapa']);
  for (const t of tools) { assert.ok(t.description.length > 20); assert.equal(typeof t.execute, 'function'); assert.equal(t.inputSchema.type, 'object'); }
});

test('buscar encuentra por nombre y devuelve fuentes con URL', () => {
  const { T } = setup();
  const r = T.buscar.execute({ texto: 'Black Wave' });
  assert.equal(r.resultados[0].id, 's-base-black-wave');
  assert.ok(r.resultados[0].fuentes[0].startsWith('https://'));
  assert.equal(r.resultados[0].estado, 'pendiente');
  assert.throws(() => T.buscar.execute({ texto: '' }));
});

test('pendientes_cerca acepta nombre de campamento y región en texto', () => {
  const { T } = setup();
  const r = T.pendientes_cerca.execute({ region: 'Great Desert', campamento: 'Crumbling Rooftop' });
  assert.match(r.desde, /Crumbling Rooftop/);
  assert.ok(r.items.length > 0 && r.items.length <= 12);
  assert.throws(() => T.pendientes_cerca.execute({ region: 'Marte' }), /Región desconocida/);
  const p = T.pendientes_cerca.execute({ region: 'great-desert', x: 840, y: 365, categorias: ['lata'] });
  assert.ok(p.items.every((i) => i.categoria === 'Lata'));
});

test('marcar pide confirmación y respeta el "no"', async () => {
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

test('progreso y mostrar_en_mapa', () => {
  const { T, shown } = setup();
  const r = T.progreso.execute({ region: 'Great Desert' });
  assert.match(r.conteos.Latas, /^0\/16$/);
  assert.ok(r.pendientes_prioritarios.length > 0);
  const m = T.mostrar_en_mapa.execute({ ids: ['c-starwell', 'cp-matrix-11-supply-camp'] });
  assert.deepEqual(shown[0], ['c-starwell', 'cp-matrix-11-supply-camp']);
  assert.deepEqual(m.sin_punto, ['cp-matrix-11-supply-camp']);
});

test('el texto de "Llevar a Claude" trae partida, lugar, pendientes con IDs y pregunta, y no pasa de 14,000', () => {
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
