// Carga todos los data/*.json en el build (quedan embebidos en el JS) y arma el catálogo.
import { buildCatalog } from './core/catalog.js';

const files = import.meta.glob('../data/*.json', { eager: true, import: 'default' });
export const catalog = buildCatalog(files);

const svgs = import.meta.glob('../maps/*.svg', { eager: true, query: '?raw', import: 'default' });
/** SVG del esquema de una región, como texto, o null si todavía no existe. */
export function mapSvg(regionId) {
  const key = Object.keys(svgs).find((k) => k.endsWith('/' + regionId + '.svg'));
  return key ? svgs[key] : null;
}
