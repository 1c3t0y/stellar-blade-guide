// npm run status
// Regenerates the "Data status" table in docs/STATUS.md (English) and docs/STATUS.es.md (Spanish): by region and
// category, how many items there are, how many have a map location and how many are verified.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const regiones = read('regiones.json').regiones;
const categorias = read('categorias.json').categorias;

const items = [];
for (const c of categorias) {
  const f = path.join(DATA, c.archivo);
  if (!fs.existsSync(f)) continue;
  for (const it of JSON.parse(fs.readFileSync(f, 'utf8')).items) items.push({ ...it, cat: c.id });
}
const cats = categorias.filter((c) => items.some((i) => i.cat === c.id));
const cell = (arr) => {
  if (!arr.length) return '·';
  const pos = arr.filter((i) => i.pos || i.lugares).length;
  const ver = arr.filter((i) => i.verificado).length;
  return `${arr.length} / ${pos} / ${ver}`;
};
const disc = items.filter((i) => i.discrepancia).length;
const unverified = items.filter((i) => !i.verificado).length;
const today = new Date().toISOString().slice(0, 10);

// The data only has Spanish names; these are the ones that change in English.
const EN = {
  traje: 'Outfits', lata: 'Cans', campamento: 'Camps', pez: 'Fish', mision: 'Side quests', peticion: 'Bulletin board requests',
  contrasena: 'Passcodes', foto: 'Photo challenges', exospina: 'Exospines', 'modulo-tumbler': 'Tumbler modules',
  'modulo-dron': 'Drone modules', nucleo: 'Weapon Cores', equipo: 'Gear', documento: 'Documents', naytiba: 'Naytiba data',
  caja: 'Crates', trofeo: 'Trophies', 'zona-final': 'Final area',
};
const LANGS = [
  {
    file: 'STATUS.md', region: 'Region', global: 'General (no region)', name: (x) => EN[x.id] || x.nombre,
    intro: `Each cell: **items / with location / verified**. Generated on ${today}.`,
    notes: [`- Items whose sources disagree (\`discrepancia\` field): ${disc}.`, `- Unverified items (a single source or no cross-check): ${unverified}.`],
  },
  {
    file: 'STATUS.es.md', region: 'Región', global: 'General (sin región)', name: (x) => x.nombre,
    intro: `Cada celda: **objetos / con ubicación / verificados**. Generado el ${today}.`,
    notes: [`- Objetos con fuentes que no coinciden (campo \`discrepancia\`): ${disc}.`, `- Objetos sin verificar (una sola fuente o sin cruce): ${unverified}.`],
  },
];

const start = '<!-- STATUS:START -->';
const end = '<!-- STATUS:END -->';
for (const l of LANGS) {
  const lines = [l.intro, '', `| ${l.region} | ${cats.map(l.name).join(' | ')} | Total |`, `|---|${cats.map(() => '---').join('|')}|---|`];
  for (const [rid, nombre] of [...regiones.map((r) => [r.id, l.name(r)]), ['global', l.global]]) {
    const inReg = items.filter((i) => i.region === rid);
    if (!inReg.length) continue;
    lines.push(`| ${nombre} | ${cats.map((c) => cell(inReg.filter((i) => i.cat === c.id))).join(' | ')} | ${cell(inReg)} |`);
  }
  lines.push(`| **Total** | ${cats.map((c) => `**${cell(items.filter((i) => i.cat === c.id))}**`).join(' | ')} | **${cell(items)}** |`, '', ...l.notes);
  const file = path.join(ROOT, 'docs', l.file);
  const md = fs.readFileSync(file, 'utf8');
  if (!md.includes(start) || !md.includes(end)) throw new Error(`docs/${l.file}: missing the ${start} / ${end} markers`);
  fs.writeFileSync(file, md.slice(0, md.indexOf(start) + start.length) + '\n' + lines.join('\n') + '\n' + md.slice(md.indexOf(end)));
}
console.log(`Items: ${items.length} · sources disagree: ${disc} · unverified: ${unverified}`);
