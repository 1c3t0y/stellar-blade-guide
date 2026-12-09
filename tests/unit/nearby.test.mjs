import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, emptyState } from '../../src/core/progress.js';
import { nearby, direction, directionLabel, nearestCamp, effectivePos } from '../../src/core/nearby.js';

const catalog = loadCatalog();

test('Great Desert: 20 camps, 52 memory sticks, 19 documents, 16 cans', () => {
  const gd = catalog.items.filter((i) => i.region === 'great-desert');
  const n = (cat) => gd.filter((i) => i.cat === cat).length;
  assert.equal(n('campamento'), 20);
  assert.equal(n('memory-stick'), 52);
  assert.equal(n('documento'), 19);
  assert.equal(n('lata'), 16);
  assert.equal(n('lagrima'), 7);
  assert.equal(n('foto'), 10);
  assert.ok(n('caja') >= 67);
});

test('near the Opera House: sorted by distance and without what is already done', () => {
  const p = new Progress(catalog, emptyState());
  p.set('e-an5409p', true); // the tear at the theater is already done
  const res = nearby(catalog, p, { region: 'great-desert', origen: { x: 819, y: 442 } });
  assert.ok(res.items.length > 10);
  for (let i = 1; i < res.items.length; i++) assert.ok(res.items[i - 1].d <= res.items[i].d, 'ordenado');
  assert.ok(!res.items.some((r) => r.it.id === 'e-an5409p'), 'no lista lo conseguido');
  assert.equal(res.items[0].d < 30, true, 'lo primero está pegado al teatro');
  const cans = nearby(catalog, p, { region: 'great-desert', origen: { x: 819, y: 442 }, categorias: ['lata'] });
  assert.ok(cans.items.every((r) => r.it.cat === 'lata'));
  assert.ok(cans.items.slice(0, 3).some((r) => r.it.id === 'c-behemoth-black'), 'Behemoth Black (estacionamiento junto a la cúpula) está entre las latas más cercanas al teatro');
});

test('by camp: Underground Secret Passage has its can, Liquid Fire, among the closest', () => {
  const p = new Progress(catalog, emptyState());
  const res = nearby(catalog, p, { region: 'great-desert', campamento: 'cp-underground-secret-passage-legion-camp', categorias: ['lata'] });
  assert.ok(res.items.slice(0, 3).some((r) => r.it.id === 'c-liquid-fire'));
});

test('directions and closest camp', () => {
  assert.equal(direction({ x: 500, y: 500 }, { x: 500, y: 300 }), 'n');
  assert.equal(direction({ x: 500, y: 500 }, { x: 700, y: 700 }), 'se');
  assert.equal(direction({ x: 500, y: 500 }, { x: 505, y: 505 }), 'aqui');
  assert.equal(directionLabel('se'), 'al sureste');
  const c = nearestCamp(catalog, 'great-desert', { x: 560, y: 455 });
  assert.equal(c.c.id, 'cp-oasis-supply-camp');
});

test('local corrections move the point', () => {
  const it = catalog.BY_ID.get('c-starwell');
  const pos = effectivePos(it, { 'c-starwell': { x: 10, y: 20 } }, catalog);
  assert.deepEqual([pos.x, pos.y, pos.corregido], [10, 20, true]);
});

test('Matrix 11 Supply Camp takes its point from Wand; an item with no point and no camp gets no made-up point', () => {
  const c = catalog.BY_ID.get('cp-matrix-11-supply-camp');
  assert.ok(c.pos && c.fuentes.includes('wand-gd'));
  assert.equal(effectivePos(catalog.BY_ID.get('b-wl-46'), {}, catalog), null);
});
