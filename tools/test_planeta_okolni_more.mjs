// node tools/test_planeta_okolni_more.mjs – hladina moře v okolí přistání, bez sítě.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bezPlosiny, usadOstruvky, srovnejMore } from '../assets/planeta/okolni-more.js';

const mapa = (n, krok, f, druh) => {
  const pole = new Float32Array(n * n), voda = new Uint8Array(n * n), r = (n - 1) / 2;
  for (let k = 0; k < n * n; k++) {
    const x = (k % n - r) * krok, z = (Math.floor(k / n) - r) * krok;
    pole[k] = f(x, z);
    voda[k] = druh(x, z);
  }
  return { n, krok, pole, voda };
};
const v = ({ n, krok, pole }, x, z) => pole[Math.round(x / krok) + (n - 1) / 2 + (Math.round(z / krok) + (n - 1) / 2) * n];

// Západ je moře, na východě jezero, polder a kopce.
const druh = (x, z) => x < -300 ? 1 : x > 1500 && x < 2500 && Math.abs(z) < 500 ? 2 : 0;
const okoli = (x, z) => druh(x, z) === 2 ? z > 100 ? -20 : 35 : x < -300 ? (z > 0 ? 90 + x / 100 : -40) : x < 700 ? -4 : 12 + x / 100;

test('Falešný svah v moři klesne pod hladinu, polder se zvedne, jezero zůstane', () => {
  const dalka = mapa(161, 64, okoli, druh), predhuri = mapa(193, 64, okoli, druh), pohori = mapa(257, 320, okoli, druh);
  const data = { predhuri, pohori, dalka: dalka.pole };
  srovnejMore(data);
  for (const m of [predhuri, pohori, dalka]) {
    assert.equal(v(m, -2560, 2560), -1.5, 'falešná souš v moři');
    assert.equal(v(m, -2560, -2560), -40, 'mořské dno');
    assert.equal(v(m, 320, 0), 1, 'nízká souš');
    assert.deepEqual([v(m, 1920, 0), v(m, 1920, 320)], [35, -20], 'jezera');
    assert.ok(Math.abs(v(m, 3840, 2560) - 50.4) < .1, 'kopec');
  }
  assert.ok(!('voda' in predhuri) && !('voda' in pohori));
});

test('Skutečná proláklina v dálce hladinu moře nedostane', () => {
  const nizko = (x, z) => druh(x, z) === 1 ? 5 : x > 20000 ? -120 : 30;
  const pohori = mapa(257, 320, nizko, druh);
  srovnejMore({ pohori });
  assert.equal(v(pohori, 25600, 0), -120);
  assert.equal(v(pohori, -25600, 0), -1.5);
});

test('Bez mapy vody i bez moře v ní se výšky nemění', () => {
  for (const uprav of [m => { delete m.voda; }, m => m.voda.fill(0), m => m.voda.fill(2)]) {
    const predhuri = mapa(193, 64, okoli, druh), pohori = mapa(257, 320, okoli, druh), dalka = mapa(161, 64, okoli, druh).pole;
    const pred = [predhuri.pole.slice(), pohori.pole.slice(), dalka.slice()];
    uprav(predhuri);
    uprav(pohori);
    srovnejMore({ predhuri, pohori, dalka });
    assert.deepEqual([predhuri.pole, pohori.pole, dalka], pred);
    assert.ok(!('voda' in predhuri) && !('voda' in pohori));
  }
  srovnejMore({});
});

// Fjord široký 700 metrů. Místo hladiny je plošina, která přesahuje na břeh.
const N = 321, fjord = x => Math.abs(x) < 350, breh = x => 2 + (Math.abs(x) - 350) * .5;
const skutecny = (x, z) => fjord(x) ? 0 : breh(x) + 6 * Math.sin(z / 90) ** 2;
const vyrez = (f, step = 8) => mapa(N, step, f, x => fjord(x) ? 1 : 0);

test('Plošina místo hladiny fjordu zmizí i z břehu a nezanechá zeď', () => {
  const plosina = (x, z) => Math.abs(x) < 350 + 70 + 40 * Math.sin(z / 200) ? 235 + 4 * Math.sin(x / 50) : skutecny(x, z);
  const m = vyrez(plosina), data = { heights: m.pole, size: N, step: 8, cover: Uint8Array.from(m.voda, d => d ? 81 : 30), meta: {} };
  srovnejMore(data);
  let nejvic = 0, schod = 0;
  for (let k = 0; k < N * N; k++) {
    const x = (k % N - 160) * 8, z = (Math.floor(k / N) - 160) * 8;
    if (fjord(x)) continue;
    nejvic = Math.max(nejvic, Math.abs(m.pole[k] - skutecny(x, z)));
    if (k % N && !fjord(x - 8)) schod = Math.max(schod, Math.abs(m.pole[k] - m.pole[k - 1]));
  }
  assert.ok(nejvic < 25, `odchylka od skutečného břehu ${nejvic.toFixed(1)} m`);
  assert.ok(schod < 14, `schod mezi políčky ${schod.toFixed(1)} m`);
  // Vzdálenější svah se nezmění vůbec.
  for (const x of [600, 904, 1200]) assert.equal(v(m, x, 400), Math.fround(skutecny(x, 400)));
});

test('Za hranicí stažených dlaždic výšky dál chybějí a břeh se od nich neodvodí', () => {
  // Podrobné okolí má výšky jen do 1 600 metrů, plošina sahá přes hranici.
  const siroky = x => Math.abs(x) < 900, uvnitr = (x, z) => Math.abs(x) <= 1600 && Math.abs(z) <= 1600;
  const pravda = x => siroky(x) ? 0 : 10 + (Math.abs(x) - 900) * .3;
  const m = mapa(161, 64, (x, z) => !uvnitr(x, z) ? NaN : Math.abs(x) < 1050 ? 235 : pravda(x), x => siroky(x) ? 1 : 0);
  const okraj = mapa(193, 64, x => pravda(x), x => siroky(x) ? 1 : 0);
  srovnejMore({ predhuri: okraj, dalka: m.pole });
  for (let k = 0; k < m.pole.length; k++) {
    const x = (k % 161 - 80) * 64, z = (Math.floor(k / 161) - 80) * 64;
    assert.equal(Number.isFinite(m.pole[k]), uvnitr(x, z), `${x},${z}: ${m.pole[k]}`);
    if (uvnitr(x, z)) assert.ok(siroky(x) ? m.pole[k] === -1.5 : Math.abs(m.pole[k] - pravda(x)) < 30, `${x},${z}: ${m.pole[k]}`);
  }
});

test('Útesy, skalní věže a zásobní reliéf zůstanou, jak jsou', () => {
  // Skála v moři je větší než nejmenší plošina, většina hladiny ale sedí.
  const utes = (x, z) => fjord(x) ? (Math.hypot(x - 100, z) < 100 ? 180 : 0) : 220;
  const m = vyrez(utes), pred = m.pole.slice(), cover = Uint8Array.from(m.voda, d => d ? 81 : 30);
  assert.equal(bezPlosiny(m.pole, N, 8, k => m.voda[k] === 1), 0);
  srovnejMore({ heights: m.pole, size: N, step: 8, cover, meta: {} });
  assert.deepEqual(m.pole, pred);
  // Svah rozmazaný přes úzký fjord není plošina, výšky v něm jsou různé.
  const uzky = vyrez(x => fjord(x) ? 160 + Math.abs(x) : 520), svah = uzky.pole.slice();
  assert.equal(bezPlosiny(uzky.pole, N, 8, k => uzky.voda[k] === 1), 0);
  assert.deepEqual(uzky.pole, svah);
  const zaloha = vyrez(() => 235), puvodni = zaloha.pole.slice();
  srovnejMore({ heights: zaloha.pole, size: N, step: 8, cover, meta: { zaloha: true } });
  assert.deepEqual(zaloha.pole, puvodni);
});

test('Jehla ze šumu klesne na nízký ostrůvek, skutečný ostrov si vrchol nechá', () => {
  const n = 193, pole = new Float32Array(n * n), voda = new Uint8Array(n * n).fill(1);
  const ostrov = (x0, z0, sirka, vyska, vedle) => {
    for (let z = z0 - 1; z <= z0 + sirka; z++) for (let x = x0 - 1; x <= x0 + sirka; x++) {
      const uvnitr = x >= x0 && x < x0 + sirka && z >= z0 && z < z0 + sirka, k = z * n + x;
      if (k < 0 || x < 0 || x >= n) continue;
      voda[k] = uvnitr ? 0 : 1;
      pole[k] = uvnitr ? vyska : vedle;
    }
    return z0 * n + x0;
  };
  const jehla = ostrov(40, 40, 2, 106, 134), skala = ostrov(80, 40, 2, 90, 6), stupen = ostrov(120, 40, 2, 14, 16);
  const velky = ostrov(60, 100, 9, 150, 160), naKraji = ostrov(0, 150, 2, 106, 134), strmy = ostrov(120, 80, 2, 90, 40);
  // Kousek ostrova nebo moře vedle něj leží za hranicí stažených dlaždic.
  const useknuty = ostrov(150, 100, 2, 106, 134), uHranice = ostrov(150, 130, 2, 106, 134);
  pole[useknuty + 1] = pole[uHranice - 1] = NaN;
  usadOstruvky(pole, n, 64, k => voda[k] === 1);
  assert.ok(pole[jehla] > 3 && pole[jehla] < 15, `jehla ${pole[jehla]}`);
  assert.deepEqual([skala, stupen, velky, naKraji, strmy, useknuty, uHranice].map(k => pole[k]), [90, 14, 150, 106, 90, 106, 106]);
});
