// Map pictograms, one per category: simple shapes drawn for this guide (not the game's icons).
// 16 x 16 grid, white on the category's color. Holes use the even-odd rule.

const P = {
  // a T-shirt
  traje: 'M5.5 2h5l3.5 2.5-1.8 2.6-1.7-1V14h-5V6.1l-1.7 1L2 4.5z',
  // a can with its lid
  lata: 'M4.5 3.5C4.5 2.2 11.5 2.2 11.5 3.5V13c0 1.3-7 1.3-7 0zM6 7h4v1.5H6z',
  // a tent with its door
  campamento: 'M8 1.5 15 14H1zM8 8.5 5.8 14h4.4z',
  // a cut gem
  'beta-core': 'M8 1.5l5.5 6.5L8 14.5 2.5 8zM8 5 5.5 8 8 11l2.5-3z',
  // a hexagon with a core
  'body-core': 'M8 1.5l5.6 3.2v6.6L8 14.5l-5.6-3.2V4.7zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  // a fish
  pez: 'M1.5 8C4 4 9 4 11.5 8 9 12 4 12 1.5 8zM11.5 8 15 4.8v6.4zM4.5 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  // a drop
  lagrima: 'M8 1.5c2.6 3.6 4.6 6 4.6 8.4a4.6 4.6 0 0 1-9.2 0C3.4 7.5 5.4 5.1 8 1.5z',
  // a wrench
  'bone-wrench': 'M11 1.5a3.6 3.6 0 0 0-3.4 4.8L1.8 12.1l2.1 2.1 5.8-5.8A3.6 3.6 0 0 0 14.5 5l-2 2-2.1-.5-.5-2.1 2-2a3.6 3.6 0 0 0-.9-.9z',
  // an exclamation mark
  mision: 'M6.6 1.5h2.8L9 10H7zM8 11.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  // a speech bubble
  peticion: 'M1.5 2.5h13v8.5H7.5L4 14.3V11H1.5zM4 5.2v1.4h8V5.2zM4 7.8v1.4h5.5V7.8z',
  // a padlock
  contrasena: 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2h1v7.5h-9V7zm2 0h3V5a1.5 1.5 0 0 0-3 0z',
  // a camera
  foto: 'M1.5 4.5h3.2l1.3-2h4l1.3 2h3.2V13h-13zM8 6.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z',
  // a spine
  exospina: 'M6.5 1h3v2.5h-3zM5 4.5h6v2H5zM6.5 7.5h3V9h-3zM5 10h6v2H5zM6.5 13h3v2h-3z',
  // a chip with pins
  'modulo-tumbler': 'M4 4h8v8H4zM6 6v4h4V6zM5 1.5h1.4V4H5zM9.6 1.5H11V4H9.6zM5 12h1.4v2.5H5zM9.6 12H11v2.5H9.6zM1.5 5H4v1.4H1.5zM1.5 9.6H4V11H1.5zM12 5h2.5v1.4H12zM12 9.6h2.5V11H12z',
  // a drone: body and four rotors
  'modulo-dron': 'M6.2 6.2h3.6v3.6H6.2zM4 1.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 1.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  // a sword
  nucleo: 'M13 1.5h1.5V3L7.6 9.9l1 1-1.2 1.2-1-1-2.3 2.3.5.5-1 1-2.1-2.1 1-1 .5.5 2.3-2.3-1-1L5.5 7.9l1 1z',
  // a shield
  equipo: 'M8 1.5l5.5 2v4.2c0 3.2-2.2 5.6-5.5 6.8-3.3-1.2-5.5-3.6-5.5-6.8V3.5z',
  // a page with a folded corner and lines
  documento: 'M3.5 1.5h6l3 3v10h-9zM5.5 7v1.3h5V7zM5.5 9.7V11h5V9.7z',
  // a USB stick
  'memory-stick': 'M5.8 1.5h4.4v3.5h1.3v9.5h-7V5h1.3zM7 2.8v1.2h.8V2.8zM8.2 2.8v1.2H9V2.8z',
  // a creature's head with two eyes
  naytiba: 'M8 2a5.5 5.5 0 0 1 5.5 5.5V14l-1.8-1.2L10 14l-2-1.2L6 14l-1.7-1.2L2.5 14V7.5A5.5 5.5 0 0 1 8 2zM5.8 6.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM10.2 6.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z',
  // a crate
  caja: 'M2 4.5 8 1.5l6 3v7L8 14.5l-6-3zM3.7 5.6v5l3.5 1.8v-5zM8 3.3 4.6 4.9 8 6.6l3.4-1.7z',
  // a skull
  jefe: 'M8 1.5a5.5 5.5 0 0 1 5.5 5.5c0 1.9-.9 3.1-2 3.6v3.4h-7v-3.4c-1.1-.5-2-1.7-2-3.6A5.5 5.5 0 0 1 8 1.5zM5.6 6.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM10.4 6.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z',
  // a cup
  trofeo: 'M4 1.5h8v3.2A4 4 0 0 1 9 8.6v2.4h2.2v2.5H4.8V11H7V8.6a4 4 0 0 1-3-3.9z',
  // a check mark, for what's already done
  hecho: 'M2 8.6l1.9-1.9 2.6 2.6L12.1 3.7 14 5.6l-7.5 7.5z',
};

/** The category's pictogram as SVG markup (fixed shapes: nothing from data or the player goes in). */
export function glyph(cat) {
  const d = P[cat] || 'M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z';
  return `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${d}"/></svg>`;
}
