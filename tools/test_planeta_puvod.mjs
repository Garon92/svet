// Bez sítě i WebGL. Spouští se přes node tools/test_planeta_puvod.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { mapaPuvodu } from '../assets/planeta/puvod.js';
import { meze } from '../assets/planeta/prostor.js';

const scena = new T.Scene();
const zem = { size: 3, step: 20, heights: [0, 0, 0, 0, 4, 0, 0, 0, 0] };
const presne = (x, y) => assert.ok(Math.abs(x - y) < 1e-4);

function over(data, uspora, kontrola) {
  const vrstva = mapaPuvodu(T, scena, data, uspora);
  assert.equal(scena.children.length, 1);
  const { children } = scena.children[0];
  assert.equal(children.length, 2);
  const [pole, tah] = children;
  assert.ok(pole.isMesh && tah.isLineSegments);
  const pozice = pole.geometry.attributes.position;
  assert.equal(tah.geometry.attributes.position, pozice);
  assert.equal(tah.material.color.getHex(), 0x24e4ce);
  assert.ok(pozice.array.every(Number.isFinite));
  assert.ok(pole.geometry.attributes.color.array.every(Number.isFinite));
  let uvolneno = 0;
  for (const { material, geometry } of children) {
    assert.ok(material.transparent && material.depthTest && !material.depthWrite);
    assert.ok(geometry.index.array.every((i) => i < pozice.count));
    for (const o of [geometry, material]) o.addEventListener('dispose', () => uvolneno++);
  }
  kontrola(pozice, pole.geometry.attributes.color, pole.geometry.index.array, tah.geometry.index.array);
  const paprsek = new T.Raycaster(new T.Vector3(1, 200, 1), new T.Vector3(0, -1, 0));
  assert.equal(paprsek.intersectObjects(scena.children).length, 0);
  vrstva.zrus();
  vrstva.zrus();
  assert.equal(scena.children.length, 0);
  assert.equal(uvolneno, 4);
  return pozice.count;
}

// Bez podkladů nesmí přibýt žádná vymyšlená čára.
mapaPuvodu(T, scena, zem, false).zrus();
assert.equal(scena.children.length, 0);

// Nekonvexní půdorys se známou výškou a uzavřený obdélník s odhadnutou střechou.
const domy = [
  { p: [[0, 0], [8, 0], [8, 3], [3, 3], [3, 7], [0, 7]], vyskaOSM: 10, y: 14 },
  { p: [[10, 0], [16, 0], [16, 6], [10, 6], [10, 0]], stit: true, x0: 10, x1: 16, z0: 0, z1: 6, y: 9 },
];
over({ ...zem, domy }, false, (p, barvy, trojuhelniky, cary) => {
  assert.equal(p.count, 11);
  assert.equal(trojuhelniky.length, 8 * 3);
  assert.deepEqual([...cary], [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0, 6, 7, 7, 8, 8, 9, 9, 6]);
  for (let i = 0; i < p.count; i++) {
    const barva = new T.Color().fromBufferAttribute(barvy, i);
    assert.equal(barva.getHex(), i < 6 ? 0x24e4ce : 0xffad43);
    assert.ok(barvy.getW(i) > 0 && barvy.getW(i) < 1);
    presne(p.getY(i), .075 + (i < 6 ? 14 : i === 10 ? 10.4 : 9));
  }
  presne(p.getX(10), 13);
  presne(p.getZ(10), 3);
});
assert.equal(domy[1].p.length, 5, 'Původní půdorys musí zůstat nedotčený');

const cesty = { ...zem, trasy: [{ p: [[-14, 0], [-14, 0], [0, 0], [0, 14]], w: 4 }] };
function osa(p, barvy, trojuhelniky, cary) {
  assert.equal(trojuhelniky.length, 6 * cary.length);
  const zacatek = cary[0], konec = cary[cary.length - 1];
  presne(p.getX(zacatek), -14);
  presne(p.getZ(konec), 14);
  for (const i of cary) {
    const x = p.getX(i), z = p.getZ(i);
    assert.ok(x === 0 || z === 0);
    assert.ok(p.getY(i) > 4 - .2 * Math.hypot(x, z));
  }
}
assert.ok(over(cesty, true, osa) < over(cesty, false, osa));

for (const id of ['rio', 'kochi', 'naivasha']) {
  const data = JSON.parse(readFileSync(new URL('../data/planeta/' + id + '.json', import.meta.url), 'utf8'));
  data.domy = data.buildings.map(({ p, h }) => ({ p, ...meze(p), vyskaOSM: h, y: h || 7 }));
  data.trasy = data.roads;
  over(data, false, (p, barvy, trojuhelniky, cary) => {
    assert.ok(trojuhelniky.length > 0);
    assert.ok(cary.length > 2 * data.trasy.length);
  });
}
console.log('Živá planeta – původ výšek, obrysy, osy cest a uvolnění geometrie v pořádku.');
