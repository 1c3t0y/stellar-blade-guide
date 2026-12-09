// "Pregúntale a la guía" (Ask the guide): in-app assistant, only when running as a Claude artifact with the
// `sample` capability. Runtime contract:
//  - const sample = await claude.use("sample") → null if unavailable: the panel doesn't appear.
//  - await sample(input, { tools, onText, signal, modelTier, cache:false }) → { text, truncated }.
//  - sample has no memory: every call carries the instructions, the short history and the context.
//  - Errors { code }: not_granted → hide the panel; rate_limited → wait and tell the player; never retry in a loop.
//  - The first call asks for consent: it only happens when the player taps "Enviar" (Send) or a suggested question.
// There is one panel: part of the page in the Claude tab, floating over the other tabs.
import { app } from '../app.js';
import { h, t, clear, toast } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { profileName } from '../core/progress.js';
import { nombresCats } from '../core/seguimiento.js';
import { createTools } from '../core/tools.js';
import { effectivePos } from '../core/nearby.js';
import { plainName } from '../ui/common.js';
import { showItems, countItems } from '../ui/map.js';
import INSTRUCCIONES_ES from '../../claude/ASSISTANT-INSTRUCTIONS.es.md?raw';
import INSTRUCCIONES_EN from '../../claude/ASSISTANT-INSTRUCTIONS.md?raw';

const HISTORIAL = 8; // previous messages sent with each call
let sample = null;
let panel, log, input, sendBtn, stopBtn, status, confirmBox, welcome;
let abierto = false; // the floating panel is open
let sugerido = ''; // last question the guide wrote in the box
let history = [];
let busy = false;
let controller = null;
let cooldownUntil = 0;

export async function initAssistant() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') return; // outside Claude: no assistant
  try {
    sample = await c.use('sample');
  } catch {
    sample = null;
  }
  if (!sample || typeof sample !== 'function') return;
  buildPanel();
  app.on('idioma', buildPanel);
  app.on('vista', place);
  document.getElementById('btn-preguntar').addEventListener('click', () => toggle(true));
  setAvailable(true);
}

export const hayAsistente = () => !!sample;

// One Claude button at a time: the panel already includes "Llevar a Claude".
function setAvailable(si) {
  document.getElementById('btn-preguntar').hidden = !si;
  document.getElementById('btn-llevar').hidden = si;
  document.body.classList.toggle('con-chat', si);
  place();
}

const enPestana = () => app.ui.vista === 'claude';

function place() {
  if (enPestana()) abierto = false;
  const host = enPestana() && sample ? document.getElementById('claude-chat') : document.body;
  if (panel.parentElement !== host) host.append(panel);
  panel.classList.toggle('docked', enPestana());
  panel.hidden = !sample || !(enPestana() || abierto);
  document.getElementById('btn-preguntar').setAttribute('aria-expanded', String(abierto));
  log.scrollTop = log.scrollHeight;
}

/** Leaves a question written in the box; the player sends it. A draft of theirs is kept. */
export function preguntar(texto) {
  const propio = input.value.trim() && input.value !== sugerido ? input.value.trimEnd() + '\n' : '';
  input.value = propio + texto;
  sugerido = input.value;
  toggle(true);
}

function verEnMapa(ids) {
  abierto = window.matchMedia('(min-width: 900px)').matches; // on a phone the panel would cover the map
  app.emit('mostrar', { ids });
}

function toggle(open) {
  abierto = open;
  place();
  if (open) input.focus();
}

function hideForever(msg) {
  sample = null;
  setAvailable(false);
  if (msg) toast(msg);
}

// Also runs when the language changes: the conversation, the draft and a pending confirmation stay.
function buildPanel() {
  const first = !panel;
  const draft = input?.value || '';
  panel = document.getElementById('asistente');
  if (first) {
    log = h('div', { class: 'msgs', role: 'log', 'aria-live': 'polite' });
    confirmBox = h('div', { class: 'confirm', hidden: true, role: 'alertdialog' });
  }
  log.setAttribute('aria-label', t('asist.conversacion'));
  confirmBox.setAttribute('aria-label', t('asist.confirmar'));
  input = h('textarea', { rows: '2', placeholder: t('asist.ph'), 'aria-label': t('asist.mensaje') });
  input.value = draft;
  sendBtn = h('button', { type: 'submit', class: 'btn primary' }, t('asist.enviar'));
  stopBtn = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => controller?.abort() }, t('asist.detener'));
  status = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const form = h('form', { class: 'ask' }, input, sendBtn, stopBtn);
  form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  welcome = h('div', { class: 'welcome' },
    h('p', { class: 'small muted' }, t('asist.ayuda')),
    h('div', { class: 'sugs', role: 'group', 'aria-label': t('sug.titulo') },
      ['sug.cerca', 'sug.ruta', 'sug.perder', 'sug.consegui'].map((k) => h('button', { type: 'button', class: 'btn small', onclick: () => {
        if (k === 'sug.consegui') preguntar(t(k).replace('…', ' ')); else send(t(k));
      } }, t(k)))));
  welcome.hidden = log.childElementCount > 0;
  clear(panel).append(
    h('div', { class: 'assistant-head' }, h('strong', null, '✦ ' + t('claude.preguntar')),
      h('button', { type: 'button', class: 'btn small', onclick: () => app.emit('llevar-a-claude', input.value) }, '↗ ' + t('claude.llevar')),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('asist.cerrar'), onclick: () => toggle(false) }, '✕')),
    welcome, log, confirmBox, form, status);
  setBusy(busy);
}

function contexto() {
  const c = app.ui.cerca;
  const reg = app.catalog.REG.get(app.ui.vista === 'mapa' ? app.ui.mapa.region : c.region);
  const lines = [t('ctx.titulo')];
  lines.push(t('ctx.partida', { nombre: profileName(app.progress.active), tipo: app.progress.active.partida }));
  const seg = app.progress.seguimiento;
  if (seg.cats) lines.push(t('ctx.seguir', { nombre: seg.nombre, lista: nombresCats(seg.cats, app.catalog) }));
  if (reg) lines.push(t('ctx.region', { region: reg.nombre }));
  if (c.campamento && c.region === reg?.id) lines.push(t('ctx.campamento', { camp: app.catalog.BY_ID.get(c.campamento)?.nombre_en }));
  else if (c.origen && c.region === reg?.id) lines.push(t('ctx.punto', c.origen));
  const regiones = app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => r.nombre).join(', ');
  if (app.ui.spoiler != null) lines.push(t('ctx.spoilers', { regiones }));
  lines.push(t('ctx.regiones', { regiones }));
  return lines.join('\n');
}

function addMsg(role, text) {
  const el = h('div', { class: 'msg msg-' + role });
  el.textContent = text;
  welcome.hidden = true;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

/** Turns the answer's text into nodes: plain text + "Ver en el mapa" (See on the map) buttons for known IDs. */
export function renderAnswer(el, text) {
  clear(el);
  const re = /\b([a-z]{1,3}-[a-z0-9]+(?:-[a-z0-9]+)*)\b/g;
  let last = 0;
  let m;
  const seen = new Set();
  while ((m = re.exec(text))) {
    const id = app.catalog.resolve(m[1]);
    if (!id) continue;
    el.append(document.createTextNode(text.slice(last, m.index)));
    const it = app.catalog.BY_ID.get(id);
    const hasPos = !!effectivePos(it, app.puntos.mover, app.catalog);
    if (hasPos && app.visible(it)) {
      el.append(h('button', { type: 'button', class: 'id-btn', 'data-id': id, title: t('item.vernombre', { nombre: plainName(it) }), onclick: () => verEnMapa([id]) }, '📍 ' + m[1]));
    } else {
      el.append(document.createTextNode(m[1]));
    }
    seen.add(id);
    last = m.index + m[0].length;
  }
  el.append(document.createTextNode(text.slice(last)));
  return [...seen];
}

function askConfirm(ids, value) {
  return new Promise((resolve) => {
    const names = ids.map((id) => plainName(app.catalog.BY_ID.get(id)));
    const done = (ok) => { confirmBox.hidden = true; clear(confirmBox); resolve(ok); };
    clear(confirmBox).append(
      h('p', null, h('strong', null, t(value ? 'asist.quieremarcar' : 'asist.quierequitar'))),
      h('ul', null, names.map((n) => h('li', null, n))),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn primary', id: 'asist-confirmar', onclick: () => done(true) }, t(value ? 'asist.simarcar' : 'asist.siquitar')),
        h('button', { type: 'button', class: 'btn', id: 'asist-cancelar', onclick: () => done(false) }, t('comun.no'))));
    if (panel.hidden) toggle(true); // the player went to another tab
    confirmBox.hidden = false;
    confirmBox.querySelector('#asist-confirmar').focus();
  });
}

function setBusy(b) {
  busy = b;
  sendBtn.hidden = b;
  stopBtn.hidden = !b;
  input.disabled = b;
}

async function send(sugerencia) {
  const text = sugerencia || input.value.trim();
  if (!text || busy || !sample) return;
  if (Date.now() < cooldownUntil) {
    status.textContent = t('asist.espera', { n: Math.ceil((cooldownUntil - Date.now()) / 1000) });
    return;
  }
  if (!sugerencia) input.value = '';
  const enMapa = new Set(); // points Claude wants to show while the player is reading the chat
  addMsg('user', text);
  const bubble = addMsg('bot', '…');
  setBusy(true);
  status.textContent = t('asist.pensando');
  controller = new AbortController();
  const tools = createTools({
    catalog: app.catalog,
    progress: app.progress,
    overrides: () => app.puntos.mover,
    visible: (it) => app.visible(it),
    tapar: app.ui.spoiler != null ? (s) => app.sinSpoilers(s) : undefined,
    confirm: askConfirm,
    show: (ids) => {
      if (abierto) { app.emit('ir', 'mapa'); return showItems({ ids }); }
      for (const id of ids) enMapa.add(id);
      return countItems({ ids });
    },
  });
  const messages = [
    { role: 'user', content: (lang() === 'en' ? INSTRUCCIONES_EN : INSTRUCCIONES_ES) + '\n\n' + contexto() },
    { role: 'assistant', content: t('asist.entendido') },
    ...history.slice(-HISTORIAL),
    { role: 'user', content: text },
  ];
  try {
    const res = await sample(messages, {
      tools,
      cache: false,
      modelTier: 'default',
      signal: controller.signal,
      onText: ({ text: partial }) => { if (typeof partial === 'string') bubble.textContent = partial; },
    });
    const answer = (res && typeof res.text === 'string' ? res.text : '').trim() || t('asist.sinrespuesta');
    renderAnswer(bubble, answer + (res?.truncated ? '\n\n' + t('asist.cortada') : ''));
    const { mostrados } = countItems({ ids: [...enMapa] });
    if (mostrados) bubble.append(h('button', { type: 'button', class: 'btn small ver-mapa', onclick: () => verEnMapa([...enMapa]) }, `📍 ${t('item.vermapa')} (${mostrados})`));
    history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
    status.textContent = '';
  } catch (e) {
    const code = e && e.code;
    if (controller.signal.aborted) {
      bubble.textContent = t('asist.detenido');
      status.textContent = '';
    } else if (code === 'not_granted') {
      app.emit('sin-asistente', text);
      hideForever(t('asist.sinpermiso'));
    } else if (code === 'rate_limited') {
      cooldownUntil = Date.now() + 30_000;
      bubble.textContent = t('asist.limite');
      status.textContent = t('asist.limite.estado');
    } else {
      bubble.textContent = t('asist.error', { msg: String((e && e.message) || e).slice(0, 200) });
      status.textContent = '';
    }
  } finally {
    controller = null;
    setBusy(false);
  }
}
