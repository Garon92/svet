// node tools/test_planeta_online.mjs – skutečný balíček ETOPO, žádný dotaz na mapové služby.
import { test, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { online, mrizka } from '../assets/planeta/online.js';
import { doMapy } from '../assets/planeta/prostor.js';
import { pridejKry } from '../assets/planeta/relief.js';

const puvodni = globalThis.fetch;
const dotazy = [];
const ulozene = new Map();
let chyba, chybi, vodniPlochy, vyska = 128, jehly = false, prehled = 0, bezPrehledu = false;
globalThis.caches = {
  async match(url, { cacheName }) {
    assert.equal(cacheName, 'globus-dlazdice');
    return ulozene.get(url)?.clone();
  },
  async open() { return { put: (url, r) => ulozene.set(url, r), delete: url => ulozene.delete(url) }; },
};
globalThis.fetch = async (url) => {
  if (url.protocol === 'file:') {
    if (url.pathname.endsWith('etopo.bin')) {
      prehled++;
      if (bezPrehledu) throw new Error('Zkouška chybějícího přehledu');
    }
    return new Response(await readFile(url));
  }
  dotazy.push(url);
  if (chyba?.(url)) throw new Error('Zkouška výpadku');
  if (chybi?.(url)) return new Response('Tile not found', { status: 404 });
  if (url === 'https://tiles.openfreemap.org/planet') {
    return Response.json({ tiles: [url + '/v1/{z}/{x}/{y}.pbf'] }, { headers: { 'cache-control': 'public, max-age=120' } });
  }
  // Service worker ukládá i opakovaně použitelné úspěšné obrázky a PBF.
  const r = new Response(url.endsWith('.png') ? new Uint8Array([1]) : url.endsWith('.webp') ? new Uint8Array([2]) : new Uint8Array(vodniPlochy && vOkoli(url) ? dlazdiceVody(url) : 0));
  ulozene.set(url, r.clone());
  return r;
};
globalThis.createImageBitmap = async (blob) => {
  const [druh] = new Uint8Array(await blob.arrayBuffer());
  if (druh !== 1 && druh !== 2) throw new Error('Poškozený obrázek');
  return { width: 256 * druh, height: 256 * druh, close() {} };
};
globalThis.OffscreenCanvas = class {
  getContext() { return this; }
  drawImage() {}
  getImageData(x0, y0, sirka, delka) {
    assert.ok(sirka === delka && [256, 512].includes(sirka));
    const data = new Uint8Array(sirka * delka * 4);
    const pixel = [128 + (vyska >> 8), vyska & 255, 0, 255]; // Terrarium
    for (let i = 0; i < data.length; i += 4) data.set(pixel, i);
    // Každý čtyřicátý bod má tři kilometry.
    if (jehly) for (let y = 20; y < delka; y += 40) for (let x = 20; x < sirka; x += 40) data.set([139, 184, 0, 255], (x + sirka * y) * 4);
    return { data };
  }
};
afterEach(() => {
  vyska = 128;
  jehly = bezPrehledu = false;
  dotazy.length = 0;
  ulozene.clear();
  chyba = chybi = vodniPlochy = null;
});
after(() => {
  globalThis.fetch = puvodni;
  delete globalThis.caches;
  delete globalThis.createImageBitmap;
  delete globalThis.OffscreenCanvas;
});

test('Úplná online mapa si přehled ETOPO nevyžádá ani pod hladinou moře', async () => {
  vyska = -18;
  const data = await online([25.51944, 29.20528]);
  assert.ok(!data.meta.limited && !data.meta.zaloha && !data.meta.maska);
  assert.equal(prehled, 0);
});

test('Stahování mapy počká, dokud přitékají data', async t => {
  const timeout=globalThis.setTimeout, nacti=globalThis.fetch, ted=performance.now.bind(performance);
  let lhuta, dalsi, signal, proud, posun=0;
  // Vytížený počítač by mezi kroky testu stihl skutečnou lhůtu, hodiny proto jdou padesátkrát pomaleji.
  t.mock.method(performance,'now',()=>ted()/50+posun);
  t.mock.method(globalThis,'setTimeout',(fn,ms,...a)=>{
    if(ms===2800 && !lhuta){lhuta=fn;return 0;}
    if(fn===lhuta){dalsi=ms;return 0;}
    return timeout(fn,ms,...a);
  });
  for(const tece of [true,false]){
    lhuta=dalsi=signal=proud=undefined;ulozene.clear();
    t.mock.method(globalThis,'fetch',async(url,volby)=>{
      if(typeof url!=='string' || !url.endsWith('.pbf'))return nacti(url,volby);
      signal=volby.signal;
      const telo=new ReadableStream({start(c){proud??=c; signal.addEventListener('abort',()=>{try{c.error(new Error('Konec.'))}catch{}})}});
      return new Response(telo);
    });
    try {
      const beh=online([14.445,50.081]);
      const klid=async()=>{for(let i=0;i<30;i++)await new Promise(ok=>setImmediate(ok))};
      for(let i=0;i<200 && !proud;i++)await new Promise(ok=>setImmediate(ok));
      posun+=5000;
      if(tece)proud.enqueue(new Uint8Array(1200));
      await klid();
      lhuta();
      assert.ok(!signal.aborted && dalsi>0,'první konec lhůty stahování ještě nezastaví');
      // Druhá kontrola po odmlce už čekání ukončí.
      if(tece){assert.ok(dalsi>600);posun+=5000;lhuta();}
      assert.equal(dalsi,40);
      lhuta();
      assert.ok(signal.aborted);
      globalThis.fetch.mock.restore();
      await beh;
    }finally{ globalThis.fetch.mock?.restore(); }
  }
});

test('Při výpadku vektorů i masky zůstanou dostupné původní výšky', async () => {
  vyska = -18;
  bezPrehledu = true;
  chyba = url => !url.endsWith('.png');
  const data = await online([25.51944, 29.20528]);
  assert.ok(!data.meta.maska && !data.meta.zaloha && data.heights.every(v => v === -18));
});

test('Oáza Síwa pod hladinou moře zůstane souší i při částečném a úplném výpadku vektorů', async () => {
  vyska = -18;
  for (const vse of [true, false]) {
    ulozene.clear();
    let mrtva;
    chyba = url => vse ? !url.endsWith('.png') : url.endsWith('.pbf') && url === (mrtva ??= url);
    const data = await online([25.51944, 29.20528]);
    assert.ok(!data.meta.zaloha && data.meta.maska && data.meta.limited);
    assert.equal(data.meta.vectorLoaded, vse ? 0 : data.meta.vectorTiles - 1);
    assert.equal(data.meta.mapaChybi, vse ? data.meta.vectorTiles : 1);
    const stred = 160 * 321 + 160;
    assert.ok(data.cover[stred] !== 80 && data.heights[stred] > 0);
    assert.equal(data.heights[stred] + data.waterLevel, -18);
  }
});

test('Bez vektorů rozezná maska oceán i Mrtvé moře a ponechá výšky z PNG', async () => {
  chyba = url => !url.endsWith('.png');
  for (const [bod, h, hladina] of [[[0,0], -100, 0], [[35.5,31.5], -420, -420]]) {
    vyska = h;
    const data = await online(bod);
    assert.ok(data.meta.maska && !data.meta.zaloha && data.cover.every(k => k === 80));
    assert.equal(data.waterLevel, hladina);
  }
});

test('Chybné hloubky z dlaždice u Kochi nevytvoří propast ani v dálce', async () => {
  vyska = -15039;
  chyba = url => !url.endsWith('.png');
  const data = await online([76.199, 9.99]);
  assert.ok(!data.meta.zaloha && data.heights.every(v => v >= -500));
  assert.equal(data.dalka[80 * 161 + 80], -500);
});

test('Chybné jehly zmizí z obzoru, jemný výškopis výřezu se nemění', async () => {
  vyska = 20;
  jehly = true;
  chyba = url => !url.endsWith('.png');
  const data = await online([-151.745, -16.505]);
  for (const pas of [data.predhuri, data.pohori]) assert.ok(pas.pole.every(v => v === 20));
  assert.ok(data.dalka.some(v => v > 1000));
});

// Mapa vody pro předhůří a hory. Výřez má vlastní podrobnější dlaždice.
const vOkoli = url => /\/v1\/(8|10)\//.test(url);

// Vektorová dlaždice s vrstvou vody. Plochy jsou obdélníky [třída, západ, sever, východ, jih].
function dlazdiceVody(url) {
  const [zoom, x, y] = url.match(/(\d+)\/(\d+)\/(\d+)\.pbf$/).slice(1).map(Number), n = 2 ** zoom;
  const X = lon => Math.min(4096, Math.max(0, Math.round(((lon + 180) / 360 * n - x) * 4096)));
  const Y = lat => Math.min(4096, Math.max(0, Math.round((n * (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 - y) * 4096)));
  const cislo = v => v > 127 ? [v % 128 + 128, ...cislo(Math.floor(v / 128))] : [v], posun = v => cislo(v < 0 ? -2 * v - 1 : 2 * v);
  const pole = (klic, data) => [klic * 8 + 2, ...cislo(data.length), ...data], text = t => [...new TextEncoder().encode(t)];
  const plochy = vodniPlochy.map(([trida, a, b, c, d]) => [trida, X(a), Y(b), X(c), Y(d)]).filter(([, a, b, c, d]) => c > a && d > b);
  return new Uint8Array(pole(3, [15 * 8, 2, ...pole(1, text('water')), 5 * 8, ...cislo(4096), ...pole(3, text('class')),
    ...plochy.flatMap(([trida, a, b, c, d], i) => [...pole(4, pole(1, text(trida))), ...pole(2, [...pole(2, [0, i]), 3 * 8, 3,
      ...pole(4, [9, ...posun(a), ...posun(b), 26, ...posun(c - a), 0, 0, ...posun(d - b), ...posun(a - c), 0, 15])])])]));
}

test('Obrys moře z mapy srovná hladinu v okolí, jezero ani souš nezmění', async () => {
  vyska = 40;
  vodniPlochy = [['ocean', 13, 51, 14.41, 49], ['lake', 14.44, 50.1, 14.46, 50.06], ['lake', 14.3, 50.1, 14.4, 50], ['ocean', 14.43, 50.11, 14.5, 50.095]];
  const data = await online([14.42, 50.08]);
  const bod = ({ pole, n, krok }, x, z = 0) => pole[(n * n - 1) / 2 + Math.round(x / krok) + n * Math.round(z / krok)];
  // Podrobné okolí sahá jen po hranici stažených dlaždic.
  const dalka = { pole: data.dalka, n: 161, krok: 64 }, vDosahu = (m, body) => body.filter(x => m !== dalka || Math.abs(x) < 1300).map(x => bod(m, x));
  // Hranice moře je 715 metrů na západ, jezero v moři patří k moři. Záliv leží na severu.
  for (const m of [data.predhuri, data.pohori, dalka]) {
    const more = vDosahu(m, [-3840, -1280, -960]), sous = vDosahu(m, [-320, 0, 960, 1920, 3840]);
    assert.ok(more.length > 1 && more.every(v => v === -1.5), `moře ${more}`);
    assert.ok(sous.length > 2 && sous.every(v => v === 40), `souš a jezero ${sous}`);
    assert.ok(!('voda' in m));
  }
  for (const m of [data.predhuri, data.pohori]) assert.deepEqual([bod(m, 1920, -1920), bod(m, 1920, 1920)], [-1.5, 40]);
  assert.ok(data.heights.every(v => v === 40));
  assert.ok(dotazy.some(u => u.includes('/v1/10/')) && dotazy.some(u => u.includes('/v1/8/')));
});

test('Mapa vody v okolí je volitelná a ve vyšších horách se nestahuje', async () => {
  vodniPlochy = [['ocean', 13, 51, 14.41, 49]];
  vyska = 40;
  chyba = vOkoli;
  const data = await online([14.42, 50.08]);
  assert.ok(data.predhuri.pole.every(v => v === 40) && data.pohori.pole.every(v => v === 40));
  assert.ok(!('voda' in data.predhuri) && !('voda' in data.pohori));
  chyba = null;
  vyska = 71;
  ulozene.clear();
  dotazy.length = 0;
  const vysoko = await online([14.42, 50.08]);
  assert.ok(vysoko.predhuri.pole.every(v => v === 71));
  assert.equal(dotazy.filter(vOkoli).length, 0);
});

test('Oba póly a okolí bez jediného požadavku na mapovou službu', async () => {
  const sever = await online([70, 90]);
  assert.ok(sever.meta.zaloha && sever.meta.led && sever.cover.includes(70) && sever.cover.includes(80));
  const jih = await online([-32, -90]);
  assert.ok(jih.meta.zaloha && jih.heights.every(v => v > 2700 && v < 2900) && jih.cover.every(v => v === 70));
  const zaPolem = await online(doMapy(sever.origin, 0, -1024));
  assert.equal(zaPolem.heights[160 * 321 + 160], sever.heights[32 * 321 + 160]);
  assert.equal(dotazy.length, 0);
});

test('Rodičovský zákaz internetu, vysoké hory, proláklina a oceán přes 180°', async () => {
  const hory = await online([86.92, 27.986], false);
  assert.ok(hory.heights.every(v => v > 5000 && v < 9000));
  const jezero = await online([35.5, 31.5], false);
  assert.ok(jezero.waterLevel < -200 && jezero.cover.every(v => v === 80));
  const more = await online([180.001, 0], false);
  assert.ok(more.origin[0] < -179 && more.heights.every(v => v < 0));
  assert.deepEqual(more.heights, (await online([-179.999, 0], false)).heights);
  assert.equal(dotazy.length, 0);
  await assert.rejects(online([12, 91]), /souřadnice/);
});

test('Výpadek výšek vrátí lokální reliéf, bez dostupných vektorů zůstanou online výšky', async () => {
  chyba = () => true;
  const a = await online([14.42, 50.08]);
  assert.ok(a.meta.zaloha && a.heights.every(v => v > 100 && v < 600));
  assert.equal(a.dalka, undefined);
  // Hlavní i záložní výšky selhaly, náhradní krajina přesto nic dalšího nestahuje.
  for (const sluzba of ['tiles.mapterhorn.com', 'elevation-tiles-prod']) assert.ok(dotazy.some(url => url.includes(sluzba)));
  assert.ok(!a.buildings.length && !a.roads.length && !a.meta.vectorTiles && !a.meta.mapzen);
  chyba = url => !url.endsWith('.png');
  const b = await online([14.42, 50.08]);
  assert.ok(!b.meta.zaloha && b.meta.limited && b.heights.every(v => v === 128));
  assert.equal(b.dalka.length, 161 * 161);
  assert.equal(b.dalka[80 * 161 + 80], 128);
  assert.ok(b.dalka.some(Number.isNaN) && b.dalka.filter(Number.isFinite).length > 41 * 41);
  assert.ok(b.dalka.every(v => v === 128 || Number.isNaN(v)));
});

test('Jediná PNG dlaždice uprostřed výřezu nemůže přetéct do prázdné poloviny plátna', async () => {
  chyba = url => !url.endsWith('.png');
  dotazy.length = 0;
  const data = await online([.02197265625, .02197265]);
  assert.equal(dotazy.filter(url => url.includes('/terrarium/13/')).length, 1);
  assert.ok(dotazy.filter(url => url.endsWith('.png')).length <= 9);
  for (const pas of [data.predhuri,data.pohori]) assert.ok(pas.pole.every(v => v === 128));
  assert.ok(data.heights.every(v => v === 128));
  for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    assert.equal(data.dalka[80 * 161 + 80 + 35 * (x + 161 * z)], 128);
    assert.ok(Number.isNaN(data.dalka[80 * 161 + 80 + 40 * (x + 161 * z)]));
  }
});

test('Jeden chybějící PBF, opakovaný let a opětovné použití indexu i dlaždic', async () => {
  ulozene.clear();
  let mrtva;
  chyba = url => url.endsWith('.pbf') && url === (mrtva ??= url);
  const { meta } = await online([179.999, 0]);
  assert.equal(meta.vectorLoaded + 1, meta.vectorTiles);
  assert.equal(meta.mapaChybi, 1);
  assert.equal(dotazy.filter(u => u === mrtva).length, 2);
  assert.ok(meta.limited && meta.version === 'v1');
  chyba = null;
  dotazy.length = 0;
  const b = await online([179.999, 0]);
  assert.equal(dotazy.length, 1);
  assert.ok(b.meta.cacheHits > meta.vectorTiles && !b.meta.limited);
  const c = await online(doMapy(b.origin, 1024, 0));
  assert.ok(c.meta.cacheHits > 1 && c.meta.vectorTiles <= 9 && !c.meta.limited);
});

test('Ztracené spojení s mapou napraví druhý pokus, chybějící dlaždici hra znovu nežádá', async () => {
  const poprve = new Set();
  chyba = url => (url.endsWith('.pbf') || url.endsWith('/planet')) && !poprve.has(url) && poprve.add(url);
  const a = await online([14.42, 50.08]);
  assert.ok(poprve.size > 1);
  assert.equal(a.meta.vectorLoaded, a.meta.vectorTiles);
  assert.ok(!a.meta.mapaChybi && !a.meta.limited);
  // Odpověď 404 znamená, že tam mapa nic nemá. Není důvod ji dohánět.
  chyba = null; dotazy.length = 0; ulozene.clear();
  let prvni;
  chybi = url => url.endsWith('.pbf') && url === (prvni ??= url);
  const b = await online([14.42, 50.08]);
  assert.equal(b.meta.vectorLoaded, b.meta.vectorTiles - 1);
  assert.equal(b.meta.mapaChybi, 0);
  assert.equal(dotazy.filter(u => u === prvni).length, 1);
});

test('Chybné PNG a PBF v mezipaměti nahradí příští přistání bez stažení platných sousedů', async () => {
  const bod = [.02197265625, .02197265];
  for (const pripona of ['.png', '.webp', '.pbf']) {
    ulozene.clear();
    chyba = pripona === '.png' ? url => url.endsWith('.webp') : null;
    await online(bod);
    const url = [...ulozene.keys()].find(u => u.endsWith(pripona) && (pripona === '.pbf' || u.includes(pripona === '.png' ? '/13/' : '/12/')));
    ulozene.set(url, new Response(new Uint8Array([15])));
    dotazy.length = 0;
    const vadna = await online(bod);
    // Bez hlavních výšek stačí záložní, bez obojích zůstane jen hrubá mapa.
    assert.equal(vadna.meta.limited, pripona !== '.webp');
    assert.equal(vadna.meta.zaloha, pripona === '.png');
    assert.equal(!!vadna.meta.mapzen, pripona === '.webp');
    assert.ok(!ulozene.has(url));
    assert.ok(!dotazy.includes(url));
    dotazy.length = 0;
    const zdrava = await online(bod);
    assert.ok(!zdrava.meta.limited && !zdrava.meta.zaloha);
    assert.deepEqual(dotazy.filter(u => u.endsWith(pripona)), [url]);
  }
});

test('Přehledy mají rozumný rozsah i na datové hranici, výpadek smí postihnout jen jeden pás', async () => {
  for (const lat of [-84, -50, 0, 37, 83]) {
    const m=mrizka([179.999,lat],true,40960);
    assert.ok(m.tiles.length<=4);
    assert.ok(m.tiles.some(t=>t.x===0) && m.tiles.some(t=>t.x===2**m.zoom-1));
  }
  chyba = url => /terrarium\/8\/|mapterhorn\.com\/7\//.test(url);
  const data = await online([14.42,50.08]);
  assert.ok(!data.meta.zaloha && !data.pohori && data.predhuri);
  assert.ok(data.predhuri.pole.every(v=>v===128) && data.heights.every(v=>v===128));
  assert.ok(dotazy.filter(url=>/png$|webp$/.test(url)).length<=16);
  const polar = await online([179.9,87]);
  assert.ok(polar.meta.zaloha && polar.pohori.pole.every(Number.isFinite));
});

// Skutečný kód vlákna se snímky, jen bez sítě a bez kreslení.
test('Družicové snímky zvládnou oceán, oba póly i datovou hranici', async t => {
  const adresy = [], sitTestu = globalThis.fetch;
  let vlakno;
  Object.assign(globalThis, {
    self: {},
    postMessage: data => vlakno.onmessage({ data }),
    // Nad otevřeným oceánem služby vracejí malý prázdný obrázek.
    fetch: async url => {
      const u = new URL(url), svet = u.hostname === 'server.arcgisonline.com';
      adresy.push(u);
      return new Response(new Uint8Array(svet ? 2521 : 900), { headers: { 'content-type': svet ? 'image/jpeg' : 'image/png' } });
    },
  });
  t.after(() => { globalThis.fetch = sitTestu; delete globalThis.self; delete globalThis.postMessage; });
  const { letecky } = await import('../assets/planeta/letecky.js');
  await import('../assets/planeta/letecky-prace.js');
  const prijmi = globalThis.self.onmessage;
  for (const [nazev, misto, strany] of [
    ['oceán', [-150.2, 5.1], [12300, 82000]],
    ['severní pól', [70, 90], []],
    ['jižní pól', [-32, -90], []],
    ['Severní ledový oceán', [20, 86], []],
    ['Antarktida', [20, -75], []],
    ['datová hranice', [179.999, -17], []],
    ['za datovou hranicí', [180.001, 0], []],
    // Třicet kilometrů od hranice se menší snímek ještě vejde, větší už ne.
    ['Fidži', [-179.7, -17], [12300]],
  ]) {
    adresy.length = 0;
    const s = letecky({ uspora: false, internet: () => true, vlakno: () => vlakno = { postMessage: data => prijmi({ data }), terminate() {} } });
    s.pristan(misto);
    for (let i = 0; i < 50 && (s.stav.druzice > 0 || s.stav.ceka > 0); i++) await new Promise(r => setTimeout(r, 4));
    assert.deepEqual([s.stav.druzice, s.stav.ceka], [0, 0], nazev + ': hra na snímek dál čeká');
    assert.deepEqual([s.stav.chyb, s.stav.chybDruzice || 0, s.stav.dlazdic], [0, 0, 0], nazev);
    // Celosvětový zdroj to nad mořem po osmi prázdných dlaždicích na půl minuty vzdá. Vlákno
    // je v testu společné, klid z prvního místa proto platí i na dalších. K pólům nesahá vůbec.
    const zeSveta = adresy.filter(u => u.hostname === 'server.arcgisonline.com').length;
    assert.ok(nazev === 'oceán' ? zeSveta >= 8 && zeSveta <= 11 : !zeSveta, `${nazev}: ${zeSveta} dotazů na letecký snímek`);
    assert.ok(adresy.every(u => ['titiler.terrascope.be', 'server.arcgisonline.com'].includes(u.hostname)), nazev + ': dotaz na úřad, který tu nic nemá');
    // Mapa pokryvu se ptá na stejné čtverce, jen kvůli vodě.
    const box = vrstva => adresy.filter(u => u.searchParams.get('layers')?.includes(vrstva)).map(u => u.searchParams.get('bbox')).sort();
    assert.deepEqual(box('-map-'), box('s2rgbnir'), nazev);
    const naZemi = adresy.filter(u => u.searchParams.get('layers')?.includes('s2rgbnir')).map(u => {
      const [x0, y0, x1, y1] = u.searchParams.get('bbox').split(',').map(Number);
      assert.ok([x0, y0, x1, y1].every(v => Math.abs(v) <= 20037508.4), nazev + ': čtverec přesahuje mapu');
      assert.ok(Math.abs((x1 - x0) - (y1 - y0)) < 1, nazev + ': snímek není čtverec');
      return (x1 - x0) * Math.cos(misto[1] * Math.PI / 180);
    }).sort((a, b) => a - b);
    assert.equal(naZemi.length, strany.length, nazev);
    naZemi.forEach((v, i) => assert.ok(Math.abs(v / strany[i] - 1) < .01, `${nazev}: strana ${v.toFixed(0)} m`));
    s.zrus();
  }
  // Spojení se ztratilo až po začátku přistání. Vlákno nic neodešle a hra na snímky nečeká.
  adresy.length = 0;
  globalThis.self.navigator = { onLine: false };
  const s = letecky({ uspora: false, internet: () => true, vlakno: () => vlakno = { postMessage: data => prijmi({ data }), terminate() {} } });
  s.pristan([15.4537, 49.1841]);
  for (let i = 0; i < 50 && (s.stav.druzice > 0 || s.stav.ceka > 0); i++) await new Promise(r => setTimeout(r, 4));
  assert.deepEqual([adresy.length, s.stav.druzice, s.stav.ceka, s.stav.chybDruzice, s.stav.chyb], [0, 0, 0, 2, 61]);
  s.zrus();
});

test('Severní ledový oceán zamrzá i na mapě, k jihu ledu ubývá a hráč začne na kře', async () => {
  const podil = d => d.cover.reduce((s, t) => s + (t === 70), 0) / d.cover.length;
  const vyrez = lat => {
    const n = 321, d = { origin: [20, lat], size: n, step: 8, spawn: [0, 0], meta: {},
      cover: new Uint8Array(n * n).fill(81), heights: new Float32Array(n * n).fill(-500) };
    d.cover.fill(30, 0, n);
    d.heights.fill(12, 0, n);
    pridejKry(d);
    return d;
  };
  const [pol, sever, okraj, jih] = [90, 84, 81.5, 79].map(vyrez);
  assert.ok(podil(pol) > .8 && podil(pol) < 1, 'pól ' + podil(pol));
  assert.ok(podil(sever) < podil(pol) && podil(sever) > podil(okraj) && podil(okraj) > .05, `${podil(sever)} ${podil(okraj)}`);
  assert.equal(podil(jih), 0);
  assert.equal(jih.meta.led, undefined);
  for (const d of [pol, sever, okraj]) {
    assert.ok(d.meta.led && d.cover.subarray(0, 321).every(t => t === 30), 'souš zůstane');
    const [x, z] = d.spawn, k = Math.round(z / 8 + 160) * 321 + Math.round(x / 8 + 160);
    assert.ok(d.cover[k] === 70 && d.heights[k] > .6 && d.heights[k] < 1.2, `${d.spawn} ${d.heights[k]}`);
  }
});
