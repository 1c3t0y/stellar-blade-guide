import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitAlign, spread, sameImage, mergeAligns, cleanAlign } from '../../src/core/align.js';
import { loadCatalog } from './helpers.mjs';

const near = (a, b, tol, msg) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= tol, `${msg || ''} ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
const E = [{ x: 100, y: 100 }, { x: 900, y: 150 }, { x: 500, y: 520 }, { x: 150, y: 880 }, { x: 860, y: 840 }];
const pares = (f, es = E) => es.map((e) => ({ e, m: f(e) }));

test('alignment: with fewer than 3 spots, or all in the same place, there is none', () => {
  const id = (p) => p;
  assert.equal(fitAlign(pares(id, E.slice(0, 2))), null);
  assert.equal(fitAlign(pares(id, [E[0], E[0], E[0]])), null);
  assert.equal(fitAlign(E.map((e) => ({ e, m: { x: 5, y: 5 } }))), null);
});

test('alignment: 3 spots give move + rotate + scale; 4 or more, also a different width and height', () => {
  const giro = (p) => ({ x: 300 + 0.4 * p.x - 0.1 * p.y, y: 20 + 0.1 * p.x + 0.4 * p.y });
  near(fitAlign(pares(giro, E.slice(0, 3))).to({ x: 300, y: 700 }), giro({ x: 300, y: 700 }), 0.01);
  const ancho = (p) => ({ x: 40 + 0.9 * p.x, y: 30 + 0.5 * p.y });
  near(fitAlign(pares(ancho)).to({ x: 300, y: 700 }), ancho({ x: 300, y: 700 }), 0.01);
});

test('alignment: placed spots stay exactly where they were put, neighbors follow them and the way back works', () => {
  const f = (p) => ({ x: 50 + 0.8 * p.x, y: 10 + 0.5 * p.y });
  const ps = pares(f);
  ps[2].m = { x: ps[2].m.x + 60, y: ps[2].m.y - 30 }; // the schematic had this one in the wrong place
  const a = fitAlign(ps);
  for (const { e, m } of ps) near(a.to(e), m, 0.01, 'placed spot');
  const vecino = a.to({ x: 510, y: 530 });
  near(vecino, { x: f({ x: 510, y: 530 }).x + 60, y: f({ x: 510, y: 530 }).y - 30 }, 8, 'neighbor');
  for (const p of [{ x: 300, y: 300 }, { x: 520, y: 500 }, { x: 800, y: 600 }]) near(a.from(a.to(p)), p, 2, 'back');
});

test('alignment: spots almost in a line or mirrored do not squash the map', () => {
  const linea = [0, 1, 2, 3, 4].map((i) => ({ x: 100 + i * 200, y: 500 + (i % 2) }));
  const a = fitAlign(pares((p) => ({ x: p.x * 0.5, y: p.y * 0.5 }), linea));
  near(a.to({ x: 500, y: 100 }), { x: 250, y: 50 }, 5);
  const b = fitAlign(pares((p) => ({ x: 1000 - p.x, y: p.y })));
  if (b) for (const p of [{ x: 0, y: 0 }, { x: 1000, y: 1000 }]) assert.ok(Number.isFinite(b.to(p).x) && Number.isFinite(b.from(p).y));
});

test('the first suggested spots cover the region', () => {
  const cat = loadCatalog();
  const camps = cat.camps('great-desert').filter((c) => c.pos);
  const orden = spread(camps);
  assert.deepEqual(orden.map((c) => c.id).sort(), camps.map((c) => c.id).sort());
  const ext = (cs, k) => Math.max(...cs.map((c) => c.pos[k])) - Math.min(...cs.map((c) => c.pos[k]));
  for (const k of ['x', 'y']) assert.ok(ext(orden.slice(0, 5), k) > 0.8 * ext(camps, k));
});

test('the same picture is recognized after recompressing; another one is not', () => {
  const hex = (f) => Array.from({ length: 256 }, (_, i) => f(i).toString(16).padStart(2, '0')).join('');
  const a = { w: 3840, h: 2160, huella: hex((i) => (i * 7) % 200) };
  assert.ok(sameImage(a, { w: 1920, h: 1080, huella: hex((i) => ((i * 7) % 200) + 2) }));
  assert.ok(!sameImage(a, { w: 1920, h: 1080, huella: hex((i) => (i * 11) % 200) }));
  assert.ok(!sameImage(a, { ...a, h: 3840 }));
  assert.ok(!sameImage(a, undefined));
});

test('alignments from two devices: the most recent wins in each region and malformed data is dropped', () => {
  const al = (t, x) => ({ t, w: 10, h: 10, huella: 'ff', pares: { a: { x, y: 1 } }, fijos: {} });
  const m = mergeAligns({ xion: al(5, 1), wasteland: al(1, 1) }, { wasteland: al(9, 2), 'great-desert': { pares: 'x' } });
  assert.deepEqual(Object.keys(m).sort(), ['wasteland', 'xion']);
  assert.equal(m.wasteland.pares.a.x, 2);
  assert.deepEqual(cleanAlign({ t: 1, huella: '<b>', pares: { a: { x: 'no', y: 1 }, b: { x: 1, y: 2 } }, fijos: { c: { x: 1, y: 1 } } }),
    { t: 1, w: 0, h: 0, huella: '', pares: { b: { x: 1, y: 2 } }, fijos: {} });
});
