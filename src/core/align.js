// Alignment between the region's schematic and an image loaded by the player (for example, a screenshot of the
// in-game map). The player places a few known spots on the image; from those pairs, every other point is estimated.
// Schematic: 1000 x 1000 grid. Image: its longest side measures 1000, origin at the top left.
// Until the player places a few spots, the schematic is stretched over the map's area (the frame): over the whole
// image or over the rectangle they marked. It's only a rough start; each placed spot corrects its neighbors, and
// the frame counts less with each one until, with enough spots, only they count.

export const MIN_PARES = 3;
export const PARES_IDEAL = 6;

// How far (schematic units) a placed spot's own correction reaches; beyond that, the overall fit rules.
const ALCANCE = 250;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const peso = (p) => p.w ?? 1;
const mean = (ps, ws = ps.map(() => 1)) => {
  const W = ws.reduce((s, w) => s + w, 0);
  return { x: ps.reduce((s, p, i) => s + ws[i] * p.x, 0) / W, y: ps.reduce((s, p, i) => s + ws[i] * p.y, 0) / W };
};

/** Linear part [a b; c d] that best takes the schematic to the image (least squares), or null if it can't be known. */
function linear(de, dm, ws) {
  let xx = 0, xy = 0, yy = 0, ux = 0, uy = 0, vx = 0, vy = 0;
  de.forEach((e, i) => {
    const m = dm[i];
    const w = ws[i];
    xx += w * e.x * e.x; xy += w * e.x * e.y; yy += w * e.y * e.y;
    ux += w * m.x * e.x; uy += w * m.x * e.y; vx += w * m.y * e.x; vy += w * m.y * e.y;
  });
  const total = xx + yy;
  if (total < 1) return null;
  // Full stretch in each direction: only with 4+ spots that aren't almost in a line, and if it doesn't come out
  // mirrored or squashed (a sign that the schematic and the image disagree).
  const det = xx * yy - xy * xy;
  if (de.length >= 4 && det > 0.02 * total * total) {
    const A = [(ux * yy - uy * xy) / det, (uy * xx - ux * xy) / det, (vx * yy - vy * xy) / det, (vy * xx - vx * xy) / det];
    const d = A[0] * A[3] - A[1] * A[2];
    const n = A.reduce((s, v) => s + v * v, 0);
    if (d > 0 && n / d < 4) return A;
  }
  // Otherwise: move, rotate and scale.
  const c = (ux + vy) / total;
  const s = (vx - uy) / total;
  return c * c + s * s > 1e-4 ? [c, -s, s, c] : null;
}

/**
 * @param {{e:{x:number,y:number}, m:{x:number,y:number}, w?:number, fijo?:boolean}[]} pares  e = on the schematic,
 *   m = on the image, w = weight in the overall fit (1), fijo = false if it doesn't have to end up exactly there
 * @returns {null | {to:(p)=>{x,y}, from:(q)=>{x,y}}}  schematic → image and back. null if there isn't enough to go on.
 */
export function fitAlign(pares) {
  if (pares.length < MIN_PARES) return null;
  const ws = pares.map(peso);
  const ce = mean(pares.map((p) => p.e), ws);
  const cm = mean(pares.map((p) => p.m), ws);
  const A = linear(pares.map(({ e }) => ({ x: e.x - ce.x, y: e.y - ce.y })), pares.map(({ m }) => ({ x: m.x - cm.x, y: m.y - cm.y })), ws);
  if (!A) return null;
  const det = A[0] * A[3] - A[1] * A[2];
  const base = (p) => ({ x: cm.x + A[0] * (p.x - ce.x) + A[1] * (p.y - ce.y), y: cm.y + A[2] * (p.x - ce.x) + A[3] * (p.y - ce.y) });
  const undo = (dx, dy) => ({ x: (A[3] * dx - A[1] * dy) / det, y: (A[0] * dy - A[2] * dx) / det });
  // What the general fit misses at each placed spot. Neighbors inherit it, more the closer they are, so the
  // placed spots end up exactly where the player put them; far from all of them, it fades out.
  const resto = pares.filter((p) => p.fijo !== false).map(({ e, m }) => { const b = base(e); return { e, x: m.x - b.x, y: m.y - b.y }; });
  const to = (p) => {
    let w = 1 / ALCANCE ** 3, x = 0, y = 0;
    for (const r of resto) {
      const k = 1 / Math.max(dist(p, r.e), 0.01) ** 3;
      w += k; x += k * r.x; y += k * r.y;
    }
    const b = base(p);
    return { x: b.x + x / w, y: b.y + y / w };
  };
  const from = (q) => {
    const o = undo(q.x - cm.x, q.y - cm.y);
    let p = { x: ce.x + o.x, y: ce.y + o.y };
    let best = p;
    let err = Infinity;
    for (let i = 0; i < 60 && err > 0.2; i++) {
      const r = to(p);
      const d = dist(r, q);
      if (d < err) { err = d; best = p; }
      const s = undo(q.x - r.x, q.y - r.y);
      p = { x: p.x + s.x * 0.7, y: p.y + s.y * 0.7 };
    }
    return best;
  };
  return { to, from };
}

/** Whole schematic: the part of it a full screenshot of the map covers, unless the region says otherwise. */
export const AREA_TODO = { x0: 0, y0: 0, x1: 1000, y1: 1000 };

/** The corners of the schematic's map area on the frame: what's known before any spot is placed. */
export function framePairs(marco, area = AREA_TODO) {
  const { x0, y0, x1, y1 } = marco;
  const a = area;
  return [[a.x0, a.y0, x0, y0], [a.x1, a.y0, x1, y0], [a.x0, a.y1, x0, y1], [a.x1, a.y1, x1, y1]].map(([ex, ey, mx, my]) => ({ e: { x: ex, y: ey }, m: { x: mx, y: my } }));
}

/** Schematic ↔ image from the frame and the placed spots. The frame counts less with each spot; from PARES_IDEAL on, not at all. */
export function alignWith(marco, puestos, area = AREA_TODO) {
  const w = Math.max(0, 1 - puestos.length / PARES_IDEAL);
  const marcoPares = w ? framePairs(marco, area).map((p) => ({ ...p, w, fijo: false })) : [];
  return fitAlign([...marcoPares, ...puestos]) || fitAlign(framePairs(marco, area));
}

/** Sorts the spots so that the first ones cover the whole region: each one is the farthest from those before it. */
export function spread(lugares) {
  const rest = [...lugares];
  const out = [];
  const c = rest.length ? mean(rest.map((l) => l.pos)) : null;
  while (rest.length) {
    const lejos = (l) => (out.length ? Math.min(...out.map((o) => dist(o.pos, l.pos))) : dist(c, l.pos));
    const i = rest.reduce((b, l, j) => (lejos(l) > lejos(rest[b]) ? j : b), 0);
    out.push(...rest.splice(i, 1));
  }
  return out;
}

/** Is it the same picture, even if it was recompressed or resized on the way to another device? */
export function sameImage(a, b) {
  if (!a?.huella || !b?.huella || a.huella.length !== b.huella.length) return false;
  if (Math.abs(a.w / a.h - b.w / b.h) > 0.01 * (a.w / a.h)) return false;
  let d = 0;
  for (let i = 0; i < a.huella.length; i += 2) d += Math.abs(parseInt(a.huella.slice(i, i + 2), 16) - parseInt(b.huella.slice(i, i + 2), 16));
  return d / (a.huella.length / 2) < 4;
}

const punto = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y);
/** A region's alignment as it comes from storage or from the account: only well-formed values get through. */
export function cleanAlign(a) {
  if (!a || typeof a !== 'object' || !Number.isFinite(a.t)) return null;
  const pick = (o, ok, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, p]) => ok(p)).map(([k, p]) => [k, f(p)]));
  const m = a.marco;
  const marco = m && ['x0', 'y0', 'x1', 'y1'].every((k) => Number.isFinite(m[k])) && m.x1 - m.x0 > 10 && m.y1 - m.y0 > 10 ? { x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 } : null;
  return {
    t: a.t, w: Number(a.w) || 0, h: Number(a.h) || 0, huella: /^[0-9a-f]+$/.test(a.huella) ? a.huella : '', marco,
    pares: pick(a.pares, punto, (p) => ({ x: p.x, y: p.y })),
    fijos: pick(a.fijos, (p) => punto(p) && punto({ x: p.ex, y: p.ey }), (p) => ({ x: p.x, y: p.y, ex: p.ex, ey: p.ey })),
  };
}

/** Joins two sets of alignments: in each region, the most recent one wins. */
export function mergeAligns(a = {}, b = {}) {
  const out = {};
  for (const r of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = cleanAlign(a[r]);
    const y = cleanAlign(b[r]);
    const v = !x || (y && y.t > x.t) ? y : x;
    if (v) out[r] = v;
  }
  return out;
}
