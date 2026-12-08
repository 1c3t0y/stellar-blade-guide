import './styles.css';
import { app } from './app.js';
import { h, clear } from './lib/dom.js';
import { initList, render as renderList } from './ui/list.js';
import { initDetail } from './ui/detail.js';
import { initMap, mapShown, showItems, updateNearby, startNearbyOnMap } from './ui/map.js';
import { initNearbyView, refreshNearbyView } from './ui/nearby-view.js';
import { initProgressView, render as renderProgress } from './ui/progress-view.js';
import { initSettings, render as renderSettings, applyTheme } from './ui/settings.js';
import { initClaude } from './claude/index.js';
import { connectCloud } from './cloud.js';

const VIEWS = ['lista', 'mapa', 'cerca', 'progreso', 'mas'];

function setView(v, { focus = false } = {}) {
  if (!VIEWS.includes(v)) v = 'lista';
  app.ui.vista = v;
  app.saveUI();
  for (const id of VIEWS) document.getElementById('view-' + id).hidden = id !== v;
  for (const b of document.querySelectorAll('.tabs button')) {
    if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  document.body.dataset.view = v;
  if (v === 'lista') renderList();
  if (v === 'mapa') mapShown();
  if (v === 'cerca') refreshNearbyView();
  if (v === 'progreso') renderProgress();
  if (v === 'mas') renderSettings();
  if (focus) document.getElementById('main').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function fillProfiles() {
  const sel = document.getElementById('perfil');
  clear(sel).append(...app.progress.perfiles.map((p) => h('option', { value: p.id }, p.nombre)));
  sel.value = app.progress.active.id;
}

function start() {
  applyTheme();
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
  fillProfiles();

  app.on('ir', (v) => setView(v));
  app.on('mostrar', ({ ids }) => { setView('mapa'); showItems({ ids }); });
  app.on('cerca-en-mapa', (region) => { setView('mapa'); startNearbyOnMap(region); });
  app.on('cerca-cambio', () => updateNearby());

  initClaude();
  setView(app.ui.vista || 'lista');
  connectCloud();

  if (import.meta.env.MODE !== 'single' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
}

start();
