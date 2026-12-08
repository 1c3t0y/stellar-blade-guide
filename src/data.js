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
