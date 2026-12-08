import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog, readJSON } from './helpers.mjs';
import { Progress, emptyState } from '../../src/core/progress.js';
import { nearby, effectivePos } from '../../src/core/nearby.js';

const catalog = loadCatalog();
const peces = catalog.items.filter((i) => i.cat === 'pez');

test('25 fish with p-<slug> IDs, bait and a verified spot; 7 fishing spots with fish', () => {
  assert.equal(peces.length, 25);
  for (const p of peces) {
    assert.match(p.id, /^p-/);
    assert.ok(p.carnada && p.verificado, p.id);
    assert.ok(p.lugares[0].fuentes.length >= 2, `${p.id}: el mejor lugar lo dan 2 guías o más`);
  }
  assert.equal(catalog.lugares.length, 7);
  for (const l of catalog.lugares) assert.ok(catalog.pecesEn(l.id).length > 0, l.id);
});

test('progress accepts p-<slug> and translates the old fish and passcode IDs', () => {
  const p = new Progress(catalog, emptyState());
  const r = p.importData({ checked: { 'p-koi': true, 'fi-salmon': true, 'p-gold-fish': true, 'p-gd-1': true } });
  assert.deepEqual(r.desconocidos, []);
  for (const id of ['p-koi', 'p-salmon', 'p-goldfish', 'pw-gd-1']) assert.ok(p.active.checked[id], id);
});

test('a saved state with old IDs is translated on load, not only on import', () => {
  const viejo = { perfiles: [{ id: 'p1', partida: 'ng', checked: { 'fi-koi': true } }, { id: 'p2', partida: 'ngp', checked: { 't-tecnica-rigurosa': true } }], perfilActivo: 'p2' };
  const p = new Progress(catalog, viejo);
  assert.ok(p.isDone('p-koi') && p.isDone('t-tecnica-minuciosa'));
  p.replace({ checked: { 'fi-betta': true } });
  assert.ok(p.isDone('p-betta'));
});

test('if Claude edits `checked` in the account, that edit wins in the active playthrough', () => {
  const p = new Progress(catalog, { perfiles: [{ id: 'p1', partida: 'ng', checked: { 'c-pixie': true } }], perfilActivo: 'p1', checked: { 'c-pixie': true, 'p-koi': true } });
  assert.ok(p.isDone('p-koi') && p.isDone('c-pixie'));
});

test('each fish shows up nearby in every region where it is caught, at the closest spot', () => {
  const p = new Progress(catalog, emptyState());
  const koi = catalog.BY_ID.get('p-koi');
  for (const region of ['xion', 'wasteland', 'eidos-7']) assert.equal(effectivePos(koi, {}, catalog, region).region, region);
  const en = (origen) => nearby(catalog, p, { region: 'wasteland', origen, categorias: ['pez'] }).items.find((x) => x.it.id === 'p-koi').pos.lugar;
  assert.equal(en({ x: 170, y: 260 }), 'lp-wasteland-cueva');
  assert.equal(en({ x: 850, y: 660 }), 'lp-wasteland-planta');
});

test('cross-checks the fish in datos-banco-eve.json (if present on this machine)', (t) => {
  let src;
  try { src = readJSON('datos-banco-eve.json').peces; } catch { /* local file, outside the repo */ }
  if (!src) return t.skip('no datos-banco-eve.json on this machine');
  const lista = Array.isArray(src) ? src : Object.values(src).find(Array.isArray);
  assert.equal(lista.length, 25);
  for (const x of lista) assert.ok(catalog.resolve(x.id), `ID sin equivalente: ${x.id}`);
});
