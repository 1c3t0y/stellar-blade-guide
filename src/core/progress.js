// Progreso por perfiles (partidas). Lógica pura, sin almacenamiento: quien la usa decide dónde guardar.
//
// Alcance de cada categoría:
//  - "cuenta": trofeos y Boss Challenge. Se cuentan una vez para toda la cuenta: si está marcado en
//    cualquier perfil, está hecho en todos.
//  - "acumula": categorías con `acumula: true` (latas, campamentos, trajes, banco de datos, peces...).
//    Lo marcado en una partida anterior cuenta en las siguientes.
//  - "partida": el resto (cores, módulos, peticiones, fotos...). Cada perfil lleva su propia cuenta.

export const PARTIDAS = {
  ng: 'Primera partida',
  ngp: 'NG+',
  ngpp: 'NG++',
  ng3: 'NG+++',
};

const CUENTA = new Set(['trofeo', 'jefe']);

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

/** Acepta el estado completo de la guía o el formato del Banco de datos de EVE ({checked}). */
export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return emptyState();
  if (Array.isArray(raw.perfiles) && raw.perfiles.length) {
    const perfiles = raw.perfiles
      .filter((p) => p && typeof p === 'object' && typeof p.id === 'string')
      .map((p) => ({
        id: p.id,
        nombre: typeof p.nombre === 'string' && p.nombre.trim() ? p.nombre.slice(0, 60) : PARTIDAS[p.partida] || 'Partida',
        partida: PARTIDAS[p.partida] ? p.partida : 'ng',
        checked: cleanChecked(p.checked),
      }));
    if (!perfiles.length) return emptyState();
    // Antes, al cambiar el tipo, el nombre se quedaba en "Primera partida".
    for (const p of perfiles) if (p.nombre === PARTIDAS.ng && p.partida !== 'ng') p.nombre = PARTIDAS[p.partida];
    const activo = perfiles.some((p) => p.id === raw.perfilActivo) ? raw.perfilActivo : perfiles[0].id;
    // La guía siempre escribe `checked` igual al de la partida activa. Si llega distinto, alguien lo editó por
    // fuera (por ejemplo, Claude al marcar algo desde un chat): esa edición manda.
    if (raw.checked && typeof raw.checked === 'object') perfiles.find((p) => p.id === activo).checked = cleanChecked(raw.checked);
    return { version: 1, perfilActivo: activo, perfiles, updatedAt: Number(raw.updatedAt) || 0 };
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
  return a.perfilActivo === b.perfilActivo && a.perfiles.length === b.perfiles.length
    && a.perfiles.every((p, i) => {
      const q = b.perfiles[i];
      return p.id === q.id && p.nombre === q.nombre && p.partida === q.partida && sameChecked(p.checked, q.checked);
    });
}

/**
 * Combina dos estados que partieron de `base`: a lo remoto le aplica lo que cambió en este dispositivo.
 * Sin base (primera vez que se sincroniza), une las marcas de ambos y no quita ninguna.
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
      // Borrada aquí: se respeta, salvo que en otro lado se le hayan hecho cambios.
      if (!b || !sameChecked(b.checked, r.checked)) out.push({ ...r, checked: { ...r.checked } });
      continue;
    }
    const antes = b?.checked || {};
    const checked = { ...r.checked };
    for (const id of Object.keys(l.checked)) if (!antes[id]) checked[id] = true;
    for (const id of Object.keys(antes)) if (!l.checked[id]) delete checked[id];
    out.push({
      id: r.id,
      nombre: b && l.nombre !== b.nombre ? l.nombre : r.nombre,
      partida: b && l.partida !== b.partida ? l.partida : r.partida,
      checked,
    });
  }
  for (const l of local.perfiles) {
    if (R.has(l.id)) continue;
    const b = B.get(l.id);
    // Nueva aquí (con marcas, si es la primera sincronización) o borrada en otro lado pero cambiada aquí.
    if (b ? !sameChecked(b.checked, l.checked) : (base || Object.keys(l.checked).length)) out.push({ ...l, checked: { ...l.checked } });
  }
  if (!out.length) out.push(...local.perfiles);
  const orden = (s) => s.perfiles.map((p) => p.id).join();
  if (base && orden(base) !== orden(local)) {
    const pos = (id) => { const i = local.perfiles.findIndex((p) => p.id === id); return i < 0 ? out.length : i; };
    out.sort((a, b) => pos(a.id) - pos(b.id));
  }
  const quiere = base && local.perfilActivo !== base.perfilActivo ? local.perfilActivo : remote.perfilActivo;
  return { version: 1, perfilActivo: out.some((p) => p.id === quiere) ? quiere : out[0].id, perfiles: out, updatedAt: Date.now() };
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

  /** Normaliza un estado guardado y traduce los IDs viejos, para que un cambio de ID no pierda marcas. */
  load(raw) {
    const s = normalizeState(raw);
    for (const p of s.perfiles) p.checked = this.translate(p.checked).checked;
    return s;
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(reason) { this.state.updatedAt = Date.now(); for (const fn of this.listeners) fn(reason); }

  get perfiles() { return this.state.perfiles; }
  get active() { return this.state.perfiles.find((p) => p.id === this.state.perfilActivo) || this.state.perfiles[0]; }
  indexOf(perfilId) { return this.state.perfiles.findIndex((p) => p.id === perfilId); }

  scope(id) {
    const it = this.catalog.BY_ID.get(id);
    if (!it) return 'partida';
    if (CUENTA.has(it.cat)) return 'cuenta';
    return this.catalog.CAT.get(it.cat)?.acumula ? 'acumula' : 'partida';
  }

  /** Estado de un objeto en el perfil activo. */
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

  set(id, value) {
    const c = this.active.checked;
    const had = !!c[id];
    if (value) c[id] = true; else delete c[id];
    if (had !== !!value) this.emit('set');
    return had !== !!value;
  }

  /** Marca o desmarca varios IDs (acepta alias). Devuelve qué cambió y qué no se reconoció. */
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
    if (cambiados.length) this.emit('set');
    return { cambiados, desconocidos };
  }

  counts(items) {
    let done = 0;
    for (const it of items) if (this.isDone(it.id)) done++;
    return { total: items.length, done };
  }

  /**
   * Importa {"checked": {...}} al perfil activo (une, nunca borra marcas), o un respaldo completo con perfiles.
   * Los IDs viejos se traducen con los alias; los desconocidos se conservan para no perder nada.
   */
  importData(obj, { reemplazarTodo = false } = {}) {
    if (!obj || typeof obj !== 'object') throw new Error('El archivo no tiene el formato esperado.');
    if (Array.isArray(obj.perfiles) && reemplazarTodo) {
      this.state = this.load(obj);
      this.emit('import');
      return { modo: 'respaldo', perfiles: this.state.perfiles.length };
    }
    const src = obj.checked && typeof obj.checked === 'object' ? obj.checked
      : (Array.isArray(obj.perfiles) ? (obj.perfiles.find((p) => p.id === obj.perfilActivo) || obj.perfiles[0] || {}).checked : null);
    if (!src || typeof src !== 'object') throw new Error('No encontré la clave "checked" en el archivo.');
    const { checked, alias, desconocidos } = this.translate(src);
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
        out[id] = true; // se conserva aunque la guía ya no lo conozca
        desconocidos.push(id);
      }
    }
    return { checked: out, alias, desconocidos };
  }

  /** Formato compatible con el Banco de datos de EVE: {"checked": {...}} del perfil activo. */
  exportData({ todo = false } = {}) {
    const out = { checked: { ...this.active.checked }, perfil: { nombre: this.active.nombre, partida: this.active.partida }, updatedAt: this.state.updatedAt || Date.now() };
    if (todo) {
      out.perfiles = this.state.perfiles.map((p) => ({ ...p, checked: { ...p.checked } }));
      out.perfilActivo = this.state.perfilActivo;
    }
    return out;
  }

  addProfile(nombre, partida) {
    const id = 'p' + Date.now().toString(36);
    this.state.perfiles.push({ id, nombre: (nombre || PARTIDAS[partida] || 'Partida').slice(0, 60), partida: PARTIDAS[partida] ? partida : 'ngp', checked: {} });
    this.state.perfilActivo = id;
    this.emit('perfil');
    return id;
  }

  updateProfile(id, { nombre, partida }) {
    const p = this.state.perfiles.find((x) => x.id === id);
    if (!p) return;
    if (nombre && nombre.trim()) p.nombre = nombre.trim().slice(0, 60);
    if (partida && PARTIDAS[partida]) {
      // El nombre sigue al tipo mientras el jugador no lo haya personalizado.
      if (Object.values(PARTIDAS).includes(p.nombre)) p.nombre = PARTIDAS[partida];
      p.partida = partida;
    }
    this.emit('perfil');
  }

  deleteProfile(id) {
    if (this.state.perfiles.length <= 1) return false;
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

  /** Reemplaza el estado completo (por ejemplo, al llegar desde la nube). */
  replace(state, reason = 'remoto') {
    this.state = this.load(state);
    for (const fn of this.listeners) fn(reason);
  }
}
