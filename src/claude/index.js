// Claude integration:
//  - "Llevar a Claude" (all versions): builds a text with the playthrough, where the player is, what's
//    missing nearby and their question; copies it and opens claude.ai/new?q=...
//  - "Pregúntale a la guía" (only as an artifact, with the `sample` capability).
import { app } from '../app.js';
import { h, t, clear, toast, copyText, enArtifact } from '../lib/dom.js';
import { buildHandoffText, claudeUrl, MAX_CHARS } from '../core/handoff.js';
import { lang } from '../i18n/index.js';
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
  const regSel = h('select', { id: 'hc-region', 'aria-label': t('item.region') },
    app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => h('option', { value: r.id }, r.nombre)));
  regSel.value = place.region;
  const campSel = h('select', { id: 'hc-camp', 'aria-label': t('llevar.campamento') });
  const fillCamps = () => {
    const camps = app.catalog.camps(regSel.value).filter((x) => app.visible(x) && x.pos);
    clear(campSel).append(h('option', { value: '' }, place.origen && regSel.value === place.region ? t('llevar.punto') : t('llevar.sincampamento')),
      ...camps.map((x) => h('option', { value: x.id }, x.nombre_en)));
    campSel.value = regSel.value === place.region ? (place.campamento || '') : '';
  };
  fillCamps();
  const q = h('textarea', { id: 'hc-pregunta', rows: '3', placeholder: t('llevar.pregunta.ph'), 'aria-label': t('llevar.pregunta') });
  q.value = preguntaInicial;
  const preview = h('textarea', { id: 'hc-texto', rows: '8', readonly: true, 'aria-label': t('llevar.texto') });
  const info = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const build = () => {
    const origen = !campSel.value && regSel.value === place.region ? place.origen : null;
    const text = buildHandoffText({
      catalog: app.catalog, progress: app.progress, region: regSel.value,
      campamento: campSel.value || undefined, origen: origen || undefined,
      pregunta: q.value, visible: (it) => app.visible(it), overrides: app.puntos.mover,
    });
    preview.value = text;
    info.textContent = t('llevar.caracteres', { n: text.length.toLocaleString(lang()), max: MAX_CHARS.toLocaleString(lang()) });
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
  clear(dlg).append(h('div', { class: 'dlg-body' },
    h('div', { class: 'dlg-head' }, h('h2', null, t('claude.llevar')),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('item.cerrar'), onclick: () => dlg.close() }, '✕')),
    h('p', { class: 'small' }, t('llevar.intro')),
    h('div', { class: 'row two' }, h('label', { class: 'field' }, h('span', null, t('item.region')), regSel), h('label', { class: 'field' }, h('span', null, t('llevar.donde')), campSel)),
    h('label', { class: 'field' }, h('span', null, t('llevar.pregunta')), q),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn primary', id: 'hc-abrir', onclick: () => go(true) }, t('llevar.copiaryabrir')),
      h('button', { type: 'button', class: 'btn', id: 'hc-copiar', onclick: () => go(false) }, t('llevar.solocopiar'))),
    result,
    h('details', null, h('summary', null, t('llevar.ver')), preview, info),
  ));
  build();
  if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  q.focus();
}
