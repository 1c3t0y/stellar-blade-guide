// "Cerca de mí": el jugador elige un campamento o toca el mapa, y ve lo que le falta ordenado por distancia.
import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { nearby, distanceLabel, nearestCamp } from '../core/nearby.js';
import { plainName, catOf } from './common.js';
import { openDetail } from './detail.js';

let root;

export function initNearbyView(el) {
  root = el;
  const regSel = h('select', { id: 'c-region', 'aria-label': t('filtro.region') });
  const campSel = h('select', { id: 'c-camp', 'aria-label': t('mapa.cerca.campamento') });
  const pick = h('button', { type: 'button', class: 'btn primary', id: 'c-pick' }, '📍 Tocar en el mapa');
  const chips = h('div', { class: 'cat-chips', id: 'c-cats', role: 'group', 'aria-label': 'Categorías a buscar' });
  const results = h('section', { class: 'near-panel', id: 'c-results', 'aria-live': 'polite' });
  root.append(
    h('p', { class: 'lead' }, 'Dime dónde estás y te digo lo que te falta alrededor, del más cercano al más lejano.'),
    h('div', { class: 'filters' },
      h('label', { class: 'field' }, h('span', null, t('filtro.region')), regSel),
      h('label', { class: 'field' }, h('span', null, t('mapa.cerca.campamento')), campSel),
      h('div', { class: 'row-btns' }, pick)),
    chips, results);

  regSel.addEventListener('change', () => {
    app.ui.cerca = { ...app.ui.cerca, region: regSel.value, campamento: '', origen: null };
    app.saveUI();
    fill();
  });
  campSel.addEventListener('change', () => {
    app.ui.cerca = { ...app.ui.cerca, campamento: campSel.value, origen: null };
    app.saveUI();
    renderResults();
  });
  pick.addEventListener('click', () => app.emit('cerca-en-mapa', app.ui.cerca.region));
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    const set = new Set(app.ui.cerca.cats || []);
    if (set.has(b.dataset.cat)) set.delete(b.dataset.cat); else set.add(b.dataset.cat);
    app.ui.cerca.cats = [...set];
    app.saveUI();
    fill();
  });
  app.on('progreso', () => { if (app.ui.vista === 'cerca') renderResults(); });
  app.on('spoiler', fill);
  fill();
}

export function refreshNearbyView() { if (root) fill(); }

function fill() {
  const c = app.ui.cerca;
  const regs = app.catalog.regiones.filter((r) => app.regionVisible(r.id));
  if (!regs.some((r) => r.id === c.region)) c.region = regs[0]?.id;
  const regSel = root.querySelector('#c-region');
  clear(regSel).append(...regs.map((r) => h('option', { value: r.id }, r.nombre)));
  regSel.value = c.region;
  const campSel = root.querySelector('#c-camp');
  const camps = app.catalog.camps(c.region).filter((x) => app.visible(x));
  clear(campSel).append(h('option', { value: '' }, camps.length ? t('mapa.cerca.elige') : 'Esta región aún no tiene campamentos cargados'),
    ...camps.map((x) => h('option', { value: x.id }, x.nombre_en)));
  campSel.value = c.campamento || '';
  const chips = root.querySelector('#c-cats');
  clear(chips);
  const sel = new Set(c.cats || []);
  for (const cat of app.catalog.categorias) {
    if (!app.catalog.items.some((i) => i.cat === cat.id && app.catalog.inRegion(i, c.region) && (i.pos || i.lugares || i.campamento))) continue;
    chips.append(h('button', { type: 'button', class: 'chip' + (sel.has(cat.id) ? ' on' : ''), 'data-cat': cat.id, 'aria-pressed': String(sel.has(cat.id)), style: { '--c': cat.color } },
      h('span', { class: 'dot', 'aria-hidden': 'true' }), cat.nombre));
  }
  renderResults();
}

function renderResults() {
  const c = app.ui.cerca;
  let res = null;
  if (c.origen || c.campamento) {
    try {
      res = nearby(app.catalog, app.progress, { region: c.region, origen: c.origen, campamento: c.campamento, categorias: c.cats, visible: (it) => app.visible(it), overrides: app.puntos.mover });
    } catch { res = null; }
  }
  renderNearby(root.querySelector('#c-results'), res, { region: c.region, enMapa: false });
}

/** Pinta la lista de pendientes cercanos. La usan la pestaña "Cerca" y el panel bajo el mapa. */
export function renderNearby(panel, res, { region, enMapa }) {
  clear(panel);
  const c = app.ui.cerca;
  if (!res) {
    panel.append(h('p', { class: 'muted' }, enMapa ? t('mapa.cerca.ayuda') : 'Elige un campamento o toca el mapa para empezar.'));
    if (enMapa) {
      const camps = app.catalog.camps(region).filter((x) => app.visible(x));
      if (camps.length) {
        const sel = h('select', { 'aria-label': t('mapa.cerca.campamento') }, h('option', { value: '' }, t('mapa.cerca.elige')), ...camps.map((x) => h('option', { value: x.id }, x.nombre_en)));
        sel.addEventListener('change', () => { app.ui.cerca = { ...c, region, campamento: sel.value, origen: null }; app.saveUI(); app.emit('cerca-cambio'); });
        panel.append(h('label', { class: 'field' }, h('span', null, t('mapa.cerca.campamento')), sel));
      }
    }
    return;
  }
  let lugar;
  if (c.campamento) lugar = 'el campamento ' + (app.catalog.BY_ID.get(c.campamento)?.nombre_en || '');
  else {
    const n = nearestCamp(app.catalog, region, res.origen, app.puntos.mover);
    lugar = n ? t('mapa.cerca.punto', { camp: n.c.nombre_en }) : 'el punto que tocaste';
  }
  panel.append(h('h3', null, t('mapa.cerca.resultado', { n: res.total })), h('p', { class: 'muted small' }, t('mapa.cerca.desde', { lugar })));
  if (!res.items.length) { panel.append(h('p', { class: 'empty' }, t('mapa.cerca.nada'))); return; }
  const ul = h('ol', { class: 'near-list' });
  for (const { it, d, dir, pos } of res.items) {
    const cat = catOf(it);
    const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
    cb.addEventListener('change', () => app.progress.set(it.id, cb.checked));
    ul.append(h('li', { class: 'near-item' },
      h('span', { class: 'check' }, cb),
      h('div', { class: 'near-body' },
        h('button', { type: 'button', class: 'linklike', onclick: () => openDetail(it.id) }, plainName(it)),
        h('div', { class: 'meta' },
          h('span', { class: 'chip-cat', style: { '--c': cat.color } }, cat.singular),
          h('span', { class: 'badge' }, `${distanceLabel(d)} · ${dir === 'aquí' ? 'aquí' : 'al ' + dir}`),
          pos.viaCampamento ? h('span', { class: 'badge warn' }, 'junto al campamento') : null,
          !it.verificado ? h('span', { class: 'badge warn' }, t('item.sinverificar')) : null),
        pos.lugar ? h('p', { class: 'how' }, `${app.catalog.LUGAR.get(pos.lugar).nombre_es} · ${it.carnada}`)
          : it.pasos?.[0] ? h('p', { class: 'how' }, app.sinSpoilers(it.pasos[0])) : null),
      h('button', { type: 'button', class: 'btn small', 'aria-label': `Ver ${plainName(it)} en el mapa`, onclick: () => app.emit('mostrar', { ids: [it.id], lugar: pos.lugar }) }, '📍')));
  }
  panel.append(ul);
  if (res.total > res.items.length) panel.append(h('p', { class: 'muted small' }, `Y ${res.total - res.items.length} más, más lejos.`));
}
