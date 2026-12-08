// Loads every data/*.json at build time (they end up embedded in the JS) and builds the catalog.
import { buildCatalog } from './core/catalog.js';

const files = import.meta.glob('../data/*.json', { eager: true, import: 'default' });
export const catalog = buildCatalog(files);

const svgs = import.meta.glob('../maps/*.svg', { eager: true, query: '?raw', import: 'default' });
/** A region's schematic SVG as text, or null if it doesn't exist yet. */
export function mapSvg(regionId) {
  const key = Object.keys(svgs).find((k) => k.endsWith('/' + regionId + '.svg'));
  return key ? svgs[key] : null;
}
