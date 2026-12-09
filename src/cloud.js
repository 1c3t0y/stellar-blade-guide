// Sync with the Claude account when the guide runs as an artifact.
// Document data/users/<uid>/progress: {checked, perfiles, perfilActivo, seguimientos, updatedAt}. `checked` is the active
// playthrough, in the "Banco de datos de EVE" format, and Claude can edit it from a chat.
//
// Every save is read → merge → write. It merges against the last state synced on this device (the "base"),
// so marks added or removed elsewhere are respected. It never writes without a real answer from the
// server: a "does not exist" that comes from the cache doesn't mean nothing is stored.
import { app } from './app.js';
import { merge3, sameState, hasMarks } from './core/progress.js';
import { readJSON, writeJSON, remove, KEYS } from './lib/storage.js';
import { connectMapCloud } from './cloud-map.js';

let ref = null;
let uid = null;
let base = null;
let timer = null;
let inflight = false;
let dirty = false;

const clone = (s) => JSON.parse(JSON.stringify({ perfiles: s.perfiles, perfilActivo: s.perfilActivo, seguimientos: s.seguimientos || [] }));

function setBase(state) {
  base = clone(state);
  // The base is only useful together with the progress it belongs to. If this browser couldn't save the
  // progress, drop it: next time the marks are united instead of treating old data as a change made here.
  if (!writeJSON(KEYS.progreso, app.progress.state) || !writeJSON(KEYS.sync, { uid, base })) remove(KEYS.sync);
}

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(flush, ms);
}

/** Merges what the account has with what this device has. Returns true if something still needs uploading. */
function absorb(snap) {
  const data = snap.exists ? snap.data() || {} : null;
  const local = app.progress.state;
  if (!data) return hasMarks(local);
  // "Banco de datos de EVE" format ({checked}, no playthroughs): goes to the active playthrough.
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
    if (snap.metadata?.fromCache) throw new Error('no answer from the server');
    const falta = absorb(snap);
    dirty = false;
    if (falta) {
      const enviado = clone(app.progress.state);
      await ref.set({ checked: { ...app.progress.active.checked }, ...enviado, updatedAt: Date.now() });
      setBase(enviado);
    }
    if (!dirty) app.setSaveStatus('nube');
  } catch {
    // No retry loop: it tries again on the next change or when the connection comes back.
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
    connectMapCloud(db, uid);
    ref.onSnapshot(receive, () => { /* keeps working locally */ });
    window.addEventListener('online', () => { if (dirty) schedule(200); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && dirty) schedule(200); });
    return true;
  } catch {
    ref = null;
    app.setSaveStatus('local');
    return false;
  }
}
