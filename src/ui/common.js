import { app } from '../app.js';
import { h, t } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { fullName } from '../core/catalog.js';
import { PARTIDAS } from '../core/progress.js';

export const plainName = fullName;

export function catOf(it) { return app.catalog.CAT.get(it.cat); }

/**
 * A group of chips in aligned rows (CSS grid). When they don't fit in a few rows, only those rows show, with a
 * last chip "Ver todas (N)" that opens the rest. The selected ones (.on) always show. It recomputes when the
 * width changes; the open/closed choice is kept per group (`clave`) while the page is open.
 */
const plegados = new WeakMap();
const abiertos = new Set();
export function plegar(cont, clave, { filas = 2, filasMovil = 3 } = {}) {
  let st = plegados.get(cont);
  if (!st) {
    st = { ancho: -1, boton: h('button', { type: 'button', class: 'chip chip-mas' }) };
    st.boton.addEventListener('click', () => {
      if (abiertos.has(st.clave)) abiertos.delete(st.clave); else abiertos.add(st.clave);
      aplicar(cont);
      st.boton.focus({ preventScroll: true });
    });
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (!cont.isConnected) { ro.disconnect(); return; } // redrawn: this group is gone
        if (cont.clientWidth !== st.ancho) aplicar(cont);
      });
      ro.observe(cont);
    }
    plegados.set(cont, st);
  }
  Object.assign(st, { clave, filas, filasMovil });
  aplicar(cont);
}

function aplicar(cont) {
  const st = plegados.get(cont);
  st.boton.remove();
  const chips = [...cont.children];
  for (const c of chips) c.hidden = false;
  st.ancho = cont.clientWidth;
  if (!st.ancho) return; // not on screen: it's measured when it shows
  const cols = getComputedStyle(cont).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
  const cap = cols * (window.innerWidth < 600 ? st.filasMovil : st.filas);
  if (chips.length <= cap) return;
  const abierto = abiertos.has(st.clave);
  st.boton.setAttribute('aria-expanded', String(abierto));
  st.boton.textContent = abierto ? t('chips.menos') : t('chips.todas', { n: chips.length });
  if (!abierto) {
    const caben = cap - 1;
    const onFuera = chips.filter((c, i) => i >= caben && c.classList.contains('on')).length;
    let quedan = caben - onFuera;
    for (const c of chips) {
      if (c.classList.contains('on')) continue;
      if (quedan > 0) quedan--; else c.hidden = true;
    }
  }
  cont.append(st.boton);
}

export function progressBar(done, total, label) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(done), 'aria-label': label || t('comun.de', { n: done, total }) },
    h('span', { class: 'bar-fill', style: { width: pct + '%' } }));
}

export function counter(done, total) {
  return h('span', { class: 'count' }, `${done} / ${total}`);
}

/** The item's name and, in Spanish, its name in the other language below. Applies spoiler-free mode. */
export function nameNodes(it) {
  if (!app.visible(it)) return [h('span', { class: 'name' }, t('item.oculto'))];
  const [l1, l2] = it.cat === 'trofeo' && lang() === 'es' ? ['es', 'en'] : ['en', 'es'];
  const nodes = [h('span', { class: 'name', lang: l1 }, app.sinSpoilers(it.nombre))];
  if (it.nombre2) nodes.push(h('span', { class: 'name-es', lang: l2 }, app.sinSpoilers(it.nombre2)));
  return nodes;
}

export function badge(text, cls = '') {
  return h('span', { class: 'badge ' + cls }, text);
}

/** Why an item isn't yours to take in the active playthrough (outfit chains, playthrough type), or null. */
export function notaPartida(it) {
  const e = app.progress.enPartida(it);
  if (e.estado === 'usado') return t('var.usado', { nombre: app.sinSpoilers(e.otro.nombre) });
  if (e.estado === 'antes') return t('var.antes', { nombre: app.sinSpoilers(e.otro.nombre) });
  if (e.estado === 'partida') return PARTIDAS[e.desde] && e.desde !== 'ng' ? t('var.partida', { partida: PARTIDAS[e.desde] }) : t('item.nodisponible');
  return null;
}

export function itemBadges(it) {
  const out = [];
  const cat = catOf(it);
  out.push(h('span', { class: 'chip-cat', style: { '--c': cat.color } }, cat.singular));
  if (it.region) out.push(badge(app.regionName(it.region), 'reg'));
  if (it.num) out.push(badge('#' + String(it.num).padStart(2, '0'), 'num'));
  if (it.codigo) out.push(badge(it.codigo, 'num'));
  if (it.tipo) out.push(badge(it.tipo_txt, 'tipo-' + it.tipo));
  const req = it.requisitos?.partida;
  if (req && req !== 'cualquiera' && req !== 'primera') out.push(badge(req === 'ngp' ? 'NG+' : req === 'ngpp' ? 'NG++' : req.toUpperCase(), 'ng'));
  if (!it.verificado) out.push(badge(t('item.sinverificar'), 'warn'));
  if (it.discrepancia) out.push(badge(t('item.nocoinciden'), 'warn'));
  if (it.lily) out.push(badge('Lily', 'lily'));
  if (it.perdible === true) out.push(badge(t('item.perdible'), 'perd'));
  return out;
}
