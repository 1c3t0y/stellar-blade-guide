import { app } from '../app.js';
import { h, t, clear, toast, download, copyText, ask } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { PARTIDAS, profileName } from '../core/progress.js';
import { exportCorrections } from './map.js';
import { ATAJOS, categoriasConItems, normalizar, pulsarAtajo, cambiarCategoria, atajoActivo, describir } from '../core/seguimiento.js';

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
    h('details', { class: 'profile-help' }, h('summary', null, t('perfil.comofunciona')),
      h('p', { class: 'small' }, t('perfil.ayuda')),
      h('p', { class: 'small' }, t('perfil.ayuda.2')),
      h('p', { class: 'small' }, t('perfil.ayuda.3'))));
}

// What the playthrough in use tracks: shortcuts (everything, platinum, outfits) and single categories.
let segAbierto = null;
function renderSeguir() {
  const sec = root.querySelector('#sec-seguir');
  if (!sec) return;
  const p = app.progress;
  const todas = categoriasConItems(app.catalog);
  const actual = normalizar(p.seguidas, todas);
  const items = app.catalog.items.filter((i) => app.visible(i));
  const cuantos = (cats) => items.filter((i) => cats == null || cats.includes(i.cat)).length;
  const aplicar = (nuevo, foco) => {
    if (nuevo === false) { toast(t('seguir.minimo'), { error: true }); renderSeguir(); root.querySelector(foco)?.focus({ preventScroll: true }); return; }
    p.setSeguir(p.active.id, nuevo); // re-renders this card
    app.emit('seguimiento');
    root.querySelector(foco)?.focus({ preventScroll: true });
    toast(t('seguir.guardado', { lista: describir(nuevo, app.catalog) }));
  };
  const atajos = [{ id: 'todo', cats: null }, ...ATAJOS].map((a) => {
    const on = atajoActivo(actual, a.id, todas);
    const ayuda = a.id === 'todo' ? t('seguir.atajo.todo.ayuda', { n: cuantos(null).toLocaleString(lang()) }) : t(`seguir.atajo.${a.id}.ayuda`);
    return h('button', { type: 'button', class: 'atajo', id: `seg-${a.id}`, 'aria-pressed': String(on), onclick: () => aplicar(pulsarAtajo(actual, a.id, todas), `#seg-${a.id}`) },
      h('strong', null, (on ? '✓ ' : '') + (a.id === 'todo' ? t('seguir.todo') : t(`seguir.atajo.${a.id}`))),
      h('span', { class: 'small' }, ayuda));
  });
  const cats = app.catalog.categorias.filter((c) => todas.includes(c.id)).map((c) => {
    const cb = h('input', { type: 'checkbox', id: `seg-cat-${c.id}`, value: c.id });
    cb.checked = actual == null || actual.includes(c.id);
    cb.addEventListener('change', () => aplicar(cambiarCategoria(actual, c.id, cb.checked, todas), `#seg-cat-${c.id}`));
    const n = app.progress.counts(items.filter((i) => i.cat === c.id));
    return h('label', { class: 'toggle' }, cb, h('span', { class: 'dot', style: { '--c': c.color }, 'aria-hidden': 'true' }), h('span', null, c.nombre), h('small', { class: 'muted' }, `${n.done}/${n.total}`));
  });
  // The single categories open by themselves when the selection isn't exactly a shortcut; after that, as the player leaves them.
  const suelta = actual != null && !ATAJOS.some((a) => atajoActivo(actual, a.id, todas) && a.cats.filter((c) => todas.includes(c)).length === actual.length);
  const detalle = h('details', { class: 'seg-detalle', open: (segAbierto ?? suelta) ? true : undefined },
    h('summary', null, t('seguir.categorias')),
    h('fieldset', null, h('legend', { class: 'vh' }, t('seguir.categorias')), h('div', { class: 'seg-cats' }, cats)));
  detalle.addEventListener('toggle', () => { segAbierto = detalle.open; });
  clear(sec).append(...[
    h('h2', null, t('seguir.titulo')),
    h('p', { class: 'small' }, t('seguir.intro', { partida: profileName(p.active) })),
    h('div', { class: 'atajos', role: 'group', 'aria-label': t('seguir.atajos') }, atajos),
    atajoActivo(actual, 'platino', todas) ? h('p', { class: 'note small' }, t('seguir.platino.nota')) : null,
    detalle,
    h('p', { class: 'small', role: 'status' }, h('strong', null, t('seguir.resumen', { lista: describir(actual, app.catalog), n: cuantos(actual).toLocaleString(lang()) }))),
  ].filter(Boolean));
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
        r = app.progress.importData(obj);
        res.textContent = t('mas.importar.ok', { nuevos: r.nuevos, total: r.total, alias: r.alias.length, desc: r.desconocidos.length });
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
