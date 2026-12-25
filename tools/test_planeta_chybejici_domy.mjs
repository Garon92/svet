// Domy, které v mapě chybí: družicová mapa střech, obkreslení ze snímku, dělení na domy a přelet mezi výřezy.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { deflateSync } from 'node:zlib';
import { mollweide, podilStrech } from '../assets/planeta/zastavena-plocha.js';
import { BODU, BUNKA, KROK, POLOMER, kdeChybi, kdeZbyva, naDomy, porovnej, prekladiste, rozdel, SKLAD, sitStrech, vybarvi, volnaMista, vyrizni, ZAVOD } from '../assets/planeta/chybejici-domy.js';
import { obkresli, posudVelke, STRECHY } from '../assets/planeta/obkres-strech.js';
import { rozdelObrys, zvyk } from '../assets/planeta/parcely.js';
import { dokresli, maSnimek } from '../assets/planeta/obkres.js';
import { uplnaMapa, podrobneDomy, spojDomy } from '../assets/planeta/overture.js';
import { doplnVIDA } from '../assets/planeta/vida.js';
import { generator, meze, vBudove } from '../assets/planeta/prostor.js';
import { BYDLENI, HRISTE } from '../assets/planeta/puda.js';
import { typZony } from '../assets/planeta/provoz.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';
import { druhDomu } from '../assets/planeta/mistni-raz.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { zed } from '../assets/planeta/ucel.js';

const ctverec = (x, z, a, b = a) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
const krajina = (navic = {}) => { const size = 321; return { size, step:8, cover:new Uint8Array(size * size), uziti:new Uint8Array(size * size), heights:new Float32Array(size * size).fill(10), buildings:[], roads:[], origin:[116.3, 39.9], meta:{}, ...navic }; };

test('Mollweidovo zobrazení sedí na rovníku a zachovává plochu', () => {
  assert.deepEqual(mollweide(0, 0).map(Math.abs), [0, 0]);
  assert.ok(Math.abs(mollweide(180, 0)[0] - 18040095.7) < 1);
  assert.ok(Math.abs(mollweide(50, 40)[0] + mollweide(-50, -40)[0]) < 1e-6 && Math.abs(mollweide(50, 40)[1] + mollweide(-50, -40)[1]) < 1e-6);
  for (const [lon, lat] of [[116.4, 39.9], [-58.4, -34.6], [28, 69], [-70, 5]]) {
    const d = 1e-3, q = (a, b) => mollweide(lon + a, lat + b), [x1, y1] = q(d, 0), [x2, y2] = q(-d, 0), [x3, y3] = q(0, d), [x4, y4] = q(0, -d);
    const obsah = Math.abs((x1 - x2) * (y3 - y4) - (x3 - x4) * (y1 - y2)) / 4, r = 6378137 * d * Math.PI / 180;
    assert.ok(Math.abs(obsah / (r * r * Math.cos(lat * Math.PI / 180)) - 1) < 1e-4, lon + ',' + lat);
  }
});

// Soubor je jen tabulka pozic a délek a k ní bloky. V bloku je hodnota podle místa.
function souborStrech(t, { hodnota, etag = '"f41ecc73cf2f3788d264bc649266b908-4473"', vada }) {
  const POZICE = 6022, DELKY = 198252166, SLOUPCE = 7048, dotazy = [], bloky = new Map(), adresa = id => 1e9 + id * 280000;
  const blok = id => { if (!bloky.has(id)) { const a = new Uint8Array(512 * 512), sl = id % SLOUPCE, r = Math.floor(id / SLOUPCE); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) a[j * 512 + i] = hodnota(sl * 512 + i, r * 512 + j); bloky.set(id, deflateSync(a)); } return bloky.get(id); };
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    const [od, po] = headers.Range.slice(6).split('-').map(Number), data = new Uint8Array(po - od + 1), d = new DataView(data.buffer);
    dotazy.push([od, data.length]);
    if (od >= 1e9); else if (od >= DELKY) for (let k = 0; 4 * k < data.length; k++) d.setUint32(4 * k, blok((od - DELKY) / 4 + k).length, true);
    else if (od >= POZICE) for (let k = 0; 8 * k < data.length; k++) d.setBigUint64(8 * k, BigInt(adresa((od - POZICE) / 8 + k)), true);
    if (od >= 1e9) for (let id = Math.floor((od - 1e9) / 280000); adresa(id) <= po; id++) { const b = blok(id), z = adresa(id) - od; for (let i = 0; i < b.length; i++) if (z + i >= 0 && z + i < data.length) data[z + i] = b[i]; }
    if (vada?.(od)) return new Response('chyba', { status:503 });
    return new Response(data, { status:206, headers:{ 'content-length':String(data.length), etag } });
  });
  return dotazy;
}

test('Podíl střech čte správné buňky po deseti metrech a mezi nimi prokládá', async t => {
  const origin = [116.28, 39.87], [x0, y0] = mollweide(...origin), si = Math.floor((x0 + 18041000) / 10), sj = Math.floor((9000000 - y0) / 10);
  // Východní polovina je zastavěná, směr se bere z mapového zobrazení.
  const dotazy = souborStrech(t, { hodnota:(i, j) => i > si + 20 ? 80 : j > sj + 30 ? 40 : 0 });
  const podil = await podilStrech(origin, 400);
  assert.ok(Math.abs(podil(320, 0) - .8) < 1e-9 && podil(-150, -150) === 0 && Math.abs(podil(-150, 380) - .4) < 1e-9);
  // Na rozhraní dvou buněk je hodnota mezi nimi.
  const rada = Array.from({ length:80 }, (_, k) => podil(k * 5, -100)), mezi = rada.filter(v => v > .02 && v < .78);
  assert.ok(mezi.length > 0 && mezi.length < 6 && rada.every((v, k) => !k || v >= rada[k - 1] - 1e-9));
  assert.ok(dotazy.length <= 12 && dotazy.every(([, n]) => n < 1200000), 'málo malých dotazů');
});

test('Jiné vydání souboru ani výpadek nedají falešné střechy', async t => {
  await t.test('cizí ETag bez známé hlavičky', async t => { souborStrech(t, { hodnota:() => 70, etag:'"jiny"' }); assert.equal(await podilStrech([10.1, 20.2], 300), undefined); });
  await t.test('výpadek tabulky', async t => { souborStrech(t, { hodnota:() => 70, vada:od => od < 1e9 }); assert.equal(await podilStrech([11.1, 21.2], 300), undefined); });
  await t.test('hodnota 255 znamená bez dat', async t => { souborStrech(t, { hodnota:() => 255 }); assert.equal((await podilStrech([12.1, 22.2], 300))(0, 0), 0); });
});

test('Buňka ví, kolik střech čeká družice a kolik jich už zná mapa', () => {
  const d = krajina(), s = sitStrech((x, z) => x > 0 && x < 256 && z > 0 && z < 128 ? .5 : 0, d), c = 160 * 321 + 160;
  assert.equal(s[c + 8 + 8 * 321], .5); assert.equal(s[c - 8], 0);
  d.uziti[c + 8 + 8 * 321] = HRISTE; d.cover[c + 9 + 8 * 321] = 82;
  const t = sitStrech(() => .5, d); assert.equal(t[c + 8 + 8 * 321], 0); assert.equal(t[c + 9 + 8 * 321], 0); assert.equal(t[c + 10 + 8 * 321], .5);
  // Dům přes hranici se rozdělí, dvůr se odečte a části budovy se nepočítají podruhé.
  d.buildings = [{ p:ctverec(128, 64, 20) }, { p:ctverec(60, 60, 10), diry:[ctverec(60, 60, 5)] }, { p:ctverec(60, 60, 10), rodic:'a' }, { p:ctverec(60, 20, 10), spodek:4 }];
  const b = porovnej(d, s), q = (i, j) => b[(j + POLOMER) * 2 * POLOMER + i + POLOMER];
  assert.equal(b.length, 400); assert.deepEqual([q(3, -2).i, q(3, -2).j], [3, -2]);
  assert.ok(Math.abs(q(0, 0).m - (800 + 300) / 16384) < 1e-9 && Math.abs(q(1, 0).m - 800 / 16384) < 1e-9);
  assert.ok(q(0, 0).s > .4 && q(0, 0).s <= .5 && q(-1, 0).s === 0);
});

test('Úplné město se nedokresluje, neúplné ano a cíl zůstává pod odhadem družice', () => {
  const rada = (plnych, prazdnych) => [...Array(plnych).fill({ s:.4, m:.4 }), ...Array(prazdnych).fill({ s:.4, m:0 })].map((b, i) => ({ i, j:0, ...b }));
  assert.deepEqual(kdeChybi(rada(100, 9)), []);
  assert.deepEqual(kdeChybi(rada(3, 2)), []);
  assert.equal(kdeChybi(rada(20, 5)).length, 5);
  const r = kdeChybi([...rada(4, 6), { i:20, j:0, s:.3, m:.2 }, { i:21, j:0, s:.05, m:0 }, { i:22, j:0, s:.3, m:.1 }]);
  assert.deepEqual(r.map(b => b.i), [4, 5, 6, 7, 8, 9, 22]);
  assert.ok(r.every(b => b.cil > .03 && b.cil + b.m < b.s));
});

test('Napůl zmapovaná čtvrť je podezřelá, jen když její domy nezmapovali lidé', () => {
  const b = (m, a, s = .4) => ({ i:0, j:0, s, m, a }), kolik = (...q) => kdeZbyva([b(...q)]).length;
  assert.deepEqual([kolik(.2, .2), kolik(.2, .05), kolik(.3, .3), kolik(.05, .05, .1), kolik(0, 0)], [1, 0, 0, 0, 0]);
  const [q] = kdeZbyva([b(.2, .15)]); assert.equal(q.overit, true); assert.ok(Math.abs(q.cil - .14) < 1e-9);
  const d = krajina({ buildings:[{ p:ctverec(64, 64, 20), vida:true }, { p:ctverec(20, 20, 10) }] }), c = porovnej(d, sitStrech(() => .4, d)).find(b => !b.i && !b.j);
  assert.ok(Math.abs(c.m - 2000 / 16384) < 1e-9 && Math.abs(c.a - 1600 / 16384) < 1e-9);
});

const postavVIDA = (vida, mapa = [], podil) => { const d = krajina({ buildings:mapa }); doplnVIDA(d, structuredClone(vida).map(b => ({ ...b, vida:true })), podil); return d.buildings; };
const xy = (p, k) => p.map(q => q[k]), rozsah = (p, k) => [Math.min(...xy(p, k)), Math.max(...xy(p, k))].map(v => +v.toFixed(6));
test('Přistávací dráha ani pojezdová cesta se za halu nepočítá, hangár vedle nich zůstane', () => {
  const letiste = { drahy:[{ p:[[-600, 0], [600, 0]] }], pojezdy:[{ p:[[0, 100], [400, 100]] }], plochy:[{ druh:'taxiway', p:ctverec(-300, 300, 40, 12) }, { druh:'apron', p:ctverec(300, 300, 60) }] };
  const d = krajina({ letiste });
  doplnVIDA(d, [['draha', 100, 5, 120, 20], ['pojezd', 200, 104, 90, 9], ['plocha', -300, 304, 30, 10], ['hangar', 200, 150, 25, 20], ['terminal', 300, 300, 30, 15]].map(([id, x, z, a, b]) => ({ id, p:ctverec(x, z, a, b), vida:true })));
  assert.deepEqual(d.buildings.map(b => b.id).sort(), ['hangar', 'terminal']);
});
test('Sousedé, kteří se o kousek překrývají, zůstanou oba a menší se odřízne', () => {
  const velky = { id:'v', p:ctverec(0, 0, 8, 6) }, maly = { id:'m', p:ctverec(12.5, 0, 5) };
  for (const poradi of [[velky, maly], [maly, velky]]) {
    const r = postavVIDA(poradi), [v, m] = ['v', 'm'].map(id => r.find(b => b.id === id).p);
    assert.equal(r.length, 2); assert.deepEqual(v, velky.p); assert.deepEqual([rozsah(m, 0), rozsah(m, 1)], [[8, 17.5], [-5, 5]]);
  }
  // Pootočený soused: ořezaný dům do něj už nezasahuje a zbude z něj většina.
  const co = Math.cos(.4), si = Math.sin(.4), sikmy = { id:'s', p:ctverec(0, 0, 9, 6).map(([x, z]) => [x * co - z * si, x * si + z * co]) }, r = postavVIDA([sikmy, { id:'m', p:ctverec(12.4, 1, 5) }]), m = r.find(b => b.id === 'm').p;
  const [[x0, x1], [z0, z1]] = [rozsah(m, 0), rozsah(m, 1)]; let spolecne = 0;
  for (let x = x0; x < x1; x += .25) for (let z = z0; z < z1; z += .25) if (vBudove({ p:m }, x, z) && vBudove({ p:sikmy.p }, x, z)) spolecne++;
  assert.ok(plocha(m) > 70 && plocha(m) < 100, plocha(m) + ' m²'); assert.ok(spolecne < 4, spolecne + ' společných bodů');
  // Dům sevřený mezi dvěma sousedy přijde o obě strany, tenký proužek už nevznikne.
  const rada = postavVIDA([{ id:'a', p:ctverec(-10, 0, 8, 7) }, { id:'b', p:ctverec(10, 0, 8, 7) }, { id:'c', p:ctverec(0, 0, 3, 6) }]);
  assert.deepEqual(rozsah(rada.find(b => b.id === 'c').p, 0), [-2, 2]);
  assert.equal(postavVIDA([{ id:'a', p:ctverec(-10, 0, 9, 14) }, { id:'b', p:ctverec(10, 0, 9.2, 14) }, { id:'c', p:ctverec(0, 0, 1.4, 13) }]).length, 2);
});

test('Tentýž dům podruhé se nepostaví, ani když má v mapě členitý obrys', () => {
  const velky = { id:'v', p:ctverec(0, 0, 8, 6) };
  assert.deepEqual(postavVIDA([velky, { id:'x', p:ctverec(1, .5, 7.5, 5.8) }]).map(b => b.id), ['v']);
  // Písmeno U s dvorem uprostřed. Hrana dvora nechá půdorysu v křídle celou plochu, přesto leží v domě.
  const U = { id:'mapa', p:[[-20, -15], [20, -15], [20, 15], [6, 15], [6, -5], [-6, -5], [-6, 15], [-20, 15]] };
  assert.deepEqual(postavVIDA([{ id:'kridlo', p:ctverec(-13, 4, 6, 9) }], [U]).map(b => b.id), ['mapa']);
  assert.deepEqual(postavVIDA([{ id:'dvur', p:ctverec(0, 6, 4) }], [U]).map(b => b.id), ['mapa', 'dvur']);
  // Do dvora smí dům z křídla vykouknout jen o pár procent své plochy.
  assert.deepEqual(rozsah(postavVIDA([{ id:'dvur', p:ctverec(.3, 6, 6) }], [U])[1].p, 0), [-5.7, 6]);
  assert.equal(postavVIDA([{ id:'dvur', p:ctverec(3, 6, 6) }], [U]).length, 1);
  assert.equal(postavVIDA([{ id:'n', p:ctverec(0, 6, 4), nejisty:true }], [U]).length, 1, 'nejistý bez družice nepřibude');
});

test('Dům se nepostaví na silnici, na vodě ani na domě z mapy', () => {
  const d = krajina({ roads:[{ trida:'minor', w:6, p:[[-200, 0], [200, 0]] }, { trida:'primary', w:12, tunel:true, p:[[0, -200], [0, 200]] }], buildings:[{ p:ctverec(100, 100, 12) }], hriste:[{ p:ctverec(-100, 100, 15) }], parkoviste:[{ p:[ctverec(-100, -100, 15)] }] });
  d.cover[(160 + 25) * 321 + 160 + 25] = 82;
  const M = volnaMista(d), v = (x, z) => M[Math.floor(z / KROK + BODU / 2) * BODU + Math.floor(x / KROK + BODU / 2)];
  assert.deepEqual([[0, 0], [150, 2], [100, 100], [-100, 100], [-100, -100], [200, 200]].map(([x, z]) => v(x, z)), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([[0, 12], [0, -100], [120, 100], [60, 60], [-500, 300]].map(([x, z]) => v(x, z)), [1, 1, 1, 1, 1]);
  // Rastr mnohoúhelníku má obsah mnohoúhelníku.
  const R = new Uint8Array(100 * 100); vybarvi(R, 100, [[10, 10], [60, 20], [50, 70], [15, 55]], 1);
  assert.ok(Math.abs(R.reduce((a, b) => a + b, 0) - plocha([[10, 10], [60, 20], [50, 70], [15, 55]])) < 25);
});

test('Díly pokryjí každou buňku právě jednou a výřez mimo snímek je prázdný', () => {
  const bunky = []; for (let j = -10; j < 10; j++) for (let i = -10; i < 10; i++) if ((i * 7 + j * 3) % 4) bunky.push({ i, j });
  const dily = rozdel(bunky);
  assert.equal(dily.length, 4); assert.equal(dily.reduce((a, d) => a + d.bunky.length, 0), bunky.length);
  for (const d of dily) for (const b of d.bunky) { const u = (b.i + POLOMER) * 80, v = (b.j + POLOMER) * 80; assert.ok(u - 100 >= d.u0 && v - 100 >= d.v0 && u + 180 <= d.u0 + d.n && v + 180 <= d.v0 + d.n); }
  assert.equal(rozdel([{ i:3, j:3 }]).length, 1);
  const a = Uint8Array.from({ length:16 }, (_, i) => i + 1);
  assert.deepEqual([...vyrizni(a, 4, -1, -1, 3)], [0, 0, 0, 0, 1, 2, 0, 5, 6]);
  assert.deepEqual([...vyrizni(a, 2, 1, 0, 2, 4)], [5, 6, 7, 8, 0, 0, 0, 0, 13, 14, 15, 16, 0, 0, 0, 0]);
});

// Ulice s dvanácti domy: světlé, šedé a červené střechy, stín na severu, zrnitá půda mezi nimi.
function snimek({ sklon = 0, prazdno = false } = {}) {
  const n = 320, krok = 1.6, rgba = new Uint8ClampedArray(4 * n * n), volno = new Uint8Array(n * n).fill(1), los = generator('snimek'), co = Math.cos(sklon), si = Math.sin(sklon), domy = [];
  if (!prazdno) for (let k = 0; k < 12; k++) { const x = -75 + (k % 4) * 50, z = [-60, 14, 62][Math.floor(k / 4)]; domy.push({ x:x * co - z * si, z:x * si + z * co, a:9 + k % 3, b:6 + k % 2, barva:[[214, 208, 196], [150, 152, 156], [176, 84, 62]][k % 3] }); }
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) {
    const x = (i + .5 - n / 2) * krok, z = (j + .5 - n / 2) * krok, sum = 9 * (los() - .5); let c = [96, 104, 74];
    const uvnitr = (d, dx = 0, dz = 0) => { const e = x - d.x - dx, f = z - d.z - dz; return Math.abs(e * co + f * si) < d.a && Math.abs(f * co - e * si) < d.b; };
    for (const d of domy) if (uvnitr(d, 0, -4)) c = [38, 42, 40];
    for (const d of domy) if (uvnitr(d)) c = d.barva;
    if (Math.abs(z * co - x * si + 22) < 5) { c = [122, 122, 124]; volno[j * n + i] = 0; }
    for (let t = 0; t < 3; t++) rgba[q + t] = c[t] + sum; rgba[q + 3] = 255;
  }
  return { n, krok, rgba, volno, domy, co, si };
}
const uloha = s => { const sit = 81, strechy = new Float32Array(sit * sit), pul = 40; for (let j = 0; j < sit; j++) for (let i = 0; i < sit; i++) if (Math.hypot(i - 40, j - 40) < 14) strechy[j * sit + i] = .3; return { rgba:s.rgba, n:s.n, krok:s.krok, dx:0, dz:0, strechy, sit, step:8, sever:1, volno:s.volno, pul, bunky:[[120, 120], [200, 120], [120, 200], [200, 200]].map(([u, v]) => ({ u, v, cil:.17 * 4 * pul * pul })) }; };
for (const sklon of [0, .45]) test('Obkreslí domy ze snímku na správném místě, natočení ' + sklon, () => {
  const s = snimek({ sklon }), { prvni, dalsi } = obkresli(uloha(s)), vse = [...prvni, ...dalsi]; let nalezeno = 0;
  for (const d of s.domy) {
    const blizko = vse.map(r => ({ r, l:Math.hypot((r.u - s.n / 2) * s.krok - d.x, (r.v - s.n / 2) * s.krok - d.z) })).sort((a, b) => a.l - b.l)[0], podil = 4 * blizko.r.a * blizko.r.b * s.krok ** 2 / (4 * d.a * d.b);
    if (blizko.l < 4 && podil > .6 && podil < 1.6) nalezeno++;
  }
  assert.ok(nalezeno >= 10, 'nalezeno ' + nalezeno + ' z 12');
  assert.ok(vse.length < 30, 'obrysů ' + vse.length);
  // Na silnici nic nestojí a dva obrysy se nekryjí.
  for (const r of vse) assert.ok(s.volno[Math.floor(r.v) * s.n + Math.floor(r.u)], 'na silnici');
  const rada = obkresli(uloha(snimek({ sklon }))); assert.deepEqual([rada.prvni.length, rada.dalsi.length, rada.prvni[0]?.u], [prvni.length, dalsi.length, prvni[0]?.u]);
});

// Čtvrť s domy v řadách. Známe z nich každý druhý, na holé půdě mezi nimi další nejsou.
function ctvrt(n, krok, { dalsi = true, dx = 0, dz = 0 } = {}) {
  const rgba = new Uint8ClampedArray(4 * n * n), volno = new Uint8Array(n * n).fill(1), los = generator('ctvrt'), zname = [], barvy = [[214, 208, 196], [150, 152, 156], [176, 84, 62]], A = 17, B = 14, znam = (a, b) => ((a + b) % 2 + 2) % 2 === 0;
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) {
    const x = (i + .5 - n / 2) * krok - dx, z = (j + .5 - n / 2) * krok - dz, a = Math.floor(x / A), b = Math.floor(z / B), u = Math.abs(x - (a + .5) * A), v = z - (b + .5) * B; let c = [96, 104, 74];
    if (dalsi || znam(a, b)) { if (u < 6.5 && Math.abs(v + 3) < 4.5) c = [38, 42, 40]; if (u < 6.5 && Math.abs(v) < 4.5) { c = barvy[((a * 7 + b * 13) % 12 + 12) % 3]; if (znam(a, b)) volno[j * n + i] = 0; } }
    const sum = 9 * (los() - .5); for (let t = 0; t < 3; t++) rgba[q + t] = c[t] + sum; rgba[q + 3] = 255;
  }
  for (let a = -75; a < 75; a++) for (let b = -91; b < 91; b++) if (znam(a, b)) zname.push({ id:`v/${a}/${b}`, vida:true, p:ctverec((a + .5) * A, (b + .5) * B, 6.5, 4.5) });
  return { rgba, volno, n, krok, zname };
}
test('Podezřelá buňka se dokreslí, jen když její volná plocha vypadá jako střechy', () => {
  for (const dalsi of [true, false]) {
    const s = ctvrt(320, KROK, { dalsi }), sit = 81, bunky = [{ u:160, v:160, cil:1400 }], u = { rgba:s.rgba, volno:s.volno, n:s.n, krok:s.krok, dx:0, dz:0, strechy:new Float32Array(sit * sit).fill(.45), sit, step:8, sever:1, pul:40 };
    const vzdy = obkresli({ ...u, bunky }), overeny = obkresli({ ...u, bunky:bunky.map(b => ({ ...b, overit:true })) });
    assert.equal(vzdy.platnych, 1); assert.equal(overeny.platnych, dalsi ? 1 : 0, 'práh ' + STRECHY);
    assert.equal(overeny.prvni.length + overeny.dalsi.length, dalsi ? vzdy.prvni.length + vzdy.dalsi.length : 0);
    if (dalsi) assert.ok(vzdy.prvni.length + vzdy.dalsi.length > 15);
  }
});

// Plátno pro test: umí jen to, co dokreslování potřebuje.
class Platno {
  constructor(w, h) { this.w = w; this.data = new Uint8ClampedArray(4 * w * h); }
  getContext() {
    const { w, data } = this;
    return { putImageData:o => data.set(o.data), getImageData:() => ({ data }), drawImage(o, x, y, s) {
      for (let j = Math.max(0, Math.ceil(y - .5)); j < Math.min(w, y + s - .5); j++) for (let i = Math.max(0, Math.ceil(x - .5)); i < Math.min(w, x + s - .5); i++) {
        const k = 4 * (Math.floor((j + .5 - y) / s * o.w) * o.w + Math.floor((i + .5 - x) / s * o.w)); for (let t = 0; t < 4; t++) data[4 * (j * w + i) + t] = o.data[k + t];
      }
    } };
  }
}
test('Napůl zmapované město se dokreslí ze snímku, úplné zůstane, jak je', async t => {
  globalThis.OffscreenCanvas = Platno; globalThis.ImageData = class { constructor(data) { this.data = data; } };
  t.after(() => { delete globalThis.OffscreenCanvas; delete globalThis.ImageData; });
  let stazeno = 0; t.mock.method(globalThis, 'fetch', async () => { stazeno++; throw Error('bez sítě'); });
  const mesto = dalsi => { const s = ctvrt(1024, 1.5, { dalsi, dx:20, dz:-30 }); return krajina({ buildings:s.zname, orto:{ zdroj:'esri', obraz:{ rgba:s.rgba, n:1024, krok:1.5, dx:20, dz:-30 } } }); };
  const uplne = mesto(false), pocet = uplne.buildings.length; assert.equal(await dokresli(uplne, () => .45), 0);
  assert.equal(uplne.obkres.zbytek, false); assert.equal(uplne.obkres.bunky.length, 400); assert.equal(stazeno, 0, 'kvůli úplnému městu se nic nestahuje');
  const d = mesto(true), pridano = await dokresli(d, () => .45); assert.ok(pridano > 300, 'přidáno ' + pridano); assert.equal(d.obkres.zbytek, true); assert.ok(stazeno > 0);
  assert.equal(d.buildings.length, pocet + pridano); assert.equal(d.meta.obkres, pridano);
  // Přidané domy leží tam, kde na snímku opravdu jsou, a buňky bez snímku počkají na příště.
  const nove = d.buildings.slice(pocet), trefa = nove.filter(b => { const { x0, x1, z0, z1 } = meze(b.p), x = (x0 + x1) / 2, z = (z0 + z1) / 2, u = x - (Math.floor(x / 17) + .5) * 17, v = z - (Math.floor(z / 14) + .5) * 14; return Math.abs(u) < 6.5 && Math.abs(v) < 5.5; });
  assert.ok(trefa.length > .8 * nove.length, trefa.length + ' z ' + nove.length); assert.ok(d.obkres.bunky.length < 400 && d.obkres.bunky.every(b => Math.hypot(b.i + .5, b.j + .5) < 9 || !b.domy.length));
  // Vedlejší výřez převezme hotové domy i to, že město úplné není.
  const vedle = mesto(true); await dokresli(vedle, () => .45, { mrizka:[1, 0], minule:d.obkres }); assert.equal(vedle.obkres.zbytek, true);
  const okraj = mesto(false); await dokresli(okraj, () => .45, { mrizka:[1, 0], minule:d.obkres }); assert.equal(okraj.obkres.zbytek, true, 'platí i na okraji, kde by se to samo nepoznalo');
  const stejne = (b, q) => b.i === q.i && b.j === q.j; for (const b of d.obkres.bunky.filter(b => b.i >= -2 && b.domy.length)) assert.equal(vedle.obkres.bunky.find(q => stejne(q, b)).domy.length, b.domy.length);
});

test('Holá půda bez střech dá jen málo jistých obrysů', () => {
  const { prvni } = obkresli(uloha(snimek({ prazdno:true })));
  assert.ok(prvni.length <= 4, 'jistých obrysů ' + prvni.length);
});

test('Velká hladká plocha bez okraje je parkoviště, hrubá je blok domků', () => {
  const r = (a, b, zisk, hrubost) => ({ a, b, zisk, hrubost });
  assert.equal(posudVelke(r(5, 5, 1, .05), 1.6), true);
  assert.equal(posudVelke(r(20, 15, 20, .08), 1.6), false);
  assert.equal(posudVelke(r(20, 15, 160, .08), 1.6), true);
  const blok = r(20, 15, 5, .45); assert.equal(posudVelke(blok, 1.6), true); assert.equal(blok.blok, true);
});

test('Dlouhý obrys se rozdělí podle země, panelák zůstane vcelku', () => {
  const r = { x:10, z:20, a:30, b:7, co:Math.cos(.3), si:Math.sin(.3) }, m2 = d => 4 * d.a * d.b;
  const argentina = rozdelObrys(r, 6, zvyk('ARG', 'jizni_amerika'), 'a'), cina = rozdelObrys(r, 22, zvyk('CHN', 'asie'), 'a'), vesnice = rozdelObrys(r, 3, zvyk('CHN', 'asie'), 'a');
  assert.ok(argentina.length === 6 && vesnice.length === 5 && cina.length === 1 && cina[0] === r);
  assert.ok(Math.abs(argentina.reduce((a, d) => a + m2(d), 0) - m2(r)) < 1e-6);
  assert.deepEqual(rozdelObrys(r, 6, zvyk('ARG', 'jizni_amerika'), 'a'), argentina); assert.notDeepEqual(rozdelObrys(r, 6, zvyk('ARG', 'jizni_amerika'), 'b'), argentina);
  // Domy leží v původním obrysu vedle sebe a nepřekrývají se.
  const podel = argentina.map(d => (d.x - r.x) * r.co + (d.z - r.z) * r.si); assert.ok(podel.every((x, i) => Math.abs(x) + argentina[i].a <= r.a + 1e-6 && (!i || x - argentina[i].a >= podel[i - 1] + argentina[i - 1].a - 1e-6)));
  // Splynulý blok má víc řad, dům se sousedem ho nesmí přesáhnout. Natočení o čtvrt otáčky nic nemění.
  const blok = rozdelObrys({ ...r, b:18, blok:true }, 6, zvyk('MAR', 'afrika'), 'c'); assert.ok(blok.length === 10 && blok.every(d => m2(d) < 330 && !d.blok));
  const naopak = rozdelObrys({ ...r, a:7, b:30, co:-r.si, si:r.co }, 6, zvyk('ARG', 'jizni_amerika'), 'a'); assert.equal(naopak.length, 6); assert.ok(Math.abs(naopak.reduce((a, d) => a + m2(d), 0) - m2(r)) < 1e-6);
  // Ve vysoké čínské čtvrti stojí v bloku deskové domy s odstupem.
  const desky = rozdelObrys({ ...r, a:60, b:26, blok:true }, 25, zvyk('CHN'), 'd'); assert.ok(desky.length === 4 && desky.every(d => d.b === 6.5 && d.a > 20));
  for (const k of ['asie', 'evropa', 'afrika', 'jizni_amerika', 'severni_amerika', 'oceanie', undefined]) assert.equal(zvyk('XXX', k).length, 5);
  assert.equal(rozdelObrys({ ...r, a:9 }, 6, zvyk('ARG'), 'e').length, 1);
});

const strecha = (u, v, navic = {}) => ({ u, v, a:8, b:3, co:1, si:0, pestrost:15, ...navic });
test('Překladiště je u moře nebo na průmyslové ploše, ne ve vnitrozemském městě', () => {
  const podle = () => { const m = new Map(); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m.set(i + ',' + j, Array.from({ length:8 }, () => strecha(0, 0))); return m; };
  const mapa = (navic, f) => { const d = krajina(navic); d.zony = new Uint8Array(321 * 321); for (let j = 0; j < 321; j++) for (let i = 0; i < 321; i++) f?.(d, j * 321 + i, (i - 160) * 8, (j - 160) * 8); return d; };
  const voda = (d, k, x, z) => { if (z < -130) d.cover[k] = 80; };
  const skladu = m => [...m.values()].filter(v => v === SKLAD).length, zavodu = m => m.size - skladu(m);
  assert.equal(skladu(prekladiste(podle(), mapa({ meta:{ more:true } }, voda))), 9);
  assert.equal(skladu(prekladiste(podle(), mapa({}, voda))), 0, 'jezero nestačí');
  assert.equal(skladu(prekladiste(podle(), mapa({}, (d, k, x, z) => { voda(d, k, x, z); if (x > 0 && z > 0 && x < 390 && z < 390) d.zony[k] = typZony('industrial'); }))), 9);
  assert.equal(skladu(prekladiste(podle(), mapa({ roads:[{ trida:'rail', p:[[0, 10], [380, 10]] }] }, (d, k) => { d.zony[k] = typZony('industrial'); }))), 9);
  assert.equal(skladu(prekladiste(podle(), mapa({ meta:{ more:true } }, (d, k, x, z) => { voda(d, k, x, z); if (z > 0) d.uziti[k] = BYDLENI; }))), 0, 'obytná čtvrť u moře');
  const ulice = [0, 1, 2].flatMap(j => [{ trida:'minor', p:[[0, 60 + 128 * j], [128, 60 + 128 * j], [256, 60 + 128 * j], [384, 60 + 128 * j]] }]);
  assert.equal(skladu(prekladiste(podle(), mapa({ meta:{ more:true }, roads:ulice }, voda))), 0, 'mezi domy vedou ulice');
  const jednobarevne = new Map([...podle()].map(([k, r]) => [k, r.map(o => ({ ...o, pestrost:4 }))])); assert.equal(skladu(prekladiste(jednobarevne, mapa({ meta:{ more:true } }, voda))), 0);
  // Stačí pětina pestrých obrysů. Okraj s jedním z deseti se přidá jen vedle dvou jistých buněk.
  const cast = (kolik, z) => Array.from({ length:z }, (_, i) => strecha(0, 0, { pestrost:i < kolik ? 15 : 4 })), more = () => mapa({ meta:{ more:true } }, voda);
  assert.equal(skladu(prekladiste(new Map([...podle()].map(([k]) => [k, cast(2, 8)])), more())), 9);
  assert.equal(skladu(prekladiste(new Map([...podle()].map(([k]) => [k, cast(1, 10)])), more())), 0);
  assert.equal(skladu(prekladiste(new Map([...podle()].map(([k]) => [k, k === '2,2' ? cast(1, 10) : cast(2, 8)])), more())), 9);
  const male = new Map([...podle()].slice(0, 2)); assert.equal(skladu(prekladiste(male, mapa({ meta:{ more:true } }, voda))), 0, 'dvě buňky nestačí');
  // Průmyslová zóna bez ulic nemá byty ani ve vnitrozemí. K přístavu patří i mola do dvou buněk od kontejnerů.
  const zona = mapa({}, (d, k) => { d.zony[k] = typZony('industrial'); }), sede = r => r.map(o => ({ ...o, pestrost:4 }));
  const tovarna = prekladiste(podle(), zona); assert.deepEqual([skladu(tovarna), zavodu(tovarna)], [0, 9]);
  const pristav = podle(); for (let i = 3; i < 7; i++) pristav.set(i + ',1', sede(pristav.get('0,0')));
  const m = prekladiste(pristav, mapa({ meta:{ more:true } }, voda)); assert.equal(skladu(m), 9); assert.deepEqual([3, 4, 5, 6].map(i => m.get(i + ',1')), [ZAVOD, ZAVOD, undefined, undefined]);
});

test('Obrysy se převedou na místní metry, v překladišti na hromady kontejnerů', () => {
  const [d] = naDomy([strecha(BODU / 2 + 50, BODU / 2 - 25)], { i:3, j:4 }, false);
  assert.equal(d.id, 'obkres/3/4/0'); assert.ok(d.obkres && !d.typ);
  assert.deepEqual(d.p, [[67.2, -44.8], [92.8, -44.8], [92.8, -35.2], [67.2, -35.2]]);
  const sklad = naDomy([strecha(800, 800), strecha(850, 800, { a:20, b:14, pestrost:3 }), strecha(900, 800, { pestrost:5 })], { i:0, j:0 }, SKLAD);
  assert.deepEqual(sklad.map(b => b.typ), ['kontejnery', 'industrial']);
  const vrstev = sklad[0].vyskaOSM / 2.59; assert.ok(Math.abs(vrstev - Math.round(vrstev)) < 1e-9 && vrstev >= 2 && vrstev <= 5);
  // V továrně vznikají jen haly, a to vcelku. Obrys velký jako nákladní auto se zahodí.
  const haly = naDomy([strecha(800, 800, { a:22, pestrost:4 }), strecha(850, 800, { a:4, b:1, pestrost:4 })], { i:0, j:0 }, ZAVOD, { obvykle:zvyk('CHN'), vyska:() => 24 });
  assert.equal(haly.length, 1); assert.equal(haly[0].typ, 'industrial'); assert.equal(haly[0].usek, undefined);
  // Kus paneláku ve vysoké čtvrti nese plochu celého domu, nízký dům svou vlastní.
  const z = { obvykle:zvyk('CHN'), vyska:() => 24 }; assert.equal(naDomy([strecha(800, 800)], { i:0, j:0 }, false, z)[0].usek, 420);
  assert.equal(naDomy([strecha(800, 800)], { i:0, j:0 }, false, { ...z, vyska:() => 4 })[0].usek, undefined);
  const delene = naDomy([strecha(800, 800, { a:22 })], { i:0, j:0 }, false, { ...z, vyska:() => 4 }); assert.equal(new Set(delene.map(b => b.id)).size, delene.length); assert.ok(delene.length > 4);
});

test('Hromada kontejnerů má vlastní stěny a výšku celých vrstev', () => {
  const profil = { region:'vychod', stat:'KOR', valba:.5, cihla:.2 }, b = { id:'obkres/0/0/1', typ:'kontejnery', tvar:'flat', vyskaOSM:2.59 * 4, p:ctverec(0, 0, 18, 6), obkres:true };
  const d = modelDomu(b, krajina(), profil, () => 0);
  assert.ok(Math.abs(d.vyska - 10.36) < 1e-9 && !d.stit); assert.equal(d.zed, zed.kontejnery + 2);
});

test('Buňku bez snímku si hra nepamatuje jako hotovou', () => {
  const rgba = new Uint8ClampedArray(4 * BODU * BODU);
  for (let v = 800; v < 880; v++) for (let u = 800; u < 1600; u++) rgba[4 * (v * BODU + u) + 3] = u < 960 || v < 830 ? 255 : 0;
  assert.deepEqual([0, 1, 2, 9].map(i => maSnimek(rgba, { i, j:0 })), [true, true, false, false]); assert.equal(maSnimek(rgba, { i:0, j:1 }), false);
});

test('Při přeletu zůstanou domy na místě a sousední výřez je nepočítá znovu', async () => {
  const dum = { id:'obkres/9/1/0', obkres:true, p:ctverec(1190, 170, 8) }, podil = x => x > -100 && x < 200 ? .4 : 0;
  // Výřez posunutý o 1024 metrů na východ: buňka 9,1 je teď 1,1.
  const bunky = []; for (let j = -10; j < 10; j++) for (let i = -10; i < 10; i++) bunky.push({ i, j, domy:i === 9 && j === 1 ? [dum] : [] });
  const d = krajina(); assert.equal(await dokresli(d, podil, { mrizka:[1, 0], minule:{ mrizka:[0, 0], bunky } }), 1);
  assert.deepEqual(d.buildings.map(b => b.p[0]), [[1182 - 1024, 162]]); assert.equal(d.meta.obkres, 1); assert.equal(dum.p[0][0], 1182, 'původní zůstane beze změny');
  assert.equal(d.obkres.bunky.find(b => b.i === 9 && b.j === 1).domy.length, 1); assert.deepEqual(d.obkres.mrizka, [1, 0]);
  // Zpátky v prvním výřezu stojí zase tam, kde stál.
  const zpet = krajina(); await dokresli(zpet, podil, { mrizka:[0, 0], minule:d.obkres }); assert.deepEqual(zpet.buildings[0].p, dum.p);
  // Bez snímku se nic nepřidá a nehotové buňky zůstanou na příště.
  const e = krajina(); assert.equal(await dokresli(e, () => .4, {}), 0); assert.equal(e.buildings.length, 0); assert.equal(e.obkres.bunky.length, 0);
  // Plné město ani záložní krajina se nepočítá.
  const plno = krajina({ buildings:Array(19950).fill({ p:ctverec(0, 0, 5) }) }); assert.equal(await dokresli(plno, () => .4), 0); assert.equal(plno.obkres, undefined);
  assert.equal(await dokresli(krajina({ meta:{ zaloha:true } }), () => .4), 0); assert.equal(await dokresli(krajina(), undefined), 0);
});

test('V zemích s katastrem se nehledá, jinde ano. Nejistý půdorys potvrdí družice.', async t => {
  assert.ok(['CZE', 'FRA', 'NLD', 'POL'].every(uplnaMapa) && !['CHN', 'GRC', 'ARG', undefined].some(uplnaMapa));
  const adresy = []; t.mock.method(globalThis, 'fetch', async url => { adresy.push(String(url)); return new Response('', { status:503 }); });
  const stat = id => Promise.resolve({ staty:{ features:[{ properties:{ id, kont:'evropa' }, geometry:{ type:'Polygon', coordinates:[[[10, 30], [40, 30], [40, 60], [10, 60], [10, 30]]] } }] } });
  await podrobneDomy([14.42, 50.08], false, stat('CZE')); assert.ok(!adresy.some(a => a.includes('open-buildings')));
  await podrobneDomy([21.77, 39.55], false, stat('GRC')); assert.ok(adresy.some(a => a.includes('open-buildings')));
  const vida = () => [{ id:'a', p:ctverec(0, 0, 6), vida:true }, { id:'b', p:ctverec(60, 0, 6), vida:true, nejisty:true }, { id:'c', p:ctverec(-60, 0, 6), vida:true, nejisty:true }];
  const spoj = podil => { const d = krajina(); spojDomy(d, [{ doplnky:true, vida:vida() }], podil); return d.buildings.map(b => b.id); };
  assert.deepEqual(spoj(), ['a']); assert.deepEqual(spoj(x => x > 0 ? .3 : .1), ['a', 'b']);
});

test('Čínské domy: šedé dvory hlavně v Pekingu, jinde omítka, ve vyšších patrech nikdy', () => {
  const podil = (bod, v, co) => { let n = 0; for (let i = 0; i < 400; i++) if (druhDomu(typ, { region:'vychod', stat:'CHN', bod }, null, 160, v, (i + .5) / 400) === co) n++; return n / 400; };
  const peking = [116.39, 39.93], henan = [114.6, 34], kanton = [113.26, 23.13];
  assert.ok(podil(peking, 4, typ.dvorec) > .7 && podil(henan, 4, typ.dvorec) < .35 && podil(kanton, 4, typ.dvorec) < .08);
  for (const bod of [peking, henan, kanton]) { assert.equal(podil(bod, 7, typ.dvorec), 0); assert.ok(podil(bod, 7, typ.prosty) > .4); }
  assert.equal(podil(peking, 12, typ.bytovy), 1);
});

test('Úsek paneláku dostane výšku čtvrti, ne malého domku', () => {
  const profil = { region:'vychod', stat:'CHN', valba:.5, cihla:.2 }, stredni = usek => { const v = []; for (let i = 0; i < 60; i++) v.push(modelDomu({ id:'obkres/' + i, obkres:true, usek, p:ctverec(0, 0, 7, 5) }, { ...krajina(), vyskyDomu:() => 25 }, profil, () => 0).vyska); return v.reduce((a, b) => a + b, 0) / v.length; };
  const kus = stredni(420), dum = stredni(); assert.ok(kus > 1.2 * dum && kus > 11 && kus < 18, dum.toFixed(1) + ' → ' + kus.toFixed(1));
});
