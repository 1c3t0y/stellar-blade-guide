// Claude integration:
//  - The Claude tab: where the player is, plus the chat (as an artifact) or "Llevar a Claude" (everywhere else).
//  - "Llevar a Claude" (all versions): builds a text with the playthrough, where the player is, what's
//    missing nearby and their question; copies it and opens claude.ai/new?q=...
//  - "Pregúntale a la guía" (only as an artifact, with the `sample` capability).
import { app } from '../app.js';
import { h, t, clear, toast, copyText, enArtifact } from '../lib/dom.js';
import { buildHandoffText, claudeUrl, MAX_CHARS } from '../core/handoff.js';
import { lang } from '../i18n/index.js';
import { initAssistant, hayAsistente, preguntar } from './assistant.js';

let pregunta = ''; // the question in the Claude tab, when there is no chat
let listo = !enArtifact(); // false while it isn't known yet if there is a chat

export async function initClaude() {
  document.getElementById('btn-llevar').addEventListener('click', () => openHandoff());
  app.on('llevar-a-claude', (q) => openHandoff(q));
  app.on('preguntar', (q) => (hayAsistente() ? preguntar(q) : openHandoff(q)));
  app.on('sin-asistente', (q) => { pregunta = q; setTimeout(renderTab); });
  app.on('vista', (v) => { if (v === 'claude') renderTab(); });
  app.on('spoiler', renderTab);
  app.on('idioma', renderTab); // also while hidden: it shouldn't keep the other language until it's opened
  await initAssistant();
  listo = true;
  renderTab();
}

// ---------- Claude tab ----------
function renderTab() {
  clear(document.getElementById('claude-lugar')).append(placePicker());
  const box = clear(document.getElementById('claude-llevar'));
  if (listo && !hayAsistente()) box.append(...handoffTab());
}

/** Where the player is. It's the same place the "Cerca" tab uses. */
function placePicker() {
  const c = app.ui.cerca;
  const regs = app.catalog.regiones.filter((r) => app.regionVisible(r.id));
  const region = regs.some((r) => r.id === c.region) ? c.region : regs[0].id;
  const regSel = h('select', { id: 'cl-region' }, regs.map((r) => h('option', { value: r.id }, r.nombre)));
  regSel.value = region;
  const campSel = campSelect('cl-camp', region, region === c.region ? c : {});
  const save = (cambio) => { app.ui.cerca = { ...app.ui.cerca, region: regSel.value, origen: null, ...cambio }; app.saveUI(); };
  regSel.addEventListener('change', () => { save({ campamento: '' }); renderTab(); document.getElementById('cl-region').focus(); });
  campSel.addEventListener('change', () => { save({ campamento: campSel.value }); renderTab(); document.getElementById('cl-camp').focus(); });
  return h('div', { class: 'row two' },
    h('label', { class: 'field' }, h('span', null, t('item.region')), regSel),
    h('label', { class: 'field' }, h('span', null, t('llevar.donde')), campSel));
}

function handoffTab() {
  const q = h('textarea', { id: 'cl-pregunta', class: 'pregunta', rows: '3', placeholder: t('llevar.pregunta.ph') });
  q.value = pregunta;
  q.addEventListener('input', () => { pregunta = q.value; });
  const { build, buttons, result, details } = handoffParts('cl', q, currentPlace);
  return [
    h('h3', null, t('claude.llevar')),
    h('p', { class: 'small muted' }, t('llevar.intro')),
    h('div', { class: 'sugs', role: 'group', 'aria-label': t('sug.titulo') }, ['sug.cerca', 'sug.ruta', 'sug.perder'].map((k) =>
      h('button', { type: 'button', class: 'btn small', onclick: () => { q.value = pregunta = t(k); build(); q.focus(); } }, t(k)))),
    h('label', { class: 'field' }, h('span', null, t('llevar.pregunta')), q),
    buttons, result, details,
    enArtifact() ? null : h('p', { class: 'note small' }, t('claude.web')),
  ].filter(Boolean);
}

// ---------- "Llevar a Claude" ----------
function currentPlace() {
  const c = app.ui.cerca;
  const region = (app.ui.vista === 'mapa' ? app.ui.mapa.region : c.region) || c.region || app.ui.mapa.region;
  const sameRegion = c.region === region;
  return { region, campamento: sameRegion ? c.campamento : '', origen: sameRegion ? c.origen : null };
}

function campSelect(id, region, { campamento, origen }) {
  const camps = app.catalog.camps(region).filter((x) => app.visible(x) && x.pos);
  const sel = h('select', { id }, h('option', { value: '' }, t(origen ? 'llevar.punto' : 'llevar.sincampamento')),
    camps.map((x) => h('option', { value: x.id }, x.nombre_en)));
  sel.value = camps.some((x) => x.id === campamento) ? campamento : '';
  return sel;
}

/** The text for Claude, its preview and the buttons that copy it. Shared by the Claude tab and the dialog. */
function handoffParts(prefix, q, getPlace) {
  const preview = h('textarea', { id: prefix + '-texto', class: 'texto', rows: '8', readonly: true, 'aria-label': t('llevar.texto') });
  const info = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const result = h('div', { class: 'note', hidden: true, role: 'status' });
  const build = () => {
    const { region, campamento, origen } = getPlace();
    const text = buildHandoffText({
      catalog: app.catalog, progress: app.progress, region,
      campamento: campamento || undefined, origen: (!campamento && origen) || undefined,
      pregunta: q.value, visible: (it) => app.visible(it), overrides: app.puntos.mover,
      ...(app.ui.spoiler != null ? {
        sinSpoilers: app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => r.nombre).join(', '),
        tapar: (s) => app.sinSpoilers(s),
      } : {}),
    });
    preview.value = text;
    info.textContent = t('llevar.caracteres', { n: text.length.toLocaleString(lang()), max: MAX_CHARS.toLocaleString(lang()) });
    return text;
  };
  q.addEventListener('input', build);
  const details = h('details', null, h('summary', null, t('llevar.ver')), preview, info);
  const go = async (abrir) => {
    const text = build();
    const copied = await copyText(text);
    if (!copied) {
      details.open = true;
      preview.focus();
      preview.select();
    }
    let msg = t(copied ? 'llevar.copiado' : 'llevar.nocopiado') + ' ';
    if (abrir) {
      const { url, completo } = claudeUrl(text);
      // An artifact can't open windows: the player taps the link.
      const abierto = !enArtifact();
      if (abierto) { try { window.open(url, '_blank', 'noopener'); } catch { /* the link remains */ } }
      msg += t(!abierto ? 'llevar.toca' : completo ? 'llevar.abierto' : 'llevar.largo');
      clear(result).append(msg, ' ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, t(abierto ? 'llevar.denuevo' : 'llevar.abrir')));
    } else {
      clear(result).append(msg + t('llevar.pegalo'));
    }
    result.hidden = false;
    toast(t(copied ? 'llevar.toast' : 'llevar.toast.mano'));
  };
  const buttons = h('div', { class: 'row-btns' },
    h('button', { type: 'button', class: 'btn primary', id: prefix + '-abrir', onclick: () => go(true) }, t('llevar.copiaryabrir')),
    h('button', { type: 'button', class: 'btn', id: prefix + '-copiar', onclick: () => go(false) }, t('llevar.solocopiar')));
  build();
  return { build, buttons, result, details };
}

export function openHandoff(preguntaInicial = '') {
  const dlg = document.getElementById('dlg-claude');
  const place = currentPlace();
  const regSel = h('select', { id: 'hc-region' },
    app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => h('option', { value: r.id }, r.nombre)));
  regSel.value = place.region;
  const aqui = () => (regSel.value === place.region ? place : {});
  let campSel = campSelect('hc-camp', regSel.value, aqui());
  const q = h('textarea', { id: 'hc-pregunta', class: 'pregunta', rows: '3', placeholder: t('llevar.pregunta.ph') });
  q.value = preguntaInicial;
  const { build, buttons, result, details } = handoffParts('hc', q, () => ({ region: regSel.value, campamento: campSel.value, origen: aqui().origen }));
  campSel.addEventListener('change', build);
  regSel.addEventListener('change', () => {
    const nuevo = campSelect('hc-camp', regSel.value, aqui());
    nuevo.addEventListener('change', build);
    campSel.replaceWith(nuevo);
    campSel = nuevo;
    build();
  });
  clear(dlg).append(h('div', { class: 'dlg-body' },
    h('div', { class: 'dlg-head' }, h('h2', null, t('claude.llevar')),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('item.cerrar'), onclick: () => dlg.close() }, '✕')),
    h('p', { class: 'small' }, t('llevar.intro')),
    h('div', { class: 'row two' }, h('label', { class: 'field' }, h('span', null, t('item.region')), regSel), h('label', { class: 'field' }, h('span', null, t('llevar.donde')), campSel)),
    h('label', { class: 'field' }, h('span', null, t('llevar.pregunta')), q),
    buttons, result, details,
  ));
  if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  q.focus();
}
