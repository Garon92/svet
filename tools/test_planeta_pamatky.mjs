// node tools/test_planeta_pamatky.mjs – geometrie a její shoda s pohybem, bez sítě a WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { upravPodklad, postavPamatky, kolizePamatek } from '../assets/planeta/pamatky.js';
import { uvnitr, zMapy } from '../assets/planeta/prostor.js';

function oblast(origin) {
  const size = 321, step = 8;
  return { origin, size, step, buildings: [], cover: new Uint8Array(size ** 2),
    heights: new Float32Array(size ** 2).fill(20) };
}
function budova(id, [x, z]) {
  return { id, h: 5, p: [[x-3,z-3], [x+3,z-3], [x+3,z+3], [x-3,z+3]] };
}
function model(data) {
  upravPodklad(data);
  const scena = new T.Scene();
  postavPamatky(T, scena, structuredClone(data.pamatky));
  scena.updateMatrixWorld(true);
  for (const mesh of scena.children) {
    const { nazev, popis, puvod } = mesh.userData.objev;
    assert.ok(nazev && popis && puvod);
    for (const buffer of Object.values(mesh.geometry.attributes)) assert.ok(buffer.array.every(Number.isFinite));
  }
  return scena.children;
}
function blizko(a, b) { assert.ok(Math.abs(a - b) < .001, a + ' a ' + b); }

test('Výřez mimo památky nechá stavby a terén beze změny', () => {
  const data = oblast([14.42, 50.08]);
  data.buildings.push(budova(1, [0, 0]));
  const puvodni = structuredClone(data);
  assert.deepEqual(model(data), []);
  assert.deepEqual(data, puvodni);
  assert.equal(kolizePamatek()(12, 12), 0);
});

test('Věž má výšku 330 m, čtyři pevné patky a volný střed', () => {
  const data = oblast([2.294479,48.858296]);
  const stred = 160 * 321 + 160;
  data.heights[stred] = 330;
  data.buildings.push(budova(1, [0, 0]), budova(2, [0, 72]), budova(3, [77, 77]));
  const [mesh] = model(data);
  assert.equal(data.pamatky.length, 1);
  assert.equal(mesh.userData.objev.id, 'eiffel');
  assert.ok(mesh.isInstancedMesh && mesh.count > 1000 && mesh.count < 2500);
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  assert.equal(data.heights[stred], 20);
  assert.equal(data.cover[stred], 50);
  blizko(new T.Box3().setFromObject(mesh).max.y, 350);
  assert.deepEqual(data.buildings.map(b => b.id), [3]);
  const zem = kolizePamatek(data.pamatky);
  assert.equal(zem(0, 0), 0);
  const [{ c, s }] = data.pamatky;
  for (const u of [-50, 50]) for (const v of [-50, 50]) {
    const x = c * u - s * v, z = s * u + c * v;
    assert.equal(zem(x, z), 26);
    assert.ok(uvnitr(data.bezStromu[0], x, z));
  }
});

test('V Gíze se výška pro přistání shoduje s průsečíkem každé stěny, stupňů i obkladu', () => {
  const data = oblast([31.1347,29.9742]);
  const stavby = model(data);
  assert.equal(stavby.length, 3);
  assert.equal(new Set(stavby.map(m => m.userData.objev.nazev)).size, 3);
  const zem = kolizePamatek(data.pamatky);
  for (const [i, mesh] of stavby.entries()) {
    const m = data.pamatky[i];
    assert.equal(mesh.userData.objev.id, 'pyramida');
    assert.ok(uvnitr(data.bezStromu[i], m.x, m.z));
    const box = new T.Box3().setFromObject(mesh);
    blizko(box.max.y, m.y + m.h);
    blizko(box.max.x - box.min.x, 2 * m.a);
    blizko(box.max.z - box.min.z, 2 * m.b);
    assert.equal(zem(m.x + m.a + .1, m.z), 0);
    for (const t of [0, .13, .25, .6, .999]) for (const [u, v] of [[t,0],[-t,0],[0,t],[0,-t]]) {
      const x = m.x + u * m.a, z = m.z + v * m.b;
      const paprsek = new T.Raycaster(new T.Vector3(x, 600, z), new T.Vector3(0, -1, 0));
      blizko(paprsek.intersectObject(mesh)[0].point.y, zem(x, z));
    }
  }
});

test('Půdorysy ruin dostanou kamenné zdi, okraj města si ponechá běžné domy', () => {
  const data = oblast([31.1347,29.9742]);
  const body = [[31.13654,29.97381],[31.13633,29.97744],[31.12927,29.97949],[31.1394,29.9765],[31.13422,29.97915]];
  data.buildings = body.map((bod, id) => budova(id, zMapy(data.origin, bod)));
  upravPodklad(data);
  assert.equal(data.buildings.length, 4);
  for (const b of data.buildings.slice(0,3)) assert.ok(b.kamen && b.h < 4);
  assert.deepEqual(data.buildings[3], budova(3, zMapy(data.origin, body[3])));
});
