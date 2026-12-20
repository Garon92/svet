// Jediný výřez na přání hráče. Běží v modulu workeru, podrobnosti v docs/planeta-online.md.
import { VectorTile, PbfReader, classifyRings, clipPolygon, clipPolyline } from '../vendor/vektor/vektor.js';

const PLANET = 'https://tiles.openfreemap.org/planet';
const TEREN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const R = 1280, STEP = 8, N = 2 * R / STEP + 1;
const rad = Math.PI / 180;
const silnice = { motorway: 12, trunk: 10, primary: 9, secondary: 8, tertiary: 7, minor: 5.5, service: 3.5, track: 3, path: 1.6 };
const pokryv = { wood: 10, grass: 30, farmland: 40, rock: 60, sand: 60, ice: 70, wetland: 90 };
const zastavba = new Set(['residential', 'commercial', 'industrial', 'retail', 'school', 'university', 'hospital', 'garages']);

// Do limitu počítáme rozbalené bajty, včetně odpovědí bez Content-Length.
function prenos(limit, ms) {
  const kontrola = new AbortController();
  const cas = setTimeout(() => kontrola.abort(), ms);
  let bajty = 0;
  return {
    get bajty() { return bajty; },
    konec() { clearTimeout(cas); kontrola.abort(); },
    async nacti(url, max) {
      const r = await fetch(url, { signal: kontrola.signal, credentials: 'omit', redirect: 'error' });
      if (!r.ok || !r.body) throw new Error('Dlaždice není dostupná.');
      const ctecka = r.body.getReader(), casti = [];
      let n = 0;
      while (true) {
        const { done, value } = await ctecka.read();
        if (done) break;
        bajty += value.length;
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
      return buf;
    },
  };
}

function mrizka([lon, lat], teren) {
  const obvod = 360 * 111320 * Math.cos(lat * rad);
  // Ve vysokých šířkách zůstaneme nejvýše na 2×2 PNG a 3×3 vektorových dlaždicích.
  const zoom = Math.min(teren ? 13 : 14, Math.floor(Math.log2(obvod / (teren ? 2700 : 1350))));
  const n = 2 ** zoom, delka = obvod / n, cx = n * (lon + 180) / 360;
  const X = (x) => cx + x / delka;
  const Y = (z) => n * (1 - Math.asinh(Math.tan((lat - z / 111320) * rad)) / Math.PI) / 2;
  const Z = (y) => 111320 * (lat - Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / rad);
  const okraj = teren ? .5 / 256 : 0;
  const tiles = [];
  for (let j = Math.floor(Y(-R) - okraj); j <= Math.floor(Y(R) + okraj); j++) {
    for (let i = Math.floor(X(-R) - okraj); i <= Math.floor(X(R) + okraj); i++) {
      const x = ((i % n) + n) % n; // přes datumovou hranici
      tiles.push({ i, j, x, vzdalenost: (i + .5 - cx) ** 2 + (j + .5 - Y(0)) ** 2 });
    }
  }
  tiles.sort((a, b) => a.vzdalenost - b.vzdalenost);
  return { zoom, tiles, X, Y, Z, cx, delka };
}

async function vysky(m, sit) {
  const sloupec = Math.floor(m.X(-R) - .5 / 256), radek = Math.floor(m.Y(-R) - .5 / 256);
  const g = new OffscreenCanvas(512, 512).getContext('2d', { willReadFrequently: true });
  await Promise.all(m.tiles.map(async ({ i, j, x }) => {
    const png = await sit.nacti(`${TEREN}/${m.zoom}/${x}/${j}.png`, 300000);
    const obraz = await createImageBitmap(new Blob([png], { type: 'image/png' }), { colorSpaceConversion: 'none' });
    try {
      if (obraz.width !== 256 || obraz.height !== 256) throw new Error('Rozměr výškové dlaždice nesouhlasí.');
      g.drawImage(obraz, (i - sloupec) * 256, (j - radek) * 256);
    } finally { obraz.close(); }
  }));
  const d = g.getImageData(0, 0, 512, 512).data;
  const h = (k) => d[k] * 256 + d[k + 1] + d[k + 2] / 256 - 32768;
  const pole = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    const z = (m.Y(j * STEP - R) - radek) * 256 - .5;
    const b = Math.floor(z), v = z - b;
    for (let i = 0; i < N; i++) {
      const x = (m.X(i * STEP - R) - sloupec) * 256 - .5;
      const a = Math.floor(x), u = x - a, k = (a + b * 512) * 4;
      pole[j * N + i] = (1 - v) * ((1 - u) * h(k) + u * h(k + 4)) + v * ((1 - u) * h(k + 2048) + u * h(k + 2052));
    }
  }
  return pole;
}

// Sudý–lichý průchod všemi prstenci zachová i ostrůvky v jezerech.
function vybarvi(pole, prstence, kod) {
  const radky = new Map();
  for (const p of prstence) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[j], [c, d] = p[i];
    for (let z = Math.ceil(Math.min(b, d) / STEP) * STEP; z < Math.max(b, d); z += STEP) {
      if (!radky.has(z)) radky.set(z, []);
      radky.get(z).push(Math.ceil((R + a + (z - b) * (c - a) / (d - b)) / STEP));
    }
  }
  for (const [z, xs] of radky) {
    xs.sort((a, b) => a - b);
    const posun = (z + R) / STEP * N;
    for (let i = 1; i < xs.length; i += 2) pole.fill(kod, posun + xs[i - 1], posun + xs[i]);
  }
}

function preved(data, m, { i, j, x }, buf) {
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
      if (t.brunnel === 'tunnel' || t.indoor || t.hide_3d) continue;
      const id = f.id ?? `${m.zoom}/${x}/${j}/${k}`;
      if (typ === 'transportation') {
        const w = silnice[trida];
        if (f.type !== 2 || !Number.isFinite(w)) continue;
        for (const linie of f.loadGeometry()) {
          for (const p of clipPolyline(linie.map(bod), box)) if (p.length > 1) data.roads.push({ id, w, p });
        }
        continue;
      }
      if (f.type !== 3) continue;
      let kod = 0;
      if (typ === 'landuse' && zastavba.has(trida)) kod = 50;
      if (typ === 'landcover') kod = t.subclass === 'mangrove' ? 95 : t.subclass === 'scrub' ? 20 : pokryv[trida];
      if (typ === 'water' && !t.intermittent && trida !== 'swimming_pool') kod = trida === 'ocean' ? 81 : 80;
      if (typ !== 'building' && !kod) continue;
      for (const [cast, poly] of classifyRings(f.loadGeometry()).entries()) {
        if (!poly.length) continue;
        const obrys = clipPolygon(poly[0].map(bod), box);
        const p = obrys.filter(([a, b], n) => {
          const [c, d] = obrys[(n + 1) % obrys.length];
          return a !== c || b !== d;
        });
        if (p.length < 3) continue;
        if (typ === 'building') {
          const plocha = p.reduce((soucet, [a, b], n) => {
            const [c, d] = p[(n + 1) % p.length];
            return soucet + a * d - b * c;
          }, 0) / 2;
          if (Math.abs(plocha) < 6) continue;
          const h = t.render_height > 0 && t.render_height < 1200 ? t.render_height : 0;
          // OpenMapTiles sdružuje i nepřilehlé půdorysy do jednoho prvku.
          data.buildings.push({ id: `${id}/${x}/${j}/${cast}`, h, p });
        } else {
          const diry = poly.slice(1).map((prstenec) => clipPolygon(prstenec.map(bod), box));
          vybarvi(data.cover, [p, ...diry], kod);
          if (t.subclass === 'beach') data.areas.push({ kind: 'beach', p });
        }
      }
    }
  }
}

async function vektory(data, m, sit) {
  const raw = await sit.nacti(PLANET, 96000);
  const url = JSON.parse(new TextDecoder().decode(raw)).tiles[0];
  if (!url.startsWith(PLANET + '/') || !url.endsWith('/{z}/{x}/{y}.pbf')) throw new Error('Neznámý zdroj mapy.');
  data.meta.version = url.slice(PLANET.length + 1).split('/')[0];
  // Fronta začíná dlaždicí uprostřed, skládání je nezávislé na pořadí stažení.
  const odpovedi = [];
  let dalsi = 0;
  async function nacti() {
    while (dalsi < m.tiles.length) {
      const k = dalsi++, { x, j } = m.tiles[k];
      const adresa = url.replace('{z}', m.zoom).replace('{x}', x).replace('{y}', j);
      odpovedi[k] = await sit.nacti(adresa, 2300000).catch(() => null);
    }
  }
  await Promise.all(Array.from({ length: 4 }, nacti));
  for (let i = 0; i < odpovedi.length; i++) {
    if (!odpovedi[i]) continue;
    preved(data, m, m.tiles[i], odpovedi[i]);
    data.meta.vectorLoaded++;
  }
}

// Při překročení rozpočtu mají přednost blízké objekty a na okraji
// i delší domovní bloky a hlavní tahy. Nevznikne prázdný vnější prstenec.
function omez(data, seznam, pocet, vrcholy) {
  if (seznam.length <= pocet && seznam.reduce((n, o) => n + o.p.length, 0) <= vrcholy) return;
  const poradi = seznam.map((prvek) => {
    let vzdalenost = Infinity, delka = 0;
    const { p, w } = prvek;
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i];
      vzdalenost = Math.min(vzdalenost, x * x + z * z);
      if (i) delka += Math.hypot(x - p[i - 1][0], z - p[i - 1][1]);
    }
    return { prvek, cena: vzdalenost / ((w || 1) * Math.sqrt(1 + delka)) };
  });
  poradi.sort((a, b) => a.cena - b.cena);
  let n = 0;
  for (const { prvek } of poradi) {
    if (n === pocet || prvek.p.length > vrcholy) { data.meta.limited = true; continue; }
    seznam[n++] = prvek;
    vrcholy -= prvek.p.length;
  }
  seznam.length = n;
}

function voda(data) {
  const { heights, cover, meta } = data;
  if (!meta.vectorLoaded) { delete data.cover; return; }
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
    // Jediná vodní rovina by pod vysoko položeným rybníkem zarovnala údolí.
    if (data.waterLevel - minimum > 20) {
      meta.limited = true;
      data.waterLevel = Math.min(0, Math.floor(minimum) - 2);
      for (let i = 0; i < cover.length; i++) if (cover[i] === 80) cover[i] = 0;
    }
  } else if (!more && minimum <= 0 && meta.vectorLoaded === meta.vectorTiles) {
    data.waterLevel = Math.floor(minimum) - 2;
  }
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i] - data.waterLevel;
    if (cover[i] === 80) heights[i] = Math.min(-.6, h);
    else heights[i] = meta.vectorLoaded < meta.vectorTiles && !cover[i] ? h : Math.max(.32, h);
  }
}

export async function online(origin) {
  const [lon, lat] = origin;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 85) {
    throw new Error('U pólů zatím nemáme podrobnou mapu. Zkus jiné místo.');
  }
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    throw new Error('Tento prohlížeč neumí přečíst výškovou mapu. Zkus připravenou výpravu.');
  }
  if (Math.abs(lon) > 180) origin = [((lon % 360 + 540) % 360) - 180, lat];
  const dem = mrizka(origin, true), mapa = mrizka(origin, false);
  const meta = { terrainZoom: dem.zoom, vectorZoom: mapa.zoom, vectorTiles: mapa.tiles.length,
    vectorLoaded: 0, version: null, bytes: 0, limited: false };
  const data = { origin, step: STEP, size: N, buildings: [], roads: [], areas: [],
    cover: new Uint8Array(N * N), spawn: [0, 0], waterLevel: 0, meta };
  const png = prenos(1200000, 6000);
  try {
    data.heights = await vysky(dem, png);
  } catch {
    throw new Error('Výšková mapa se nenačetla. Zkus to znovu nebo vyber připravenou výpravu.');
  } finally { png.konec(); }
  const pbf = prenos(8000000, 3600);
  try {
    await vektory(data, mapa, pbf);
  } catch {
    // Neúplný či nečitelný formát nesmí zahodit úspěšně načtené výšky.
    meta.vectorLoaded = 0;
    data.buildings = []; data.roads = []; data.areas = [];
  } finally { pbf.konec(); }
  meta.bytes = png.bajty + pbf.bajty;
  meta.limited = meta.vectorLoaded < meta.vectorTiles;
  omez(data, data.buildings, 4800, 44000);
  omez(data, data.roads, 3200, 23000);
  voda(data);
  return data;
}
