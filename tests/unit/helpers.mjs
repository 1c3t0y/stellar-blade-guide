import fs from 'node:fs';
import path from 'node:path';
import { buildCatalog } from '../../src/core/catalog.js';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');

export function loadCatalog(dict) {
  const dir = path.join(ROOT, 'data');
  const files = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    files['../data/' + f] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  }
  return buildCatalog(files, dict);
}

export function readJSON(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}
