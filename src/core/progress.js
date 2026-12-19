// Progress by profile (playthrough). Pure logic, no storage: the caller decides where to save.
//
// Scope of each category:
//  - "cuenta" (account): trophies and Boss Challenge. Counted once for the whole account: if marked in
//    any profile, it's done in all of them.
//  - "acumula" (carries over): categories with `acumula: true` (cans, camps, outfits, data bank, fish...).
//    Anything marked in an earlier playthrough counts in the following ones.
//  - "partida" (playthrough): the rest (cores, modules, requests, photos...). Each profile keeps its own count.
import { t } from '../i18n/index.js';
import { limpiarCats, limpiarPropios, esPredefinido, predefinidoIgual, resolver } from './seguimiento.js';
import { enPartida } from './variantes.js';

// Default playthrough names. They are saved as they are, in any language; profileName shows them translated.
export const PARTIDAS = {
  ng: 'Primera partida',
  ngp: 'NG+',
  ngpp: 'NG++',
  ng3: 'NG+++',
};

/** A playthrough's name to show: the default one follows the interface language. */
export function profileName(p) { return p?.nombre === PARTIDAS.ng ? t('perfil.primera') : p?.nombre; }

const CUENTA = new Set(['trofeo', 'jefe']);
// The playthrough type that comes right before each one (for "Primera partida" placed above an NG+, and so on).
const TIPO_ANTERIOR = { ngp: 'ng', ngpp: 'ngp', ng3: 'ngpp' };

export function emptyState() {
  return {
    version: 1,
    perfilActivo: 'p1',
    perfiles: [{ id: 'p1', nombre: PARTIDAS.ng, partida: 'ng', checked: {} }],
    updatedAt: 0,
  };
}

function cleanChecked(obj) {
  const out = {};
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (v === true && typeof k === 'string' && k.length > 0 && k.length < 200) out[k] = true;
    }
  }
  return out;
}

/** What the playthrough tracks: the ID of a tracking profile; nothing means everything. */
function cleanSeguir(v, propios) {
  if (typeof v !== 'string' || v === 'todo') return {};
  return esPredefinido(v) || propios.some((x) => x.id === v) ? { seguir: v } : {};
}
const sameSeguir = (a, b) => (a || 'todo') === (b || 'todo');
const sameJSON = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Until 2026-12-09 a playthrough kept a list of categories. It becomes the built-in profile with the same
 * categories, or a profile of the player's own ("Mi selección").
 */
function migrarSeguir(perfiles, propios) {
  for (const p of perfiles) {
    if (!Array.isArray(p.seguir)) continue;
    const cats = limpiarCats(p.seguir);
    const igual = cats.length ? predefinidoIgual(cats) : 'todo';
    if (igual) { p.seguir = igual; continue; }
    const id = 'u-' + p.id.replace(/[^\w-]/g, '').slice(0, 30);
    if (!propios.some((x) => x.id === id)) propios.push({ id, nombre: t('seguir.migrado'), descripcion: '', cats });
    p.seguir = id;
  }
}

/** Own tracking profiles: what changed on this device wins; deleted here stays deleted unless changed elsewhere. */
function mergeSeguimientos(base, remote, local) {
  const map = (s) => new Map((s?.seguimientos || []).map((x) => [x.id, x]));
  const B = map(base);
  const R = map(remote);
  const L = map(local);
  const out = [];
  for (const r of remote.seguimientos || []) {
    const l = L.get(r.id);
    const b = B.get(r.id);
    if (!l) { if (!b || !sameJSON(b, r)) out.push(r); continue; }
    out.push(b && !sameJSON(l, b) ? l : r);
  }
  for (const l of local.seguimientos || []) {
    if (R.has(l.id)) continue;
    const b = B.get(l.id);
    if (!b || !sameJSON(b, l)) out.push(l);
  }
  return out;
}

/** Accepts the guide's full state or the "Banco de datos de EVE" format ({checked}). */
export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return emptyState();
  if (Array.isArray(raw.perfiles) && raw.perfiles.length) {
    const propios = limpiarPropios(raw.seguimientos);
    const perfiles = raw.perfiles
      .filter((p) => p && typeof p === 'object' && typeof p.id === 'string')
      .map((p) => ({
        id: p.id,
        nombre: typeof p.nombre === 'string' && p.nombre.trim() ? p.nombre.slice(0, 60) : PARTIDAS[p.partida] || 'Partida',
        partida: PARTIDAS[p.partida] ? p.partida : 'ng',
        checked: cleanChecked(p.checked),
        seguir: p.seguir,
      }));
    if (!perfiles.length) return emptyState();
    migrarSeguir(perfiles, propios);
    for (const p of perfiles) { const v = cleanSeguir(p.seguir, propios); if (v.seguir) p.seguir = v.seguir; else delete p.seguir; }
    // Previously, changing the type left the name as "Primera partida".
    for (const p of perfiles) if (p.nombre === PARTIDAS.ng && p.partida !== 'ng') p.nombre = PARTIDAS[p.partida];
    const activo = perfiles.some((p) => p.id === raw.perfilActivo) ? raw.perfilActivo : perfiles[0].id;
    // The guide always writes `checked` equal to the active playthrough's. If it arrives different, someone edited
    // it from outside (for example, Claude marking something from a chat): that edit wins.
    if (raw.checked && typeof raw.checked === 'object') perfiles.find((p) => p.id === activo).checked = cleanChecked(raw.checked);
    return { version: 1, perfilActivo: activo, perfiles, ...(propios.length ? { seguimientos: propios } : {}), updatedAt: Number(raw.updatedAt) || 0 };
  }
  if (raw.checked) {
    const s = emptyState();
    s.perfiles[0].checked = cleanChecked(raw.checked);
    s.updatedAt = Number(raw.updatedAt) || 0;
    return s;
  }
  return emptyState();
}

const sameChecked = (a, b) => {
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((id) => b[id]);
};

export function hasMarks(s) { return s.perfiles.some((p) => Object.keys(p.checked).length > 0); }

export function sameState(a, b) {
  return a.perfilActivo === b.perfilActivo && a.perfiles.length === b.perfiles.length && sameJSON(a.seguimientos || [], b.seguimientos || [])
    && a.perfiles.every((p, i) => {
      const q = b.perfiles[i];
      return p.id === q.id && p.nombre === q.nombre && p.partida === q.partida && sameSeguir(p.seguir, q.seguir) && sameChecked(p.checked, q.checked);
    });
}

/**
 * Merges two states that started from `base`: applies what changed on this device to the remote one.
 * Without a base (first sync), it unites the marks from both and removes none.
 */
export function merge3(base, remote, local) {
  const byId = (s) => new Map((s?.perfiles || []).map((p) => [p.id, p]));
  const B = byId(base);
  const R = byId(remote);
  const L = byId(local);
  const out = [];
  for (const r of remote.perfiles) {
    const l = L.get(r.id);
    const b = B.get(r.id);
    if (!l) {
      // Deleted here: respected, unless it was changed elsewhere.
      if (!b || !sameChecked(b.checked, r.checked)) out.push({ ...r, checked: { ...r.checked } });
      continue;
    }
    const antes = b?.checked || {};
    const checked = { ...r.checked };
    for (const id of Object.keys(l.checked)) if (!antes[id]) checked[id] = true;
    for (const id of Object.keys(antes)) if (!l.checked[id]) delete checked[id];
    const seguir = b && !sameSeguir(l.seguir, b.seguir) ? l.seguir : r.seguir;
    out.push({
      id: r.id,
      nombre: b && l.nombre !== b.nombre ? l.nombre : r.nombre,
      partida: b && l.partida !== b.partida ? l.partida : r.partida,
      checked,
      ...(seguir && seguir !== 'todo' ? { seguir } : {}),
    });
  }
  for (const l of local.perfiles) {
    if (R.has(l.id)) continue;
    const b = B.get(l.id);
    // New here (with marks, if this is the first sync) or deleted elsewhere but changed here.
    if (b ? !sameChecked(b.checked, l.checked) : (base || Object.keys(l.checked).length)) out.push({ ...l, checked: { ...l.checked } });
  }
  if (!out.length) out.push(...local.perfiles);
  const orden = (s) => s.perfiles.map((p) => p.id).join();
  // The order is the player's (it decides what is inherited): a reorder or a playthrough inserted here keeps its place.
  if (base ? orden(base) !== orden(local) : out.some((p) => !R.has(p.id))) {
    const pos = (id) => { const i = local.perfiles.findIndex((p) => p.id === id); return i < 0 ? out.length : i; };
    out.sort((a, b) => pos(a.id) - pos(b.id));
  }
  const quiere = base && local.perfilActivo !== base.perfilActivo ? local.perfilActivo : remote.perfilActivo;
  const seguimientos = mergeSeguimientos(base, remote, local);
  return { version: 1, perfilActivo: out.some((p) => p.id === quiere) ? quiere : out[0].id, perfiles: out, ...(seguimientos.length ? { seguimientos } : {}), updatedAt: Date.now() };
}

export class Progress {
  /**
   * @param {ReturnType<import('./catalog.js').buildCatalog>} catalog
   * @param {any} state
   */
  constructor(catalog, state) {
    this.catalog = catalog;
    this.state = this.load(state);
    this.listeners = new Set();
  }

  /** Normalizes a saved state and translates old IDs, so an ID change never loses marks. */
  load(raw) {
    const s = normalizeState(raw);
    for (const p of s.perfiles) p.checked = this.translate(p.checked).checked;
    return s;
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  /** `data`: for 'set', the IDs that changed and whether they were marked ({ ids, value }). */
  emit(reason, data) { this.state.updatedAt = Date.now(); for (const fn of this.listeners) fn(reason, data); }

  get perfiles() { return this.state.perfiles; }
  get active() { return this.state.perfiles.find((p) => p.id === this.state.perfilActivo) || this.state.perfiles[0]; }
  indexOf(perfilId) { return this.state.perfiles.findIndex((p) => p.id === perfilId); }

  scope(id) {
    const it = this.catalog.BY_ID.get(id);
    if (!it) return 'partida';
    if (CUENTA.has(it.cat)) return 'cuenta';
    return this.catalog.CAT.get(it.cat)?.acumula ? 'acumula' : 'partida';
  }

  /** An item's state in the active profile. */
  status(id) {
    const act = this.active;
    if (act.checked[id]) return { done: true, own: true, desde: null };
    const scope = this.scope(id);
    if (scope === 'partida') return { done: false, own: false, desde: null };
    const ai = this.indexOf(act.id);
    for (let i = 0; i < this.state.perfiles.length; i++) {
      const p = this.state.perfiles[i];
      if (p.id === act.id) continue;
      if (scope === 'acumula' && i > ai) continue;
      if (p.checked[id]) return { done: true, own: false, desde: p };
    }
    return { done: false, own: false, desde: null };
  }

  isDone(id) { return this.status(id).done; }

  /** What an item is in the active playthrough (outfit chains and playthrough type): see variantes.js. */
  enPartida(it) { return enPartida(this, it); }
  /** Can it be taken now, or is it already done? Pending suggestions (Nearby, Map, Claude) only show these. */
  saleAhora(it) { const e = enPartida(this, it).estado; return e === 'ahora' || e === 'hecho'; }

  set(id, value) {
    const c = this.active.checked;
    const had = !!c[id];
    if (value) c[id] = true; else delete c[id];
    if (had !== !!value) this.emit('set', { ids: [id], value: !!value });
    return had !== !!value;
  }

  /** Marks or unmarks several IDs (aliases accepted). Returns what changed and what wasn't recognized. */
  setMany(ids, value) {
    const cambiados = [];
    const desconocidos = [];
    const c = this.active.checked;
    for (const raw of ids) {
      const id = this.catalog.resolve(raw);
      if (!id) { desconocidos.push(raw); continue; }
      const had = !!c[id];
      if (value) c[id] = true; else delete c[id];
      if (had !== !!value) cambiados.push(id);
    }
    if (cambiados.length) this.emit('set', { ids: cambiados, value: !!value });
    return { cambiados, desconocidos };
  }

  counts(items) {
    let done = 0;
    for (const it of items) if (this.isDone(it.id)) done++;
    return { total: items.length, done };
  }

  /**
   * Imports {"checked": {...}} into the active profile (unites, never removes marks), or a full backup with profiles.
   * Old IDs are translated through the aliases; unknown ones are kept so nothing is lost.
   */
  importData(obj, { reemplazarTodo = false, anterior = false } = {}) {
    if (!obj || typeof obj !== 'object') throw new Error(t('error.formato'));
    if (Array.isArray(obj.perfiles) && reemplazarTodo) {
      this.state = this.load(obj);
      this.emit('import');
      return { modo: 'respaldo', perfiles: this.state.perfiles.length };
    }
    const src = obj.checked && typeof obj.checked === 'object' ? obj.checked
      : (Array.isArray(obj.perfiles) ? (obj.perfiles.find((p) => p.id === obj.perfilActivo) || obj.perfiles[0] || {}).checked : null);
    if (!src || typeof src !== 'object') throw new Error(t('error.checked'));
    const { checked, alias, desconocidos } = this.translate(src);
    if (anterior && TIPO_ANTERIOR[this.active.partida]) {
      // Marks from an earlier playthrough: they go to a new one right above the active one. What carries over
      // leaves the active one, so the outfit chains know it wasn't taken here.
      const act = this.active;
      const nuevos = Object.keys(checked).filter((id) => !this.isDone(id)).length;
      const dest = this.insertarAntes(TIPO_ANTERIOR[act.partida]);
      dest.checked = checked;
      for (const id of Object.keys(checked)) if (this.scope(id) === 'acumula') delete act.checked[id];
      this.emit('import');
      return { modo: 'anterior', destino: dest.id, total: Object.keys(cleanChecked(src)).length, nuevos, alias, desconocidos };
    }
    let nuevos = 0;
    for (const id of Object.keys(checked)) {
      if (!this.active.checked[id]) { this.active.checked[id] = true; nuevos++; }
    }
    this.emit('import');
    return { modo: 'unir', total: Object.keys(cleanChecked(src)).length, nuevos, alias, desconocidos };
  }

  translate(checked) {
    const out = {};
    const alias = [];
    const desconocidos = [];
    for (const id of Object.keys(cleanChecked(checked))) {
      const r = this.catalog.resolve(id);
      if (r) {
        out[r] = true;
        if (r !== id) alias.push([id, r]);
      } else {
        out[id] = true; // kept even if the guide no longer knows it
        desconocidos.push(id);
      }
    }
    return { checked: out, alias, desconocidos };
  }

  /** Format compatible with the "Banco de datos de EVE": the active profile's {"checked": {...}}. */
  exportData({ todo = false } = {}) {
    const out = { checked: { ...this.active.checked }, perfil: { nombre: this.active.nombre, partida: this.active.partida }, updatedAt: this.state.updatedAt || Date.now() };
    if (todo) {
      out.perfiles = this.state.perfiles.map((p) => ({ ...p, checked: { ...p.checked } }));
      out.perfilActivo = this.state.perfilActivo;
      if (this.seguimientos.length) out.seguimientos = this.seguimientos.map((x) => ({ ...x, cats: [...x.cats] }));
    }
    return out;
  }

  addProfile(nombre, partida) {
    const id = 'p' + Date.now().toString(36);
    // A new playthrough tracks the same as the one in use: usually the goal doesn't change.
    this.state.perfiles.push({ id, nombre: (nombre || PARTIDAS[partida] || 'Partida').slice(0, 60), partida: PARTIDAS[partida] ? partida : 'ngp', checked: {}, ...(this.active?.seguir ? { seguir: this.active.seguir } : {}) });
    this.state.perfilActivo = id;
    this.emit('perfil');
    return id;
  }

  /** A new, empty playthrough of this type right above the active one, which stays active. */
  insertarAntes(tipo) {
    let id = 'p' + Date.now().toString(36);
    while (this.indexOf(id) >= 0) id += 'x';
    const p = { id, nombre: PARTIDAS[tipo] || PARTIDAS.ng, partida: PARTIDAS[tipo] ? tipo : 'ng', checked: {}, ...(this.active?.seguir ? { seguir: this.active.seguir } : {}) };
    this.state.perfiles.splice(this.indexOf(this.active.id), 0, p);
    return p;
  }

  /**
   * Where marks "from an earlier playthrough" go: the playthrough right above the active one or, if the active one is
   * at the top and isn't a first playthrough, a new one to create above it (`nueva`, with the type just before:
   * "Primera partida" for an NG+). Null for a first playthrough at the top: nothing comes before it.
   */
  partidaAnterior() {
    const ai = this.indexOf(this.active.id);
    if (ai > 0) return { perfil: this.state.perfiles[ai - 1], nueva: false };
    const tipo = TIPO_ANTERIOR[this.active.partida];
    return tipo ? { perfil: { nombre: PARTIDAS[tipo], partida: tipo }, nueva: true } : null;
  }

  /**
   * Moves marks from the active playthrough to an earlier one. For a player whose whole history is in one NG+
   * playthrough (imported, from another tracker): the guide can't tell where each mark was obtained, and an outfit
   * marked here makes its chest "used" in this playthrough. Only what carries over ('acumula') moves, and it still
   * counts as done here, inherited; account and per-playthrough marks stay. `destinoId` must be above the active one;
   * without it, see partidaAnterior(). Returns { movidos, destino, creada } or null if nothing moved.
   */
  moverAPartidaAnterior(ids, destinoId) {
    const act = this.active;
    const ai = this.indexOf(act.id);
    const mover = [...new Set((ids || []).map((x) => this.catalog.resolve(String(x)) || String(x)))]
      .filter((id) => act.checked[id] && this.scope(id) === 'acumula');
    if (!mover.length) return null;
    let dest = null;
    let creada = false;
    if (destinoId) {
      dest = this.state.perfiles.find((p) => p.id === destinoId);
      if (!dest || this.indexOf(dest.id) >= ai) return null;
    } else {
      const ant = this.partidaAnterior();
      if (!ant) return null;
      creada = ant.nueva;
      dest = ant.nueva ? this.insertarAntes(ant.perfil.partida) : ant.perfil;
    }
    for (const id of mover) { dest.checked[id] = true; delete act.checked[id]; }
    this.emit('mover', { ids: mover, destino: dest.id });
    return { movidos: mover, destino: dest.id, creada };
  }

  updateProfile(id, { nombre, partida }) {
    const p = this.state.perfiles.find((x) => x.id === id);
    if (!p) return;
    if (nombre && nombre.trim()) p.nombre = nombre.trim() === t('perfil.primera') ? PARTIDAS.ng : nombre.trim().slice(0, 60);
    if (partida && PARTIDAS[partida]) {
      // The name follows the type as long as the player hasn't customized it.
      if (Object.values(PARTIDAS).includes(p.nombre)) p.nombre = PARTIDAS[partida];
      p.partida = partida;
    }
    this.emit('perfil');
  }

  // ---------- What it tracks ----------
  /** The player's own tracking profiles. */
  get seguimientos() { return this.state.seguimientos || []; }
  /** The tracking profile of the playthrough in use ({id, nombre, descripcion, cats, propio}). */
  get seguimiento() { return resolver(this.active.seguir, this.seguimientos); }
  /** The categories the playthrough in use tracks, or null if it tracks everything. */
  get seguidas() { return this.seguimiento.cats; }
  /** Does the playthrough in use track this item (or category ID)? */
  sigue(it) {
    const cats = this.seguidas;
    return !cats || cats.includes(typeof it === 'string' ? it : it.cat);
  }
  /** Picks the tracking profile of a playthrough ('todo', 'platino', 'trajes' or one of the player's). */
  setSeguir(perfilId, segId) {
    const p = this.state.perfiles.find((x) => x.id === perfilId);
    if (!p) return;
    const v = cleanSeguir(segId, this.seguimientos);
    if (v.seguir) p.seguir = v.seguir; else delete p.seguir;
    this.emit('seguir');
  }
  /** Creates a profile of the player's own. @returns its ID, or null if the name or the categories are missing. */
  crearSeguimiento({ nombre, descripcion, cats }) {
    const id = 'u-' + Date.now().toString(36);
    const [s] = limpiarPropios([{ id, nombre, descripcion, cats }]);
    if (!s || this.seguimientos.length >= 30) return null;
    this.state.seguimientos = [...this.seguimientos, s];
    this.emit('seguir');
    return id;
  }
  editarSeguimiento(id, { nombre, descripcion, cats }) {
    const i = this.seguimientos.findIndex((x) => x.id === id);
    const [s] = limpiarPropios([{ id, nombre, descripcion, cats }]);
    if (i < 0 || !s) return false;
    this.state.seguimientos = this.seguimientos.map((x, j) => (j === i ? s : x));
    this.emit('seguir');
    return true;
  }
  /** Deletes a profile of the player's own: the playthroughs that used it go back to everything. */
  borrarSeguimiento(id) {
    if (!this.seguimientos.some((x) => x.id === id)) return false;
    this.state.seguimientos = this.seguimientos.filter((x) => x.id !== id);
    if (!this.state.seguimientos.length) delete this.state.seguimientos;
    for (const p of this.state.perfiles) if (p.seguir === id) delete p.seguir;
    this.emit('seguir');
    return true;
  }

  /** Deletes a playthrough. The only one is replaced by an empty first playthrough (starting over); returns 'reset' then. */
  deleteProfile(id) {
    if (this.indexOf(id) < 0) return false;
    if (this.state.perfiles.length <= 1) {
      const nuevo = 'p' + Date.now().toString(36);
      this.state.perfiles = [{ id: nuevo, nombre: PARTIDAS.ng, partida: 'ng', checked: {} }];
      this.state.perfilActivo = nuevo;
      this.emit('perfil');
      return 'reset';
    }
    this.state.perfiles = this.state.perfiles.filter((p) => p.id !== id);
    if (this.state.perfilActivo === id) this.state.perfilActivo = this.state.perfiles[0].id;
    this.emit('perfil');
    return true;
  }

  moveProfile(id, dir) {
    const i = this.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= this.state.perfiles.length) return;
    const arr = this.state.perfiles;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    this.emit('perfil');
  }

  setActive(id) {
    if (this.state.perfiles.some((p) => p.id === id) && this.state.perfilActivo !== id) {
      this.state.perfilActivo = id;
      this.emit('perfil');
    }
  }

  /** Replaces the whole state (for example, when it arrives from the cloud). */
  replace(state, reason = 'remoto') {
    this.state = this.load(state);
    for (const fn of this.listeners) fn(reason);
  }
}
