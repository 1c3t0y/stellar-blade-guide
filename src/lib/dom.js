import strings from '../i18n/es.js';

/** Texto de la interfaz con reemplazo de {variables}. */
export function t(key, vars) {
  let s = strings[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/**
 * Crea elementos de forma segura: el texto siempre entra como textContent, nunca como HTML.
 * h('a', { href, class: 'x', onclick }, 'texto', otroNodo)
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

/** Solo se enlazan URLs https:// (y rutas internas que empiezan con #). */
export function isSafeUrl(u) {
  return typeof u === 'string' && (/^https:\/\//i.test(u) || u.startsWith('#'));
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function $(sel, root = document) { return root.querySelector(sel); }

let liveTimer = null;
/** Anuncia un mensaje corto a lectores de pantalla y lo muestra como aviso. */
export function toast(msg, { error = false, ms = 3500 } = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('error', error);
  el.hidden = false;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { el.hidden = true; }, ms);
}

/** ¿Corre como artifact de Claude? Ahí no funcionan confirm, prompt, window.open ni las descargas normales. */
export function enArtifact() { return !!window.claude && typeof window.claude.use === 'function'; }

/**
 * Pregunta dentro de la página (en un artifact, confirm y prompt no existen).
 * Devuelve true o false según el botón, el texto si se pidió, o null si se cerró sin elegir.
 */
export function ask({ texto, si = 'Sí', no = 'Cancelar', campo = false, peligro = false }) {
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
    } catch { /* el jugador dijo que no, o no se pudo: queda la copia */ }
    toast((await copyText(text)) ? 'No se descargó; lo copié para que lo pegues donde quieras.' : 'No se pudo descargar ni copiar.', { error: true });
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
  } catch { /* sigue con el respaldo */ }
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
