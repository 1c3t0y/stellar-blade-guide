// Construye el catálogo a partir de los JSON de data/. Es puro: no depende de Vite ni del DOM,
// para poder usarlo en el navegador, en los scripts de Node y en las pruebas.
import { plain } from './slug.js';

export const PARTIDAS = ['ng', 'ngp', 'ngpp', 'ng3'];

/**
 * @param {Record<string, any>} files  nombre de archivo -> contenido JSON
 */
export function buildCatalog(files) {
  const get = (name) => {
    const key = Object.keys(files).find((k) => k.endsWith('/' + name) || k === name);
    return key ? files[key] : null;
  };
  const regiones = get('regiones.json').regiones;
  const categorias = get('categorias.json').categorias;
  const fuentes = get('fuentes.json').fuentes;
  const mecanicas = get('mecanicas.json') || null;
  const lugares = get('lugares-pesca.json')?.lugares || [];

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
    if (!cat) throw new Error(`Categoría desconocida en ${name}: ${doc.categoria}`);
    if (doc.grupos) GRUPOS.set(doc.categoria, doc.grupos);
    for (const raw of doc.items) {
      const it = { ...raw, cat: doc.categoria };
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
    /** ¿Se consigue en esta región? Un pez cuenta en todas las regiones donde se pesca. */
    inRegion(it, regionId) {
      if (it.region === regionId) return true;
      return (it.lugares || []).some((l) => LUGAR.get(l.id)?.region === regionId);
    },
    /** Los peces de un lugar de pesca, primero los que más guías respaldan ahí. */
    pecesEn(lugarId) {
      const n = (it) => it.lugares.find((l) => l.id === lugarId).fuentes.length;
      return items.filter((i) => i.lugares?.some((l) => l.id === lugarId)).sort((a, b) => n(b) - n(a));
    },
    /** Resuelve un ID actual o un alias viejo. */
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

/** Nombre para mostrar: inglés como en el juego, con el español al lado si existe y es distinto. */
export function displayName(it) {
  const en = it.nombre_en || it.nombre_es || it.id;
  const es = it.nombre_es && it.nombre_es !== en ? it.nombre_es : '';
  return { en, es };
}

/** ¿El objeto existe en una partida de este tipo? */
export function availableIn(it, partida) {
  const req = it.requisitos?.partida || 'cualquiera';
  const idx = (p) => ['ng', 'ngp', 'ngpp', 'ng3'].indexOf(p);
  if (req === 'cualquiera') return true;
  if (req === 'primera') return true;
  return idx(partida) >= idx(req);
}
