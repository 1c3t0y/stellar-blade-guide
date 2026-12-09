// Loads every data/*.json at build time (they end up embedded in the JS) and builds the catalog.
import { buildCatalog } from './core/catalog.js';
import { lang } from './i18n/index.js';
import EN from '../data/i18n/en.json';

const files = import.meta.glob('../data/*.json', { eager: true, import: 'default' });
const DICT = { en: EN };
export const catalog = {};
/** (Re)builds the catalog in the current language, in the same object everyone already holds. */
export function localizeCatalog() { Object.assign(catalog, buildCatalog(files, DICT[lang()])); }
localizeCatalog();

const specs = import.meta.glob('../maps/spec/*.json', { eager: true, import: 'default' });
/** Named places drawn on an open region's schematic (shops, towers...), to align the player's image. */
export function landmarks(regionId) {
  if (catalog.REG.get(regionId)?.tipo !== 'abierta') return [];
  const spec = Object.values(specs).find((s) => s.region === regionId);
  return (spec?.referencias || []).map((r) => ({ id: 'ref:' + r.en, nombre: r.es && lang() === 'es' ? `${r.en} (${r.es})` : r.en, pos: { x: r.x, y: r.y } }));
}

/** The rectangle of the schematic that a full screenshot of the in-game map covers (the whole schematic if unknown). */
export function mapArea(regionId) {
  return Object.values(specs).find((s) => s.region === regionId)?.area || { x0: 0, y0: 0, x1: 1000, y1: 1000 };
}

const svgs = import.meta.glob('../maps/*.svg', { eager: true, query: '?raw', import: 'default' });
/** A region's schematic SVG as text, or null if it doesn't exist yet. */
export function mapSvg(regionId) {
  const key = Object.keys(svgs).find((k) => k.endsWith('/' + regionId + '.svg'));
  if (!key) return null;
  const dict = DICT[lang()];
  if (!dict) return svgs[key];
  return svgs[key].replace(/<text class="es"[^>]*>[^<]*<\/text>/g, '')
    .replace(/>([^<>]+)</g, (_, s) => '>' + s.split(' · ').map((x) => dict[x] ?? x).join(' · ') + '<');
}
