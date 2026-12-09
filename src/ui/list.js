import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { plain } from '../core/slug.js';
import { nameNodes, itemBadges, progressBar, counter, plainName } from './common.js';
import { openDetail } from './detail.js';
import { profileName } from '../core/progress.js';

const PAGE = 120;
let shown = PAGE;
let root;

export function initList(el) {
  root = el;
  app.on('progreso', () => { if (app.ui.vista === 'lista') render(); });
  app.on('spoiler', () => { fillSelects(); render(); });
  app.on('seguimiento', () => { fillSelects(); render(); });
  app.on('idioma', build);
  build();
}

function build() {
  const f = app.ui.filtro;
  const regionSel = h('select', { id: 'f-region', 'aria-label': t('filtro.region') });
  const catSel = h('select', { id: 'f-cat', 'aria-label': t('filtro.categoria') });
  const q = h('input', { id: 'f-q', type: 'search', placeholder: t('filtro.buscar.ph'), 'aria-label': t('filtro.buscar'), autocomplete: 'off', value: f.q || '' });
  const ocultar = h('input', { id: 'f-ocultar', type: 'checkbox' });
  ocultar.checked = !!f.ocultar;
  const sinVer = h('input', { id: 'f-sinver', type: 'checkbox' });
  sinVer.checked = !!f.sinVerificar;

  const filters = h('div', { class: 'filters' },
    h('div', { class: 'row' }, q),
    h('div', { class: 'row two' }, regionSel, catSel),
    h('div', { class: 'row toggles' },
      h('label', { class: 'toggle' }, ocultar, h('span', null, t('filtro.ocultar'))),
      h('label', { class: 'toggle' }, sinVer, h('span', null, t('filtro.sinverificar')))),
  );
  const chips = h('div', { class: 'cat-chips', role: 'group', 'aria-label': t('filtro.categoria') });
  const summary = h('div', { class: 'list-summary', 'aria-live': 'polite' });
  const list = h('div', { class: 'list', id: 'lista-items' });
  root.replaceChildren(root.querySelector('h2'), filters, chips, summary, list);

  const upd = () => { shown = PAGE; app.saveUI(); render(); };
  q.addEventListener('input', () => { f.q = q.value; upd(); });
  regionSel.addEventListener('change', () => { f.region = regionSel.value; upd(); });
  catSel.addEventListener('change', () => { f.cat = catSel.value; upd(); });
  ocultar.addEventListener('change', () => { f.ocultar = ocultar.checked; upd(); });
  sinVer.addEventListener('change', () => { f.sinVerificar = sinVer.checked; upd(); });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    f.cat = f.cat === b.dataset.cat ? '' : b.dataset.cat;
    catSel.value = f.cat;
    upd();
  });

  list.addEventListener('change', (e) => {
    const cb = e.target.closest('input[type=checkbox][data-id]');
    if (!cb) return;
    app.progress.set(cb.dataset.id, cb.checked);
  });
  list.addEventListener('click', (e) => {
    const more = e.target.closest('button[data-more]');
    if (more) { shown += PAGE; render(); return; }
    const open = e.target.closest('[data-open]');
    if (open) openDetail(open.dataset.open);
  });

  fillSelects();
  render();
}

function fillSelects() {
  const f = app.ui.filtro;
  const regionSel = root.querySelector('#f-region');
  const catSel = root.querySelector('#f-cat');
  clear(regionSel).append(h('option', { value: '' }, t('filtro.region.todas')),
    h('option', { value: 'global' }, t('region.general.filtro')),
    ...app.catalog.regiones.map((r) => h('option', { value: r.id }, app.regionName(r.id))));
  regionSel.value = f.region || '';
  const cats = app.catalog.categorias.filter((c) => app.catalog.items.some((i) => i.cat === c.id));
  const opt = (c) => h('option', { value: c.id }, c.nombre);
  const fuera = cats.filter((c) => !app.progress.sigue(c.id));
  // The ones not tracked go apart, at the end: picking one shows it anyway.
  clear(catSel).append(h('option', { value: '' }, t('filtro.categoria.todas')), ...cats.filter((c) => app.progress.sigue(c.id)).map(opt),
    fuera.length ? h('optgroup', { label: t('seguir.nosigues.grupo') }, fuera.map(opt)) : null);
  catSel.value = f.cat || '';
}

export function filteredItems() {
  const f = app.ui.filtro;
  const words = plain(f.q).split(/\s+/).filter(Boolean);
  let ocultosSpoiler = 0;
  let noSigue = 0;
  const out = [];
  for (const it of app.catalog.items) {
    if (f.region && !app.catalog.inRegion(it, f.region)) continue;
    if (f.cat && it.cat !== f.cat) continue;
    if (!app.visible(it)) { ocultosSpoiler++; continue; }
    // What isn't tracked stays out, unless the player looks for it by name or picks its category.
    if (!f.cat && !words.length && !app.progress.sigue(it)) { noSigue++; continue; }
    if (f.sinVerificar && it.verificado) continue;
    if (words.length && !words.every((w) => it._q.includes(w))) continue;
    out.push(it);
  }
  return { items: out, ocultosSpoiler, noSigue };
}

export function render() {
  if (!root) return;
  const f = app.ui.filtro;
  const { items, ocultosSpoiler, noSigue } = filteredItems();
  const { done, total } = app.progress.counts(items);

  // Category chips with their count for the filtered region.
  const chips = root.querySelector('.cat-chips');
  clear(chips);
  for (const c of app.catalog.categorias) {
    if (!app.progress.sigue(c.id) && f.cat !== c.id) continue;
    const ofCat = app.catalog.items.filter((i) => i.cat === c.id && (!f.region || app.catalog.inRegion(i, f.region)) && app.visible(i));
    if (!ofCat.length) continue;
    const cnt = app.progress.counts(ofCat);
    chips.append(h('button', { type: 'button', class: 'chip' + (f.cat === c.id ? ' on' : ''), 'data-cat': c.id, 'aria-pressed': f.cat === c.id ? 'true' : 'false', style: { '--c': c.color } },
      h('span', { class: 'dot', 'aria-hidden': 'true' }), c.nombre, ' ', h('small', null, `${cnt.done}/${cnt.total}`)));
  }

  const summary = root.querySelector('.list-summary');
  clear(summary).append(
    h('div', { class: 'sum-line' }, h('strong', null, `${done} / ${total}`), ' ' + t('lista.conseguidos'), ocultosSpoiler ? h('span', { class: 'muted' }, ' · ' + t('lista.ocultos', { n: ocultosSpoiler })) : null,
      noSigue ? h('span', { class: 'muted' }, ' · ' + t('seguir.nosigues', { n: noSigue }) + ' · ') : null,
      noSigue ? h('button', { type: 'button', class: 'linklike', id: 'ir-seguir', onclick: () => app.emit('ir-mas', 'sec-seguir') }, t('seguir.cambiar')) : null),
    progressBar(done, total, t('lista.resumen', { n: done, total })),
  );

  if (app.progress.perfiles.every((p) => !Object.keys(p.checked).length)) {
    summary.append(h('button', { type: 'button', class: 'btn wide', id: 'ir-importar', onclick: () => app.emit('ir-mas', 'sec-importar') }, '📂 ' + t('lista.importar')));
  }

  const list = root.querySelector('#lista-items');
  clear(list);
  const visibles = f.ocultar ? items.filter((it) => !app.progress.isDone(it.id)) : items;
  if (!items.length) { list.append(h('p', { class: 'empty' }, t('lista.vacia'))); return; }
  if (!visibles.length) { list.append(h('p', { class: 'empty' }, t('lista.todo'))); return; }

  // Groups by region and category, with a counter per group.
  const groups = new Map();
  for (const it of visibles) {
    const key = (f.region || it.region) + '|' + it.cat;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  let count = 0;
  for (const [key, arr] of groups) {
    if (count >= shown) break;
    const [region, cat] = key.split('|');
    const all = items.filter((i) => (f.region || i.region) === region && i.cat === cat);
    const c = app.progress.counts(all);
    const catDef = app.catalog.CAT.get(cat);
    const ul = h('ul', { class: 'items' });
    for (const it of arr) {
      if (count >= shown) break;
      ul.append(row(it));
      count++;
    }
    list.append(h('section', { class: 'group', 'aria-label': `${catDef.nombre} · ${app.regionName(region)}` },
      h('h3', { class: 'group-head' }, h('span', { class: 'dot', style: { '--c': catDef.color }, 'aria-hidden': 'true' }), `${catDef.nombre} · ${app.regionName(region)}`, counter(c.done, c.total)),
      ul));
  }
  if (count < visibles.length) {
    list.append(h('p', { class: 'muted center' }, t('lista.mostrando', { n: count, total: visibles.length })),
      h('button', { type: 'button', class: 'btn wide', 'data-more': '1' }, t('lista.mas')));
  }
}

function row(it) {
  const st = app.progress.status(it.id);
  const disp = app.disponible(it);
  const cb = h('input', { type: 'checkbox', 'data-id': it.id, id: 'cb-' + it.id, 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
  cb.checked = st.done;
  if (st.done && !st.own) { cb.disabled = true; cb.title = t('perfil.heredado', { perfil: profileName(st.desde) }); }
  return h('li', { class: 'item' + (st.done ? ' done' : '') + (disp ? '' : ' unavailable') },
    h('span', { class: 'check' }, cb),
    h('button', { type: 'button', class: 'item-body', 'data-open': it.id, 'aria-label': t('item.detallesde', { nombre: plainName(it) }) },
      h('span', { class: 'names' }, nameNodes(it)),
      h('span', { class: 'meta' }, itemBadges(it),
        st.done && !st.own ? h('span', { class: 'badge inh' }, t('perfil.heredado', { perfil: profileName(st.desde) })) : null,
        !disp ? h('span', { class: 'badge ng' }, t('item.nodisponible')) : null),
      it.pasos?.length && app.visible(it) ? h('span', { class: 'how' }, app.sinSpoilers(it.pasos[0])) : null),
  );
}
