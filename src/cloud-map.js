// The map alignment in the Claude account (data/users/<uid>/mapa), so it's done only once: on another device the
// player just loads the same image. The image itself never leaves the device.
// Same rule as the progress: read → merge → write, and never write without a real answer from the server.
import { app } from './app.js';
import { mergeAligns } from './core/align.js';

export function connectMapCloud(db, uid) {
  const ref = db.doc('data/users/' + uid + '/mapa');
  let timer = null;
  let busy = false;
  let again = false;
  const sync = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const snap = await ref.get();
      if (snap.metadata?.fromCache) return; // it tries again on the next change or the next visit
      const remote = mergeAligns((snap.exists && snap.data()?.alin) || {});
      const local = app.puntos.alin;
      const merged = mergeAligns(local, remote);
      const nuevas = Object.keys(merged).filter((r) => merged[r].t !== local[r]?.t);
      if (nuevas.length) {
        for (const r of nuevas) for (const [id, p] of Object.entries(merged[r].fijos)) app.puntos.mover[id] = { x: p.ex, y: p.ey };
        app.puntos.alin = merged;
        app.savePuntos();
      }
      if (Object.keys(merged).some((r) => merged[r].t !== remote[r]?.t)) await ref.set({ alin: merged, updatedAt: Date.now() });
    } catch { /* still saved on this device */ } finally {
      busy = false;
      if (again) { again = false; later(); }
    }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
  app.on('alineacion', later);
  return sync();
}
