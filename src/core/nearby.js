// "Near me": pending items sorted by distance on the region's schematic.
// Schematic coordinates: 1000 x 1000 grid, origin at the top left, north up.
import { t } from '../i18n/index.js';

/**
 * An item's point on the schematic. Fish have no point of their own: they use their fishing spot in the
 * requested region or, if none is requested, the best spot.
 */
export function effectivePos(it, overrides, catalog, region) {
  if (it.lugares && catalog) {
    const ls = it.lugares.map((l) => catalog.LUGAR.get(l.id)).filter(Boolean);
    const l = region ? ls.find((x) => x.region === region) : ls[0];
    if (!l) return null;
    const m = overrides?.[l.id];
    return { x: (m || l.pos).x, y: (m || l.pos).y, precision: l.pos.precision, corregido: !!m, lugar: l.id, region: l.region };
  }
  const o = overrides && overrides[it.id];
  if (o) return { x: o.x, y: o.y, precision: it.pos?.precision || 'aprox', corregido: true };
  if (it.pos) return { ...it.pos, corregido: false };
  if (it.campamento && catalog) {
    const c = catalog.BY_ID.get(it.campamento);
    const cp = c && (overrides?.[c.id] || c.pos);
    if (cp) return { x: cp.x, y: cp.y, precision: 'aprox', corregido: false, viaCampamento: true };
  }
  return null;
}

const DIRS = ['n', 'ne', 'e', 'se', 's', 'so', 'o', 'no'];

/** Compass code from one point to another, or 'aqui' (here) if they are together. */
export function direction(from, to) {
  const dx = to.x - from.x;
  const dy = from.y - to.y; // the schematic's y grows southward
  if (Math.hypot(dx, dy) < 15) return 'aqui';
  const ang = (Math.atan2(dx, dy) * 180) / Math.PI; // 0 = north, 90 = east
  return DIRS[Math.round(((ang + 360) % 360) / 45) % 8];
}

/** "al norte", "aquí"... */
export function directionLabel(dir) { return t('dir.' + dir); }

export function distanceLabel(d) {
  if (d < 25) return t('dist.aqui');
  if (d < 80) return t('dist.muycerca');
  if (d < 200) return t('dist.cerca');
  if (d < 400) return t('dist.media');
  return t('dist.lejos');
}

/**
 * @param {object} opts
 * @param {string} opts.region
 * @param {{x:number,y:number}} [opts.origen]
 * @param {string} [opts.campamento]  camp ID used as the origin
 * @param {string[]} [opts.categorias]
 * @param {boolean} [opts.incluirHechos]
 * @param {(it:any)=>boolean} [opts.visible]  extra filter (spoilers, playthrough)
 * @param {number} [opts.limite]
 */
export function nearby(catalog, progress, opts) {
  const { region, categorias, incluirHechos = false, visible, limite = 60, overrides } = opts;
  let origen = opts.origen;
  if (!origen && opts.campamento) {
    const c = catalog.BY_ID.get(opts.campamento);
    if (c) origen = effectivePos(c, overrides, catalog);
  }
  if (!origen) throw new Error('No starting point: needs a map point or a camp.');
  const out = [];
  for (const it of catalog.items) {
    if (!catalog.inRegion(it, region)) continue;
    if (categorias && categorias.length && !categorias.includes(it.cat)) continue;
    if (!incluirHechos && progress.isDone(it.id)) continue;
    if (progress.saleAhora && !progress.saleAhora(it)) continue; // an outfit that isn't yours to take in this playthrough
    if (visible && !visible(it)) continue;
    const dist = (p) => Math.hypot(p.x - origen.x, p.y - origen.y);
    // A fish can have two spots in the same region: the closest one counts.
    const pos = it.lugares
      ? it.lugares.filter((l) => catalog.LUGAR.get(l.id)?.region === region)
        .map((l) => effectivePos({ lugares: [l] }, overrides, catalog)).sort((a, b) => dist(a) - dist(b))[0]
      : effectivePos(it, overrides, catalog);
    if (!pos) continue;
    const d = dist(pos);
    out.push({ it, pos, d: Math.round(d), dir: direction(origen, pos) });
  }
  out.sort((a, b) => a.d - b.d || a.it.id.localeCompare(b.it.id));
  return { origen, items: out.slice(0, limite), total: out.length };
}

/** The camp closest to a point (to describe where the player is). */
export function nearestCamp(catalog, region, p, overrides) {
  let best = null;
  for (const c of catalog.camps(region)) {
    const pos = effectivePos(c, overrides, catalog);
    if (!pos) continue;
    const d = Math.hypot(pos.x - p.x, pos.y - p.y);
    if (!best || d < best.d) best = { c, d };
  }
  return best;
}
