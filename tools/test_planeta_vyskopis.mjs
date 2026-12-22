// node --test tools/test_planeta_vyskopis.mjs – dvě služby s výškami, bez internetu.
import { test, afterEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tridaMereni, bezSchodu } from '../assets/planeta/vyskopis.js';
import { zaplnDiry } from '../assets/planeta/podrobnosti.js';
import { online, mrizka } from '../assets/planeta/online.js';

const EIGER = [8.0053, 46.5776], K2 = [76.5133, 35.8808], NICE = [7.2700, 43.6950];
const puvodni = globalThis.fetch, dotazy = [];
let odpoved, vyska;
globalThis.fetch = async (url, volby) => {
  if (url.protocol === 'file:') return new Response(await readFile(url));
  dotazy.push(String(url));
  const r = await odpoved?.(String(url), volby);
  if (r) return r;
  const hlavni = /^https:\/\/tiles\.mapterhorn\.com\/(\d+)\/(\d+)\/(\d+)\.webp$/.exec(url);
  const zaloha = /\/terrarium\/(\d+)\/(\d+)\/(\d+)\.png$/.exec(url);
  if (!hlavni && !zaloha) return new Response('', { status: 503 });
  // Poloha dlaždice jako tři 32bitová čísla, strana podle služby.
  return new Response(new Uint32Array([hlavni ? 512 : 256, ...(hlavni || zaloha).slice(1).map(Number)]));
};
globalThis.createImageBitmap = async blob => {
  const [strana, z, x, y] = new Uint32Array(await blob.arrayBuffer());
  return { width: strana, height: strana, z, x, y, close() {} };
};
globalThis.OffscreenCanvas = class {
  getContext() { return this; }
  drawImage(o) { this.o = o; }
  getImageData(a, b, strana) {
    const { z, x, y } = this.o, d = new Uint8Array(strana * strana * 4);
    for (let j = 0, k = 0; j < strana; j++) for (let i = 0; i < strana; i++, k += 4) {
      const h = 32768 + vyska((x + (i + .5) / strana) / 2 ** z, (y + (j + .5) / strana) / 2 ** z, strana);
      d[k] = h >> 8; d[k + 1] = h & 255; d[k + 2] = h % 1 * 256;
    }
    return { data: d };
  }
};
afterEach(() => { dotazy.length = 0; odpoved = null; });
after(() => { globalThis.fetch = puvodni; delete globalThis.createImageBitmap; delete globalThis.OffscreenCanvas; });

const merc = ([lon, lat]) => [(lon + 180) / 360, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2];
// Šikmá rovina: jeden metr výšky na každých deset metrů k východu a dvacet k jihu.
function rovina(bod, zaklad = 1000) {
  const [X, Y] = merc(bod), m = 40075016.686 * Math.cos(bod[1] * Math.PI / 180);
  return (x, y) => zaklad + (x - X) * m / 10 + (y - Y) * m / 20;
}
const ocekavana = (i, j, stred, krok, zaklad = 1000) => zaklad + (i - stred) * krok / 10 + (j - stred) * krok / 20;

test('Mapa pokrytí zná země s vlastním měřením, družicový model i póly', async () => {
  for (const bod of [EIGER, [15.453, 49.1842], [139.7, 35.68], [-73.98, 40.76], [170.09, -43.6], [-19.02, 63.6]]) assert.ok(await tridaMereni(bod), String(bod));
  // Izraelský model je ze stejné družice jako světový, ale šumivější.
  for (const bod of [K2, [35.2137, 31.7683], [31.13, 29.98], [-43.2, -22.9], [0, 89.9], [0, -89.9], [-140, 0]]) assert.equal(await tridaMereni(bod), 0, String(bod));
});

test('V zemi s měřením stačí podrobné dlaždice hlavní služby', async () => {
  vyska = rovina(EIGER);
  const d = await online(EIGER), { tiles } = mrizka(EIGER, true);
  assert.ok(d.meta.mapterhorn && d.meta.laser && !d.meta.mapzen && !d.meta.gem15 && !d.meta.zaloha);
  assert.deepEqual(dotazy.filter(u => u.includes('mapterhorn.com/13/')).sort(), tiles.map(t => `https://tiles.mapterhorn.com/13/${t.x}/${t.j}.webp`).sort());
  assert.ok(!dotazy.some(u => /elevation-tiles-prod|gem-15/.test(u)));
  for (const [pole, n, krok] of [[d.heights, 321, 8], [d.dalka, 161, 64]]) for (let j = 1; j < n; j += 8) for (let i = 1; i < n; i += 8) {
    const v = pole[j * n + i];
    if (v === v) assert.ok(Math.abs(v - ocekavana(i, j, (n - 1) / 2, krok)) < .6, `${i} ${j}: ${v}`);
  }
});

test('Jinde stačí čtvrtina hrubší dlaždice a k ní se stáhne družicový terén', async () => {
  vyska = rovina(K2);
  const d = await online(K2), { tiles } = mrizka(K2, true);
  assert.ok(d.meta.mapterhorn && !d.meta.laser && !d.meta.mapzen);
  assert.ok(!dotazy.some(u => u.includes('mapterhorn.com/13/')) && dotazy.some(u => u.includes('gem-15')));
  assert.equal(dotazy.filter(u => u.includes('mapterhorn.com/12/')).length, new Set(tiles.map(t => (t.x >> 1) + '/' + (t.j >> 1))).size);
  for (let j = 1; j < 321; j += 16) for (let i = 1; i < 321; i += 16) assert.ok(Math.abs(d.heights[j * 321 + i] - ocekavana(i, j, 160, 8)) < .6);
});

test('Dlaždici mimo měření nahradí hrubší, nad oceánem je hladina nula', async () => {
  vyska = rovina(EIGER);
  odpoved = u => u.includes('mapterhorn.com/13/') && new Response('Tile not found', { status: 404 });
  const d = await online(EIGER);
  assert.ok(d.meta.mapterhorn && !d.meta.laser && !d.meta.mapzen && dotazy.some(u => u.includes('gem-15')));
  for (let j = 1; j < 321; j += 16) for (let i = 1; i < 321; i += 16) assert.ok(Math.abs(d.heights[j * 321 + i] - ocekavana(i, j, 160, 8)) < .6);
  odpoved = u => u.includes('mapterhorn.com') && new Response('Tile not found', { status: 404 });
  const more = await online([-140, 5]);
  assert.ok(more.meta.mapterhorn && !more.meta.zaloha && !dotazy.some(u => u.includes('elevation-tiles-prod/terrarium/13')));
});

test('Když hlavní služba selže nebo mlčí, výšky dodá záložní', async t => {
  vyska = rovina(NICE);
  odpoved = u => u.includes('mapterhorn.com') && new Response('', { status: 500 });
  const d = await online(NICE);
  assert.ok(d.meta.mapzen && !d.meta.mapterhorn && !d.meta.laser && !d.meta.zaloha);
  assert.ok(Math.abs(d.heights[160 * 321 + 160] - 1000) < .5);
  dotazy.length = 0;
  let prestala = 0;
  odpoved = (u, { signal }) => u.includes('mapterhorn.com') && new Promise((_, ne) => signal.addEventListener('abort', () => { prestala++; ne(new Error('Konec.')); }));
  const zac = performance.now(), ticho = await online(NICE);
  assert.ok(ticho.meta.mapzen && !ticho.meta.mapterhorn && !ticho.meta.zaloha && performance.now() - zac < 3500);
  assert.equal(prestala, dotazy.filter(u => u.includes('mapterhorn.com')).length, 'zbytečné dotazy se zruší');
  assert.ok(prestala);
});

test('Hlavní služba má přednost před rychlejší zálohou, jakmile něco posílá', async () => {
  vyska = (x, y, strana) => strana === 512 ? 700 : 300;
  odpoved = async (u, { signal }) => {
    if (!u.includes('mapterhorn.com/13/')) return;
    const [, z, x, y] = u.match(/(\d+)\/(\d+)\/(\d+)\.webp/).map(Number);
    const telo = new Uint8Array(new Uint32Array([512, z, x, y]).buffer);
    return new Response(new ReadableStream({ async start(c) {
      c.enqueue(telo.slice(0, 5));
      await new Promise(ok => setTimeout(ok, 1900));
      if (!signal.aborted) { c.enqueue(telo.slice(5)); c.close(); }
    } }));
  };
  const d = await online(EIGER);
  assert.ok(d.meta.laser && !d.meta.zaloha && d.heights.every(v => v === 700));
});

test('Zaokrouhlené výšky nedělají v rovině schody, skály a okraje zůstanou', () => {
  const n = 81, krok = .5, presne = (i, j) => 12 + i * .031 + j * .012 + (i > 40 ? 90 : 0);
  const pole = new Float32Array(n * n).map((_, k) => Math.round(presne(k % n, Math.floor(k / n)) / krok) * krok);
  pole[5 * n + 5] = NaN;
  const pred = pole.slice();
  bezSchodu(pole, n, krok);
  let schod = 0, schodu = 0, odchylka = 0;
  for (let j = 14; j < n - 14; j++) for (let i = 14; i < n - 14; i++) {
    const k = j * n + i;
    odchylka = Math.max(odchylka, Math.abs(pole[k] - pred[k]));
    if (i === 40) assert.ok(Math.abs(pole[k + 1] - pole[k] - 90) < 1);
    // U paty a hrany stěny rozhoduje jen polovina zaokrouhlení.
    if (Math.abs(i - 40) < 12) continue;
    schod = Math.max(schod, Math.abs(pole[k + 1] - pole[k]));
    schodu = Math.max(schodu, Math.abs(pred[k + 1] - pred[k]));
  }
  assert.ok(schodu === .5 && schod < .07, `schod ${schod}`);
  assert.ok(odchylka <= krok / 2 + 1e-4 && Number.isNaN(pole[5 * n + 5]) && Number.isFinite(pole[5 * n + 6]));
});

test('Díru v družicovém terénu vyplní posunutý základ bez schodu na okraji', () => {
  const n = 121, zaklad = new Float32Array(n * n), h = new Float32Array(n * n), ok = new Uint8Array(n * n);
  for (let k = 0; k < h.length; k++) {
    const x = k % n, y = Math.floor(k / n), dira = Math.hypot(x - 60, y - 55) < 25;
    const tvar = .4 * x + 15 * Math.sin(x / 11) * Math.cos(y / 13);
    zaklad[k] = tvar - 14 + .04 * y;
    h[k] = dira ? 0 : tvar;
    ok[k] = dira ? 0 : 8;
  }
  const d = zaplnDiry(zaklad, h, ok, n);
  for (let k = 0; k < h.length; k++) {
    const x = k % n, y = Math.floor(k / n), tvar = .4 * x + 15 * Math.sin(x / 11) * Math.cos(y / 13);
    assert.ok(Math.abs(zaklad[k] + d[k] - tvar) < (ok[k] ? .001 : 1), `${x} ${y}`);
    if (x) assert.ok(Math.abs(d[k] - d[k - 1]) < .2);
  }
  // Bez jediného platného bodu zůstane základ, jak je.
  assert.ok(zaplnDiry(zaklad, h, new Uint8Array(n * n), n).every(v => v === 0));
});
