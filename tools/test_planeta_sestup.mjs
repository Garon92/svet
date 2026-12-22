// node --test tools/test_planeta_sestup.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from '../assets/vendor/three-187/three.module.js';
import { vyskaZaberu, metruNaBod, stredZaberu, naDraze, strmost, sestup, DOBA } from '../assets/planeta/sestup.js';

const rovne = Object.assign(() => 0, { naraz: () => false });

test('První záběr hry ukazuje stejně široký kus krajiny jako mapa', () => {
  // Zoom 17 v Česku je 0,39 m na bod, okno 720 bodů, zorný úhel 62°.
  const v = vyskaZaberu(.39, 720, 62);
  assert.ok(Math.abs(metruNaBod(v, 720, 62) - .39) < 1e-9);
  // Z příliš velké nebo malé výšky by hra nic neukázala, meze jsou pevné.
  assert.equal(vyskaZaberu(9, 720, 62), 600);
  assert.equal(vyskaZaberu(.01, 720, 62), 60);
});

test('Střed záběru respektuje posun kvůli panelům i natočení mapy', () => {
  // Přistání 100 bodů vpravo od středu okna: střed záběru je západně od něj.
  const blizko = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9, a + ' × ' + b);
  blizko(stredZaberu([10, 5], [100, 0], .5, 0), [-40, 5]);
  blizko(stredZaberu([10, 5], [0, 40], .5, 0), [10, -15]);
  // Mapa otočená východem nahoru: vpravo na obrazovce je jih.
  blizko(stredZaberu([0, 0], [100, 0], .5, Math.PI / 2), [0, -50]);
});

test('Dráha začíná kolmo nad mapou a končí u hráče', () => {
  const zaber = { cil: [0, 1.25, 0], sklon: -.12, rameno: 5, smer: .4, nahore: [30, -20], vyska: 270, odSeveru: 0 };
  const a = naDraze(1, 1, zaber), b = naDraze(0, 0, zaber);
  assert.ok(Math.abs(a.uhel + Math.PI / 2) < 1e-9 && Math.abs(a.x - 30) < 1e-6 && Math.abs(a.z + 20) < 1e-6);
  assert.ok(Math.abs(a.y - 271.25) < 1e-6 && Math.abs(a.natoceni) < 1e-9);
  assert.ok(Math.abs(b.delka - 5) < 1e-9 && Math.abs(b.uhel + .12) < 1e-9 && Math.abs(b.natoceni - .4) < 1e-9);
  // Přes sever se kamera otočí kratší cestou.
  const pres = naDraze(1, 1, { ...zaber, smer: 3.1, odSeveru: -3.1 });
  assert.ok(Math.abs(pres.natoceni - 3.1) < .1);
});

test('V úzké ulici klesá kamera strměji a zdí neprojde', () => {
  // Domy vysoké 14 m po obou stranách ulice široké 7 m, hráč hledí napříč.
  const ulice = Object.assign((x, z) => Math.abs(z) > 3.5 ? 14 : 0, { naraz: () => false });
  const zaber = { cil: [0, 1.25, 0], sklon: -.12, rameno: 3, smer: 0, nahore: [0, 0], vyska: 270, odSeveru: 0 };
  const volne = strmost(zaber, rovne), uzke = strmost(zaber, ulice);
  assert.ok(uzke[12] > volne[12] + .15, 'sklon v ulici ' + uzke[12] + ', volně ' + volne[12]);
  for (const s of [volne, uzke]) for (let i = 1; i < s.length; i++) assert.ok(Math.abs(s[i] - s[i - 1]) < .3, 'skok ve sklonu');
});

test('Celý sestup je plynulý, neprojde domem a skončí přesně v běžném pohledu', () => {
  const dvur = Object.assign((x, z) => Math.abs(x) > 9 || Math.abs(z) > 9 ? 11 : 0, { naraz: () => false });
  for (const zem of [rovne, dvur]) {
    const kamera = new PerspectiveCamera(62, 16 / 9, .1, 9000), p = { x: 2, y: 0, z: 1, smer: 2.5, rozhled: 0 };
    const bezne = () => { kamera.position.set(p.x - Math.sin(p.smer) * 4.4, 2, p.z + Math.cos(p.smer) * 4.4); kamera.rotation.set(-.12, -p.smer, 0, 'YXZ'); };
    const s = sestup({ metru: .39, posun: [60, 0] }, [p.x, p.z], 0), stopa = [];
    for (let uvod = DOBA; ; uvod = Math.max(0, uvod - 1 / 60)) {
      bezne();
      const videt = s.krok(kamera, p, zem, 1 / 60, uvod, 720, true);
      stopa.push({ x: kamera.position.x, y: kamera.position.y, z: kamera.position.z, sklon: kamera.rotation.x, smer: kamera.rotation.y, videt });
      if (s.konec()) break;
      assert.ok(kamera.position.y > zem(kamera.position.x, kamera.position.z) + .05, 'kamera v domě');
      assert.ok(stopa.length < 400, 'sestup neskončil');
    }
    assert.ok(Math.abs(stopa.length / 60 - DOBA) < .1);
    assert.ok(stopa[0].sklon < -1.56 && stopa[0].y > 230);
    // Mezi dvěma snímky se obraz nesmí stočit ani přiblížit skokem.
    for (let i = 1; i < stopa.length; i++) {
      assert.ok(Math.abs(stopa[i].sklon - stopa[i - 1].sklon) < .05, 'skok sklonu ve snímku ' + i);
      assert.ok(Math.abs(Math.atan2(Math.sin(stopa[i].smer - stopa[i - 1].smer), Math.cos(stopa[i].smer - stopa[i - 1].smer))) < .06, 'skok natočení ve snímku ' + i);
      assert.ok(stopa[i].y < stopa[i - 1].y + .02 || stopa[i].y < 4, 'kamera stoupá ve snímku ' + i);
    }
    bezne();
    const konec = stopa.at(-1);
    assert.ok(Math.hypot(konec.x - kamera.position.x, konec.y - kamera.position.y, konec.z - kamera.position.z) < 1e-6);
  }
});

test('Zásah hráče zkrátí sestup na třetinu vteřiny', () => {
  const kamera = new PerspectiveCamera(62, 16 / 9, .1, 9000), p = { x: 0, y: 0, z: 0, smer: 0 };
  const s = sestup({ metru: .39 }, [0, 0], 0);
  const krok = uvod => { kamera.position.set(0, 2, 4.4); kamera.rotation.set(-.12, 0, 0, 'YXZ'); s.krok(kamera, p, rovne, 1 / 60, uvod, 720, true); };
  for (let i = 0; i < 40; i++) krok(DOBA - i / 60);
  assert.ok(kamera.position.y > 150);
  let snimku = 0;
  while (!s.konec()) { krok(0); assert.ok(++snimku < 60); }
  assert.ok(snimku <= 20, snimku + ' snímků');
  assert.ok(Math.abs(kamera.position.y - 2) < 1e-9);
});
