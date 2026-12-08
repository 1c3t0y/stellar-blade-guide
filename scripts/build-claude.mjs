// npm run build:claude
// Generates claude/conocimiento/: one compact Markdown file per region plus one for mechanics (endings, points
// of no return, NG+, Lily's bar, Boss Challenge, fishing, trophies and anything without a region). They are meant
// to be uploaded to a Claude project's knowledge. The content is in Spanish, like the guide.
import fs from 'node:fs';
import path from 'node:path';
import { buildCatalog } from '../src/core/catalog.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const OUT = path.join(ROOT, 'claude', 'conocimiento');
const files = {};
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json'))) files[f] = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const cat = buildCatalog(files);

const AVISO = 'Guía no oficial, sin relación con Shift Up ni Sony. Datos CC BY 4.0 de la Guía 100% Stellar Blade.';
const PART = { cualquiera: '', primera: '', ng: 'NG', ngp: 'NG+', ngpp: 'NG++', ng3: 'NG+++' };

function nombre(it) {
  if (it.cat === 'trofeo') return `${it.nombre_es} (${it.nombre_en})`;
  return it.nombre_es && it.nombre_es !== it.nombre_en ? `${it.nombre_en} (${it.nombre_es})` : it.nombre_en;
}

function line(it, usedSrc) {
  const parts = [`\`${it.id}\` ${nombre(it)}`];
  if (it.codigo) parts.push(`código ${it.codigo}`);
  if (it.campamento) parts.push(`camp. ${cat.BY_ID.get(it.campamento)?.nombre_en.replace(/ (Supply|Legion) Camp$/, '')}`);
  if (it.zona && it.cat !== 'campamento') parts.push(it.zona);
  if (it.pasos?.length) parts.push(it.pasos.join(' '));
  const req = it.requisitos || {};
  const r = [];
  if (PART[req.partida]) r.push(PART[req.partida]);
  if (req.habilidad?.length) r.push(req.habilidad.join(', '));
  if (req.mision?.length) r.push('misión: ' + req.mision.join(', '));
  if (req.otros?.length) r.push(req.otros.join(', '));
  if (r.length) parts.push('Req.: ' + r.join('; '));
  if (it.carnada) parts.push('Carnada: ' + it.carnada);
  if (it.lugares) parts.push('Lugares (guías que coinciden, de 4): ' + it.lugares.map((l) => `${cat.LUGAR.get(l.id).nombre_es} ${l.fuentes.length}`).join('; '));
  if (it.contrasena) parts.push('Contraseña: ' + it.contrasena);
  if (it.premio) parts.push('Premio: ' + it.premio);
  if (it.lily) parts.push('Lily+');
  if (it.discrepancia) parts.push('FUENTES NO COINCIDEN: ' + it.discrepancia);
  if (it.notas) parts.push('Nota: ' + it.notas);
  if (!it.verificado) parts.push('[sin verificar]');
  if (it.pos) parts.push(`mapa ${it.pos.x},${it.pos.y}`);
  for (const f of it.fuentes) usedSrc.add(f);
  parts.push(`[${it.fuentes.join(', ')}]`);
  return '- ' + parts.join(' · ');
}

function fuentesBlock(used) {
  return ['', '## Fuentes', ...[...used].map((f) => `- ${f}: ${cat.FUENTE.get(f)?.url}`)].join('\n');
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.md')) fs.unlinkSync(path.join(OUT, f));

const resumen = [];
for (const reg of [...cat.regiones, { id: 'global', nombre: 'General', orden: 99, descripcion: 'Objetos sin una región concreta: trajes de premio, DLC y parches, trofeos.' }]) {
  const items = cat.items.filter((i) => cat.inRegion(i, reg.id));
  if (!items.length) continue;
  const used = new Set();
  const out = [`# ${reg.nombre} · Guía 100% Stellar Blade`, '', AVISO, '', reg.descripcion || '', '',
    'Formato: `id` nombre en inglés (español) · campamento cercano · cómo llegar · requisitos · contraseña · premio · avisos · [fuentes]. "Lily+" = sube la barra de Lily según guías. "mapa x,y" = punto aproximado en el esquema de la guía (1000x1000, norte arriba).', ''];
  for (const c of cat.categorias) {
    const arr = items.filter((i) => i.cat === c.id);
    if (!arr.length) continue;
    out.push(`## ${c.nombre} (${arr.length})`);
    for (const it of arr) out.push(line(it, used));
    out.push('');
  }
  out.push(fuentesBlock(used));
  const file = (reg.id === 'global' ? 'general' : reg.id) + '.md';
  fs.writeFileSync(path.join(OUT, file), out.join('\n') + '\n');
  resumen.push(`${file}: ${items.length} objetos`);
}

// Mechanics
const m = cat.mecanicas;
const used = new Set();
const out = ['# Mecánicas · Guía 100% Stellar Blade', '', AVISO, ''];
for (const s of m?.secciones || []) {
  out.push(`## ${s.titulo}`);
  if (s.resumen) out.push(s.resumen);
  for (const p of s.puntos || []) out.push(`- ${p}`);
  if (s.discrepancia) out.push(`- FUENTES NO COINCIDEN: ${s.discrepancia}`);
  out.push(`- Fuentes: ${s.fuentes.join(', ')}`);
  for (const f of s.fuentes) used.add(f);
  out.push('');
}
out.push('## Categorías y si se acumulan entre partidas');
for (const c of cat.categorias) out.push(`- ${c.nombre} (prefijo de ID \`${c.prefijo}\`): ${c.descripcion} ${c.acumula ? 'Se acumula entre partidas.' : 'Cuenta por partida.'}`);
out.push('', '## Regiones (orden de la historia)');
for (const r of cat.regiones) out.push(`- ${r.orden}. ${r.nombre} (\`${r.id}\`): ${r.descripcion}`);
out.push(fuentesBlock(used));
fs.writeFileSync(path.join(OUT, 'mecanicas.md'), out.join('\n') + '\n');
resumen.push('mecanicas.md');

fs.writeFileSync(path.join(OUT, 'LEEME.md'), [
  '# Conocimiento para un proyecto de Claude',
  '',
  'Archivos generados con `npm run build:claude` a partir de `data/*.json`. No los edites a mano: corrige los datos y vuelve a generarlos.',
  '',
  'Súbelos al conocimiento de tu proyecto de Claude junto con las instrucciones de `claude/PROJECT-INSTRUCTIONS.es.md`.',
  '',
  ...resumen.map((r) => `- ${r}`),
  '',
].join('\n'));
const total = fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0);
console.log(resumen.join('\n') + `\nTotal: ${(total / 1024).toFixed(0)} KB in ${OUT}`);
