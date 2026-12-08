// Sincronización con la cuenta de Claude cuando la guía corre como artifact.
// Mismo patrón que banco-de-datos-eve.html: claude.use("db") + claude.use("user"),
// documento data/users/<uid>/progress con {checked, updatedAt}. Además guarda las partidas.
// Si window.claude.use no existe o devuelve null, el guardado es solo local.
import { app } from './app.js';

let ref = null;
let timer = null;
let inflight = false;
let dirty = false;
let applyingRemote = false;

function payload() {
  const s = app.progress.state;
  return {
    checked: { ...app.progress.active.checked }, // compatible con el Banco de datos de EVE
    perfiles: s.perfiles.map((p) => ({ id: p.id, nombre: p.nombre, partida: p.partida, checked: { ...p.checked } })),
    perfilActivo: s.perfilActivo,
    updatedAt: Date.now(),
  };
}

function queueSave() {
  if (!ref || applyingRemote) return;
  dirty = true;
  app.setSaveStatus('guardando');
  clearTimeout(timer);
  timer = setTimeout(flush, 700);
}

async function flush() {
  if (!ref || !dirty) return;
  if (inflight) { clearTimeout(timer); timer = setTimeout(flush, 400); return; }
  inflight = true;
  dirty = false;
  try {
    await ref.set(payload());
    app.setSaveStatus('nube');
  } catch {
    app.setSaveStatus('error');
  } finally {
    inflight = false;
    if (dirty) { clearTimeout(timer); timer = setTimeout(flush, 400); }
  }
}

/** Une lo remoto con lo local sin perder marcas. */
function mergeRemote(data) {
  const remote = app.progress.load(data);
  const local = app.progress.state;
  const byId = new Map(local.perfiles.map((p) => [p.id, p]));
  for (const rp of remote.perfiles) {
    const lp = byId.get(rp.id);
    // Formato del Banco de datos de EVE ({checked}, sin partidas): va a la partida activa.
    if (!data.perfiles) Object.assign(app.progress.active.checked, rp.checked);
    else if (lp) Object.assign(lp.checked, rp.checked);
    else local.perfiles.push(rp);
  }
  if (data.perfiles && remote.perfilActivo) local.perfilActivo = remote.perfilActivo;
  app.progress.replace(local, 'nube');
}

export async function connectCloud() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') { app.setSaveStatus('local'); return false; }
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    if (!db || !user) { app.setSaveStatus('local'); return false; }
    const uid = await user.id();
    if (!uid) { app.setSaveStatus('local'); return false; }
    ref = db.doc('data/users/' + uid + '/progress');
    const snap = await ref.get();
    if (snap.exists) {
      mergeRemote(snap.data() || {});
      dirty = true;
      await flush();
    } else {
      dirty = true;
      await flush();
    }
    ref.onSnapshot((s) => {
      if (s.metadata?.hasPendingWrites || dirty || inflight || !s.exists) return;
      const data = s.data() || {};
      const next = app.progress.load(data.perfiles ? data : { checked: data.checked });
      if (JSON.stringify(next.perfiles) === JSON.stringify(app.progress.state.perfiles)) return;
      applyingRemote = true;
      try {
        if (data.perfiles) app.progress.replace(next, 'nube');
        else mergeRemote(data);
      } finally {
        applyingRemote = false;
      }
    }, () => { /* sigue funcionando en local */ });
    app.progress.onChange((reason) => { if (reason !== 'nube') queueSave(); });
    return true;
  } catch {
    ref = null;
    app.setSaveStatus('local');
    return false;
  }
}
