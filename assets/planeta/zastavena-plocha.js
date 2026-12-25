// Kolik plochy pod sebou mají střechy a jaké jsou, po deseti metrech pro celou pevninu.
// Evropská komise, JRC, GHSL R2023A (CC BY 4.0), snímky Sentinel-2 z roku 2018.
// Pesaresi a Politis, GHS-BUILT-S, doi:10.2905/9F06F36F-4B11-47EC-ABB0-4F8B7B1D72EA
// Pesaresi a Politis, GHS-BUILT-C, doi:10.2905/3C60DDF6-0586-4190-854B-F6AA0EDC2A30
import { metry } from './prostor.js?v=0e2abc97';
import { lhuta } from './sit.js?v=0e2abc97';
import { vyrezSouboru } from './vyrezy.js?v=0e2abc97';
import { rozbal } from './vysky-domu.js?v=0e2abc97';

const ROOT = 'https://jrc-ghsl.s3.eu-central-1.amazonaws.com/';
const STRECHY = { cesta:'ghs-built-s/r2023a/54009/10m/2018/GHS_BUILT_S_E2018_GLOBE_R2023A_54009_10_V1_0.tif',
  pozice:6022, delky:198252166, mapa:1014, etag:'"f41ecc73cf2f3788d264bc649266b908-4473"' };
const DRUHY = { cesta:'ghs-built-c-msz/r2023a/54009/10m/2018/GHS_BUILT_C_MSZ_E2018_GLOBE_R2023A_54009_10_V1_0.tif',
  pozice:5964, delky:198252108, mapa:956, etag:'"e4d82337c0b3624db2a6e80805dc8541-2582"' };
const KROK = 10, BLOK = 512, SLOUPCE = 7048, RADKY = 3516, ZAPAD = -18041000, SEVER = 9000000, R = 6378137;

// Mollweidovo zobrazení zachovává plochu, směry ale ohýbá. V kilometru kolem bodu
// stačí lineární přepočet, odchylka je pod půl metru.
export function mollweide(lon, lat) {
  const f = lat * Math.PI / 180;
  let t = f;
  for (let i = 0; i < 40; i++) {
    const d = (2 * t + Math.sin(2 * t) - Math.PI * Math.sin(f)) / (2 + 2 * Math.cos(2 * t));
    t -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return [2 * Math.SQRT2 / Math.PI * R * lon * Math.PI / 180 * Math.cos(t), Math.SQRT2 * R * Math.sin(t)];
}

// Jiné vydání souboru, než podle kterého jsou zapsané pozice, se nejdřív ověří.
// Přebalený BigTIFF by výřez potichu posunul jinam.
function over(d, v) {
  const u64 = i => Number(d.getBigUint64(i, true)), tagy = new Map();
  if (d.getUint32(0, true) !== 0x002b4949 || u64(8) !== 200 || u64(200) !== 20) return false;
  for (let i = 208; i < 608; i += 20) tagy.set(d.getUint16(i, true), i);
  const h = t => u64((tagy.get(t) ?? 0) + 12), m = v.mapa;
  return h(256) === 3608200 && h(257) === 1800000 && h(259) === 8 && h(317) === 1 && h(322) === BLOK && h(323) === BLOK &&
    h(324) === v.pozice && h(325) === v.delky &&
    d.getFloat64(m, true) === KROK && d.getFloat64(m + 48, true) === ZAPAD && d.getFloat64(m + 56, true) === SEVER;
}

// Bloky leží v souboru po řadách za sebou, každý má před sebou svou délku a za sebou
// čtyři bajty na kontrolu. Sousední se proto stáhnou jedním dotazem.
async function cti(v, rady, signal) {
  const cast = (a, n) => vyrezSouboru(ROOT + v.cesta, a, n, signal), mapa = new Map();
  let overeno;
  await Promise.allSettled(rady.map(async ([prvni, pocet]) => {
    const { data, etag } = await cast(v.pozice + 8 * prvni, 8 * pocet);
    if (etag !== v.etag && !await (overeno ??= cast(0, 1400).then(r => over(new DataView(r.data), v)))) return;
    const zacatky = new DataView(data), od = Array.from({ length:pocet }, (_, i) => Number(zacatky.getBigUint64(8 * i, true)));
    // Nad mořem bloky v souboru chybí.
    const delky = new DataView((await cast(v.delky + 4 * prvni, 4 * pocet)).data);
    const kusy = od.map((o, i) => [prvni + i, o, delky.getUint32(4 * i, true)]).filter(([, o, n]) => o && n && n < 270000);
    if (!kusy.length) return;
    const a = kusy[0][1], posledni = kusy.at(-1), konec = posledni[1] + posledni[2];
    if (konec - a > 1100000 || konec <= a) return;
    const b = (await cast(a, konec - a)).data;
    await Promise.allSettled(kusy.map(async ([id, o, n]) => {
      const blok = await rozbal(b.slice(o - a, o - a + n), 1);
      if (blok) mapa.set(id, new Uint8Array(blok.buffer));
    }));
  }));
  return mapa;
}

async function vyrez(v, [lon, lat], dosah) {
  if (globalThis.navigator?.onLine === false || !globalThis.DecompressionStream || !(Math.abs(lat) < 83)) return;
  const cas = lhuta(2600);
  try {
    const [x0, y0] = mollweide(lon, lat), D = 500, m = metry(lat);
    const a = mollweide(lon + D / m, lat), b = mollweide(lon, lat - D / 111320);
    const ax = (a[0] - x0) / D, ay = (a[1] - y0) / D, bx = (b[0] - x0) / D, by = (b[1] - y0) / D;
    const bod = (x, z) => [(x0 + ax * x + bx * z - ZAPAD) / KROK, (SEVER - y0 - ay * x - by * z) / KROK];
    const rohy = [-dosah, dosah].flatMap(x => [-dosah, dosah].map(z => bod(x, z)));
    const mez = (i, nejvic) => [Math.min(...rohy.map(r => r[i])), Math.max(...rohy.map(r => r[i]))]
      .map(u => Math.max(0, Math.min(nejvic - 1, Math.floor(u / BLOK))));
    const [s0, s1] = mez(0, SLOUPCE), [r0, r1] = mez(1, RADKY), rady = [];
    for (let r = r0; r <= r1; r++) rady.push([r * SLOUPCE + s0, s1 - s0 + 1]);
    const mapa = await cti(v, rady, cas.signal);
    if (!mapa.size) return;
    return { bod, cti(i, j) {
      const h = mapa.get(Math.floor(j / BLOK) * SLOUPCE + Math.floor(i / BLOK))?.[(j % BLOK) * BLOK + i % BLOK];
      return h === undefined || h === 255 ? 0 : h;
    } };
  } catch { return undefined; }
  finally { cas.konec(); }
}

// Podíl střech na ploše v místních souřadnicích (0–1), mezi středy buněk se prokládá.
export async function podilStrech(origin, dosah = 1050) {
  const r = await vyrez(STRECHY, origin, dosah);
  return r && ((x, z) => {
    const [u, v] = r.bod(x, z), i = Math.floor(u - .5), j = Math.floor(v - .5), a = u - .5 - i, b = v - .5 - j;
    const p = r.cti(i, j) * (1 - a) + r.cti(i + 1, j) * a, q = r.cti(i, j + 1) * (1 - a) + r.cti(i + 1, j + 1) * a;
    return Math.min(1, (p * (1 - b) + q * b) / 100);
  });
}

// Třída GHSL: 1–3 volno podle zeleně, 4 voda, 5 silnice, 11–15 domy s byty podle výšky
// (do 3, 6, 15, 30 m a vyšší), 21–25 ostatní stavby stejně, nula mimo sídla.
export async function druhZastavby(origin, dosah = 1050) {
  const r = await vyrez(DRUHY, origin, dosah);
  return r && ((x, z) => { const [u, v] = r.bod(x, z); return r.cti(Math.floor(u), Math.floor(v)); });
}
