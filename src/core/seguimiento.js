// What the player tracks in a playthrough: a set of categories (null = everything). Shortcuts group categories.
import { t } from '../i18n/index.js';

// Platinum: the trophies and every category a trophy asks for (Can Collector, Meticulous Explorer, Naytiba
// Researcher, Box Hunter, Records Collector, Lonely Fisherman, Nano Suit Collector, the "Perfect ..." upgrades and
// the side quests of the story trophies). Requests, photos, Stellar Tears, drone modules, gear and Boss Challenge
// aren't needed.
export const ATAJOS = [
  { id: 'platino', cats: ['trofeo', 'lata', 'campamento', 'naytiba', 'caja', 'memory-stick', 'documento', 'contrasena', 'pez', 'traje', 'exospina', 'nucleo', 'modulo-tumbler', 'body-core', 'beta-core', 'mision'] },
  { id: 'trajes', cats: ['traje'] },
];

/** The categories that have items, in the catalog's order. */
export function categoriasConItems(catalog) {
  return catalog.categorias.filter((c) => catalog.items.some((i) => i.cat === c.id)).map((c) => c.id);
}

/** Normalizes a selection: null when it covers every category; never empty. */
export function normalizar(cats, todas) {
  if (cats == null) return null;
  const set = new Set(cats.filter((c) => todas.includes(c)));
  if (!set.size) return null;
  return todas.every((c) => set.has(c)) ? null : todas.filter((c) => set.has(c));
}

/**
 * Pressing a shortcut. From "everything", it narrows to that shortcut; if it's already fully included, it takes it
 * out; otherwise it adds it. 'todo' goes back to everything.
 * @returns {string[]|null|false} the new selection, or false if it would leave nothing.
 */
export function pulsarAtajo(actual, id, todas) {
  if (id === 'todo') return null;
  const at = ATAJOS.find((a) => a.id === id);
  if (!at) return actual;
  const cats = at.cats.filter((c) => todas.includes(c));
  if (actual == null) return normalizar(cats, todas);
  const set = new Set(actual);
  if (cats.every((c) => set.has(c))) {
    for (const c of cats) set.delete(c);
    return set.size ? normalizar([...set], todas) : false;
  }
  return normalizar([...set, ...cats], todas);
}

/** Checking or unchecking one category. @returns {string[]|null|false} false if it would leave nothing. */
export function cambiarCategoria(actual, cat, si, todas) {
  const set = new Set(actual == null ? todas : actual);
  if (si) set.add(cat); else set.delete(cat);
  return set.size ? normalizar([...set], todas) : false;
}

/** Is the shortcut fully included in the selection? */
export function atajoActivo(actual, id, todas) {
  if (id === 'todo') return actual == null;
  const at = ATAJOS.find((a) => a.id === id);
  return actual != null && !!at && at.cats.filter((c) => todas.includes(c)).every((c) => actual.includes(c));
}

/** The selection in words: shortcuts first, then the loose categories ("Platino + Trajes + Body Cores"). */
export function describir(actual, catalog) {
  if (actual == null) return t('seguir.todo');
  const resto = new Set(actual);
  const partes = [];
  for (const a of ATAJOS) {
    const cats = a.cats.filter((c) => catalog.CAT.has(c));
    if (cats.length && cats.every((c) => resto.has(c))) {
      partes.push(t('seguir.atajo.' + a.id));
      for (const c of cats) resto.delete(c);
    }
  }
  for (const c of catalog.categorias) if (resto.has(c.id)) partes.push(c.nombre);
  return partes.join(' + ');
}
