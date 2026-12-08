// Estado compartido de la app: catálogo, progreso, preferencias de interfaz, correcciones del mapa.
import { catalog } from './data.js';
import { Progress, emptyState } from './core/progress.js';
import { availableIn } from './core/catalog.js';
import { readJSON, writeJSON, KEYS, storageAvailable } from './lib/storage.js';

const UI_DEFAULT = {
  vista: 'lista',
  filtro: { region: '', cat: '', q: '', ocultar: false, sinVerificar: false },
  mapa: { region: 'great-desert', capas: null, opacidad: 1 },
  cerca: { region: 'great-desert', campamento: '', origen: null, cats: [] },
  spoiler: null, // null = sin límite; número = orden de la última región visible
  tema: 'auto',
};

function loadUI() {
  const saved = readJSON(KEYS.ui, null);
  if (!saved || typeof saved !== 'object') return structuredClone(UI_DEFAULT);
  return {
    ...structuredClone(UI_DEFAULT),
    ...saved,
    filtro: { ...UI_DEFAULT.filtro, ...(saved.filtro || {}) },
    mapa: { ...UI_DEFAULT.mapa, ...(saved.mapa || {}) },
    cerca: { ...UI_DEFAULT.cerca, ...(saved.cerca || {}) },
  };
}

export const app = {
  catalog,
  progress: new Progress(catalog, readJSON(KEYS.progreso, null) || emptyState()),
  ui: loadUI(),
  puntos: readJSON(KEYS.puntos, null) || { mover: {}, pines: [] },
  localOk: storageAvailable(),
  listeners: new Map(),
  saveStatus: 'local',
  modo: import.meta.env.MODE, // 'production' (Pages) o 'single' (artifact)

  on(evt, fn) {
    if (!this.listeners.has(evt)) this.listeners.set(evt, new Set());
    this.listeners.get(evt).add(fn);
  },
  emit(evt, data) {
    for (const fn of this.listeners.get(evt) || []) {
      try { fn(data); } catch (e) { console.error(e); }
    }
  },
  saveUI() { writeJSON(KEYS.ui, this.ui); },
  savePuntos() { writeJSON(KEYS.puntos, this.puntos); this.emit('puntos'); },
  setSaveStatus(s) { this.saveStatus = s; this.emit('guardado', s); },

  // ---------- Spoilers ----------
  regionVisible(regionId) {
    if (this.ui.spoiler == null || !regionId || regionId === 'global') return true;
    const r = catalog.REG.get(regionId);
    return !r || r.orden <= this.ui.spoiler;
  },
  visible(it) {
    if (!this.regionVisible(it.region)) return false;
    if (it.spoiler && this.ui.spoiler != null && it.region === 'global') return false;
    return true;
  },
  regionName(regionId) {
    if (!regionId || regionId === 'global') return 'General';
    const r = catalog.REG.get(regionId);
    if (!r) return regionId;
    return this.regionVisible(regionId) ? r.nombre : `Región ${r.orden} (oculta)`;
  },
  /** Oculta en un texto los términos que pertenecen a regiones posteriores al límite elegido. */
  sinSpoilers(text) {
    if (this.ui.spoiler == null || !text) return text;
    const terms = catalog.mecanicas?.spoilers || [];
    let out = String(text);
    for (const term of terms) {
      if (this.regionVisible(term.region)) continue;
      const re = new RegExp(term.termino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out = out.replace(re, '▒▒▒');
    }
    for (const r of catalog.regiones) {
      if (this.regionVisible(r.id)) continue;
      const re = new RegExp(r.nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out = out.replace(re, `Región ${r.orden}`);
    }
    return out;
  },

  disponible(it) { return availableIn(it, this.progress.active.partida); },

  posOverride(id) { return this.puntos.mover[id] || null; },
};

app.progress.onChange(() => {
  const ok = writeJSON(KEYS.progreso, app.progress.state);
  if (!ok && app.saveStatus === 'local') app.emit('guardado', 'sinlocal');
  app.emit('progreso');
});
