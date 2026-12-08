// Integración con Claude:
//  - "Llevar a Claude" (todas las versiones): arma un texto con la partida, dónde está el jugador, lo que le
//    falta cerca y su pregunta; lo copia y abre claude.ai/new?q=...
//  - "Pregúntale a la guía" (solo como artifact, con la capacidad `sample`).
import { app } from '../app.js';
import { h, clear, toast, copyText, enArtifact } from '../lib/dom.js';
import { buildHandoffText, claudeUrl, MAX_CHARS } from '../core/handoff.js';
import { initAssistant } from './assistant.js';

export function initClaude() {
  document.getElementById('btn-llevar')?.addEventListener('click', () => openHandoff());
  app.on('llevar-a-claude', (pregunta) => openHandoff(pregunta));
  initAssistant();
}

function currentPlace() {
  const c = app.ui.cerca;
  const region = (app.ui.vista === 'mapa' ? app.ui.mapa.region : c.region) || c.region || app.ui.mapa.region;
  const sameRegion = c.region === region;
  return { region, campamento: sameRegion ? c.campamento : '', origen: sameRegion ? c.origen : null };
}

export function openHandoff(preguntaInicial = '') {
  const dlg = document.getElementById('dlg-claude');
  const place = currentPlace();
  const regSel = h('select', { id: 'hc-region', 'aria-label': 'Región' },
    app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => h('option', { value: r.id }, r.nombre)));
  regSel.value = place.region;
  const campSel = h('select', { id: 'hc-camp', 'aria-label': 'Campamento' });
  const fillCamps = () => {
    const camps = app.catalog.camps(regSel.value).filter((x) => app.visible(x) && x.pos);
    clear(campSel).append(h('option', { value: '' }, place.origen && regSel.value === place.region ? 'El punto que toqué en el mapa' : 'Sin campamento'),
      ...camps.map((x) => h('option', { value: x.id }, x.nombre_en)));
    campSel.value = regSel.value === place.region ? (place.campamento || '') : '';
  };
  fillCamps();
  const q = h('textarea', { id: 'hc-pregunta', rows: '3', placeholder: 'Por ejemplo: ¿qué sigue desde aquí?', 'aria-label': 'Tu pregunta' });
  q.value = preguntaInicial;
  const preview = h('textarea', { id: 'hc-texto', rows: '8', readonly: true, 'aria-label': 'Texto que se lleva a Claude' });
  const info = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const build = () => {
    const origen = !campSel.value && regSel.value === place.region ? place.origen : null;
    const text = buildHandoffText({
      catalog: app.catalog, progress: app.progress, region: regSel.value,
      campamento: campSel.value || undefined, origen: origen || undefined,
      pregunta: q.value, visible: (it) => app.visible(it), overrides: app.puntos.mover,
    });
    preview.value = text;
    info.textContent = `${text.length.toLocaleString('es')} de ${MAX_CHARS.toLocaleString('es')} caracteres.`;
    return text;
  };
  regSel.addEventListener('change', () => { fillCamps(); build(); });
  campSel.addEventListener('change', build);
  q.addEventListener('input', build);
  const result = h('div', { class: 'note', hidden: true, role: 'status' });
  const go = async (abrir) => {
    const text = build();
    const copied = await copyText(text);
    if (!copied) {
      preview.focus();
      preview.select();
    }
    let msg = copied ? 'Texto copiado al portapapeles. ' : 'No pude copiar automáticamente: el texto quedó seleccionado; cópialo tú. ';
    if (abrir) {
      const { url, completo } = claudeUrl(text);
      // En un artifact no se pueden abrir ventanas: el jugador toca el enlace.
      const abierto = !enArtifact();
      if (abierto) { try { window.open(url, '_blank', 'noopener'); } catch { /* queda el enlace */ } }
      msg += !abierto ? 'Toca "Abrir Claude" y, si el chat aparece vacío, pega el texto.' : completo
        ? 'Se abrió Claude con el texto. Si el chat aparece vacío, pégalo tú (Ctrl+V, o mantener presionado → Pegar).'
        : 'El texto es largo para la dirección web: se abrió Claude con una nota y tú pegas el texto completo (Ctrl+V, o mantener presionado → Pegar).';
      clear(result).append(msg, ' ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, abierto ? 'Abrir de nuevo' : 'Abrir Claude'));
    } else {
      clear(result).append(msg + 'Pégalo en un chat o proyecto de Claude.');
    }
    result.hidden = false;
    toast(copied ? 'Texto copiado.' : 'Cópialo a mano.');
  };
  clear(dlg).append(h('div', { class: 'dlg-body' },
    h('div', { class: 'dlg-head' }, h('h2', null, 'Llevar a Claude'),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Cerrar', onclick: () => dlg.close() }, '✕')),
    h('p', { class: 'small' }, 'Arma un texto con tu partida, dónde estás, lo que te falta cerca (con IDs) y tu pregunta, para seguir en un chat de Claude con búsqueda web.'),
    h('div', { class: 'row two' }, h('label', { class: 'field' }, h('span', null, 'Región'), regSel), h('label', { class: 'field' }, h('span', null, 'Dónde estoy'), campSel)),
    h('label', { class: 'field' }, h('span', null, 'Tu pregunta'), q),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn primary', id: 'hc-abrir', onclick: () => go(true) }, 'Copiar y abrir Claude'),
      h('button', { type: 'button', class: 'btn', id: 'hc-copiar', onclick: () => go(false) }, 'Solo copiar')),
    result,
    h('details', null, h('summary', null, 'Ver el texto'), preview, info),
  ));
  build();
  if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  q.focus();
}
