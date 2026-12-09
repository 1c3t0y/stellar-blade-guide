import { t } from '../i18n/index.js';

export { t };

/**
 * Creates elements safely: text always goes in as textContent, never as HTML.
 * h('a', { href, class: 'x', onclick }, 'text', anotherNode)
 */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, val] of Object.entries(v)) {
          if (p.startsWith('--')) el.style.setProperty(p, val); else el.style[p] = val;
        }
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'href') { if (isSafeUrl(v)) el.setAttribute('href', v); }
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

/** Only https:// URLs (and internal paths starting with #) become links. */
export function isSafeUrl(u) {
  return typeof u === 'string' && (/^https:\/\//i.test(u) || u.startsWith('#'));
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function $(sel, root = document) { return root.querySelector(sel); }

let liveTimer = null;
/** Announces a short message to screen readers and shows it as a toast. */
export function toast(msg, { error = false, ms = 3500 } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('error', error);
  el.hidden = false;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { el.hidden = true; }, ms);
}

/** Takes the notice away now, for example when the player moves on to something it would cover. */
export function hideToast() {
  const el = document.getElementById('toast');
  if (el) el.hidden = true;
  clearTimeout(liveTimer);
}

/** Running as a Claude artifact? confirm, prompt, window.open and normal downloads don't work there. */
/**
 * Redraws part of the page without moving it: keeps the scroll position and the focused control (found again by
 * its id or, if it's gone, the one now in its place). While it redraws, the part keeps its height, so the page
 * doesn't shrink and jump to the top.
 */
export function sinSaltar(el, fn) {
  const y = window.scrollY;
  const controles = () => (el ? [...el.querySelectorAll('input, button, select, a[href]')] : []);
  const activo = el && el.contains(document.activeElement) ? document.activeElement : null;
  const foco = activo ? { id: activo.id, i: controles().indexOf(activo) } : null;
  if (el) el.style.minHeight = el.offsetHeight + 'px';
  try {
    fn();
  } finally {
    if (el) el.style.minHeight = '';
    window.scrollTo(0, y);
    if (foco) {
      const otros = controles();
      const destino = (foco.id && document.getElementById(foco.id)) || (foco.i >= 0 ? otros[Math.min(foco.i, otros.length - 1)] : null);
      destino?.focus({ preventScroll: true });
    }
  }
}

export function enArtifact() { return !!window.claude && typeof window.claude.use === 'function'; }

/**
 * Asks inside the page (in an artifact, confirm and prompt don't exist).
 * Returns true or false depending on the button, the text if one was requested, or null if closed without choosing.
 */
export function ask({ texto, si = t('comun.si'), no = t('comun.cancelar'), campo = false, peligro = false }) {
  return new Promise((resolve) => {
    const input = campo ? h('input', { type: 'text', maxlength: '300', 'aria-label': texto }) : null;
    const dlg = h('dialog', { class: 'sheet ask', 'aria-label': texto });
    let out = null;
    const done = (v) => { out = v; dlg.close(); };
    const form = h('form', { class: 'dlg-body' }, h('p', null, texto), input,
      h('div', { class: 'row-btns' },
        h('button', { type: 'submit', class: 'btn ' + (peligro ? 'danger' : 'primary') }, si),
        h('button', { type: 'button', class: 'btn', onclick: () => done(campo ? null : false) }, no)));
    form.addEventListener('submit', (e) => { e.preventDefault(); done(campo ? input.value : true); });
    dlg.append(form);
    dlg.addEventListener('close', () => { dlg.remove(); resolve(out); });
    document.body.append(dlg);
    dlg.showModal();
    input?.focus();
  });
}

export async function download(filename, text, type = 'application/json') {
  if (enArtifact()) {
    try {
      const d = await window.claude.use('downloads');
      if (d) { await d.save({ filename, data: new Blob([text], { type }) }); return true; }
    } catch { /* the player declined or it failed: fall back to copying */ }
    toast((await copyText(text)) ? t('comun.nodescargado') : t('comun.nocopiado'), { error: true });
    return false;
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { download: filename });
  a.href = url;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  return true;
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* continue with the fallback */ }
  try {
    const ta = h('textarea', { 'aria-hidden': 'true', style: { position: 'fixed', top: '-1000px', opacity: '0' } });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
