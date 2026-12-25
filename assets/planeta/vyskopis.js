// Výšky terénu ze dvou nezávislých služeb se stejným rozřezem i kódováním
// Terrarium. Mapterhorn skládá národní měření, většinou laserová, a jinde
// družicový model Copernicus GLO-30. Dlaždice Mapzen na AWS mají v horách
// mezery a chyby až stovek metrů, hra je proto používá jen jako zálohu.
import { TRIDY } from './vyskopis-uzemi.js?v=bfd31c0c';
import { rozbalBlok } from './komprese.js?v=bfd31c0c';

const MAPTERHORN = 'https://tiles.mapterhorn.com/';
const MAPZEN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
const STRANA = 512, PUL = 256, CTVERCU = 1024;

let tridy;
// 0 jen družicový model, 1 národní měření v části okolí, 2 v celém okolí.
export async function tridaMereni([lon, lat]) {
  tridy ??= rozbalBlok(Uint8Array.from(atob(TRIDY), z => z.charCodeAt(0)), CTVERCU ** 2 / 4, 'gzip').catch(() => null);
  const pole = await tridy;
  if (!pole || !(Math.abs(lat) < 85)) return 0;
  const x = Math.floor((lon + 180) / 360 * CTVERCU) & CTVERCU - 1;
  const y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * CTVERCU / 2);
  const k = y * CTVERCU + x;
  return pole[k >> 2] >> (k & 3) * 2 & 3;
}

// Dlaždice vedle sebe v jednom poli, na každou připadá stejný počet bodů.
function mozaika({ tiles }, bodu) {
  const i0 = Math.min(...tiles.map(t => t.i)), j0 = Math.min(...tiles.map(t => t.j));
  const w = (Math.max(...tiles.map(t => t.i)) - i0 + 1) * bodu;
  const v = (Math.max(...tiles.map(t => t.j)) - j0 + 1) * bodu;
  const h = new Float32Array(w * v);
  function vloz({ i, j }, vyska) {
    for (let y = 0; y < bodu; y++) {
      const k = ((j - j0) * bodu + y) * w + (i - i0) * bodu;
      for (let x = 0; x < bodu; x++) h[k + x] = vyska(x, y);
    }
  }
  return { h, w, v, bodu, i0, j0, vloz };
}

let platno;
async function dekoduj(data, strana) {
  const obraz = await createImageBitmap(new Blob([data]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  try {
    if (obraz.width !== strana || obraz.height !== strana) throw new Error('Rozměr výškové dlaždice nesouhlasí.');
    platno ??= new OffscreenCanvas(STRANA, STRANA).getContext('2d', { willReadFrequently: true });
    platno.drawImage(obraz, 0, 0);
    const d = platno.getImageData(0, 0, strana, strana).data, h = new Float32Array(strana * strana);
    for (let i = 0, k = 0; i < h.length; i++, k += 4) h[i] = Math.max(-500, d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768);
    return h;
  } finally { obraz.close(); }
}

// Dlaždice má 512 bodů. Kde je národní měření, vezme hra stejnou úroveň jako
// u zálohy, tedy dvojnásobnou podrobnost. Jinde stačí čtvrtina rodiče.
export async function mapterhorn(m, sit, jemne, zahod) {
  const bodu = jemne ? STRANA : PUL, vysledek = mozaika(m, bodu), nactene = new Map();
  let hrube = 0;
  function dlazdice(z, x, y) {
    const url = `${MAPTERHORN}${z}/${x}/${y}.webp`;
    if (!nactene.has(url)) nactene.set(url, sit.nacti(url, 700000).then(async data => {
      try { return await dekoduj(data, STRANA); } catch (e) { await zahod(url); throw e; }
    }));
    return nactene.get(url);
  }
  const chybi = e => { if (e.stav !== 404) throw e; };
  await Promise.all(m.tiles.map(async (t, poradi) => {
    const d = jemne && await dlazdice(m.zoom, t.x, t.j).catch(chybi);
    // První je dlaždice pod místem přistání.
    if (!poradi) vysledek.mereni = !!d;
    if (d) return vysledek.vloz(t, (x, y) => d[x + y * STRANA]);
    hrube++;
    // Čtverec bez dlaždice je i na hrubší úrovni jen oceán.
    const r = await dlazdice(m.zoom - 1, t.x >> 1, t.j >> 1).catch(chybi);
    if (!r) return;
    const a = (t.x & 1) * PUL, b = (t.j & 1) * PUL;
    if (!jemne) return vysledek.vloz(t, (x, y) => r[a + x + (b + y) * STRANA]);
    vysledek.vloz(t, (x, y) => {
      const s = Math.min(STRANA - 1, Math.max(0, a + x / 2 - .25)), q = Math.min(STRANA - 1, Math.max(0, b + y / 2 - .25));
      const i = Math.min(STRANA - 2, Math.floor(s)), j = Math.min(STRANA - 2, Math.floor(q)), u = s - i, k = i + j * STRANA;
      return (1 - q + j) * ((1 - u) * r[k] + u * r[k + 1]) + (q - j) * ((1 - u) * r[k + STRANA] + u * r[k + STRANA + 1]);
    });
  }));
  // Zaokrouhlení výšek podle úrovně: 25 cm u podrobné, 50 cm u nejbližší hrubší.
  return Object.assign(vysledek, { zdroj: 'mapterhorn', krok: 2 ** ((hrube ? 12 : 11) - m.zoom) });
}

export async function mapzen(m, sit, zahod) {
  const vysledek = mozaika(m, PUL);
  await Promise.all(m.tiles.map(async t => {
    const url = `${MAPZEN}${m.zoom}/${t.x}/${t.j}.png`, data = await sit.nacti(url, 300000);
    let d;
    try { d = await dekoduj(data, PUL); } catch (e) { await zahod(url); throw e; }
    vysledek.vloz(t, (x, y) => d[x + y * PUL]);
  }));
  return Object.assign(vysledek, { zdroj: 'mapzen', krok: 0 });
}

// Ze zaokrouhlených výšek by v rovině byly schody. Vyhlazená výška se od původní
// smí lišit nejvýš o polovinu zaokrouhlení, skály, stráně a hrany tak zůstanou.
export function bezSchodu(pole, n, krok, pruchodu = 24) {
  let a = pole.slice(), b = pole.slice();
  for (let p = 0; p < pruchodu; p++) {
    for (let j = 1; j < n - 1; j++) for (let k = j * n + 1, konec = k + n - 2; k < konec; k++) {
      const v = (a[k] + a[k - 1] + a[k + 1] + a[k - n] + a[k + n]) / 5, od = pole[k] - krok / 2;
      // Vedle chybějících bodů na okraji mozaiky zůstane původní výška.
      b[k] = v < od ? od : v > od + krok ? od + krok : v === v ? v : pole[k];
    }
    [a, b] = [b, a];
  }
  pole.set(a);
  return pole;
}
