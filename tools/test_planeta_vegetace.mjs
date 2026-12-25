// Nezávislé na WebGL i síti. Spouští se přes node --test tools/test_planeta_vegetace.mjs.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { strom, podStromy } from '../assets/planeta/vegetace.js';
import { PORADI_STROMU } from '../assets/planeta/patro-lesa.js';
import { povrch } from '../assets/planeta/prostor.js';

function over(geo) {
  const { position, normal, color, uv } = geo.attributes;
  for (const a of [position, normal, color, uv]) {
    assert.equal(a.count, position.count);
    assert.ok(a.array.every(Number.isFinite));
  }
  assert.ok(uv.array.every(v => v >= 0 && v <= 1));
  assert.ok(color.array.every(v => v >= 0));
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-5);
  }
  if (geo.index) {
    assert.equal(geo.index.count % 3, 0);
    assert.ok(geo.index.array.every(v => v < position.count));
  }
}

test('Koruny i palmové listy sdílejí atlas a mají levnější vzdálenou variantu', () => {
  for (const druh of ['prales', 'ovocny', 'listnac', 'briza', 'akacie', 'oliva', 'ker', 'borovice', 'smrk', 'cypris', 'palma', 'baobab']) {
    const oblast = { stromy: [druh] };
    const blizko = strom(0, true, oblast);
    const daleko = strom(0, false, oblast);
    const znovu = strom(0, true, oblast);
    for (const g of [blizko, daleko]) over(g);
    assert.deepEqual(blizko.attributes.position.array, znovu.attributes.position.array);
    assert.ok(blizko.index.count <= 190 * 3);
    assert.ok(daleko.index.count <= 40 * 3);
    assert.ok(daleko.index.count < blizko.index.count);
    assert.ok(blizko.attributes.uv.array.some(v => v < .1 || v > .9));
    for (const g of [blizko, daleko, znovu]) g.dispose();
  }
});

test('Na všechny kmeny stačí jeden kontaktní stín a leží těsně nad zemí', () => {
  const data = { oblast: { stromy: ['prales', 'palma'], pas: 'tropy' },
    size: 3, step: 20, heights: [1,2,3, 2,3,4, 3,4,5] };
  const relief = povrch(data);
  const skupina = new T.Group();
  const stiny = podStromy(data);
  stiny.pridej(skupina, []);
  assert.equal(skupina.children.length, 0);
  stiny.pridej(skupina, [-5,3,-4,1,0,0,.4, 6,3,3,1,0,1,.6]);
  assert.equal(skupina.children.length, 1);
  const { geometry, material, renderOrder } = skupina.children[0];
  const p = geometry.attributes.position;
  assert.equal(p.count, 18);
  for (let i = 0; i < p.count; i++) {
    const vyska = p.getY(i) - relief(p.getX(i), p.getZ(i));
    assert.ok(vyska > 0 && vyska < .1);
  }
  // Mísí se s barvou země, ale kreslí se před stromy. Kmen by jinak měl u paty tmavý pruh.
  assert.ok(material.blending === T.CustomBlending && !material.transparent && !material.depthWrite);
  assert.ok(renderOrder > 0 && renderOrder < PORADI_STROMU);
  let uvolneno = 0;
  material.addEventListener('dispose', () => uvolneno++);
  geometry.dispose();
  stiny.zrus();
  assert.equal(uvolneno, 1);
});
