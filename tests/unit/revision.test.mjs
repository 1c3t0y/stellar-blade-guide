// Checks from the full review of the guide's data (2026-12-19).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { availableIn } from '../../src/core/catalog.js';

const catalog = loadCatalog();
const it = (id) => catalog.BY_ID.get(id);

test('only Repeating Protocols and Infinite Blade need NG+; Cost of Lost Memories is in the base game', () => {
  const soloNGp = catalog.items.filter((x) => x.cat === 'trofeo' && !availableIn(x, 'ng')).map((x) => x.id).sort();
  assert.deepEqual(soloNGp, ['t-hoja-infinita', 't-protocolos-repetidos']);
  assert.ok(availableIn(it('t-coste-de-los-recuerdos-perdidos'), 'ng'));
});

test('a box and the outfit, exospine, can or document it holds are on the same point', () => {
  let n = 0;
  for (const b of catalog.items.filter((x) => x.cat === 'caja' && x.pos)) {
    const txt = `${b.pasos.join(' ')} ${b.premio || ''}`;
    for (const id of b.relacion || []) {
      const x = it(id);
      if (!x?.pos || !['traje', 'exospina', 'lata'].includes(x.cat) || !txt.includes(x.nombre_en)) continue;
      assert.deepEqual([x.pos.x, x.pos.y], [b.pos.x, b.pos.y], `${b.id} / ${x.id}`);
      n++;
    }
  }
  assert.ok(n >= 15, `pairs checked: ${n}`);
});

test('box #7 of Wasteland is at the Solar Tower, with its exospine', () => {
  const torre = it('c-potential-tempest').pos; // Wand point: the terminals around the Solar Tower
  const caja = it('b-wl-07').pos;
  assert.ok(Math.hypot(caja.x - torre.x, caja.y - torre.y) < 40);
  assert.deepEqual(it('x-camouflage-type-exospine').pos, caja);
});

test('Planet Diving Suit (6th) is box #4 of Eidos 9 and its NG++ version keeps the GamesFuze disagreement', () => {
  assert.deepEqual(it('s-base-planet-diving-suit-6th').pos, it('b-e9-04').pos);
  assert.match(it('s-base-planet-diving-suit-6th').pasos[0], /caja #4/);
  assert.match(it('s-ngpp-planet-diving-suit-6th-v3').discrepancia, /GamesFuze/);
});

test('category descriptions match the counts in the data', () => {
  const cat = (id) => catalog.categorias.find((c) => c.id === id);
  const cuantos = (id) => catalog.items.filter((x) => x.cat === id).length;
  assert.equal(cuantos('modulo-dron'), 26);
  assert.match(cat('modulo-dron').descripcion, /26 aquí/);
  assert.equal(cuantos('naytiba'), 64);
  assert.match(cat('naytiba').descripcion, /64 de los 67.*Vuelta a la Colonia/);
  assert.equal(cuantos('nucleo'), 20);
  assert.equal(cuantos('peticion'), 28);
});
