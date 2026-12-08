// Interface language. Pure: it depends on neither Vite nor the DOM, so the core modules and the tests use it too.
import es from './es.js';
import en from './en.js';

const STRINGS = { es, en };
export const LANGS = Object.keys(STRINGS);
let current = 'es';

export function lang() { return current; }
export function setLang(l) { current = LANGS.includes(l) ? l : 'es'; }

/** Interface string with {variable} replacement. */
export function t(key, vars) {
  let s = STRINGS[current][key] ?? es[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}
