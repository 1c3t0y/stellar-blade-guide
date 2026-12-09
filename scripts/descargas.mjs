// Copies into descargas/ the files a player needs, so they can be downloaded straight from the repository:
// index.html (the guide in one file, for the Claude artifact) and the Claude project's knowledge in each language.
// Run it after build:single and build:claude (npm run descargas does all three). The zips are stored without
// compression and with a fixed date, so the same files always give the same bytes and CI can check that
// descargas/ is up to date.
// Usage: node scripts/descargas.mjs
import fs from 'node:fs';
import path from 'node:path';
import { crc32 } from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'descargas');

/** A .zip with these files, uncompressed, dated 1980-01-01, names in UTF-8. */
function zip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const { name, data } of files) {
    const n = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(0, 8);
    head.writeUInt16LE(0, 10); head.writeUInt16LE(0x21, 12); head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(data.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(n.length, 26); head.writeUInt16LE(0, 28);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(20, 4); dir.writeUInt16LE(20, 6); dir.writeUInt16LE(0x0800, 8); dir.writeUInt16LE(0, 10);
    dir.writeUInt16LE(0, 12); dir.writeUInt16LE(0x21, 14); dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(data.length, 20); dir.writeUInt32LE(data.length, 24); dir.writeUInt16LE(n.length, 28);
    dir.writeUInt32LE(offset, 42);
    locals.push(head, n, data);
    central.push(dir, n);
    offset += head.length + n.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

/** The knowledge files of one language, without the folder's own readme. */
function knowledge(dir, readme) {
  const d = path.join(ROOT, 'claude', dir);
  return fs.readdirSync(d).filter((f) => f.endsWith('.md') && f !== readme).sort()
    .map((name) => ({ name, data: fs.readFileSync(path.join(d, name)) }));
}

const single = path.join(ROOT, 'dist-single', 'index.html');
if (!fs.existsSync(single)) {
  console.error('Missing dist-single/index.html: run npm run build:single first (or npm run descargas).');
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(single, path.join(OUT, 'index.html'));
fs.writeFileSync(path.join(OUT, 'conocimiento.zip'), zip(knowledge('conocimiento', 'LEEME.md')));
fs.writeFileSync(path.join(OUT, 'knowledge.zip'), zip(knowledge('knowledge', 'README.md')));
for (const f of ['index.html', 'conocimiento.zip', 'knowledge.zip']) console.log(`descargas/${f}: ${Math.round(fs.statSync(path.join(OUT, f)).size / 1024)} KB`);
