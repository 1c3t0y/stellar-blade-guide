// Outfit chains. A chest, shop or quest gives a base outfit; one playthrough later, its NG+ variant; one more, its
// NG++ one (data: `variante_de`). The game's rules, as the sources tell them:
//  - only one outfit of a chain per playthrough;
//  - a variant only shows if the outfit before it is from an earlier playthrough: if you didn't take it, the
//    chest gives the earlier one again, and the variant slips to the next playthrough;
//  - and only from the playthrough type it asks for (NG+, NG++).
// "Earlier playthrough" means a profile above the active one in the list, as with the progress that carries over.
import { availableIn } from './catalog.js';

const NIVEL_PARTIDA = { ng: 1, ngp: 2, ngpp: 3, ng3: 4 };
const NIVEL_REQ = { cualquiera: 1, primera: 1, ngp: 2, ngpp: 3, ng3: 4 };
const nivel = (it) => NIVEL_REQ[it.requisitos?.partida || 'cualquiera'] || 1;
const memo = new WeakMap();

/** The chain an item belongs to, from the base, or null if it isn't in one. */
export function cadena(catalog, it) {
  let m = memo.get(catalog);
  if (!m) {
    m = new Map();
    const hijo = new Map();
    for (const x of catalog.items) if (x.variante_de) hijo.set(x.variante_de, x);
    for (const x of catalog.items) {
      if (x.variante_de || !hijo.has(x.id)) continue; // a chain starts at an outfit that has a variant and is none
      const c = [x];
      while (hijo.has(c[c.length - 1].id)) c.push(hijo.get(c[c.length - 1].id));
      for (const y of c) m.set(y.id, c);
    }
    memo.set(catalog, m);
  }
  return m.get(it.id) || null;
}

/**
 * What an item is in the active playthrough:
 *  - 'hecho': already marked (here, or carried over from an earlier playthrough);
 *  - 'ahora': it can be taken in this playthrough;
 *  - 'usado': its chest already gave another outfit in this playthrough (`otro`);
 *  - 'antes': that chest first gives another outfit of the chain (`otro`);
 *  - 'partida': not in this type of playthrough (`desde`: 'ngp', 'ngpp'…).
 * @param {import('./progress.js').Progress} progress
 */
export function enPartida(progress, it) {
  if (progress.isDone(it.id)) return { estado: 'hecho' };
  const act = progress.active;
  const c = cadena(progress.catalog, it);
  if (!c) return availableIn(it, act.partida) ? { estado: 'ahora' } : { estado: 'partida', desde: it.requisitos?.partida };
  const usado = c.find((x) => act.checked[x.id]);
  if (usado) return { estado: 'usado', otro: usado };
  const ai = progress.indexOf(act.id);
  const deAntes = (x) => progress.perfiles.some((p, i) => i < ai && p.checked[x.id]);
  const P = NIVEL_PARTIDA[act.partida] || 1;
  const sigue = c.find((x) => !deAntes(x)); // the first one the chest still has to give
  // If not even that one is in this type of playthrough (an NG+-only chest in a first one), say from when.
  if (sigue && sigue !== it) return nivel(sigue) <= P ? { estado: 'antes', otro: sigue } : { estado: 'partida', desde: it.requisitos?.partida };
  return nivel(it) <= P ? { estado: 'ahora' } : { estado: 'partida', desde: it.requisitos?.partida };
}

/**
 * Chain outfits marked in the active playthrough that may come from an earlier one. Only asked when the active
 * playthrough is at the top of the list and isn't a first one (a whole history imported into one NG+, say): the
 * outfit is of an earlier type and has a variant after it, so marking it here hides that variant. `seguro`: the
 * variant is marked here too, so the outfit can only come from an earlier playthrough.
 * @returns {{ it: any, seguro: boolean }[]}
 */
export function marcasDeAntes(progress) {
  const act = progress.active;
  if (progress.indexOf(act.id) !== 0 || act.partida === 'ng') return [];
  const P = NIVEL_PARTIDA[act.partida] || 1;
  const out = [];
  for (const id of Object.keys(act.checked)) {
    const it = progress.catalog.BY_ID.get(id);
    const c = it?.cat === 'traje' ? cadena(progress.catalog, it) : null;
    if (!c) continue;
    const i = c.indexOf(it);
    if (i === c.length - 1 || nivel(it) >= P) continue;
    out.push({ it, seguro: !!act.checked[c[i + 1].id] });
  }
  return out.sort((a, b) => (b.seguro - a.seguro) || a.it.nombre.localeCompare(b.it.nombre));
}
