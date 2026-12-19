// Shared app state: catalog, progress, interface preferences, map corrections.
import { catalog, localizeCatalog } from './data.js';
import { t, lang, setLang, LANGS } from './i18n/index.js';
import { Progress, emptyState } from './core/progress.js';
import { mergeAligns } from './core/align.js';
import { readJSON, writeJSON, KEYS, storageAvailable } from './lib/storage.js';

const UI_DEFAULT = {
  vista: 'lista',
  filtro: { region: '', cat: '', q: '', ocultar: false, sinVerificar: false },
  mapa: { region: 'great-desert', capas: null, esquema: false, quitarHechos: false },
  cerca: { region: 'great-desert', campamento: '', origen: null, cats: [] },
  spoiler: null, // null = no limit; number = order of the last visible region
  tema: 'auto',
  idioma: null, // 'es' | 'en'; null = first visit, detected below
  inicio: true, // show the home screen (progress summary) when opening the guide
  donde: null, // the last screen used other than home: "Seguir donde me quedé" goes back there
  ultimas: [], // [{id, p: playthrough, at}] the last marks on this device, newest first
  anteriorNo: {}, // {playthroughId: true}: the player said their outfits are from this playthrough, don't ask again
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

function loadPuntos() {
  const p = readJSON(KEYS.puntos, null) || {};
  return { mover: p.mover || {}, pines: p.pines || [], alin: mergeAligns(p.alin) };
}

// Language on the first visit: Spanish if this browser already had the guide (it used to be Spanish only) or is
// set to Spanish; English otherwise. After that, whatever the player chose with the ES / EN button.
const yaTenia = !!(readJSON(KEYS.ui, null) || readJSON(KEYS.progreso, null));
function idiomaInicial(ui) {
  if (LANGS.includes(ui.idioma)) return ui.idioma;
  return yaTenia || /^es\b/i.test(navigator.language || 'es') ? 'es' : 'en';
}

export const app = {
  catalog,
  progress: new Progress(catalog, readJSON(KEYS.progreso, null) || emptyState()),
  ui: loadUI(),
  // mover: corrected points (on the schematic) · pines: the player's pins · alin: alignment with their image, per region
  puntos: loadPuntos(),
  localOk: storageAvailable(),
  listeners: new Map(),
  saveStatus: 'local',
  modo: import.meta.env.MODE, // 'production' (Pages) or 'single' (artifact)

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

  // ---------- Language ----------
  setIdioma(l) {
    setLang(l);
    this.ui.idioma = lang();
    this.saveUI();
    localizeCatalog();
    this.emit('idioma');
  },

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
    if (!regionId || regionId === 'global') return t('region.general');
    const r = catalog.REG.get(regionId);
    if (!r) return regionId;
    return this.regionVisible(regionId) ? r.nombre : t('region.oculta', { n: r.orden });
  },
  /** Hides terms in a text that belong to regions past the chosen limit. */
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
      out = out.replace(re, t('region.numero', { n: r.orden }));
    }
    return out;
  },


  posOverride(id) { return this.puntos.mover[id] || null; },
};

app.setIdioma(idiomaInicial(app.ui));

// The last things marked (only on this device), for "La última vez" on the home screen.
const ULTIMAS = 8;
app.progress.onChange((reason, data) => {
  if (reason !== 'set' || !data) return;
  const perfil = app.progress.active.id;
  let u = (app.ui.ultimas || []).filter((x) => !(x.p === perfil && data.ids.includes(x.id)));
  if (data.value) u = [...data.ids.slice(-ULTIMAS).reverse().map((id) => ({ id, p: perfil, at: Date.now() })), ...u];
  app.ui.ultimas = u.slice(0, ULTIMAS);
  app.saveUI();
});

app.progress.onChange(() => {
  const ok = writeJSON(KEYS.progreso, app.progress.state);
  if (!ok && app.saveStatus === 'local') app.emit('guardado', 'sinlocal');
  app.emit('progreso');
});
