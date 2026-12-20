import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nejblizsiPopis, vybaveniUlic, omezVybaveni } from '../assets/planeta/ulice.js';
import { okoliTerenu, texturaTerenu } from '../assets/planeta/podlozi.js';
import { materialPovrchu } from '../assets/planeta/povrchy.js';
import { ShaderLib } from '../assets/vendor/three-187/three.module.js';

const vrstva = (...prvky) => ({ length: prvky.length, extent: 4096, feature: k => prvky[k] });
const prvek = (type, properties, ...p) => ({ type, properties, loadGeometry: () => [p] });

test('Název místa z nejbližšího úseku ulice nebo z okolní obce', () => {
  const cesta = prvek(2, { name: 'Most' }, [-100, 8], [110, 8]);
  const jina = prvek(2, { name: 'U školy' }, [16, 0], [16, 25]);
  const slepa = prvek(2, { name: 'Na konci' }, [90, 0], [190, 0]);
  const place = vrstva(prvek(1, { name: 'Wien', 'name:cs': 'Vídeň' }, [0, 0]));
  const najdi = (v) => nejblizsiPopis({ transportation_name: v, place }, p => p);
  assert.equal(najdi(vrstva(jina, cesta)).nazev, 'Most');
  assert.equal(najdi(vrstva(cesta, jina)).vzdalenost, 8);
  assert.equal(najdi(vrstva(slepa)).nazev, 'Vídeň');
  assert.equal(nejblizsiPopis({}, p => p), undefined);
});

test('Vybavení na hranici dlaždic se neopakuje a má omezený rozpočet', () => {
  const v = vrstva(prvek(1, { class: 'shop' }, [12, 4]), prvek(1, { class: 'bollard' }, [13, 10]),
    prvek(1, { class: 'bus', subclass: 'bus_stop' }, [8, 8]), prvek(1, { class: 'bus', subclass: 'bus_station' }, [7, 8]),
    prvek(1, { class: 'waste_basket', indoor: 1 }, [6, 8]));
  assert.deepEqual(vybaveniUlic(v, p => p, [0, 0, 13, 15]), [{ x: 8, z: 8, druh: 'bus' }]);
  assert.deepEqual(vybaveniUlic(v, p => p, [13, 0, 19, 15]), [{ x: 13, z: 10, druh: 'bollard' }]);
  const body = Array.from({length: 2400}, (_, i) => ({x: 2399-i, z: 0, druh: 'bollard'}));
  omezVybaveni(body);
  assert.equal(body.length, 1200);
  assert.equal(body[0].x, 0);
});

test('Skály stíní dolinu, odhad městského povrchu respektuje mapovaný park', () => {
  const d = { size: 15, step: 8, heights: new Float32Array(225).fill(10) };
  const k = new Uint8Array(225);
  k[114] = 30; k[110] = 102; k[109] = 101;
  const prazdno = () => -Infinity;
  const plan = okoliTerenu(d, prazdno, k);
  assert.equal(plan.stiny[112], 1);
  assert.equal(plan.povrchy[224], 0);
  d.heights[111] = 34;
  assert.ok(okoliTerenu(d, prazdno, k).stiny[112] < .95);
  const mesto = okoliTerenu(d, x => Math.abs(x) >= 24 ? 30 : -Infinity, k);
  assert.ok(mesto.povrchy[224] > .6);
  assert.equal(mesto.povrchy[228], 0);
  assert.equal(mesto.povrchy[220], 1);
  assert.equal(mesto.povrchy[219], 1);
  assert.equal(k[112], 0);
});

test('Rastr povrchu se sdílí, každá scéna uvolní svoji GPU texturu', () => {
  const pixely = texturaTerenu();
  assert.equal(pixely.length, 256 * 256 * 4);
  assert.equal(texturaTerenu(), pixely);
  const mat = materialPovrchu(false, { posun: [-1024, 2048], pas: 'sucho' });
  const shader = { ...ShaderLib.lambert, uniforms: {} };
  mat.onBeforeCompile(shader);
  assert.deepEqual(shader.uniforms.posun.value.toArray(), [-1024, 2048]);
  // Test načítá modul bez ?v, zatímco materiál používá aktuální verzovaný import.
  assert.deepEqual(shader.uniforms.zrno.value.image.data, pixely);
  const druhy = materialPovrchu(false, { posun: [0, 0], pas: 'tropy' });
  const dalsi = { ...ShaderLib.lambert, uniforms: {} };
  druhy.onBeforeCompile(dalsi);
  assert.equal(dalsi.uniforms.zrno.value.image.data, shader.uniforms.zrno.value.image.data);
  assert.notEqual(dalsi.uniforms.zrno.value, shader.uniforms.zrno.value);
  druhy.dispose();
  let uvolneno = 0;
  shader.uniforms.zrno.value.addEventListener('dispose', () => uvolneno++);
  mat.dispose();
  assert.equal(uvolneno, 1);
});
