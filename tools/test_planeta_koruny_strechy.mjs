// Mapa korun občas vidí les nad plechovými střechami. Skutečné stromy musí zůstat.
import assert from './tvrzeni.mjs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { falesneKoruny, opravKoruny } from '../assets/planeta/koruny-strechy.js';

const size = 129, step = 8;
// Hustá zástavba: domy 10 × 12 metrů, mezi nimi uličky a každých 80 metrů ulice.
function mesto({ koruna, pokryv = () => 50 }) {
  const buildings = [];
  for (let x = -500; x < 490; x += 14) for (let z = -500; z < 488; z += 16)
    if (Math.abs(x % 84) > 12) buildings.push({ p: [[x, z], [x + 10, z], [x + 10, z + 12], [x, z + 12]] });
  const cover = new Uint8Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) cover[j * size + i] = pokryv((i - 64) * step, (j - 64) * step);
  const mapa = new Set(buildings.map(b => b.p[0].join())), dum = (x, z) => {
    const a = -500 + 14 * Math.floor((x + 500) / 14), b = -500 + 16 * Math.floor((z + 500) / 16);
    return x < a + 10 && z < b + 12 && mapa.has([a, b].join());
  };
  const data = { size, step, cover, buildings };
  data.koruna = (x, z) => koruna(x, z, dum);
  data.nizkaKoruna = data.koruna;
  return data;
}
const les = (x, z) => x < 0;
const vzorek = [];
// Okraj lesa u nulového poledníku scény vynecháme, tam má čtverec korun jen kousek.
for (let x = -470; x <= 470; x += 21) for (let z = -470; z <= 470; z += 23) if (Math.abs(x) > 40) vzorek.push([x, z]);
const korun = data => vzorek.filter(([x, z]) => data.koruna(x, z) >= 3).length;

test('Koruny rozlité přes střechy i uličky bez zeleně v pokryvu zmizí', () => {
  const data = mesto({ koruna: (x, z) => les(x, z) ? 8 : 0 }), pred = korun(data);
  const n = opravKoruny(data);
  assert.ok(pred > 300 && n > 3000);
  assert.ok(korun(data) < .03 * pred, `${korun(data)} z ${pred}`);
  assert.equal(data.nizkaKoruna(-200, 10), 0);
});

test('Stromy v ulicích a ve dvorech zůstanou, i když je družice nerozliší', () => {
  // Koruna občas přesáhne i nad střechu, vedle domů je ale mnohem častější.
  const data = mesto({ koruna: (x, z, dum) => (dum(x, z) ? Math.floor(x / 5) % 7 === 0 : Math.floor(x / 9 + z / 7) % 2 === 0) ? 9 : 0 }), pred = korun(data);
  assert.equal(falesneKoruny(data), undefined);
  assert.equal(opravKoruny(data), 0);
  assert.equal(korun(data), pred);
});

test('Vilová čtvrť pod velkými stromy zůstane zelená', () => {
  const data = mesto({ koruna: () => 14, pokryv: () => 10 }), pred = korun(data);
  assert.equal(opravKoruny(data), 0);
  assert.equal(korun(data), pred);
});

test('Park uprostřed falešného lesa přežije', () => {
  const park = (x, z) => Math.hypot(x + 250, z) < 70, dvur = (x, z) => Math.hypot(x + 400, z + 300) < 9;
  const data = mesto({ koruna: (x, z) => les(x, z) ? 8 : 0, pokryv: (x, z) => park(x, z) || dvur(x, z) ? 10 : 50 });
  data.buildings = data.buildings.filter(b => !park(b.p[0][0] + 5, b.p[0][1] + 6));
  opravKoruny(data);
  assert.equal(data.koruna(-250, 0), 8);
  assert.equal(data.koruna(-250, 40), 8);
  assert.equal(data.koruna(-420, 200), 0);
  // Jediný zelený dvůr mezi falešnými korunami si strom nechá.
  assert.equal(data.koruna(-400, -300), 8);
  assert.equal(data.koruna(-400, -270), 0);
});

test('Uvnitř falešného lesa zmizí koruny i tam, kde mapě chybí domy', () => {
  // Dva sousední čtverce bez jediného domu, kolem dokola hustá zástavba pod falešnými korunami.
  const dira = (x, z) => x > -320 && x < -215 && z > -40 && z < 60;
  const bez = pokryv => { const d = mesto({ koruna: (x, z) => les(x, z) ? 8 : 0, pokryv }); d.buildings = d.buildings.filter(b => !dira(b.p[0][0] + 5, b.p[0][1] + 6)); opravKoruny(d); return d; };
  assert.equal(bez(() => 50).koruna(-265, 10), 0);
  assert.equal(bez((x, z) => dira(x, z) ? 10 : 50).koruna(-265, 10), 8);
  // Alej u falešného lesa zůstane, její koruny stojí mimo střechy.
  const alej = mesto({ koruna: (x, z, dum) => les(x, z) ? 8 : !dum(x, z) && x > 60 ? 9 : 0 }), pred = vzorek.filter(([x, z]) => x > 110 && alej.koruna(x, z) >= 3).length;
  opravKoruny(alej);
  assert.equal(vzorek.filter(([x, z]) => x > 110 && alej.koruna(x, z) >= 3).length, pred);
});

// Snímek po půldruhém metru: střechy a země v barvě města, stromy tmavě zelené, pod závojem.
function snimek(barva, zavoj = [0, 0, 0]) {
  const n = 720, krok = 1.5, rgba = new Uint8ClampedArray(4 * n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = barva((i + .5 - n / 2) * krok, (j + .5 - n / 2) * krok), p = 4 * (j * n + i);
    for (let k = 0; k < 3; k++) rgba[p + k] = zavoj[k] + c[k] * (1 - zavoj[k] / 255);
    rgba[p + 3] = 255;
  }
  return { obraz: { rgba, n, krok, dx: 0, dz: 0 } };
}

test('Strom mezi střechami zachrání letecký snímek, zelenavý stín v závoji ne', () => {
  const dvory = [[-300, -200], [-180, 60], [-90, 250]], strom = (x, z) => dvory.some(([a, b]) => Math.hypot(x - a, z - b) < 14);
  const ulice = (x, z) => ((z + 500) % 16 + 16) % 16 > 12 || ((x + 500) % 14 + 14) % 14 > 10;
  const barva = (x, z) => strom(x, z) ? [38, 62, 30] : ulice(x, z) ? [30, 30, 32] : Math.floor(x / 14) % 3 ? [150, 140, 128] : [120, 84, 66];
  for (const zavoj of [[0, 0, 0], [26, 40, 24]]) {
    const data = mesto({ koruna: (x, z) => les(x, z) ? 8 : 0 });
    data.orto = snimek(barva, zavoj);
    const pred = korun(data), n = opravKoruny(data);
    assert.ok(n > 3000, `${n}`);
    for (const [a, b] of dvory) assert.equal(data.koruna(a, b), 8, `${a}, ${b}, závoj ${zavoj}`);
    assert.ok(korun(data) < .08 * pred, `${korun(data)} z ${pred}, závoj ${zavoj}`);
    assert.equal(data.koruna(-400, -300), 0);
  }
  // Snímek mimo výřez nic nezachrání ani nerozbije.
  const data = mesto({ koruna: (x, z) => les(x, z) ? 8 : 0 });
  data.orto = { obraz: { rgba: new Uint8ClampedArray(4 * 64 * 64), n: 64, krok: 1.5, dx: 5000, dz: 0 } };
  opravKoruny(data);
  assert.equal(data.koruna(-300, -200), 0);
});

test('Volná krajina a místo bez dat se nemění', () => {
  const data = mesto({ koruna: () => 12 });
  data.buildings = data.buildings.slice(0, 3);
  assert.equal(opravKoruny(data), 0);
  assert.equal(data.koruna(0, 0), 12);
  assert.equal(opravKoruny({ size, step, buildings: [], koruna: () => 5 }), 0);
  assert.equal(opravKoruny({ size, step, cover: new Uint8Array(size * size), buildings: [] }), 0);
  // Neznámá výška zůstane neznámá, z mapy korun nevznikne ani nezmizí nic navíc.
  const dira = mesto({ koruna: (x, z) => z > 0 ? undefined : les(x, z) ? 8 : 0 });
  opravKoruny(dira);
  assert.equal(dira.koruna(-200, 100), undefined);
  assert.equal(dira.koruna(-200, 8), undefined);
  assert.equal(dira.koruna(-200, -8), 0);
});

test('Filtr se použije až po spojení pokryvu a budov', async () => {
  const svet = await readFile(new URL('../assets/planeta/svet.js', import.meta.url), 'utf8');
  const i = svet.indexOf('info.falesneKoruny = opravKoruny(data);'), spojeni = svet.indexOf('spojDomy(data,sektory,podil);'), doplneni = svet.indexOf('await dokresli(data,podil,');
  assert.ok(spojeni > 0 && doplneni > spojeni && i > doplneni, 'koruny se čistí až nad dokreslenými domy');
  assert.ok(i > svet.indexOf('porost(vegetace,web,pokryvZeme)') && i > svet.indexOf('dokonciPodrobnosti(data);') && i > svet.indexOf('data.orto = await letecky;'));
  assert.ok(i < svet.indexOf('data.vyskyDomu = vysky;'));
});
