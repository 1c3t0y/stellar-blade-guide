// "Pregúntale a la guía": asistente dentro de la app, solo cuando corre como artifact de Claude con la
// capacidad `sample`. Contrato del runtime (ver contexto/CONTEXTO.md):
//  - const sample = await claude.use("sample") → null si no está disponible: el panel no aparece.
//  - await sample(input, { tools, onText, signal, modelTier, cache:false }) → { text, truncated }.
//  - sample no tiene memoria: en cada llamada van las instrucciones, el historial corto y el contexto.
//  - Errores { code }: not_granted → ocultar el panel; rate_limited → esperar y avisar; nunca reintentar en bucle.
//  - La primera llamada pide consentimiento: solo se hace cuando el jugador toca "Enviar".
import { app } from '../app.js';
import { h, clear, toast } from '../lib/dom.js';
import { createTools } from '../core/tools.js';
import { effectivePos } from '../core/nearby.js';
import { plainName } from '../ui/common.js';
import { showItems } from '../ui/map.js';
import INSTRUCCIONES from '../../claude/INSTRUCCIONES-ASISTENTE.md?raw';

const HISTORIAL = 8; // mensajes previos que se mandan en cada llamada
let sample = null;
let panel, log, input, sendBtn, stopBtn, status, confirmBox;
let history = [];
let busy = false;
let controller = null;
let cooldownUntil = 0;

export async function initAssistant() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') return; // fuera de Claude: no hay asistente
  try {
    sample = await c.use('sample');
  } catch {
    sample = null;
  }
  if (!sample || typeof sample !== 'function') return;
  buildPanel();
  const btn = document.getElementById('btn-preguntar');
  btn.hidden = false;
  btn.addEventListener('click', () => toggle(true));
}

function toggle(open) {
  panel.hidden = !open;
  document.getElementById('btn-preguntar').setAttribute('aria-expanded', String(open));
  if (open) input.focus();
}

function hideForever(msg) {
  if (panel) panel.hidden = true;
  const btn = document.getElementById('btn-preguntar');
  if (btn) btn.hidden = true;
  sample = null;
  if (msg) toast(msg);
}

function buildPanel() {
  panel = document.getElementById('asistente');
  log = h('div', { class: 'msgs', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversación' });
  input = h('textarea', { rows: '2', placeholder: 'Ej.: Estoy junto al teatro, ¿qué me falta aquí?', 'aria-label': 'Tu mensaje' });
  sendBtn = h('button', { type: 'submit', class: 'btn primary' }, 'Enviar');
  stopBtn = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => controller?.abort() }, 'Detener');
  status = h('p', { class: 'small muted', 'aria-live': 'polite' });
  confirmBox = h('div', { class: 'confirm', hidden: true, role: 'alertdialog', 'aria-label': 'Confirmar cambio' });
  const form = h('form', { class: 'ask' }, input, h('div', { class: 'row-btns' }, sendBtn, stopBtn,
    h('button', { type: 'button', class: 'btn small', onclick: () => app.emit('llevar-a-claude', input.value) }, '↗ Llevar a Claude')));
  form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  clear(panel).append(
    h('div', { class: 'assistant-head' }, h('strong', null, '✦ Pregúntale a la guía'),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Cerrar el asistente', onclick: () => toggle(false) }, '✕')),
    h('p', { class: 'small muted' }, 'Responde con los datos de la guía y tu progreso (sin búsqueda web). La primera vez Claude te pedirá permiso.'),
    log, confirmBox, form, status);
  panel.hidden = true;
}

function contexto() {
  const c = app.ui.cerca;
  const reg = app.catalog.REG.get(app.ui.vista === 'mapa' ? app.ui.mapa.region : c.region);
  const lines = ['Contexto actual de la guía (no lo leas al jugador):'];
  lines.push(`- Partida activa: ${app.progress.active.nombre} (${app.progress.active.partida}).`);
  if (reg) lines.push(`- Región que está viendo: ${reg.nombre}.`);
  if (c.campamento && c.region === reg?.id) lines.push(`- Eligió el campamento: ${app.catalog.BY_ID.get(c.campamento)?.nombre_en}.`);
  else if (c.origen && c.region === reg?.id) lines.push(`- Tocó el mapa en el punto x=${c.origen.x}, y=${c.origen.y}.`);
  if (app.ui.spoiler != null) {
    const vis = app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => r.nombre);
    lines.push(`- Modo sin spoilers: solo conoce estas regiones: ${vis.join(', ')}. No nombres jefes, regiones ni finales posteriores.`);
  }
  lines.push(`- Regiones de la guía: ${app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => r.nombre).join(', ')}.`);
  return lines.join('\n');
}

function addMsg(role, text) {
  const el = h('div', { class: 'msg msg-' + role });
  el.textContent = text;
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

/** Convierte el texto de la respuesta en nodos: texto plano + botones "Ver en el mapa" para los IDs conocidos. */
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
      el.append(h('button', { type: 'button', class: 'id-btn', 'data-id': id, title: `Ver ${plainName(it)} en el mapa`, onclick: () => app.emit('mostrar', { ids: [id] }) }, '📍 ' + m[1]));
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
      h('p', null, h('strong', null, value ? 'El asistente quiere marcar como conseguido:' : 'El asistente quiere quitar la marca de:')),
      h('ul', null, names.map((n) => h('li', null, n))),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn primary', id: 'asist-confirmar', onclick: () => done(true) }, value ? 'Sí, marcar' : 'Sí, quitar'),
        h('button', { type: 'button', class: 'btn', id: 'asist-cancelar', onclick: () => done(false) }, 'No')));
    confirmBox.hidden = false;
    confirmBox.querySelector('#asist-confirmar').focus();
  });
}

function setBusy(b) {
  busy = b;
  sendBtn.disabled = b;
  stopBtn.hidden = !b;
  input.disabled = b;
}

async function send() {
  const text = input.value.trim();
  if (!text || busy || !sample) return;
  if (Date.now() < cooldownUntil) {
    status.textContent = `Claude pidió esperar. Intenta de nuevo en ${Math.ceil((cooldownUntil - Date.now()) / 1000)} s.`;
    return;
  }
  input.value = '';
  addMsg('user', text);
  const bubble = addMsg('bot', '…');
  setBusy(true);
  status.textContent = 'Pensando…';
  controller = new AbortController();
  const tools = createTools({
    catalog: app.catalog,
    progress: app.progress,
    overrides: () => app.puntos.mover,
    visible: (it) => app.visible(it),
    confirm: askConfirm,
    show: (ids) => { app.emit('ir', 'mapa'); return showItems({ ids }); },
  });
  const messages = [
    { role: 'user', content: INSTRUCCIONES + '\n\n' + contexto() },
    { role: 'assistant', content: 'Entendido. Usaré las herramientas de la guía antes de responder.' },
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
    const answer = (res && typeof res.text === 'string' ? res.text : '').trim() || '(Sin respuesta.)';
    renderAnswer(bubble, answer + (res?.truncated ? '\n\n(La respuesta se cortó.)' : ''));
    history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
    status.textContent = '';
  } catch (e) {
    const code = e && e.code;
    if (controller.signal.aborted) {
      bubble.textContent = '(Detenido.)';
      status.textContent = '';
    } else if (code === 'not_granted') {
      hideForever('El asistente no tiene permiso en esta cuenta; se ocultó. Puedes usar "Llevar a Claude".');
    } else if (code === 'rate_limited') {
      cooldownUntil = Date.now() + 30_000;
      bubble.textContent = 'Claude pidió esperar un momento. Vuelve a intentar en unos 30 segundos.';
      status.textContent = 'Límite de uso alcanzado por ahora.';
    } else {
      bubble.textContent = 'No pude obtener respuesta: ' + String((e && e.message) || e).slice(0, 200) + '. Puedes intentar de nuevo o usar "Llevar a Claude".';
      status.textContent = '';
    }
  } finally {
    controller = null;
    setBusy(false);
  }
}
