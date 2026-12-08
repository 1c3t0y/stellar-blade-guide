// Points of no return, endings, Lily's bar and other mechanics (data/mecanicas.json).
import { app } from '../app.js';
import { h } from '../lib/dom.js';

export function renderMechanics(root) {
  const m = app.catalog.mecanicas;
  if (!m || !Array.isArray(m.secciones)) return;
  for (const s of m.secciones) {
    if (s.region && !app.regionVisible(s.region)) {
      root.append(h('section', { class: 'mech' }, h('h3', null, 'Sección oculta (spoiler)'), h('p', { class: 'muted' }, 'Cambia el modo sin spoilers en "Más" para verla.')));
      continue;
    }
    const S = (x) => app.sinSpoilers(x);
    root.append(h('section', { class: 'mech', id: 'mec-' + s.id },
      h('h3', null, S(s.titulo)),
      s.resumen ? h('p', null, S(s.resumen)) : null,
      s.puntos?.length ? h('ul', null, s.puntos.map((p) => h('li', null, S(p)))) : null,
      s.discrepancia ? h('div', { class: 'note warn' }, h('strong', null, 'Las fuentes no coinciden: '), S(s.discrepancia)) : null,
      s.fuentes?.length ? h('p', { class: 'small muted' }, 'Fuentes: ', s.fuentes.map((fid, i) => {
        const f = app.catalog.FUENTE.get(fid);
        return [i ? ', ' : '', f ? h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.nombre) : fid];
      })) : null));
  }
}
