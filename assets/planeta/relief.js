// Záložní výšky NOAA ETOPO 2022, břehy z Natural Earth. Žádné cizí požadavky.
import { doMapy, omez } from './prostor.js?v=9b8b4e4d';
import { atlas, najdi } from './oblasti.js?v=9b8b4e4d';
import { lhuta } from './sit.js?v=9b8b4e4d';

let prehled;
function otevri(signal) {
  return prehled ||= nacti(signal).catch(e => { prehled = null; throw e; });
}
async function nacti(signal) {
  const url = new URL('../../data/planeta/etopo.bin', import.meta.url);
  url.search = new URL(import.meta.url).search;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('Záložní přehled chybí. Připoj se a ulož si mapy do zařízení.');
  const d = new DataView(await r.arrayBuffer());
  const u16 = i => d.getUint16(i, true);
  const w = u16(4), h = u16(6), krok = u16(8);
  if (d.getUint32(0) !== 0x45545031 || w !== 21600 || h !== 10800 || krok !== 6) {
    throw new Error('Neznámá verze záložního přehledu.');
  }
  const zacatek = 12 + 4 * (h + h / krok + 1);
  const pozice = i => zacatek + d.getUint32(12 + i * 4, true);
  if (pozice(h + h / krok) !== d.byteLength) throw new Error('Záložní přehled není úplný.');

  // Rozbalit jen několik potřebných rovnoběžek. Výšky jsou v prvním bloku,
  // podrobnější maska moře, souše a jezer ve druhém.
  const radky = new Map();
  function radek(y, maska) {
    const i = maska ? h / krok + omez(y, 0, h - 1) : omez(y, 0, h / krok - 1);
    if (radky.has(i)) return radky.get(i);
    const row = maska ? new Uint8Array(w) : new Float32Array(w / krok);
    const end = pozice(i + 1);
    let x = 0;
    for (let p = pozice(i); p < end;) {
      const kod = u16(p), n = kod & 16383, typ = kod >> 14;
      p += 2;
      if (maska) row.fill(typ, x, x + n);
      else if (typ) for (let k = 0; k < n; k++) {
        const v = d.getUint8(p++) - 25;
        row[x + k] = v < 0 ? 20 * v : v * v / 6;
      }
      x += n;
    }
    if (x !== row.length) throw new Error('Neúplný řádek mapy.');
    radky.set(i, row);
    return row;
  }

  // Vzorky leží ve středech pixelů. Soused posledního sloupce je první sloupec.
  return (lon, lat, maska) => {
    const mer = maska ? 60 : 60 / krok;
    const x = (180 + lon) * mer - .5, y = (90 - lat) * mer - .5;
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const a = radek(j, maska), b = radek(j + 1, maska);
    const m = (i + a.length) % a.length, n = (m + 1) % a.length;
    if (maska) {
      // Rozlišení jezera od moře určí nejbližší pixel, polohu břehu interpolace.
      const zem = ((a[m] === 1) * (1 - u) + (a[n] === 1) * u) * (1 - v)
        + ((b[m] === 1) * (1 - u) + (b[n] === 1) * u) * v;
      if (zem < .5) return (v < .5 ? a : b)[u < .5 ? m : n] === 2 ? 80 : 81;
      // Na pobřeží oceánu zmírnit svah. Vysoko položená jezera ponechat v jejich výšce.
      return !a[m] || !a[n] || !b[m] || !b[n] ? zem : 1;
    }
    return (a[m] * (1 - u) + a[n] * u) * (1 - v) + (b[m] * (1 - u) + b[n] * u) * v;
  };
}

// Hra odhaduje polohu ker. Souřadnice v rovině od pólu udrží stejné kry
// při přeletu přes pól i přes datumovou hranici. U pólu zbývají mezi krami
// jen úzké trhliny, k jihu ledu ubývá.
function led(lon, lat) {
  const r = (90 - Math.abs(lat)) * 111320, a = lon * Math.PI / 180;
  const x = r * Math.cos(a), z = r * Math.sin(a);
  if (lat < 0) return 1.8 * Math.cos(x / 127 + z / 230) + .4 * Math.sin(z / 18 + .5 * Math.cos(x / 43));
  const hrana = Math.cos(x / 75 + Math.sin(z / 33)) + .7 * Math.cos(z / 98 - Math.sin(x / 54))
    + .14 * Math.sin((x + z) / 17);
  const mez = 1.1 - 2.05 * omez((lat - 80.5) / 4.5, 0, 1);
  return hrana > mez ? .55 + (hrana - mez) * .2 : -3;
}

// Severní ledový oceán zamrzá i v létě. Hráč začne na ledu, ne v trhlině.
export function pridejKry(data) {
  const { origin, size, step, cover, heights } = data, stred = (size - 1) / 2;
  if (!(origin?.[1] > 80.5)) return;
  let nej = Infinity;
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) {
    if (cover[k] !== 81) continue;
    const x = (i - stred) * step, z = (j - stred) * step, v = led(...doMapy(origin, x, z));
    if (v < 0) continue;
    data.meta.led = true;
    cover[k] = 70;
    heights[k] = v;
    // Aspoň krok sítě od okraje kry, tam už je led vyšší.
    const d = Math.hypot(x, z);
    if (v > .62 && d < nej) { nej = d; data.spawn = d < 6 ? [0, 0] : [x, z]; }
  }
}

// Při výpadku části vektorů hledáme vodu jen v mezerách. Podrobné výšky
// z Mapzenu včetně suchých proláklin a platné části mapy zůstanou beze změny.
export async function doplnVodu(data, mezery) {
  const cas = lhuta(2500);
  try {
    const vzorek = await otevri(cas.signal);
    const { origin, heights, size, step } = data;
    const cover = data.cover.slice(), stred = (size - 1) / 2;
    const index = m => omez(stred + Math.ceil(m / step), 0, size);
    for (const [x0, z0, x1, z1] of mezery) {
      const prvni = index(x0), posledni = index(x1), konec = index(z1);
      for (let j = index(z0); j < konec; j++) for (let i = prvni; i < posledni; i++) {
        const k = j * size + i;
        if (cover[k] || heights[k] > 0) continue;
        const [lon, lat] = doMapy(origin, (i - stred) * step, (j - stred) * step);
        const maska = vzorek(lon, lat, true);
        if (maska > 1) cover[k] = maska;
      }
    }
    data.cover = cover;
    data.meta.maska = true;
  } finally { cas.konec(); }
}

export async function doplnRelief(data) {
  const [vzorek, { biomy }] = await Promise.all([otevri(), atlas()]);
  const { origin, size, step, cover, meta } = data;
  const vysky = data.heights = new Float32Array(cover.length);
  const stred = (size - 1) / 2;
  const bid = najdi(biomy, origin)?.bid;
  const biom = [0, 10, 10, 10, 10, 10, 10, 30, 30, 90, 30, 20, 20, 60, 95, 70][bid] || 30;
  meta.zaloha = meta.limited = true;
  meta.led = false;
  const n = 65, krok = 1280, pole = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x,y] = doMapy(origin, (i - 32) * krok, (j - 32) * krok);
    pole[j * n + i] = vzorek(x, y, false);
  }
  data.pohori = { n, krok, pole };
  meta.dohled = 40960;
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) {
    const [lon, lat] = doMapy(origin, (i - stred) * step, (j - stred) * step);
    const maska = vzorek(lon, lat, true);
    const voda = maska > 1;
    const h = maska === 81 ? -12 : vzorek(lon, lat, false);
    vysky[k] = !voda && h > 0 ? h * (2 * maska - 1) + (lat < -87 ? led(lon, lat) : 0) : h;
    cover[k] = voda ? maska : lat < -75 || vysky[k] > 4400 ? 70 : biom;
  }
}
