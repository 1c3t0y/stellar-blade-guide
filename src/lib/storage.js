// localStorage with every access wrapped in try/catch: in private mode, in previews or with site
// data blocked, it can fail or throw. The app keeps working without it.

let available = null;

export function storageAvailable() {
  if (available !== null) return available;
  try {
    const k = '__sbg_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    available = true;
  } catch {
    available = false;
  }
  return available;
}

export function readJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  try { localStorage.removeItem(key); } catch { /* nothing to do */ }
}

// Last open tab, only for this session (it survives a reload, not a new visit).
export function sessionGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
export function sessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch { /* nothing to do */ } }

export const KEYS = {
  progreso: 'sbg.progreso.v1',
  ui: 'sbg.ui.v1',
  puntos: 'sbg.puntos.v1',
  sync: 'sbg.sync.v1',
  vista: 'sbg.vista',
  inicio: 'sbg.inicio', // set once the home screen had its chance in this visit
};
