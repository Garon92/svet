import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { nejblizsiPopis, jmenoParku, vybaveniUlic, omezVybaveni } from '../assets/planeta/ulice.js';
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

test('Na vodě pojmenuje místo jezero nebo řeka, v divočině park a vzdálenější obec', () => {
  const kolem = (r, t) => prvek(3, t, [-r, -r], [r, -r], [r, r], [-r, r]);
  const popis = v => nejblizsiPopis(v, p => p)?.nazev;
  const water = vrstva(kolem(900, { class: 'lake' })), obec = vrstva(prvek(1, { name: 'Telč', class: 'town' }, [1300, 0]));
  const water_name = vrstva(prvek(2, { name: 'Lake Naivasha', 'name:cs': 'Naivasha' }, [1500, 0], [1900, 0]));
  assert.equal(popis({ water, water_name, place: obec }), 'Naivasha');
  assert.equal(popis({ water_name, place: obec }), 'Okolí města Telč');
  assert.equal(popis({ water: vrstva(kolem(40, { class: 'river' })), waterway: vrstva(prvek(2, { name: 'Vltava', class: 'river' }, [0, -300], [9, 0])) }), 'Vltava');
  // Ostrov je díra v moři.
  const more = kolem(900, { class: 'ocean' });
  assert.equal(popis({ water: vrstva(more) }), 'Moře');
  assert.equal(popis({ water: vrstva({ ...more, loadGeometry: () => [...more.loadGeometry(), [[-50, -50], [50, -50], [50, 50], [-50, 50]]] }) }), undefined);
  const park = vrstva(kolem(900, { class: 'national_park', name: 'Serengeti National Park' }));
  assert.equal(popis({ park, place: obec }), 'Národní park Serengeti');
  assert.equal(popis({ park, place: vrstva(prvek(1, { name: 'Seronera', class: 'village' }, [200, 0])) }), 'Seronera');
  assert.equal(popis({ park: vrstva({ ...park.feature(0), loadGeometry: () => [[[100, 100], [200, 100], [200, 200]]] }) }), undefined);
});

test('Jména národních parků přeloží, cizí rezervace vynechá', () => {
  const np = name => jmenoParku({ name, class: 'national_park' });
  for (const [cizi, cesky] of [['Grand Canyon National Park', 'Grand Canyon'], ['Parque Nacional de los Picos de Europa', 'Picos de Europa'],
    ['Parque Nacional do Iguaçu', 'Iguaçu'], ['Parc national de la Vanoise', 'Vanoise'], ['Parc national des Écrins', 'Écrins'],
    ["Parco Nazionale d'Abruzzo", 'Abruzzo'], ['Parque Nacional Los Glaciares', 'Los Glaciares'], ['Nationalpark Hohe Tauern', 'Hohe Tauern'],
    ['Müritz-Nationalpark', 'Müritz'], ['Jotunheimen nasjonalpark', 'Jotunheimen'], ['Parque Nacional Danubio', 'Danubio']]) assert.equal(np(cizi), 'Národní park ' + cesky);
  assert.equal(np('Krkonošský národní park'), 'Krkonošský národní park');
  assert.equal(np('Tatranský národný park'), 'Tatranský národný park');
  assert.equal(np('NG/28 Moremi Game Reserve'), undefined);
  assert.equal(np('Прибайкальский национальный парк'), undefined);
  assert.equal(jmenoParku({ name: 'Loldia Farm Conservancy', class: 'sustainable' }), undefined);
  assert.equal(jmenoParku({ name: 'Chráněná krajinná oblast Křivoklátsko', class: 'protected_area' }), 'Chráněná krajinná oblast Křivoklátsko');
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

test('Srovnání snímků s hnědou zemí se počítá jen v suchých krajích', () => {
  const pocita = (domy, podnebi) => { const m = materialPovrchu(domy, { posun: [0, 0], pas: 'sucho', podnebi }); m.dispose(); return m.defines?.SUCHY_KRAJ === 1; };
  for (const domy of [false, true]) {
    assert.ok(pocita(domy, { leden: 12, cervenec: 34, srazky: 20 }), 'poušť');
    assert.ok(pocita(domy, { leden: 14, cervenec: 26, srazky: 560 }), 'polopoušť');
    assert.ok(!pocita(domy, { leden: 3, cervenec: 17, srazky: 800 }), 'vlhký kraj');
    assert.ok(!pocita(domy), 'neznámé podnebí');
  }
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
