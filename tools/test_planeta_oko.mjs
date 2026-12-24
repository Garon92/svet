// Přizpůsobení oka: podíl stínu v záběru podle výškové mapy a plynulá změna jasu.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { vyskovaMapa, vyskaVMape, vyskaZabalene, zabal } from '../assets/planeta/vyskova-mapa.js';
import { naraz, veStinu, podilStinu, cilovyJas, prizpusobeni } from '../assets/planeta/oko.js';

const size = 321, step = 8, rovina = { size, step, heights: new Float32Array(size * size).fill(5) };
const dum = (x0, z0, x1, z1, y) => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], x0, x1, z0, z1, y });
// Ulice široká 14 metrů vede od severu k jihu mezi dvaceti metry vysokými domy.
const ulice = vyskovaMapa([dum(7, -200, 19, 200, 25), dum(-19, -200, -7, 200, 25)], rovina, 1), pole = vyskovaMapa([], rovina, 1);
const slunce = (vyska, azimut) => { const a = azimut * Math.PI / 180, v = vyska * Math.PI / 180; return new T.Vector3(Math.sin(a) * Math.cos(v), Math.sin(v), -Math.cos(a) * Math.cos(v)); };
const oko = (sklon = 0) => { const k = new T.PerspectiveCamera(60, 1.7, .1, 5000); k.position.set(0, 6.7, 0); k.rotation.set(sklon, 0, 0); return k; };

test('Zabalená mapa vrací stejné výšky jako původní', () => {
  const h = vyskaVMape(ulice), z = vyskaZabalene(zabal(ulice));
  for (let x = -40; x <= 40; x += 3.7) for (let y = -230; y <= 230; y += 31) assert.ok(Math.abs(h(x, y) - z(x, y)) < .01, `${x}, ${y}: ${h(x, y)} a ${z(x, y)}`);
});

test('Paprsek skončí těsně před zdí a u země, do nebe nenarazí', () => {
  const h = vyskaVMape(ulice), zed = naraz(h, { x: 0, y: 7, z: 0 }, new T.Vector3(1, 0, -1).normalize());
  assert.ok(zed[0] > 6 && zed[0] < 7.2 && Math.abs(zed[1] - 7) < 1e-6, zed.join());
  const zem = naraz(h, { x: 0, y: 7, z: 0 }, new T.Vector3(0, -.2, -1).normalize());
  assert.ok(Math.abs(zem[2] + 10) < .4 && zem[1] > 4.99, zem.join());
  assert.equal(naraz(h, { x: 0, y: 7, z: 0 }, new T.Vector3(0, 1, -.3).normalize()), undefined);
});

test('Podíl stínu pozná ulici ve stínu, poledne, otevřené pole i nebe', () => {
  const h = vyskaVMape(ulice), p = vyskaVMape(pole);
  assert.ok(podilStinu(h, oko(), slunce(20, 90)) > .85, 'nízké slunce napříč ulicí');
  assert.ok(podilStinu(h, oko(), slunce(80, 180)) < .35, 'poledne');
  assert.ok(podilStinu(h, oko(), slunce(25, 180)) < .35, 'slunce podél ulice');
  assert.equal(podilStinu(p, oko(), slunce(20, 90)), 0);
  assert.equal(podilStinu(p, oko(1.2), slunce(20, 90)), undefined);
  // Východní zeď ulice je odpoledne na slunci, západní ve stínu sama od sebe.
  assert.ok(!veStinu(h, [6.8, 20, 0], slunce(35, 270)) && veStinu(h, [-6.8, 20, 0], slunce(35, 270)));
});

test('Obraz se ve stínu do tří sekund zesvětlí, na slunci rychleji vrátí a v noci se nemění', () => {
  const g = { toneMappingExposure: 1 }, s = slunce(20, 90), v = [];
  const pust = (o, t, zakryti = 0, sl = s) => { for (let i = 0; i < t * 60; i++) { o.krok(oko(), sl, zakryti, 1 / 60); v.push(g.toneMappingExposure); } return g.toneMappingExposure; };
  const stin = prizpusobeni(g, zabal(ulice)), nic = prizpusobeni(g, zabal(pole));
  // První snímek po přistání má jas rovnou, dál se mění plynule.
  assert.ok(Math.abs(pust(nic, .02) - 1) < 1e-6);
  const svetle = pust(stin, 4);
  assert.ok(svetle > 2 && svetle <= 2.41, 've stínu ' + svetle);
  assert.ok(v.every((q, i) => !i || q - v[i - 1] >= 0 && q - v[i - 1] < .03), 'Jas poskočil');
  assert.ok(Math.abs(pust(nic, 2) - 1) < .02);
  pust(stin, 4);
  assert.ok(Math.abs(pust(stin, 3, 1) - 1) < .02, 'pod mraky');
  pust(stin, 4);
  assert.ok(Math.abs(pust(stin, 3, 0, slunce(-20, 90)) - 1) < .02, 'v noci');
});

test('První snímek po přistání do stínu je světlý hned', () => {
  const g = { toneMappingExposure: 1 };
  prizpusobeni(g, zabal(ulice)).krok(oko(), slunce(20, 90), 0, 1 / 60);
  assert.ok(g.toneMappingExposure > 1.7, 'jas ' + g.toneMappingExposure);
});

test('Do poloviny stínu v záběru zůstává jas stejný', () => {
  const s = slunce(40, 90);
  assert.equal(cilovyJas(undefined, s, 0), 1);
  for (const podil of [0, .3, .5]) assert.equal(cilovyJas(podil, s, 0), 1);
  assert.ok(cilovyJas(.7, s, 0) > 1.1 && cilovyJas(.7, s, 0) < cilovyJas(.95, s, 0));
  assert.ok(cilovyJas(1, s, .6) < cilovyJas(1, s, 0));
});
