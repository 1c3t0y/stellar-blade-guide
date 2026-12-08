// Herramientas del asistente "Pregúntale a la guía". Son funciones de la página que el modelo puede
// llamar a través de `sample(..., { tools })`. Devuelven datos pequeños (o lanzan error) y nunca HTML.
import { plain } from './slug.js';
import { nearby, effectivePos, distanceLabel, nearestCamp } from './nearby.js';
import { displayName } from './catalog.js';

const MAX = { buscar: 8, cerca: 12, pendientes: 20 };

function nombre(it) {
  const { en, es } = displayName(it);
  if (it.cat === 'trofeo') return `${it.nombre_es} (${it.nombre_en})`;
  return es ? `${en} (${es})` : en;
}

/**
 * @param {object} ctx
 * @param {any} ctx.catalog
 * @param {any} ctx.progress
 * @param {() => Record<string,{x:number,y:number}>} [ctx.overrides]
 * @param {(it:any) => boolean} [ctx.visible]
 * @param {(ids:string[], value:boolean) => Promise<boolean>} ctx.confirm  pide confirmación al jugador
 * @param {(ids:string[]) => {mostrados:number, region?:string}} ctx.show  centra el mapa
 */
export function createTools(ctx) {
  const { catalog, progress } = ctx;
  const overrides = () => (ctx.overrides ? ctx.overrides() : {});
  const visible = (it) => (ctx.visible ? ctx.visible(it) : true);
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
  const resumen = (it) => {
    const st = progress.status(it.id);
    const camp = it.campamento ? catalog.BY_ID.get(it.campamento) : null;
    const out = {
      id: it.id,
      nombre: nombre(it),
      categoria: catalog.CAT.get(it.cat).singular,
      region: catalog.REG.get(it.region)?.nombre || 'General',
      estado: st.done ? 'conseguido' : 'pendiente',
      como: (it.pasos || []).slice(0, 3),
      verificado: !!it.verificado,
      en_mapa: !!effectivePos(it, overrides(), catalog),
    };
    if (camp) out.campamento = camp.nombre_en;
    if (it.requisitos && Object.keys(it.requisitos).length) out.requisitos = it.requisitos;
    if (it.carnada) out.carnada = it.carnada;
    if (it.lugares) {
      out.lugares = it.lugares.map((l) => ({ l: catalog.LUGAR.get(l.id), guias: l.fuentes.length }))
        .filter(({ l }) => visible({ region: l.region })).map(({ l, guias }) => ({ lugar: l.nombre_es, guias }));
    }
    if (it.contrasena) out.contrasena = it.contrasena;
    if (it.premio) out.premio = it.premio;
    if (it.codigo) out.codigo = it.codigo;
    if (it.discrepancia) out.discrepancia = it.discrepancia;
    if (it.lily) out.sube_lily = true;
    out.fuentes = (it.fuentes || []).map((f) => catalog.FUENTE.get(f)?.url).filter(Boolean).slice(0, 3);
    return out;
  };

  return [
    {
      name: 'buscar',
      description: 'Busca objetos de la guía por nombre (inglés o español), código, contraseña o lugar. Devuelve ID, región, estado (conseguido/pendiente), cómo llegar, requisitos y fuentes. Úsala antes de marcar algo o para contestar dónde está una cosa.',
      inputSchema: {
        type: 'object',
        properties: {
          texto: { type: 'string', description: 'Lo que hay que buscar, por ejemplo "Black Wave", "Starwell", "Chapter of Trial".' },
          region: { type: 'string', description: 'Opcional: región (por ejemplo "Great Desert").' },
          categoria: { type: 'string', description: 'Opcional: categoría (traje, lata, campamento, beta-core, pez, lagrima, foto...).' },
        },
        required: ['texto'],
      },
      execute(input) {
        const words = plain(input?.texto || '').split(/\s+/).filter(Boolean);
        if (!words.length) throw new Error('Falta el texto a buscar.');
        const r = regionId(input.region);
        const c = catId(input.categoria);
        const hits = [];
        for (const it of catalog.items) {
          if (r && !catalog.inRegion(it, r)) continue;
          if (c && it.cat !== c) continue;
          if (!visible(it)) continue;
          if (!words.every((w) => it._q.includes(w))) continue;
          hits.push(it);
        }
        // Coincidencia exacta de nombre primero.
        const q = plain(input.texto);
        hits.sort((a, b) => (plain(b.nombre_en) === q) - (plain(a.nombre_en) === q));
        return { total: hits.length, resultados: hits.slice(0, MAX.buscar).map(resumen) };
      },
    },
    {
      name: 'pendientes_cerca',
      description: 'Lo que le falta al jugador cerca de un punto, ordenado por distancia. Pasa la región y un campamento (nombre o ID), o un punto x,y del esquema (0-1000, norte arriba). Úsala cuando el jugador diga dónde está o pregunte "¿qué sigue?".',
      inputSchema: {
        type: 'object',
        properties: {
          region: { type: 'string', description: 'Región, por ejemplo "Great Desert".' },
          campamento: { type: 'string', description: 'Nombre o ID del campamento donde está el jugador.' },
          x: { type: 'number' },
          y: { type: 'number' },
          categorias: { type: 'array', items: { type: 'string' }, description: 'Opcional: solo estas categorías.' },
        },
        required: ['region'],
      },
      execute(input) {
        const r = regionId(input?.region);
        if (!r) throw new Error(`Región desconocida: ${input?.region}. Regiones: ${catalog.regiones.map((x) => x.nombre).join(', ')}.`);
        let origen = null;
        let desde;
        const camp = findCamp(input.campamento, r);
        if (camp) {
          origen = effectivePos(camp, overrides(), catalog);
          desde = `campamento ${camp.nombre_en}`;
          if (!origen) throw new Error(`El campamento ${camp.nombre_en} no tiene punto en el mapa de la guía.`);
        } else if (typeof input.x === 'number' && typeof input.y === 'number') {
          origen = { x: input.x, y: input.y };
          const n = nearestCamp(catalog, r, origen, overrides());
          desde = n ? `punto ${Math.round(input.x)},${Math.round(input.y)} (cerca de ${n.c.nombre_en})` : `punto ${input.x},${input.y}`;
        } else if (input.campamento) {
          throw new Error(`No encontré el campamento "${input.campamento}" en ${catalog.REG.get(r).nombre}.`);
        } else {
          throw new Error('Falta dónde está el jugador: un campamento o un punto x,y.');
        }
        const cats = (input.categorias || []).map(catId).filter(Boolean);
        const res = nearby(catalog, progress, { region: r, origen, categorias: cats, visible, overrides: overrides(), limite: MAX.cerca });
        return {
          desde,
          total_pendientes_con_punto: res.total,
          items: res.items.map(({ it, d, dir, pos }) => ({
            id: it.id, nombre: nombre(it), categoria: catalog.CAT.get(it.cat).singular,
            distancia: distanceLabel(d), direccion: dir,
            como: pos.lugar ? [`Pesca en: ${catalog.LUGAR.get(pos.lugar).nombre_es}, con ${it.carnada}.`] : (it.pasos || []).slice(0, 2),
            ...(it.requisitos?.mision ? { requisitos: it.requisitos } : {}),
            verificado: !!it.verificado,
          })),
        };
      },
    },
    {
      name: 'progreso',
      description: 'Conteos de lo conseguido por categoría (de toda la partida activa o de una región) y una lista de pendientes prioritarios. Úsala antes de responder para no preguntarle al jugador lo que ya está guardado.',
      inputSchema: { type: 'object', properties: { region: { type: 'string', description: 'Opcional: una región.' } } },
      execute(input) {
        const r = regionId(input?.region);
        const items = catalog.items.filter((it) => visible(it) && (!r || catalog.inRegion(it, r)));
        const conteos = {};
        for (const c of catalog.categorias) {
          const arr = items.filter((i) => i.cat === c.id);
          if (!arr.length) continue;
          conteos[c.nombre] = `${progress.counts(arr).done}/${arr.length}`;
        }
        const prioritarias = ['traje', 'lata', 'campamento', 'beta-core', 'pez', 'lagrima', 'bone-wrench', 'mision', 'contrasena', 'foto', 'body-core'];
        const pendientes = items
          .filter((i) => prioritarias.includes(i.cat) && !progress.isDone(i.id))
          .sort((a, b) => prioritarias.indexOf(a.cat) - prioritarias.indexOf(b.cat))
          .slice(0, MAX.pendientes)
          .map((i) => ({ id: i.id, nombre: nombre(i), categoria: catalog.CAT.get(i.cat).singular, region: catalog.REG.get(i.region)?.nombre || 'General' }));
        return {
          perfil: progress.active.nombre,
          partida: progress.active.partida,
          region: r ? catalog.REG.get(r).nombre : 'todas',
          conteos,
          pendientes_prioritarios: pendientes,
        };
      },
    },
    {
      name: 'marcar',
      description: 'Marca objetos como conseguidos en la partida activa. Pasa los IDs exactos (búscalos antes con "buscar"). La interfaz le pide confirmación al jugador antes de guardar.',
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      async execute(input) {
        return cambiar(input, true);
      },
    },
    {
      name: 'desmarcar',
      description: 'Quita la marca de conseguido a objetos de la partida activa (por ejemplo, si se marcó por error). La interfaz le pide confirmación al jugador.',
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      async execute(input) {
        return cambiar(input, false);
      },
    },
    {
      name: 'mostrar_en_mapa',
      description: 'Abre el mapa de la guía, lo centra y resalta esos objetos. Úsala en cada respuesta que mencione lugares concretos, para que el jugador vea el punto exacto.',
      inputSchema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string' } } }, required: ['ids'] },
      execute(input) {
        const ids = (input?.ids || []).map((x) => catalog.resolve(x)).filter(Boolean);
        if (!ids.length) throw new Error('Ninguno de esos IDs existe en la guía.');
        const sinPunto = ids.filter((id) => !effectivePos(catalog.BY_ID.get(id), overrides(), catalog));
        const r = ctx.show(ids);
        return { ...r, sin_punto: sinPunto };
      },
    },
  ];

  async function cambiar(input, value) {
    const raw = Array.isArray(input?.ids) ? input.ids.slice(0, 50) : [];
    const ids = [];
    const desconocidos = [];
    for (const x of raw) {
      const id = catalog.resolve(String(x));
      if (id) ids.push(id); else desconocidos.push(String(x));
    }
    if (!ids.length) throw new Error(`Ninguno de esos IDs existe en la guía: ${desconocidos.join(', ')}`);
    const ok = await ctx.confirm(ids, value);
    if (!ok) return { ok: false, motivo: 'El jugador no confirmó el cambio.', desconocidos };
    const r = progress.setMany(ids, value);
    return { ok: true, cambiados: r.cambiados.map((id) => nombre(catalog.BY_ID.get(id))), ya_estaban: ids.length - r.cambiados.length, desconocidos };
  }
}
