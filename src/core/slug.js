// Esquema de IDs del CONTEXTO: minúsculas, sin acentos (NFD), todo lo que no sea [a-z0-9] se vuelve "-",
// sin guiones al inicio ni al final.
export function slug(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Normaliza texto para búsquedas: sin acentos, minúsculas, apóstrofes unificados.
export function plain(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'");
}
