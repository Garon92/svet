// Jeden výřez na worker, podrobnosti v docs/planeta-online.md.
import { VectorTile, PbfReader, classifyRings, clipPolygon, clipPolyline } from '../vendor/vektor/vektor.js';
import { doplnRelief, doplnVodu } from './relief.js?v=921a6654';

import { nejblizsiPopis, jmenaStaveb, vybaveniUlic, omezVybaveni } from './ulice.js?v=921a6654';

import { atributyBudovy, plocha, vyberSektory } from './zastavba.js?v=921a6654';
import { bodyStaveb, doplnUcel } from './ucel-map.js?v=921a6654';
import { typZony } from './provoz.js?v=921a6654';
import { uvnitr } from './prostor.js?v=921a6654';
import { zaznamenejBreh } from './brehy.js?v=921a6654';
import { rozlisHladiny } from './vodni-plochy.js?v=921a6654';
import { vyuziti } from './puda.js?v=921a6654';
import { cestaZMapy } from './ulice.js?v=921a6654';

import { zDlazdice } from './arealy-data.js?v=921a6654';
import { vedeni } from './vedeni.js?v=921a6654';

const PLANET = 'https://tiles.openfreemap.org/planet';
const TEREN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const R = 1280, STEP = 8, N = 2 * R / STEP + 1;
const rad = Math.PI / 180;
const pokryv = { wood: 10, grass: 30, farmland: 40, rock: 60, sand: 60, ice: 70, wetland: 90 };
const zastavba = new Set(['residential', 'commercial', 'industrial', 'retail', 'school', 'university', 'hospital', 'garages']);

// Sousedy připravují různé workery. PNG a verzované PBF do společné
// mezipaměti ukládá sw.js (limit 500 dlaždic), tady doplníme jen jeden
// krátkodobý index aktuálního vydání. Nezapisujeme druhou kopii dlaždic.
const CACHE = 'globus-dlazdice';
function adresaDlazdic(raw) {
  const url = JSON.parse(new TextDecoder().decode(raw)).tiles[0];
  if (!url.startsWith(PLANET + '/') || !url.endsWith('/{z}/{x}/{y}.pbf')) throw new Error('Neznámý zdroj mapy.');
  return url;
}

async function ulozene(url) {
  try {
    const r = await caches.match(url, { cacheName: CACHE });
    if (r?.ok && (url !== PLANET || Number(r.headers.get('x-platnost')) > Date.now())) return r;
  } catch { /* Bez úložiště stačí prohlížeč a síť. */ }
}

// Service worker ukládá odpovědi HTTP 200 ještě před jejich dekódováním.
// Při chybě formátu zahodíme jen dotčenou dlaždici, bez opakovací smyčky.
async function zahod(url) {
  try { await (await caches.open(CACHE)).delete(url); }
  catch { /* Nedostupná mezipaměť neblokuje přistání. */ }
}

// Do limitu počítáme i rozbalené bajty z mezipaměti a odpovědi bez Content-Length.
function prenos(limit, ms, rezerva = 0) {
  const kontrola = new AbortController();
  let bajty = 0, zasahy = 0, zeSite = 0;
  // V husté zástavbě se několik velkých dlaždic stahuje současně, na pomalém
  // připojení i deset vteřin. Dokud data přitékají, lhůtu prodloužíme, město
  // bez domů by bylo horší než delší přistání. Index ani čtení z disku
  // k prodloužení nestačí. Velikostní limity platí dál.
  let zbyva = rezerva ? 4 : 0, minule = 0;
  const lhuta = () => {
    if (!zbyva-- || zeSite - minule < 32768 || kontrola.signal.aborted) return kontrola.abort();
    minule = zeSite;
    cas = setTimeout(lhuta, rezerva);
  };
  let cas = setTimeout(lhuta, ms);
  return {
    get bajty() { return bajty; },
    get zasahy() { return zasahy; },
    konec() { clearTimeout(cas); kontrola.abort(); },
    async nacti(url, max) {
      const mistni = await ulozene(url);
      if (mistni) zasahy++;
      const r = mistni || await fetch(url, { signal: kontrola.signal, credentials: 'omit', redirect: 'error',
        cache: url !== PLANET && globalThis.navigator?.serviceWorker?.controller ? 'reload' : 'default' });
      if (!r.ok || !r.body) throw new Error('Dlaždice není dostupná.');
      const ctecka = r.body.getReader(), casti = [];
      let n = 0;
      while (true) {
        const { done, value } = await ctecka.read();
        if (done) break;
        bajty += value.length;
        if (!mistni && url !== PLANET) zeSite += value.length;
        n += value.length;
        if (n > max || bajty > limit) {
          if (bajty > limit) kontrola.abort();
          await ctecka.cancel();
          throw new Error('Příliš velká dlaždice.');
        }
        casti.push(value);
      }
      const buf = new Uint8Array(n);
      let i = 0;
      for (const cast of casti) { buf.set(cast, i); i += cast.length; }
      if (url === PLANET && !mistni) {
        const pravidla = r.headers.get('cache-control') || '';
        const vteriny = Math.min(900, Number(pravidla.match(/max-age=(\d+)/i)?.[1] || 0));
        if (vteriny && !/no-store|no-cache/i.test(pravidla)) {
          adresaDlazdic(buf); // Neplatný index neukládat ani pro další výřez.
          try {
            const c = await caches.open(CACHE);
            await c.put(url, new Response(buf, { headers: { 'x-platnost': Date.now() + vteriny * 1000 } }));
          } catch { /* Nedostatek místa neblokuje přistání. */ }
        }
      }
      return buf;
    },
  };
}

export function mrizka([lon, lat], teren, dosah = R) {
  const obvod = 360 * 111320 * Math.cos(lat * rad);
  // Ve vysokých šířkách zůstaneme nejvýše na 2×2 PNG a 3×3 vektorových dlaždicích.
  const sirka = teren ? Math.max(2700, dosah * (Math.abs(lat) > 80 ? 2.24 : 2.10)) : 1350;
  const zoom = Math.min(teren ? 13 : 14, Math.floor(Math.log2(obvod / sirka)));
  const n = 2 ** zoom, delka = obvod / n, cx = n * (lon + 180) / 360;
  const X = (x) => cx + x / delka;
  const Y = (z) => n * (1 - Math.asinh(Math.tan((lat - z / 111320) * rad)) / Math.PI) / 2;
  const Z = (y) => 111320 * (lat - Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / rad);
  const okraj = teren ? .5 / 256 : 0;
  const tiles = [];
  for (let j = Math.floor(Y(-dosah) - okraj); j <= Math.floor(Y(dosah) + okraj); j++) {
    for (let i = Math.floor(X(-dosah) - okraj); i <= Math.floor(X(dosah) + okraj); i++) {
      const x = ((i % n) + n) % n; // přes datumovou hranici
      tiles.push({ i, j, x, vzdalenost: (i + .5 - cx) ** 2 + (j + .5 - Y(0)) ** 2 });
    }
  }
  tiles.sort((a, b) => a.vzdalenost - b.vzdalenost);
  return { zoom, tiles, X, Y, Z, cx, delka };
}

// Při spojení výškopisu pobřeží a mořského dna někdy vznikají úzké
// trhliny hluboké stovky metrů. Jediný takový bod ovlivní i výběr
// hladiny pro celé okolí. Opravujeme původní vzorky před interpolací,
// jen mezi dvěma blízkými okraji u hladiny. Nezvedáme plošně záporné výšky.
export function opravTrhliny(h, sirka, vyska, krok) {
  if (krok > 40 || !h.some(v => v >= -10 && v <= 60)) return 0;
  const opravy = [];
  for (let k=0; k<h.length; k++) {
    if (h[k] >= -18) continue;
    const x=k%sirka, y=Math.floor(k/sirka);
    let vaha=0, soucet=0, skok=0, pricny=false, uhlopricne=0;
    for (const [dx,dy] of smery) {
      const d=dx+dy*sirka;
      let a=1, b=1;
      while (a<=3 && x-dx*a>=0 && y-dy*a>=0 && y-dy*a<vyska && h[k-d*a]<-10) a++;
      while (b<=3 && x+dx*b<sirka && y+dy*b>=0 && y+dy*b<vyska && h[k+d*b]<-10) b++;
      if (a>3 || b>3 || a+b>5 || x-dx*a<0 || x+dx*b>=sirka || y-dy*a<0 || y+dy*b<0 || y-dy*a>=vyska || y+dy*b>=vyska) continue;
      const l=h[k-d*a], r=h[k+d*b];
      if (l < -10 || r < -10 || Math.max(l,r)>60 || Math.abs(l-r)>32) continue;
      const delka=Math.hypot(dx,dy), g=1/((a+b)*delka)**2;
      if (!dx || !dy) pricny=true;
      else uhlopricne++;
      soucet+=g*(l*b+r*a)/(a+b);
      vaha+=g;
      skok=Math.max(skok,(Math.min(l,r)-h[k])/(Math.max(a,b)*delka));
    }
    // Šikmá spojnice samotná by nařízla roh velké prolákliny.
    if ((pricny || uhlopricne===2) && skok > Math.max(26,krok*1.35)) opravy.push([k,soucet/vaha]);
  }
  // Rozhodování nesmí záviset na pořadí průchodu nebo směru pobřeží.
  for (const [k,v] of opravy) h[k]=v;
  return opravy.length;
}
const smery = [[1,0],[0,1],[1,1],[1,-1]];

// V přehledech výškopisu jsou u pobřeží chybné body a překmity kolem nich.
// Z laguny pak trčí jehla vysoká i několik kilometrů. Skutečná skála se svažuje
// přes několik bodů, takže má vysoké i sousedy. Osamělý bod nahradí medián okolí
// 5 × 5, shluk se odloupne od kraje. Ve vnitrozemí se opravují jen naprosto
// osamělé body, aby štíty zůstaly. Jemný výškopis výřezu tyhle chyby nemá
// a úzké skály, třeba Angels Landing v Zionu, jsou v něm pravé.
export function opravJehly(h, sirka, vyska, krok) {
  const okno = new Float32Array(25), prah = Math.max(150, 1.2*krok);
  let celkem = 0;
  for (let pruchod=0; pruchod<8; pruchod++) {
    const opravy = [];
    for (let y=2; y<vyska-2; y++) for (let x=2, k=x+y*sirka; x<sirka-2; x++, k++) {
      const c=h[k], a=h[k-1]+h[k+1]+h[k-sirka]+h[k+sirka];
      if (Math.abs(4*c-a) < 2*prah) continue;
      for (let j=-2, n=0; j<=2; j++) for (let i=-2; i<=2; i++) okno[n++] = h[k+i+j*sirka];
      const median=okno.sort()[12], prevys=c-median, vyse=Math.abs(prevys);
      const sousede=(a+h[k-sirka-1]+h[k-sirka+1]+h[k+sirka-1]+h[k+sirka+1])/8, podil=(sousede-median)/prevys;
      if (Math.abs(median) < 120 ? vyse > prah && podil < .15 || vyse > Math.max(200,2.5*krok) && podil < .4
        : vyse > Math.max(300,4*krok) && podil < .1) opravy.push(k, median);
    }
    // Rozhodování nesmí záviset na pořadí průchodu.
    for (let i=0; i<opravy.length; i+=2) h[opravy[i]] = opravy[i+1];
    celkem += opravy.length/2;
    if (!opravy.length) break;
  }
  return celkem;
}

async function vysky(m, sit, meta, prehled) {
  const sloupec = Math.min(...m.tiles.map(t => t.i)), radek = Math.min(...m.tiles.map(t => t.j));
  const g = new OffscreenCanvas(512, 512).getContext('2d', { willReadFrequently: true });
  await Promise.all(m.tiles.map(async ({ i, j, x }) => {
    const url = `${TEREN}/${m.zoom}/${x}/${j}.png`;
    const png = await sit.nacti(url, 300000);
    let obraz;
    try {
      obraz = await createImageBitmap(new Blob([png], { type: 'image/png' }), { colorSpaceConversion: 'none' });
      if (obraz.width !== 256 || obraz.height !== 256) throw new Error('Rozměr výškové dlaždice nesouhlasí.');
      g.drawImage(obraz, (i - sloupec) * 256, (j - radek) * 256);
    } catch (e) {
      await zahod(url);
      throw e;
    } finally { obraz?.close(); }
  }));
  const maxX = (Math.max(...m.tiles.map(t => t.i)) - sloupec + 1) * 256 - 1;
  const maxZ = (Math.max(...m.tiles.map(t => t.j)) - radek + 1) * 256 - 1;
  const w = maxX + 1;
  const d = g.getImageData(0, 0, w, maxZ + 1).data;
  const h = new Float32Array(w * (maxZ + 1));
  for (let i=0, k=0; i<h.length; i++, k+=4) h[i] = Math.max(-500, d[k]*256 + d[k+1] + d[k+2]/256 - 32768);
  if (prehled) opravJehly(h, w, maxZ + 1, m.delka/256);
  const opravy = opravTrhliny(h, w, maxZ + 1, m.delka/256);
  if (meta && opravy) meta.opravyTerenu = opravy;
  function vzorky(n, krok) {
    const pole = new Float32Array(n * n).fill(NaN), stred = (n - 1) / 2;
    for (let j = 0; j < n; j++) {
      const z = (m.Y((j - stred) * krok) - radek) * 256 - .5;
      if (z < 0 || z > maxZ) continue;
      const b = Math.min(maxZ - 1, Math.floor(z)), v = z - b;
      for (let i = 0; i < n; i++) {
        const x = (m.X((i - stred) * krok) - sloupec) * 256 - .5;
        if (x < 0 || x > maxX) continue;
        const a = Math.min(maxX - 1, Math.floor(x)), u = x - a, k = a + b * w;
        pole[j * n + i] = (1 - v) * ((1 - u) * h[k] + u * h[k + 1]) + v * ((1 - u) * h[k + w] + u * h[k + w + 1]);
      }
    }
    return pole;
  }
  return vzorky;
}

// Voda v okolí výřezu ze stejných čtverců jako výšky. 1 je moře, 2 jezero nebo řeka.
async function vodaOkoli(m, n, krok, sit) {
  const url = adresaDlazdic(await sit.nacti(PLANET, 96000)).replace('{z}', m.zoom), pole = new Uint8Array(n * n);
  const dily = await Promise.all(m.tiles.map(({ x, j }) => sit.nacti(url.replace('{x}', x).replace('{y}', j), 600000)));
  for (const kod of [2, 1]) m.tiles.forEach(({ i, j }, k) => {
    const { water } = new VectorTile(new PbfReader(dily[k])).layers;
    for (let l = 0; l < (water?.length || 0); l++) {
      const f = water.feature(l);
      if (f.type !== 3 || (f.properties.class === 'ocean' ? 1 : 2) !== kod) continue;
      for (const poly of classifyRings(f.loadGeometry()))
        vybarvi(pole, poly.map(p => p.map(b => [(i + b.x / water.extent - m.cx) * m.delka, m.Z(j + b.y / water.extent)])), kod, n, krok);
    }
  });
  return pole;
}

// Přehledy mají vlastní čas i limit. Při výpadku jednoho přiblížení
// zůstane druhé a především místní podrobný výškopis s mapou.
export async function dohled(data) {
  if (globalThis.navigator?.connection?.saveData) return;
  const sit = prenos(1250000, 2350), mapa = prenos(1500000, 2350);
  async function pas(n, krok) {
    const m = mrizka(data.origin, true, (n - 1) * krok / 2);
    if (m.tiles.length > 4 || m.tiles.some(t => t.j < 0 || t.j >= 2 ** m.zoom)) return;
    const pole = (await vysky(m, sit, null, true))(n, krok);
    // Výš než 70 metrů neleží moře ani ve výškopisu měřeném od elipsoidu.
    const voda = pole.some(v => v < 70) && await vodaOkoli(m, n, krok, mapa).catch(() => {});
    return { n, krok, pole, ...voda && { voda } };
  }
  try {
    const [dal, bliz] = await Promise.allSettled([pas(257, 320), pas(193, 64)]);
    if (dal.value) {
      data.pohori = dal.value;
      if(data.meta) data.meta.dohled = 40960;
    }
    if (bliz.value) data.predhuri = bliz.value;
  } finally { sit.konec(); mapa.konec(); }
  if(data.meta) {
    data.meta.bytes += sit.bajty + mapa.bajty;
    data.meta.cacheHits += sit.zasahy + mapa.zasahy;
  }
}

// Sudý–lichý průchod všemi prstenci zachová i ostrůvky v jezerech.
function vybarvi(pole, prstence, kod, n = N, krok = STEP) {
  const radky = new Map(), r = (n - 1) * krok / 2;
  for (const p of prstence) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[j], [c, d] = p[i];
    for (let z = Math.ceil(Math.max(-r, Math.min(b, d)) / krok) * krok; z < Math.min(r + .01, Math.max(b, d)); z += krok) {
      if (!radky.has(z)) radky.set(z, []);
      radky.get(z).push(Math.min(n, Math.max(0, Math.ceil((r + a + (z - b) * (c - a) / (d - b)) / krok))));
    }
  }
  for (const [z, xs] of radky) {
    xs.sort((a, b) => a - b);
    const posun = (z + r) / krok * n;
    for (let i = 1; i < xs.length; i += 2) pole.fill(kod, posun + xs[i - 1], posun + xs[i]);
  }
}

function preved(data, m, { i, j, x }, buf, cile, obrysy) {
  const { layers } = new VectorTile(new PbfReader(buf));
  // Mapové dlaždice mají přesahy. Ořízneme je na vlastní část výřezu.
  const box = [Math.max(-R, (i - m.cx) * m.delka), Math.max(-R, m.Z(j)),
    Math.min(R + .01, (i + 1 - m.cx) * m.delka), Math.min(R + .01, m.Z(j + 1))];
  for (const typ of ['landuse', 'landcover', 'water', 'transportation', 'building']) {
    const vrstva = layers[typ];
    if (!vrstva) continue;
    const bod = (p) => [(i + p.x / vrstva.extent - m.cx) * m.delka, m.Z(j + p.y / vrstva.extent)];
    for (let k = 0; k < vrstva.length; k++) {
      const f = vrstva.feature(k), t = f.properties, trida = t.class;
      if (t.brunnel === 'tunnel' && typ==='transportation' && f.type===2 && !t.indoor &&
          (trida==='path' || trida==='service' && !t.layer && t.service!=='parking_aisle') &&
          (!t.layer || t.layer>=-1) && t.access!=='private' && t.foot!=='private') {
        const cesta=cestaZMapy(t);
        if(cesta && !cesta.zakaz && !cesta.bezPesich && !['cycleway','steps'].includes(cesta.podtrida)) for(const linie of f.loadGeometry()){
          for(const p of clipPolyline(linie.map(bod),box)) if(p.length>1 && p.length<=14 && data.tunely.length<720){
            data.tunely.push({id:f.id,...cesta,p});
          }
        }
      }
      if (t.brunnel === 'tunnel' || t.indoor || t.hide_3d && typ!=='building') continue;
      const id = f.id ?? `${m.zoom}/${x}/${j}/${k}`;
      const dlazba = typ === 'transportation' && f.type === 3 && trida === 'path' &&
        ['pedestrian', 'footway', 'plaza'].includes(t.subclass) && t.surface !== 'unpaved' && !t.brunnel;
      if (typ==='transportation' && f.type===3 && trida==='bridge'){
        for(const poly of classifyRings(f.loadGeometry())){
          if(!poly.length || data.obrysyMostu.length>=1000) continue;
          const p=clipPolygon(poly[0].map(bod),box);
          if(p.length>=3 && plocha(p)>5) data.obrysyMostu.push(p);
        }
        continue;
      }
      if (typ === 'transportation' && !dlazba) {
        if (f.type !== 2) continue;
        const cesta = cestaZMapy(t);
        if (!cesta) continue;
        // Pořadí nadjezdů je relativní. Vrstva 2 neznamená výšku 2 m.
        if (Number.isInteger(t.layer) && t.layer>=-8 && t.layer<=8) cesta.vrstva=t.layer;
        const svetlost=Number(t['maxheight:physical'] ?? t.maxheight);
        if (svetlost>=1.8 && svetlost<9) cesta.prujezdnaVyska=svetlost;
        const nadVodou=Number(t['bridge:clearance']);
        if (cesta.most && nadVodou>=.6 && nadVodou<=95) cesta.nadVodou=nadVodou;
        if(t.surface==='unpaved') cesta.povrch=t.surface;
        if(t.lit==='yes' || t.lit==='no') cesta.lit=t.lit;
        if(t.service==='parking_aisle' && trida!=='path') {
          cesta.podtrida='parking_aisle';
          if(!(t.width>.5 && t.width<=30)) cesta.w=4.8;
        }
        if(trida==='service' && ['driveway','alley'].includes(t.service)) cesta.podtrida=t.service;
        if(t.width>.5 && t.width<=30) cesta.sirkaZMapy=true;
        for (const linie of f.loadGeometry()) {
          for (const p of clipPolyline(linie.map(bod), box)) if (p.length > 1) data.roads.push({ id, ...cesta, p });
        }
        continue;
      }
      if (f.type !== 3) continue;
      let kod = dlazba ? 102 : 0;
      if (typ === 'landuse' && zastavba.has(trida)) kod = 50;
      if (typ === 'landcover') kod = t.subclass === 'mangrove' ? 95 : t.subclass === 'scrub' ? 20 :
        t.subclass === 'orchard' ? 41 : pokryv[trida];
      if (typ === 'water' && !t.intermittent && trida !== 'swimming_pool')
        kod = trida === 'ocean' ? 81 : trida==='lake' ? 82 : trida==='river' ? 83 : 80;
      const ucel = vyuziti(typ, trida, t.subclass);
      const zona=typ==='landuse' && typZony(trida);
      const puvod=typ==='landuse' && ['brownfield','greenfield','disused'].includes(trida) ? 3 :
        typ!=='landcover' ? 0 : ['scrub','heath','brush'].includes(t.subclass) ? 2 :
        ['meadow','grassland'].includes(t.subclass) ? 1 : trida==='wood' ? 4 : 0;
      if (typ !== 'building' && !kod && !ucel && !puvod && !zona) continue;
      for (const [cast, poly] of classifyRings(f.loadGeometry()).entries()) {
        if (!poly.length) continue;
        const obrys = clipPolygon(poly[0].map(bod), box);
        const p = obrys.filter(([a, b], n) => {
          const [c, d] = obrys[(n + 1) % obrys.length];
          return a !== c || b !== d;
        });
        if (p.length < 3) continue;
        if (typ === 'building') {
          // Zapsané podpěry nebývají ani metr široké. Bez nich se
          // zvýšený překlad či vrchol pomníku vznáší nad prázdným místem.
          const podpera=t.render_height>5 || t.render_min_height>0 || t.colour;
          if (plocha(p) < (podpera ? .22 : 3)) continue;
          const diry = [];
          for (let l=1; l<poly.length; l++) {
            const dvur = clipPolygon(poly[l].map(bod), box);
            const cisty = dvur.filter(([x,z],k) => {
              const dalsi = dvur[(k+1)%dvur.length];
              return dalsi[0] !== x || dalsi[1] !== z;
            });
            if (cisty.length>=3 && plocha(cisty)>=1) diry.push(cisty);
          }
          // OpenMapTiles sdružuje i nepřilehlé půdorysy do jednoho prvku.
          const dum = { id: `${id}/${x}/${j}/${cast}`, ...atributyBudovy(t), p };
          if (diry.length) dum.diry = diry;
          if (!t.hide_3d) data.buildings.push(dum);
          else if (obrysy.length<2600) obrysy.push(dum);
        } else {
          const diry = poly.slice(1).map((prstenec) => clipPolygon(prstenec.map(bod), box));
          if(typ==='water') zaznamenejBreh(data,[p,...diry],box);
          if (dlazba) {
            // Polygony dopravy na rozdíl od běžných linií zabírají celé náměstí.
            // Přesah mostu nebo nábřeží nesmí přepsat už rozpoznanou vodní plochu.
            data.dlazba ??= new Uint8Array(N * N);
            vybarvi(data.dlazba, [p, ...diry], kod);
          } else if (kod) vybarvi(data.cover, [p, ...diry], kod);
          if (puvod) {
            data.porostMapy??=new Uint8Array(N*N);
            vybarvi(data.porostMapy,[p,...diry],puvod);
          }
          if (ucel) {
            data.uziti ??= new Uint8Array(N * N);
            vybarvi(data.uziti, [p, ...diry], ucel);
          }
          if(zona){
            data.zony??=new Uint8Array(N*N);
            vybarvi(data.zony,[p,...diry],zona);
          }
          if(typ==='landcover' && (trida==='rock' || trida==='sand' || t.subclass==='beach')) {
            data.druhBrehu??=new Uint8Array(N*N);
            vybarvi(data.druhBrehu,[p,...diry],t.subclass==='beach'?1:trida==='sand'?2:3);
          }
          if (t.subclass === 'beach') data.areas.push({ kind:'beach',p,diry });
        }
      }
    }
  }
  const prevedBod = (p, n) => [(i + p.x / n - m.cx) * m.delka, m.Z(j + p.y / n)];
  bodyStaveb(layers.poi,prevedBod,box,cile,data.provozovny);
  const vybaveni = vybaveniUlic(layers.poi, prevedBod, box);
  if (box[0] < 600 && box[2] > -600 && box[1] < 600 && box[3] > -600) {
    const popis = nejblizsiPopis(layers, prevedBod);
    (data.jmena ??= []).push(...jmenaStaveb(layers.poi, prevedBod));
    if (popis && (!data.meta.okoli || popis.cena < data.meta.okoli.cena)) data.meta.okoli = popis;
  }
  for (const p of vybaveni) data.vybaveni.push(p);
  omezVybaveni(data.vybaveni);
  if(data.vedeni.length<5200) {
    try { data.vedeni.push(...vedeni(layers,prevedBod,box)); }
    catch { /* Vadná větev nesmí vyřadit okolní ulice. */ }
  }
  if(data.pozemky.length<5000) {
    try { data.pozemky.push(...zDlazdice(layers,prevedBod,box)); }
    catch { /* Neúplný obrys nesmí vyřadit domy a cesty z celé dlaždice. */ }
  }
}

async function vektory(data, m, sit) {
  const raw = await sit.nacti(PLANET, 96000);
  const url = adresaDlazdic(raw);
  const adresa = ({ x, j }) => url.replace('{z}', m.zoom).replace('{x}', x).replace('{y}', j);
  data.meta.version = url.slice(PLANET.length + 1).split('/')[0];
  // Fronta začíná dlaždicí uprostřed, skládání je nezávislé na pořadí stažení.
  const odpovedi = [];
  let dalsi = 0;
  async function nacti() {
    while (dalsi < m.tiles.length) {
      const k = dalsi++;
      odpovedi[k] = await sit.nacti(adresa(m.tiles[k]), 2300000).catch(() => null);
    }
  }
  await Promise.all(Array.from({ length: 4 }, nacti));
  const cile=[], obrysy=[];
  for (let i = 0; i < odpovedi.length; i++) {
    if (!odpovedi[i]) continue;
    // Chybná dlaždice nesmí nechat napůl vykreslené objekty ani zničit platné sousedy.
    const { buildings, roads, areas } = data;
    const delky = [buildings.length, roads.length, areas.length,cile.length,obrysy.length,data.provozovny.length,data.obrysyMostu.length,data.tunely.length];
    const druhBrehu=data.druhBrehu?.slice(),porostMapy=data.porostMapy?.slice(),zony=data.zony?.slice();
    const kod = data.cover.slice(), dlazba = data.dlazba?.slice(), uziti = data.uziti?.slice(), breh = data.breh?.slice();
    try {
      preved(data, m, m.tiles[i], odpovedi[i],cile,obrysy);
      m.tiles[i].hotovo = true;
      data.meta.vectorLoaded++;
    } catch {
      [buildings.length, roads.length, areas.length,cile.length,obrysy.length,data.provozovny.length,data.obrysyMostu.length,data.tunely.length] = delky;
      data.cover = kod;
      data.druhBrehu=druhBrehu;
      data.porostMapy=porostMapy;
      data.zony=zony;
      data.uziti = uziti;
      data.breh = breh;
      data.dlazba = dlazba;
      await zahod(adresa(m.tiles[i]));
    }
  }
  doplnUcel(data.buildings,cile,obrysy);
  // Obrys celé stavby pod bodem dopadu, její díly můžou mít mezi sebou volno.
  data.celky=obrysy.filter(b=>uvnitr(b.p,0,0)).map(b=>b.p);
}

export function voda(data) {
  const { heights, cover, meta } = data;
  meta.more = cover.includes(81);
  if(cover.includes(81))meta.ocean=true;
  if(rozlisHladiny(data)) return;
  const mezery = meta.vectorLoaded < meta.vectorTiles && !meta.maska;
  if (!meta.vectorLoaded && mezery) {
    for (let i = 0; i < heights.length; i++) if (heights[i] <= 0) cover[i] = 80;
    return;
  }
  const hladiny = [];
  let more = false, minimum = Infinity;
  for (let i = 0; i < cover.length; i++) {
    if (cover[i] === 81) { more = true; cover[i] = 80; }
    if (cover[i] === 80) hladiny.push(heights[i]);
    else minimum = Math.min(minimum, heights[i]);
  }
  if (!more && hladiny.length) {
    hladiny.sort((a, b) => a - b);
    data.waterLevel = Math.round(hladiny[Math.floor(hladiny.length / 2)]);
    // Malá kapsa vadných vzorků na břehu nesmí vymazat celou řeku.
    // Skutečné údolí pod vysoko položeným jezerem naopak nezasypeme.
    const pocet = hladiny.length;
    const rozdil = hladiny[Math.floor(pocet*.9)] - hladiny[Math.floor(pocet*.1)];
    const ruzneHladiny = !meta.zaloha && pocet>=40 && rozdil>18;
    if (ruzneHladiny || data.waterLevel - minimum > 20) {
      let dole = 0, hluboko = 0;
      for (let i=0; i<cover.length; i++) {
        if (cover[i] === 80) continue;
        const hloubka = data.waterLevel - heights[i];
        if (hloubka > 6) dole++;
        if (hloubka > 20) hluboko++;
      }
      const sous = cover.length - hladiny.length;
      if (!ruzneHladiny && hluboko <= sous * .001 && dole <= sous * .01 && hladiny.length >= 100) {
        meta.nerovnostiBrehu = hluboko;
      } else {
        // Posun souřadnic je nezávislý na úrovni jednotlivých nádrží.
        // Místní hladiny dokončí worker po úpravách terénu.
        data.waterLevel = Math.min(0, Math.floor(minimum) - 3);
        if (!meta.zaloha) {
          meta.spad = true;
          for (let i=0; i<heights.length; i++) heights[i] = Math.max(.45, heights[i]-data.waterLevel);
          return;
        }
        for (let i = 0; i < cover.length; i++) if (cover[i] === 80) cover[i] = 0;
      }
    }
  } else if (!more && minimum <= 0 && !mezery) {
    data.waterLevel = Math.floor(minimum) - 2;
  }
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i] - data.waterLevel;
    if (cover[i] === 80) heights[i] = Math.min(-.6, h);
    else heights[i] = mezery && !cover[i] ? h : Math.max(.32, h);
  }
}

import { podrobnosti, zpresniTeren } from './podrobnosti.js?v=921a6654';
import { usadMore } from './geoid.js?v=921a6654';
import { srovnejMore } from './okolni-more.js?v=921a6654';
export { srovnejMore };

export async function online(origin, internet = true) {
  const [lon, lat] = origin;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90) {
    throw new Error('Neplatné souřadnice přistání.');
  }
  if (Math.abs(lon) > 180) origin = [((lon % 360 + 540) % 360) - 180, lat];
  const meta = { terrainZoom: null, vectorZoom: null, vectorTiles: 0,
    vectorLoaded: 0, version: null, bytes: 0, cacheHits: 0, limited: false, zaloha: false };
  const data = { origin, step: STEP, size: N, obrysyMostu: [], tunely: [], pozemky: [], vedeni: [], provozovny: [], buildings: [], roads: [], areas: [], vybaveni: [],
    cover: new Uint8Array(N * N), spawn: [0, 0], waterLevel: 0, meta };
  const zaloha = async () => {
    await doplnRelief(data);
    voda(data);
    return data;
  };
  // Přihlédnout k rodičovskému nastavení ještě před prvním požadavkem na cizí server.
  if (!internet || globalThis.navigator?.onLine === false || Math.abs(lat) > 85 ||
      typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return zaloha();
  const dem = mrizka(origin, true);
  const png = prenos(1200000, 4000);
  try {
    const vzorky = await vysky(dem, png, meta);
    data.heights = vzorky(N, STEP);
    data.dalka = vzorky(161, 64);
  } catch {
    meta.bytes = png.bajty;
    meta.cacheHits = png.zasahy;
    return zaloha();
  } finally { png.konec(); }
  const jemne = podrobnosti(origin);
  const obzor = dohled(data);
  const mapa = mrizka(origin, false);
  meta.terrainZoom = dem.zoom;
  meta.vectorZoom = mapa.zoom;
  meta.vectorTiles = mapa.tiles.length;
  const pbf = prenos(8000000, 2800, 2700);
  try {
    await vektory(data, mapa, pbf);
  } catch {
    // Neúplný či nečitelný formát nesmí zahodit úspěšně načtené výšky.
    meta.vectorLoaded = 0;
    delete data.zony;
    data.buildings = []; data.roads = []; data.tunely = []; data.provozovny = []; data.pozemky = []; data.vedeni = []; data.areas = [];
  } finally { pbf.konec(); }
  meta.bytes += png.bajty + pbf.bajty;
  meta.cacheHits += png.zasahy + pbf.zasahy;
  meta.limited = meta.vectorLoaded < meta.vectorTiles;
  if (meta.limited && data.heights.some(h => h <= 0)) {
    const mezery = mapa.tiles.filter(t => !t.hotovo).map(({ i, j }) => [
      (i - mapa.cx) * mapa.delka, mapa.Z(j), (i + 1 - mapa.cx) * mapa.delka, mapa.Z(j + 1),
    ]);
    try { await doplnVodu(data, mezery); }
    catch { /* Bez přehledu lze dál použít alespoň výšku vůči hladině moře. */ }
  }
  meta.domy = vyberSektory(data.buildings, 18000, 112000);
  meta.cesty = vyberSektory(data.roads, 6500, 46000);
  if (meta.domy.vynechano || meta.cesty.vynechano || meta.zaloha) meta.limited = true;
  const podrobne = await jemne;
  await obzor;
  usadMore(data);
  srovnejMore(data);
  zpresniTeren(data, podrobne);
  voda(data);
  if (data.dlazba) {
    for (let i = 0; i < data.cover.length; i++) {
      if (data.dlazba[i] && data.cover[i] !== 80 && data.heights[i] > 0) data.cover[i] = 102;
    }
    delete data.dlazba;
  }
  return data;
}
