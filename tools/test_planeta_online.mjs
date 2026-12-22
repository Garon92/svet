// node tools/test_planeta_online.mjs – skutečný balíček ETOPO, žádný dotaz na mapové služby.
import { test, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { online, mrizka } from '../assets/planeta/online.js';
import { doMapy } from '../assets/planeta/prostor.js';

const puvodni = globalThis.fetch;
const dotazy = [];
const ulozene = new Map();
let chyba, vyska = 128, prehled = 0, bezPrehledu = false;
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
  if (url === 'https://tiles.openfreemap.org/planet') {
    return Response.json({ tiles: [url + '/v1/{z}/{x}/{y}.pbf'] }, { headers: { 'cache-control': 'public, max-age=120' } });
  }
  // Service worker ukládá i opakovaně použitelné úspěšné PNG a PBF.
  const r = new Response(url.endsWith('.png') ? new Uint8Array([1]) : new Uint8Array());
  ulozene.set(url, r.clone());
  return r;
};
globalThis.createImageBitmap = async (blob) => {
  if (new Uint8Array(await blob.arrayBuffer())[0] !== 1) throw new Error('Poškozené PNG');
  return { width: 256, height: 256, close() {} };
};
globalThis.OffscreenCanvas = class {
  getContext() { return this; }
  drawImage() {}
  getImageData() {
    const data = new Uint8Array(512 * 512 * 4);
    const pixel = [128 + (vyska >> 8), vyska & 255, 0, 255]; // Terrarium
    for (let i = 0; i < data.length; i += 4) data.set(pixel, i);
    return { data };
  }
};
afterEach(() => {
  vyska = 128;
  bezPrehledu = false;
  dotazy.length = 0;
  ulozene.clear();
  chyba = null;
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

test('Rozběhnuté stahování mapy dostane jedinou rezervu, tiché spojení ji nedostane', async t => {
  const timeout=globalThis.setTimeout, nacti=globalThis.fetch;
  let terminy, signal;
  t.mock.method(globalThis,'setTimeout',(fn,ms,...a)=>{
    if(ms!==2800 && ms!==2700)return timeout(fn,ms,...a);
    terminy.push({fn,ms});
    return 0;
  });
  for(const velikost of [1,32768]){
    terminy=[];ulozene.clear();
    let prvni=true, spust;
    const ceka=new Promise(ok=>{spust=ok});
    t.mock.method(globalThis,'fetch',async(url,volby)=>{
      if(typeof url!=='string' || !url.endsWith('.pbf'))return nacti(url,volby);
      signal=volby.signal;
      if(prvni){
        prvni=false;
        return new Response(new Uint8Array(velikost));
      }
      await ceka;
      return new Response(new Uint8Array());
    });
    try {
      const beh=online([14.445,50.081]);
      for(let i=0;i<100 && !signal;i++)await new Promise(ok=>setImmediate(ok));
      await new Promise(ok=>setImmediate(ok));
      assert.ok(signal && !signal.aborted);
      assert.equal(terminy[0].ms,2800);
      terminy[0].fn();
      assert.equal(signal.aborted,velikost===1);
      if(!signal.aborted){
        assert.equal(terminy[1].ms,2700);
        terminy[1].fn();
        assert.ok(signal.aborted);
      }
      assert.equal(terminy.length,velikost===1?1:2);
      spust();await beh;
    }finally{
      globalThis.fetch.mock.restore();
      signal=null;spust();
    }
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
    let pokus = 0;
    chyba = url => vse ? !url.endsWith('.png') : url.endsWith('.pbf') && ++pokus === 1;
    const data = await online([25.51944, 29.20528]);
    assert.ok(!data.meta.zaloha && data.meta.maska && data.meta.limited);
    assert.equal(data.meta.vectorLoaded, vse ? 0 : data.meta.vectorTiles - 1);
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
  assert.ok(dotazy.length && dotazy.every(url => url.endsWith('.png')));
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
  let pokus = 0;
  chyba = url => url.endsWith('.pbf') && ++pokus === 1;
  const { meta } = await online([179.999, 0]);
  assert.equal(meta.vectorLoaded + 1, meta.vectorTiles);
  assert.ok(meta.limited && meta.version === 'v1');
  chyba = null;
  dotazy.length = 0;
  const b = await online([179.999, 0]);
  assert.equal(dotazy.length, 1);
  assert.ok(b.meta.cacheHits > meta.vectorTiles && !b.meta.limited);
  const c = await online(doMapy(b.origin, 1024, 0));
  assert.ok(c.meta.cacheHits > 1 && c.meta.vectorTiles <= 9 && !c.meta.limited);
});

test('Chybné PNG a PBF v mezipaměti nahradí příští přistání bez stažení platných sousedů', async () => {
  const bod = [.02197265625, .02197265];
  await online(bod);
  for (const pripona of ['.png', '.pbf']) {
    const url = [...ulozene.keys()].find(u => u.endsWith(pripona));
    ulozene.set(url, new Response(new Uint8Array([15])));
    dotazy.length = 0;
    const vadna = await online(bod);
    assert.ok(vadna.meta.limited);
    assert.equal(vadna.meta.zaloha, pripona === '.png');
    assert.ok(!ulozene.has(url));
    assert.deepEqual(dotazy, []);
    const zdrava = await online(bod);
    assert.ok(!zdrava.meta.limited && !zdrava.meta.zaloha);
    assert.deepEqual(dotazy, [url]);
  }
});

test('Přehledy mají rozumný rozsah i na datové hranici, výpadek smí postihnout jen jeden pás', async () => {
  for (const lat of [-84, -50, 0, 37, 83]) {
    const m=mrizka([179.999,lat],true,40960);
    assert.ok(m.tiles.length<=4);
    assert.ok(m.tiles.some(t=>t.x===0) && m.tiles.some(t=>t.x===2**m.zoom-1));
  }
  chyba = url => url.includes('/terrarium/8/');
  const data = await online([14.42,50.08]);
  assert.ok(!data.meta.zaloha && !data.pohori && data.predhuri);
  assert.ok(data.predhuri.pole.every(v=>v===128) && data.heights.every(v=>v===128));
  assert.ok(dotazy.filter(url=>url.endsWith('.png')).length<=12);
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
    // Nad otevřeným oceánem služba vrací malý prázdný obrázek.
    fetch: async url => { adresy.push(new URL(url)); return new Response(new Uint8Array(900), { headers: { 'content-type': 'image/png' } }); },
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
    for (let i = 0; i < 50 && s.stav.druzice > 0; i++) await new Promise(r => setTimeout(r, 4));
    assert.equal(s.stav.druzice, 0, nazev + ': hra na snímek dál čeká');
    assert.deepEqual([s.stav.chyb, s.stav.chybDruzice || 0, s.stav.dlazdic], [0, 0, 0], nazev);
    assert.ok(adresy.every(u => u.hostname === 'titiler.terrascope.be'), nazev + ': dotaz na ortofoto mimo Česko');
    const naZemi = adresy.map(u => {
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
