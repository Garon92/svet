// Nezávislé na síti, WebGL i hodinách systému. Spouští se přes node tools/test_planeta_zivot.mjs.
import assert from './tvrzeni.mjs';
import { readFileSync } from 'node:fs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { meze } from '../assets/planeta/prostor.js';

const kamera = new T.Vector3(), misto = new T.Matrix4();
const pripraveno = (scena) => scena.children.flatMap((m) => {
  const instance = [];
  if (!m.visible) return instance;
  const { id, nazev, popis, puvod } = m.userData.objev;
  assert.ok(['zvire', 'auto', 'chodec'].includes(id));
  assert.ok(nazev.length && popis.length && puvod.length);
  assert.ok(m.isInstancedMesh && m.count > 0 && m.count <= m.instanceMatrix.count);
  for (let i = 0; i < m.count; i++) {
    m.getMatrixAt(i, misto);
    assert.ok(misto.elements.every(Number.isFinite));
    const [x, y, z] = misto.elements.slice(12);
    instance.push({ typ: m.name, id, x, y, z, smerX: -misto.elements[8], smerZ: -misto.elements[10] });
  }
  return instance;
});

for (const [id, druh] of [['rio', 'racek'], ['kochi', 'volavka'], ['naivasha', 'zebra']]) {
  const data = JSON.parse(readFileSync(new URL('../data/planeta/' + id + '.json', import.meta.url), 'utf8'));
  data.trasy = data.roads;
  data.domy = data.buildings.map(({ p }) => ({ p, ...meze(p), y: 1200 }));
  data.oblast = oblast(data.origin, id);
  const scena = new T.Group(), hra = zivot(T, scena, data, id, false);
  assert.equal(data.oblast.vlevo, id !== 'rio');
  kamera.set(data.spawn[0], 0, data.spawn[1]);
  hra.krok(1, kamera, 14.5);
  const zacatek = pripraveno(scena);
  assert.ok(zacatek.some((o) => o.typ === druh));
  assert.ok(zacatek.some((o) => o.typ === 'foto'));
  if (id === 'naivasha') assert.ok(zacatek.some((o) => o.typ === 'hroch'));
  hra.krok(2, kamera, 14.5);
  assert.notDeepEqual(pripraveno(scena), zacatek);
  hra.krok(1, kamera, 2);
  assert.ok(pripraveno(scena).length < zacatek.length);
  assert.ok(!pripraveno(scena).some((o) => ['nakup', 'beh', 'foto'].includes(o.typ)));
  const typy = new Set();
  for (let t = 0; t < 300; t++) {
    kamera.set(980 * Math.sin(t / 22), 66, 980 * Math.cos(t / 22));
    hra.krok(t, kamera, t % 24);
    for (const { x, z, typ } of pripraveno(scena)) {
      assert.ok(Math.hypot(x - kamera.x, z - kamera.z) < 188.01);
      typy.add(typ);
    }
  }
  // Rikša nemusí stát zrovna u místa přistání, ale někde ve městě jezdit musí.
  if (id === 'kochi') assert.ok(typy.has('riksa'));
  // Tatáž chvíle dává stejné pozice i po odletu na opačný okraj.
  kamera.set(data.spawn[0], 0, data.spawn[1]);
  hra.krok(1, kamera, 14.5);
  assert.deepEqual(pripraveno(scena), zacatek);
  kamera.y = 800;
  hra.krok(1, kamera, 14.5);
  assert.equal(pripraveno(scena).length, 0);
  let uvolneno = 0;
  const ocekavano = 4 * scena.children.length;
  for (const m of scena.children) {
    for (const t of [m, m.geometry, m.material, m.customDepthMaterial]) t.addEventListener('dispose', () => uvolneno++);
  }
  hra.zrus();
  assert.equal(uvolneno, ocekavano);
  assert.equal(scena.children.length, 0);
}

// Silnice od západu na východ. Pravý pruh směrem na východ je jižně od osy.
for (const vlevo of [false, true, null]) {
  const data = { origin: [0, 0], oblast: { vlevo }, heights: [1, 1, 1, 1], size: 2, step: 400,
    trasy: [{ id: 1, w: 7, p: [[-95, 0], [-32, 0], [-32, 0], [95, 0]] }] };
  kamera.set(0, 1, 0);
  const scena = new T.Group(), hra = zivot(T, scena, data, 'online', true);
  const smery = new Set();
  for (let i = 0; i < 180; i++) {
    hra.krok(i / 2, kamera, 7);
    for (const m of scena.children) assert.ok(m.count <= 9);
    for (const o of pripraveno(scena)) {
      assert.notEqual(o.id, 'zvire');
      if (o.id !== 'auto') continue;
      assert.ok(Math.abs(o.z) < 3.5);
      if (Math.abs(o.x) > 85) continue; // vynechat obratiště
      assert.equal(Math.sign(o.z * o.smerX), vlevo ? -1 : 1);
      smery.add(Math.sign(o.smerX));
    }
  }
  assert.equal(smery.size, vlevo === null ? 0 : 2);
  data.heights.fill(-30);
  hra.krok(2, kamera, 8);
  assert.equal(pripraveno(scena).length, 0, 'V moři nesmějí chodit lidé ani jezdit auta');
  hra.zrus();
}

console.log('Živá planeta – pohyb po cestách, denní režim, druhy zvířat a uvolnění zdrojů v pořádku.');
