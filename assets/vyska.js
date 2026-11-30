// Nadmořská výška z výškových dlaždic Terrarium (Mapzen Terrain Tiles na AWS – stejné jako 3D terén):
// barva pixelu → metry (pod hladinou moře záporně). A východ a západ Slunce podle polohy.
const ADRESA = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const dlazdice = new Map();

function nactiDlazdici(z, x, y) {
  const klic = `${z}/${x}/${y}`;
  if (!dlazdice.has(klic)) {
    dlazdice.set(klic, new Promise((ok, chyba) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        ok(g.getImageData(0, 0, 256, 256).data);
      };
      img.onerror = () => { dlazdice.delete(klic); chyba(new Error('výšková dlaždice')); };
      img.src = ADRESA(z, x, y);
    }));
  }
  return dlazdice.get(klic);
}

// Výška bodu [lon, lat] v metrech; z = přiblížení dlaždice (10 ≈ 150 m na pixel, 8 ≈ 600 m).
export async function vyska([lon, lat], z = 10) {
  const n = 2 ** z;
  const x = ((lon + 180) / 360) * n;
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  const d = await nactiDlazdici(z, ((tx % n) + n) % n, ty);
  const i = (Math.min(255, Math.floor((y - ty) * 256)) * 256 + Math.min(255, Math.floor((x - tx) * 256))) * 4;
  return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
}

// Východ a západ Slunce (rovnice NOAA). Vrací Date, nebo { polarni: 'den' | 'noc' }.
export function vychodZapad(lat, lon, datum = new Date()) {
  const zacatek = Date.UTC(datum.getFullYear(), 0, 1);
  const den = Math.floor((Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate()) - zacatek) / 864e5) + 1;
  const g = ((2 * Math.PI) / 365) * (den - 1);
  const rovnice = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dekl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const f = (lat * Math.PI) / 180;
  const arg = Math.cos((90.833 * Math.PI) / 180) / (Math.cos(f) * Math.cos(dekl)) - Math.tan(f) * Math.tan(dekl);
  if (arg < -1) return { polarni: 'den' };
  if (arg > 1) return { polarni: 'noc' };
  const ha = (Math.acos(arg) * 180) / Math.PI;
  const pulnoc = Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate());
  return {
    vychod: new Date(pulnoc + (720 - 4 * (lon + ha) - rovnice) * 60000),
    zapad: new Date(pulnoc + (720 - 4 * (lon - ha) - rovnice) * 60000),
  };
}
