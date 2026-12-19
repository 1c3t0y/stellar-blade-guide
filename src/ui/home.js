// Home screen: shown when the guide opens (once per visit, if there's progress). The playthrough's progress,
// what was marked last, where the player was, and what's still missing around there.
import { app } from '../app.js';
import { h, t, clear } from '../lib/dom.js';
import { lang } from '../i18n/index.js';
import { progressBar, plainName } from './common.js';
import { openDetail } from './detail.js';
import { avisoAnterior } from './anterior.js';
import { profileName } from '../core/progress.js';
import { effectivePos, nearestCamp } from '../core/nearby.js';

let root;
let previa = 'lista'; // where the player was when the guide opened: "Seguir donde me quedé" goes back there

export function initHome(el, vistaPrevia) {
  root = el;
  if (vistaPrevia && vistaPrevia !== 'inicio') previa = vistaPrevia;
  app.on('progreso', () => { if (app.ui.vista === 'inicio') render(); });
  app.on('seguimiento', () => { if (app.ui.vista === 'inicio') render(); });
  app.on('vista', (v) => { if (v !== 'inicio') { previa = v; app.ui.donde = v; app.saveUI(); } });
}

/** "hace 2 días", in the interface language. */
function hace(at) {
  const s = Math.max(0, (Date.now() - at) / 1000);
  if (s < 60) return t('inicio.recien');
  const rtf = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
  const unidades = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  const [u, n] = unidades.find(([, n]) => s >= n);
  return rtf.format(-Math.floor(s / n), u);
}

/** Where the player was, in words ("en el Mapa de Great Desert"). */
function lugar(v) {
  const ui = app.ui;
  if (v === 'mapa') return t('inicio.en.mapa', { region: app.regionName(ui.mapa.region) });
  if (v === 'cerca') {
    const camp = ui.cerca.campamento && app.catalog.BY_ID.get(ui.cerca.campamento);
    return camp ? t('inicio.en.cerca.camp', { camp: camp.nombre_en }) : t('inicio.en.cerca', { region: app.regionName(ui.cerca.region) });
  }
  if (v === 'lista') {
    const f = ui.filtro;
    const partes = [f.cat && app.catalog.CAT.get(f.cat)?.nombre, f.region && app.regionName(f.region), f.q && `"${f.q}"`].filter(Boolean);
    return partes.length ? t('inicio.en.lista.filtro', { filtro: partes.join(' · ') }) : t('inicio.en.lista');
  }
  return t('inicio.en.' + v);
}

/** The last things marked in this playthrough that are still marked. */
function ultimas() {
  const p = app.progress.active;
  return (app.ui.ultimas || [])
    .filter((x) => x.p === p.id && p.checked[x.id])
    .map((x) => ({ ...x, it: app.catalog.BY_ID.get(x.id) }))
    .filter((x) => x.it && app.visible(x.it));
}

/** The region to suggest: the one of the last mark, or the one of the map / Nearby. */
function regionSugerida(marcas) {
  const it = marcas.find((x) => x.it.region && x.it.region !== 'global')?.it;
  if (it) return it.region;
  return previa === 'cerca' ? app.ui.cerca.region : app.ui.mapa.region;
}

/** The camp to look around from: the item's camp, or the closest one to its point. */
function campDe(it) {
  if (!it) return null;
  const propio = it.campamento && app.catalog.BY_ID.get(it.campamento);
  if (propio && app.visible(propio)) return propio;
  const pos = effectivePos(it, app.puntos.mover, app.catalog);
  if (!pos || !it.region || it.region === 'global') return null;
  const n = nearestCamp(app.catalog, it.region, pos, app.puntos.mover);
  return n && app.visible(n.c) ? n.c : null;
}

const irLista = (cat, region) => () => { Object.assign(app.ui.filtro, { cat, region, q: '' }); app.saveUI(); app.emit('ir', 'lista'); };

export function render() {
  if (!root) return;
  const p = app.progress;
  const conMarcas = p.perfiles.some((x) => Object.keys(x.checked).length);
  const items = app.catalog.items.filter((i) => app.visible(i) && p.sigue(i));
  const all = p.counts(items);
  const pct = all.total ? Math.round((all.done / all.total) * 100) : 0;
  const parts = [];

  if (!conMarcas) {
    parts.push(h('h2', null, t('inicio.bienvenida')),
      h('section', { class: 'card' },
        h('p', null, t('inicio.nuevo.texto')),
        h('div', { class: 'row-btns' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => app.emit('ir', 'lista') }, t('inicio.ir.lista')),
          h('button', { type: 'button', class: 'btn', onclick: () => app.emit('ir-mas', 'sec-importar') }, '📂 ' + t('inicio.ir.importar')))));
  } else {
    parts.push(h('h2', null, t('inicio.hola')));

    // Progress of the playthrough in use (what it tracks).
    const tro = p.sigue('trofeo') ? items.filter((i) => i.cat === 'trofeo') : [];
    const nt = p.counts(tro);
    parts.push(h('section', { class: 'card inicio-avance', 'aria-labelledby': 'inicio-avance-h' },
      h('h3', { id: 'inicio-avance-h' }, t('inicio.avance') + ' · ' + profileName(p.active)),
      h('p', { class: 'big-num' }, h('strong', null, `${all.done.toLocaleString(lang())} / ${all.total.toLocaleString(lang())}`), ` (${pct}%)`),
      progressBar(all.done, all.total),
      h('p', { class: 'small' }, t('seguir.progreso', { nombre: p.seguimiento.nombre }), ' ',
        h('button', { type: 'button', class: 'linklike', onclick: () => app.emit('ir-mas', 'sec-seguir') }, t('seguir.cambiar'))),
      h('p', { class: 'small' }, [
        all.total > all.done ? t('inicio.faltan', { n: (all.total - all.done).toLocaleString(lang()) }) : null,
        tro.length ? t('inicio.trofeos', { n: nt.done, total: nt.total }) : null,
      ].filter(Boolean).join(' · '))));
    // A whole history in one NG+ playthrough: ask which outfits are from before, so their variants show.
    const aviso = avisoAnterior('inicio');
    if (aviso) parts.push(aviso);

    // Last time: what was marked, where the player was, and the way back.
    const marcas = ultimas();
    const region = regionSugerida(marcas);
    const camp = campDe(marcas[0]?.it);
    const ultima = h('section', { class: 'card', 'aria-labelledby': 'inicio-ultima-h' },
      h('h3', { id: 'inicio-ultima-h' }, t('inicio.ultima')));
    if (marcas.length) {
      ultima.append(h('p', { class: 'small' }, t('inicio.marcaste')),
        h('ul', { class: 'inicio-marcas' }, marcas.slice(0, 3).map(({ it, at }) => h('li', null,
          h('button', { type: 'button', class: 'linklike', onclick: () => openDetail(it.id) }, plainName(it)),
          h('span', { class: 'small muted' }, ` · ${app.catalog.CAT.get(it.cat)?.singular || ''} · ${app.regionName(it.region)} · ${hace(at)}`)))));
    } else {
      ultima.append(h('p', { class: 'small muted' }, t('inicio.sinhistorial')));
    }
    ultima.append(h('p', null, t('inicio.estabas', { lugar: lugar(previa) })),
      h('div', { class: 'row-btns' },
        h('button', { type: 'button', class: 'btn primary', id: 'inicio-seguir', onclick: () => app.emit('ir', previa) }, '▶ ' + t('inicio.seguir')),
        camp ? h('button', { type: 'button', class: 'btn', id: 'inicio-cerca', onclick: () => {
          app.ui.cerca = { ...app.ui.cerca, region: camp.region, campamento: camp.id, origen: null };
          app.saveUI();
          app.emit('ir', 'cerca');
        } }, '📍 ' + t('inicio.cerca', { camp: camp.nombre_en })) : null));
    parts.push(ultima);

    // What's still missing in that region, by category (only what is tracked).
    if (region && app.regionVisible(region)) {
      const faltan = items.filter((i) => app.catalog.inRegion(i, region) && !p.isDone(i.id) && p.saleAhora(i));
      const porCat = app.catalog.categorias.map((c) => [c, faltan.filter((i) => i.cat === c.id).length]).filter(([, n]) => n);
      parts.push(h('section', { class: 'card', 'aria-labelledby': 'inicio-falta-h' },
        h('h3', { id: 'inicio-falta-h' }, t('inicio.pendiente', { region: app.regionName(region) })),
        porCat.length
          ? h('div', { class: 'cat-chips' }, porCat.map(([c, n]) => h('button', { type: 'button', class: 'chip', style: { '--c': c.color }, onclick: irLista(c.id, region) },
            h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', { class: 'chip-txt' }, c.nombre), h('small', null, String(n)))))
          : h('p', null, t('inicio.pendiente.nada', { region: app.regionName(region) }))));
    }

    parts.push(h('div', { class: 'row-btns' },
      h('button', { type: 'button', class: 'btn', onclick: () => app.emit('ir', 'progreso') }, '📊 ' + t('inicio.progreso'))));
  }

  const mostrar = h('input', { type: 'checkbox', id: 'inicio-mostrar' });
  mostrar.checked = app.ui.inicio !== false;
  mostrar.addEventListener('change', () => { app.ui.inicio = mostrar.checked; app.saveUI(); });
  parts.push(h('label', { class: 'toggle' }, mostrar, h('span', null, t('inicio.mostrar'))),
    h('p', { class: 'small muted' }, t('inicio.volver')));
  clear(root).append(...parts);
}
