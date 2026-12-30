// Spustit příkazem node tools/test_planeta.mjs. Bez sítě, DOM i grafické karty.
import assert from './tvrzeni.mjs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { pohyb } from '../assets/planeta/pohyb.js';
import { DIL, MEZ, doMapy, zMapy, generator, meze, indexBudov, povrch } from '../assets/planeta/prostor.js';

function blizko(a, b, eps = 1e-6) {
  assert.ok(Math.abs(a - b) <= eps, `${a} se liší od ${b} o víc než ${eps}`);
}

function dum(p, y) {
  return { p, y, ...meze(p) };
}

function zkusebni(domy = [], radek = [2, 2, 2]) {
  return { domy, heights: [...radek, ...radek, ...radek], step: 8, size: 3 };
}

// I mezi počátečním a koncovým bodem musí být postava nad zemí a uvnitř výřezu.
function postup(hra, sekundy, dx = 0, dz = 0, nahoru = 0, rychle = false, fps = 60) {
  const n = Math.ceil(sekundy * fps), dt = sekundy / n;
  for (let i = 0; i < n; i++) {
    hra.krok(dt, dx, dz, nahoru, rychle);
    const { x, y, z, rychlost, vyska } = hra.p;
    assert.ok(Math.max(Math.abs(x), Math.abs(z)) <= MEZ);
    assert.ok(rychlost >= 0 && rychlost <= 120.000001);
    assert.ok(y >= hra.zem(x, z));
    blizko(vyska, y - hra.zem(x, z));
  }
}

test('Výšky odpovídají oběma trojúhelníkům, diagonále a okrajům sítě', () => {
  const h = povrch({ size: 2, step: 10, heights: [1, 5, 9, 21] });
  blizko(h(-2.5, -2.5), 4);
  blizko(h(0, 0), 7);
  blizko(h(2.5, 2.5), 14);
  blizko(h(5, 5), 21);
  blizko(h(-50, 50), 9);
});

test('Souřadnice se vrátí na původní místo i přes datovou hranici', () => {
  for (const stred of [[179.999, 0], [-179.999, 84], [15, -84]]) {
    for (const x of [-400, 0, 400]) {
      const bod = doMapy(stred, x, 350);
      assert.ok(bod[0] >= -180 && bod[0] < 180);
      const [a, b] = zMapy(stred, bod);
      blizko(a, x);
      blizko(b, 350);
    }
  }
});

test('Index rozlišuje výřez v půdorysu, překryvy a stavby přes záporné i kladné buňky', () => {
  const vyska = indexBudov([
    dum([[-70, -5], [70, -5], [70, 5], [10, 5], [10, 35], [-70, 35]], 11),
    dum([[-2, -2], [2, -2], [2, 2], [-2, 2]], 23),
  ]);
  assert.equal(vyska(-64, 32), 11);
  assert.equal(vyska(64, 0), 11);
  assert.equal(vyska(0, 0), 23);
  assert.equal(vyska(32, 32), -Infinity);
});

test('Chůze, běh diagonálně, skok bez druhého odrazu ve vzduchu a dosednutí', () => {
  const hra = pohyb(zkusebni(), [0, 0], 0, assert.fail);
  hra.krok(0, 1, 0, 0, true);
  assert.equal(hra.p.rychlost, 0);
  postup(hra, 1, 0, 1);
  blizko(hra.p.z, -1.42);
  postup(hra, 1, 1, 1, 0, true);
  blizko(Math.hypot(hra.p.x, hra.p.z + 1.42), 8.4);
  hra.skok();
  postup(hra, .35);
  blizko(hra.p.vyska, .49, .01);
  assert.ok(!hra.p.stoji);
  const pred = hra.p.vy;
  hra.skok();
  assert.equal(hra.p.vy, pred);
  postup(hra, 1);
  assert.ok(hra.p.stoji && !hra.p.leti);
  blizko(hra.p.y, 2);
});

test('Zeď zastaví běžce, letce vynese jetpack nad ni a na střeše jde přistát', () => {
  const zed = dum([[5, -25], [11, -25], [11, 25], [5, 25]], 20);
  const hra = pohyb(zkusebni([zed]), [0, 0], 90, assert.fail);
  postup(hra, 2, 0, 1, 0, true);
  assert.ok(hra.p.x > 4 && hra.p.x < 5);
  hra.jetpack();
  postup(hra, .2, 0, 1);
  assert.ok(hra.p.x < 5 && hra.p.leti && hra.p.y < 20);
  // Ani cestou nahoru nesmí projít zdí.
  for (let i = 0; i < 240 && hra.p.x < 8; i++) {
    postup(hra, 1 / 60, 0, 1);
    assert.ok(hra.p.x < 5 || hra.p.y >= 20, `Hráč je ve zdi, x=${hra.p.x}, y=${hra.p.y}`);
  }
  assert.ok(hra.p.x > 5 && hra.p.x < 11);
  hra.jetpack();
  assert.ok(hra.p.pristava);
  postup(hra, 4);
  assert.ok(hra.p.stoji && !hra.p.leti);
  blizko(hra.p.y, 20);
});

test('Let 120 m/s neprojde úzkou zdí mezi snímky ani při zpomalení vykreslování', () => {
  for (const fps of [60, 30, 13]) {
    const zed = dum([[.45, -25], [.65, -25], [.65, 25], [.45, 25]], 21);
    const hra = pohyb(zkusebni([zed]), [0, 0], 0, assert.fail);
    hra.jetpack();
    // Dál smí, teprve když ho jetpack vynese nad zeď.
    for (let i = 0; i < fps; i++) {
      postup(hra, 1 / fps, 1, 0, 0, true, fps);
      assert.ok(hra.p.x < .45 || hra.p.y >= 21, `Při ${fps} FPS je hráč za zdí na x=${hra.p.x}, y=${hra.p.y}`);
      if (i < .2 * fps) assert.ok(hra.p.x < .45);
    }
  }
});

test('Start nad vodou, odmítnutí přistání, ruční sestup, návrat na břeh', () => {
  const zpravy = [];
  const hra = pohyb(zkusebni([], [2, 0, -2]), [4, 0], 0, (s) => zpravy.push(s));
  assert.ok(hra.p.leti && !hra.p.stoji);
  blizko(hra.p.vyska, 10);
  hra.jetpack();
  assert.ok(!hra.p.pristava && zpravy.length);
  postup(hra, 2, 0, 0, -1);
  assert.ok(hra.p.vyska >= 1.4 && hra.p.leti);
  postup(hra, 8 / 29, -1);
  hra.jetpack();
  postup(hra, 3);
  assert.ok(hra.p.stoji && !hra.p.leti);
  blizko(hra.p.x, -4);
  blizko(hra.p.y, 1);
});

test('Vstup do vody zapne jetpack a rozběhnuté přistání nad vodou se přeruší', () => {
  for (const pristava of [false, true]) {
    const hra = pohyb(zkusebni([], [2, 0, -2]), [-4, 0], 0, () => {});
    if (pristava) {
      hra.jetpack();
      postup(hra, 2);
      hra.jetpack();
      assert.ok(hra.p.pristava);
    }
    postup(hra, 3, 1);
    assert.ok(hra.p.x > 0 && hra.p.leti && !hra.p.pristava && hra.p.vyska >= 1.4);
  }
});

test('Všechny hranice výřezu zastaví pohyb, zpráva se neopakuje a lze se vrátit', () => {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const zpravy = [];
    const hra = pohyb(zkusebni(), [dx * (MEZ - 10), -dz * (MEZ - 10)], 0, (s) => zpravy.push(s));
    hra.jetpack();
    postup(hra, 2, dx, dz, 0, true);
    assert.equal(hra.p.x, dx * MEZ);
    blizko(hra.p.z, -dz * MEZ);
    assert.equal(zpravy.length, 1);
    postup(hra, 1, -dx, -dz, 0, true);
    blizko(Math.hypot(hra.p.x, hra.p.z), MEZ - 120);
  }
});

test('Generátor je opakovatelný a rozlišuje místo a identitu objektu', () => {
  const vzorek = (x, id) => Array.from({ length: 64 }, generator([[x, -22.955], id]));
  const a = vzorek(-43.16425, 123);
  assert.ok(a.every((v) => v >= 0 && v < 1));
  assert.deepEqual(a, vzorek(-43.16425, 123));
  assert.notDeepEqual(a, vzorek(-43.16425, 124));
  assert.notDeepEqual(a, vzorek(-43.16424, 123));
});

// Stejný modul jako v prohlížeči. Jen načtení balíčku a zprávy workeru obstará Node.
async function priprav(id) {
  const puvodni = globalThis.fetch;
  let vysledek;
  globalThis.self = {};
  globalThis.postMessage = (data, transfer) => { vysledek = structuredClone(data, { transfer }); };
  globalThis.fetch = async (url) => new Response(await readFile(url));
  try {
    await import(`../assets/planeta/svet.js?test=${id}`);
    await self.onmessage({ data: { id } });
    assert.equal(vysledek.druh, 'zaklad', vysledek.chyba);
    const { data } = vysledek;
    const x = Math.floor(data.spawn[0] / DIL), z = Math.floor(data.spawn[1] / DIL);
    async function dil(detail) {
      await self.onmessage({ data: { druh: 'dil', x, z, detail } });
      assert.equal(vysledek.druh, 'dil', vysledek.chyba);
      assert.ok(vysledek.body.length && vysledek.body.every(Number.isFinite));
      return vysledek;
    }
    const a = await dil(true);
    const b = await dil(false);
    assert.deepEqual(b.les, a.les.slice(0, b.les.length));
    assert.deepEqual(await dil(true), a);
    return data;
  } finally {
    globalThis.fetch = puvodni;
    delete globalThis.self;
    delete globalThis.postMessage;
  }
}

for (const id of ['rio', 'kochi', 'naivasha']) {
  test(`${id} – opakování dlaždice, let přes 864 m a zpět a přistání na původním místě`, async () => {
    const data = await priprav(id);
    const [x, z] = data.spawn;
    const [a, b] = zMapy(data.origin, doMapy(data.origin, x, z));
    blizko(a, x);
    blizko(b, z);
    const hra = pohyb(data, data.spawn, 0, assert.fail);
    const start = hra.p.y;
    assert.ok(start > 0 && hra.p.stoji);
    blizko(start, povrch(data)(x, z));
    hra.jetpack();
    postup(hra, 25, 0, 0, 1, false, 30);
    assert.ok(hra.p.y > 500);
    postup(hra, 7.2, 1, 0, 0, true, 30);
    blizko(hra.p.rychlost, 120);
    blizko(hra.p.x, x + 864);
    postup(hra, 7.2, -1, 0, 0, true, 30);
    hra.jetpack();
    postup(hra, 30, 0, 0, 0, false, 30);
    assert.ok(hra.p.stoji && !hra.p.leti);
    blizko(hra.p.x, x);
    blizko(hra.p.z, z);
    blizko(hra.p.y, start);
  });
}

test('Valbová střecha drží cestovatele na šikmé ploše i na vrcholu', () => {
  const b = { ...dum([[-4, -5], [4, -5], [4, 5], [-4, 5]], 6), stit: true };
  const strecha = indexBudov([b]);
  blizko(strecha(0, 0), 7.4);
  for (const [x, z] of [[2, 0], [0, -2.5], [-2, 2.5], [2, 2.5]]) blizko(strecha(x, z), 6.7);
});
