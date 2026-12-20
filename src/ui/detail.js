import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { nameNodes, itemBadges, plainName, catOf, notaPartida } from './common.js';
import { cadena } from '../core/variantes.js';
import { moverUno, destinoAnterior } from './anterior.js';
import { effectivePos } from '../core/nearby.js';
import { profileName } from '../core/progress.js';

let dlg;

export function initDetail() {
  dlg = document.getElementById('detalle');
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { lastFocus?.focus?.(); });
  app.on('progreso', () => { if (dlg.open && current) fill(current); });
}

let current = null;
let lastFocus = null;

export function openDetail(id) {
  const it = app.catalog.BY_ID.get(id);
  if (!it) return;
  current = id;
  lastFocus = document.activeElement;
  fill(id);
  if (!dlg.open) {
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  dlg.querySelector('.dlg-close')?.focus();
}

const PARTIDA_TXT = (p) => t('partida.' + (p || 'cualquiera'));

function fill(id) {
  const it = app.catalog.BY_ID.get(id);
  const vis = app.visible(it);
  const st = app.progress.status(id);
  const cb = h('input', { type: 'checkbox', id: 'dlg-cb', 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
  cb.checked = st.done;
  cb.disabled = st.done && !st.own;
  cb.addEventListener('change', () => app.progress.set(id, cb.checked));
  const S = (s) => app.sinSpoilers(s);

  const body = [];
  body.push(h('div', { class: 'dlg-head' },
    h('div', { class: 'names big' }, nameNodes(it)),
    h('button', { type: 'button', class: 'icon-btn dlg-close', 'aria-label': t('item.cerrar'), onclick: () => dlg.close() }, '✕')));
  body.push(h('div', { class: 'meta' }, itemBadges(it)));
  body.push(h('label', { class: 'toggle big-check' }, cb,
    h('span', null, st.done ? (st.own ? t('item.conseguido') : t('perfil.heredado', { perfil: profileName(st.desde) })) : t('item.marcarlo'))));

  if (!vis) {
    body.push(h('p', { class: 'muted' }, t('item.oculto.ayuda')));
  } else {
    const info = [];
    info.push(['item.region', app.regionName(it.region)]);
    if (it.zona) info.push(['item.zona', it.zona]);
    if (it.campamento) {
      const c = app.catalog.BY_ID.get(it.campamento);
      if (c) info.push(['item.campamento', c.nombre_en]);
    }
    if (it.codigo) info.push(['item.codigo', it.codigo]);
    body.push(h('dl', { class: 'facts' }, info.flatMap(([k, v]) => [h('dt', null, t(k)), h('dd', null, S(v))])));

    if (it.pasos?.length) {
      body.push(h('h3', null, t('item.comollegar')), h('ol', { class: 'steps' }, it.pasos.map((p) => h('li', null, S(p)))));
    }
    if (it.lugares) {
      const ls = it.lugares.map((l) => ({ l: app.catalog.LUGAR.get(l.id), n: l.fuentes.length })).filter(({ l }) => app.regionVisible(l.region));
      body.push(h('h3', null, t('item.carnada')), h('p', null, it.carnada),
        h('h3', null, t('item.pesca')),
        h('ul', { class: 'fish-spots' }, ls.map(({ l, n }) => h('li', null,
          h('button', { type: 'button', class: 'btn small', 'aria-label': t('item.vernombre', { nombre: l.nombre }), onclick: () => { dlg.close(); app.emit('mostrar', { ids: [it.id], lugar: l.id }); } }, '📍 ' + l.nombre),
          h('span', { class: 'muted small' }, n === 1 ? t('item.guias.1') : t('item.guias', { n }))))));
    }
    const req = it.requisitos || {};
    const reqRows = [];
    reqRows.push([t('item.partida'), PARTIDA_TXT(req.partida)]);
    if (req.habilidad?.length) reqRows.push([t('item.habilidad'), req.habilidad.join(', ')]);
    if (req.mision?.length) reqRows.push([t('item.mision'), req.mision.join(', ')]);
    if (req.otros?.length) reqRows.push([t('item.otros'), req.otros.join(', ')]);
    body.push(h('h3', null, t('item.requisitos')), h('dl', { class: 'facts' }, reqRows.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, S(v))])));
    // Outfit chain: the chest's outfits in order, which ones you have and what this playthrough gives.
    const c = cadena(app.catalog, it);
    if (c) {
      const nota = st.done ? null : notaPartida(it);
      body.push(h('h3', null, t('var.titulo')), h('p', { class: 'small muted' }, t('var.ayuda')),
        h('ol', { class: 'cadena' }, c.map((x) => h('li', { class: x.id === it.id ? 'actual' : null },
          x.id === it.id ? h('strong', null, S(x.nombre)) : h('button', { type: 'button', class: 'linklike', onclick: () => openDetail(x.id) }, S(x.nombre)),
          ' · ' + (x.grupo === 'base' ? t('var.base') : x.grupo === 'ngpp' ? 'NG++' : 'NG+'),
          app.progress.isDone(x.id) ? h('span', { class: 'badge inh' }, '✓ ' + t('var.tienes')) : null))),
        st.done ? null : h('p', { class: 'note' + (nota ? ' warn' : ''), role: 'note' }, nota ? nota + '.' : t('var.ahora')));
      // "Used" because an earlier outfit of the chain is marked in this playthrough: maybe it's from an earlier one.
      const e = st.done ? null : app.progress.enPartida(it);
      const destino = e?.estado === 'usado' && c.indexOf(e.otro) < c.indexOf(it) && app.progress.active.checked[e.otro.id] ? destinoAnterior() : null;
      if (destino) {
        body.push(h('div', { class: 'var-anterior' },
          h('button', { type: 'button', class: 'btn', id: 'var-anterior', onclick: () => { if (moverUno(e.otro)) dlg.querySelector('.dlg-close')?.focus(); } },
            t('var.anterior', { nombre: S(e.otro.nombre) })),
          h('p', { class: 'small muted' }, t('var.anterior.ayuda', { destino }))));
      }
    }
    if (it.premio) body.push(h('h3', null, t('item.premio')), h('p', null, S(it.premio)));
    if (it.contrasena) body.push(h('h3', null, t('item.contrasena')), h('p', { class: 'code' }, it.contrasena));
    if (it.discrepancia) body.push(h('div', { class: 'note warn', role: 'note' }, h('strong', null, t('item.discrepancia') + ': '), S(it.discrepancia)));
    if (it.notas) body.push(h('div', { class: 'note', role: 'note' }, h('strong', null, t('item.notas') + ': '), S(it.notas)));
    if (it.perdible && typeof it.perdible === 'string') body.push(h('div', { class: 'note warn', role: 'note' }, h('strong', null, t('item.perdible') + ': '), S(it.perdible)));
  }

  const pos = effectivePos(it, app.puntos.mover, app.catalog);
  const actions = h('div', { class: 'dlg-actions' });
  if (pos && vis && it.region && it.region !== 'global') {
    actions.append(h('button', { type: 'button', class: 'btn primary', onclick: () => { dlg.close(); app.emit('mostrar', { ids: [it.id] }); } }, '📍 ' + t('item.vermapa')));
    const via = pos.viaVariante && app.catalog.BY_ID.get(pos.viaVariante);
    if (via) { // a variant with no point of its own: the chest's, from another outfit of its chain
      actions.append(h('span', { class: 'muted small via-variante' }, t(it.obtencion === 'cofre' ? 'item.viavariante' : 'item.viavariante.sitio') + ' ',
        h('button', { type: 'button', class: 'linklike', id: 'dlg-via', onclick: () => openDetail(via.id) }, S(plainName(via)))));
    } else {
      actions.append(h('span', { class: 'muted small' }, pos.corregido ? t('item.corregida') : pos.precision === 'confirmada' ? t('item.confirmada') : t('item.aprox')));
    }
  } else {
    actions.append(h('span', { class: 'muted small' }, t('item.sinpunto')));
  }
  if (vis && !st.done) {
    actions.append(h('button', { type: 'button', class: 'btn', id: 'dlg-claude-btn', onclick: () => {
      lastFocus = null; // the focus goes to the question, not back to the list
      dlg.close();
      app.emit('preguntar', t('sug.objeto', { nombre: plainName(it), id: it.id }));
    } }, '✦ ' + t('claude.boton')));
  }
  body.push(actions);

  body.push(h('h3', null, t('item.fuentes')), h('ul', { class: 'sources' },
    (it.fuentes || []).map((fid) => {
      const f = app.catalog.FUENTE.get(fid);
      return f ? h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.nombre)) : h('li', null, fid);
    })));
  body.push(h('p', { class: 'muted small' }, `${catOf(it).singular} · ID ${it.id}`));

  clear(dlg).append(h('div', { class: 'dlg-body' }, body));
  dlg.setAttribute('aria-label', plainName(it));
}
