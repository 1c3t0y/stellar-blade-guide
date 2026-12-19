import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { progressBar, plainName, nameNodes, plegar } from './common.js';
import { openDetail } from './detail.js';
import { avisoAnterior } from './anterior.js';
import { renderMechanics } from './mechanics.js';
import { profileName } from '../core/progress.js';

let root;

export function initProgressView(el) {
  root = el;
  app.on('progreso', () => { if (app.ui.vista === 'progreso') render(); });
  app.on('spoiler', () => { if (app.ui.vista === 'progreso') render(); });
  app.on('seguimiento', () => { if (app.ui.vista === 'progreso') render(); });
}

// Lily's bar log: the game doesn't let you check it, so the player writes down the last % they saw.
function lilyBox() {
  const pid = app.progress.active.id;
  app.ui.lily = app.ui.lily || {};
  const items = app.catalog.items.filter((i) => i.lily && app.visible(i));
  const cnt = (cat) => { const a = items.filter((i) => i.cat === cat); return `${app.progress.counts(a).done}/${a.length}`; };
  const inp = h('input', { type: 'number', min: '0', max: '100', step: '0.1', inputmode: 'decimal', id: 'lily-pct', 'aria-label': t('lily.aria'), value: app.ui.lily[pid] ?? '' });
  inp.addEventListener('change', () => {
    const v = inp.value === '' ? null : Math.max(0, Math.min(100, Number(inp.value)));
    if (v == null) delete app.ui.lily[pid]; else app.ui.lily[pid] = v;
    app.saveUI();
    render();
  });
  const v = app.ui.lily[pid];
  return h('section', { class: 'mech', id: 'mec-lily-registro' },
    h('h3', null, t('lily.titulo')),
    h('p', { class: 'small' }, t('lily.ayuda')),
    h('label', { class: 'field' }, h('span', null, t('lily.ultimo')), inp),
    v != null ? progressBar(v, 100, t('lily.barra', { n: v })) : null,
    v != null ? h('p', { class: 'small' }, v >= 100 ? app.sinSpoilers(t('lily.completa')) : t('lily.falta', { n: Math.round((100 - v) * 10) / 10 })) : null,
    h('p', { class: 'small muted' }, t('lily.sube', { ms: cnt('memory-stick'), doc: cnt('documento'), lata: cnt('lata'), mis: cnt('mision') })));
}

export function render() {
  if (!root) return;
  clear(root);
  // Only what the playthrough tracks counts here.
  const items = app.catalog.items.filter((i) => app.visible(i) && app.progress.sigue(i));
  const all = app.progress.counts(items);
  const secs = (app.catalog.mecanicas?.secciones || []).filter((x) => !x.region || app.regionVisible(x.region));
  const toc = h('nav', { class: 'toc', 'aria-label': t('progreso.secciones') },
    h('a', { href: '#prog-trofeos' }, t('progreso.trofeos')), h('a', { href: '#mec-lily-registro' }, t('lily.titulo')),
    secs.map((x) => h('a', { href: '#mec-' + x.id }, app.sinSpoilers(x.titulo))));
  root.append(toc);
  plegar(toc, 'progreso-temas');
  // Total, bar and percentage on one aligned line.
  root.append(h('h2', null, t('progreso.titulo') + ' · ' + profileName(app.progress.active)),
    h('div', { class: 'avance avance-total' },
      h('strong', { class: 'avance-num' }, `${all.done} / ${all.total}`),
      progressBar(all.done, all.total),
      h('span', { class: 'avance-pct' }, `${all.total ? Math.round((all.done / all.total) * 100) : 0}%`)),
    h('p', { class: 'small seguir-linea' }, t('seguir.progreso', { nombre: app.progress.seguimiento.nombre }), ' ',
      h('button', { type: 'button', class: 'linklike', id: 'prog-seguir', onclick: () => app.emit('ir-mas', 'sec-seguir') }, t('seguir.cambiar'))));
  const aviso = avisoAnterior('prog');
  if (aviso) root.append(aviso);

  // By category
  const cats = app.catalog.categorias.filter((c) => items.some((i) => i.cat === c.id));
  const catList = h('ul', { class: 'cat-progress' });
  for (const c of cats) {
    const arr = items.filter((i) => i.cat === c.id);
    const n = app.progress.counts(arr);
    catList.append(h('li', null,
      h('button', { type: 'button', class: 'linklike', onclick: () => { Object.assign(app.ui.filtro, { cat: c.id, region: '', q: '' }); app.saveUI(); app.emit('ir', 'lista'); } },
        h('span', { class: 'dot', style: { '--c': c.color }, 'aria-hidden': 'true' }), c.nombre),
      progressBar(n.done, n.total, `${c.nombre}: ${t('comun.de', { n: n.done, total: n.total })}`),
      h('span', { class: 'count' }, `${n.done} / ${n.total}`)));
  }
  root.append(h('h3', null, t('progreso.porcategoria')), catList);

  // Region × category table
  const regs = app.catalog.regiones;
  const table = h('table', { class: 'grid-table' },
    h('caption', null, t('progreso.tabla')),
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, t('item.region')), cats.map((c) => h('th', { scope: 'col', title: c.nombre }, c.nombre)))),
    h('tbody', null, [...regs.map((r) => r.id), 'global'].map((rid) => {
      const inReg = items.filter((i) => app.catalog.inRegion(i, rid));
      if (!inReg.length && !app.regionVisible(rid)) return null;
      return h('tr', null, h('th', { scope: 'row' }, app.regionName(rid)), cats.map((c) => {
        const arr = inReg.filter((i) => i.cat === c.id);
        if (!arr.length) return h('td', { class: 'na' }, '·');
        const n = app.progress.counts(arr);
        return h('td', { class: n.done === n.total ? 'full' : '' },
          h('button', { type: 'button', class: 'cell', 'aria-label': t('progreso.catregion', { cat: c.nombre, region: app.regionName(rid), n: n.done, total: n.total }), onclick: () => { Object.assign(app.ui.filtro, { cat: c.id, region: rid, q: '' }); app.saveUI(); app.emit('ir', 'lista'); } }, `${n.done}/${n.total}`));
      }));
    })));
  root.append(h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': t('progreso.tabla') }, table));

  // Trophies
  const tro = app.progress.sigue('trofeo') ? app.catalog.items.filter((i) => i.cat === 'trofeo') : [];
  if (tro.length) {
    const n = app.progress.counts(tro);
    const ul = h('ul', { class: 'trophies' });
    for (const it of tro) {
      const st = app.progress.status(it.id);
      const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
      cb.checked = st.done;
      cb.disabled = st.done && !st.own;
      cb.addEventListener('change', () => app.progress.set(it.id, cb.checked));
      const vis = app.visible(it) && !(it.spoiler && app.ui.spoiler != null && !app.regionVisible(it.region));
      ul.append(h('li', { class: 'trophy tipo-' + it.tipo + (st.done ? ' done' : '') },
        h('span', { class: 'check' }, cb),
        h('button', { type: 'button', class: 'item-body', onclick: () => openDetail(it.id) },
          h('span', { class: 'names' }, vis ? nameNodes(it) : h('span', { class: 'name' }, t('progreso.trofeo.oculto'))),
          h('span', { class: 'meta' }, h('span', { class: 'badge tipo-' + it.tipo }, it.tipo_txt),
            it.perdible ? h('span', { class: 'badge perd' }, t('item.perdible')) : h('span', { class: 'badge' }, t('progreso.nosepierde')),
            h('span', { class: 'badge ng' }, t('progreso.conviene', { partida: { primera: t('progreso.conviene.primera'), cualquiera: t('progreso.conviene.cualquiera'), ngp: 'NG+' }[it.requisitos?.partida] || it.requisitos?.partida }))),
          vis ? h('span', { class: 'how' }, app.sinSpoilers(it.pasos[0])) : null)));
    }
    root.append(h('h3', { id: 'prog-trofeos' }, `${t('progreso.trofeos')} · ${n.done} / ${n.total}`), ul);
  }

  root.append(lilyBox());

  renderMechanics(root);
}
