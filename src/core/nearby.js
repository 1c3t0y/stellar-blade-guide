// "Cerca de mí": lo pendiente ordenado por distancia sobre el esquema de la región.
// Coordenadas del esquema: cuadrícula de 1000 x 1000, origen arriba a la izquierda, norte arriba.

export function effectivePos(it, overrides, catalog) {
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

const DIRS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];

export function direction(from, to) {
  const dx = to.x - from.x;
  const dy = from.y - to.y; // y del esquema crece hacia el sur
  if (Math.hypot(dx, dy) < 15) return 'aquí';
  const ang = (Math.atan2(dx, dy) * 180) / Math.PI; // 0 = norte, 90 = este
  return DIRS[Math.round(((ang + 360) % 360) / 45) % 8];
}

export function distanceLabel(d) {
  if (d < 25) return 'aquí mismo';
  if (d < 80) return 'muy cerca';
  if (d < 200) return 'cerca';
  if (d < 400) return 'a media distancia';
  return 'lejos';
}

/**
 * @param {object} opts
 * @param {string} opts.region
 * @param {{x:number,y:number}} [opts.origen]
 * @param {string} [opts.campamento]  ID de campamento como origen
 * @param {string[]} [opts.categorias]
 * @param {boolean} [opts.incluirHechos]
 * @param {(it:any)=>boolean} [opts.visible]  filtro extra (spoilers, partida)
 * @param {number} [opts.limite]
 */
export function nearby(catalog, progress, opts) {
  const { region, categorias, incluirHechos = false, visible, limite = 60, overrides } = opts;
  let origen = opts.origen;
  if (!origen && opts.campamento) {
    const c = catalog.BY_ID.get(opts.campamento);
    if (c) origen = effectivePos(c, overrides, catalog);
  }
  if (!origen) throw new Error('Falta el punto de partida: toca el mapa o elige un campamento.');
  const out = [];
  for (const it of catalog.items) {
    if (it.region !== region) continue;
    if (categorias && categorias.length && !categorias.includes(it.cat)) continue;
    if (!incluirHechos && progress.isDone(it.id)) continue;
    if (visible && !visible(it)) continue;
    const pos = effectivePos(it, overrides, catalog);
    if (!pos) continue;
    const d = Math.hypot(pos.x - origen.x, pos.y - origen.y);
    out.push({ it, pos, d: Math.round(d), dir: direction(origen, pos) });
  }
  out.sort((a, b) => a.d - b.d || a.it.id.localeCompare(b.it.id));
  return { origen, items: out.slice(0, limite), total: out.length };
}

/** El campamento más cercano a un punto (para describir dónde está el jugador). */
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
