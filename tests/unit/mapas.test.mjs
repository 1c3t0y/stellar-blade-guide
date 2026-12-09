import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadCatalog } from './helpers.mjs';

// Regions whose schematic follows the in-game map's outline: every point has to fall on the map, not outside it.
const catalog = loadCatalog();
const specs = fs.readdirSync('maps/spec').map((f) => JSON.parse(fs.readFileSync('maps/spec/' + f, 'utf8'))).filter((s) => s.contorno);

const inRing = (p, r) => {
  let dentro = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > p.y) !== (yj > p.y) && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
};
// Even-odd, like the SVG: inside an outline and not in one of its holes.
const enMapa = (p, spec) => spec.contorno.flatMap((c) => [c.puntos, ...(c.huecos || [])]).filter((r) => inRing(p, r)).length % 2 === 1;

test('Great Desert, Wasteland and Xion follow the in-game outline, with their map area', () => {
  assert.deepEqual(specs.map((s) => s.region).sort(), ['great-desert', 'wasteland', 'xion']);
  for (const s of specs) {
    const a = s.area;
    assert.ok(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= 1000 && a.y1 <= 1000 && a.x1 - a.x0 > 500 && a.y1 - a.y0 > 500, s.region);
  }
});

test('every point of those regions is on the map, not outside its outline', () => {
  for (const s of specs) {
    const fuera = catalog.items.filter((i) => i.region === s.region && i.pos && !enMapa(i.pos, s)).map((i) => i.id);
    assert.deepEqual(fuera, [], s.region);
    const refs = (s.referencias || []).filter((r) => !enMapa(r, s)).map((r) => r.en);
    assert.deepEqual(refs, [], s.region + ' references');
  }
});
