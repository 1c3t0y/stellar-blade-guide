// Text for "Llevar a Claude" (Take it to Claude): the playthrough, where the player is, what's missing nearby
// with its IDs, a progress summary and their question. Kept under ~14,000 characters.
import { nearby, distanceLabel, directionLabel, nearestCamp } from './nearby.js';
import { fullName } from './catalog.js';
import { PARTIDAS, profileName } from './progress.js';
import { nombresCats } from './seguimiento.js';
import { t } from '../i18n/index.js';

export const MAX_CHARS = 14000;
export const CLAUDE_URL = 'https://claude.ai/new';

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
 * @param {string} [o.sinSpoilers]  spoiler-free mode: the regions the player has reached (Claude is told not to go past them)
 * @param {(s:string)=>string} [o.tapar]  hides names past that limit, as the screen does
 */
export function buildHandoffText(o) {
  const { catalog, progress } = o;
  // Only what the playthrough tracks (if it chose): nearby, summary and pending items.
  const existe = (it) => (o.visible ? o.visible(it) : true);
  const visible = (it) => existe(it) && progress.sigue(it);
  const S = o.tapar || ((s) => s);
  const reg = o.region ? catalog.REG.get(o.region) : null;
  const lines = [];
  lines.push(t('txt.hola'));
  lines.push('');
  lines.push(t('txt.partida'));
  lines.push(t('txt.perfil', { nombre: profileName(progress.active), tipo: profileName({ nombre: PARTIDAS[progress.active.partida] }) }));
  const seg = progress.seguimiento;
  if (seg.cats) lines.push('- ' + t('txt.seguir', { nombre: seg.nombre, lista: nombresCats(seg.cats, catalog) }));
  if (reg) lines.push(t('txt.region', { region: reg.nombre }));
  if (o.sinSpoilers) lines.push('- ' + t('txt.spoilers', { regiones: o.sinSpoilers }));
  let res = null;
  if (reg && (o.origen || o.campamento)) {
    try {
      res = nearby(catalog, progress, { region: reg.id, origen: o.origen, campamento: o.campamento, visible, overrides: o.overrides, limite: 25 });
    } catch { res = null; }
    if (o.campamento) {
      const c = catalog.BY_ID.get(o.campamento);
      lines.push(t('txt.encamp', { camp: c ? c.nombre_en : o.campamento }));
    } else if (o.origen) {
      const n = nearestCamp(catalog, reg.id, o.origen, o.overrides);
      lines.push(t('txt.enpunto', o.origen) + (n ? t('txt.cercade', { camp: n.c.nombre_en }) : ''));
    }
  }
  lines.push('');
  if (res && res.items.length) {
    lines.push(t('txt.cerca', { n: res.total }));
    for (const { it, d, dir, pos } of res.items) {
      const cat = catalog.CAT.get(it.cat).singular;
      const via = pos.viaVariante && catalog.BY_ID.get(pos.viaVariante);
      lines.push(`- ${it.id} · ${fullName(it)} · ${cat} · ${distanceLabel(d)}${dir !== 'aqui' ? `, ${directionLabel(dir)}` : ''}${via ? ` (${t('txt.viavariante', { nombre: via.nombre })})` : ''}${it.verificado ? '' : ' · ' + t('txt.sinverificar')}`);
    }
    lines.push('');
  }
  lines.push(t('txt.resumen'));
  const items = catalog.items.filter(visible);
  for (const c of catalog.categorias) {
    const arr = items.filter((i) => i.cat === c.id);
    if (!arr.length) continue;
    const n = progress.counts(arr);
    lines.push(`- ${c.nombre}: ${n.done}/${n.total}`);
  }
  if (reg) {
    const prio = ['traje', 'lata', 'campamento', 'beta-core', 'pez', 'lagrima', 'contrasena', 'foto'];
    const orden = (c) => { const i = prio.indexOf(c); return i < 0 ? prio.length : i; };
    const pend = items.filter((i) => catalog.inRegion(i, reg.id) && (progress.seguidas || prio.includes(i.cat)) && !progress.isDone(i.id) && progress.saleAhora(i))
      .sort((a, b) => orden(a.cat) - orden(b.cat)).slice(0, 30);
    if (pend.length) {
      lines.push('');
      lines.push(t('txt.pendientes', { region: reg.nombre }));
      for (const it of pend) lines.push(`- ${it.id} · ${fullName(it)} · ${catalog.CAT.get(it.cat).singular}`);
    }
  }
  lines.push('');
  // Everything the guide wrote goes through the spoiler filter; the player's question stays as they wrote it.
  const cola = [t('txt.pregunta'), (o.pregunta || '').trim() || t('txt.quesigue'), '', t('txt.como')];
  for (let i = 1; i <= 4; i++) cola.push(t('txt.como.' + i));
  let text = S(lines.join('\n')) + '\n' + cola.join('\n');

  // If it fits, add the IDs already marked (guide format) so Claude doesn't ask about what's already done.
  // Only those the player can see: in spoiler-free mode an ID can give away a later place.
  const ids = Object.keys(progress.active.checked).filter((id) => { const it = catalog.BY_ID.get(id); return !it || existe(it); });
  if (ids.length) {
    const head = `\n\n${t('txt.ids')}\n`;
    const room = MAX_CHARS - text.length - head.length - 40;
    if (room > 200) {
      let list = '';
      let n = 0;
      for (const id of ids) {
        if (list.length + id.length + 2 > room) break;
        list += (n ? ', ' : '') + id;
        n++;
      }
      text += head + list + (n < ids.length ? t('txt.ymas', { n: ids.length - n }) : '');
    }
  }
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS - 1) + '…';
  return text;
}

/** Claude URL with the text prefilled. If it would be too long, leaves a short note: the text is in the clipboard. */
export function claudeUrl(text, maxUrl = 12000) {
  const full = `${CLAUDE_URL}?q=${encodeURIComponent(text)}`;
  if (full.length <= maxUrl) return { url: full, completo: true };
  return { url: `${CLAUDE_URL}?q=${encodeURIComponent(t('txt.nota'))}`, completo: false };
}
