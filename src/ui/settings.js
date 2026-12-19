import { app } from '../app.js';
import { h, t, clear, toast, download, copyText, ask } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { PARTIDAS, profileName } from '../core/progress.js';
import { exportCorrections } from './map.js';
import { todosLosPerfiles, nombresCats, MAX_NOMBRE, MAX_DESC, MAX_PROPIOS } from '../core/seguimiento.js';

let root;

export function initSettings(el) {
  root = el;
  app.on('guardado', () => { if (app.ui.vista === 'mas') renderStatus(); });
  app.on('progreso', () => { if (app.ui.vista === 'mas') { renderProfiles(); renderSeguir(); } });
  // Shortcuts from other screens ("Cambiar qué sigo", "¿Ya llevas progreso?"): open this screen on that card.
  app.on('ir-mas', (id) => {
    app.emit('ir', 'mas');
    const h2 = root?.querySelector(`#${id} h2`);
    if (!h2) return;
    h2.setAttribute('tabindex', '-1');
    h2.closest('.card').scrollIntoView({ block: 'start' });
    h2.focus({ preventScroll: true });
  });
}

export function render() {
  if (!root) return;
  clear(root);
  root.append(
    h('section', { class: 'card', id: 'sec-perfiles' }),
    h('section', { class: 'card', id: 'sec-seguir' }),
    h('section', { class: 'card', id: 'sec-importar' }),
    h('section', { class: 'card', id: 'sec-guardado' }),
    h('section', { class: 'card', id: 'sec-spoilers' }),
    h('section', { class: 'card', id: 'sec-tema' }),
    h('section', { class: 'card', id: 'sec-acerca' }),
  );
  renderImport();
  renderProfiles();
  renderSeguir();
  renderStatus();
  renderSpoilers();
  renderTheme();
  renderAbout();
}

// Playthroughs: one simple card each (name, type, marks) with Use / Edit / Delete; name, type and order only show while editing.
let editando = null;

function renderProfiles() {
  const sec = root.querySelector('#sec-perfiles');
  if (!sec) return;
  const p = app.progress;
  const destino = root.querySelector('#imp-destino');
  if (destino) destino.textContent = profileName(p.active);
  const tipoNombre = (k) => profileName({ nombre: PARTIDAS[k] });
  const tipos = (attrs, valor) => {
    const sel = h('select', attrs, Object.keys(PARTIDAS).map((k) => h('option', { value: k }, tipoNombre(k))));
    sel.value = valor;
    return sel;
  };
  const enfocar = (sel) => root.querySelector(sel)?.focus({ preventScroll: true }); // the card gets re-rendered
  clear(sec).append(h('h2', null, t('perfil.titulo')), h('p', { class: 'small' }, t('perfil.intro')));
  if (!p.perfiles.some((pf) => pf.id === editando)) editando = null;
  const unica = p.perfiles.length === 1;
  const ul = h('ul', { class: 'profiles' });
  p.perfiles.forEach((pf, i) => {
    const activo = pf.id === p.active.id;
    const nombre = profileName(pf);
    const n = Object.keys(pf.checked).length;
    const abierto = editando === pf.id;
    const borrar = async () => {
      const texto = t(unica ? 'perfil.borrar.unica' : 'perfil.borrar.confirmar', { nombre, n }) + (n ? ' ' + t('perfil.borrar.respaldo') : '');
      if (!(await ask({ texto, si: t(unica ? 'perfil.borrar.unica.si' : 'perfil.borrar.si'), peligro: true }))) return;
      const r = p.deleteProfile(pf.id);
      toast(t(r === 'reset' ? 'perfil.reiniciada' : 'perfil.borrada'));
      enfocar('#sec-perfiles h2');
    };
    const li = h('li', { class: 'profile' + (activo ? ' active' : '') },
      h('div', { class: 'profile-head' },
        h('div', { class: 'profile-info' },
          h('strong', { class: 'profile-name' }, nombre),
          h('span', { class: 'small muted' }, t('perfil.tipo.de', { tipo: tipoNombre(pf.partida) })),
          h('span', { class: 'small muted' }, t('perfil.marcas', { n }))),
        activo ? h('span', { class: 'badge ok' }, '✓ ' + t('perfil.enuso'))
          : h('button', { type: 'button', class: 'btn small primary', 'aria-label': t('perfil.usar.de', { nombre }), onclick: () => { p.setActive(pf.id); toast(t('perfil.activa') + ': ' + nombre); } }, t('perfil.usar'))),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn small', id: `pf-editar-${i}`, 'aria-expanded': String(abierto), 'aria-controls': `pf-edit-${i}`, 'aria-label': t('perfil.editar.de', { nombre }),
          onclick: () => { editando = abierto ? null : pf.id; renderProfiles(); enfocar(abierto ? `#pf-editar-${i}` : `#pf-nombre-${i}`); } }, '✎ ' + t('perfil.editar')),
        h('button', { type: 'button', class: 'btn small danger', id: `pf-borrar-${i}`, 'aria-label': t('perfil.borrar.de', { nombre }), onclick: borrar }, '🗑 ' + t('perfil.borrar'))));
    if (abierto) {
      const campo = h('input', { type: 'text', value: nombre, maxlength: '60', id: `pf-nombre-${i}` });
      campo.addEventListener('change', () => { p.updateProfile(pf.id, { nombre: campo.value }); toast(t('perfil.guardada')); });
      const tipo = tipos({ id: `pf-tipo-${i}` }, pf.partida);
      tipo.addEventListener('change', () => { p.updateProfile(pf.id, { partida: tipo.value }); enfocar(`#pf-tipo-${i}`); toast(t('perfil.guardada')); });
      const mover = (dir) => { p.moveProfile(pf.id, dir); const j = i + dir; enfocar(`#pf-${dir < 0 ? 'subir' : 'bajar'}-${j}`) || enfocar(`#pf-${dir < 0 ? 'bajar' : 'subir'}-${j}`); };
      li.append(h('div', { class: 'profile-edit', id: `pf-edit-${i}` },
        h('div', { class: 'row two' },
          h('label', { class: 'field' }, h('span', null, t('perfil.nombre')), campo),
          h('label', { class: 'field' }, h('span', null, t('perfil.tipo')), tipo)),
        h('div', { class: 'field', role: 'group', 'aria-labelledby': `pf-orden-${i}` },
          h('span', { id: `pf-orden-${i}` }, t('perfil.orden')),
          h('div', { class: 'row-btns' },
            h('button', { type: 'button', class: 'btn small', id: `pf-subir-${i}`, disabled: i === 0, onclick: () => mover(-1) }, t('perfil.subir')),
            h('button', { type: 'button', class: 'btn small', id: `pf-bajar-${i}`, disabled: i === p.perfiles.length - 1, onclick: () => mover(1) }, t('perfil.bajar'))),
          h('p', { class: 'small muted' }, t('perfil.orden.ayuda'))),
        h('button', { type: 'button', class: 'btn small', onclick: () => { editando = null; renderProfiles(); enfocar(`#pf-editar-${i}`); } }, t('perfil.listo'))));
    }
    ul.append(li);
  });
  const nuevoTipo = tipos({ id: 'pf-nuevo-tipo' }, Object.keys(PARTIDAS)[Math.min(p.perfiles.length, 3)]);
  sec.append(ul,
    h('div', { class: 'profile-new' },
      h('h3', null, t('perfil.nueva.titulo')),
      h('p', { class: 'small muted' }, t('perfil.nueva.ayuda')),
      h('div', { class: 'row-btns' },
        h('label', { class: 'field' }, h('span', null, t('perfil.nueva.tipo')), nuevoTipo),
        h('button', { type: 'button', class: 'btn primary', onclick: () => { p.addProfile(PARTIDAS[nuevoTipo.value], nuevoTipo.value); toast(t('perfil.creada')); enfocar('#sec-perfiles .profile.active button, #sec-perfiles h2'); } }, '＋ ' + t('perfil.nuevo')))),
    // Starting NG+ with the guide after a first playthrough without it: the order is what keeps outfit chains right.
    h('details', { class: 'profile-help', id: 'pf-empezar' }, h('summary', null, t('perfil.empezar.titulo')),
      h('p', { class: 'small' }, t('perfil.empezar.intro')),
      h('ol', { class: 'small pasos-empezar' }, ['1', '2', '3'].map((k) => h('li', null, t('perfil.empezar.' + k)))),
      h('p', { class: 'small' }, t('perfil.empezar.trajes')),
      h('p', { class: 'small' }, t('perfil.empezar.error'))),
    h('details', { class: 'profile-help' }, h('summary', null, t('perfil.comofunciona')),
      h('p', { class: 'small' }, t('perfil.ayuda')),
      h('p', { class: 'small' }, t('perfil.ayuda.2')),
      h('p', { class: 'small' }, t('perfil.ayuda.3'))));
}

// What the playthrough in use tracks: shortcuts (everything, platinum, outfits) and single categories.
// What the playthrough tracks: exactly one profile, the guide's or the player's own. Each one says what it includes.
// segEditor: the profile being created or edited, with what the player typed so far (it survives re-renders).
let segEditor = null;

function renderSeguir() {
  const sec = root.querySelector('#sec-seguir');
  if (!sec) return;
  const p = app.progress;
  const items = app.catalog.items.filter((i) => app.visible(i));
  const cuantos = (cats) => items.filter((i) => cats == null || cats.includes(i.cat)).length.toLocaleString(lang());
  const actual = p.seguimiento.id;
  const perfiles = todosLosPerfiles(p.seguimientos);
  // A re-render (a mark synced from another device, say) shouldn't throw the player out of what they were doing.
  const foco = sec.contains(document.activeElement) && document.activeElement.id ? document.activeElement : null;
  const cursor = foco && typeof foco.selectionStart === 'number' ? [foco.selectionStart, foco.selectionEnd] : null;

  const usar = (s) => {
    p.setSeguir(p.active.id, s.id); // re-renders this card
    app.emit('seguimiento');
    root.querySelector(`#seg-p-${s.id}`)?.focus({ preventScroll: true });
    toast(t('seguir.guardado', { partida: profileName(p.active), nombre: s.nombre }));
  };
  const abrir = (ed, foco) => {
    segEditor = ed;
    renderSeguir();
    root.querySelector(foco || '#seg-ed-nombre')?.focus();
  };
  const borrar = async (s) => {
    if (!(await ask({ texto: t('seguir.borrar.confirmar', { nombre: s.nombre }), si: t('seguir.borrar'), peligro: true }))) return;
    if (segEditor?.id === s.id) segEditor = null;
    p.borrarSeguimiento(s.id);
    app.emit('seguimiento');
    root.querySelector(`#seg-p-${actual === s.id ? 'todo' : actual}`)?.focus({ preventScroll: true });
    toast(t('seguir.borrado'));
  };

  const tarjeta = (s) => {
    const on = s.id === actual;
    const radio = h('input', { type: 'radio', name: 'seg-perfil', id: `seg-p-${s.id}`, value: s.id, 'aria-describedby': `seg-d-${s.id}` });
    radio.checked = on;
    radio.addEventListener('change', () => { if (radio.checked) usar(s); });
    const acciones = s.propio
      ? [h('button', { type: 'button', class: 'btn small', id: `seg-editar-${s.id}`, 'aria-expanded': String(segEditor?.id === s.id), onclick: () => (segEditor?.id === s.id ? abrir(null, `#seg-editar-${s.id}`) : abrir({ id: s.id, nombre: s.nombre, descripcion: s.descripcion, cats: [...s.cats] })) }, '✎ ' + t('seguir.editar')),
        h('button', { type: 'button', class: 'btn small', id: `seg-borrar-${s.id}`, onclick: () => borrar(s) }, '🗑 ' + t('seguir.borrar'))]
      : s.cats ? [h('button', { type: 'button', class: 'btn small', id: `seg-copiar-${s.id}`, onclick: () => abrir({ id: null, base: s.nombre, nombre: t('seguir.copia.nombre', { nombre: s.nombre }).slice(0, MAX_NOMBRE), descripcion: s.descripcion.slice(0, MAX_DESC), cats: [...s.cats] }) }, '⧉ ' + t('seguir.copiar'))]
        : [];
    return h('li', { class: 'seg-perfil' + (on ? ' activo' : '') },
      h('div', { class: 'seg-perfil-head' },
        h('label', { for: radio.id }, radio, h('strong', null, s.nombre)),
        on ? h('span', { class: 'badge' }, '✓ ' + t('seguir.enuso')) : null,
        s.propio ? h('span', { class: 'badge suave' }, t('seguir.tuyo')) : null),
      h('div', { id: `seg-d-${s.id}`, class: 'seg-perfil-txt' },
        s.descripcion ? h('p', { class: 'small' }, s.descripcion) : null,
        h('p', { class: 'small muted' }, (s.cats ? t('seguir.incluye', { lista: nombresCats(s.cats, app.catalog) }) + ' ' : '') + t('seguir.cosas', { n: cuantos(s.cats) }) + '.'),
        s.id === 'platino' ? h('p', { class: 'small muted' }, t('seguir.platino.nota')) : null),
      acciones.length ? h('div', { class: 'row-btns' }, acciones) : null,
      segEditor && segEditor.id === s.id ? editor() : null);
  };

  // Create, edit, or make one's own version of a guide profile.
  function editor() {
    const ed = segEditor;
    const titulo = ed.id ? t('seguir.editor.editar', { nombre: ed.nombre }) : ed.base ? t('seguir.editor.copia', { nombre: ed.base }) : t('seguir.editor.nuevo');
    const nombre = h('input', { type: 'text', id: 'seg-ed-nombre', maxlength: String(MAX_NOMBRE), required: true, autocomplete: 'off', value: ed.nombre || '' });
    const desc = h('textarea', { id: 'seg-ed-desc', maxlength: String(MAX_DESC), rows: '2' });
    desc.value = ed.descripcion || '';
    nombre.addEventListener('input', () => { ed.nombre = nombre.value; });
    desc.addEventListener('input', () => { ed.descripcion = desc.value; });
    const resumen = h('p', { class: 'small', 'aria-live': 'polite' }, t('seguir.editor.resumen', { n: cuantos(ed.cats) }));
    const error = h('p', { class: 'small error', role: 'alert', id: 'seg-ed-error' });
    const cats = app.catalog.categorias.filter((c) => items.some((i) => i.cat === c.id)).map((c) => {
      const cb = h('input', { type: 'checkbox', id: `seg-ed-cat-${c.id}`, value: c.id });
      cb.checked = ed.cats.includes(c.id);
      cb.addEventListener('change', () => {
        ed.cats = cb.checked ? [...ed.cats, c.id] : ed.cats.filter((x) => x !== c.id);
        resumen.textContent = t('seguir.editor.resumen', { n: cuantos(ed.cats) });
      });
      return h('label', { class: 'toggle' }, cb, h('span', { class: 'dot', style: { '--c': c.color }, 'aria-hidden': 'true' }), h('span', null, c.nombre), h('small', { class: 'muted' }, items.filter((i) => i.cat === c.id).length.toLocaleString(lang())));
    });
    const form = h('form', { class: 'seg-editor', 'aria-label': titulo, novalidate: true },
      h('h3', null, titulo),
      ed.base ? h('p', { class: 'small muted' }, t('seguir.editor.copia.ayuda')) : null,
      h('label', { for: 'seg-ed-nombre' }, t('seguir.nombre')), nombre,
      h('label', { for: 'seg-ed-desc' }, t('seguir.descripcion')), desc,
      h('fieldset', null, h('legend', null, t('seguir.que')), h('div', { class: 'seg-cats' }, cats)),
      resumen, error,
      h('div', { class: 'row-btns' },
        h('button', { type: 'submit', class: 'btn primary', id: 'seg-ed-guardar' }, t('seguir.guardar')),
        h('button', { type: 'button', class: 'btn', onclick: () => abrir(null, ed.id ? `#seg-editar-${ed.id}` : '#seg-crear') }, t('comun.cancelar'))));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const falla = (msg, el) => { error.textContent = msg; el?.focus(); };
      if (!nombre.value.trim()) return falla(t('seguir.falta.nombre'), nombre);
      if (!ed.cats.length) return falla(t('seguir.minimo'), form.querySelector('.seg-cats input'));
      const datos = { nombre: nombre.value, descripcion: desc.value, cats: ed.cats };
      segEditor = null;
      if (ed.id) {
        p.editarSeguimiento(ed.id, datos);
        app.emit('seguimiento');
        root.querySelector(`#seg-editar-${ed.id}`)?.focus({ preventScroll: true });
        toast(t('seguir.editado', { nombre: nombre.value.trim() }));
        return;
      }
      const id = p.crearSeguimiento(datos);
      if (!id) { segEditor = ed; return falla(t('seguir.lleno'), nombre); }
      p.setSeguir(p.active.id, id);
      app.emit('seguimiento');
      root.querySelector(`#seg-p-${id}`)?.focus({ preventScroll: true });
      toast(t('seguir.creado', { nombre: nombre.value.trim(), partida: profileName(p.active) }));
    });
    return form;
  }

  const nuevo = segEditor && !segEditor.id;
  clear(sec).append(...[
    h('h2', null, t('seguir.titulo')),
    h('p', { class: 'small' }, t('seguir.intro', { partida: profileName(p.active) })),
    h('fieldset', { class: 'seg-lista' },
      h('legend', { class: 'vh' }, t('seguir.perfiles')),
      h('ul', { class: 'seg-perfiles' }, perfiles.map(tarjeta))),
    nuevo ? editor() : h('button', { type: 'button', class: 'btn', id: 'seg-crear', onclick: () => (p.seguimientos.length >= MAX_PROPIOS ? toast(t('seguir.lleno'), { error: true }) : abrir({ id: null, nombre: '', descripcion: '', cats: [] })) }, '＋ ' + t('seguir.crear')),
  ].filter(Boolean));
  if (foco && !foco.isConnected) {
    const otra = root.querySelector('#' + foco.id);
    if (otra) {
      otra.focus({ preventScroll: true });
      if (cursor && typeof otra.setSelectionRange === 'function') otra.setSelectionRange(...cursor);
    }
  }
}

// Import gets its own card right after the playthroughs: it's the first thing people with existing progress look for.
function renderImport() {
  const sec = root.querySelector('#sec-importar');
  const ta = h('textarea', { id: 'imp-text', rows: '5', placeholder: '{"checked": {"c-starwell": true}}', 'aria-label': t('mas.importar.pegar') });
  const file = h('input', { type: 'file', accept: 'application/json,.json,text/plain', id: 'imp-file', 'aria-label': t('mas.importar.archivo') });
  const res = h('p', { class: 'small', 'aria-live': 'polite', id: 'imp-res' });
  const doImport = async (text) => {
    try {
      const obj = JSON.parse(text);
      let r;
      const todo = Array.isArray(obj?.perfiles)
        ? await ask({ texto: t('mas.importar.respaldo.pregunta'), si: t('mas.importar.reemplazar'), no: t('mas.importar.agregar') }) : false;
      if (todo === null) return;
      if (todo) {
        r = app.progress.importData(obj, { reemplazarTodo: true });
        res.textContent = t('mas.importar.respaldo', { n: r.perfiles });
      } else {
        // In an NG+ or later, marks may be from an earlier playthrough: they then go to a new one above it, so
        // the outfit chains know where each one was obtained.
        const act = app.progress.active;
        const anterior = act.partida !== 'ng'
          ? await ask({ texto: t('mas.importar.cual', { partida: profileName(act) }), si: t('mas.importar.cual.anterior'), no: t('mas.importar.cual.esta', { partida: profileName(act) }) }) : false;
        r = app.progress.importData(obj, { anterior: !!anterior });
        res.textContent = r.modo === 'anterior'
          ? t('mas.importar.ok.anterior', { total: r.total, nuevos: r.nuevos, nombre: profileName(app.progress.perfiles.find((p) => p.id === r.destino)), partida: profileName(act) })
          : t('mas.importar.ok', { nuevos: r.nuevos, total: r.total, alias: r.alias.length, desc: r.desconocidos.length });
      }
      toast(t('mas.importar.hecho'));
    } catch (e) {
      res.textContent = t('mas.importar.error', { msg: e.message });
      toast(t('mas.importar.error', { msg: e.message }), { error: true });
    }
  };
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    if (f.size > 5_000_000) { res.textContent = t('mas.importar.grande'); return; }
    await doImport(await f.text());
    file.value = ''; // allows picking the same file again
  });
  clear(sec).append(
    h('h2', null, t('mas.importar')),
    h('p', { class: 'small' }, t('mas.importar.destino.1'), h('strong', { id: 'imp-destino' }, profileName(app.progress.active)), t('mas.importar.destino.2')),
    h('p', { class: 'small' }, t('mas.importar.empezar') + ' ',
      h('button', { type: 'button', class: 'linklike', id: 'imp-empezar', onclick: () => {
        const d = root.querySelector('#pf-empezar');
        if (!d) return;
        d.open = true;
        d.scrollIntoView({ block: 'start' });
        d.querySelector('summary').focus({ preventScroll: true });
      } }, t('mas.importar.empezar.ver'))),
    h('label', { class: 'btn primary wide file-btn' }, '📂 ' + t('mas.importar.archivo'), file),
    res,
    h('details', { id: 'imp-pegar' }, h('summary', null, t('mas.importar.opegar')),
      h('label', { class: 'field' }, h('span', null, t('mas.importar.pegar')), ta),
      h('button', { type: 'button', class: 'btn', onclick: () => doImport(ta.value) }, t('mas.importar.boton'))),
  );
}

function renderStatus() {
  const sec = root.querySelector('#sec-guardado');
  if (!sec) return;
  const msg = { local: t('mas.guardado.local'), nube: t('mas.guardado.nube'), guardando: t('mas.guardado.guardando'), error: t('mas.guardado.error') }[app.saveStatus] || t('mas.guardado.local');
  const exportar = (todo) => JSON.stringify(app.progress.exportData({ todo }), null, 1);
  clear(sec).append(
    h('h2', null, t('mas.guardado')),
    h('p', { class: app.saveStatus === 'error' ? 'note warn' : 'muted' }, app.localOk ? msg : t('mas.guardado.sinlocal')),
    h('h3', null, t('mas.exportar')),
    h('p', { class: 'small muted' }, t('mas.exportar.formato')),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn', onclick: () => download(`${t('mas.exportar.archivo')}-${profileName(app.progress.active).replace(/[^\w+-]+/g, '_')}.json`, exportar(false)) }, '⬇ ' + t('mas.descargar')),
      h('button', { type: 'button', class: 'btn', onclick: async () => toast((await copyText(exportar(false))) ? t('mas.copiado') : t('mas.nocopiado')) }, '⧉ ' + t('mas.copiar')),
      h('button', { type: 'button', class: 'btn', onclick: () => download(t('mas.exportar.archivo.todo'), exportar(true)) }, t('mas.exportar.todo'))),
    h('h3', null, t('mapa.correcciones.titulo')),
    h('p', { class: 'small muted' }, t('mapa.correcciones.n', { n: Object.keys(app.puntos.mover).length, p: app.puntos.pines.length })),
    h('button', { type: 'button', class: 'btn', onclick: exportCorrections }, t('mapa.correcciones.exportar')),
  );
}

function renderSpoilers() {
  const sec = root.querySelector('#sec-spoilers');
  // With the mode on, only regions up to the one after the chosen one are named; the rest stay hidden.
  const lim = app.ui.spoiler;
  const label = (r) => {
    if (lim == null || r.orden <= lim) return t('mas.spoilers.voy', { region: r.nombre });
    if (r.orden === lim + 1) return t('mas.spoilers.siguiente', { region: r.nombre });
    return t('mas.spoilers.oculta', { n: r.orden });
  };
  const sel = h('select', { id: 'spoiler-sel', 'aria-label': t('mas.spoilers') },
    h('option', { value: '' }, t('mas.spoilers.sinlimite')),
    app.catalog.regiones.map((r) => h('option', { value: String(r.orden) }, label(r))));
  sel.value = app.ui.spoiler == null ? '' : String(app.ui.spoiler);
  sel.addEventListener('change', () => {
    app.ui.spoiler = sel.value === '' ? null : Number(sel.value);
    app.saveUI();
    app.emit('spoiler');
    renderSpoilers();
    toast(app.ui.spoiler == null ? t('mas.spoilers.todo') : t('mas.spoilers.activado'));
  });
  clear(sec).append(h('h2', null, t('mas.spoilers')), h('p', { class: 'small muted' }, t('mas.spoilers.ayuda')),
    h('label', { class: 'field' }, h('span', null, t('mas.spoilers.hasta')), sel),
    h('p', { class: 'small muted' }, t('mas.spoilers.nota')));
}

function renderTheme() {
  const sec = root.querySelector('#sec-tema');
  const sel = h('select', { id: 'tema-sel', 'aria-label': t('mas.tema') },
    h('option', { value: 'auto' }, t('mas.tema.auto')), h('option', { value: 'claro' }, t('mas.tema.claro')), h('option', { value: 'oscuro' }, t('mas.tema.oscuro')));
  sel.value = app.ui.tema || 'auto';
  sel.addEventListener('change', () => { app.ui.tema = sel.value; app.saveUI(); applyTheme(); });
  clear(sec).append(h('h2', null, t('mas.tema')), h('label', { class: 'field' }, h('span', null, t('mas.tema')), sel));
}

let temaInicial;
export function applyTheme() {
  const v = app.ui.tema;
  if (temaInicial === undefined) temaInicial = document.documentElement.dataset.theme || '';
  if (v === 'claro') document.documentElement.dataset.theme = 'light';
  else if (v === 'oscuro') document.documentElement.dataset.theme = 'dark';
  else if (temaInicial) document.documentElement.dataset.theme = temaInicial; // the one set by Claude's viewer
  else delete document.documentElement.dataset.theme;
}

function renderAbout() {
  const sec = root.querySelector('#sec-acerca');
  clear(sec).append(
    h('h2', null, t('mas.acerca')),
    h('p', null, h('strong', null, t('app.aviso'))),
    h('p', { class: 'small' }, t('mas.acerca.marca')),
    h('p', { class: 'small' }, t('mas.acerca.privacidad')),
    h('p', { class: 'small muted' }, t('mas.licencias')),
    h('details', null, h('summary', null, t('mas.acerca.fuentes', { n: app.catalog.fuentes.length })),
      h('ul', { class: 'sources' }, app.catalog.fuentes.map((f) => h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.nombre))))),
  );
}
