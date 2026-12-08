import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { progressBar, plainName } from './common.js';
import { openDetail } from './detail.js';
import { renderMechanics } from './mechanics.js';

let root;

export function initProgressView(el) {
  root = el;
  app.on('progreso', () => { if (app.ui.vista === 'progreso') render(); });
  app.on('spoiler', () => { if (app.ui.vista === 'progreso') render(); });
}

// Registro de la barra de Lily: el juego no deja consultarla, así que el jugador anota el último % que vio.
function lilyBox() {
  const pid = app.progress.active.id;
  app.ui.lily = app.ui.lily || {};
  const items = app.catalog.items.filter((i) => i.lily && app.visible(i));
  const cnt = (cat) => { const a = items.filter((i) => i.cat === cat); return `${app.progress.counts(a).done}/${a.length}`; };
  const inp = h('input', { type: 'number', min: '0', max: '100', step: '0.1', inputmode: 'decimal', id: 'lily-pct', 'aria-label': 'Último porcentaje de la barra de Lily que viste', value: app.ui.lily[pid] ?? '' });
  inp.addEventListener('change', () => {
    const v = inp.value === '' ? null : Math.max(0, Math.min(100, Number(inp.value)));
    if (v == null) delete app.ui.lily[pid]; else app.ui.lily[pid] = v;
    app.saveUI();
    render();
  });
  const v = app.ui.lily[pid];
  return h('section', { class: 'mech', id: 'mec-lily-registro' },
    h('h3', null, 'Tu barra de Lily'),
    h('p', { class: 'small' }, 'El juego no la muestra en un menú: aparece cuando sube. Anota aquí el último porcentaje que viste (se guarda por partida).'),
    h('label', { class: 'field' }, h('span', null, 'Último porcentaje visto'), inp),
    v != null ? progressBar(v, 100, `Barra de Lily: ${v}%`) : null,
    v != null ? h('p', { class: 'small' }, v >= 100 ? 'Al 100%: se abre Eidos 9 y el final Creando nuevos recuerdos.' : `Te falta ${Math.round((100 - v) * 10) / 10}% para el 100%.`) : null,
    h('p', { class: 'small muted' }, `Lo que la sube en esta partida: memory sticks ${cnt('memory-stick')}, documentos ${cnt('documento')}, latas ${cnt('lata')}; misiones de Lily ${cnt('mision')} (Taboo y Looking at You).`));
}

export function render() {
  if (!root) return;
  clear(root);
  const items = app.catalog.items.filter((i) => app.visible(i));
  const all = app.progress.counts(items);
  const secs = (app.catalog.mecanicas?.secciones || []).filter((x) => !x.region || app.regionVisible(x.region));
  root.append(h('nav', { class: 'toc', 'aria-label': 'Secciones de progreso' },
    h('a', { href: '#prog-trofeos' }, 'Trofeos'), h('a', { href: '#mec-lily-registro' }, 'Tu barra de Lily'),
    secs.map((x) => h('a', { href: '#mec-' + x.id }, app.sinSpoilers(x.titulo)))));
  root.append(h('h2', null, t('progreso.titulo') + ' · ' + app.progress.active.nombre),
    h('p', { class: 'big-num' }, h('strong', null, `${all.done} / ${all.total}`), ` (${all.total ? Math.round((all.done / all.total) * 100) : 0}%)`),
    progressBar(all.done, all.total));

  // Por categoría
  const cats = app.catalog.categorias.filter((c) => items.some((i) => i.cat === c.id));
  const catList = h('ul', { class: 'cat-progress' });
  for (const c of cats) {
    const arr = items.filter((i) => i.cat === c.id);
    const n = app.progress.counts(arr);
    catList.append(h('li', null,
      h('button', { type: 'button', class: 'linklike', onclick: () => { app.ui.filtro = { ...app.ui.filtro, cat: c.id, region: '' }; app.saveUI(); app.emit('ir', 'lista'); } },
        h('span', { class: 'dot', style: { '--c': c.color }, 'aria-hidden': 'true' }), c.nombre),
      h('span', { class: 'count' }, `${n.done} / ${n.total}`),
      progressBar(n.done, n.total, `${c.nombre}: ${n.done} de ${n.total}`)));
  }
  root.append(h('h3', null, t('progreso.porcategoria')), catList);

  // Tabla región × categoría
  const regs = app.catalog.regiones;
  const table = h('table', { class: 'grid-table' },
    h('caption', null, t('progreso.tabla')),
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Región'), cats.map((c) => h('th', { scope: 'col', title: c.nombre }, c.nombre)))),
    h('tbody', null, [...regs.map((r) => r.id), 'global'].map((rid) => {
      const inReg = items.filter((i) => app.catalog.inRegion(i, rid));
      if (!inReg.length && !app.regionVisible(rid)) return null;
      return h('tr', null, h('th', { scope: 'row' }, app.regionName(rid)), cats.map((c) => {
        const arr = inReg.filter((i) => i.cat === c.id);
        if (!arr.length) return h('td', { class: 'na' }, '·');
        const n = app.progress.counts(arr);
        return h('td', { class: n.done === n.total ? 'full' : '' },
          h('button', { type: 'button', class: 'cell', 'aria-label': `${c.nombre} en ${app.regionName(rid)}: ${n.done} de ${n.total}`, onclick: () => { app.ui.filtro = { ...app.ui.filtro, cat: c.id, region: rid }; app.saveUI(); app.emit('ir', 'lista'); } }, `${n.done}/${n.total}`));
      }));
    })));
  root.append(h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': t('progreso.tabla') }, table));

  // Trofeos
  const tro = app.catalog.items.filter((i) => i.cat === 'trofeo');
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
          h('span', { class: 'names' }, h('span', { class: 'name' }, vis ? it.nombre_es : 'Trofeo oculto (spoiler)'), vis ? h('span', { class: 'name-es', lang: 'en' }, it.nombre_en) : null),
          h('span', { class: 'meta' }, h('span', { class: 'badge tipo-' + it.tipo }, it.tipo),
            it.perdible ? h('span', { class: 'badge perd' }, t('item.perdible')) : h('span', { class: 'badge' }, 'No se pierde'),
            h('span', { class: 'badge ng' }, 'Conviene: ' + ({ primera: 'primera partida', cualquiera: 'cualquier partida', ngp: 'NG+' }[it.requisitos?.partida] || it.requisitos?.partida))),
          vis ? h('span', { class: 'how' }, app.sinSpoilers(it.pasos[0])) : null)));
    }
    root.append(h('h3', { id: 'prog-trofeos' }, `Trofeos · ${n.done} / ${n.total}`), ul);
  }

  root.append(lilyBox());

  renderMechanics(root);
}
