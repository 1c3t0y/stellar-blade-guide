// Text for "Llevar a Claude" (Take it to Claude): the playthrough, where the player is, what's missing nearby
// with its IDs, a progress summary and their question. Kept under ~14,000 characters.
import { nearby, distanceLabel, nearestCamp } from './nearby.js';
import { displayName } from './catalog.js';

export const MAX_CHARS = 14000;
export const CLAUDE_URL = 'https://claude.ai/new';

function nombre(it) {
  const { en, es } = displayName(it);
  if (it.cat === 'trofeo') return it.nombre_es;
  return es ? `${en} (${es})` : en;
}

const PARTIDA = { ng: 'primera partida', ngp: 'NG+', ngpp: 'NG++', ng3: 'NG+++' };

/**
 * @param {object} o
 * @param {any} o.catalog
 * @param {any} o.progress
 * @param {string} [o.region]
 * @param {{x:number,y:number}} [o.origen]
 * @param {string} [o.campamento]
 * @param {string} [o.pregunta]
 * @param {(it:any)=>boolean} [o.visible]
 * @param {object} [o.overrides]
 */
export function buildHandoffText(o) {
  const { catalog, progress } = o;
  const visible = o.visible || (() => true);
  const reg = o.region ? catalog.REG.get(o.region) : null;
  const lines = [];
  lines.push('Hola, Claude. Uso la "Guía 100% Stellar Blade" (guía de fans, no oficial) y quiero que me ayudes a seguir hacia el 100%.');
  lines.push('');
  lines.push('## Mi partida');
  lines.push(`- Perfil: ${progress.active.nombre} (${PARTIDA[progress.active.partida] || progress.active.partida})`);
  if (reg) lines.push(`- Región: ${reg.nombre}`);
  let res = null;
  if (reg && (o.origen || o.campamento)) {
    try {
      res = nearby(catalog, progress, { region: reg.id, origen: o.origen, campamento: o.campamento, visible, overrides: o.overrides, limite: 25 });
    } catch { res = null; }
    if (o.campamento) {
      const c = catalog.BY_ID.get(o.campamento);
      lines.push(`- Dónde estoy: en el campamento ${c ? c.nombre_en : o.campamento}`);
    } else if (o.origen) {
      const n = nearestCamp(catalog, reg.id, o.origen, o.overrides);
      lines.push(`- Dónde estoy: punto ${o.origen.x},${o.origen.y} del esquema de la guía (cuadrícula 1000x1000, norte arriba)${n ? `, cerca del campamento ${n.c.nombre_en}` : ''}`);
    }
  }
  lines.push('');
  if (res && res.items.length) {
    lines.push(`## Lo que me falta cerca (${res.total} con punto en esta región; los más cercanos primero)`);
    for (const { it, d, dir } of res.items) {
      const cat = catalog.CAT.get(it.cat).singular;
      lines.push(`- ${it.id} · ${nombre(it)} · ${cat} · ${distanceLabel(d)}${dir !== 'aquí' ? `, al ${dir}` : ''}${it.verificado ? '' : ' · sin verificar'}`);
    }
    lines.push('');
  }
  lines.push('## Resumen de mi progreso (perfil activo)');
  const items = catalog.items.filter(visible);
  for (const c of catalog.categorias) {
    const arr = items.filter((i) => i.cat === c.id);
    if (!arr.length) continue;
    const n = progress.counts(arr);
    lines.push(`- ${c.nombre}: ${n.done}/${n.total}`);
  }
  if (reg) {
    const prio = ['traje', 'lata', 'campamento', 'beta-core', 'pez', 'lagrima', 'contrasena', 'foto'];
    const pend = items.filter((i) => catalog.inRegion(i, reg.id) && prio.includes(i.cat) && !progress.isDone(i.id))
      .sort((a, b) => prio.indexOf(a.cat) - prio.indexOf(b.cat)).slice(0, 30);
    if (pend.length) {
      lines.push('');
      lines.push(`## Pendientes prioritarios en ${reg.nombre}`);
      for (const it of pend) lines.push(`- ${it.id} · ${nombre(it)} · ${catalog.CAT.get(it.cat).singular}`);
    }
  }
  lines.push('');
  lines.push('## Mi pregunta');
  lines.push((o.pregunta || '').trim() || '¿Qué sigue desde donde estoy?');
  lines.push('');
  lines.push('## Cómo quiero que me respondas');
  lines.push('- En español, claro y en pasos. Los nombres de objetos, lugares y campamentos en inglés, como en el juego.');
  lines.push('- Empieza por lo pendiente más cercano y revisa todo lo de la zona antes de mandarme a otra.');
  lines.push('- Dame una referencia visual (mapa interactivo o imagen) y avísame de puntos de no retorno, variantes NG+ y conflictos con la barra de Lily.');
  lines.push('- Si las fuentes no coinciden, dímelo. Usa los IDs de la lista cuando hables de un objeto, para que pueda marcarlo en la guía.');
  let text = lines.join('\n');

  // If it fits, add the IDs already marked (guide format) so Claude doesn't ask about what's already done.
  const ids = Object.keys(progress.active.checked);
  if (ids.length) {
    const head = '\n\n## IDs que ya tengo marcados en este perfil\n';
    const room = MAX_CHARS - text.length - head.length - 40;
    if (room > 200) {
      let list = '';
      let n = 0;
      for (const id of ids) {
        if (list.length + id.length + 2 > room) break;
        list += (n ? ', ' : '') + id;
        n++;
      }
      text += head + list + (n < ids.length ? ` … (y ${ids.length - n} más)` : '');
    }
  }
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS - 1) + '…';
  return text;
}

/** Claude URL with the text prefilled. If it would be too long, leaves a short note: the text is in the clipboard. */
export function claudeUrl(text, maxUrl = 12000) {
  const full = `${CLAUDE_URL}?q=${encodeURIComponent(text)}`;
  if (full.length <= maxUrl) return { url: full, completo: true };
  const nota = 'Pega aquí (Ctrl+V o mantener presionado → Pegar) el texto que copié desde la Guía 100% Stellar Blade.';
  return { url: `${CLAUDE_URL}?q=${encodeURIComponent(nota)}`, completo: false };
}
