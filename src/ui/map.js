import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { app } from '../app.js';
import { mapSvg } from '../data.js';
import { h, t, clear, toast, download, ask } from '../lib/dom.js';
import { fondos } from '../lib/idb.js';
import { effectivePos, nearby, nearestCamp } from '../core/nearby.js';
import { plainName, catOf } from './common.js';
import { openDetail } from './detail.js';
import { renderNearby } from './nearby-view.js';

// En L.CRS.Simple las coordenadas van [y, x] con y hacia arriba. El esquema usa y hacia abajo (como SVG),
// así que el punto {x, y} del esquema es [SIZE - y, x] en Leaflet.
export const SIZE = 1000;
export const toLL = (p) => L.latLng(SIZE - p.y, p.x);
export const fromLL = (ll) => ({ x: Math.round(Math.min(SIZE, Math.max(0, ll.lng))), y: Math.round(Math.min(SIZE, Math.max(0, SIZE - ll.lat))) });
const BOUNDS = L.latLngBounds([0, 0], [SIZE, SIZE]);

let map, root, schemaLayer, bgLayer, markersLayer, pinsLayer, highlightLayer, originMarker;
let schemaUrl = null;
let bgUrl = null;
let mode = 'ver'; // 'ver' | 'cerca' | 'editar'
let currentRegion = null;
const markerById = new Map();
let fitted = false; // el primer encuadre se hace cuando la vista ya es visible

export function initMap(el) {
  root = el;
  const regSel = h('select', { id: 'm-region', 'aria-label': t('mapa.region') });
  const btnCerca = h('button', { type: 'button', class: 'btn', id: 'm-cerca', 'aria-pressed': 'false' }, '📍 ' + t('mapa.cerca'));
  const btnEdit = h('button', { type: 'button', class: 'btn', id: 'm-editar', 'aria-pressed': 'false' }, '✎ ' + t('mapa.editar'));
  const btnCapas = h('button', { type: 'button', class: 'btn', id: 'm-capas', 'aria-expanded': 'false', 'aria-controls': 'm-capas-panel' }, '☰ ' + t('mapa.capas'));
  const btnFondo = h('button', { type: 'button', class: 'btn', id: 'm-fondo', 'aria-expanded': 'false', 'aria-controls': 'm-fondo-panel' }, '🖼 ' + t('mapa.fondo'));
  const toolbar = h('div', { class: 'map-toolbar' }, regSel, btnCerca, btnCapas, btnFondo, btnEdit);
  const capasPanel = h('div', { class: 'panel', id: 'm-capas-panel', hidden: true });
  const fondoPanel = h('div', { class: 'panel', id: 'm-fondo-panel', hidden: true });
  const hint = h('p', { class: 'map-hint', 'aria-live': 'polite' });
  const mapEl = h('div', { id: 'leaflet', class: 'map', role: 'application', 'aria-label': 'Mapa esquemático de la región' });
  const legend = h('div', { class: 'legend', 'aria-hidden': 'true' },
    h('span', null, h('i', { class: 'lg aprox' }), t('mapa.leyenda.aprox')),
    h('span', null, h('i', { class: 'lg conf' }), t('mapa.leyenda.confirmada')),
    h('span', null, h('i', { class: 'lg done' }), t('mapa.leyenda.hecho')));
  const nearPanel = h('section', { class: 'near-panel', id: 'm-near', hidden: true, 'aria-label': t('mapa.cerca') });
  root.append(toolbar, capasPanel, fondoPanel, hint, mapEl, legend, nearPanel);

  map = L.map(mapEl, {
    crs: L.CRS.Simple, minZoom: -2, maxZoom: 3, zoomSnap: 0.25, zoomDelta: 0.5,
    attributionControl: false, maxBounds: BOUNDS.pad(0.6), maxBoundsViscosity: 0.8, fadeAnimation: false,
  });
  map.fitBounds(BOUNDS);
  const zoomClass = () => { mapEl.dataset.zoom = map.getZoom() < -0.75 ? 'lejos' : map.getZoom() < 0.5 ? 'medio' : 'cerca'; };
  map.on('zoomend', zoomClass);
  zoomClass();
  markersLayer = L.layerGroup().addTo(map);
  pinsLayer = L.layerGroup().addTo(map);
  highlightLayer = L.layerGroup().addTo(map);

  regSel.addEventListener('change', () => setRegion(regSel.value));
  btnCerca.addEventListener('click', () => setMode(mode === 'cerca' ? 'ver' : 'cerca'));
  btnEdit.addEventListener('click', () => setMode(mode === 'editar' ? 'ver' : 'editar'));
  btnCapas.addEventListener('click', () => togglePanel(btnCapas, capasPanel));
  btnFondo.addEventListener('click', () => togglePanel(btnFondo, fondoPanel));
  map.on('click', onMapClick);

  app.on('progreso', () => { if (currentRegion) drawMarkers(); if (mode === 'cerca') updateNearby(); });
  app.on('puntos', () => { if (currentRegion) { drawMarkers(); drawPins(); } });
  app.on('spoiler', () => { fillRegions(); if (currentRegion) drawMarkers(); });
  fillRegions();
  setRegion(app.ui.mapa.region || 'great-desert');
}

function togglePanel(btn, panel) {
  const open = panel.hidden;
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open && panel.id === 'm-capas-panel') fillCapas(panel);
  if (open && panel.id === 'm-fondo-panel') fillFondo(panel);
}

function fillRegions() {
  const sel = root.querySelector('#m-region');
  clear(sel).append(...app.catalog.regiones.filter((r) => app.regionVisible(r.id)).map((r) => h('option', { value: r.id }, r.nombre)));
  if (currentRegion && app.regionVisible(currentRegion)) sel.value = currentRegion;
}

/** Llamar cuando la vista del mapa se vuelve visible (Leaflet necesita medir el contenedor). */
export function mapShown() {
  if (!map) return;
  setTimeout(() => {
    map.invalidateSize();
    if (!fitted) { map.fitBounds(BOUNDS); fitted = true; }
  }, 30);
}

export async function setRegion(regionId) {
  if (!app.regionVisible(regionId)) regionId = app.catalog.regiones.find((r) => app.regionVisible(r.id))?.id || 'eidos-7';
  currentRegion = regionId;
  app.ui.mapa.region = regionId;
  app.saveUI();
  root.querySelector('#m-region').value = regionId;

  if (schemaLayer) { map.removeLayer(schemaLayer); schemaLayer = null; }
  if (schemaUrl) { URL.revokeObjectURL(schemaUrl); schemaUrl = null; }
  const svg = mapSvg(regionId);
  if (svg) {
    try {
      schemaUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    } catch {
      schemaUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    schemaLayer = L.imageOverlay(schemaUrl, BOUNDS, { opacity: app.ui.mapa.opacidad ?? 1, alt: `Esquema de ${app.catalog.REG.get(regionId)?.nombre}` }).addTo(map);
    schemaLayer.bringToBack();
  }
  await loadBackground();
  drawMarkers();
  drawPins();
  if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
  if (mode === 'cerca') updateNearby();
  updateHint();
}

async function loadBackground() {
  if (bgLayer) { map.removeLayer(bgLayer); bgLayer = null; }
  if (bgUrl) { URL.revokeObjectURL(bgUrl); bgUrl = null; }
  const region = currentRegion;
  const blob = await fondos.get(region);
  if (!blob || region !== currentRegion) return;
  try {
    bgUrl = URL.createObjectURL(blob);
    bgLayer = L.imageOverlay(bgUrl, BOUNDS, { opacity: 1, alt: 'Fondo propio' }).addTo(map);
    bgLayer.bringToBack();
  } catch { /* sin fondo */ }
}

// Por defecto, solo las categorías prioritarias (trajes, latas, campamentos, cores, peces, lágrimas...).
// Cajas, memory sticks, documentos y datos de Naytiba se activan en "Qué mostrar".
export function defaultCapas() {
  return app.catalog.categorias.filter((c) => c.prioridad <= 16).map((c) => c.id);
}
function visibleCats() {
  const capas = app.ui.mapa.capas;
  if (capas === 'todas') return null;
  return new Set(Array.isArray(capas) && capas.length ? capas : defaultCapas());
}

function iconFor(it, done, pos) {
  const cat = catOf(it);
  const cls = ['pin', done ? 'done' : '', pos.precision === 'confirmada' ? 'conf' : 'aprox', pos.corregido ? 'fixed' : '', it.cat === 'campamento' ? 'camp' : ''].filter(Boolean).join(' ');
  const color = /^#[0-9a-f]{6}$/i.test(cat.color) ? cat.color : '#666666';
  return L.divIcon({ className: 'pin-wrap', html: `<span class="${cls}" style="--c:${color}"></span>`, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -10] });
}

function drawMarkers() {
  markersLayer.clearLayers();
  markerById.clear();
  const cats = visibleCats();
  const editing = mode === 'editar';
  for (const it of app.catalog.items) {
    if (it.lugares || it.region !== currentRegion || !app.visible(it)) continue; // los peces van en su lugar de pesca
    if (cats && !cats.has(it.cat)) continue;
    const pos = effectivePos(it, app.puntos.mover, app.catalog);
    if (!pos || pos.viaCampamento) continue;
    const done = app.progress.isDone(it.id);
    const m = L.marker(toLL(pos), { icon: iconFor(it, done, pos), title: plainName(it), alt: plainName(it), keyboard: true, draggable: editing, riseOnHover: true, zIndexOffset: it.cat === 'campamento' ? -100 : 0 });
    m.on('click', () => openPopup(it, m));
    m.on('dragend', () => {
      const p = fromLL(m.getLatLng());
      app.puntos.mover[it.id] = p;
      app.savePuntos();
      toast(`Punto corregido: ${plainName(it)}`);
    });
    m.addTo(markersLayer);
    markerById.set(it.id, m);
  }
  drawSpots();
}

// Lugares de pesca: un marcador por lugar, con sus peces, la carnada y la casilla de cada uno.
function drawSpots(force) {
  const cats = visibleCats();
  for (const l of app.catalog.lugares) {
    if (l.region !== currentRegion || markerById.has(l.id)) continue;
    if (cats && !cats.has('pez') && l.id !== force) continue;
    const peces = app.catalog.pecesEn(l.id).filter((p) => app.visible(p));
    const faltan = peces.filter((p) => !app.progress.isDone(p.id)).length;
    const title = `Lugar de pesca: ${l.nombre_es} (${faltan ? `te faltan ${faltan}` : 'completo'})`;
    const fix = app.puntos.mover[l.id];
    const m = L.marker(toLL(fix || l.pos), {
      icon: L.divIcon({ className: 'pin-wrap', html: `<span class="pin spot aprox${faltan ? '' : ' done'}${fix ? ' fixed' : ''}"></span>`, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -12] }),
      title, alt: title, keyboard: true, draggable: mode === 'editar', riseOnHover: true, zIndexOffset: 200,
    });
    m.on('click', () => openSpot(l, m));
    m.on('dragend', () => {
      app.puntos.mover[l.id] = fromLL(m.getLatLng());
      app.savePuntos();
      toast(`Punto corregido: ${l.nombre_es}`);
    });
    m.addTo(markersLayer);
    markerById.set(l.id, m);
  }
}

function openSpot(l, m, resaltar = []) {
  const peces = app.catalog.pecesEn(l.id).filter((p) => app.visible(p));
  const content = h('div', { class: 'popup spot-popup' },
    h('strong', null, '🎣 ' + l.nombre_es),
    h('p', { class: 'small' }, app.sinSpoilers(l.como)),
    h('ul', null, peces.map((p) => {
      const st = app.progress.status(p.id);
      const n = p.lugares.find((x) => x.id === l.id).fuentes.length;
      const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(p) }) });
      cb.checked = st.done;
      cb.disabled = st.done && !st.own;
      cb.dataset.pez = p.id;
      cb.addEventListener('change', () => {
        app.progress.set(p.id, cb.checked); // redibuja los puntos y cierra la ventana: se vuelve a abrir
        const again = markerById.get(l.id);
        if (!again) return;
        openSpot(l, again, resaltar);
        document.querySelector(`.spot-popup input[data-pez="${p.id}"]`)?.focus({ preventScroll: true });
      });
      return h('li', { class: resaltar.includes(p.id) ? 'hit' : '' }, cb,
        h('button', { type: 'button', class: 'linklike', onclick: () => { m.closePopup(); openDetail(p.id); } }, p.nombre_en),
        h('span', { class: 'muted small' }, p.carnada + (n === 1 ? ' · 1 sola guía' : '')));
    })));
  m.unbindPopup();
  // La lista cabe en el mapa del celular y no queda debajo de los botones de zoom.
  m.bindPopup(content, { maxWidth: 225, maxHeight: Math.max(170, Math.round(map.getSize().y * 0.45)), autoPanPaddingTopLeft: [60, 12], autoPanPaddingBottomRight: [12, 12] }).openPopup();
}

function openPopup(it, m) {
  const st = app.progress.status(it.id);
  const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
  cb.checked = st.done;
  cb.disabled = st.done && !st.own;
  cb.addEventListener('change', () => app.progress.set(it.id, cb.checked));
  const pos = effectivePos(it, app.puntos.mover, app.catalog);
  const content = h('div', { class: 'popup' },
    h('strong', null, plainName(it)),
    h('div', { class: 'muted small' }, `${catOf(it).singular} · ${pos.corregido ? t('item.corregida') : pos.precision === 'confirmada' ? t('item.confirmada') : t('item.aprox')}`),
    it.pasos?.[0] ? h('p', { class: 'small' }, app.sinSpoilers(it.pasos[0])) : null,
    h('div', { class: 'popup-actions' },
      h('label', { class: 'toggle' }, cb, h('span', null, 'Conseguido')),
      h('button', { type: 'button', class: 'btn small', onclick: () => { m.closePopup(); openDetail(it.id); } }, 'Detalles'),
      mode === 'editar' && app.puntos.mover[it.id] ? h('button', { type: 'button', class: 'btn small', onclick: () => { delete app.puntos.mover[it.id]; app.savePuntos(); } }, 'Deshacer corrección') : null));
  m.unbindPopup();
  m.bindPopup(content, { maxWidth: 280, autoPanPadding: [20, 20] }).openPopup();
}

function drawPins() {
  pinsLayer.clearLayers();
  for (const p of app.puntos.pines.filter((x) => x.region === currentRegion)) {
    const m = L.marker(toLL(p), { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin user">★</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), title: p.nota || 'Pin propio', keyboard: true, draggable: mode === 'editar' });
    m.on('click', () => {
      const content = h('div', { class: 'popup' }, h('strong', null, 'Pin propio'), h('p', null, p.nota || '(sin nota)'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { app.puntos.pines = app.puntos.pines.filter((x) => x !== p); app.savePuntos(); } }, t('mapa.pin.borrar')));
      m.unbindPopup();
      m.bindPopup(content).openPopup();
    });
    m.on('dragend', () => { Object.assign(p, fromLL(m.getLatLng())); app.savePuntos(); });
    m.addTo(pinsLayer);
  }
}

/** Abre el mapa en modo "Cerca de mí" (desde la pestaña Cerca o desde el asistente). */
export async function startNearbyOnMap(region) {
  if (region && region !== currentRegion && app.regionVisible(region)) await setRegion(region);
  setMode('cerca');
}

function setMode(next) {
  mode = next;
  root.querySelector('#m-cerca').setAttribute('aria-pressed', String(mode === 'cerca'));
  root.querySelector('#m-editar').setAttribute('aria-pressed', String(mode === 'editar'));
  root.querySelector('#m-near').hidden = mode !== 'cerca';
  root.classList.toggle('editing', mode === 'editar');
  drawMarkers();
  drawPins();
  if (mode === 'cerca') updateNearby();
  updateHint();
}

function updateHint() {
  const hint = root.querySelector('.map-hint');
  if (mode === 'cerca') hint.textContent = t('mapa.cerca.ayuda');
  else if (mode === 'editar') hint.textContent = t('mapa.editar.ayuda');
  else hint.textContent = mapSvg(currentRegion) ? '' : t('mapa.sinesquema');
}

async function onMapClick(e) {
  const p = fromLL(e.latlng);
  if (mode === 'cerca') {
    app.ui.cerca = { ...app.ui.cerca, region: currentRegion, origen: p, campamento: '' };
    app.saveUI();
    updateNearby();
  } else if (mode === 'editar') {
    const region = currentRegion;
    const nota = await ask({ texto: t('mapa.pin.nota'), si: 'Agregar pin', campo: true });
    if (nota === null) return;
    app.puntos.pines.push({ id: 'pin-' + Date.now().toString(36), region, x: p.x, y: p.y, nota: nota.slice(0, 300) });
    app.savePuntos();
  }
}

/** Recalcula y pinta "Cerca de mí" en el panel bajo el mapa. */
export function updateNearby() {
  const panel = root.querySelector('#m-near');
  const c = app.ui.cerca;
  if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
  let res = null;
  if (c.region === currentRegion && (c.origen || c.campamento)) {
    try {
      res = nearby(app.catalog, app.progress, { region: currentRegion, origen: c.origen, campamento: c.campamento, categorias: c.cats, visible: (it) => app.visible(it), overrides: app.puntos.mover });
      originMarker = L.marker(toLL(res.origen), { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin me"></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), title: 'Estás aquí', keyboard: false, interactive: false }).addTo(map);
    } catch { res = null; }
  }
  renderNearby(panel, res, { region: currentRegion, enMapa: true });
}

/** Centra el mapa y resalta esos puntos. Lo usan "Ver en el mapa" y el asistente (mostrar_en_mapa). */
export function showItems({ ids, lugar }) {
  const items = ids.map((id) => app.catalog.BY_ID.get(app.catalog.resolve(id))).filter(Boolean);
  // Un pez se muestra en el lugar pedido, en la región abierta si también sale ahí, o en su mejor lugar.
  const posOf = (it) => (lugar && it.lugares ? effectivePos({ lugares: it.lugares.filter((l) => l.id === lugar) }, app.puntos.mover, app.catalog) : null)
    || (it.lugares && effectivePos(it, app.puntos.mover, app.catalog, currentRegion))
    || effectivePos(it, app.puntos.mover, app.catalog);
  const withPos = items.map((it) => ({ it, pos: posOf(it) })).filter((x) => x.pos && app.visible(x.it)).map((x) => ({ ...x, region: x.pos.region || x.it.region }));
  if (!withPos.length) return { mostrados: 0 };
  const region = withPos[0].region;
  const sameRegion = withPos.filter((x) => x.region === region);
  const run = async () => {
    map.invalidateSize();
    if (currentRegion !== region) await setRegion(region);
    highlightLayer.clearLayers();
    // Si la categoría está oculta en "Qué mostrar", agrega el punto de todos modos.
    for (const { it, pos } of sameRegion) {
      if (pos.lugar) { drawSpots(pos.lugar); continue; }
      if (markerById.has(it.id)) continue;
      const m = L.marker(toLL(pos), { icon: iconFor(it, app.progress.isDone(it.id), pos), title: plainName(it), alt: plainName(it), keyboard: true });
      m.on('click', () => openPopup(it, m));
      m.addTo(markersLayer);
      markerById.set(it.id, m);
    }
    for (const { pos } of sameRegion) {
      L.marker(toLL(pos), { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin pulse"></span>', iconSize: [44, 44], iconAnchor: [22, 22] }), interactive: false, keyboard: false }).addTo(highlightLayer);
    }
    if (sameRegion.length === 1) map.setView(toLL(sameRegion[0].pos), 1.5);
    else map.fitBounds(L.latLngBounds(sameRegion.map((x) => toLL(x.pos))).pad(0.3));
    const first = sameRegion[0];
    const m = markerById.get(first.pos.lugar || first.it.id);
    if (m && first.pos.lugar) openSpot(app.catalog.LUGAR.get(first.pos.lugar), m, sameRegion.map((x) => x.it.id));
    else if (m) openPopup(first.it, m);
    setTimeout(() => highlightLayer.clearLayers(), 8000);
  };
  setTimeout(run, 60); // da tiempo a que la vista del mapa se muestre y Leaflet mida el contenedor
  return { mostrados: sameRegion.length, region };
}

function fillCapas(panel) {
  const cats = app.catalog.categorias.filter((c) => app.catalog.items.some((i) => i.cat === c.id && (i.pos || i.lugares)));
  const sel = visibleCats();
  const quick = (val) => () => { app.ui.mapa.capas = val; app.saveUI(); drawMarkers(); fillCapas(panel); };
  clear(panel).append(h('div', { class: 'row-btns' },
    h('button', { type: 'button', class: 'btn small', onclick: quick(null) }, 'Prioritarias'),
    h('button', { type: 'button', class: 'btn small', onclick: quick('todas') }, 'Todas'),
    h('button', { type: 'button', class: 'btn small', onclick: quick(['campamento']) }, 'Solo campamentos')),
  h('fieldset', null, h('legend', null, t('mapa.capas')),
    h('div', { class: 'capas' }, cats.map((c) => {
      const cb = h('input', { type: 'checkbox', value: c.id });
      cb.checked = !sel || sel.has(c.id);
      cb.addEventListener('change', () => {
        const all = [...panel.querySelectorAll('input[type=checkbox]')].filter((x) => x.checked).map((x) => x.value);
        app.ui.mapa.capas = all.length === cats.length ? 'todas' : all;
        app.saveUI();
        drawMarkers();
      });
      return h('label', { class: 'toggle' }, cb, h('span', { class: 'dot', style: { '--c': c.color }, 'aria-hidden': 'true' }), c.nombre);
    }))));
}

function fillFondo(panel) {
  const file = h('input', { type: 'file', accept: 'image/*', id: 'm-fondo-file' });
  const op = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(app.ui.mapa.opacidad ?? 1), id: 'm-opacidad' });
  const nMov = Object.keys(app.puntos.mover).length;
  const nPin = app.puntos.pines.length;
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast('Elige una imagen.', { error: true }); return; }
    const ok = await fondos.set(currentRegion, f);
    if (!ok) { toast('Este navegador no deja guardar la imagen; se verá solo en esta sesión.', { error: true }); }
    if (bgLayer) map.removeLayer(bgLayer);
    if (bgUrl) URL.revokeObjectURL(bgUrl);
    bgUrl = URL.createObjectURL(f);
    bgLayer = L.imageOverlay(bgUrl, BOUNDS, { alt: 'Fondo propio' }).addTo(map);
    bgLayer.bringToBack();
    if (app.ui.mapa.opacidad === 1) { op.value = '0.5'; op.dispatchEvent(new Event('input')); }
  });
  op.addEventListener('input', () => {
    app.ui.mapa.opacidad = Number(op.value);
    app.saveUI();
    schemaLayer?.setOpacity(app.ui.mapa.opacidad);
  });
  clear(panel).append(
    h('p', { class: 'small muted' }, t('mapa.fondo.ayuda')),
    h('label', { class: 'field' }, h('span', null, t('mapa.fondo.cargar')), file),
    h('label', { class: 'field' }, h('span', null, t('mapa.fondo.opacidad')), op),
    h('button', { type: 'button', class: 'btn', onclick: async () => { await fondos.del(currentRegion); await loadBackground(); toast('Fondo quitado.'); } }, t('mapa.fondo.quitar')),
    h('hr'),
    h('p', { class: 'small' }, t('mapa.correcciones.n', { n: nMov, p: nPin })),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn', onclick: exportCorrections, disabled: !(nMov || nPin) }, t('mapa.correcciones.exportar')),
      h('button', { type: 'button', class: 'btn danger', disabled: !(nMov || nPin), onclick: async () => { if (await ask({ texto: '¿Descartar todas las correcciones y pines de este dispositivo?', si: 'Descartar', peligro: true })) { app.puntos = { mover: {}, pines: [] }; app.savePuntos(); fillFondo(panel); } } }, t('mapa.correcciones.borrar'))),
  );
}

export function exportCorrections() {
  const puntos = {};
  for (const [id, p] of Object.entries(app.puntos.mover)) {
    const it = app.catalog.BY_ID.get(id) || app.catalog.LUGAR.get(id);
    if (!it) continue;
    puntos[id] = { region: it.region, nombre: it.nombre_en, antes: it.pos ? { x: it.pos.x, y: it.pos.y } : null, despues: { x: p.x, y: p.y } };
  }
  const out = {
    tipo: 'correcciones-mapa',
    version: 1,
    generado: new Date().toISOString(),
    instrucciones: 'Abre un issue en el repositorio con este archivo adjunto. Explica qué comprobaste en el juego.',
    puntos,
    pines: app.puntos.pines,
  };
  download('correcciones-mapa.json', JSON.stringify(out, null, 2));
}

export function nearestCampName(region, p) {
  const n = nearestCamp(app.catalog, region, p, app.puntos.mover);
  return n ? n.c.nombre_en : null;
}
