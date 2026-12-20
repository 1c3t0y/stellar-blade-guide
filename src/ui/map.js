import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { app } from '../app.js';
import { mapSvg, landmarks, mapArea } from '../data.js';
import { h, t, clear, toast, hideToast, download, ask, enArtifact } from '../lib/dom.js';
import { fondos } from '../lib/idb.js';
import { readImage } from '../lib/image.js';
import { alignWith, spread, sameImage, MIN_PARES, PARES_IDEAL } from '../core/align.js';
import { effectivePos, nearby, nearestCamp } from '../core/nearby.js';
import { plainName, catOf } from './common.js';
import { glyph } from './icons.js';
import { openDetail } from './detail.js';
import { renderNearby } from './nearby-view.js';

// In L.CRS.Simple coordinates are [y, x] with y pointing up. The schematic uses y pointing down (like SVG),
// so the schematic point {x, y} is [SIZE - y, x] in Leaflet.
export const SIZE = 1000;
// With the player's image aligned, what's on screen is the image: ll() and esquema() convert between the two.
const toLL = (p) => L.latLng(SIZE - p.y, p.x);
const raw = (ll) => ({ x: ll.lng, y: SIZE - ll.lat });
const clamp = (v) => Math.round(Math.min(SIZE, Math.max(0, v)));
const BOUNDS = L.latLngBounds([0, 0], [SIZE, SIZE]);

let map, root, schemaLayer, bgLayer, markersLayer, pinsLayer, highlightLayer, originMarker;
let schemaUrl = null;
let bg = null; // the player's image for this region: { url, w, h, huella }
let alin = null; // schematic ↔ image, only while the aligned image is on screen
let refActual = ''; // place selected in align mode
let marcando = 0; // 1 or 2 while the player taps the corners of the map's area
let esquina = null; // the first corner tapped
const sesion = new Map(); // images this browser couldn't save
let mode = 'ver'; // 'ver' | 'cerca' | 'editar' | 'alinear'
let currentRegion = null;
const markerById = new Map();
let fitted = false; // the first fit happens once the view is visible

export function initMap(el) {
  root = el;
  app.on('progreso', () => { if (currentRegion) drawMarkers(); if (mode === 'cerca') updateNearby(); });
  app.on('puntos', () => { if (currentRegion) { showBase(); drawMarkers(); drawPins(); } });
  app.on('spoiler', () => { fillRegions(); if (currentRegion) drawMarkers(); });
  app.on('idioma', () => {
    const prev = mode === 'alinear' ? 'ver' : mode;
    map.remove();
    schemaLayer = bgLayer = originMarker = null;
    fitted = false;
    build();
    setMode(prev);
  });
  build();
}

function build() {
  const regSel = h('select', { id: 'm-region', 'aria-label': t('mapa.region') });
  const btnCerca = h('button', { type: 'button', class: 'btn', id: 'm-cerca', 'aria-pressed': 'false' }, '📍 ' + t('mapa.cerca'));
  const btnEdit = h('button', { type: 'button', class: 'btn', id: 'm-editar', 'aria-pressed': 'false' }, '✎ ' + t('mapa.editar'));
  const btnCapas = h('button', { type: 'button', class: 'btn', id: 'm-capas', 'aria-expanded': 'false', 'aria-controls': 'm-capas-panel' }, '☰ ' + t('mapa.capas'));
  const btnFondo = h('button', { type: 'button', class: 'btn', id: 'm-fondo', 'aria-expanded': 'false', 'aria-controls': 'm-fondo-panel' }, '🖼 ' + t('mapa.fondo'));
  const toolbar = h('div', { class: 'map-toolbar' }, regSel, btnCerca, btnCapas, btnFondo, btnEdit);
  const capasPanel = h('div', { class: 'panel', id: 'm-capas-panel', hidden: true });
  const fondoPanel = h('div', { class: 'panel', id: 'm-fondo-panel', hidden: true });
  const hint = h('p', { class: 'map-hint', 'aria-live': 'polite' });
  const mapEl = h('div', { id: 'leaflet', class: 'map', role: 'application', 'aria-label': t('mapa.aria') });
  const legend = h('div', { class: 'legend', id: 'm-leyenda', 'aria-hidden': 'true' });
  const alinPanel = h('section', { class: 'panel', id: 'm-alinear-panel', hidden: true, 'aria-label': t('mapa.alinear') });
  const nearPanel = h('section', { class: 'near-panel', id: 'm-near', hidden: true, 'aria-label': t('mapa.cerca') });
  root.replaceChildren(root.querySelector('h2'), toolbar, capasPanel, fondoPanel, alinPanel, hint, mapEl, legend, nearPanel);

  map = L.map(mapEl, {
    crs: L.CRS.Simple, minZoom: -2, maxZoom: 3, zoomSnap: 0.25, zoomDelta: 0.5,
    attributionControl: false, zoomControl: false, maxBounds: BOUNDS.pad(0.6), maxBoundsViscosity: 0.8, fadeAnimation: false,
  });
  L.control.zoom({ position: 'bottomleft' }).addTo(map); // at the top it covered the popups on a phone
  // Back to the whole region, for when the map got lost off to one side or zoomed in too far.
  const Centrar = L.Control.extend({ onAdd: () => {
    const b = h('button', { type: 'button', class: 'map-centrar', id: 'm-centrar', title: t('mapa.centrar'), 'aria-label': t('mapa.centrar'),
      onclick: () => { map.invalidateSize(); encuadrar(); } }, h('span', { 'aria-hidden': 'true' }, '⌖'));
    const box = h('div', { class: 'leaflet-bar' }, b);
    L.DomEvent.disableClickPropagation(box);
    return box;
  } });
  new Centrar({ position: 'bottomleft' }).addTo(map);
  const Undo = L.Control.extend({ onAdd: () => {
    const b = h('button', { type: 'button', class: 'btn small map-undo', id: 'm-deshacer', title: t('mapa.deshacer.ayuda'), 'aria-label': t('mapa.deshacer.ayuda'), onclick: deshacer }, '↶ ' + t('mapa.deshacer.ultimo'));
    b.hidden = !historial.length;
    L.DomEvent.disableClickPropagation(b);
    return b;
  } });
  new Undo({ position: 'topright' }).addTo(map);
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

/** Call when the map view becomes visible (Leaflet needs to measure the container). */
export function mapShown() {
  if (!map) return;
  setTimeout(() => {
    map.invalidateSize();
    if (!fitted) { encuadrar(); fitted = true; }
  }, 30);
}

export async function setRegion(regionId) {
  if (!app.regionVisible(regionId)) regionId = app.catalog.regiones.find((r) => app.regionVisible(r.id))?.id || 'eidos-7';
  if (mode === 'alinear') setMode('ver');
  if (regionId !== currentRegion) historial.length = 0;
  currentRegion = regionId;
  if (bg) URL.revokeObjectURL(bg.url);
  bg = alin = null;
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
    schemaLayer = L.imageOverlay(schemaUrl, BOUNDS, { alt: t('mapa.esquema', { region: app.catalog.REG.get(regionId)?.nombre }) });
  }
  showBase();
  await loadBackground();
  if (currentRegion !== regionId) return; // the player already went to another region
  drawMarkers();
  drawPins();
  if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
  if (mode === 'cerca') updateNearby();
  updateHint();
}

async function loadBackground() {
  const region = currentRegion;
  if (bg) URL.revokeObjectURL(bg.url);
  bg = null;
  const blob = sesion.get(region) || await fondos.get(region);
  const img = blob ? await readImage(blob) : null;
  if (region !== currentRegion) { if (img) URL.revokeObjectURL(img.url); return; }
  bg = img;
  showBase();
  refreshFondo();
}

// ---------- Schematic or the player's image ----------
/** Shows the whole map. Leaflet animates a pan to stay inside its limits each time the view changes, and that pan
 * could finish after the fit and leave the image off to one side: the limits go away during the fit. */
function encuadrar() {
  map.setMaxBounds(null);
  map.stop();
  map.fitBounds(bounds(), { animate: false });
  map.setMaxBounds(bounds().pad(0.6));
}
const imgSize = () => { const k = SIZE / Math.max(bg.w, bg.h); return { w: bg.w * k, h: bg.h * k }; };
const bounds = () => {
  if (!bgLayer) return BOUNDS;
  const { w, h: alto } = imgSize();
  return L.latLngBounds([SIZE - alto, 0], [SIZE, w]);
};
/** This region's alignment, if it was made with the image that is loaded now. */
const alinData = () => { const a = app.puntos.alin[currentRegion]; return a && sameImage(a, bg) ? a : null; };
/** The same, created empty the first time the player changes something. */
function alinNueva() {
  if (!alinData()) app.puntos.alin[currentRegion] = { t: 0, w: bg.w, h: bg.h, huella: bg.huella, marco: null, pares: {}, fijos: {} };
  return app.puntos.alin[currentRegion];
}

/** Places that can be placed on the image: first the camps the player has activated (their map shows them). */
function referencias() {
  const camps = app.catalog.camps(currentRegion).filter((c) => app.visible(c) && c.pos)
    .map((c) => ({ id: c.id, nombre: c.nombre_en, pos: effectivePos(c, app.puntos.mover, app.catalog), grupo: app.progress.isDone(c.id) ? 'tuyos' : 'otros' }));
  const refs = landmarks(currentRegion).map((l) => ({ ...l, grupo: 'lugares' }));
  const tuyos = spread(camps.filter((c) => c.grupo === 'tuyos'));
  const otros = camps.filter((c) => c.grupo === 'otros');
  return otros.length >= PARES_IDEAL || !refs.length ? [...tuyos, ...spread(otros), ...spread(refs)] : [...tuyos, ...spread([...otros, ...refs])];
}
const esReferencia = (id) => app.catalog.BY_ID.get(id)?.cat === 'campamento' || id.startsWith('ref:');

function pares() {
  const a = alinData();
  if (!a) return [];
  const puestos = new Map(landmarks(currentRegion).map((l) => [l.id, l.pos]));
  return Object.entries(a.pares).map(([id, m]) => {
    const c = app.catalog.BY_ID.get(id);
    return { id, m, e: puestos.get(id) || (c && effectivePos(c, app.puntos.mover, app.catalog)) };
  }).filter((p) => p.e);
}
function ajuste() {
  const { w, h: alto } = imgSize();
  return alignWith(alinData()?.marco || { x0: 0, y0: 0, x1: w, y1: alto }, pares(), mapArea(currentRegion));
}

/** Puts on screen the schematic, or the image if it's aligned (or being aligned). */
function showBase() {
  const verImagen = !!bg && (mode === 'alinear' || !app.ui.mapa.esquema);
  alin = verImagen ? ajuste() : null;
  const antes = bgLayer?._url;
  if (bgLayer && (!verImagen || antes !== bg.url)) { map.removeLayer(bgLayer); bgLayer = null; }
  if (verImagen && !bgLayer) bgLayer = L.imageOverlay(bg.url, [[0, 0], [1, 1]], { alt: t('mapa.fondo') });
  if (verImagen && !map.hasLayer(bgLayer)) { bgLayer.setBounds(bounds()); bgLayer.addTo(map).bringToBack(); }
  if (schemaLayer) {
    if (verImagen) map.removeLayer(schemaLayer);
    else if (!map.hasLayer(schemaLayer)) schemaLayer.addTo(map).bringToBack();
  }
  if (bgLayer?._url === antes) return;
  fitted = !root.hidden && map.getSize().x > 0;
  if (fitted) encuadrar();
  else map.setMaxBounds(bounds().pad(0.6));
}

/** Where a schematic point goes on screen. A point the player dragged on the image stays exactly there. */
function ll(p, id) {
  if (!alin) return toLL(p);
  return toLL(alinData()?.fijos[id] || alin.to(p));
}
/** The schematic point under a place on screen. */
function esquema(latlng) {
  const p = alin ? alin.from(raw(latlng)) : raw(latlng);
  return { x: clamp(p.x), y: clamp(p.y) };
}

// ---------- Undo ----------
// Every change to the points (a drag, a camp placed, a pin, the map's area...) can be undone, one at a time, while
// the player stays in the region: a point moved by accident doesn't have to stay there.
const historial = []; // app.puntos as it was before each change
function antes() {
  historial.push(JSON.stringify({ mover: app.puntos.mover, pines: app.puntos.pines, alin: app.puntos.alin }));
  if (historial.length > 50) historial.shift();
}
function deshacer() {
  const s = historial.pop();
  if (!s) return;
  const prev = JSON.parse(s);
  const ahora = Date.now();
  for (const [r, a] of Object.entries(app.puntos.alin)) {
    if (JSON.stringify(prev.alin[r]) === JSON.stringify(a)) continue;
    // The account keeps the most recent alignment of each region: the restored one has to be the newest.
    prev.alin[r] = { ...(prev.alin[r] || { w: a.w, h: a.h, huella: a.huella, marco: null, pares: {}, fijos: {} }), t: ahora };
  }
  Object.assign(app.puntos, prev);
  marcando = 0;
  app.savePuntos();
  app.emit('alineacion');
  refreshFondo();
  toast(t('mapa.deshecho'));
}
function updateUndo() {
  const b = root.querySelector('#m-deshacer');
  if (b) b.hidden = !historial.length;
}

function saveAlin() {
  app.puntos.alin[currentRegion].t = Date.now();
  app.savePuntos();
  app.emit('alineacion');
}

/** The player dragged a point to where it really is. */
function corregir(id, latlng) {
  antes();
  const m = raw(latlng);
  if (alin && esReferencia(id)) {
    alinNueva().pares[id] = { x: Math.round(m.x), y: Math.round(m.y) }; // a camp: its neighbors follow it
    return saveAlin();
  }
  const e = esquema(latlng);
  app.puntos.mover[id] = e;
  if (alin) { alinNueva().fijos[id] = { x: Math.round(m.x), y: Math.round(m.y), ex: e.x, ey: e.y }; return saveAlin(); }
  return soltar(id);
}
/** Back to where the guide puts it: forgets the player's corrections of that point. */
function aSuLugar(id) {
  antes();
  delete app.puntos.mover[id];
  const a = alinData();
  if (a && (a.pares[id] || a.fijos[id])) { delete a.pares[id]; delete a.fijos[id]; return saveAlin(); }
  app.savePuntos();
}
/** Forgets where the point was on the image. */
function soltar(id) {
  const a = app.puntos.alin[currentRegion];
  if (a?.fijos[id]) { delete a.fijos[id]; return saveAlin(); }
  return app.savePuntos();
}

// By default, only the priority categories (outfits, cans, camps, cores, fish, tears...).
// Crates, memory sticks, documents and Naytiba data are turned on in "Qué mostrar" (What to show).
export function defaultCapas() {
  return app.catalog.categorias.filter((c) => c.prioridad <= 16).map((c) => c.id);
}
function visibleCats() {
  const capas = app.ui.mapa.capas;
  if (capas === 'todas') return null;
  return new Set(Array.isArray(capas) && capas.length ? capas : defaultCapas());
}

// What you've got: faded on the map, or taken off it if the player chose so. Camps always stay (they're how you
// find your way and travel), and so does everything while correcting points.
const quitarHechos = () => !!app.ui.mapa.quitarHechos && mode !== 'editar';

// Things on the same point (a box and what it holds, the outfits of one chest...): each next one a little to the side,
// in pixels, so none hides another.
const LADOS = [[0, 0], [11, -7], [-11, -7], [0, 11]];
function iconFor(it, done, pos, lado = 0) {
  const cat = catOf(it);
  const cls = ['pin', done ? 'done' : '', pos.precision === 'confirmada' ? 'conf' : 'aprox', pos.corregido ? 'fixed' : '', it.cat === 'campamento' ? 'camp' : ''].filter(Boolean).join(' ');
  const color = /^#[0-9a-f]{6}$/i.test(cat.color) ? cat.color : '#666666';
  const [dx, dy] = LADOS[lado % LADOS.length];
  return L.divIcon({ className: 'pin-wrap', html: `<span class="${cls}" style="--c:${color}">${glyph(it.cat)}</span>`, iconSize: [26, 26], iconAnchor: [13 - dx, 13 - dy], popupAnchor: [dx, dy - 10] });
}
/** An item's point on the image: a variant with no point of its own goes exactly where the outfit it borrows it from. */
const llDe = (it, pos) => ll(pos, pos.viaVariante || it.id);

/** A category's pictogram, as in the map's markers, for the legend and the layers panel. */
function catIcon(c, extra = '') {
  const i = h('i', { class: `lg${c.id === 'campamento' ? ' camp' : ''}${extra}`, style: { '--c': c.color } });
  i.innerHTML = glyph(c.id); // fixed shapes from icons.js
  return i;
}
/** The legend: what each pictogram is (only the categories on the map now), then how sure each point is. */
function fillLegend(enMapa) {
  const el = root.querySelector('#m-leyenda');
  if (!el) return;
  const cats = app.catalog.categorias.filter((c) => enMapa.has(c.id));
  clear(el).append(
    ...cats.map((c) => h('span', null, catIcon(c), c.nombre)),
    h('span', { class: 'lg-estado' }, h('i', { class: 'lg aprox' }), t('mapa.leyenda.aprox')),
    h('span', { class: 'lg-estado' }, h('i', { class: 'lg conf' }), t('mapa.leyenda.confirmada')),
    quitarHechos() ? null : h('span', { class: 'lg-estado' }, h('i', { class: 'lg done' }), t('mapa.leyenda.hecho')));
}

function drawMarkers() {
  updateUndo();
  markersLayer.clearLayers();
  markerById.clear();
  if (mode === 'alinear') { drawRefs(); return; }
  const cats = visibleCats();
  const editing = mode === 'editar';
  const enMapa = new Set();
  const encima = new Map(); // markers already on each point
  for (const it of app.catalog.items) {
    if (it.lugares || it.region !== currentRegion || !app.visible(it)) continue; // fish go on their fishing spot
    if (cats && !cats.has(it.cat)) continue;
    if (it.cat !== 'campamento' && !app.progress.sigue(it)) continue; // camps always: they're how you find your way
    if (!editing && !app.progress.saleAhora(it)) continue; // of a chest's outfits, only the one this playthrough gives
    const pos = effectivePos(it, app.puntos.mover, app.catalog);
    if (!pos || pos.viaCampamento) continue;
    const done = app.progress.isDone(it.id);
    if (done && it.cat !== 'campamento' && quitarHechos()) continue;
    const k = `${Math.round(pos.x)},${Math.round(pos.y)}`;
    const lado = it.cat === 'campamento' ? 0 : encima.get(k) || 0;
    if (it.cat !== 'campamento') encima.set(k, lado + 1);
    const m = L.marker(llDe(it, pos), { icon: iconFor(it, done, pos, lado), title: plainName(it), alt: plainName(it), keyboard: true, draggable: editing, riseOnHover: true, zIndexOffset: it.cat === 'campamento' ? -100 : 0 });
    m.on('click', () => openPopup(it, m));
    m.on('dragend', () => {
      corregir(it.id, m.getLatLng());
      toast(t('mapa.corregido', { nombre: plainName(it) }));
    });
    m.addTo(markersLayer);
    markerById.set(it.id, m);
    enMapa.add(it.cat);
  }
  if (drawSpots()) enMapa.add('pez');
  fillLegend(enMapa);
}

// Fishing spots: one marker per spot, with its fish, the bait and a checkbox for each.
function drawSpots(force) {
  const cats = visibleCats();
  let n = 0;
  for (const l of app.catalog.lugares) {
    if (l.region !== currentRegion || markerById.has(l.id)) continue;
    if ((cats && !cats.has('pez')) || !app.progress.sigue('pez')) { if (l.id !== force) continue; }
    const peces = app.catalog.pecesEn(l.id).filter((p) => app.visible(p));
    const faltan = peces.filter((p) => !app.progress.isDone(p.id)).length;
    if (!faltan && quitarHechos() && l.id !== force) continue; // every fish of this spot caught
    const title = t(faltan ? 'mapa.pesca.faltan' : 'mapa.pesca.completo', { lugar: l.nombre, n: faltan });
    const fix = app.puntos.mover[l.id];
    const m = L.marker(ll(fix || l.pos, l.id), {
      icon: L.divIcon({ className: 'pin-wrap', html: `<span class="pin spot aprox${faltan ? '' : ' done'}${fix ? ' fixed' : ''}">${glyph('pez')}</span>`, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -12] }),
      title, alt: title, keyboard: true, draggable: mode === 'editar', riseOnHover: true, zIndexOffset: 200,
    });
    m.on('click', () => openSpot(l, m));
    m.on('dragend', () => {
      corregir(l.id, m.getLatLng());
      toast(t('mapa.corregido', { nombre: l.nombre }));
    });
    m.addTo(markersLayer);
    markerById.set(l.id, m);
    n++;
  }
  return n;
}

function openSpot(l, m, resaltar = []) {
  const peces = app.catalog.pecesEn(l.id).filter((p) => app.visible(p));
  const content = h('div', { class: 'popup spot-popup' },
    h('strong', null, '🎣 ' + l.nombre),
    h('p', { class: 'small' }, app.sinSpoilers(l.como)),
    h('ul', null, peces.map((p) => {
      const st = app.progress.status(p.id);
      const n = p.lugares.find((x) => x.id === l.id).fuentes.length;
      const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(p) }) });
      cb.checked = st.done;
      cb.disabled = st.done && !st.own;
      cb.dataset.pez = p.id;
      cb.addEventListener('change', () => {
        app.progress.set(p.id, cb.checked); // redraws the points and closes the popup: it gets reopened
        const again = markerById.get(l.id);
        if (!again) return;
        openSpot(l, again, resaltar);
        document.querySelector(`.spot-popup input[data-pez="${p.id}"]`)?.focus({ preventScroll: true });
      });
      return h('li', { class: resaltar.includes(p.id) ? 'hit' : '' }, cb,
        h('button', { type: 'button', class: 'linklike', onclick: () => { m.closePopup(); openDetail(p.id); } }, p.nombre_en),
        h('span', { class: 'muted small' }, p.carnada + (n === 1 ? ' · ' + t('mapa.pesca.1guia') : '')));
    })));
  m.unbindPopup();
  // The list fits in the mobile map and doesn't end up under the zoom buttons.
  m.bindPopup(content, { maxWidth: 225, maxHeight: Math.max(170, Math.round(map.getSize().y * 0.45)), autoPanPaddingTopLeft: [60, 12], autoPanPaddingBottomRight: [12, 12] }).openPopup();
}

function openPopup(it, m) {
  const st = app.progress.status(it.id);
  const cb = h('input', { type: 'checkbox', 'aria-label': t('item.marcar', { nombre: plainName(it) }) });
  cb.checked = st.done;
  cb.disabled = st.done && !st.own;
  cb.addEventListener('change', () => {
    app.progress.set(it.id, cb.checked);
    if (cb.checked && it.cat !== 'campamento' && quitarHechos()) toast(t('mapa.quitado', { nombre: plainName(it) }), { ms: 6000 });
  });
  const pos = effectivePos(it, app.puntos.mover, app.catalog);
  const content = h('div', { class: 'popup' },
    h('strong', null, plainName(it)),
    h('div', { class: 'muted small' }, `${catOf(it).singular} · ${pos.viaVariante ? t('item.viavariante.corto') : pos.corregido ? t('item.corregida') : pos.precision === 'confirmada' ? t('item.confirmada') : t('item.aprox')}`),
    it.pasos?.[0] ? h('p', { class: 'small' }, app.sinSpoilers(it.pasos[0])) : null,
    h('div', { class: 'popup-actions' },
      h('label', { class: 'toggle' }, cb, h('span', null, t('item.conseguido'))),
      h('button', { type: 'button', class: 'btn small', onclick: () => { m.closePopup(); openDetail(it.id); } }, t('item.detalles')),
      mode === 'editar' && (app.puntos.mover[it.id] || alinData()?.pares[it.id] || alinData()?.fijos[it.id]) ? h('button', { type: 'button', class: 'btn small', onclick: () => { m.closePopup(); aSuLugar(it.id); } }, t('mapa.deshacer')) : null));
  m.unbindPopup();
  m.bindPopup(content, { maxWidth: 280, autoPanPadding: [20, 20] }).openPopup();
}

// Pins also remember their place on the image they were put on.
const ponerPin = (p, latlng) => {
  const m = raw(latlng);
  Object.assign(p, esquema(latlng), { img: alin ? { x: Math.round(m.x), y: Math.round(m.y), de: bg.huella } : undefined });
};

function drawPins() {
  pinsLayer.clearLayers();
  if (mode === 'alinear') return;
  for (const p of app.puntos.pines.filter((x) => x.region === currentRegion)) {
    const m = L.marker(alin && p.img?.de === bg.huella ? toLL(p.img) : ll(p), { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin user">★</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), title: p.nota || t('mapa.pin'), keyboard: true, draggable: mode === 'editar' });
    m.on('click', () => {
      const content = h('div', { class: 'popup' }, h('strong', null, t('mapa.pin')), h('p', null, p.nota || t('mapa.pin.sinnota')),
        h('button', { type: 'button', class: 'btn small', onclick: () => { antes(); app.puntos.pines = app.puntos.pines.filter((x) => x !== p); app.savePuntos(); } }, t('mapa.pin.borrar')));
      m.unbindPopup();
      m.bindPopup(content).openPopup();
    });
    m.on('dragend', () => { antes(); ponerPin(p, m.getLatLng()); app.savePuntos(); });
    m.addTo(pinsLayer);
  }
}

/** Opens the map in "Near me" mode (from the Cerca tab or from the assistant). */
export async function startNearbyOnMap(region) {
  if (region && region !== currentRegion && app.regionVisible(region)) await setRegion(region);
  setMode('cerca');
}

function setMode(next) {
  mode = next;
  showBase();
  root.querySelector('#m-cerca').setAttribute('aria-pressed', String(mode === 'cerca'));
  root.querySelector('#m-editar').setAttribute('aria-pressed', String(mode === 'editar'));
  root.querySelector('#m-near').hidden = mode !== 'cerca';
  root.classList.toggle('editing', mode === 'editar');
  root.classList.toggle('alineando', mode === 'alinear');
  root.querySelector('#m-alinear-panel').hidden = mode !== 'alinear';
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
  if (mode === 'alinear') placeRef(e.latlng);
  else if (mode === 'cerca') {
    app.ui.cerca = { ...app.ui.cerca, region: currentRegion, origen: esquema(e.latlng), campamento: '' };
    app.saveUI();
    updateNearby();
  } else if (mode === 'editar') {
    const pin = { id: 'pin-' + Date.now().toString(36), region: currentRegion };
    ponerPin(pin, e.latlng);
    const nota = await ask({ texto: t('mapa.pin.nota'), si: t('mapa.pin.agregar'), campo: true });
    if (nota === null) return;
    antes();
    app.puntos.pines.push({ ...pin, nota: nota.slice(0, 300) });
    app.savePuntos();
  }
}

/** Recalculates and renders "Near me" in the panel under the map. */
export function updateNearby() {
  const panel = root.querySelector('#m-near');
  const c = app.ui.cerca;
  if (originMarker) { map.removeLayer(originMarker); originMarker = null; }
  let res = null;
  if (c.region === currentRegion && (c.origen || c.campamento)) {
    try {
      res = nearby(app.catalog, app.progress, { region: currentRegion, origen: c.origen, campamento: c.campamento, categorias: (c.cats || []).filter((x) => app.progress.sigue(x)), visible: (it) => app.visible(it) && app.progress.sigue(it), overrides: app.puntos.mover });
      originMarker = L.marker(ll(res.origen, c.campamento), { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin me"></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), title: t('mapa.aqui'), keyboard: false, interactive: false }).addTo(map);
    } catch { res = null; }
  }
  renderNearby(panel, res, { region: currentRegion, enMapa: true });
}

/** The requested items that have a visible point, limited to the first one's region. */
function located({ ids, lugar }) {
  const items = ids.map((id) => app.catalog.BY_ID.get(app.catalog.resolve(id))).filter(Boolean);
  // A fish is shown at the requested spot, in the open region if it's also found there, or at its best spot.
  const posOf = (it) => (lugar && it.lugares ? effectivePos({ lugares: it.lugares.filter((l) => l.id === lugar) }, app.puntos.mover, app.catalog) : null)
    || (it.lugares && effectivePos(it, app.puntos.mover, app.catalog, currentRegion))
    || effectivePos(it, app.puntos.mover, app.catalog);
  const withPos = items.map((it) => ({ it, pos: posOf(it) })).filter((x) => x.pos && app.visible(x.it)).map((x) => ({ ...x, region: x.pos.region || x.it.region }));
  const region = withPos[0]?.region;
  return { region, sameRegion: withPos.filter((x) => x.region === region) };
}

export function countItems(sel) {
  const { region, sameRegion } = located(sel);
  return { mostrados: sameRegion.length, region };
}

/** Centers the map and highlights those points. Used by "Ver en el mapa" and the assistant (mostrar_en_mapa). */
export function showItems(sel) {
  const { region, sameRegion } = located(sel);
  if (!sameRegion.length) return { mostrados: 0 };
  const run = async () => {
    map.invalidateSize();
    if (mode === 'alinear') setMode('ver');
    if (currentRegion !== region) await setRegion(region);
    highlightLayer.clearLayers();
    // If the category is hidden in "Qué mostrar", add the point anyway.
    for (const { it, pos } of sameRegion) {
      if (pos.lugar) { drawSpots(pos.lugar); continue; }
      if (markerById.has(it.id)) continue;
      const m = L.marker(llDe(it, pos), { icon: iconFor(it, app.progress.isDone(it.id), pos), title: plainName(it), alt: plainName(it), keyboard: true });
      m.on('click', () => openPopup(it, m));
      m.addTo(markersLayer);
      markerById.set(it.id, m);
    }
    const en = sameRegion.map(({ it, pos }) => (pos.lugar ? ll(pos, pos.lugar) : llDe(it, pos)));
    for (const donde of en) {
      L.marker(donde, { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin pulse"></span>', iconSize: [44, 44], iconAnchor: [22, 22] }), interactive: false, keyboard: false }).addTo(highlightLayer);
    }
    // No animation: Leaflet ignores a move requested while another zoom is still animating.
    if (sameRegion.length === 1) map.setView(en[0], 1.5, { animate: false });
    else map.fitBounds(L.latLngBounds(en).pad(0.3), { animate: false });
    const first = sameRegion[0];
    const m = markerById.get(first.pos.lugar || first.it.id);
    if (m && first.pos.lugar) openSpot(app.catalog.LUGAR.get(first.pos.lugar), m, sameRegion.map((x) => x.it.id));
    else if (m) openPopup(first.it, m);
    setTimeout(() => highlightLayer.clearLayers(), 8000);
  };
  setTimeout(run, 60); // gives the map view time to show and Leaflet time to measure the container
  return { mostrados: sameRegion.length, region };
}

function fillCapas(panel) {
  const cats = app.catalog.categorias.filter((c) => (c.id === 'campamento' || app.progress.sigue(c.id)) && app.catalog.items.some((i) => i.cat === c.id && (i.pos || i.lugares)));
  const sel = visibleCats();
  const quick = (val) => () => { app.ui.mapa.capas = val; app.saveUI(); drawMarkers(); fillCapas(panel); };
  const quitar = h('input', { type: 'checkbox', id: 'm-quitar-hechos', 'aria-describedby': 'm-quitar-hechos-ayuda' });
  quitar.checked = !!app.ui.mapa.quitarHechos;
  quitar.addEventListener('change', () => { app.ui.mapa.quitarHechos = quitar.checked; app.saveUI(); drawMarkers(); });
  clear(panel).append(
    h('label', { class: 'toggle' }, quitar, h('span', null, t('mapa.quitarhechos'))),
    h('p', { class: 'small muted', id: 'm-quitar-hechos-ayuda' }, t('mapa.quitarhechos.ayuda')),
    h('div', { class: 'row-btns' },
    h('button', { type: 'button', class: 'btn small', onclick: quick(null) }, t('mapa.capas.prio')),
    h('button', { type: 'button', class: 'btn small', onclick: quick('todas') }, t('mapa.capas.todas')),
    h('button', { type: 'button', class: 'btn small', onclick: quick(['campamento']) }, t('mapa.capas.camps'))),
  h('fieldset', null, h('legend', null, t('mapa.capas')),
    h('div', { class: 'capas' }, cats.map((c) => {
      const cb = h('input', { type: 'checkbox', value: c.id });
      cb.checked = !sel || sel.has(c.id);
      cb.addEventListener('change', () => {
        const all = [...panel.querySelectorAll('.capas input[type=checkbox]')].filter((x) => x.checked).map((x) => x.value);
        app.ui.mapa.capas = all.length === cats.length ? 'todas' : all;
        app.saveUI();
        drawMarkers();
      });
      return h('label', { class: 'toggle' }, cb, catIcon(c), c.nombre);
    }))));
}

// ---------- Align mode ----------
function startAlign() {
  if (!bg) return;
  for (const [btn, panel] of [['#m-fondo', '#m-fondo-panel'], ['#m-capas', '#m-capas-panel']]) {
    root.querySelector(panel).hidden = true;
    root.querySelector(btn).setAttribute('aria-expanded', 'false');
  }
  marcando = 0;
  refActual = siguiente();
  hideToast();
  setMode('alinear');
  map.invalidateSize();
  encuadrar();
  root.querySelector('#m-alinear-panel').scrollIntoView({ block: 'nearest' });
}

/** Next place without a spot on the image, starting after the current one. */
function siguiente() {
  const puestos = alinData()?.pares || {};
  const refs = referencias();
  const i = refs.findIndex((r) => r.id === refActual);
  return ([...refs.slice(i + 1), ...refs.slice(0, i + 1)].find((r) => !puestos[r.id]) || refs[0])?.id || '';
}

function placeRef(latlng) {
  if (!bounds().contains(latlng)) { toast(t('mapa.alinear.fuera')); return; }
  const m = { x: Math.round(raw(latlng).x), y: Math.round(raw(latlng).y) };
  if (marcando === 1) { esquina = m; marcando = 2; drawMarkers(); return; }
  if (marcando === 2) {
    const marco = { x0: Math.min(esquina.x, m.x), y0: Math.min(esquina.y, m.y), x1: Math.max(esquina.x, m.x), y1: Math.max(esquina.y, m.y) };
    if (marco.x1 - marco.x0 < 30 || marco.y1 - marco.y0 < 30) return; // too small: a second tap on the same corner
    antes();
    alinNueva().marco = marco;
    marcando = 0;
    return saveAlin();
  }
  if (!refActual) return;
  antes();
  alinNueva().pares[refActual] = m;
  refActual = siguiente();
  saveAlin();
}

const refIcon = (cls) => L.divIcon({ className: 'pin-wrap', html: `<span class="pin ref ${cls}"></span>`, iconSize: [26, 26], iconAnchor: [13, 13] });

// The selected place is on the image where the guide thinks it is, with its name: the player taps where it really
// is, drags it there, or taps it to say it's right. The ones already placed can be dragged or picked again; the rest
// are faint dots that don't catch taps.
function drawRefs() {
  const refs = referencias();
  const puestos = alinData()?.pares || {};
  for (const r of refs) {
    const sel = r.id === refActual && !marcando;
    const donde = puestos[r.id] ? toLL(puestos[r.id]) : toLL(alin.to(r.pos));
    if (!sel && !puestos[r.id]) { L.marker(donde, { icon: refIcon('libre'), interactive: false, keyboard: false }).addTo(markersLayer); continue; }
    const m = L.marker(donde, { icon: refIcon([puestos[r.id] ? 'puesto' : 'libre', sel ? 'sel' : ''].join(' ')), title: r.nombre, alt: r.nombre, draggable: !marcando, zIndexOffset: sel ? 1000 : 500 });
    if (sel) m.bindTooltip(h('span', null, r.nombre), { permanent: true, direction: 'top', offset: [0, -10], className: 'ref-tip' });
    m.on('click', () => {
      if (sel && !puestos[r.id]) return corregirRef(r.id, m.getLatLng(), true);
      refActual = r.id;
      drawMarkers();
    });
    m.on('dragend', () => { refActual = r.id; corregirRef(r.id, m.getLatLng()); });
    m.addTo(markersLayer);
  }
  if (marcando === 2) L.marker(toLL(esquina), { icon: refIcon('sel'), interactive: false, keyboard: false }).addTo(markersLayer);
  const a = alinData();
  if (a?.marco && !marcando) L.rectangle([toLL({ x: a.marco.x0, y: a.marco.y0 }), toLL({ x: a.marco.x1, y: a.marco.y1 })], { color: '#ff3d00', weight: 2, dashArray: '6 6', fill: false, interactive: false }).addTo(markersLayer);
  fillAlign(refs, puestos);
}

function corregirRef(id, latlng, avanzar = false) {
  antes();
  const m = raw(latlng);
  if (bounds().contains(latlng)) alinNueva().pares[id] = { x: Math.round(m.x), y: Math.round(m.y) };
  if (avanzar) refActual = siguiente();
  saveAlin();
}

function fillAlign(refs, puestos) {
  const n = Object.keys(puestos).length;
  const a = alinData();
  const grupos = ['tuyos', 'otros', 'lugares'].map((g) => [g, refs.filter((r) => r.grupo === g)]).filter(([, rs]) => rs.length);
  const sel = h('select', { id: 'm-alinear-ref' }, grupos.map(([g, rs]) => h('optgroup', { label: t('mapa.alinear.g.' + g) },
    rs.map((r) => h('option', { value: r.id }, (puestos[r.id] ? '✓ ' : '') + r.nombre)))));
  sel.value = refActual;
  sel.addEventListener('change', () => { refActual = sel.value; drawMarkers(); });
  const estado = marcando ? t('mapa.alinear.marco' + marcando)
    : n === 0 ? t('mapa.alinear.cero') : n < MIN_PARES ? t('mapa.alinear.pocos', { n }) : t('mapa.alinear.bien', { n });
  const panel = root.querySelector('#m-alinear-panel');
  const foco = panel.contains(document.activeElement) ? document.activeElement.id : '';
  clear(panel).append(...[
    h('label', { class: 'field', hidden: !!marcando }, h('span', null, t('mapa.alinear.toca')), sel),
    h('p', { class: 'small' + (marcando ? '' : ' muted'), role: 'status' }, estado),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn primary', id: 'm-alinear-listo', onclick: endAlign }, t('mapa.alinear.listo')),
      marcando ? null : puestos[refActual]
        ? h('button', { type: 'button', class: 'btn', id: 'm-alinear-otro', onclick: () => { antes(); delete puestos[refActual]; saveAlin(); } }, t('mapa.alinear.quitar'))
        : h('button', { type: 'button', class: 'btn', id: 'm-alinear-otro', onclick: () => { refActual = siguiente(); drawMarkers(); } }, t('mapa.alinear.saltar'))),
    n < PARES_IDEAL && !marcando ? h('div', { class: 'small' },
      a?.marco || n ? null : h('p', { class: 'muted' }, t('mapa.alinear.marco.ayuda')),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn small', id: 'm-marco', onclick: () => { marcando = 1; drawMarkers(); } }, t('mapa.alinear.marco')),
        a?.marco ? h('button', { type: 'button', class: 'btn small', onclick: () => { antes(); a.marco = null; saveAlin(); } }, t('mapa.alinear.marco.quitar')) : null)) : null,
    marcando ? h('button', { type: 'button', class: 'btn small', onclick: () => { marcando = 0; drawMarkers(); } }, t('comun.cancelar')) : null,
    n || a?.marco ? h('button', { type: 'button', class: 'linklike small', id: 'm-alinear-borrar', onclick: async () => {
      if (!await ask({ texto: t('mapa.alinear.borrar.confirmar'), si: t('mapa.alinear.borrar'), peligro: true })) return;
      antes();
      Object.assign(alinNueva(), { marco: null, pares: {} });
      saveAlin();
    } }, t('mapa.alinear.borrar')) : null].filter(Boolean));
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
}

function endAlign() {
  marcando = 0;
  app.ui.mapa.esquema = false;
  app.saveUI();
  setMode('ver');
  map.invalidateSize();
  encuadrar();
  toast(t('mapa.alinear.hecho'), { ms: 6000 });
}

// ---------- "Fondo propio" panel ----------
function refreshFondo() {
  const panel = root.querySelector('#m-fondo-panel');
  if (!panel.hidden) fillFondo(panel);
}

function fillFondo(panel) {
  const file = h('input', { type: 'file', accept: 'image/*', id: 'm-fondo-file' });
  const nMov = Object.keys(app.puntos.mover).length;
  const nPin = app.puntos.pines.length;
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    const region = currentRegion;
    const img = await readImage(f);
    if (!img) { toast(t('mapa.fondo.imagen'), { error: true }); return; }
    URL.revokeObjectURL(img.url);
    if (await fondos.set(region, f)) sesion.delete(region);
    else { sesion.set(region, f); toast(t('mapa.fondo.sesion'), { error: true }); }
    if (region !== currentRegion) return;
    await loadBackground();
    app.ui.mapa.esquema = false;
    app.saveUI();
    setMode(mode === 'alinear' ? 'ver' : mode);
    refreshFondo();
    const a = alinData();
    toast(t(a && (a.marco || Object.keys(a.pares).length) ? 'mapa.fondo.reconocida' : 'mapa.fondo.listo'), { ms: 7000 });
  });
  const ver = h('input', { type: 'checkbox', id: 'm-ver-esquema' });
  ver.checked = !!app.ui.mapa.esquema;
  ver.addEventListener('change', () => { app.ui.mapa.esquema = ver.checked; app.saveUI(); setMode(mode); });
  const sirve = referencias().length >= MIN_PARES; // the final area has no points to place
  clear(panel).append(
    h('p', { class: 'small muted', hidden: !sirve }, t('mapa.fondo.ayuda') + (enArtifact() ? ' ' + t('mapa.fondo.cuenta') : '')),
    h('label', { class: 'field', hidden: !sirve }, h('span', null, t('mapa.fondo.cargar')), file),
    ...(bg ? [
      h('label', { class: 'toggle' }, ver, h('span', null, t('mapa.fondo.esquema'))),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn primary', id: 'm-alinear', onclick: startAlign }, t('mapa.alinear')),
        h('button', { type: 'button', class: 'btn', id: 'm-fondo-quitar', onclick: async () => {
          sesion.delete(currentRegion);
          await fondos.del(currentRegion);
          await loadBackground();
          drawMarkers();
          drawPins();
          toast(t('mapa.fondo.quitado'));
        } }, t('mapa.fondo.quitar'))),
    ] : []),
    h('hr'),
    h('p', { class: 'small' }, t('mapa.correcciones.n', { n: nMov, p: nPin })),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn', onclick: exportCorrections, disabled: !(nMov || nPin) }, t('mapa.correcciones.exportar')),
      h('button', { type: 'button', class: 'btn danger', disabled: !(nMov || nPin), onclick: async () => {
        if (!await ask({ texto: t('mapa.correcciones.confirmar'), si: t('mapa.correcciones.descartar'), peligro: true })) return;
        antes();
        app.puntos.mover = {};
        app.puntos.pines = [];
        for (const a of Object.values(app.puntos.alin)) if (Object.keys(a.fijos).length) { a.fijos = {}; a.t = Date.now(); }
        app.savePuntos();
        app.emit('alineacion');
        fillFondo(panel);
      } }, t('mapa.correcciones.borrar'))),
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
    instrucciones: t('mapa.correcciones.instrucciones'),
    puntos,
    pines: app.puntos.pines.map(({ img, ...p }) => p), // without the player's image coordinates
  };
  download(t('mapa.correcciones.archivo'), JSON.stringify(out, null, 2));
}

export function nearestCampName(region, p) {
  const n = nearestCamp(app.catalog, region, p, app.puntos.mover);
  return n ? n.c.nombre_en : null;
}
