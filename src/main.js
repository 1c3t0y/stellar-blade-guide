import './styles.css';
import { app } from './app.js';
import { h, t, clear, enArtifact } from './lib/dom.js';
import { sessionGet, sessionSet, KEYS } from './lib/storage.js';
import { lang } from './i18n/index.js';
import { profileName } from './core/progress.js';
import { initList, render as renderList } from './ui/list.js';
import { initDetail } from './ui/detail.js';
import { initMap, mapShown, showItems, updateNearby, startNearbyOnMap } from './ui/map.js';
import { initNearbyView, refreshNearbyView } from './ui/nearby-view.js';
import { initProgressView, render as renderProgress } from './ui/progress-view.js';
import { initSettings, render as renderSettings, applyTheme } from './ui/settings.js';
import { initClaude } from './claude/index.js';
import { initHome, render as renderHome } from './ui/home.js';
import { connectCloud } from './cloud.js';

const VIEWS = ['inicio', 'claude', 'lista', 'mapa', 'cerca', 'progreso', 'mas'];

function setView(v, { focus = false } = {}) {
  if (!VIEWS.includes(v)) v = 'lista';
  app.ui.vista = v;
  app.saveUI();
  sessionSet(KEYS.vista, v);
  for (const id of VIEWS) document.getElementById('view-' + id).hidden = id !== v;
  for (const b of document.querySelectorAll('.tabs button')) {
    if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  document.body.dataset.view = v;
  app.emit('vista', v);
  if (v === 'lista') renderList();
  if (v === 'mapa') mapShown();
  if (v === 'cerca') refreshNearbyView();
  if (v === 'progreso') renderProgress();
  if (v === 'mas') renderSettings();
  if (v === 'inicio') renderHome();
  if (focus) document.getElementById('main').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function fillProfiles() {
  const sel = document.getElementById('perfil');
  clear(sel).append(...app.progress.perfiles.map((p) => h('option', { value: p.id }, profileName(p))));
  sel.value = app.progress.active.id;
}

/** Texts that live in index.html: data-t (text) and data-t-label (aria-label). */
function translatePage() {
  document.documentElement.lang = lang();
  document.title = t('app.documento');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-t-label]')) el.setAttribute('aria-label', t(el.dataset.tLabel));
  fillProfiles();
}

function start() {
  applyTheme();
  translatePage();
  initDetail();
  initList(document.getElementById('view-lista'));
  initMap(document.getElementById('view-mapa'));
  initNearbyView(document.getElementById('view-cerca'));
  initProgressView(document.querySelector('#view-progreso .content'));
  initSettings(document.querySelector('#view-mas .content'));

  document.querySelector('.tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-view]');
    if (b) setView(b.dataset.view, { focus: true });
  });
  const perfilSel = document.getElementById('perfil');
  perfilSel.addEventListener('change', () => app.progress.setActive(perfilSel.value));
  app.on('progreso', fillProfiles);
  document.getElementById('idioma').addEventListener('click', () => app.setIdioma(lang() === 'es' ? 'en' : 'es'));

  app.on('ir', (v) => setView(v));
  app.on('mostrar', (sel) => { setView('mapa'); showItems(sel); });
  app.on('cerca-en-mapa', (region) => { setView('mapa'); startNearbyOnMap(region); });
  app.on('cerca-cambio', () => updateNearby());

  initClaude();
  app.on('idioma', () => { translatePage(); setView(app.ui.vista); }); // after every view has rebuilt itself
  // Inside Claude, each visit starts in the Claude tab; a reload stays where the player was.
  // On the web, where Claude can't answer in the page, it opens the last tab.
  let inicial = enArtifact() ? sessionGet(KEYS.vista) || 'claude' : app.ui.vista;
  if (!VIEWS.includes(inicial)) inicial = 'lista';
  initHome(document.querySelector('#view-inicio .content'), app.ui.donde || (inicial === 'inicio' ? 'lista' : inicial));
  // The home screen opens once per visit (not on reloads), if there's progress to summarize.
  const nuevaVisita = !sessionGet(KEYS.inicio);
  sessionSet(KEYS.inicio, '1');
  const conMarcas = () => app.progress.perfiles.some((p) => Object.keys(p.checked).length);
  const quiereInicio = nuevaVisita && app.ui.inicio !== false;
  if (quiereInicio && conMarcas()) inicial = 'inicio';
  else if (inicial === 'inicio' && nuevaVisita) inicial = app.ui.donde || 'lista';
  document.getElementById('ir-inicio').addEventListener('click', (e) => { e.preventDefault(); setView('inicio', { focus: true }); });
  setView(inicial);
  // Inside Claude the browser's storage may start empty and the marks arrive from the account a moment later:
  // then the home screen opens, as long as the player hasn't started doing something.
  if (quiereInicio && inicial !== 'inicio') {
    let quieto = true;
    const mover = () => { quieto = false; };
    document.addEventListener('pointerdown', mover, { once: true, capture: true });
    document.addEventListener('keydown', mover, { once: true, capture: true });
    const off = app.progress.onChange((reason) => {
      if (reason !== 'nube') return;
      off();
      if (quieto && app.ui.vista === inicial && conMarcas()) setView('inicio');
    });
  }
  connectCloud();

  if (import.meta.env.MODE !== 'single' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
}

start();
