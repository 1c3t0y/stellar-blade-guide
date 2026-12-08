import { app } from '../app.js';
import { h, t } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { fullName } from '../core/catalog.js';

export const plainName = fullName;

export function catOf(it) { return app.catalog.CAT.get(it.cat); }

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
