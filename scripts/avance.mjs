// npm run avance
// Regenera la tabla "Estado de los datos" de docs/AVANCE.md: por región y categoría, cuántos objetos hay,
// cuántos tienen ubicación en el mapa y cuántos están verificados.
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
const rows = [...regiones.map((r) => [r.id, r.nombre]), ['global', 'General (sin región)']];
const cell = (arr) => {
  if (!arr.length) return '·';
  const pos = arr.filter((i) => i.pos || i.lugares).length;
  const ver = arr.filter((i) => i.verificado).length;
  return `${arr.length} / ${pos} / ${ver}`;
};
const lines = [];
lines.push(`Cada celda: **objetos / con ubicación / verificados**. Generado el ${new Date().toISOString().slice(0, 10)}.`);
lines.push('');
lines.push(`| Región | ${cats.map((c) => c.nombre).join(' | ')} | Total |`);
lines.push(`|---|${cats.map(() => '---').join('|')}|---|`);
for (const [rid, nombre] of rows) {
  const inReg = items.filter((i) => i.region === rid);
  if (!inReg.length) continue;
  lines.push(`| ${nombre} | ${cats.map((c) => cell(inReg.filter((i) => i.cat === c.id))).join(' | ')} | ${cell(inReg)} |`);
}
lines.push(`| **Total** | ${cats.map((c) => `**${cell(items.filter((i) => i.cat === c.id))}**`).join(' | ')} | **${cell(items)}** |`);
const disc = items.filter((i) => i.discrepancia).length;
const sinVer = items.filter((i) => !i.verificado).length;
lines.push('');
lines.push(`- Objetos con fuentes que no coinciden (campo \`discrepancia\`): ${disc}.`);
lines.push(`- Objetos sin verificar (una sola fuente o sin cruce): ${sinVer}.`);

const file = path.join(ROOT, 'docs', 'AVANCE.md');
const md = fs.readFileSync(file, 'utf8');
const start = '<!-- AVANCE:INICIO -->';
const end = '<!-- AVANCE:FIN -->';
const out = md.slice(0, md.indexOf(start) + start.length) + '\n' + lines.join('\n') + '\n' + md.slice(md.indexOf(end));
fs.writeFileSync(file, out);
console.log(lines.join('\n'));
