import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, emptyState } from '../../src/core/progress.js';
import { nearby, direction, nearestCamp, effectivePos } from '../../src/core/nearby.js';

const catalog = loadCatalog();

test('Great Desert: 20 campamentos, 52 memory sticks, 19 documentos, 16 latas', () => {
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

test('cerca del Opera House: ordenado por distancia y sin lo ya conseguido', () => {
  const p = new Progress(catalog, emptyState());
  p.set('e-an5409p', true); // la lágrima del teatro ya está
  const res = nearby(catalog, p, { region: 'great-desert', origen: { x: 840, y: 365 } });
  assert.ok(res.items.length > 10);
  for (let i = 1; i < res.items.length; i++) assert.ok(res.items[i - 1].d <= res.items[i].d, 'ordenado');
  assert.ok(!res.items.some((r) => r.it.id === 'e-an5409p'), 'no lista lo conseguido');
  assert.equal(res.items[0].d < 30, true, 'lo primero está pegado al teatro');
  const cans = nearby(catalog, p, { region: 'great-desert', origen: { x: 840, y: 365 }, categorias: ['lata'] });
  assert.ok(cans.items.every((r) => r.it.cat === 'lata'));
  assert.ok(cans.items.slice(0, 8).some((r) => r.it.id === 'c-starwell'), 'Starwell está entre las latas cercanas al teatro');
});

test('por campamento: Underground Secret Passage tiene Liquid Fire al lado (salida del hipertubo)', () => {
  const p = new Progress(catalog, emptyState());
  const res = nearby(catalog, p, { region: 'great-desert', campamento: 'cp-underground-secret-passage-legion-camp', categorias: ['lata'] });
  assert.equal(res.items[0].it.id, 'c-liquid-fire');
});

test('direcciones y campamento más cercano', () => {
  assert.equal(direction({ x: 500, y: 500 }, { x: 500, y: 300 }), 'norte');
  assert.equal(direction({ x: 500, y: 500 }, { x: 700, y: 700 }), 'sureste');
  assert.equal(direction({ x: 500, y: 500 }, { x: 505, y: 505 }), 'aquí');
  const c = nearestCamp(catalog, 'great-desert', { x: 470, y: 340 });
  assert.equal(c.c.id, 'cp-oasis-supply-camp');
});

test('las correcciones locales mueven el punto', () => {
  const it = catalog.BY_ID.get('c-starwell');
  const pos = effectivePos(it, { 'c-starwell': { x: 10, y: 20 } }, catalog);
  assert.deepEqual([pos.x, pos.y, pos.corregido], [10, 20, true]);
});

test('Matrix 11 Supply Camp no tiene punto inventado', () => {
  const c = catalog.BY_ID.get('cp-matrix-11-supply-camp');
  assert.equal(c.pos, undefined);
  assert.equal(effectivePos(catalog.BY_ID.get('m-the-last-theorem-of-an-unknown'), {}, catalog), null);
});
