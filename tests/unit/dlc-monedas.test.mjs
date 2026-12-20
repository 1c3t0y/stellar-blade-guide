// Stellar Tears (NieR DLC) and Bone-Wrenches (NIKKE DLC) carry over between playthroughs, like cans and outfits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress } from '../../src/core/progress.js';
import { nearby } from '../../src/core/nearby.js';
import { buildHandoffText } from '../../src/core/handoff.js';
import { createTools } from '../../src/core/tools.js';

const catalog = loadCatalog();
const de = (cat) => catalog.items.filter((x) => x.cat === cat);
const LAGRIMAS = de('lagrima');
const LLAVES = de('bone-wrench');
const marcas = (arr) => Object.fromEntries(arr.map((x) => [x.id, true]));
const bases = catalog.items.filter((x) => x.cat === 'traje' && x.id.startsWith('s-base-') && catalog.items.some((y) => y.variante_de === x.id));
const variantes = catalog.items.filter((x) => x.cat === 'traje' && x.id.startsWith('s-ngp-') && x.variante_de);

/** [First playthrough (ng) with the bases, NG+ (ngp) with the NG+ variants and every tear and wrench, NG++ (ngpp) empty and active]. */
const tresPartidas = () => new Progress(catalog, {
  version: 1, perfilActivo: 'p3', updatedAt: 1, perfiles: [
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: marcas(bases) },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: { ...marcas(variantes), ...marcas(LAGRIMAS), ...marcas(LLAVES) } },
    { id: 'p3', nombre: 'NG++', partida: 'ngpp', checked: {} },
  ],
});

test('the meta has 15 Stellar Tears and 5 Bone-Wrench quests, and both carry over', () => {
  assert.equal(LAGRIMAS.length, 15);
  assert.equal(LLAVES.length, 5);
  assert.equal(catalog.CAT.get('lagrima').acumula, true);
  assert.equal(catalog.CAT.get('bone-wrench').acumula, true);
  const p = tresPartidas();
  for (const x of [...LAGRIMAS, ...LLAVES]) assert.equal(p.scope(x.id), 'acumula', x.id);
});

test('NG++ shows the tears and wrenches from NG+ as done, not its own, and suggests none of them', () => {
  const p = tresPartidas();
  assert.deepEqual(p.counts(LAGRIMAS), { done: 15, total: 15 });
  assert.deepEqual(p.counts(LLAVES), { done: 5, total: 5 });
  for (const x of [...LAGRIMAS, ...LLAVES]) {
    const st = p.status(x.id);
    assert.equal(st.done, true, x.id);
    assert.equal(st.own, false, x.id);
    assert.equal(st.desde.id, 'p2', x.id);
  }
  const ids = new Set([...LAGRIMAS, ...LLAVES].map((x) => x.id));
  // Nearby (also what the Map, Home and "Take it to Claude" use)
  for (const region of ['wasteland', 'great-desert']) {
    const res = nearby(catalog, p, { region, origen: { x: 500, y: 500 }, limite: 999 });
    assert.ok(!res.items.some((r) => ids.has(r.it.id)), region);
    const text = buildHandoffText({ catalog, progress: p, region, origen: { x: 500, y: 500 } });
    for (const id of ids) assert.ok(!text.includes(id + ' ·'), `${region}: ${id}`);
  }
  const T = Object.fromEntries(createTools({ catalog, progress: p, confirm: async () => true, show: () => ({}) }).map((x) => [x.name, x]));
  const prog = T.progreso.execute({});
  assert.equal(prog.conteos['Stellar Tears'], '15/15');
  assert.equal(prog.conteos['Bone-Wrenches'], '5/5');
  assert.ok(!prog.pendientes_prioritarios.some((x) => ids.has(x.id)));
  const cerca = T.pendientes_cerca.execute({ region: 'wasteland', x: 500, y: 500 });
  assert.ok(!cerca.items.some((x) => ids.has(x.id)));
});

test('with NG+ moved below NG++, they are pending again in NG++', () => {
  const p = tresPartidas();
  p.moveProfile('p2', 1);
  assert.deepEqual(p.perfiles.map((x) => x.id), ['p1', 'p3', 'p2']);
  assert.deepEqual(p.counts(LAGRIMAS), { done: 0, total: 15 });
  assert.deepEqual(p.counts(LLAVES), { done: 0, total: 5 });
  const res = nearby(catalog, p, { region: 'wasteland', origen: { x: 500, y: 500 }, limite: 999 });
  assert.ok(res.items.some((r) => r.it.cat === 'lagrima'));
});

test('a playthrough with nothing marked above it starts at 0/15 and 0/5', () => {
  const p = new Progress(catalog, { version: 1, perfilActivo: 'p1', updatedAt: 1, perfiles: [
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: {} },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: { ...marcas(LAGRIMAS), ...marcas(LLAVES) } },
  ] });
  assert.deepEqual(p.counts(LAGRIMAS), { done: 0, total: 15 });
  assert.deepEqual(p.counts(LLAVES), { done: 0, total: 5 });
  p.addProfile('Otra', 'ngp'); // a new playthrough goes at the end and comes after both
  assert.deepEqual(p.counts(LAGRIMAS), { done: 15, total: 15 });
  const sola = new Progress(catalog, { version: 1, perfilActivo: 'p1', updatedAt: 1, perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: {} }] });
  assert.deepEqual(sola.counts(LAGRIMAS), { done: 0, total: 15 });
  assert.deepEqual(sola.counts(LLAVES), { done: 0, total: 5 });
});

test('marking and unmarking tears and wrenches in the active playthrough still works', () => {
  const p = new Progress(catalog, { version: 1, perfilActivo: 'p1', updatedAt: 1, perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: {} }] });
  for (const x of [LAGRIMAS[0], LLAVES[0]]) {
    p.set(x.id, true);
    assert.deepEqual(p.status(x.id), { done: true, own: true, desde: null });
    p.set(x.id, false);
    assert.equal(p.isDone(x.id), false);
  }
  // Marked again in NG++ although NG+ has it: it's its own mark, and unmarking it leaves the one from NG+.
  const q = tresPartidas();
  q.set(LAGRIMAS[0].id, true);
  assert.equal(q.status(LAGRIMAS[0].id).own, true);
  q.set(LAGRIMAS[0].id, false);
  assert.equal(q.status(LAGRIMAS[0].id).own, false);
  assert.equal(q.isDone(LAGRIMAS[0].id), true);
});

test('the other categories keep their scope', () => {
  const p = tresPartidas();
  const una = (cat) => catalog.items.find((x) => x.cat === cat).id;
  for (const c of ['trofeo', 'jefe']) assert.equal(p.scope(una(c)), 'cuenta', c);
  for (const c of ['traje', 'lata', 'pez', 'campamento']) assert.equal(p.scope(una(c)), 'acumula', c);
  for (const c of ['beta-core', 'body-core', 'foto', 'mision', 'peticion', 'exospina']) assert.equal(p.scope(una(c)), 'partida', c);
});
