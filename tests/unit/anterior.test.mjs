// A whole history in one NG+ playthrough: the player moves marks to an earlier one, so outfit chains work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, merge3, normalizeState } from '../../src/core/progress.js';
import { marcasDeAntes } from '../../src/core/variantes.js';
import { nearby } from '../../src/core/nearby.js';
import { createTools } from '../../src/core/tools.js';

const catalog = loadCatalog();
const it = (id) => catalog.BY_ID.get(id);
const ROSE = 's-base-black-rose', PHOTO = 's-base-photogenic', BOND = 's-base-cybernetic-bondage';
const ANGELIC = 's-ngp-angelic-rose', TELE = 's-ngp-telegenic', AUTO = 's-ngp-autonetic-bondage';
const TROFEO = catalog.items.find((x) => x.cat === 'trofeo').id;
const CORE = catalog.items.find((x) => x.cat === 'beta-core').id;
const unaNGp = (ids) => new Progress(catalog, { version: 1, perfilActivo: 'p1', perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: Object.fromEntries(ids.map((x) => [x, true])) }], updatedAt: 1 });
const trajes = catalog.items.filter((x) => x.cat === 'traje');
const trofeos = catalog.items.filter((x) => x.cat === 'trofeo');
// What the cloud keeps: the state plus `checked`, the active playthrough's, which wins on load.
const enNube = (p) => ({ checked: { ...p.active.checked }, ...JSON.parse(JSON.stringify(p.state)) });

test('one NG+ playthrough with the bases: today their variants are "used" (the bug)', () => {
  const p = unaNGp([ROSE, PHOTO, BOND]);
  assert.equal(p.enPartida(it(ANGELIC)).estado, 'usado');
  assert.equal(p.enPartida(it(TELE)).estado, 'usado');
});

test('moving the bases to an earlier playthrough: their variants are pending; nothing else changes', () => {
  const p = unaNGp([ROSE, PHOTO, BOND, TROFEO, CORE]);
  const antes = { trajes: p.counts(trajes), trofeos: p.counts(trofeos) };
  const r = p.moverAPartidaAnterior([ROSE, PHOTO, TROFEO, CORE]);
  assert.equal(r.creada, true);
  assert.deepEqual(r.movidos.sort(), [PHOTO, ROSE].sort()); // trophy (account) and core (playthrough) stay
  assert.equal(p.perfiles.length, 2);
  assert.equal(p.perfiles[0].partida, 'ng');
  assert.equal(p.perfiles[0].id, r.destino);
  assert.equal(p.active.id, 'p1');
  assert.ok(p.active.checked[TROFEO] && p.active.checked[CORE] && p.active.checked[BOND]);
  assert.equal(p.enPartida(it(ANGELIC)).estado, 'ahora');
  assert.equal(p.enPartida(it(TELE)).estado, 'ahora');
  assert.equal(p.enPartida(it(AUTO)).estado, 'usado'); // Cybernetic Bondage was taken in this NG+
  const st = p.status(ROSE);
  assert.equal(st.done, true);
  assert.equal(st.desde, p.perfiles[0]);
  assert.deepEqual({ trajes: p.counts(trajes), trofeos: p.counts(trofeos) }, antes);
  // After reloading what the cloud keeps: the same.
  const doc = enNube(p);
  assert.deepEqual(doc.checked, doc.perfiles[1].checked);
  const q = new Progress(catalog, doc);
  assert.equal(q.perfiles[0].partida, 'ng');
  assert.equal(q.enPartida(it(ANGELIC)).estado, 'ahora');
  assert.equal(q.status(ROSE).desde.id, p.perfiles[0].id);
});

test('Nearby and Claude\'s tools suggest Angelic Rose and Telegenic after the move', () => {
  const p = unaNGp([ROSE, PHOTO]);
  const ids = () => nearby(catalog, p, { region: 'spire-4', origen: { x: 500, y: 500 }, limite: 5000 }).items.map((x) => x.it.id);
  assert.ok(!ids().includes(ANGELIC) && !ids().includes(TELE));
  p.moverAPartidaAnterior([ROSE, PHOTO]);
  assert.ok(ids().includes(ANGELIC) && ids().includes(TELE));
  const T = Object.fromEntries(createTools({ catalog, progress: p, confirm: async () => true, show: () => ({}) }).map((x) => [x.name, x]));
  const r = T.buscar.execute({ texto: 'Angelic Rose' }).resultados.find((x) => x.id === ANGELIC);
  assert.equal(r.en_esta_partida, undefined);
  assert.ok(T.progreso.execute({ region: 'Spire 4' }).pendientes_prioritarios.some((x) => x.id === ANGELIC || x.id === TELE));
});

test('a later playthrough moves to the one right above; a first one at the top has nowhere to go', () => {
  const p = new Progress(catalog, { version: 1, perfilActivo: 'b', perfiles: [
    { id: 'a', nombre: 'Primera partida', partida: 'ng', checked: {} },
    { id: 'b', nombre: 'NG+', partida: 'ngp', checked: { [ROSE]: true } }], updatedAt: 1 });
  assert.equal(p.moverAPartidaAnterior([ROSE]).destino, 'a');
  assert.equal(p.perfiles.length, 2);
  assert.equal(p.moverAPartidaAnterior([ROSE], 'b'), null); // not above
  const q = new Progress(catalog, { version: 1, perfilActivo: 'a', perfiles: [{ id: 'a', nombre: 'Primera partida', partida: 'ng', checked: { [ROSE]: true } }], updatedAt: 1 });
  assert.equal(q.partidaAnterior(), null);
  assert.equal(q.moverAPartidaAnterior([ROSE]), null);
  assert.ok(q.active.checked[ROSE]);
});

test('the notice\'s list: bases marked in a lone NG+, the ones whose variant is marked too come first', () => {
  const p = unaNGp([ROSE, PHOTO, BOND, AUTO, TROFEO]);
  const c = marcasDeAntes(p);
  assert.deepEqual(c.map((x) => x.it.id).sort(), [BOND, PHOTO, ROSE].sort());
  assert.deepEqual(c.filter((x) => x.seguro).map((x) => x.it.id), [BOND]);
  p.moverAPartidaAnterior([ROSE]);
  assert.deepEqual(marcasDeAntes(p), []); // there's an earlier playthrough now
  const primera = new Progress(catalog, { version: 1, perfilActivo: 'a', perfiles: [{ id: 'a', nombre: 'x', partida: 'ng', checked: { [ROSE]: true } }], updatedAt: 1 });
  assert.deepEqual(marcasDeAntes(primera), []); // a first playthrough: nothing to ask
});

test('importing marks from an earlier playthrough: a new one above, the carried-over ones leave the active one', () => {
  const p = unaNGp([ROSE, BOND]);
  const r = p.importData({ checked: { [ROSE]: true, [PHOTO]: true, [TROFEO]: true } }, { anterior: true });
  assert.equal(r.modo, 'anterior');
  assert.equal(p.perfiles[0].id, r.destino);
  assert.equal(p.perfiles[0].partida, 'ng');
  assert.ok(p.perfiles[0].checked[ROSE] && p.perfiles[0].checked[PHOTO] && p.perfiles[0].checked[TROFEO]);
  assert.ok(!p.active.checked[ROSE] && p.active.checked[BOND]);
  assert.equal(p.enPartida(it(ANGELIC)).estado, 'ahora');
  assert.equal(p.enPartida(it(AUTO)).estado, 'usado'); // Cybernetic Bondage wasn't imported: it stays from this NG+
});

test('sync: the new first playthrough keeps its place on both devices, and the moved marks leave NG+', () => {
  const p = unaNGp([ROSE, PHOTO, BOND]);
  const base = JSON.parse(JSON.stringify(p.state));
  p.moverAPartidaAnterior([ROSE, PHOTO]);
  const local = JSON.parse(JSON.stringify(p.state));
  // This device uploads over an unchanged account: the new one goes first.
  const subido = merge3(base, normalizeState(base), local);
  assert.deepEqual(subido.perfiles.map((x) => x.id), local.perfiles.map((x) => x.id));
  // Another device that still has the old state receives it.
  const otro = merge3(base, normalizeState({ checked: subido.perfiles[1].checked, ...subido }), base);
  assert.deepEqual(otro.perfiles.map((x) => x.partida), ['ng', 'ngp']);
  assert.ok(!otro.perfiles[1].checked[ROSE] && otro.perfiles[0].checked[ROSE]);
  // First sync without a base: the playthrough that only exists here keeps its place too.
  const sinBase = merge3(null, normalizeState(base), local);
  assert.equal(sinBase.perfiles[0].partida, 'ng');
});
