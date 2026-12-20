// Tools for the "Pregúntale a la guía" assistant. They are page functions the model can call through
// `sample(..., { tools })`. They return small pieces of data (or throw) and never HTML.
import { plain } from './slug.js';
import { nearby, effectivePos, distanceLabel, directionLabel, nearestCamp } from './nearby.js';
import { profileName, PARTIDAS } from './progress.js';
import { nombresCats } from './seguimiento.js';
import { t } from '../i18n/index.js';

const MAX = { buscar: 8, cerca: 12, pendientes: 20 };

// Trophies go with both names: the player may use either.
const nombre = (it) => (it.nombre2 ? `${it.nombre} (${it.nombre2})` : it.nombre);

/**
 * @param {object} ctx
 * @param {any} ctx.catalog
 * @param {any} ctx.progress
 * @param {() => Record<string,{x:number,y:number}>} [ctx.overrides]
 * @param {(it:any) => boolean} [ctx.visible]
 * @param {(s:string) => string} [ctx.tapar]  spoiler-free mode: hides names of regions, bosses and endings past the limit
 * @param {(ids:string[], value:boolean) => Promise<boolean>} ctx.confirm  asks the player for confirmation
 * @param {(ids:string[]) => {mostrados:number, region?:string}} ctx.show  centers the map
 */
export function createTools(ctx) {
  const { catalog, progress } = ctx;
  const overrides = () => (ctx.overrides ? ctx.overrides() : {});
  const visible = (it) => (ctx.visible ? ctx.visible(it) : true);
  // Spoiler-free mode: a region past the limit is never named, and its items don't exist for Claude.
  const regionOculta = (r) => !!r && !visible({ region: r });
  const existe = (id) => !!id && visible(catalog.BY_ID.get(id));
  // Claude only works with what the tracking profile includes: the rest is counted, never shown.
  const sigue = (it) => progress.sigue(it);
  const fuera = (n) => (n ? { fuera_del_perfil: n, nota: t('tool.fuera', { n, nombre: progress.seguimiento.nombre }) } : {});
  const regionId = (r) => {
    if (!r) return null;
    const p = plain(r).replace(/\s+/g, '-');
    const reg = catalog.regiones.find((x) => x.id === p || plain(x.nombre) === plain(r));
    return reg ? reg.id : null;
  };
  const catId = (c) => {
    if (!c) return null;
    const p = plain(c);
    const cat = catalog.categorias.find((x) => x.id === p || plain(x.nombre) === p || plain(x.singular) === p);
    return cat ? cat.id : null;
  };
  const findCamp = (q, region) => {
    if (!q) return null;
    const id = catalog.resolve(q);
    if (id && catalog.BY_ID.get(id).cat === 'campamento') return catalog.BY_ID.get(id);
    const p = plain(q).replace(/ (supply|legion) camp$/, '');
    return catalog.camps(region).find((c) => plain(c.nombre_en).includes(p)) || null;
  };
  // A variant whose point is another outfit's of its chain (same chest): say so.
  const viaVariante = (pos) => {
    const src = pos?.viaVariante && catalog.BY_ID.get(pos.viaVariante);
    return src ? t('tool.viavariante', { nombre: nombre(src), id: src.id }) : null;
  };
  const resumen = (it) => {
    const st = progress.status(it.id);
    const camp = it.campamento ? catalog.BY_ID.get(it.campamento) : null;
    const out = {
      id: it.id,
      nombre: nombre(it),
      categoria: catalog.CAT.get(it.cat).singular,
      region: catalog.REG.get(it.region)?.nombre || t('region.general'),
      estado: st.done ? t('tool.conseguido') : t('tool.pendiente'),
      como: (it.pasos || []).slice(0, 3),
      verificado: !!it.verificado,
      en_mapa: !!effectivePos(it, overrides(), catalog),
    };
    const via = viaVariante(effectivePos(it, overrides(), catalog));
    if (via) out.punto = via;
    if (camp) out.campamento = camp.nombre_en;
    if (it.requisitos && Object.keys(it.requisitos).length) out.requisitos = it.requisitos;
    if (it.carnada) out.carnada = it.carnada;
    if (it.lugares) {
      out.lugares = it.lugares.map((l) => ({ l: catalog.LUGAR.get(l.id), guias: l.fuentes.length }))
        .filter(({ l }) => visible({ region: l.region })).map(({ l, guias }) => ({ lugar: l.nombre, guias }));
    }
    if (it.contrasena) out.contrasena = it.contrasena;
    if (it.premio) out.premio = it.premio;
    if (it.codigo) out.codigo = it.codigo;
    if (it.discrepancia) out.discrepancia = it.discrepancia;
    if (it.lily) out.sube_lily = true;
    out.fuentes = (it.fuentes || []).map((f) => catalog.FUENTE.get(f)?.url).filter(Boolean).slice(0, 3);
    const e = st.done ? null : progress.enPartida(it); // outfit chains: one per chest per playthrough
    if (e?.estado === 'usado') out.en_esta_partida = t('tool.var.usado', { nombre: nombre(e.otro) });
    else if (e?.estado === 'antes') out.en_esta_partida = t('tool.var.antes', { nombre: nombre(e.otro) });
    else if (e?.estado === 'partida') out.en_esta_partida = t('tool.var.partida', { partida: PARTIDAS[e.desde] || e.desde });
    if (it.variante_de) out.variante_de = nombre(catalog.BY_ID.get(it.variante_de));
    return out;
  };

  return tapada([
    {
      name: 'buscar',
      description: t('tool.buscar'),
      inputSchema: {
        type: 'object',
        properties: {
          texto: { type: 'string', description: t('tool.buscar.texto') },
          region: { type: 'string', description: t('tool.buscar.region') },
          categoria: { type: 'string', description: t('tool.buscar.categoria') },
        },
        required: ['texto'],
      },
      execute(input) {
        const words = plain(input?.texto || '').split(/\s+/).filter(Boolean);
        if (!words.length) throw new Error(t('tool.buscar.falta'));
        const r = regionId(input.region);
        if (regionOculta(r)) throw new Error(t('tool.spoiler.region'));
        const c = catId(input.categoria);
        const hits = [];
        let otros = 0;
        for (const it of catalog.items) {
          if (r && !catalog.inRegion(it, r)) continue;
          if (c && it.cat !== c) continue;
          if (!visible(it)) continue;
          if (!words.every((w) => it._q.includes(w))) continue;
          if (!sigue(it)) { otros++; continue; }
          hits.push(it);
        }
        // Exact name match first.
        const q = plain(input.texto);
        hits.sort((a, b) => (plain(b.nombre_en) === q) - (plain(a.nombre_en) === q));
        return { total: hits.length, resultados: hits.slice(0, MAX.buscar).map(resumen), ...fuera(otros) };
      },
    },
    {
      name: 'pendientes_cerca',
      description: t('tool.cerca'),
      inputSchema: {
        type: 'object',
        properties: {
          region: { type: 'string', description: t('tool.cerca.region') },
          campamento: { type: 'string', description: t('tool.cerca.campamento') },
          x: { type: 'number' },
          y: { type: 'number' },
          categorias: { type: 'array', items: { type: 'string' }, description: t('tool.cerca.categorias') },
        },
        required: ['region'],
      },
      execute(input) {
        const r = regionId(input?.region);
        if (regionOculta(r)) throw new Error(t('tool.spoiler.region'));
        if (!r) throw new Error(t('tool.cerca.desconocida', { region: input?.region, regiones: catalog.regiones.filter((x) => !regionOculta(x.id)).map((x) => x.nombre).join(', ') }));
        let origen = null;
        let desde;
        const camp = findCamp(input.campamento, r);
        if (camp) {
          origen = effectivePos(camp, overrides(), catalog);
          desde = t('tool.cerca.desde', { camp: camp.nombre_en });
          if (!origen) throw new Error(t('tool.cerca.sinpunto', { camp: camp.nombre_en }));
        } else if (typeof input.x === 'number' && typeof input.y === 'number') {
          origen = { x: input.x, y: input.y };
          const n = nearestCamp(catalog, r, origen, overrides());
          desde = t('tool.cerca.punto', { x: Math.round(input.x), y: Math.round(input.y) }) + (n ? t('tool.cerca.cercade', { camp: n.c.nombre_en }) : '');
        } else if (input.campamento) {
          throw new Error(t('tool.cerca.nocamp', { camp: input.campamento, region: catalog.REG.get(r).nombre }));
        } else {
          throw new Error(t('tool.cerca.falta'));
        }
        const pedidas = (input.categorias || []).map(catId).filter(Boolean);
        const cats = pedidas.filter((c) => sigue(c));
        if (pedidas.length && !cats.length) throw new Error(t('tool.fuera.cats', { nombre: progress.seguimiento.nombre }));
        const res = nearby(catalog, progress, { region: r, origen, categorias: cats, visible: (it) => visible(it) && sigue(it), overrides: overrides(), limite: MAX.cerca });
        return {
          desde,
          total_pendientes_con_punto: res.total,
          items: res.items.map(({ it, d, dir, pos }) => ({
            id: it.id, nombre: nombre(it), categoria: catalog.CAT.get(it.cat).singular,
            distancia: distanceLabel(d), direccion: directionLabel(dir),
            como: pos.lugar ? [t('tool.cerca.pesca', { lugar: catalog.LUGAR.get(pos.lugar).nombre, carnada: it.carnada })] : (it.pasos || []).slice(0, 2),
            ...(it.requisitos?.mision ? { requisitos: it.requisitos } : {}),
            ...(viaVariante(pos) ? { punto: viaVariante(pos) } : {}),
            verificado: !!it.verificado,
          })),
        };
      },
    },
    {
      name: 'progreso',
      description: t('tool.progreso'),
      inputSchema: { type: 'object', properties: { region: { type: 'string', description: t('tool.progreso.region') } } },
      execute(input) {
        const r = regionId(input?.region);
        if (regionOculta(r)) throw new Error(t('tool.spoiler.region'));
        // Only what the playthrough tracks (if it chose).
        const items = catalog.items.filter((it) => visible(it) && progress.sigue(it) && (!r || catalog.inRegion(it, r)));
        const conteos = {};
        for (const c of catalog.categorias) {
          const arr = items.filter((i) => i.cat === c.id);
          if (!arr.length) continue;
          conteos[c.nombre] = `${progress.counts(arr).done}/${arr.length}`;
        }
        const prioritarias = ['traje', 'lata', 'campamento', 'beta-core', 'pez', 'lagrima', 'bone-wrench', 'mision', 'contrasena', 'foto', 'body-core'];
        const orden = (c) => { const i = prioritarias.indexOf(c); return i < 0 ? prioritarias.length : i; };
        const pendientes = items
          .filter((i) => (progress.seguidas || prioritarias.includes(i.cat)) && !progress.isDone(i.id) && progress.saleAhora(i))
          .sort((a, b) => orden(a.cat) - orden(b.cat))
          .slice(0, MAX.pendientes)
          .map((i) => ({ id: i.id, nombre: nombre(i), categoria: catalog.CAT.get(i.cat).singular, region: catalog.REG.get(i.region)?.nombre || t('region.general') }));
        return {
          perfil: profileName(progress.active),
          partida: progress.active.partida,
          sigue: progress.seguimiento.nombre + (progress.seguidas ? ` (${nombresCats(progress.seguidas, catalog)})` : ''),
          region: r ? catalog.REG.get(r).nombre : t('tool.todas'),
          conteos,
          pendientes_prioritarios: pendientes,
        };
      },
    },
    {
      name: 'marcar',
      description: t('tool.marcar'),
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      async execute(input) {
        return cambiar(input, true);
      },
    },
    {
      name: 'desmarcar',
      description: t('tool.desmarcar'),
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      async execute(input) {
        return cambiar(input, false);
      },
    },
    {
      name: 'mostrar_en_mapa',
      description: t('tool.mapa'),
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      execute(input) {
        const todos = (input?.ids || []).map((x) => catalog.resolve(x)).filter(existe);
        const ids = todos.filter((id) => sigue(catalog.BY_ID.get(id)));
        if (!ids.length) throw new Error(todos.length ? t('tool.fuera.mapa', { nombre: progress.seguimiento.nombre }) : t('tool.ids'));
        const sinPunto = ids.filter((id) => !effectivePos(catalog.BY_ID.get(id), overrides(), catalog));
        const r = ctx.show(ids);
        return { ...r, sin_punto: sinPunto };
      },
    },
  ]);

  /**
   * Spoiler-free mode over everything Claude reads: descriptions, results and errors go through the same filter
   * as the screen (▒▒▒, "Region 3"). IDs and source links stay as they are: they're keys, not text to read.
   */
  function tapada(tools) {
    if (!ctx.tapar) return tools;
    const S = ctx.tapar;
    const CLAVES = new Set(['id', 'ids', 'fuentes', 'sin_punto', 'desconocidos']);
    const tapar = (v, k) => {
      if (CLAVES.has(k)) return v;
      if (typeof v === 'string') return S(v);
      if (Array.isArray(v)) return v.map((x) => tapar(x, k));
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, tapar(x, kk)]));
      return v;
    };
    const error = (e) => new Error(S(e?.message || String(e)));
    return tools.map((tool) => ({
      ...tool,
      description: S(tool.description),
      inputSchema: tapar(tool.inputSchema),
      execute(input) {
        let r;
        try { r = tool.execute(input); } catch (e) { throw error(e); }
        if (r && typeof r.then === 'function') return r.then((x) => tapar(x), (e) => { throw error(e); });
        return tapar(r);
      },
    }));
  }

  async function cambiar(input, value) {
    const raw = Array.isArray(input?.ids) ? input.ids.slice(0, 50) : [];
    const ids = [];
    const desconocidos = [];
    const otros = []; // not in the tracking profile: not changed
    for (const x of raw) {
      const id = catalog.resolve(String(x));
      if (!existe(id)) { desconocidos.push(String(x)); continue; } // hidden by spoiler-free mode: as if it didn't exist
      if (id && sigue(catalog.BY_ID.get(id))) ids.push(id); else if (id) otros.push(nombre(catalog.BY_ID.get(id))); else desconocidos.push(String(x));
    }
    if (!ids.length && otros.length) throw new Error(t('tool.fuera.marcar', { nombres: otros.join(', '), nombre: progress.seguimiento.nombre }));
    if (!ids.length) throw new Error(`${t('tool.ids')} ${desconocidos.join(', ')}`);
    const ok = await ctx.confirm(ids, value);
    if (!ok) return { ok: false, motivo: t('tool.noconfirmo'), desconocidos };
    const r = progress.setMany(ids, value);
    return { ok: true, cambiados: r.cambiados.map((id) => nombre(catalog.BY_ID.get(id))), ya_estaban: ids.length - r.cambiados.length, desconocidos, ...(otros.length ? { fuera_del_perfil: otros } : {}) };
  }
}
