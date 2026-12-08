// IndexedDB para los fondos propios del mapa: imágenes que el jugador carga y que nunca salen
// de su dispositivo. Si IndexedDB no existe o falla, la función devuelve null y la app sigue.

const DB = 'sbg-fondos';
const STORE = 'fondos';

function open() {
  return new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) return resolve(null);
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function tx(mode, fn) {
  const db = await open();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const t = db.transaction(STORE, mode);
      const store = t.objectStore(STORE);
      const req = fn(store);
      t.oncomplete = () => { resolve(req ? req.result ?? null : true); db.close(); };
      t.onerror = () => { resolve(null); db.close(); };
      t.onabort = () => { resolve(null); db.close(); };
    } catch {
      resolve(null);
    }
  });
}

export const fondos = {
  get: (region) => tx('readonly', (s) => s.get(region)),
  set: (region, blob) => tx('readwrite', (s) => s.put(blob, region)),
  del: (region) => tx('readwrite', (s) => s.delete(region)),
};
