import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, readJSON, ROOT } from './helpers.mjs';
import { Progress, emptyState, normalizeState, merge3 } from '../../src/core/progress.js';

const catalog = loadCatalog();

test('imports the Banco de datos format without losing marks and translates aliases', () => {
  const p = new Progress(catalog, emptyState());
  const legacy = readJSON('tests/fixtures/progreso-legado.json');
  const r = p.importData(legacy);
  assert.equal(r.total, 11);
  assert.equal(r.nuevos, 11);
  assert.deepEqual(r.desconocidos, ['x-id-que-ya-no-existe']);
  assert.ok(p.isDone('t-tecnica-minuciosa'), 'alias t-tecnica-rigurosa → t-tecnica-minuciosa');
  assert.ok(p.isDone('t-mejora-de-energia-beta-perfecta'));
  assert.ok(p.isDone('t-vuelta-a-la-colonia'));
  assert.ok(p.isDone('t-exploradora-meticulosa'));
  assert.ok(p.isDone('c-starwell'));
  assert.ok(p.active.checked['x-id-que-ya-no-existe'], 'los IDs desconocidos se conservan');
  const out = p.exportData();
  assert.equal(Object.keys(out.checked).length, 11, 'exportar conserva todo');
});

test('imports contexto/mi-progreso.json in full (if present on this machine)', { skip: !fs.existsSync(path.join(ROOT, 'contexto/mi-progreso.json')) }, () => {
  const mine = readJSON('contexto/mi-progreso.json');
  const ids = Object.keys(mine.checked);
  const p = new Progress(catalog, emptyState());
  const r = p.importData(mine);
  assert.equal(r.total, ids.length);
  assert.deepEqual(r.desconocidos, [], 'todos los IDs del progreso personal existen en la guía');
  for (const id of ids) assert.ok(p.isDone(catalog.resolve(id)), `marcado: ${id}`);
  // Importing again neither duplicates nor loses anything.
  const r2 = p.importData(mine);
  assert.equal(r2.nuevos, 0);
});

test('what carries over from an earlier playthrough counts in the next one; per-playthrough items do not', () => {
  const p = new Progress(catalog, emptyState());
  p.set('c-starwell', true); // can: carries over
  p.set('e-a02489j', true); // Stellar Tear: per playthrough
  p.set('t-cazacajas', true); // trophy: account
  p.addProfile('NG+', 'ngp');
  assert.ok(p.isDone('c-starwell'));
  assert.equal(p.status('c-starwell').own, false);
  assert.equal(p.status('c-starwell').desde.nombre, 'Primera partida');
  assert.equal(p.isDone('e-a02489j'), false);
  assert.ok(p.isDone('t-cazacajas'));
  // Items from a later playthrough don't count in the earlier one, except trophies.
  p.set('c-moonwell', true);
  p.setActive('p1');
  assert.equal(p.isDone('c-moonwell'), false);
});

test('normalizes damaged states without breaking', () => {
  assert.equal(normalizeState(null).perfiles.length, 1);
  assert.equal(normalizeState({ checked: { a: 'sí', b: true } }).perfiles[0].checked.b, true);
  assert.equal(normalizeState({ checked: { a: 'sí' } }).perfiles[0].checked.a, undefined);
  assert.equal(normalizeState({ perfiles: [] }).perfiles.length, 1);
});

test('setMany accepts aliases and reports unknown IDs', () => {
  const p = new Progress(catalog, emptyState());
  const r = p.setMany(['t-tecnica-rigurosa', 'no-existe'], true);
  assert.deepEqual(r.cambiados, ['t-tecnica-minuciosa']);
  assert.deepEqual(r.desconocidos, ['no-existe']);
});

test('the playthrough name follows its type, unless the player customized it', () => {
  const p = new Progress(catalog, emptyState());
  p.updateProfile('p1', { partida: 'ngp' });
  assert.equal(p.active.nombre, 'NG+');
  p.updateProfile('p1', { nombre: 'Mi vuelta' });
  p.updateProfile('p1', { partida: 'ngpp' });
  assert.equal(p.active.nombre, 'Mi vuelta');
  // State saved before this change: NG+ type with the old name.
  const viejo = new Progress(catalog, { perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ngp', checked: { 'c-pixie': true } }], perfilActivo: 'p1' });
  assert.equal(viejo.active.nombre, 'NG+');
  assert.ok(viejo.isDone('c-pixie'));
});

test('merge3: merges changes from two devices and, the first time, unites without removing', () => {
  const st = (ids, extra = {}) => ({ perfilActivo: 'p1', perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: Object.fromEntries(ids.map((i) => [i, true])), ...extra }] });
  const ids = (s) => Object.keys(s.perfiles[0].checked).sort();
  assert.deepEqual(ids(merge3(st(['a', 'b']), st(['b', 'r']), st(['a', 'l']))), ['l', 'r']); // a removed there, b removed here
  assert.deepEqual(ids(merge3(null, st(['a']), st(['b']))), ['a', 'b']);
  assert.equal(merge3(st(['a']), st(['a']), st(['a'], { nombre: 'Mi vuelta' })).perfiles[0].nombre, 'Mi vuelta');
  // A playthrough created here is kept; an empty default one doesn't clutter the account.
  const nueva = st(['a']); nueva.perfiles.push({ id: 'p2', nombre: 'NG++', partida: 'ngpp', checked: {} });
  assert.equal(merge3(st(['a']), st(['a']), nueva).perfiles.length, 2);
  const otra = st(['a']); otra.perfiles[0].id = 'px'; otra.perfilActivo = 'px';
  assert.deepEqual(merge3(null, otra, emptyState()).perfiles.map((p) => p.id), ['px']);
});

test('deleting a playthrough: the other stays in use; the only one starts over empty', () => {
  const p = new Progress(catalog, emptyState());
  p.set('c-starwell', true);
  const ng = p.active.id;
  const ngp = p.addProfile('NG+', 'ngp');
  assert.equal(p.deleteProfile(ngp), true);
  assert.equal(p.active.id, ng);
  assert.equal(p.deleteProfile('no-existe'), false);
  assert.equal(p.deleteProfile(ng), 'reset');
  assert.equal(p.perfiles.length, 1);
  assert.deepEqual(p.active.checked, {});
  assert.equal(p.active.partida, 'ng');
});
