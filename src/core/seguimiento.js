// Tracking profiles: what a playthrough follows. Each playthrough picks exactly one. The guide brings three
// (everything, platinum, all outfits, the Banco de datos de EVE) and the player can make their own, with a name, a description and the
// categories it includes. Pure: no DOM, no storage.
import { t } from '../i18n/index.js';

// Platinum: the trophies and every category a trophy asks for (Can Collector, Meticulous Explorer, Naytiba
// Researcher, Box Hunter, Records Collector, Lonely Fisherman, Nano Suit Collector, the "Perfect ..." upgrades and
// the side quests of the story trophies). Requests, photos, Stellar Tears, drone modules, gear and Boss Challenge
// aren't needed.
export const PREDEFINIDOS = [
  { id: 'todo', cats: null },
  { id: 'platino', cats: ['trofeo', 'lata', 'campamento', 'naytiba', 'caja', 'memory-stick', 'documento', 'contrasena', 'pez', 'traje', 'exospina', 'nucleo', 'modulo-tumbler', 'body-core', 'beta-core', 'mision'] },
  { id: 'trajes', cats: ['traje'] },
  // What the "Banco de datos de EVE" (the tracker this guide grew out of) followed.
  { id: 'eve', cats: ['trofeo', 'traje', 'lata', 'lagrima', 'foto', 'pez'] },
];
const PRE = new Map(PREDEFINIDOS.map((p) => [p.id, p]));
export const esPredefinido = (id) => PRE.has(id);

export const MAX_NOMBRE = 40;
export const MAX_DESC = 200;
export const MAX_PROPIOS = 30;

/** A clean list of category IDs (strings, no repeats). */
export function limpiarCats(v) {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((c) => typeof c === 'string' && c.length > 0 && c.length < 40))].slice(0, 60);
}

/** The player's own profiles, cleaned: an ID starting with "u-", a name, an optional description and at least one category. */
export function limpiarPropios(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const s of v) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !/^u-[\w-]{1,40}$/.test(s.id) || out.some((x) => x.id === s.id)) continue;
    const nombre = typeof s.nombre === 'string' ? s.nombre.trim().slice(0, MAX_NOMBRE) : '';
    const cats = limpiarCats(s.cats);
    if (!nombre || !cats.length) continue;
    out.push({ id: s.id, nombre, descripcion: typeof s.descripcion === 'string' ? s.descripcion.trim().slice(0, MAX_DESC) : '', cats });
  }
  return out.slice(0, MAX_PROPIOS);
}

/** A built-in profile with its name and description in the interface language. */
function predefinido(p) {
  return { id: p.id, nombre: t('seguir.atajo.' + p.id), descripcion: t(`seguir.atajo.${p.id}.ayuda`), cats: p.cats, propio: false };
}

/** Every profile: the guide's, then the player's own. */
export function todosLosPerfiles(propios) {
  return [...PREDEFINIDOS.map(predefinido), ...limpiarPropios(propios).map((s) => ({ ...s, propio: true }))];
}

/** The profile with that ID; anything unknown (or nothing) is "everything". */
export function resolver(id, propios) {
  if (PRE.has(id)) return predefinido(PRE.get(id));
  const s = (propios || []).find((x) => x.id === id);
  return s ? { ...s, propio: true } : predefinido(PRE.get('todo'));
}

/** Matches a list of categories (the old format: a playthrough kept categories, not a profile) to a built-in profile. */
export function predefinidoIgual(cats) {
  const set = new Set(cats);
  return PREDEFINIDOS.find((p) => p.cats && p.cats.length === set.size && p.cats.every((c) => set.has(c)))?.id || null;
}

/** The categories that have items, in the catalog's order. */
export function categoriasConItems(catalog) {
  return catalog.categorias.filter((c) => catalog.items.some((i) => i.cat === c.id)).map((c) => c.id);
}

/** "Trofeos, Latas, Campamentos…" in the catalog's order. */
export function nombresCats(cats, catalog) {
  if (cats == null) return t('seguir.todas');
  return catalog.categorias.filter((c) => cats.includes(c.id)).map((c) => c.nombre).join(', ');
}

/** For Claude: the profile's name and, if it doesn't follow everything, what it includes. */
export function describirParaClaude(perfil, catalog) {
  return perfil.cats == null ? perfil.nombre : `${perfil.nombre} (${nombresCats(perfil.cats, catalog)})`;
}
