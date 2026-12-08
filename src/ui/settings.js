import { app } from '../app.js';
import { h, t, clear, toast, download, copyText, ask } from '../lib/dom.js';
import { PARTIDAS } from '../core/progress.js';
import { exportCorrections } from './map.js';

let root;

export function initSettings(el) {
  root = el;
  app.on('guardado', () => { if (app.ui.vista === 'mas') renderStatus(); });
  app.on('progreso', () => { if (app.ui.vista === 'mas') renderProfiles(); });
}

export function render() {
  if (!root) return;
  clear(root);
  root.append(
    h('section', { class: 'card', id: 'sec-importar' }),
    h('section', { class: 'card', id: 'sec-perfiles' }),
    h('section', { class: 'card', id: 'sec-guardado' }),
    h('section', { class: 'card', id: 'sec-spoilers' }),
    h('section', { class: 'card', id: 'sec-tema' }),
    h('section', { class: 'card', id: 'sec-acerca' }),
  );
  renderImport();
  renderProfiles();
  renderStatus();
  renderSpoilers();
  renderTheme();
  renderAbout();
}

function renderProfiles() {
  const sec = root.querySelector('#sec-perfiles');
  if (!sec) return;
  const p = app.progress;
  const destino = root.querySelector('#imp-destino');
  if (destino) destino.textContent = p.active.nombre;
  clear(sec).append(h('h2', null, 'Partidas'), h('p', { class: 'small' }, 'Los cambios se guardan solos.'), h('p', { class: 'small muted' }, t('perfil.ayuda')));
  const ul = h('ul', { class: 'profiles' });
  p.perfiles.forEach((pf, i) => {
    const activo = pf.id === p.active.id;
    const nombre = h('input', { type: 'text', value: pf.nombre, maxlength: '60' });
    nombre.id = `pf-nombre-${i}`;
    nombre.addEventListener('change', () => { p.updateProfile(pf.id, { nombre: nombre.value }); toast('Partida guardada.'); });
    const tipo = h('select', null, Object.entries(PARTIDAS).map(([k, v]) => h('option', { value: k }, v)));
    tipo.value = pf.partida;
    tipo.id = `pf-tipo-${i}`;
    tipo.addEventListener('change', () => {
      p.updateProfile(pf.id, { partida: tipo.value });
      root.querySelector(`#pf-tipo-${i}`)?.focus({ preventScroll: true }); // la tarjeta se vuelve a pintar
      toast('Partida guardada.');
    });
    const n = Object.keys(pf.checked).length;
    ul.append(h('li', { class: 'profile' + (activo ? ' active' : '') },
      h('div', { class: 'row two' },
        h('label', { class: 'field' }, h('span', null, 'Nombre'), nombre),
        h('label', { class: 'field' }, h('span', null, t('perfil.tipo')), tipo)),
      h('div', { class: 'row-btns' },
        activo ? h('span', { class: 'badge ok' }, 'Activa') : h('button', { type: 'button', class: 'btn small', onclick: () => p.setActive(pf.id) }, 'Usar esta'),
        h('span', { class: 'muted small' }, `${n} marcas propias`),
        h('button', { type: 'button', class: 'btn small', 'aria-label': 'Subir (partida anterior)', disabled: i === 0, onclick: () => p.moveProfile(pf.id, -1) }, '↑'),
        h('button', { type: 'button', class: 'btn small', 'aria-label': 'Bajar (partida posterior)', disabled: i === p.perfiles.length - 1, onclick: () => p.moveProfile(pf.id, 1) }, '↓'),
        h('button', { type: 'button', class: 'btn small danger', disabled: p.perfiles.length <= 1, onclick: async () => { if (await ask({ texto: t('perfil.borrar.confirmar', { nombre: pf.nombre }), si: t('perfil.borrar'), peligro: true })) p.deleteProfile(pf.id); } }, t('perfil.borrar')))));
  });
  const nuevoTipo = h('select', { 'aria-label': t('perfil.tipo') }, Object.entries(PARTIDAS).map(([k, v]) => h('option', { value: k }, v)));
  const idx = Math.min(p.perfiles.length, 3);
  nuevoTipo.value = Object.keys(PARTIDAS)[idx];
  sec.append(ul, h('div', { class: 'row-btns' }, nuevoTipo,
    h('button', { type: 'button', class: 'btn primary', onclick: () => { p.addProfile(PARTIDAS[nuevoTipo.value], nuevoTipo.value); toast('Partida creada.'); } }, '＋ ' + t('perfil.nuevo'))));
}

// Importar va en su propia tarjeta, hasta arriba: es lo primero que busca quien ya trae progreso.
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
        ? await ask({ texto: 'El archivo es un respaldo con todas tus partidas. ¿Reemplazo las que tienes aquí, o solo agrego sus marcas a tu partida activa?', si: 'Reemplazar todas', no: 'Solo agregar marcas' }) : false;
      if (todo === null) return;
      if (todo) {
        r = app.progress.importData(obj, { reemplazarTodo: true });
        res.textContent = t('mas.importar.respaldo', { n: r.perfiles });
      } else {
        r = app.progress.importData(obj);
        res.textContent = t('mas.importar.ok', { nuevos: r.nuevos, total: r.total, alias: r.alias.length, desc: r.desconocidos.length });
      }
      toast('Progreso importado.');
    } catch (e) {
      res.textContent = t('mas.importar.error', { msg: e.message });
      toast(t('mas.importar.error', { msg: e.message }), { error: true });
    }
  };
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    if (f.size > 5_000_000) { res.textContent = 'El archivo es demasiado grande.'; return; }
    await doImport(await f.text());
    file.value = ''; // permite elegir el mismo archivo otra vez
  });
  clear(sec).append(
    h('h2', null, t('mas.importar')),
    h('p', { class: 'small' }, 'Se agrega a tu partida activa (', h('strong', { id: 'imp-destino' }, app.progress.active.nombre), ') sin borrar nada.'),
    h('label', { class: 'btn primary wide file-btn' }, '📂 ' + t('mas.importar.archivo'), file),
    res,
    h('details', { id: 'imp-pegar' }, h('summary', null, 'O pega el texto'),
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
    h('p', { class: 'small muted' }, 'Formato {"checked": {"<id>": true}}, compatible con el Banco de datos de EVE.'),
    h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn', onclick: () => download(`progreso-${app.progress.active.nombre.replace(/[^\w+-]+/g, '_')}.json`, exportar(false)) }, '⬇ ' + t('mas.descargar')),
      h('button', { type: 'button', class: 'btn', onclick: async () => toast((await copyText(exportar(false))) ? t('mas.copiado') : 'No se pudo copiar.') }, '⧉ ' + t('mas.copiar')),
      h('button', { type: 'button', class: 'btn', onclick: () => download('progreso-todas-las-partidas.json', exportar(true)) }, t('mas.exportar.todo'))),
    h('h3', null, 'Correcciones del mapa'),
    h('p', { class: 'small muted' }, t('mapa.correcciones.n', { n: Object.keys(app.puntos.mover).length, p: app.puntos.pines.length })),
    h('button', { type: 'button', class: 'btn', onclick: exportCorrections }, t('mapa.correcciones.exportar')),
  );
}

function renderSpoilers() {
  const sec = root.querySelector('#sec-spoilers');
  // Con el modo activo, solo se nombra hasta la región siguiente a la elegida; las demás quedan ocultas.
  const lim = app.ui.spoiler;
  const label = (r) => {
    if (lim == null || r.orden <= lim) return `Voy en ${r.nombre}`;
    if (r.orden === lim + 1) return `Voy en ${r.nombre} (la siguiente)`;
    return `Voy en la región ${r.orden} (oculta)`;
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
    toast(app.ui.spoiler == null ? 'Se muestra todo.' : 'Modo sin spoilers activado.');
  });
  clear(sec).append(h('h2', null, t('mas.spoilers')), h('p', { class: 'small muted' }, t('mas.spoilers.ayuda')),
    h('label', { class: 'field' }, h('span', null, 'Hasta dónde voy'), sel),
    h('p', { class: 'small muted' }, 'Con el modo activo, esta lista solo nombra hasta la región siguiente a la tuya.'));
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
  else if (temaInicial) document.documentElement.dataset.theme = temaInicial; // el que puso el visor de Claude
  else delete document.documentElement.dataset.theme;
}

function renderAbout() {
  const sec = root.querySelector('#sec-acerca');
  clear(sec).append(
    h('h2', null, t('mas.acerca')),
    h('p', null, h('strong', null, t('app.aviso'))),
    h('p', { class: 'small' }, 'Stellar Blade es una marca de sus dueños. Esta guía la hacen fans: no usa logos, arte, capturas ni íconos del juego. Los textos están escritos con palabras propias a partir de varias guías, que se citan en cada entrada.'),
    h('p', { class: 'small' }, 'Sin cuentas, sin anuncios y sin rastreo. Tu progreso vive en tu dispositivo (o en tu cuenta de Claude si usas la versión artifact).'),
    h('p', { class: 'small muted' }, t('mas.licencias')),
    h('details', null, h('summary', null, `Fuentes consultadas (${app.catalog.fuentes.length})`),
      h('ul', { class: 'sources' }, app.catalog.fuentes.map((f) => h('li', null, h('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.nombre))))),
  );
}
