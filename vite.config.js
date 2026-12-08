import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Dos builds:
//  - `vite build` (modo production): dist/ para GitHub Pages, con manifest y service worker (PWA sin conexión).
//  - `vite build --mode single`: dist-single/index.html autocontenido para publicarlo como artifact de Claude.
//    No lleva manifest, service worker ni ningún recurso externo.

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#14161f"/><path d="M14 50 L44 14 L50 20 L20 50 Z" fill="#e8eaf2"/><path d="M12 52 L18 46 L22 50 L16 56 Z" fill="#ff8a5b"/><path d="M46 34 l2.5 6.5 L55 43 l-6.5 2.5 L46 52 l-2.5 -6.5 L37 43 l6.5 -2.5 Z" fill="#ff8a5b"/></svg>`;

function shell(single) {
  return {
    name: 'sbg-shell',
    transformIndexHtml(html) {
      const head = single
        ? `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(ICON_SVG)}">`
        : [
          '<link rel="icon" href="./icon.svg" type="image/svg+xml">',
          '<link rel="manifest" href="./manifest.webmanifest">',
          '<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">',
          '<meta name="apple-mobile-web-app-capable" content="yes">',
          '<meta name="mobile-web-app-capable" content="yes">',
          '<meta name="apple-mobile-web-app-title" content="Guía SB">',
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
        ].join('\n  ');
      return html.replace('<!-- SHELL:HEAD -->', head);
    },
  };
}

function serviceWorker() {
  let outDir = 'dist';
  return {
    name: 'sbg-service-worker',
    apply: 'build',
    configResolved(cfg) { outDir = cfg.build.outDir; },
    closeBundle() {
      const files = [];
      const walk = (dir) => {
        for (const f of fs.readdirSync(dir)) {
          const p = path.join(dir, f);
          if (fs.statSync(p).isDirectory()) walk(p);
          else files.push(p);
        }
      };
      walk(outDir);
      const hash = crypto.createHash('sha256');
      const assets = ['./'];
      for (const f of files.sort()) {
        const rel = path.relative(outDir, f).split(path.sep).join('/');
        if (rel === 'sw.js') continue;
        hash.update(rel).update(fs.readFileSync(f));
        assets.push('./' + rel);
      }
      const version = hash.digest('hex').slice(0, 12);
      const sw = `// Generado en el build. Guarda la app para usarla sin conexión.
const CACHE = 'sbg-${version}';
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sbg-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
`;
      fs.writeFileSync(path.join(outDir, 'sw.js'), sw);
    },
  };
}

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    publicDir: single ? false : 'public',
    build: {
      outDir: single ? 'dist-single' : 'dist',
      emptyOutDir: true,
      target: 'es2020',
      sourcemap: false,
      cssCodeSplit: !single,
      assetsInlineLimit: single ? 100_000_000 : 4096,
      chunkSizeWarningLimit: 4000,
    },
    plugins: [shell(single), single ? viteSingleFile({ removeViteModuleLoader: true }) : serviceWorker()],
  };
});
