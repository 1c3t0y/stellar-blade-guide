import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, readJSON, ROOT } from './helpers.mjs';
import { Progress, emptyState, normalizeState, merge3 } from '../../src/core/progress.js';

const catalog = loadCatalog();

test('importa el formato del Banco de datos sin perder marcas y traduce alias', () => {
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

test('importa contexto/mi-progreso.json completo (si existe en este equipo)', { skip: !fs.existsSync(path.join(ROOT, 'contexto/mi-progreso.json')) }, () => {
  const mine = readJSON('contexto/mi-progreso.json');
  const ids = Object.keys(mine.checked);
  const p = new Progress(catalog, emptyState());
  const r = p.importData(mine);
  assert.equal(r.total, ids.length);
  assert.deepEqual(r.desconocidos, [], 'todos los IDs del progreso personal existen en la guía');
  for (const id of ids) assert.ok(p.isDone(catalog.resolve(id)), `marcado: ${id}`);
  // Volver a importar no duplica ni pierde nada.
  const r2 = p.importData(mine);
  assert.equal(r2.nuevos, 0);
});

test('lo acumulable de una partida anterior cuenta en la siguiente; lo de partida no', () => {
  const p = new Progress(catalog, emptyState());
  p.set('c-starwell', true); // lata: acumula
  p.set('e-a02489j', true); // Stellar Tear: por partida
  p.set('t-cazacajas', true); // trofeo: cuenta
  p.addProfile('NG+', 'ngp');
  assert.ok(p.isDone('c-starwell'));
  assert.equal(p.status('c-starwell').own, false);
  assert.equal(p.status('c-starwell').desde.nombre, 'Primera partida');
  assert.equal(p.isDone('e-a02489j'), false);
  assert.ok(p.isDone('t-cazacajas'));
  // Lo de una partida posterior no cuenta en la anterior, salvo trofeos.
  p.set('c-moonwell', true);
  p.setActive('p1');
  assert.equal(p.isDone('c-moonwell'), false);
});

test('normaliza estados dañados sin romperse', () => {
  assert.equal(normalizeState(null).perfiles.length, 1);
  assert.equal(normalizeState({ checked: { a: 'sí', b: true } }).perfiles[0].checked.b, true);
  assert.equal(normalizeState({ checked: { a: 'sí' } }).perfiles[0].checked.a, undefined);
  assert.equal(normalizeState({ perfiles: [] }).perfiles.length, 1);
});

test('setMany acepta alias y reporta desconocidos', () => {
  const p = new Progress(catalog, emptyState());
  const r = p.setMany(['t-tecnica-rigurosa', 'no-existe'], true);
  assert.deepEqual(r.cambiados, ['t-tecnica-minuciosa']);
  assert.deepEqual(r.desconocidos, ['no-existe']);
});

test('el nombre de la partida sigue al tipo, salvo que el jugador lo haya personalizado', () => {
  const p = new Progress(catalog, emptyState());
  p.updateProfile('p1', { partida: 'ngp' });
  assert.equal(p.active.nombre, 'NG+');
  p.updateProfile('p1', { nombre: 'Mi vuelta' });
  p.updateProfile('p1', { partida: 'ngpp' });
  assert.equal(p.active.nombre, 'Mi vuelta');
  // Estado guardado antes de este cambio: tipo NG+ con el nombre viejo.
  const viejo = new Progress(catalog, { perfiles: [{ id: 'p1', nombre: 'Primera partida', partida: 'ngp', checked: { 'c-pixie': true } }], perfilActivo: 'p1' });
  assert.equal(viejo.active.nombre, 'NG+');
  assert.ok(viejo.isDone('c-pixie'));
});

test('merge3: combina cambios de dos dispositivos y, la primera vez, une sin quitar', () => {
  const st = (ids, extra = {}) => ({ perfilActivo: 'p1', perfiles: [{ id: 'p1', nombre: 'NG+', partida: 'ngp', checked: Object.fromEntries(ids.map((i) => [i, true])), ...extra }] });
  const ids = (s) => Object.keys(s.perfiles[0].checked).sort();
  assert.deepEqual(ids(merge3(st(['a', 'b']), st(['b', 'r']), st(['a', 'l']))), ['l', 'r']); // quitaron a allá y b aquí
  assert.deepEqual(ids(merge3(null, st(['a']), st(['b']))), ['a', 'b']);
  assert.equal(merge3(st(['a']), st(['a']), st(['a'], { nombre: 'Mi vuelta' })).perfiles[0].nombre, 'Mi vuelta');
  // Una partida nueva aquí se conserva; una vacía de fábrica no ensucia la cuenta.
  const nueva = st(['a']); nueva.perfiles.push({ id: 'p2', nombre: 'NG++', partida: 'ngpp', checked: {} });
  assert.equal(merge3(st(['a']), st(['a']), nueva).perfiles.length, 2);
  const otra = st(['a']); otra.perfiles[0].id = 'px'; otra.perfilActivo = 'px';
  assert.deepEqual(merge3(null, otra, emptyState()).perfiles.map((p) => p.id), ['px']);
});
