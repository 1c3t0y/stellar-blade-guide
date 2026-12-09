import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress } from '../../src/core/progress.js';
import { cadena } from '../../src/core/variantes.js';
import { nearby } from '../../src/core/nearby.js';

const catalog = loadCatalog();
const BW = 's-base-black-wave', WW = 's-ngp-wild-wave', WA = 's-ngpp-war-aegis';
const it = (id) => catalog.BY_ID.get(id);
/** Playthroughs in order: [type, marked IDs]; the last one is the active one unless `activo` says otherwise. */
function partidas(lista, activo = lista.length - 1) {
  const perfiles = lista.map(([partida, ids], i) => ({ id: 'p' + (i + 1), nombre: 'P' + (i + 1), partida, checked: Object.fromEntries(ids.map((x) => [x, true])) }));
  return new Progress(catalog, { version: 1, perfiles, perfilActivo: perfiles[activo].id, updatedAt: 0 });
}
const estado = (p, id) => { const e = p.enPartida(it(id)); return e.otro ? `${e.estado}:${e.otro.id}` : e.desde ? `${e.estado}:${e.desde}` : e.estado; };

test('every NG+ and NG++ outfit is in a chain, from a base or an NG+-only chest, with no repeats', () => {
  const variantes = catalog.items.filter((x) => x.cat === 'traje' && ['ngp', 'ngpp'].includes(x.requisitos?.partida));
  assert.equal(variantes.length, 56);
  for (const v of variantes) {
    const c = cadena(catalog, v);
    assert.ok(c, v.id);
    assert.ok(c[0].requisitos?.partida === 'cualquiera' || c[0].id === 's-ngp-crew-style', `${v.id} starts at ${c[0].id}`);
  }
  assert.deepEqual(cadena(catalog, it(WA)).map((x) => x.id), [BW, WW, WA]);
  assert.equal(cadena(catalog, it('s-base-skin-suit')), null);
});

test('first playthrough: the chest gives the base; once taken, the rest waits', () => {
  let p = partidas([['ng', []]]);
  assert.deepEqual([estado(p, BW), estado(p, WW), estado(p, WA)], ['ahora', `antes:${BW}`, `antes:${BW}`]);
  p = partidas([['ng', [BW]]]);
  assert.deepEqual([estado(p, BW), estado(p, WW), estado(p, WA)], ['hecho', `usado:${BW}`, `usado:${BW}`]);
  // An NG+-only chest: in a first playthrough, it says from when.
  assert.equal(estado(p, 's-ngp-crew-style'), 'partida:ngp');
  assert.equal(estado(p, 's-ngpp-office-style'), 'partida:ngpp');
});

test('NG+: the variant only if the base is from an earlier playthrough; if not, the base again', () => {
  let p = partidas([['ng', [BW]], ['ngp', []]]);
  assert.deepEqual([estado(p, BW), estado(p, WW), estado(p, WA)], ['hecho', 'ahora', `antes:${WW}`]);
  p = partidas([['ng', []], ['ngp', []]]);
  assert.deepEqual([estado(p, BW), estado(p, WW)], ['ahora', `antes:${BW}`]);
  // Base taken in this same NG+: the variant slips to the next one.
  p = partidas([['ng', []], ['ngp', [BW]]]);
  assert.equal(estado(p, WW), `usado:${BW}`);
  // A later playthrough in the list doesn't count as earlier.
  p = partidas([['ng', []], ['ngp', [BW]]], 0);
  assert.equal(estado(p, WW), `antes:${BW}`);
});

test('NG++: the NG++ variant only with the NG+ one from before; another NG+ run waits for NG++', () => {
  assert.equal(estado(partidas([['ng', [BW]], ['ngp', [WW]], ['ngpp', []]]), WA), 'ahora');
  assert.equal(estado(partidas([['ng', [BW]], ['ngp', []], ['ngpp', []]]), WA), `antes:${WW}`);
  assert.equal(estado(partidas([['ng', [BW]], ['ngp', []], ['ngpp', []]]), WW), 'ahora');
  assert.equal(estado(partidas([['ng', [BW]], ['ngp', [WW]], ['ngp', []]]), WA), 'partida:ngpp');
});

test('Nearby only suggests the outfit this playthrough gives', () => {
  const ids = (p) => nearby(catalog, p, { region: 'great-desert', campamento: 'cp-oasis-supply-camp', limite: 5000 }).items.map((x) => x.it.id);
  let r = ids(partidas([['ng', []]]));
  assert.ok(r.includes(BW));
  assert.ok(!r.includes(WW) && !r.includes(WA));
  assert.ok(!r.some((id) => ['ngp', 'ngpp'].includes(it(id).requisitos?.partida)), 'no NG+ variant in a first playthrough');
  r = ids(partidas([['ng', [BW]], ['ngp', []]]));
  assert.ok(r.includes(WW) && !r.includes(WA) && !r.includes(BW));
});
