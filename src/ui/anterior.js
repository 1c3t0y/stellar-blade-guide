// "Did you get these in an earlier playthrough?": for a player whose whole history is in one NG+ playthrough
// (imported, from another tracker, or never created the first one). The guide can't tell where each mark was
// obtained, and an outfit marked in the active playthrough makes its chest "used" there, hiding the variant that is
// really theirs. The player says which ones are from before and they move to an earlier playthrough.
import { app } from '../app.js';
import { h, t, toast } from '../lib/dom.js';
import { marcasDeAntes } from '../core/variantes.js';
import { profileName } from '../core/progress.js';
import { plainName } from './common.js';

/** Where they'd go, in words: the playthrough above, or a new one created above. */
export function destinoAnterior() {
  const ant = app.progress.partidaAnterior();
  if (!ant) return null;
  return ant.nueva ? t('anterior.destino.nueva', { nombre: profileName(ant.perfil) }) : t('anterior.destino', { nombre: profileName(ant.perfil) });
}

const nombreDe = (id) => profileName(app.progress.perfiles.find((p) => p.id === id));

/** Moves one outfit (from its detail), with a notice that says where it went. */
export function moverUno(it) {
  const r = app.progress.moverAPartidaAnterior([it.id]);
  if (r) toast(t('var.movido', { nombre: app.sinSpoilers(it.nombre), partida: nombreDe(r.destino) }), { ms: 6000 });
  return r;
}

/**
 * The notice for Home and Progress, or null when there's nothing to ask (or the player said no for this
 * playthrough). `pre` keeps the IDs unique, since both views are in the page at once.
 */
export function avisoAnterior(pre) {
  const cands = marcasDeAntes(app.progress);
  const act = app.progress.active;
  if (!cands.length || app.ui.anteriorNo?.[act.id]) return null;
  const sec = h('section', { class: 'card aviso-anterior', id: pre + '-anterior', 'aria-labelledby': pre + '-anterior-h' },
    h('h3', { id: pre + '-anterior-h' }, t('anterior.titulo')),
    h('p', null, t('anterior.texto', { n: cands.length, partida: profileName(act), destino: destinoAnterior() })),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn primary', id: pre + '-anterior-elegir', onclick: () => abrirSelector() }, t('anterior.revisar')),
      h('button', { type: 'button', class: 'btn', onclick: () => {
        app.ui.anteriorNo = { ...(app.ui.anteriorNo || {}), [act.id]: true };
        app.saveUI();
        sec.remove();
        toast(t('anterior.no.hecho'));
      } }, t('anterior.no'))));
  return sec;
}

/** The list to choose from. Those whose variant is marked here too come already chosen. */
export function abrirSelector() {
  const cands = marcasDeAntes(app.progress);
  if (!cands.length) return;
  const destino = destinoAnterior();
  const cbs = [];
  const lista = h('ul', { class: 'anterior-lista' }, cands.map(({ it, seguro }) => {
    const cb = h('input', { type: 'checkbox', value: it.id, id: 'ant-' + it.id });
    cb.checked = seguro;
    cbs.push(cb);
    return h('li', null, h('label', { class: 'toggle' }, cb,
      h('span', null, plainName(it), seguro ? h('span', { class: 'badge inh' }, t('anterior.seguro')) : null)));
  }));
  const error = h('p', { class: 'small', role: 'alert', id: 'ant-error' });
  const todos = (v) => () => { for (const cb of cbs) cb.checked = v; };
  const dlg = h('dialog', { class: 'sheet', id: 'dlg-anterior', 'aria-labelledby': 'ant-titulo' });
  const form = h('form', { class: 'dlg-body' },
    h('h2', { id: 'ant-titulo' }, t('anterior.dlg.titulo')),
    h('p', { class: 'small' }, t('anterior.dlg.ayuda', { destino })),
    cands.some((c) => c.seguro) ? h('p', { class: 'small muted' }, t('anterior.seguro.ayuda')) : null,
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn small', onclick: todos(true) }, t('anterior.todos')),
      h('button', { type: 'button', class: 'btn small', onclick: todos(false) }, t('anterior.ninguno'))),
    lista, error,
    h('div', { class: 'row-btns' },
      h('button', { type: 'submit', class: 'btn primary', id: 'ant-mover' }, t('anterior.mover')),
      h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, t('comun.cancelar'))));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ids = cbs.filter((cb) => cb.checked).map((cb) => cb.value);
    if (!ids.length) { error.textContent = t('anterior.vacio'); return; }
    const r = app.progress.moverAPartidaAnterior(ids);
    dlg.close();
    if (r) toast(t('anterior.hecho', { n: r.movidos.length, partida: nombreDe(r.destino) }), { ms: 7000 });
  });
  dlg.append(form);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  (cbs.find((cb) => cb.checked) || cbs[0])?.focus();
}
