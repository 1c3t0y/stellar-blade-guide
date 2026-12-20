// npm run validate
// Checks the data: JSON schema, unique IDs (and aliases that don't clash), correct prefix per category,
// valid region, at least one source with an https URL, coordinates inside the map (0-1000), references
// to camps that exist and an English translation (data/i18n/en.json) for every text.
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import { mapTexts } from '../src/core/catalog.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

const ajv = new Ajv({ allErrors: true, strict: false });
const itemsSchema = JSON.parse(fs.readFileSync(path.join(DATA, 'schema', 'items.schema.json'), 'utf8'));
const metaSchema = JSON.parse(fs.readFileSync(path.join(DATA, 'schema', 'meta.schema.json'), 'utf8'));
ajv.addSchema(metaSchema);
const validateItems = ajv.compile(itemsSchema);

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function check(validate, file, obj) {
  if (!validate(obj)) for (const e of validate.errors) err(`${file}: ${e.instancePath || '/'} ${e.message}${e.params?.additionalProperty ? ` (${e.params.additionalProperty})` : ''}`);
}

const META = { 'regiones.json': 'regiones', 'categorias.json': 'categorias', 'fuentes.json': 'fuentes', 'mecanicas.json': 'mecanicas', 'lugares-pesca.json': 'lugares' };
for (const [file, def] of Object.entries(META)) {
  if (!fs.existsSync(path.join(DATA, file))) { if (file !== 'mecanicas.json') err(`Missing data/${file}`); continue; }
  check(ajv.getSchema(`meta.schema.json#/definitions/${def}`), file, read(file));
}

const regiones = read('regiones.json').regiones;
const categorias = read('categorias.json').categorias;
const fuentes = read('fuentes.json').fuentes;
const REG = new Set(regiones.map((r) => r.id));
const CAT = new Map(categorias.map((c) => [c.id, c]));
const FUENTE = new Map(fuentes.map((f) => [f.id, f]));

const LUGAR = new Map(read('lugares-pesca.json').lugares.map((l) => [l.id, l]));
const usedFuentes = new Set();
for (const l of LUGAR.values()) {
  if (!REG.has(l.region)) err(`lugares-pesca.json → ${l.id}: unknown region "${l.region}"`);
  for (const f of l.fuentes) { if (!FUENTE.has(f)) err(`lugares-pesca.json → ${l.id}: unknown source "${f}"`); usedFuentes.add(f); }
}
const dupFuente = fuentes.map((f) => f.id).filter((id, i, a) => a.indexOf(id) !== i);
if (dupFuente.length) err(`fuentes.json: duplicate IDs ${dupFuente.join(', ')}`);

const ids = new Map();
const aliases = new Map();
const all = [];
for (const file of fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && !META[f])) {
  const doc = read(file);
  check(validateItems, file, doc);
  const cat = CAT.get(doc.categoria);
  if (!cat) { err(`${file}: unknown category "${doc.categoria}"`); continue; }
  if (cat.archivo !== file) err(`${file}: category ${cat.id} declares the file ${cat.archivo}`);
  const grupos = doc.grupos ? new Set(doc.grupos.map((g) => g.id)) : null;
  for (const it of doc.items || []) {
    const where = `${file} → ${it.id}`;
    if (ids.has(it.id)) err(`${where}: duplicate ID (also in ${ids.get(it.id)})`);
    ids.set(it.id, file);
    if (!it.id.startsWith(cat.prefijo)) err(`${where}: the ID must start with "${cat.prefijo}"`);
    if (it.region !== 'global' && !REG.has(it.region)) err(`${where}: unknown region "${it.region}"`);
    if (!it.fuentes?.length) err(`${where}: no source`);
    for (const f of it.fuentes || []) {
      const src = FUENTE.get(f);
      if (!src) err(`${where}: unknown source "${f}"`);
      else if (!/^https:\/\//.test(src.url)) err(`${where}: source ${f} has no https URL`);
      usedFuentes.add(f);
    }
    if (it.pos) {
      const { x, y } = it.pos;
      if (!(x >= 0 && x <= 1000 && y >= 0 && y <= 1000)) err(`${where}: coordinates outside the map (${x}, ${y})`);
      if (it.region === 'global') err(`${where}: has a map point but region "global"`);
    }
    for (const l of it.lugares || []) {
      if (!LUGAR.has(l.id)) err(`${where}: unknown fishing spot "${l.id}"`);
      for (const f of l.fuentes) if (!FUENTE.has(f)) err(`${where}: unknown source "${f}" in ${l.id}`);
    }
    if (it.lugares && LUGAR.get(it.lugares[0].id)?.region !== it.region) err(`${where}: the region is not that of its best fishing spot`);
    if (grupos && it.grupo && !grupos.has(it.grupo)) err(`${where}: unknown group "${it.grupo}"`);
    if (!it.nombre_en && !it.nombre_es) err(`${where}: no name`);
    if (!it.pasos?.length && it.cat !== 'trofeo') warn(`${where}: no steps`);
    for (const a of it.alias || []) {
      if (aliases.has(a)) err(`${where}: duplicate alias ${a}`);
      aliases.set(a, it.id);
    }
    if (/en tu caso|tu primera partida/i.test(JSON.stringify(it))) err(`${where}: contains a personal phrase ("En tu caso…")`);
    all.push({ ...it, _file: file, _cat: cat.id });
  }
}
for (const [a, id] of aliases) if (ids.has(a)) err(`Alias ${a} (of ${id}) clashes with an existing ID`);
for (const it of [...all, ...[...LUGAR.values()].map((l) => ({ ...l, _file: 'lugares-pesca.json' }))]) {
  if (it.campamento) {
    const f = ids.get(it.campamento);
    if (!f) err(`${it._file} → ${it.id}: unknown camp "${it.campamento}"`);
    else if (f !== 'campamentos.json') err(`${it._file} → ${it.id}: "${it.campamento}" is not a camp`);
  }
  for (const r of it.relacion || []) if (!ids.has(r)) err(`${it._file} → ${it.id}: unknown relation "${r}"`);
}
// Outfit chains (base → NG+ → NG++): the earlier one exists, is an outfit of an earlier tier, and there are no loops.
{
  const BY = new Map(all.map((it) => [it.id, it]));
  const nivel = (it) => ({ cualquiera: 1, primera: 1, ngp: 2, ngpp: 3, ng3: 4 })[it.requisitos?.partida || 'cualquiera'] || 1;
  const hijos = new Map();
  for (const it of all) {
    if (it.mismo_lugar && !it.variante_de) err(`${it._file} → ${it.id}: mismo_lugar without variante_de`);
    if (!it.variante_de) continue;
    const p = BY.get(it.variante_de);
    if (!p) { err(`${it._file} → ${it.id}: unknown variante_de "${it.variante_de}"`); continue; }
    if (p._cat !== it._cat) err(`${it._file} → ${it.id}: variante_de "${p.id}" is another category`);
    if (nivel(p) >= nivel(it)) err(`${it._file} → ${it.id}: variante_de "${p.id}" isn't from an earlier playthrough`);
    if (hijos.has(p.id)) err(`${it._file} → ${it.id}: "${p.id}" already has a variant (${hijos.get(p.id)})`);
    hijos.set(p.id, it.id);
  }
}
if (fs.existsSync(path.join(DATA, 'mecanicas.json'))) {
  for (const s of read('mecanicas.json').secciones) for (const f of s.fuentes) {
    if (!FUENTE.has(f)) err(`mecanicas.json → ${s.id}: unknown source "${f}"`);
    usedFuentes.add(f);
  }
}
for (const f of fuentes) if (!usedFuentes.has(f.id)) warn(`fuentes.json: source ${f.id} is not used`);

// English: every text in data/ and in the maps must be in the dictionary, even if it is the same in both languages.
const en = read('i18n/en.json');
const usados = new Set(['ruta', 'esquema no oficial', 'esquema aproximado, no oficial']); // written by scripts/maps.mjs
for (const file of fs.readdirSync(DATA).filter((f) => f.endsWith('.json'))) mapTexts(read(file), (s) => { usados.add(s); return s; });
const SPEC = path.join(ROOT, 'maps', 'spec');
for (const f of fs.readdirSync(SPEC)) {
  const spec = JSON.parse(fs.readFileSync(path.join(SPEC, f), 'utf8'));
  for (const s of spec.titulo.split(' · ')) usados.add(s);
  for (const x of spec.formas || []) if (x.etiqueta && !/^[A-Z][a-z]+( [A-Z][a-z]+)*$/.test(x.etiqueta)) usados.add(x.etiqueta); // in-game names stay as they are
}
for (const s of usados) if (!en[s]) err(`i18n/en.json: missing translation of "${s}"`);
for (const s of Object.keys(en)) if (!usados.has(s)) err(`i18n/en.json: nothing uses "${s}" any more`);

const conPos = all.filter((i) => i.pos || i.lugares).length;
const verif = all.filter((i) => i.verificado).length;
console.log(`Items: ${all.length} · with location: ${conPos} · verified: ${verif} · aliases: ${aliases.size} · sources: ${fuentes.length} · texts in English: ${Object.keys(en).length}`);
if (warnings.length) console.log(`Warnings (${warnings.length}):\n  ` + warnings.slice(0, 30).join('\n  ') + (warnings.length > 30 ? `\n  … and ${warnings.length - 30} more` : ''));
if (errors.length) {
  console.error(`\nErrors (${errors.length}):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('Data is valid.');
