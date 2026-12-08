// Sincronización con la cuenta de Claude cuando la guía corre como artifact.
// Documento data/users/<uid>/progress: {checked, perfiles, perfilActivo, updatedAt}. `checked` es la partida
// activa, en el formato del Banco de datos de EVE, y Claude puede editarlo desde un chat.
//
// Cada guardado es leer → combinar → escribir. Se combina contra lo último sincronizado en este dispositivo
// (la "base"), así que las marcas y las desmarcas hechas en otro lado se respetan. Nunca se escribe sin una
// respuesta real del servidor: un "no existe" que viene de la caché no significa que no haya nada guardado.
import { app } from './app.js';
import { merge3, sameState, hasMarks } from './core/progress.js';
import { readJSON, writeJSON, remove, KEYS } from './lib/storage.js';

let ref = null;
let uid = null;
let base = null;
let timer = null;
let inflight = false;
let dirty = false;

const clone = (s) => JSON.parse(JSON.stringify({ perfiles: s.perfiles, perfilActivo: s.perfilActivo }));

function setBase(state) {
  base = clone(state);
  // La base solo sirve junto al progreso que le corresponde. Si este navegador no pudo guardar el progreso, se
  // descarta: la próxima vez se unen las marcas en lugar de tomar lo viejo como un cambio hecho aquí.
  if (!writeJSON(KEYS.progreso, app.progress.state) || !writeJSON(KEYS.sync, { uid, base })) remove(KEYS.sync);
}

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(flush, ms);
}

/** Combina lo guardado en la cuenta con lo de este dispositivo. Devuelve true si falta subir algo. */
function absorb(snap) {
  const data = snap.exists ? snap.data() || {} : null;
  const local = app.progress.state;
  if (!data) return hasMarks(local);
  // Formato del Banco de datos de EVE ({checked}, sin partidas): va a la partida activa.
  const banco = !data.perfiles;
  const remote = banco
    ? { ...clone(local), perfiles: clone(local).perfiles.map((p) => ({ ...p, checked: p.id === app.progress.active.id ? app.progress.translate(data.checked).checked : p.checked })) }
    : app.progress.load(data);
  const merged = merge3(banco ? null : base, remote, local);
  if (!sameState(merged, local)) app.progress.replace(merged, 'nube');
  setBase(remote);
  return banco || !sameState(app.progress.state, remote);
}

async function flush() {
  if (!ref || inflight) return;
  inflight = true;
  let failed = false;
  try {
    const snap = await ref.get();
    if (snap.metadata?.fromCache) throw new Error('sin respuesta del servidor');
    const falta = absorb(snap);
    dirty = false;
    if (falta) {
      const enviado = clone(app.progress.state);
      await ref.set({ checked: { ...app.progress.active.checked }, ...enviado, updatedAt: Date.now() });
      setBase(enviado);
    }
    if (!dirty) app.setSaveStatus('nube');
  } catch {
    // Sin reintentos en bucle: se vuelve a intentar con el siguiente cambio o al recuperar la conexión.
    failed = true;
    dirty = true;
    app.setSaveStatus('error');
  } finally {
    inflight = false;
    if (dirty && !failed) schedule(400);
  }
}

function receive(snap) {
  if (inflight || snap.metadata?.hasPendingWrites || snap.metadata?.fromCache) return;
  if (absorb(snap) || dirty) schedule(700);
  else app.setSaveStatus('nube');
}

export async function connectCloud() {
  const c = window.claude;
  app.setSaveStatus('local');
  if (!c || typeof c.use !== 'function') return false;
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    uid = db && user ? await user.id() : null;
    if (!uid) return false;
    const saved = readJSON(KEYS.sync, null);
    base = saved && saved.uid === uid ? saved.base : null;
    ref = db.doc('data/users/' + uid + '/progress');
    app.progress.onChange((reason) => {
      if (reason === 'nube') return;
      dirty = true;
      app.setSaveStatus('guardando');
      schedule(700);
    });
    await flush();
    ref.onSnapshot(receive, () => { /* sigue funcionando en local */ });
    window.addEventListener('online', () => { if (dirty) schedule(200); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && dirty) schedule(200); });
    return true;
  } catch {
    ref = null;
    app.setSaveStatus('local');
    return false;
  }
}
