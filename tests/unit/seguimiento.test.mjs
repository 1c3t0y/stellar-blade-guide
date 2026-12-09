import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from './helpers.mjs';
import { Progress, emptyState, normalizeState, merge3, sameState } from '../../src/core/progress.js';
import { PREDEFINIDOS, todosLosPerfiles, resolver, limpiarPropios, predefinidoIgual } from '../../src/core/seguimiento.js';
import { createTools } from '../../src/core/tools.js';
import { buildHandoffText } from '../../src/core/handoff.js';

const catalog = loadCatalog();

test('the guide profiles only name categories that exist; platinum leaves out what no trophy asks for', () => {
  for (const p of PREDEFINIDOS) for (const c of p.cats || []) assert.ok(catalog.CAT.has(c), c);
  const platino = resolver('platino', []).cats;
  for (const c of ['trofeo', 'lata', 'campamento', 'naytiba', 'caja', 'traje', 'body-core', 'beta-core', 'pez']) assert.ok(platino.includes(c), c);
  for (const c of ['peticion', 'foto', 'lagrima', 'modulo-dron', 'equipo', 'jefe']) assert.ok(!platino.includes(c), c);
  // The Banco de datos de EVE followed trophies, outfits, cans, Stellar Tears, photos and fish.
  assert.deepEqual([...resolver('eve', []).cats].sort(), ['foto', 'lagrima', 'lata', 'pez', 'traje', 'trofeo']);
  assert.deepEqual(todosLosPerfiles([]).map((p) => p.nombre), ['Todo (100%)', 'Platino', 'Todos los trajes', 'Banco de datos de EVE']);
  // Anything unknown is everything.
  assert.equal(resolver('u-nope', []).id, 'todo');
  assert.equal(resolver(undefined, []).cats, null);
});

test('own profiles are cleaned: an ID, a name and at least one category', () => {
  const ok = { id: 'u-1', nombre: '  Mío  ', descripcion: 'x'.repeat(300), cats: ['traje', 'traje', 3] };
  assert.deepEqual(limpiarPropios([ok, { id: 'u-2', nombre: '', cats: ['traje'] }, { id: 'x', nombre: 'a', cats: ['traje'] }, { id: 'u-3', nombre: 'b', cats: [] }, { ...ok }]),
    [{ id: 'u-1', nombre: 'Mío', descripcion: 'x'.repeat(200), cats: ['traje'] }]);
  assert.equal(predefinidoIgual(['traje']), 'trajes');
  assert.equal(predefinidoIgual(['traje', 'body-core']), null);
});

test('each playthrough picks one profile; own profiles are created, edited, deleted, saved and merged', () => {
  const p = new Progress(catalog, emptyState());
  assert.equal(p.seguimiento.id, 'todo');
  assert.equal(p.seguidas, null);
  assert.ok(p.sigue('peticion'));
  p.setSeguir(p.active.id, 'platino');
  assert.equal(p.seguimiento.nombre, 'Platino');
  assert.ok(p.sigue({ cat: 'traje' }) && !p.sigue('peticion'));
  // Platinum doesn't drag "All outfits" with it: one profile at a time.
  p.setSeguir(p.active.id, 'trajes');
  assert.deepEqual(p.seguidas, ['traje']);
  assert.ok(!p.sigue('lata'));
  // Own profile.
  assert.equal(p.crearSeguimiento({ nombre: '', cats: ['traje'] }), null);
  assert.equal(p.crearSeguimiento({ nombre: 'Sin nada', cats: [] }), null);
  const id = p.crearSeguimiento({ nombre: 'Platino + trajes + body cores', descripcion: 'Lo que quiero', cats: ['trofeo', 'traje', 'body-core'] });
  assert.match(id, /^u-/);
  p.setSeguir(p.active.id, id);
  assert.equal(p.seguimiento.nombre, 'Platino + trajes + body cores');
  assert.ok(p.seguimiento.propio && p.sigue('body-core') && !p.sigue('lata'));
  const ng = p.active.id;
  p.addProfile('NG+', 'ngp');
  assert.equal(p.seguimiento.id, id); // a new playthrough starts with the same profile
  assert.ok(p.editarSeguimiento(id, { nombre: 'Lo mío', descripcion: '', cats: ['traje'] }));
  assert.equal(p.seguimiento.nombre, 'Lo mío');
  assert.deepEqual(p.seguidas, ['traje']);
  // Survives saving and loading.
  const s = normalizeState(JSON.parse(JSON.stringify(p.state)));
  assert.equal(s.perfiles.find((x) => x.id === ng).seguir, id);
  assert.equal(s.seguimientos[0].nombre, 'Lo mío');
  assert.equal(p.exportData({ todo: true }).seguimientos[0].id, id);
  // Changing it on this device wins over the account's copy; a change elsewhere stays.
  const base = normalizeState(p.state);
  const local = structuredClone(base); local.perfiles[0].seguir = 'eve';
  assert.equal(merge3(base, structuredClone(base), local).perfiles[0].seguir, 'eve');
  const remoto = structuredClone(base); remoto.seguimientos[0].nombre = 'Desde el celular';
  assert.equal(merge3(base, remoto, structuredClone(base)).seguimientos[0].nombre, 'Desde el celular');
  const nuevo = structuredClone(base); nuevo.seguimientos.push({ id: 'u-otro', nombre: 'Otro', descripcion: '', cats: ['pez'] });
  assert.equal(merge3(base, structuredClone(base), nuevo).seguimientos.length, 2); // created here
  assert.equal(merge3(base, nuevo, structuredClone(base)).seguimientos.length, 2); // created elsewhere
  const sinPerfil = structuredClone(base); sinPerfil.seguimientos = [];
  assert.equal(merge3(base, structuredClone(base), sinPerfil).seguimientos, undefined); // deleted here
  assert.equal(sameState(base, local), false);
  // Deleting it sends the playthroughs that used it back to everything.
  assert.ok(p.borrarSeguimiento(id));
  assert.equal(p.seguimiento.id, 'todo');
  assert.ok(p.state.perfiles.every((x) => !('seguir' in x)));
});

test('the format until 2026-12-09 (a list of categories) becomes a profile', () => {
  const s = normalizeState({ perfiles: [
    { id: 'a', checked: {}, seguir: ['traje'] },
    { id: 'b', checked: {}, seguir: ['traje', 'body-core', 7] },
    { id: 'c', checked: {}, seguir: [] },
    { id: 'd', checked: {}, seguir: 'nope' },
  ] });
  assert.equal(s.perfiles[0].seguir, 'trajes');
  assert.equal(s.perfiles[1].seguir, 'u-b');
  assert.deepEqual(s.seguimientos, [{ id: 'u-b', nombre: 'Mi selección', descripcion: '', cats: ['traje', 'body-core'] }]);
  assert.equal('seguir' in s.perfiles[2], false);
  assert.equal('seguir' in s.perfiles[3], false);
});

test('Claude only gets what the profile includes: search, progress, nearby, marks, the map and the text to take', async () => {
  const progress = new Progress(catalog, emptyState());
  const id = progress.crearSeguimiento({ nombre: 'Trajes y cores', cats: ['traje', 'body-core'] });
  progress.setSeguir(progress.active.id, id);
  const T = Object.fromEntries(createTools({ catalog, progress, confirm: async () => true, show: () => ({ mostrados: 1 }) }).map((x) => [x.name, x]));
  const r = T.progreso.execute({});
  assert.deepEqual(Object.keys(r.conteos).sort(), ['Body Cores', 'Trajes']);
  assert.equal(r.sigue, 'Trajes y cores (Trajes, Body Cores)');
  assert.ok(r.pendientes_prioritarios.length > 0);
  assert.ok(r.pendientes_prioritarios.every((x) => ['Traje', 'Body Core'].includes(x.categoria)));
  const cerca = T.pendientes_cerca.execute({ region: 'great-desert', campamento: 'Oasis' });
  assert.ok(cerca.items.every((x) => ['Traje', 'Body Core'].includes(x.categoria)));
  assert.throws(() => T.pendientes_cerca.execute({ region: 'great-desert', campamento: 'Oasis', categorias: ['Latas'] }), /perfil de seguimiento/);
  const lata = T.buscar.execute({ texto: 'Starwell' });
  assert.equal(lata.total, 0);
  assert.ok(lata.fuera_del_perfil >= 1);
  assert.match(lata.nota, /Trajes y cores/);
  await assert.rejects(T.marcar.execute({ ids: ['c-starwell'] }), /no se cambiaron: Starwell/);
  assert.equal(progress.isDone('c-starwell'), false);
  const m = await T.marcar.execute({ ids: ['c-starwell', 's-base-black-wave'] });
  assert.deepEqual(m.fuera_del_perfil, ['Starwell']);
  assert.ok(progress.isDone('s-base-black-wave') && !progress.isDone('c-starwell'));
  assert.throws(() => T.mostrar_en_mapa.execute({ ids: ['c-starwell'] }), /el mapa no los muestra/);
  const text = buildHandoffText({ catalog, progress, region: 'great-desert', campamento: 'cp-oasis-supply-camp' });
  assert.match(text, /Mi perfil de seguimiento es «Trajes y cores»: solo sigo Trajes, Body Cores\. Respóndeme solo sobre eso\./);
  assert.doesNotMatch(text, /- Latas: /);
  assert.match(text, /- Trajes: /);
});
