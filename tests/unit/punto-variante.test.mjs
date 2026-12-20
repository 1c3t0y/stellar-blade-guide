// Outfit variants with no point of their own borrow the one of their chain (same chest, another playthrough).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, ROOT } from './helpers.mjs';
import { buildCatalog } from '../../src/core/catalog.js';
import { Progress } from '../../src/core/progress.js';
import { nearby, effectivePos } from '../../src/core/nearby.js';
import { buildHandoffText } from '../../src/core/handoff.js';
import { createTools } from '../../src/core/tools.js';

const catalog = loadCatalog();
const it = (id) => catalog.BY_ID.get(id);
const ONCE = ['s-ngpp-black-lotus', 's-ngpp-planet-diving-protection-suit-7th', 's-ngp-fourseconds-striped-denim',
  's-ngpp-prototype-neurolink-suit', 's-ngpp-sensate-skin', 's-ngpp-planet-diving-suit-5th', 's-ngpp-shadow-kunoichi',
  's-ngpp-planet-diving-protection-suit-7th-v2', 's-ngp-punk-style', 's-ngp-planet-diving-suit-6th-v2', 's-ngp-orca-techie'];
const marcas = (arr) => Object.fromEntries(arr.map((x) => [x.id, true]));
const bases = catalog.items.filter((x) => x.cat === 'traje' && x.id.startsWith('s-base-') && catalog.items.some((y) => y.variante_de === x.id));
const variantesNGp = catalog.items.filter((x) => x.cat === 'traje' && x.id.startsWith('s-ngp-') && x.variante_de);
const partidas = (activa, ...perfiles) => new Progress(catalog, { version: 1, perfilActivo: activa, updatedAt: 1, perfiles });

/** A catalog with some outfits changed, to try the rules. */
function conCambios(cambios) {
  const dir = path.join(ROOT, 'data');
  const files = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) files['../data/' + f] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const x of files['../data/trajes.json'].items) if (cambios[x.id]) Object.assign(x, cambios[x.id]);
  return buildCatalog(files);
}

test('Orca Techie uses Orca Engineer\'s point and says where it comes from', () => {
  const base = it('s-base-orca-engineer');
  const p = effectivePos(it('s-ngp-orca-techie'), {}, catalog);
  assert.deepEqual(p, { x: base.pos.x, y: base.pos.y, precision: 'aprox', corregido: false, viaVariante: base.id });
  // With no catalog there's no chain to look at (and no crash).
  assert.equal(effectivePos(it('s-ngp-orca-techie'), {}, null), null);
});

test('the 11 outfits have a point; Office Style still doesn\'t', () => {
  for (const id of ONCE) {
    const p = effectivePos(it(id), {}, catalog);
    assert.ok(p && p.viaVariante && !p.viaCampamento, id);
    assert.equal(it(p.viaVariante).region, it(id).region, id);
  }
  assert.equal(effectivePos(it('s-ngpp-office-style'), {}, catalog), null);
  assert.equal(effectivePos(it('s-ngp-crew-style'), {}, catalog), null);
});

test('in NG+ and NG++ they show up in Nearby with a distance, in "Take it to Claude" and in the tools', () => {
  const ngpp = partidas('p3',
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: marcas(bases) },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: marcas(variantesNGp) },
    { id: 'p3', nombre: 'NG++', partida: 'ngpp', checked: {} });
  const ngp = partidas('p2',
    { id: 'p1', nombre: 'Primera partida', partida: 'ng', checked: marcas(bases) },
    { id: 'p2', nombre: 'NG+', partida: 'ngp', checked: {} });
  for (const id of ONCE) {
    const p = id.startsWith('s-ngpp-') ? ngpp : ngp;
    assert.equal(p.enPartida(it(id)).estado, 'ahora', id);
    const res = nearby(catalog, p, { region: it(id).region, origen: { x: 500, y: 500 }, categorias: ['traje'], limite: 999 });
    const r = res.items.find((x) => x.it.id === id);
    assert.ok(r && Number.isFinite(r.d), id);
    assert.ok(r.pos.viaVariante, id);
  }
  // "Take it to Claude": the line says whose point it is.
  const text = buildHandoffText({ catalog, progress: ngp, region: 'spire-4', origen: { x: 796, y: 260 } });
  const linea = text.split('\n').find((l) => l.startsWith('- s-ngp-orca-techie ·'));
  assert.match(linea, /\(punto de Orca Engineer, otra versión del traje\)/);
  const T = Object.fromEntries(createTools({ catalog, progress: ngp, confirm: async () => true, show: () => ({}) }).map((x) => [x.name, x]));
  const cerca = T.pendientes_cerca.execute({ region: 'spire-4', x: 796, y: 260 });
  assert.match(cerca.items.find((x) => x.id === 's-ngp-orca-techie').punto, /s-base-orca-engineer/);
  const mapa = T.mostrar_en_mapa.execute({ ids: ['s-ngp-orca-techie', 's-ngpp-office-style'] });
  assert.deepEqual(mapa.sin_punto, ['s-ngpp-office-style']);
});

test('if the player moves the base outfit\'s point, the variant follows it; its own correction wins', () => {
  const p = effectivePos(it('s-ngp-orca-techie'), { 's-base-orca-engineer': { x: 10, y: 20 } }, catalog);
  assert.deepEqual([p.x, p.y, p.viaVariante, p.corregido], [10, 20, 's-base-orca-engineer', false]);
  const q = effectivePos(it('s-ngp-orca-techie'), { 's-base-orca-engineer': { x: 10, y: 20 }, 's-ngp-orca-techie': { x: 30, y: 40 } }, catalog);
  assert.deepEqual([q.x, q.y, q.viaVariante, q.corregido], [30, 40, undefined, true]);
  // NG++ follows the closest one before it with a point: here, the base through Orca Techie.
  const r = effectivePos(it('s-ngpp-silver-kunoichi'), { 's-base-orca-engineer': { x: 10, y: 20 } }, catalog);
  assert.deepEqual([r.x, r.y, r.viaVariante], [10, 20, 's-base-orca-engineer']);
});

test('a chain that changes region or the way it\'s obtained doesn\'t lend its point', () => {
  const tienda = conCambios({ 's-base-orca-engineer': { obtencion: 'tienda' } });
  assert.equal(effectivePos(tienda.BY_ID.get('s-ngp-orca-techie'), {}, tienda), null);
  assert.equal(effectivePos(tienda.BY_ID.get('s-ngpp-silver-kunoichi'), {}, tienda), null);
  const region = conCambios({ 's-base-orca-engineer': { region: 'eidos-9' } });
  assert.equal(effectivePos(region.BY_ID.get('s-ngp-orca-techie'), {}, region), null);
  // FourSeconds Striped Denim comes from La Vie en Rose's container (a quest's): only `mismo_lugar` lets it.
  const sin = conCambios({ 's-ngp-fourseconds-striped-denim': { mismo_lugar: false } });
  assert.equal(effectivePos(sin.BY_ID.get('s-ngp-fourseconds-striped-denim'), {}, sin), null);
  assert.equal(effectivePos(it('s-ngp-fourseconds-striped-denim'), {}, catalog).viaVariante, 's-base-la-vie-en-rose');
  // The other way round: a variant with a point lends it to an earlier one without one (a descendant).
  const alReves = conCambios({ 's-base-orca-engineer': { pos: undefined, campamento: undefined }, 's-ngp-orca-techie': { pos: { x: 1, y: 2 } } });
  assert.equal(effectivePos(alReves.BY_ID.get('s-base-orca-engineer'), {}, alReves).viaVariante, 's-ngp-orca-techie');
});

test('items with a point of their own don\'t change', () => {
  assert.ok(it('s-ngp-red-pearl').pos);
  for (const x of catalog.items.filter((i) => !i.lugares && (i.pos || i.campamento))) {
    const p = effectivePos(x, {}, catalog);
    assert.ok(p && !p.viaVariante, x.id);
    if (x.pos) assert.deepEqual([p.x, p.y], [x.pos.x, x.pos.y], x.id);
  }
});

test('outfits without a point, before and after: only global ones and quests without a fixed place remain', () => {
  const trajes = catalog.items.filter((x) => x.cat === 'traje');
  const antes = trajes.filter((x) => !x.pos && !x.campamento).map((x) => x.id);
  const despues = trajes.filter((x) => !effectivePos(x, {}, catalog)).map((x) => x.id);
  for (const id of ONCE) assert.ok(antes.includes(id) && !despues.includes(id), id);
  const regionales = despues.filter((id) => it(id).region !== 'global');
  // Xion: rewards of quests and requests, given in person. Wasteland: two NG+ and NG++ chests no source places.
  assert.deepEqual(regionales.sort(), ['s-base-sky-ace', 's-extra-black-kunoichi', 's-extra-fourseconds-black-denim',
    's-extra-fourseconds-everyday-wear', 's-extra-neurolink-skin', 's-extra-war-dress', 's-extra-white-kunoichi',
    's-ngp-air-ace', 's-ngp-crew-style', 's-ngpp-office-style'].sort());
  for (const id of regionales.filter((x) => it(x).region === 'xion')) assert.ok(['mision', 'premio'].includes(it(id).obtencion), id);
  console.log(`# outfits without a point: ${antes.length} before, ${despues.length} after (${regionales.length} with a region)`);
});

test('Sensate Skin: the chest of Racer\'s High and Speeder\'s High, with its route and no disagreement', () => {
  const ss = it('s-ngpp-sensate-skin');
  assert.equal(ss.variante_de, 's-ngp-speeder-s-high');
  assert.equal(ss.discrepancia, undefined);
  assert.equal(ss.verificado, true);
  assert.ok(ss.pasos.some((p) => p.includes('norte de la Solar Tower') && p.includes('saliente de roca') && p.includes('caja negra')));
  for (const f of ['sbg-trajes', 'neo-trajes']) assert.ok(ss.fuentes.includes(f) && catalog.FUENTE.has(f), f);
  const speeder = it('s-ngp-speeder-s-high');
  const p = effectivePos(ss, {}, catalog);
  assert.deepEqual([p.x, p.y, p.viaVariante], [speeder.pos.x, speeder.pos.y, 's-ngp-speeder-s-high']);
  assert.equal(speeder.campamento, 'cp-barren-land-legion-camp');
  assert.ok(it('s-ngpp-office-style').fuentes.includes('gfuze-ngpp') && catalog.FUENTE.has('gfuze-ngpp'));
});
