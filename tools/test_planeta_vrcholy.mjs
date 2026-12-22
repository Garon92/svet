// node --test tools/test_planeta_vrcholy.mjs – výška štítů podle mapy, bez internetu.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from '../assets/vendor/three-187/three.module.js';
import { ctiVrcholy, uVrcholu, zvysVrcholy, vrcholyObzoru, spojVrcholy, vrcholyAtlasu } from '../assets/planeta/vrcholy.js';
import { terenMesta } from '../assets/planeta/podklad-mesta.js';
import { obzor } from '../assets/planeta/obzor.js';
import { online } from '../assets/planeta/online.js';

const N = 321, S = 160, KROK = 8;
const teren = (f, dalsi) => {
  const heights = Float32Array.from({ length: N * N }, (_, i) => f((i % N - S) * KROK, (Math.floor(i / N) - S) * KROK));
  return { size: N, step: KROK, waterLevel: 0, heights, cover: new Uint8Array(N * N).fill(60), vrcholy: [], meta: {}, ...dalsi };
};
const v = (d, x, z) => d.heights[(Math.round(z / KROK) + S) * N + Math.round(x / KROK) + S];
// Hora, kterou výškopis zakulatil: v mapě má 2 900 metrů, tady jen 2 500.
const oblik = (x, z, vrch = 700, r = 420) => 1800 + vrch * Math.exp(-((x * x + z * z) / r / r));

test('Z mapy bereme jen vrcholy a sopky, každý jednou', () => {
  const prvky = [['peak', 'Matterhorn', 4478, 10, 10], ['volcano', 'Etna', 3357, 20, 20], ['saddle', 'Sedlo', 2000, 30, 30], ['peak', 'Soused', 900, -5, 40],
    ['peak', 'Za okrajem', 900, 40, 4096], ['peak', '', undefined, 50, 50], ['peak', 'Stopy', 14692, 60, 60], ['ridge', 'Hřeben', 1500, 70, 70]];
  const vrstva = { length: prvky.length, extent: 4096, feature: k => ({ type: 1, properties: { class: prvky[k][0], name: prvky[k][1], ele: prvky[k][2] }, loadGeometry: () => [[{ x: prvky[k][3], y: prvky[k][4] }]] }) };
  const cil = [];
  ctiVrcholy(vrstva, p => [p.x, p.y], cil);
  assert.deepEqual(cil, [{ x: 10, z: 10, nazev: 'Matterhorn', ele: 4478 }, { x: 20, z: 20, nazev: 'Etna', ele: 3357, sopka: true }, { x: 60, z: 60, nazev: 'Stopy' }]);
  ctiVrcholy(undefined, null, cil);
  assert.equal(cil.length, 3);
});

test('Štít dosáhne výšky z mapy jedinou špičkou a okolí zůstane', () => {
  for (const [x, z] of [[0, 0], [403, -298], [-1270, 1270]]) {
    const d = teren((a, b) => oblik(a - x, b - z)), puvodni = d.heights.slice();
    d.vrcholy = [{ x, z, nazev: 'Štít', ele: 2900 }];
    assert.equal(zvysVrcholy(d), 1);
    const nej = Math.max(...d.heights);
    assert.ok(nej > 2896 && nej <= 2900, `vrchol ${nej}`);
    assert.ok(d.heights.filter(h => h > nej - 4).length < 4, 'z vrcholu se nesmí stát plošina');
    let zmen = 0;
    for (let i = 0; i < N * N; i++) {
      const r = Math.hypot((i % N - S) * KROK - x, (Math.floor(i / N) - S) * KROK - z);
      assert.ok(d.heights[i] >= puvodni[i]);
      if (r > 460) assert.equal(d.heights[i], puvodni[i]);
      if (d.heights[i] > puvodni[i] + 4) { zmen++; assert.equal(d.stit[i], 1); }
    }
    assert.ok(zmen > 300);
    // Od špičky svah všemi směry jen klesá.
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let k = 1; k < 50; k++) {
      const p = v(d, x + a * (k - 1) * KROK, z + b * (k - 1) * KROK), q = v(d, x + a * k * KROK, z + b * k * KROK);
      if (Number.isFinite(p) && Math.max(Math.abs(x + a * k * KROK), Math.abs(z + b * k * KROK)) < 1280) assert.ok(q < p + .01, `${a} ${b} ${k}: ${p} → ${q}`);
    }
  }
});

test('Výšce, která neodpovídá krajině, hra nevěří', () => {
  // Stopy místo metrů, kopec v rovině, výška cizí hory i údaj hluboko pod terénem.
  for (const [f, ele] of [[(x, z) => oblik(x, z), 8200], [(x, z) => 200 + 3 * Math.exp(-(x * x + z * z) / 9e4), 296], [(x, z) => oblik(x, z), 1100]]) {
    const d = teren(f), puvodni = d.heights.slice();
    d.vrcholy = [{ x: 0, z: 0, nazev: 'Omyl', ele }];
    assert.equal(zvysVrcholy(d), 0);
    assert.deepEqual(d.heights, puvodni);
    assert.ok(!('ele' in d.vrcholy[0]), 'nesprávnou výšku nesmí ani nikomu říct');
  }
});

test('Nejvíc sražený štít hra zvedne, výšku ve stopách nikdy', () => {
  const zvedne = (vrch, pokles, ele) => {
    const d = teren((x, z) => vrch - pokles * Math.min(1, Math.hypot(x, z) / 760));
    d.vrcholy = [{ x: 0, z: 0, nazev: 'Štít', ele }];
    return zvysVrcholy(d) && Math.max(...d.heights);
  };
  // Fitz Roy má v modelu 2 536 metrů a do 800 metrů od vrcholu klesne terén jen o 576.
  assert.ok(zvedne(2536, 576, 3405) > 3400);
  // Kopec, který stojí přímo u moře, je nad okolím nejvyšší, jak může být.
  for (const h of [20, 40, 150, 400, 1200]) assert.equal(zvedne(h, h, Math.round(h * 3.2808)), 0, `${h} m ve stopách`);
});

test('Kráter, bod pod vyšším hřebenem a přesně změřená hora se nezvednou', () => {
  const krater = (x, z) => { const r = Math.hypot(x, z); return r < 300 ? 3000 + r * .6 : 3180 - (r - 300) * .5; };
  const pripady = [
    ['kráter', krater, { x: 0, z: 0, ele: 3195, sopka: true }],
    ['pod hřebenem', x => 2000 + x * .9, { x: 0, z: 0, ele: 2100 }],
    ['už sedí', (x, z) => oblik(x, z), { x: 0, z: 0, ele: 2502 }],
    ['bez výšky', (x, z) => oblik(x, z), { x: 0, z: 0, nazev: 'Štít' }],
    ['mimo výřez', (x, z) => oblik(x, z), { x: 1500, z: 0, ele: 2900 }],
  ];
  for (const [jmeno, f, vrchol] of pripady) {
    const d = teren(f), puvodni = d.heights.slice();
    d.vrcholy = [vrchol];
    assert.equal(zvysVrcholy(d), 0, jmeno);
    assert.deepEqual(d.heights, puvodni, jmeno);
  }
  // Laser zná horu přesně, chybí mu nanejvýš samotná špička.
  for (const [ele, ano] of [[2540, 1], [2600, 0]]) {
    const d = teren((x, z) => oblik(x, z), { meta: { laser: true } });
    d.vrcholy = [{ x: 0, z: 0, ele }];
    assert.equal(zvysVrcholy(d), ano, String(ele));
  }
  const nouze = teren((x, z) => oblik(x, z), { meta: { zaloha: true } });
  nouze.vrcholy = [{ x: 0, z: 0, ele: 2900 }];
  assert.equal(zvysVrcholy(nouze), 0);
});

test('Jezero pod štítem zůstane vodorovné, jezírko na temeni skálu nedrží dole', () => {
  const dole = (x, z) => x > 180 && x < 420 && Math.abs(z) < 100, nahore = (x, z) => Math.abs(x) < 20 && Math.abs(z) < 20;
  const f = (x, z) => dole(x, z) ? 2150 : oblik(x, z);
  const d = teren(f), voda = [];
  for (let i = 0; i < N * N; i++) {
    const x = (i % N - S) * KROK, z = (Math.floor(i / N) - S) * KROK;
    if (dole(x, z) || nahore(x, z)) { d.cover[i] = 80; voda.push([i, dole(x, z)]); }
  }
  d.vrcholy = [{ x: 0, z: 0, ele: 2700 }];
  assert.equal(zvysVrcholy(d), 1);
  assert.ok(v(d, 0, 0) > 2696);
  for (const [i, jezero] of voda) {
    assert.equal(d.cover[i], jezero ? 80 : 60);
    if (jezero) assert.equal(d.heights[i], 2150);
  }
});

test('Srovnání terénu pod domy zvednutou skálu neubere', () => {
  // Zbytky staveb na temeni a osada pod ním, jako na Sigiriji.
  const buildings = [], dum = (x, z) => buildings.push({ p: [[x, z], [x + 9, z], [x + 9, z + 9], [x, z + 9]], h: 4 });
  for (let x = -60; x < 60; x += 20) for (let z = -60; z < 60; z += 20) dum(x, z);
  const priprav = () => {
    const d = teren((x, z) => 200 + 95 * Math.exp(-((x * x + z * z) / 150 ** 2)), { buildings, roads: [] });
    d.vrcholy = [{ x: 0, z: 0, nazev: 'Skála', ele: 363 }];
    assert.equal(zvysVrcholy(d), 1);
    return d;
  };
  const d = priprav(), pred = v(d, 0, 0);
  terenMesta(d);
  assert.ok(pred > 360 && v(d, 0, 0) === pred, `${pred} → ${v(d, 0, 0)}`);
  const bez = priprav();
  delete bez.stit;
  terenMesta(bez);
  assert.ok(v(bez, 0, 0) < pred - 20, 'bez ochrany by temeno zmizelo');
});

const okraj = () => {
  const body = new Float32Array(N * N * 3);
  for (let i = 0; i < N * N; i++) body.set([(i % N - S) * KROK, 10, (Math.floor(i / N) - S) * KROK], i * 3);
  return { body, barvy: body };
};

test('Špička je na obzoru správně vysoko a výřezu se nedotkne', () => {
  const n = 257, krok = 320;
  // Čtrnáct a čtyři kilometry daleko, výškopis ji zprůměroval o stovky metrů.
  for (const [x, z, ele, vrch] of [[13900, -2100, 3400, 2500], [-3000, 2600, 2300, 1700]]) {
    const pole = Float32Array.from({ length: n * n }, (_, i) => 400 + Math.max(0, vrch - 400 - .5 * Math.hypot((i % n - 128) * krok - x, (Math.floor(i / n) - 128) * krok - z)));
    const data = { size: N, step: KROK, pohori: { n, krok, pole }, waterLevel: 400 };
    for (const uspora of [false, true]) {
      const [bez, se] = [undefined, [{ x, z, ele }]].map(vrcholy => obzor(T, { ...data, vrcholy }, okraj(), uspora).geometry.attributes.position);
      const uhel = m => { let u = -9, kde; for (let i = 0; i < m.count; i++) { const a = m.getY(i) / Math.hypot(m.getX(i), m.getZ(i)); if (a > u) { u = a; kde = [m.getX(i), m.getZ(i)]; } } return [Math.atan(u) * 180 / Math.PI, kde]; };
      const d = Math.hypot(x, z), spravne = Math.atan((ele - 400 - d * d / 12742000) / d) * 180 / Math.PI, [ma, kde] = uhel(se), [melo] = uhel(bez);
      assert.ok(Math.abs(ma - spravne) < .5 && spravne - melo > 1.5, `${ma} místo ${spravne}, dřív ${melo}`);
      assert.ok(Math.abs(Math.atan2(kde[0], kde[1]) - Math.atan2(x, z)) < .02, 'směr');
      for (let i = 0; i < 1280; i++) assert.equal(se.getY(i), bez.getY(i));
      for (let i = 0; i < se.count; i++) assert.ok(se.getY(i) >= bez.getY(i) - .001 && se.getY(i) <= ele - 400);
    }
  }
});

test('Mapa a atlas se spojí, neznámý terén ani vrchol pod hřebenem se nezvedá', () => {
  const n = 257, krok = 320, S2 = 128;
  const pole = new Float32Array(n * n).fill(800);
  const hora = (x, z, h) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; pole[k] = Math.max(pole[k], h - .5 * Math.hypot((i - S2) * krok - x, (j - S2) * krok - z)); } };
  hora(9600, 0, 3000); hora(-19200, 0, 4000); hora(0, 16000, 3000);
  pole[(S2 - 60) * n + S2] = NaN;
  const mapa = [{ x: 9500, z: 100, nazev: 'Mont Cervin', ele: 3398 }, { x: 0, z: -19200, nazev: 'Neznámý', ele: 900 }];
  const atlas = [{ x: 9900, z: 0, nazev: 'Matterhorn', ele: 3400, atlas: true }, { x: -19200, z: 0, nazev: 'Sopka', ele: 3990, atlas: true }, { x: 0, z: 16000, nazev: 'Štít', ele: 3300, atlas: true }];
  const vse = vrcholyObzoru({ pohori: { n, krok, pole } }, mapa, atlas);
  assert.deepEqual(vse.map(w => w.nazev), ['Matterhorn', 'Sopka', 'Štít']);
  assert.ok(vse[0].x === 9500 && vse[0].ele === 3398 && vse[0].slavny && !('strop' in vse[0]));
  assert.equal(vse[1].strop, 4040);
  assert.deepEqual(vrcholyObzoru({}, mapa.map(w => ({ ...w })), atlas), []);
  // Ve výřezu platí podrobná mapa, jen jméno smí být české.
  const spolu = spojVrcholy({ vrcholy: [{ x: 300, z: 0, nazev: 'Cervin', ele: 3400 }, { x: 3000, z: 0, nazev: 'Soused', ele: 2000 }],
    stity: [{ x: 320, z: 10, nazev: 'Matterhorn', ele: 3402, slavny: true }, { x: 5000, z: 0, nazev: 'Daleký', ele: 3000 }] });
  assert.deepEqual(spolu.map(w => w.nazev), ['Matterhorn', 'Daleký']);
  assert.deepEqual(spojVrcholy({ stity: [{ x: 0, z: 0, nazev: 'Výprava' }] }).length, 1);
  assert.deepEqual(spojVrcholy({}), []);
  assert.equal(uVrcholu({ x: 99999, z: 0, ele: 100 }, { pole, n, krok }), undefined);
});

// ---- Stahování. Terén je v celé krajině stejně strmý nebo rovný.
const puvodni = globalThis.fetch, dotazy = [];
let sklon = 0, vadna = false;
after(() => { globalThis.fetch = puvodni; delete globalThis.createImageBitmap; delete globalThis.OffscreenCanvas; });

function dlazdiceVrcholu(prvky) {
  const cislo = c => c > 127 ? [c % 128 + 128, ...cislo(Math.floor(c / 128))] : [c], text = t => [...new TextEncoder().encode(t)];
  const pole = (klic, data) => [klic * 8 + 2, ...cislo(data.length), ...data];
  const klice = ['class', 'name', 'ele'], hodnoty = prvky.flatMap(([trida, nazev, ele]) => [pole(1, text(trida)), pole(1, text(nazev)), [4 * 8, ...cislo(ele)]]);
  return new Uint8Array(pole(3, [15 * 8, 2, ...pole(1, text('mountain_peak')), 5 * 8, ...cislo(4096), ...klice.flatMap(k => pole(3, text(k))), ...hodnoty.flatMap(h => pole(4, h)),
    ...prvky.flatMap(([, , , x, y], i) => pole(2, [...pole(2, [0, i * 3, 1, i * 3 + 1, 2, i * 3 + 2]), 3 * 8, 1, ...pole(4, [9, ...cislo(2 * x), ...cislo(2 * y)])]))]));
}

test('Vzdálené vrcholy se stahují jen do strmých hor a chybná dlaždice nic nepokazí', async () => {
  globalThis.fetch = async url => {
    if (url.protocol === 'file:') return new Response(await readFile(url));
    dotazy.push(String(url));
    if (url === 'https://tiles.openfreemap.org/planet') return Response.json({ tiles: [url + '/v1/{z}/{x}/{y}.pbf'] });
    if (/\/v1\/1[01]\//.test(url)) return new Response(vadna ? new Uint8Array([255, 255, 255]) : dlazdiceVrcholu([['peak', 'Zubatý štít', 2222, 2048, 2048]]));
    if (/\/v1\/14\//.test(url)) return new Response(dlazdiceVrcholu([['peak', 'Blízký', 1100, 2048, 2048], ['saddle', 'Sedlo', 900, 100, 100]]));
    if (/mapterhorn\.com.*webp$/.test(url)) return new Response(new Uint32Array([512, ...url.match(/(\d+)\/(\d+)\/(\d+)\.webp$/).slice(1).map(Number)]));
    return new Response('', { status: 503 });
  };
  globalThis.createImageBitmap = async blob => { const [w, z, x, y] = new Uint32Array(await blob.arrayBuffer()); return { width: w, height: w, z, x, y, close() {} }; };
  globalThis.OffscreenCanvas = class {
    getContext() { return this; }
    drawImage(o) { this.o = o; }
    getImageData(a, b, w) {
      const { z, y } = this.o, d = new Uint8Array(w * w * 4), m = 40075016 * Math.cos(46 * Math.PI / 180);
      // Hřebeny po dvou kilometrech se svahy podle zadaného sklonu.
      for (let j = 0, k = 0; j < w; j++) { const s = ((y + (j + .5) / w) / 2 ** z * m) % 2000, h = 32768 + 1000 + sklon * Math.abs(s - 1000); for (let i = 0; i < w; i++, k += 4) { d[k] = h >> 8; d[k + 1] = h & 255; d[k + 2] = h % 1 * 256; } }
      return { data: d };
    }
  };
  const daleke = () => dotazy.filter(u => /\/v1\/1[01]\//.test(u));
  const rovina = await online([8, 46]);
  assert.equal(daleke().length, 0);
  assert.ok(rovina.vrcholy.length >= 4 && rovina.vrcholy.every(w => w.nazev === 'Blízký'));
  assert.ok(rovina.stity.some(w => w.atlas) && rovina.stity.every(w => w.atlas), 'v rovině zná hra jen vrcholy atlasu');
  dotazy.length = 0;
  sklon = 1.2;
  const hory = await online([8, 46]);
  assert.ok(daleke().length >= 1 && daleke().length <= 9);
  assert.ok(hory.stity.some(w => w.nazev === 'Zubatý štít'));
  dotazy.length = 0;
  vadna = true;
  const bez = await online([8, 46]);
  assert.ok(daleke().length && bez.stity.every(w => w.atlas) && bez.heights.every(Number.isFinite));
});

test('Atlas zná slavné hory přesně tam, kde ve skutečnosti stojí', async () => {
  globalThis.fetch = async url => new Response(await readFile(url));
  for (const [nazev, lon, lat, ele] of [['Matterhorn', 7.6586, 45.9764, 4478], ['Mount Everest', 86.925, 27.9881, 8849], ['Fudži', 138.7274, 35.3606, 3776], ['Cerro Chaltén', -73.0433, -49.2712, 3405],
    ['Kilimandžáro', 37.3539, -3.0759, 5895], ['Sněžka', 15.7403, 50.736, 1603], ['Aconcagua', -70.0117, -32.6533, 6961], ['Olymp', 22.3586, 40.0856, 2918]]) {
    const blizko = (await vrcholyAtlasu([lon, lat], 1000)).filter(w => w.nazev === nazev);
    assert.equal(blizko.length, 1, nazev);
    assert.ok(Math.hypot(blizko[0].x, blizko[0].z) < 200 && blizko[0].ele === ele, `${nazev}: ${JSON.stringify(blizko[0])}`);
  }
});

test('Karta státu a mapa se na nejvyšší hoře shodnou', async () => {
  const cti = async f => JSON.parse(await readFile(new URL('../data/' + f, import.meta.url)));
  const popisky = (await cti('priroda_popisky.json')).features, staty = await cti('staty_info.json');
  const hory = popisky.filter(f => f.properties.vrstva === 'vrchol').map(f => f.properties);
  const najdi = (vrstva, name) => popisky.filter(f => f.properties.vrstva === vrstva && f.properties.name === name);
  let shod = 0;
  for (const [kod, { vrchol }] of Object.entries(staty)) {
    const stejne = vrchol && hory.filter(h => h.name === vrchol.nazev);
    if (!stejne?.length) continue;
    shod++;
    assert.ok(stejne.some(h => h.vyska === vrchol.vyska), `${kod}: karta ${vrchol.nazev} ${vrchol.vyska}, mapa ${stejne.map(h => h.vyska)}`);
  }
  assert.ok(shod > 200, `jen ${shod} států má nejvyšší horu na mapě`);
  assert.equal(staty.AZE.vrchol.vyska, 4466);
  assert.ok(!staty.KAB.vrchol, 'kosmodrom není hora');
  // Popisky, které vedly na stejnojmenné místo jinde na světě.
  const olymp = najdi('vrchol', 'Olymp'), flores = najdi('ostrov', 'Flores');
  assert.deepEqual([olymp.length, olymp[0].properties.wiki, flores.find(f => f.geometry.coordinates[0] < 0).properties.wiki], [1, 'Olymp', 'Flores (Azory)']);
  for (const [vrstva, name] of [['pohori', 'Tatry'], ['pohori', 'Ahaggar'], ['pohori', 'Východní Sajan'], ['ostrov', 'Čedžu'], ['jezero', 'Lago Maggiore'], ['krajina', 'Východoevropská rovina']])
    assert.equal(najdi(vrstva, name).length, 1, name);
});
