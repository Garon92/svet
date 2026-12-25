// node tools/test_planeta_vlnobiti.mjs – pole vln pro hladinu a rozběh větru nad vodou, bez sítě.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { N, POMER, ROZSAH, rozbehVody, vlnobiti, vyskyVln } from '../assets/planeta/vlnobiti.js';

const odchylka = p => Math.sqrt(p.reduce((s, v) => s + v * v, 0) / p.length);

test('Dlaždice vln na sebe navazuje a nese sklon i výšku', () => {
  const h = vyskyVln(), d = vlnobiti(), svisle = [], pres = [];
  assert.equal(d.length, 4 * N * N);
  assert.equal(vlnobiti(), d, 'podruhé se nic nepočítá');
  for (let j = 0; j < N; j++) { pres.push(h[j * N] - h[j * N + N - 1]); svisle.push(h[j * N + 100] - h[j * N + 99]); }
  assert.ok(odchylka(pres) < 1.4 * odchylka(svisle), 'na okraji není schod');
  const kanal = k => Float64Array.from({ length:N * N }, (_, i) => (d[4 * i + k] - 128) / 127 * ROZSAH);
  const [sx, sz, vyska] = [0, 1, 2].map(kanal);
  assert.ok(Math.abs(odchylka(vyska) - 1) < .02 && Math.abs(Math.hypot(odchylka(sx), odchylka(sz)) - 1) < .02);
  assert.ok(odchylka(sx) > 1.3 * odchylka(sz), 'vlny běží hlavně jedním směrem');
  // Sklon v bajtech odpovídá rozdílu výšek sousedů, poměr obou zná shader jako konstantu.
  let shoda = 0;
  for (let i = 1; i < N - 1; i++) shoda = Math.max(shoda, Math.abs(sx[50 * N + i] - (vyska[50 * N + i + 1] - vyska[50 * N + i - 1]) * N / 2 * POMER));
  assert.ok(shoda < .13, 'sklon ' + shoda);
});

test('Hladinu netvoří pár pravidelných vln', () => {
  // Podíl jediné vlny na celé hladině. Tři pevné vlny měly každá přes pětinu a kreslily mřížku.
  const h = vyskyVln(), celkem = h.reduce((s, v) => s + v * v, 0) / N / N;
  let nejvic = 0;
  for (let j = -9; j <= 9; j++) for (let i = 0; i <= 9; i++) {
    if (!i && j <= 0) continue;
    let a = 0, b = 0;
    for (let k = 0; k < N * N; k++) { const f = 2 * Math.PI * (i * (k % N) + j * Math.floor(k / N)) / N; a += h[k] * Math.cos(f); b += h[k] * Math.sin(f); }
    nejvic = Math.max(nejvic, 2 * (a * a + b * b) / N ** 4 / celkem);
  }
  assert.ok(nejvic < .12, 'nejsilnější vlna ' + nejvic.toFixed(3));
});

test('Vlna se rozběhne na širém moři, v kanálu a za molem ne', () => {
  const n = 161, stred = 80, krok = 8;
  const mapa = voda => rozbehVody(Uint8Array.from({ length:n * n }, (_, k) => voda((k % n - stred) * krok, (Math.floor(k / n) - stred) * krok) ? 160 : 90), n, krok);
  const kde = (q, x, z) => q[2 * ((z / krok + stred) * n + x / krok + stred) + 1] / 255;
  assert.ok(kde(mapa(() => true), 0, 0) > .98, 'širé moře');
  assert.ok(kde(mapa(() => true), 640, -640) > .98, 'za okrajem světa moře pokračuje');
  const pobrezi = mapa(x => x > 0);
  assert.ok(kde(pobrezi, 8, 0) > .45 && kde(pobrezi, 8, 0) < .7, 'pláž ' + kde(pobrezi, 8, 0));
  assert.equal(kde(pobrezi, -80, 0), 0, 'na souši nic');
  // Na světové straně nezáleží, na opačném i jižním břehu vyjde totéž.
  const protejsi = [kde(mapa(x => x < 0), -8, 0), kde(mapa((x, z) => z > 0), 0, 8), kde(mapa((x, z) => z < 0), 0, -8)];
  assert.ok(protejsi.every(v => Math.abs(v - kde(pobrezi, 8, 0)) < .04), protejsi.join());
  assert.ok(kde(mapa(x => Math.abs(x) < 16), 0, 0) < .2, 'kanál');
  const pristav = mapa((x, z) => Math.abs(x) < 100 && Math.abs(z) < 100 || x >= 100 && Math.abs(z) < 20 || x > 300);
  assert.ok(kde(pristav, 0, 0) < .25 && kde(pristav, 480, 0) > .5, 'přístav a moře před ním');
  // Hloubka zůstane beze změny a bez vody se nic nepočítá.
  const sucho = rozbehVody(new Uint8Array(n * n).fill(77), n, krok);
  assert.ok(sucho.every((v, i) => v === (i % 2 ? 0 : 77)));
});
