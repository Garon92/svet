// Srovnání leteckého snímku s mapou: společný posun domů, doplněné domy, dlaždice a letadla.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { cteniSnimku, posunDomu, srovnejMapu } from '../assets/planeta/posun-mapy.js';
import { umisteni } from '../assets/planeta/letecky-mapa.js';
import { letecky } from '../assets/planeta/letecky.js';
import { najdiLetadla } from '../assets/planeta/letadla-misto.js';
import { vypln } from '../assets/planeta/letadla-snimek.js';

const N = 1024, KROK = 1.5;
const nahoda = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const daleko = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Město s domy různé výšky a barvy. Na snímku stojí každá střecha posunutá o „posun“
// a k tomu o „naklon“ na metr výšky, v zrnu, jaké má skutečná fotka.
function mesto({ posun = [0, 0], naklon = [0, 0], rad = 12, jednobarevne, semeno = 5 } = {}) {
  const l = nahoda(semeno), rgba = new Uint8ClampedArray(N * N * 4), domy = [];
  for (let k = 0; k < N * N; k++) { const s = 96 + Math.floor(l() * 14); rgba.set([s, s, s - 6, 255], 4 * k); }
  for (let i = 0; i < rad; i++) for (let j = 0; j < rad; j++) {
    const x = (i - rad / 2) * 43 + 14 * l(), z = (j - rad / 2) * 40 + 14 * l(), a = 5 + 5 * l(), b = 4 + 5 * l(), uhel = .5 * l() - .25, h = 4 + 15 * l();
    const [c, s] = [Math.cos(uhel), Math.sin(uhel)], p = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), barva = l() < .5 ? [190, 120, 90] : [205, 204, 200];
    domy.push({ p, h });
    if (jednobarevne) continue;
    vypln([p.map(([u, v]) => [N / 2 + (u + posun[0] + naklon[0] * h) / KROK - .5, N / 2 + (v + posun[1] + naklon[1] * h) / KROK - .5])], N, N, k => { for (let q = 0; q < 3; q++) rgba[4 * k + q] = barva[q] + Math.floor(l() * 14); });
  }
  // Ostrost skutečné fotky: hrana střechy se rozlije přes sousední body.
  const ostre = rgba.slice();
  for (let k = N + 1; k < N * N - N - 1; k++) for (let q = 0; q < 3; q++) {
    let s = 0;
    for (const d of [-N - 1, -N, -N + 1, -1, 0, 1, N - 1, N, N + 1]) s += ostre[4 * (k + d) + q];
    rgba[4 * k + q] = s / 9;
  }
  return { domy, snimek:{ rgba, n:N, krok:KROK, dx:0, dz:0 } };
}
const kopie = domy => domy.map(d => ({ ...d, p:d.p.map(b => [...b]) }));

test('Společný posun domů se najde i na snímku, který se k tomu naklání', () => {
  for (const [posun, naklon] of [[[4.5, -3], [0, 0]], [[-3, 4.5], [.2, -.1]], [[1.5, 3], [-.1, .16]]]) {
    const { domy, snimek } = mesto({ posun, naklon }), v = posunDomu(domy, snimek);
    assert.ok(v, 'posun se nenašel: ' + posun);
    // Velký posun i náklon hledání mírně podcení, výška domů je v mapě jen přibližná.
    assert.ok(daleko(v, posun) < 1.3, `${v} místo ${posun}`);
  }
});

test('Náklon, jednobarevná fotka ani cizí domy posun nepředstírají', () => {
  for (const naklon of [[0, 0], [.25, -.1], [-.18, .22]]) {
    const { domy, snimek } = mesto({ naklon });
    assert.equal(posunDomu(domy, snimek), null, 'náklon ' + naklon);
  }
  const prazdno = mesto({ jednobarevne:true });
  assert.equal(posunDomu(prazdno.domy, prazdno.snimek), null);
  const jine = mesto({ semeno:91 });
  assert.equal(posunDomu(jine.domy, mesto().snimek), null);
});

test('Další svět převezme posun z předchozího, dokud ho snímek nevyvrátí', () => {
  const { domy, snimek } = mesto({ posun:[4.5, -3] }), minule = [3.6, -2.4];
  assert.equal(posunDomu(domy, snimek, undefined, minule), minule, 'malý rozdíl by obraz jen rozkýval');
  assert.ok(daleko(posunDomu(domy, snimek, undefined, [1.5, -1]), [4.5, -3]) < 1.1, 'větší rozdíl už za opravu stojí');
  assert.ok(daleko(posunDomu(domy, snimek, undefined, null), [4.5, -3]) < 1.1, 'minule se nenašlo nic, teď je posun zřetelný');
  assert.equal(posunDomu(mesto().domy, mesto().snimek, undefined, [6, 6]), null, 'starý posun tady neplatí');
  // Ve volné krajině není na čem měřit.
  assert.equal(posunDomu(domy.slice(0, 20), snimek, undefined, minule), minule);
  assert.equal(posunDomu(domy.slice(0, 20), snimek), null);
});

test('Snímek se posune na mapu a doplněné domy na snímek', () => {
  const { domy, snimek } = mesto({ posun:[4.5, -3] }), orto = cteniSnimku(snimek, 'esri'), strecha = domy.find(d => d.p.length === 4), stred = strecha.p.reduce(([a, b], [x, z]) => [a + x / 4, b + z / 4], [0, 0]);
  const pred = orto(stred[0] + 4.5, stred[1] - 3);
  // Rozpoznané domy mají vlastní chybu polohy, tady tři metry na východ.
  const doplnene = kopie(domy).map(d => ({ ...d, p:d.p.map(([x, z]) => [x + 3, z]) })), v = srovnejMapu(domy, doplnene, orto);
  assert.equal(v.zdroj, 'esri');
  assert.ok(daleko(v.snimek, [4.5, -3]) < 1.1 && daleko(v.doplnene, [-3, 0]) < 1.6, JSON.stringify(v));
  assert.deepEqual([snimek.dx, snimek.dz], v.snimek);
  assert.deepEqual(snimek.posun, v.snimek);
  assert.ok(orto(...stred) !== undefined && pred !== undefined);
  assert.ok(doplnene.every((d, i) => daleko(d.p[0], domy[i].p[0]) < 1.6), 'doplněný dům neleží na svém');
  // Ulice a domy z mapy zůstávají, kde jsou, hýbe se jen fotka.
  assert.deepEqual(domy, mesto({ posun:[4.5, -3] }).domy);
});

test('Posun od jiného vydavatele snímků se nepřebírá a bez snímku se nic neděje', () => {
  const { domy, snimek } = mesto(), minule = { zdroj:'cz', snimek:[6, 6], doplnene:null }, orto = cteniSnimku(snimek, 'esri');
  assert.deepEqual(srovnejMapu(domy.slice(0, 10), [], orto, minule), { zdroj:'esri', snimek:null, doplnene:null });
  assert.equal(snimek.posun, undefined);
  assert.deepEqual(srovnejMapu(domy.slice(0, 10), undefined, orto, { ...minule, zdroj:'esri' }).snimek, [6, 6]);
  assert.deepEqual([snimek.dx, snimek.dz], [6, 6]);
  assert.equal(srovnejMapu(domy, [], undefined), null);
});

test('Dlaždice pro oko hráče se posunou stejně jako snímek pro výpočet', () => {
  const misto = [33.34, 35.177], bez = umisteni(misto, 18, 6), s = umisteni(misto, 18, 6, [4.5, -3]), m = bez.misto[2];
  assert.deepEqual(s.zaklad, bez.zaklad);
  assert.ok(Math.abs(s.misto[0] - bez.misto[0] - 4.5 * m) < 1e-9 && Math.abs(s.misto[1] - bez.misto[1] + 3 * m) < 1e-9);
  assert.deepEqual(umisteni(misto, 18, 6, undefined), bez);
  const vrstva = letecky({ uspora:false, internet:() => true, vlakno:() => ({ postMessage() {}, terminate() {} }) }), poloha = posunMapy => vrstva.svet(misto, { posunMapy }, {}).uniformy.mistoDetailu?.value.toArray();
  const puvodni = poloha();
  assert.ok(puvodni, 'vrstva nevrátila umístění dlaždic');
  // Kde snímek sedí, přijde místo posunu null. Přistání na tom dřív skončilo.
  assert.deepEqual(poloha(null), puvodni);
  assert.deepEqual(poloha({ zdroj:'esri', snimek:null, doplnene:[1, 2] }), puvodni);
  assert.ok(Math.abs(poloha({ zdroj:'esri', snimek:[4.5, -3], doplnene:null })[0] - puvodni[0] - 4.5 * m) < 1e-6);
  vrstva.zrus();
});

test('Letadla nalezená před srovnáním se posunou s ním, záplaty zůstanou na dlaždicích', async () => {
  const najdi = async posun => {
    const { snimek } = mesto({ rad:0 }), orto = cteniSnimku(snimek, 'esri'), surovy = { ...snimek, rgba:snimek.rgba.slice() };
    const a = { typ:'uzky', x:100, z:-50, smer:.4, meritko:1, pred:0, zad:0, jistota:9 }, nalez = Promise.resolve({ nove:[a], rozsah:[-700, -700, 700, 700], surovy, apron:[] });
    if (posun) orto.posun(...posun);
    return najdiLetadla({ buildings:[], roads:[], orto, letiste:{ drahy:[], pojezdy:[], plochy:[], brany:[], arealy:[] } }, { mrizka:[0, 0], nalez });
  };
  const bez = await najdi(), s = await najdi([4.5, -3]), [p] = bez.mista, [q] = s.mista;
  assert.ok(daleko([q.x + 4.5, q.z - 3], [p.x, p.z]) < 1e-9, JSON.stringify([p, q]));
  assert.deepEqual(s.rozsah, [-704.5, -697, 695.5, 703]);
  // Obraz pod letadlem se zahladí na tomtéž místě fotky, ať je mapa posunutá, nebo ne.
  assert.ok(bez.zaplaty.length && s.zaplaty.length === bez.zaplaty.length);
  s.zaplaty.forEach((z, i) => assert.ok(daleko([z.x0, z.z0], [bez.zaplaty[i].x0, bez.zaplaty[i].z0]) < 2.2, 'záplata je jinde než vyfocené letadlo'));
});
