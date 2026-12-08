// Builds the catalog from the JSON files in data/. It is pure: it depends on neither Vite nor the DOM,
// so it can be used in the browser, in the Node scripts and in the tests.
import { plain } from './slug.js';

export const PARTIDAS = ['ng', 'ngp', 'ngpp', 'ng3'];

// Fields of data/*.json with text for the player, written in Spanish. data/i18n/<lang>.json translates them.
const TEXTO = new Set(['pasos', 'notas', 'puntos', 'perdible', 'discrepancia', 'premio', 'descripcion', 'nota', 'resumen', 'zona',
  'otros', 'como', 'habilidad', 'titulo', 'carnada', 'mision', 'singular', 'nombre', 'etiqueta', 'tipo']);

/** Copy of a JSON document with `fn` applied to every text field. */
export function mapTexts(doc, fn, key) {
  if (Array.isArray(doc)) return doc.map((x) => mapTexts(x, fn, key));
  if (doc && typeof doc === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(doc)) {
      if (k === 'tipo' && typeof v === 'string') { out.tipo = v; out.tipo_txt = fn(v); } // `tipo` is also a style class
      else out[k] = mapTexts(v, fn, k);
    }
    return out;
  }
  return typeof doc === 'string' && TEXTO.has(key) ? fn(doc) : doc;
}

/**
 * @param {Record<string, any>} raw  file name -> JSON content
 * @param {Record<string, string>} [dict]  Spanish -> another language (data/i18n/en.json). Without it, Spanish.
 *
 * Every item and fishing spot gets `nombre` (the name to show) and items also `nombre2` (the second line, or '').
 * In Spanish: the English name, as in the game, with the Spanish one below (trophies the other way round).
 * In another language: only the English name.
 */
export function buildCatalog(raw, dict) {
  const files = {};
  for (const [name, doc] of Object.entries(raw)) files[name] = mapTexts(doc, dict ? (s) => dict[s] ?? s : (s) => s);
  const get = (name) => {
    const key = Object.keys(files).find((k) => k.endsWith('/' + name) || k === name);
    return key ? files[key] : null;
  };
  const regiones = get('regiones.json').regiones;
  const categorias = get('categorias.json').categorias;
  const fuentes = get('fuentes.json').fuentes;
  const mecanicas = get('mecanicas.json') || null;
  const lugares = (get('lugares-pesca.json')?.lugares || []).map((l) => ({ ...l, nombre: dict ? l.nombre_en : l.nombre_es }));

  const REG = new Map(regiones.map((r) => [r.id, r]));
  const CAT = new Map(categorias.map((c) => [c.id, c]));
  const FUENTE = new Map(fuentes.map((f) => [f.id, f]));
  const LUGAR = new Map(lugares.map((l) => [l.id, l]));
  const GRUPOS = new Map();
  const items = [];
  const BY_ID = new Map();
  const ALIAS = new Map();

  for (const [name, doc] of Object.entries(files)) {
    if (!doc || typeof doc !== 'object' || !doc.categoria || !Array.isArray(doc.items)) continue;
    const cat = CAT.get(doc.categoria);
    if (!cat) throw new Error(`Unknown category in ${name}: ${doc.categoria}`);
    if (doc.grupos) GRUPOS.set(doc.categoria, doc.grupos);
    for (const raw of doc.items) {
      const it = { ...raw, cat: doc.categoria };
      const en = it.nombre_en || it.nombre_es || it.id;
      const es = it.nombre_es || en;
      [it.nombre, it.nombre2] = dict ? [en, ''] : it.cat === 'trofeo' ? [es, en] : [en, es];
      if (it.nombre2 === it.nombre) it.nombre2 = '';
      if (it.pos && !it.pos.precision) it.pos = { ...it.pos, precision: 'aprox' };
      it._q = plain([it.id, it.nombre_en, it.nombre_es, it.nombre_es_latam, it.codigo, it.zona,
        (it.pasos || []).join(' '), it.contrasena, it.premio, it.carnada,
        ...(it.lugares || []).flatMap((l) => [LUGAR.get(l.id)?.nombre_en, LUGAR.get(l.id)?.nombre_es])].filter(Boolean).join(' '));
      items.push(it);
      BY_ID.set(it.id, it);
      for (const a of it.alias || []) ALIAS.set(a, it.id);
    }
  }

  const orden = (r) => (REG.get(r)?.orden ?? 0);
  items.sort((a, b) => (CAT.get(a.cat).prioridad - CAT.get(b.cat).prioridad) || (orden(a.region) - orden(b.region)) || ((a.num ?? 0) - (b.num ?? 0)));

  return {
    regiones, categorias, fuentes, mecanicas, items, lugares,
    REG, CAT, FUENTE, LUGAR, GRUPOS, BY_ID, ALIAS,
    /** Can it be obtained in this region? A fish counts in every region where it can be caught. */
    inRegion(it, regionId) {
      if (it.region === regionId) return true;
      return (it.lugares || []).some((l) => LUGAR.get(l.id)?.region === regionId);
    },
    /** The fish at a fishing spot, starting with those most guides back there. */
    pecesEn(lugarId) {
      const n = (it) => it.lugares.find((l) => l.id === lugarId).fuentes.length;
      return items.filter((i) => i.lugares?.some((l) => l.id === lugarId)).sort((a, b) => n(b) - n(a));
    },
    /** Resolves a current ID or an old alias. */
    resolve(id) {
      if (BY_ID.has(id)) return id;
      if (ALIAS.has(id)) return ALIAS.get(id);
      return null;
    },
    camps(regionId) {
      return items.filter((i) => i.cat === 'campamento' && (!regionId || i.region === regionId));
    },
  };
}

/** Name on one line: "Black Wave (Ola negra)". Trophies only use their main name. */
export function fullName(it) {
  return it.nombre2 && it.cat !== 'trofeo' ? `${it.nombre} (${it.nombre2})` : it.nombre;
}

/** Does the item exist in a playthrough of this type? */
export function availableIn(it, partida) {
  const req = it.requisitos?.partida || 'cualquiera';
  const idx = (p) => ['ng', 'ngp', 'ngpp', 'ng3'].indexOf(p);
  if (req === 'cualquiera') return true;
  if (req === 'primera') return true;
  return idx(partida) >= idx(req);
}
