// node tools/test_planeta_pamatky.mjs – geometrie a její shoda s pohybem, bez sítě a WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { upravPodklad, postavPamatky, kolizePamatek } from '../assets/planeta/pamatky.js';
import { uvnitr, zMapy, povrch } from '../assets/planeta/prostor.js';
import { postavModel } from '../assets/planeta/pamatky-modely.js';
import { startNaZdi } from '../assets/planeta/velka-zed.js';
import { rozmisteniPlotu } from '../assets/planeta/oploceni.js';
import { PARK } from '../assets/planeta/puda.js';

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
  const data = oblast([15.45, 49.18]);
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

// --- Modely slavných staveb světa ---
// Přistání přesně na stavbě: poloha, výška a počet trojúhelníků, který ještě neubere snímky.
const SLAVNE = {
  koloseum: [12.492319, 41.890206, 48.5], tadzMahal: [78.042088, 27.175023, 73], svoboda: [-74.044532, 40.689253, 93],
  opera: [151.215123, -33.857113, 64], kristus: [-43.210463, -22.951917, 38], stonehenge: [-1.826205, 51.178861, 6.6],
  kukulkan: [-88.568641, 20.682989, 30], moai: [-109.276965, -27.125788, 10.5], pokladnice: [35.451555, 30.322085, 59],
  louvre: [2.335854, 48.861013, 21.65],
  campanile: [12.339047, 45.434036, 98.6], bigben: [-0.124578, 51.500706, 96.3], sikmaVez: [10.396635, 43.723004, 56.6],
  tokyoTower: [139.745445, 35.65859, 332.9], taipei101: [121.564803, 25.033671, 508],
  rozhledna: [14.395086, 50.083507, 65.5], mosteckaVez: [14.413608, 50.08617, 47], prasnaBrana: [14.427758, 50.087245, 65],
  tanciciDum: [14.414167, 50.075556, 34.3],
};
function slavna(id, uprav) {
  const data = oblast(SLAVNE[id].slice(0, 2));
  Object.assign(data, { roads: [], waterLevel: 0 });
  uprav?.(data);
  upravPodklad(data);
  const scena = new T.Scene();
  postavPamatky(T, scena, data.pamatky, postavModel);
  scena.updateMatrixWorld(true);
  const m = data.pamatky.find(p => p.id === id), mesh = scena.children[data.pamatky.indexOf(m)], zem = kolizePamatek(data.pamatky);
  const svet = (u, v) => [m.x + u * m.c - v * m.s, m.z + u * m.s + v * m.c];
  return { data, m, mesh, svet, strop: zem.strop, zem: (x, z, y) => Math.max(m.y, zem(x, z, y)) };
}
// Jde po bodech v osách stavby jako hráč: schod do 24 cm, nad hlavou volno. Vrátí výšku nad patou.
function projdi({ m, svet, zem, strop }, body) {
  let y = m.y;
  for (let i = 1; i < body.length; i++) {
    const [a, b] = [body[i - 1], body[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05);
    for (let k = 0; k <= n; k++) {
      const u = a[0] + (b[0] - a[0]) * k / n, v = a[1] + (b[1] - a[1]) * k / n, h = zem(...svet(u, v), y);
      assert.ok(h <= y + .24, `${m.id}: schod ${(h - y).toFixed(2)} m v bodě ${u.toFixed(1)}, ${v.toFixed(1)}`);
      assert.ok(strop(...svet(u, v), h) - h >= 1.81, `${m.id}: nízký strop v bodě ${u.toFixed(1)}, ${v.toFixed(1)}`);
      y = h;
    }
  }
  return y - m.y;
}

test('Každá slavná stavba stojí na svém místě, má správnou výšku a popis', () => {
  for (const [id, [,, vyska]] of Object.entries(SLAVNE)) {
    const { m, mesh } = slavna(id);
    assert.ok(Math.hypot(m.x, m.z) < 1, id + ' neleží v místě přistání');
    const { nazev, popis } = mesh.userData.objev;
    assert.ok(nazev && popis.length > 60 && popis.length < 190, id + ': popis ' + popis.length);
    for (const b of Object.values(mesh.geometry.attributes)) assert.ok(b.array.every(Number.isFinite), id);
    const box = new T.Box3().setFromObject(mesh);
    assert.ok(Math.abs(box.max.y - m.y - vyska) < 1.6, `${id}: výška ${(box.max.y - m.y).toFixed(1)}`);
    assert.ok(mesh.geometry.attributes.position.count / 3 < 60000, id + ': příliš trojúhelníků');
  }
});

test('Do Kolosea, na pyramidu, k hrobce i do kruhu kamenů se dá dojít pěšky', () => {
  const koloseum = slavna('koloseum'), kukulkan = slavna('kukulkan'), tadz = slavna('tadzMahal');
  blizko(projdi(koloseum, [[100, 2.83], [78, 2.83], [25, 2.83]]), 4.35);
  assert.ok(projdi(koloseum, [[-100, 2.83], [-43, 2.83], [-41, 1.65], [18, 1.65]]) < 1);
  for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) assert.ok(Math.abs(projdi(kukulkan, [[50 * u, 50 * v], [9 * u, 9 * v]]) - 24) < .1);
  assert.ok(Math.abs(projdi(tadz, [[0, 60], [0, 49.8], [13, 49.8], [13, 40]]) - 6.7) < .1);
  assert.ok(projdi(slavna('opera'), [[0, 112], [0, 72]]) > 9);
  assert.ok(projdi(slavna('stonehenge'), [[-12.7, -20.4], [0, 0]]) < 1);
});

test('Stěny slavných staveb nepustí a na střechu pyramidy se nedá přejít z boku', () => {
  assert.throws(() => projdi(slavna('koloseum'), [[0, 90], [0, 0]]), /schod/);
  assert.throws(() => projdi(slavna('kukulkan'), [[20, 50], [20, 0]]), /schod/);
  assert.throws(() => projdi(slavna('tadzMahal'), [[30, 60], [30, 20]]), /schod/);
  assert.throws(() => projdi(slavna('pokladnice'), [[30, 30], [30, -20]]), /schod/);
  assert.throws(() => projdi(slavna('svoboda'), [[0, 70], [0, 0]]), /schod/);
});

test('Kolem památky zmizí zákryty z mapy, tráva je posečená a vrchol hory má svou výšku', () => {
  const dum = (id, x, z, h = 25) => ({ ...budova(id, [x, z]), h });
  const petra = slavna('pokladnice', d => d.buildings.push(dum(1, 60, 60), dum(2, 170, 90)));
  assert.deepEqual(petra.data.buildings.map(b => b.id), [2]);
  const rio = slavna('kristus', d => { d.heights.fill(560); d.buildings.push(dum(1, 60, 60), dum(2, 170, 90)); });
  assert.deepEqual(rio.data.buildings.map(b => b.h), [4.5, 25]);
  assert.equal(rio.m.y, 704);
  assert.ok(rio.data.heights[160 * 321 + 160 + 8] < 704 && rio.data.heights[160 * 321 + 160 + 8] > 560);
  assert.equal(rio.data.heights[160 * 321 + 160 + 50], 560);
  const tadz = slavna('tadzMahal', d => d.cover.fill(30));
  assert.equal(tadz.data.uziti[(160 + 20) * 321 + 160], PARK);
  assert.equal(tadz.data.uziti[(160 + 60) * 321 + 160], 0);
  // Zídka těsně u podnože zmizí, vzdálená zůstane.
  const plot = z => ({ p: [[-60, z], [60, z]], druh: 'wall' });
  const useky = [];
  rozmisteniPlotu({ ...tadz.data, ploty: [plot(60), plot(140)], hriste: [], hranicePozemku: [], meta: {} }, [],
    { teren: () => 20, uCesty: () => false, strecha: () => -Infinity, typ: () => 30 }, (x, z, q) => useky.push(q));
  assert.ok(useky.length && useky.every(q => q.a[1] === 140 && q.b[1] === 140));
});

test('Kolem skleněné pyramidy zůstane palác, z mapy zmizí jen její kvádry a desky ciferníků u Big Benu', () => {
  const ctverec = (id, x, z, r, vic) => ({ id, h: 11, p: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], ...vic });
  const { m, svet } = slavna('louvre');
  // Křídla paláce svírají nádvoří ze tří stran. Jeden obrys, pyramida leží uvnitř jeho meze.
  const palac = [[-120, -70], [120, -70], [120, 90], [80, 90], [80, -40], [-80, -40], [-80, 90], [-120, 90]].map(([u, v]) => svet(u, v));
  const louvre = slavna('louvre', d => d.buildings.push({ id: 'palac', h: 11, p: palac }, ctverec('velka', 0, 0, 15),
    ...m.mensi.map(([u, v], i) => ctverec('mala' + i, ...svet(u, v), 3.5)), ctverec('kiosek', ...svet(30, 40), 3)));
  assert.deepEqual(louvre.data.buildings.map(b => b.id), ['palac', 'kiosek']);
  const ben = slavna('bigben', d => d.buildings.push(ctverec('cifernik', 0, 8.8, 1, { h: 59, spodek: 51 }), ctverec('vez', 0, 0, 5, { h: 96 }),
    ctverec('parlament', 0, 24, 12), ctverec('lavka', 0, 12, 1, { h: 30, spodek: 27 })));
  assert.deepEqual(ben.data.buildings.map(b => b.id), ['parlament', 'lavka']);
});

test('Šikmá věž se naklání k jihu asi o čtyři stupně, ostatní věže stojí rovně', () => {
  const naklon = id => {
    const { mesh, m } = slavna(id), b = mesh.geometry.attributes.position, v = new T.Vector3(), vyska = SLAVNE[id][2];
    // Střed dříku nad přístavky u paty a pod vrcholem
    const stred = (od, po) => {
      const meze = [Infinity, -Infinity, Infinity, -Infinity];
      let n = 0, y = 0;
      for (let i = 0; i < b.count; i++) {
        v.fromBufferAttribute(b, i).applyMatrix4(mesh.matrixWorld);
        if (v.y - m.y < od * vyska || v.y - m.y > po * vyska) continue;
        n++; y += v.y;
        meze[0] = Math.min(meze[0], v.x); meze[1] = Math.max(meze[1], v.x); meze[2] = Math.min(meze[2], v.z); meze[3] = Math.max(meze[3], v.z);
      }
      return [(meze[0] + meze[1]) / 2, y / n, (meze[2] + meze[3]) / 2];
    };
    const dole = stred(.3, .45), nahore = stred(.7, .85), stupne = d => Math.atan2(d, nahore[1] - dole[1]) * 180 / Math.PI;
    return [stupne(nahore[0] - dole[0]), stupne(nahore[2] - dole[2])];
  };
  const [vychod, jih] = naklon('sikmaVez');
  assert.ok(jih > 3.2 && jih < 4.8, 'náklon k jihu ' + jih.toFixed(2) + '°');
  assert.ok(Math.abs(vychod) < .6, 'náklon do strany ' + vychod.toFixed(2) + '°');
  for (const id of ['campanile', 'bigben', 'tokyoTower', 'taipei101']) assert.ok(Math.hypot(...naklon(id)) < 1, id + ' ' + naklon(id));
});

test('Velká čínská zeď vede po hřebeni, věžemi se dá projít a začíná se na ochozu', () => {
  const data = oblast([116.565769, 40.430185]);
  for (let j = 0; j < 321; j++) for (let i = 0; i < 321; i++) data.heights[i + 321 * j] = 400 + 60 * Math.sin(i * .05) + 45 * Math.sin(j * .043 + 1);
  data.roads = [{ p: [[-300, 0], [0, 0], [300, 0]] }];
  data.buildings = [budova(1, [3, 3]), budova(2, [600, 600])];
  upravPodklad(data);
  const zed = data.pamatky.find(m => m.id === 'velkaZed');
  assert.deepEqual(data.buildings.map(b => b.id), [2]);
  assert.ok(zed.useky.length >= 2 && zed.veze.length > 15);
  for (const u of zed.useky) for (let i = 1; i < u.length; i++) {
    assert.ok(u[i][1] - Math.max(u[i][3], u[i][4]) > 2.5, 'ochoz nízko nad zemí');
    assert.ok(Math.abs(u[i][1] - u[i - 1][1]) < 8, 'zlom ochozu');
  }
  const start = startNaZdi(zed, [0, 0], povrch(data));
  assert.ok(Math.hypot(start.x, start.z) < 90 && zed.veze.every(v => Math.hypot(v[0] - start.x, v[2] - start.z) >= 13));
  assert.ok(zed.useky.flat().some(b => Math.hypot(b[0] - start.x, b[2] - start.z) < .01 && Math.abs(b[1] - start.y) < .01));
  assert.equal(startNaZdi(zed, [900, 900], povrch(data)), undefined);
  const scena = new T.Scene();
  postavPamatky(T, scena, data.pamatky, postavModel);
  const zem = kolizePamatek(data.pamatky);
  for (const [x, y, z, uhel] of zed.veze) for (let t = -4.9; t <= 4.9; t += .1) {
    const u = x + Math.sin(uhel) * t, v = z + Math.cos(uhel) * t, h = zem(u, v, y + .1);
    assert.ok(Math.abs(h - y) < .1, `průchod věží: podlaha ${(h - y).toFixed(2)}`);
    assert.ok(zem.strop(u, v, h) - h > 2.5, 'průchod věží: strop');
  }
});

test('Kolem soch a kamenů zůstane holá louka, v zahradě Tádž Mahalu stromy ano', () => {
  for (const [bod, holo] of [[[-109.276965,-27.125788],true],[[-1.826205,51.178861],true],[[-88.568641,20.682989],true],[[78.042088,27.175023],false]]) {
    const data = oblast(bod);
    upravPodklad(data);
    const m = data.pamatky[0], x = m.x + m.a + 60, z = m.z;
    assert.equal(data.bezStromu.some(p => uvnitr(p, x, z)), holo, m.nazev);
  }
});

test('Pod pražskými věžemi se projde, zdi vedle průjezdu nepustí', () => {
  for (const [id, prujezd] of [['mosteckaVez', 8], ['prasnaBrana', 6.36]]) {
    const brana = slavna(id);
    for (const u of [-prujezd / 2 + .6, 0, prujezd / 2 - .6]) assert.equal(projdi(brana, [[u, 12], [u, -12]]), 0);
    for (const k of [-1, 1]) assert.ok(brana.zem(...brana.svet(k * (prujezd / 2 + .5), 0), brana.m.y) - brana.m.y > 10, id);
  }
  // Přístavek se schodištěm je na jižní straně mostecké věže.
  const { zem, m } = slavna('mosteckaVez');
  assert.ok(zem(m.x - 2, m.z + 6.4, m.y) - m.y > 20);
  assert.ok(zem(m.x + 2, m.z - 6.4, m.y) - m.y < 1);
});

test('Tančící dům má kamennou věž s kovovou hlavou u řeky a skleněnou dál nad náměstím', () => {
  const { mesh, m } = slavna('tanciciDum'), b = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color, v = new T.Vector3();
  const hlava = [], sklo = [];
  for (let i = 0; i < b.count; i++) {
    v.fromBufferAttribute(b, i).applyMatrix4(mesh.matrixWorld);
    const y = v.y - m.y;
    if (y > 30.5) hlava.push(v.x - m.x);
    // Sklo je modrozelené a stojí před průčelím.
    if (y > 4.9 && y < 27 && c.getX(i) < .8 * c.getZ(i) && c.getY(i) > .25 && v.z - m.z < 8) sklo.push([v.x - m.x, v.z - m.z]);
  }
  const prumer = p => p.reduce((s, x) => s + x, 0) / p.length;
  assert.ok(hlava.length > 100 && sklo.length > 100, hlava.length + ' ' + sklo.length);
  assert.ok(prumer(hlava) < -5, 'Vltava teče na západ od domu');
  assert.ok(prumer(sklo.map(p => p[0])) > 1);
  assert.ok(Math.min(...sklo.map(p => p[1])) < -3, 'sukně přesahuje nad chodník');
  // Mezi šikmými sloupy se dá pod sukni vejít, stejně tak pod okap rozhledny.
  assert.equal(projdi(slavna('tanciciDum'), [[3.55, -8], [3.55, 2.5]]), 0);
  assert.equal(projdi(slavna('rozhledna'), [[0, 18], [0, 11.6], [3, 11.6], [-3, 11.6]]), 0);
});
