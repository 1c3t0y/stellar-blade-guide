// localStorage con cada acceso envuelto en try/catch: en modo privado, en previsualizaciones o con
// los datos del sitio bloqueados, puede fallar o lanzar error. La app sigue funcionando sin él.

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
  try { localStorage.removeItem(key); } catch { /* nada */ }
}

export const KEYS = {
  progreso: 'sbg.progreso.v1',
  ui: 'sbg.ui.v1',
  puntos: 'sbg.puntos.v1',
  sync: 'sbg.sync.v1',
};
