// ID scheme: lowercase, no accents (NFD), anything outside [a-z0-9] becomes "-",
// with no leading or trailing hyphens.
export function slug(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Normalizes text for searching: no accents, lowercase, unified apostrophes.
export function plain(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'");
}
