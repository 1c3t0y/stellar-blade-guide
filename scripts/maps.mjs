// Generates the schematic maps maps/<region>.svg from maps/spec/<region>.json and the camps in
// data/campamentos.json. All the artwork is original: outlines and landmarks drawn by hand from text
// descriptions, without tracing maps from other sites. Great Desert, Wasteland and Xion follow the shape of
// the in-game map: their outline ("contorno") was taken, simplified, from the player's own screenshots, and
// "area" is the rectangle of the schematic that a full screenshot of that map covers.
// The text is in Spanish. In English the app drops the lines with class "es" and translates the rest with
// data/i18n/en.json (see mapSvg in src/data.js), piece by piece between " · ".
// Usage: node scripts/maps.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SPEC_DIR = path.join(ROOT, 'maps', 'spec');
const OUT_DIR = path.join(ROOT, 'maps');
const S = 1000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PALETA = {
  arena: '#e9dcc0', ciudad: '#dcdde2', industrial: '#d6d8d0', subterraneo: '#cfd2d8', base: '#e3e1dc',
};
// Outside the map's outline, where there is nothing to walk on.
const FUERA = '#8f8b84';
const CLASES = {
  agua: { fill: '#9ccbe0', stroke: '#5f97b3', sw: 2 },
  roca: { fill: '#c7b08b', stroke: '#8c7656', sw: 2 },
  acantilado: { fill: '#b89c74', stroke: '#7b6446', sw: 3 },
  ruinas: { fill: '#bfbcb5', stroke: '#7d7a73', sw: 2 },
  edificio: { fill: '#a9a7a2', stroke: '#6b6964', sw: 2 },
  duna: { fill: '#e2cfa6', stroke: '#c2aa7a', sw: 1.5 },
  verde: { fill: '#b9cf9b', stroke: '#7f9a5f', sw: 1.5 },
  zona: { fill: 'none', stroke: '#6e6a62', sw: 2, dash: '10 8' },
  via: { fill: 'none', stroke: '#8f8a80', sw: 10, cap: 'round' },
  tubo: { fill: 'none', stroke: '#5b7f99', sw: 9, cap: 'round' },
  ruta: { fill: 'none', stroke: '#a8361a', sw: 6, cap: 'round', dash: '2 14' },
  sala: { fill: '#c9ccd3', stroke: '#5e626c', sw: 2.5 },
  pasillo: { fill: 'none', stroke: '#9ea2ab', sw: 26, cap: 'round' },
  borde: { fill: 'none', stroke: '#4b4842', sw: 4 },
  peligro: { fill: '#e8b9a8', stroke: '#a8361a', sw: 2 },
};

function shape(f) {
  const st = CLASES[f.clase] || CLASES.zona;
  const attrs = `fill="${st.fill}" stroke="${st.stroke}" stroke-width="${st.sw}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}${st.cap ? ` stroke-linecap="${st.cap}" stroke-linejoin="round"` : ' stroke-linejoin="round"'}`;
  switch (f.tipo) {
    case 'poly': return `<polygon points="${f.puntos.map((p) => p.join(',')).join(' ')}" ${attrs}/>`;
    case 'linea': return `<polyline points="${f.puntos.map((p) => p.join(',')).join(' ')}" ${attrs.replace(/fill="[^"]*"/, 'fill="none"')}/>`;
    case 'elipse': return `<ellipse cx="${f.cx}" cy="${f.cy}" rx="${f.rx}" ry="${f.ry}" ${attrs}/>`;
    case 'rect': return `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="${f.r || 6}" ${attrs}/>`;
    case 'path': return `<path d="${f.d}" ${attrs}/>`;
    default: return '';
  }
}

function label(x, y, text, { size = 18, weight = 600, color = '#1d1b18', italic = false, anchor = 'middle', cls = '' } = {}) {
  return `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''} paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${esc(text)}</text>`;
}

// Label placement without overlaps: tries below, above, right and left of the point.
let placed = [];
function box(x, y, w, h, anchor) {
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return { x0, y0: y - h, x1: x0 + w, y1: y + 4 };
}
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
function placeLabel(x, y, text, opts = {}, sub = null) {
  const size = opts.size || 16;
  const w = Math.max(text.length, sub ? sub.length * 0.8 : 0) * size * 0.56;
  const h = size + (sub ? 16 : 0);
  const cands = [[0, 26, 'middle'], [0, -14 - (sub ? 16 : 0), 'middle'], [16, 6, 'start'], [-16, 6, 'end'], [0, 44, 'middle'], [0, -32 - (sub ? 16 : 0), 'middle']];
  let pick = cands[0];
  for (const c of cands) {
    const b = box(x + c[0], y + c[1], w, h, c[2]);
    if (b.x0 < 4 || b.x1 > 996) continue;
    if (!placed.some((p) => hit(p, b))) { pick = c; break; }
  }
  const [dx, dy, anchor] = pick;
  placed.push(box(x + dx, y + dy, w, h, anchor));
  let out = label(x + dx, y + dy, text, { ...opts, anchor });
  if (sub) out += label(x + dx, y + dy + 16, sub, { size: 12, weight: 500, color: '#4a463f', anchor, cls: 'es' });
  return out;
}

function grid() {
  const out = ['<g stroke="#000" stroke-opacity=".08" stroke-width="1">'];
  for (let i = 100; i < S; i += 100) out.push(`<line x1="${i}" y1="0" x2="${i}" y2="${S}"/><line x1="0" y1="${i}" x2="${S}" y2="${i}"/>`);
  out.push('</g><g font-size="14" fill="#000" fill-opacity=".45" font-weight="600">');
  const L = 'ABCDEFGHIJ';
  for (let i = 0; i < 10; i++) {
    out.push(`<text x="${i * 100 + 50}" y="16" text-anchor="middle">${L[i]}</text>`);
    out.push(`<text x="6" y="${i * 100 + 55}">${i + 1}</text>`);
  }
  out.push('</g>');
  return out.join('');
}

function campGlyph(x, y) {
  return `<path d="M${x - 11} ${y + 8} L${x} ${y - 11} L${x + 11} ${y + 8} Z" fill="#2e7d32" stroke="#ffffff" stroke-width="2"/>`;
}

function build(spec, camps) {
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif">`);
  parts.push(`<title>${esc(spec.titulo)} · esquema no oficial</title>`);
  const suelo = PALETA[spec.fondo] || PALETA.base;
  parts.push(`<rect width="${S}" height="${S}" fill="${spec.contorno ? FUERA : suelo}"/>`);
  if (spec.contorno) {
    const d = spec.contorno.flatMap((c) => [c.puntos, ...(c.huecos || [])]).map((r) => 'M' + r.map((p) => p.join(' ')).join('L') + 'Z').join('');
    parts.push(`<path d="${d}" fill="${suelo}" fill-rule="evenodd" stroke="#4b4842" stroke-width="3" stroke-linejoin="round"/>`);
  }
  parts.push(grid());
  for (const f of spec.formas || []) parts.push(shape(f));
  placed = [];
  for (const f of spec.formas || []) {
    if (f.etiqueta) {
      const [x, y] = f.etiqueta_pos || centroid(f);
      const size = f.etiqueta_size || 16;
      parts.push(label(x, y, f.etiqueta, { size, weight: 600, italic: true, color: '#3b3730' }));
      placed.push(box(x, y, f.etiqueta.length * size * 0.56, size, 'middle'));
    }
  }
  const marks = [];
  for (const c of camps) { marks.push(campGlyph(c.pos.x, c.pos.y)); placed.push(box(c.pos.x, c.pos.y + 10, 24, 22, 'middle')); }
  for (const r of spec.referencias || []) { marks.push(`<circle cx="${r.x}" cy="${r.y}" r="5" fill="#3b3730"/>`); placed.push(box(r.x, r.y + 6, 12, 12, 'middle')); }
  parts.push(...marks);
  for (const c of camps) {
    parts.push(placeLabel(c.pos.x, c.pos.y, c.nombre_en.replace(/ (Supply|Legion) Camp$/, ''), { size: 14, weight: 600, color: '#1f4d22' }));
  }
  for (const r of spec.referencias || []) {
    parts.push(placeLabel(r.x, r.y, r.en, { size: r.size || 16, weight: 700 }, r.es && r.es !== r.en ? r.es : null));
  }
  // Compass rose and legend
  parts.push(`<g transform="translate(950 70)"><circle r="30" fill="#fff" fill-opacity=".8" stroke="#3b3730"/><path d="M0 -24 L8 4 L0 -2 L-8 4 Z" fill="#a8361a"/><text y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#3b3730">N</text></g>`);
  const [tx, ty, anchor] = spec.titulo_pos || [500, 985, 'middle'];
  parts.push(label(tx, ty, `${spec.titulo} · esquema aproximado, no oficial`, { size: 15, weight: 600, color: '#3b3730', anchor }));
  parts.push('</svg>');
  return parts.join('\n');
}

function centroid(f) {
  if (f.tipo === 'elipse') return [f.cx, f.cy];
  if (f.tipo === 'rect') return [f.x + f.w / 2, f.y + f.h / 2];
  const pts = f.puntos || [[500, 500]];
  return [Math.round(pts.reduce((a, p) => a + p[0], 0) / pts.length), Math.round(pts.reduce((a, p) => a + p[1], 0) / pts.length)];
}

const campsFile = path.join(ROOT, 'data', 'campamentos.json');
const allCamps = fs.existsSync(campsFile) ? JSON.parse(fs.readFileSync(campsFile, 'utf8')).items : [];
let n = 0;
for (const f of fs.readdirSync(SPEC_DIR).filter((x) => x.endsWith('.json'))) {
  const spec = JSON.parse(fs.readFileSync(path.join(SPEC_DIR, f), 'utf8'));
  const camps = allCamps.filter((c) => c.region === spec.region && c.pos);
  fs.writeFileSync(path.join(OUT_DIR, spec.region + '.svg'), build(spec, camps) + '\n');
  n++;
}
console.log(`Maps generated: ${n}`);
