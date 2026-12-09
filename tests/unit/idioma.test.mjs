import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog, readJSON } from './helpers.mjs';
import { setLang, t } from '../../src/i18n/index.js';
import es from '../../src/i18n/es.js';
import en from '../../src/i18n/en.js';
import { Progress, emptyState, profileName } from '../../src/core/progress.js';
import { createTools } from '../../src/core/tools.js';
import { buildHandoffText, claudeUrl } from '../../src/core/handoff.js';
import { fullName } from '../../src/core/catalog.js';

const dict = readJSON('data/i18n/en.json');
const catES = loadCatalog();
const catEN = loadCatalog(dict);
afterEach(() => setLang('es'));

test('es.js and en.js have the same keys and the same {variables}', () => {
  assert.deepEqual(Object.keys(en), Object.keys(es));
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
  for (const k of Object.keys(es)) assert.deepEqual(vars(en[k]), vars(es[k]), k);
});

test('translations keep passcodes, codes and numbers', () => {
  const nums = (s) => (s.replace(/(\d),(\d)/g, '$1$2').match(/[α-ω]{4,}|#\d+|\d{3,}/g) || []).sort();
  for (const [a, b] of Object.entries(dict)) assert.deepEqual(nums(b), nums(a), a);
});

test('the English catalog has the same IDs and points, and only English names', () => {
  assert.deepEqual(catEN.items.map((i) => i.id), catES.items.map((i) => i.id));
  for (const it of catEN.items) {
    assert.deepEqual(it.pos, catES.BY_ID.get(it.id).pos);
    assert.equal(it.nombre, it.nombre_en, it.id);
    assert.equal(it.nombre2, '');
  }
  const trofeo = (c) => c.BY_ID.get('t-tecnica-minuciosa');
  assert.deepEqual([trofeo(catES).nombre, trofeo(catES).nombre2], ['Técnica minuciosa', 'Thorough Technician']);
  assert.equal(trofeo(catEN).nombre, 'Thorough Technician');
  assert.equal(trofeo(catEN).tipo, trofeo(catES).tipo); // style class: it doesn't change
  assert.equal(fullName(catES.BY_ID.get('s-base-black-wave')), 'Black Wave (Ola negra)');
  assert.equal(fullName(catEN.BY_ID.get('s-base-black-wave')), 'Black Wave');
});

test('the default playthrough name is shown in the language but saved the same', () => {
  const p = new Progress(catEN, emptyState());
  setLang('en');
  assert.equal(profileName(p.active), 'First playthrough');
  p.updateProfile(p.active.id, { nombre: 'First playthrough' });
  assert.equal(p.active.nombre, 'Primera partida');
  p.updateProfile(p.active.id, { partida: 'ngp' });
  assert.equal(profileName(p.active), 'NG+');
});

test('"Take it to Claude" and the tools speak English', () => {
  setLang('en');
  const progress = new Progress(catEN, emptyState());
  progress.set('c-pixie', true);
  const text = buildHandoffText({ catalog: catEN, progress, region: 'great-desert', campamento: 'cp-crumbling-rooftop-legion-camp' });
  assert.match(text, /First playthrough/);
  assert.match(text, /What's next from where I am\?/);
  assert.match(text, /c-johnson-s-highball-ginger · Johnson's Highball Ginger · Can · /);
  assert.doesNotMatch(text.replace(/Café/g, ''), /[áéíóúñ¿¡]|campamento| sin /);
  assert.match(decodeURIComponent(claudeUrl('x'.repeat(13000)).url), /Paste here/);
  const T = Object.fromEntries(createTools({ catalog: catEN, progress, confirm: async () => true, show: () => ({}) }).map((x) => [x.name, x]));
  const r = T.buscar.execute({ texto: 'Starwell', categoria: 'can' }).resultados[0];
  assert.deepEqual([r.id, r.categoria, r.estado], ['c-starwell', 'Can', 'pending']);
  assert.throws(() => T.pendientes_cerca.execute({ region: 'Mars' }), /Unknown region/);
  for (const x of Object.values(T)) assert.doesNotMatch(x.description, /[áéíóúñ¿]/);
  assert.equal(t('nav.mas'), 'More');
});
