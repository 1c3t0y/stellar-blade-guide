import path from 'node:path';
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
export const SINGLE = 'file://' + path.join(ROOT, 'dist-single', 'index.html');
export const PAGES = 'http://localhost:4173/';

/** Collects console errors and requests to the internet. */
export function watch(page) {
  const errors = [];
  const external = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (!/^(file|data|blob):/.test(u) && !u.startsWith('http://localhost:4173')) external.push(u);
  });
  return { errors, external };
}
