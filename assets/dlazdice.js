// Podrobné snímky Měsíce, Marsu a Merkuru z NASA Trek (volné dílo).
// Trek dává dlaždice v rovnoběžkovém zobrazení (EQ: úroveň L má 2^(L+1) × 2^L dlaždic po 180/2^L stupních),
// glóbus MapLibre chce Web Mercator – dlaždici proto složíme z 1–6 dlaždic Treku a řádek po řádku přepočítáme.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';

export const TREK = {
  mesic: { cesta: 'Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02', max: 8, zdroj: 'NASA LRO (Trek)' },
  mars: { cesta: 'Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m', max: 7, zdroj: 'NASA/USGS Viking (Trek)' },
  merkur: { cesta: 'Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m', max: 6, zdroj: 'NASA MESSENGER (Trek)' },
};
const VEL = 256;
const adresa = (p, l, r, c) => `https://trek.nasa.gov/tiles/${p.cesta}/1.0.0/default/default028mm/${l}/${r}/${c}.jpg`;
// Zeměpisná šířka okraje dlaždice Web Mercatoru (y v dílech celého světa 0…1).
const sirkaMerc = (y) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

function platno(w, hgt) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, hgt);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hgt;
  return c;
}
async function naBajty(c) {
  if (c.convertToBlob) return (await c.convertToBlob({ type: 'image/jpeg', quality: 0.86 })).arrayBuffer();
  return new Promise((ok, chyba) => c.toBlob((b) => (b ? b.arrayBuffer().then(ok, chyba) : chyba(new Error('toBlob'))), 'image/jpeg', 0.86));
}
async function obrazek(url, signal) {
  const r = await fetch(url, { signal, mode: 'cors' });
  if (!r.ok) throw new Error(`Trek ${r.status}`);
  return createImageBitmap(await r.blob());
}

async function dlazdice(planeta, z, x, y, signal) {
  const p = TREK[planeta];
  if (!p) throw new Error(`neznámá planeta ${planeta}`);
  const n = 2 ** z;
  const lon0 = (x / n) * 360 - 180;
  const lon1 = ((x + 1) / n) * 360 - 180;
  const latS = sirkaMerc((y + 1) / n);
  const latN = sirkaMerc(y / n);
  // Úroveň Treku se stejným rozlišením na rovníku; dál od rovníku Mercator natahuje, tak o úroveň víc.
  const stred = Math.abs((latS + latN) / 2);
  const L = Math.max(0, Math.min(p.max, z - 1 + (stred > 55 ? 1 : 0)));
  const stupnu = 180 / 2 ** L;
  const c0 = Math.max(0, Math.floor((lon0 + 180) / stupnu));
  const c1 = Math.min(2 ** (L + 1) - 1, Math.ceil((lon1 + 180) / stupnu) - 1);
  const r0 = Math.max(0, Math.floor((90 - latN) / stupnu));
  const r1 = Math.min(2 ** L - 1, Math.ceil((90 - latS) / stupnu) - 1);
  const kusy = [];
  for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) kusy.push({ r, c });
  const obrazky = await Promise.all(kusy.map((k) => obrazek(adresa(p, L, k.r, k.c), signal)));
  const mozaika = platno((c1 - c0 + 1) * VEL, (r1 - r0 + 1) * VEL);
  const m = mozaika.getContext('2d');
  kusy.forEach((k, i) => m.drawImage(obrazky[i], (k.c - c0) * VEL, (k.r - r0) * VEL, VEL, VEL));
  for (const o of obrazky) o.close?.();
  // Řádek po řádku: každý řádek výstupu = jedna zeměpisná šířka v mozaice.
  const vystup = platno(VEL, VEL);
  const v = vystup.getContext('2d');
  const sx = ((lon0 + 180) / stupnu - c0) * VEL;
  const sw = ((lon1 - lon0) / stupnu) * VEL;
  for (let j = 0; j < VEL; j += 1) {
    const lat = sirkaMerc((y + (j + 0.5) / VEL) / n);
    const sy = ((90 - lat) / stupnu - r0) * VEL;
    v.drawImage(mozaika, sx, Math.max(0, Math.min(mozaika.height - 1, sy - 0.5)), sw, 1, 0, j, VEL, 1);
  }
  return naBajty(vystup);
}

let hotovo = false;
/** Zaregistruje adresy trek://planeta/{z}/{x}/{y} pro zdroj dlaždic MapLibre. */
export function registrujTrek() {
  if (hotovo) return;
  hotovo = true;
  maplibregl.addProtocol('trek', async (params, abort) => {
    const m = /^trek:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/.exec(params.url);
    if (!m) throw new Error(`špatná adresa ${params.url}`);
    return { data: await dlazdice(m[1], +m[2], +m[3], +m[4], abort?.signal) };
  });
}
