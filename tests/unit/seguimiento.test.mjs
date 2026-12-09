import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, emptyState, normalizeState, merge3, sameState } from '../../src/core/progress.js';
import { ATAJOS, categoriasConItems, normalizar, pulsarAtajo, cambiarCategoria, atajoActivo, describir } from '../../src/core/seguimiento.js';
import { createTools } from '../../src/core/tools.js';
import { buildHandoffText } from '../../src/core/handoff.js';

const catalog = loadCatalog();
const todas = categoriasConItems(catalog);

test('the shortcuts only name categories that exist; platinum leaves out what no trophy asks for', () => {
  for (const a of ATAJOS) for (const c of a.cats) assert.ok(catalog.CAT.has(c), c);
  const platino = ATAJOS.find((a) => a.id === 'platino').cats;
  for (const c of ['trofeo', 'lata', 'campamento', 'naytiba', 'caja', 'traje', 'body-core', 'beta-core', 'pez']) assert.ok(platino.includes(c), c);
  for (const c of ['peticion', 'foto', 'lagrima', 'jefe']) assert.ok(!platino.includes(c), c);
});

test('shortcuts and categories: from everything to platinum, then outfits and Body Cores; never nothing', () => {
  let s = pulsarAtajo(null, 'platino', todas);
  assert.ok(atajoActivo(s, 'platino', todas));
  assert.ok(!s.includes('peticion'));
  assert.equal(describir(s, catalog), 'Platino');
  // Outfits are already in platinum: pressing it takes them out; pressing again puts them back.
  const sinTrajes = pulsarAtajo(s, 'trajes', todas);
  assert.ok(!sinTrajes.includes('traje'));
  assert.ok(atajoActivo(pulsarAtajo(sinTrajes, 'trajes', todas), 'trajes', todas));
  // Outfits + Body Cores, as the owner plays.
  s = cambiarCategoria(pulsarAtajo(null, 'trajes', todas), 'body-core', true, todas);
  assert.deepEqual(new Set(s), new Set(['traje', 'body-core']));
  assert.equal(describir(s, catalog), 'Todos los trajes + Body Cores');
  assert.equal(cambiarCategoria(['traje'], 'traje', false, todas), false);
  assert.equal(pulsarAtajo(['traje'], 'trajes', todas), false);
  assert.equal(normalizar(todas, todas), null);
  assert.equal(pulsarAtajo(s, 'todo', todas), null);
  assert.equal(describir(null, catalog), 'Todo (100%)');
});

test('each playthrough keeps what it tracks: saved, copied to a new one, merged and compared', () => {
  const p = new Progress(catalog, emptyState());
  assert.equal(p.seguidas, null);
  assert.ok(p.sigue('peticion'));
  p.setSeguir(p.active.id, ['traje', 'body-core']);
  assert.ok(p.sigue({ cat: 'traje' }) && !p.sigue('peticion'));
  const ng = p.active.id;
  p.addProfile('NG+', 'ngp');
  assert.deepEqual(p.seguidas, ['traje', 'body-core']);
  p.setSeguir(p.active.id, null);
  assert.equal(p.seguidas, null);
  assert.equal('seguir' in p.active, false);
  // Survives saving and loading; junk is dropped.
  const s = normalizeState(JSON.parse(JSON.stringify(p.state)));
  assert.deepEqual(s.perfiles.find((x) => x.id === ng).seguir, ['traje', 'body-core']);
  assert.equal(normalizeState({ perfiles: [{ id: 'a', seguir: [1, '', 'lata'], checked: {} }] }).perfiles[0].seguir.join(), 'lata');
  // Changing it on this device wins over the account's copy; a change elsewhere stays.
  const base = normalizeState(p.state);
  const local = structuredClone(base); local.perfiles[0].seguir = ['trofeo'];
  const remoto = structuredClone(base);
  assert.deepEqual(merge3(base, remoto, local).perfiles[0].seguir, ['trofeo']);
  const remoto2 = structuredClone(base); remoto2.perfiles[0].seguir = ['lata'];
  assert.deepEqual(merge3(base, remoto2, structuredClone(base)).perfiles[0].seguir, ['lata']);
  assert.equal(sameState(base, local), false);
});

test('Claude gets only what the playthrough tracks: progress counts, pending items and the text to take', () => {
  const progress = new Progress(catalog, emptyState());
  progress.setSeguir(progress.active.id, ['traje', 'body-core']);
  const T = Object.fromEntries(createTools({ catalog, progress, confirm: async () => true, show: () => ({ mostrados: 0 }) }).map((x) => [x.name, x]));
  const r = T.progreso.execute({});
  assert.deepEqual(Object.keys(r.conteos).sort(), ['Body Cores', 'Trajes']);
  assert.equal(r.sigue, 'Todos los trajes + Body Cores');
  assert.ok(r.pendientes_prioritarios.length > 0);
  assert.ok(r.pendientes_prioritarios.every((x) => ['Traje', 'Body Core'].includes(x.categoria)));
  const cerca = T.pendientes_cerca.execute({ region: 'great-desert', campamento: 'Oasis' });
  assert.ok(cerca.items.every((x) => ['Traje', 'Body Core'].includes(x.categoria)));
  const text = buildHandoffText({ catalog, progress, region: 'great-desert', campamento: 'cp-oasis-supply-camp' });
  assert.match(text, /Solo sigo: Todos los trajes \+ Body Cores\./);
  assert.doesNotMatch(text, /- Latas: /);
  assert.match(text, /- Trajes: /);
});
