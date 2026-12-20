// npm run build:claude
// Generates claude/knowledge/ (English) and claude/conocimiento/ (Spanish): one compact Markdown file per region plus
// one for mechanics (endings, points of no return, NG+, Lily's bar, Boss Challenge, fishing, trophies and anything
// without a region). They are meant to be uploaded to a Claude project's knowledge.
import fs from 'node:fs';
import path from 'node:path';
import { buildCatalog } from '../src/core/catalog.js';
import { effectivePos } from '../src/core/nearby.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DATA = path.join(ROOT, 'data');
const readData = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const files = {};
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json'))) files[f] = readData(f);

const PART = { cualquiera: '', primera: '', ng: 'NG', ngp: 'NG+', ngpp: 'NG++', ng3: 'NG+++' };
const ES = {
  carpeta: 'conocimiento',
  archivos: { mecanicas: 'mecanicas.md', leeme: 'LEEME.md' },
  titulo: 'Guía 100% Stellar Blade',
  aviso: 'Guía no oficial, sin relación con Shift Up ni Sony. Datos CC BY 4.0 de la Guía 100% Stellar Blade.',
  formato: 'Formato: `id` nombre en inglés (español) · campamento cercano · cómo llegar · requisitos · contraseña · premio · avisos · [fuentes]. "Lily+" = sube la barra de Lily según guías. "mapa x,y" = punto aproximado en el esquema de la guía (1000x1000, norte arriba).',
  global: 'Objetos sin una región concreta: trajes de premio, DLC y parches, trofeos.',
  codigo: 'código', mision: 'misión', carnada: 'Carnada', lugares: 'Lugares (guías que coinciden, de 4)', contrasena: 'Contraseña', premio: 'Premio',
  discrepancia: 'FUENTES NO COINCIDEN', variante: 'Variante de', nota: 'Nota', sinVerificar: 'sin verificar', mapa: 'mapa', fuentes: 'Fuentes', objetos: 'objetos',
  viaVariante: (id) => `punto de \`${id}\`, otra versión del traje en el mismo cofre`,
  mecanicas: 'Mecánicas', categorias: 'Categorías y si se acumulan entre partidas', prefijo: 'prefijo de ID',
  acumula: 'Se acumula entre partidas.', porPartida: 'Cuenta por partida.', regiones: 'Regiones (orden de la historia)',
  leeme: ['# Conocimiento para un proyecto de Claude', '',
    'Archivos generados con `npm run build:claude` a partir de `data/*.json`. No los edites a mano: corrige los datos y vuelve a generarlos.', '',
    'Súbelos al conocimiento de tu proyecto de Claude junto con las instrucciones de `claude/PROJECT-INSTRUCTIONS.es.md`.'],
};
const EN = {
  carpeta: 'knowledge',
  archivos: { mecanicas: 'mechanics.md', leeme: 'README.md' },
  titulo: 'Stellar Blade 100% Guide',
  aviso: 'Unofficial guide, not affiliated with Shift Up or Sony. CC BY 4.0 data from the Stellar Blade 100% Guide.',
  formato: 'Format: `id` name · nearby camp · how to get there · requirements · passcode · reward · warnings · [sources]. "Lily+" = raises Lily\'s bar according to guides. "map x,y" = approximate point on the guide\'s schematic (1000x1000, north up).',
  global: 'Items without a specific region: reward, DLC and patch outfits, trophies.',
  codigo: 'code', mision: 'quest', carnada: 'Bait', lugares: 'Spots (guides that agree, out of 4)', contrasena: 'Passcode', premio: 'Reward',
  discrepancia: 'SOURCES DISAGREE', variante: 'Variant of', nota: 'Note', sinVerificar: 'unverified', mapa: 'map', fuentes: 'Sources', objetos: 'items',
  viaVariante: (id) => `point of \`${id}\`, another version of the outfit in the same chest`,
  mecanicas: 'Mechanics', categorias: 'Categories and whether they carry over between playthroughs', prefijo: 'ID prefix',
  acumula: 'Carries over between playthroughs.', porPartida: 'Counts per playthrough.', regiones: 'Regions (story order)',
  leeme: ['# Knowledge for a Claude project', '',
    'Files generated with `npm run build:claude` from `data/*.json` and `data/i18n/en.json`. Don\'t edit them by hand: fix the data and generate them again.', '',
    'Upload them to your Claude project\'s knowledge together with the instructions in `claude/PROJECT-INSTRUCTIONS.md`.'],
};

generate(ES, buildCatalog(files));
generate(EN, buildCatalog(files, readData('i18n/en.json')));

function generate(T, cat) {
  const OUT = path.join(ROOT, 'claude', T.carpeta);
  const nombre = (it) => (it.nombre2 ? `${it.nombre} (${it.nombre2})` : it.nombre);

  const line = (it, usedSrc) => {
    const parts = [`\`${it.id}\` ${nombre(it)}`];
    if (it.codigo) parts.push(`${T.codigo} ${it.codigo}`);
    if (it.campamento) parts.push(`camp. ${cat.BY_ID.get(it.campamento)?.nombre_en.replace(/ (Supply|Legion) Camp$/, '')}`);
    if (it.zona && it.cat !== 'campamento') parts.push(it.zona);
    if (it.pasos?.length) parts.push(it.pasos.join(' '));
    const req = it.requisitos || {};
    const r = [];
    if (PART[req.partida]) r.push(PART[req.partida]);
    if (req.habilidad?.length) r.push(req.habilidad.join(', '));
    if (req.mision?.length) r.push(`${T.mision}: ${req.mision.join(', ')}`);
    if (req.otros?.length) r.push(req.otros.join(', '));
    if (r.length) parts.push('Req.: ' + r.join('; '));
    if (it.carnada) parts.push(`${T.carnada}: ${it.carnada}`);
    if (it.lugares) parts.push(`${T.lugares}: ` + it.lugares.map((l) => `${cat.LUGAR.get(l.id).nombre} ${l.fuentes.length}`).join('; '));
    if (it.contrasena) parts.push(`${T.contrasena}: ${it.contrasena}`);
    if (it.premio) parts.push(`${T.premio}: ${it.premio}`);
    if (it.lily) parts.push('Lily+');
    if (it.variante_de) parts.push(`${T.variante} \`${it.variante_de}\``);
    if (it.discrepancia) parts.push(`${T.discrepancia}: ${it.discrepancia}`);
    if (it.notas) parts.push(`${T.nota}: ${it.notas}`);
    if (!it.verificado) parts.push(`[${T.sinVerificar}]`);
    if (it.pos) parts.push(`${T.mapa} ${it.pos.x},${it.pos.y}`);
    else {
      const v = effectivePos(it, {}, cat); // an outfit variant with no point of its own: the one its chain lends it
      if (v?.viaVariante && !v.viaCampamento) parts.push(`${T.mapa} ${v.x},${v.y} (${T.viaVariante(v.viaVariante)})`);
    }
    for (const f of it.fuentes) usedSrc.add(f);
    parts.push(`[${it.fuentes.join(', ')}]`);
    return '- ' + parts.join(' · ');
  };
  const fuentesBlock = (used) => ['', `## ${T.fuentes}`, ...[...used].map((f) => `- ${f}: ${cat.FUENTE.get(f)?.url}`)].join('\n');

  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.md')) fs.unlinkSync(path.join(OUT, f));

  const resumen = [];
  for (const reg of [...cat.regiones, { id: 'global', nombre: 'General', orden: 99, descripcion: T.global }]) {
    const items = cat.items.filter((i) => cat.inRegion(i, reg.id));
    if (!items.length) continue;
    const used = new Set();
    const out = [`# ${reg.nombre} · ${T.titulo}`, '', T.aviso, '', reg.descripcion || '', '', T.formato, ''];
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
    resumen.push(`${file}: ${items.length} ${T.objetos}`);
  }

  // Mechanics
  const used = new Set();
  const out = [`# ${T.mecanicas} · ${T.titulo}`, '', T.aviso, ''];
  for (const s of cat.mecanicas?.secciones || []) {
    out.push(`## ${s.titulo}`);
    if (s.resumen) out.push(s.resumen);
    for (const p of s.puntos || []) out.push(`- ${p}`);
    if (s.discrepancia) out.push(`- ${T.discrepancia}: ${s.discrepancia}`);
    out.push(`- ${T.fuentes}: ${s.fuentes.join(', ')}`);
    for (const f of s.fuentes) used.add(f);
    out.push('');
  }
  out.push(`## ${T.categorias}`);
  for (const c of cat.categorias) out.push(`- ${c.nombre} (${T.prefijo} \`${c.prefijo}\`): ${c.descripcion} ${c.acumula ? T.acumula : T.porPartida}`);
  out.push('', `## ${T.regiones}`);
  for (const r of cat.regiones) out.push(`- ${r.orden}. ${r.nombre} (\`${r.id}\`): ${r.descripcion}`);
  out.push(fuentesBlock(used));
  fs.writeFileSync(path.join(OUT, T.archivos.mecanicas), out.join('\n') + '\n');
  resumen.push(T.archivos.mecanicas);

  fs.writeFileSync(path.join(OUT, T.archivos.leeme), [...T.leeme, '', ...resumen.map((r) => `- ${r}`), ''].join('\n'));
  const total = fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`${T.carpeta}: ${resumen.length} files, ${(total / 1024).toFixed(0)} KB`);
}
