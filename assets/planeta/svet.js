// Modulový worker. Základ se přenese jednou, podrobnosti až na vyžádání, po dlaždicích.
import { Color, BufferGeometry, BufferAttribute } from '../vendor/three-187/three.core.js';
import { DIL, klic, generator, meze, uvnitr, indexBudov, omez, povrch } from './prostor.js?v=e41ce850';
import { atlas, oblast, upravEverest } from './oblasti.js?v=e41ce850';
import { upravPodklad } from './pamatky.js?v=e41ce850';
import { postavDomy } from './domy.js?v=e41ce850';

let data, teren, strecha, typ, lokalita, profil, mrizka, puvod;
const ctverce = new Map();
const useky = new Map();
const barvy = new Map();
function barva(hex) {
  if (!barvy.has(hex)) barvy.set(hex, new Color(hex));
  return barvy.get(hex);
}
function dil(x, z) {
  const id = klic(Math.floor(x / DIL), Math.floor(z / DIL));
  if (!ctverce.has(id)) ctverce.set(id, { domy: [], cesty: [] });
  return ctverce.get(id);
}

// Jemný index pro přerušení chodníků na křižovatkách a vynechání stromů u cesty.
function uCesty(x, z, rezerva, vlastni) {
  const okoli = useky.get(klic(Math.floor(x / 16), Math.floor(z / 16)));
  if (!okoli) return false;
  for (const r of okoli) {
    if (vlastni && (r === vlastni || r.w < 3)) continue;
    const f = omez(((x - r.x) * r.dx + (z - r.z) * r.dz) / r.len ** 2, 0, 1);
    if ((x - r.x - r.dx * f) ** 2 + (z - r.z - r.dz * f) ** 2 < (r.w / 2 + rezerva) ** 2) return true;
  }
  return false;
}

function ulozUsek(x, z, dx, dz, w, len) {
  const s = { x, z, dx, dz, w, len };
  const r = w / 2 + 3;
  const x0 = Math.min(x, x + dx) - r, x1 = Math.max(x, x + dx) + r;
  const z0 = Math.min(z, z + dz) - r, z1 = Math.max(z, z + dz) + r;
  for (let a = Math.floor(x0 / 16); a <= Math.floor(x1 / 16); a++) {
    for (let b = Math.floor(z0 / 16); b <= Math.floor(z1 / 16); b++) {
      const id = klic(a, b);
      if (!useky.has(id)) useky.set(id, []);
      useky.get(id).push(s);
    }
  }
  dil(x + dx/2, z + dz/2).cesty.push(s);
}

function priprav() {
  const { size, step, buildings, roads, areas, heights } = data;
  teren = povrch(data);
  const stred = (size - 1) / 2;
  const kod = new Uint8Array(data.cover || heights.length);
  const index = (x, z) => (Math.round(z / step) + stred) * size + Math.round(x / step) + stred;
  typ = (x, z) => kod[index(x, z)];
  // Doplnění pokryvu z přesnějších polygonů mapy, pláž má přednost.
  for (const { p, kind } of areas) {
    const t = { wood: 10, grass: 30, rock: 60, beach: 101 }[kind];
    if (!t) continue;
    const { x0, x1, z0, z1 } = meze(p);
    for (let z = Math.max(-1280, Math.ceil(z0 / step) * step); z <= Math.min(z1, 1280); z += step) {
      for (let x = Math.max(-1280, Math.ceil(x0 / step) * step); x <= Math.min(x1, 1280); x += step) {
        const i = index(x, z);
        if (kod[i] !== 101 && uvnitr(p, x, z)) kod[i] = t;
      }
    }
  }
  const domy = [];
  for (const b of buildings) {
    if (b.p.length < 3) continue;
    const box = meze(b.p);
    const x = (box.x0 + box.x1) / 2, z = (box.z0 + box.z1) / 2;
    // ID vektorové dlaždice je stabilní i při změně středu sousedního výřezu.
    const nahoda = generator([data.meta ? 'osm' : data.origin, b.id]);
    const v = b.greenhouse ? 3 : b.h > 0 ? b.h : b.levels ? b.levels * 3.2 : (1 + Math.floor(nahoda() * (profil.region === 'atlantik' ? 5 : 2))) * 3.2;
    const stit = !b.kamen && !b.greenhouse && v < 16 && b.p.length === 4 && uvnitr(b.p, x, z) && nahoda() < profil.valba;
    const d = { ...box, stit, vyskaOSM: data.meta ? 0 : b.h, p: b.p, sklenik: b.greenhouse, kamen: b.kamen, min: Infinity, y: -Infinity, styl: nahoda() };
    for (const [a, c] of b.p) {
      const h = teren(a, c);
      d.min = Math.min(d.min, h - 1.5);
      d.y = Math.max(d.y, h + v);
    }
    domy.push(d);
    dil(x, z).domy.push(d);
  }
  strecha = indexBudov(domy);
  for (const { w, p } of roads) {
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], [xx, zz] = p[i];
      const dx = xx - x, dz = zz - z, len = Math.hypot(dx, dz);
      if (len < .05) continue;
      const n = Math.ceil(len / 96);
      for (let j = 0; j < n; j++) {
        ulozUsek(x + dx*j/n, z + dz*j/n, dx/n, dz/n, w, len/n);
      }
    }
  }

  const geo = new BufferGeometry(), body = new Float32Array(size * size * 3);
  const barvyZeme = new Float32Array(body.length), hloubka = new Uint8Array(heights.length);
  const pole = new Uint32Array(6 * (size - 1) ** 2);
  const rng = generator(data.origin);
  let t = 0;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = i + j * size, h = heights[k];
    body.set([(i - stred) * step, h, (j - stred) * step], k * 3);
    hloubka[k] = omez(128 - h * 8, 0, 255);
    if (i < size - 1 && j < size - 1) {
      pole[t++] = k; pole[t++] = k + size; pole[t++] = k + 1;
      pole[t++] = k + 1; pole[t++] = k + size; pole[t++] = k + size + 1;
    }
  }
  geo.setAttribute('position', new BufferAttribute(body, 3));
  geo.setIndex(new BufferAttribute(pole, 1));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  const plaz = data.waterLevel < 5;
  const mapa = new Uint8ClampedArray(heights.length * 4);
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k], t = kod[k], sklon = normaly[k * 3 + 1];
    const les = t === 10 || t === 95, pisek = t === 101 || (plaz && h <= 1.8 && sklon > .91 && (t === 80 || t === 60));
    const nadMorem = h + data.waterLevel;
    const snih = t === 70 || nadMorem > profil.snih || (profil.pas === 'led' && !profil.vyskovyPas && !t);
    const skala = sklon < .71 || (t === 60 && h > 28 && profil.region === 'atlantik');
    const odstin = snih ? (sklon < .76 ? 0x677381 : 0xe9f3ff) : pisek ? 0xf3ce91 : skala ? profil.skala :
      t === 50 ? 0xbfb5a2 : t === 60 ? profil.hlina : les ? profil.les :
      t === 41 ? (profil.pas === 'sucho' ? 0x8c994e : 0x7d994d) :
      t === 90 ? 0x71a36a : t === 40 ? 0xb2b764 : profil.louka;
    const c = barva(odstin);
    const jas = (.85 + rng() * .23) * (skala ? .8 + .17 * Math.sin(h * .42) : 1);
    barvyZeme.set([c.r * jas, c.g * jas, c.b * jas], k * 3);
    const m = h <= 0 ? 0x218fa6 : odstin;
    const f = .82 + normaly[k * 3 + 1] * .18 - normaly[k * 3] * .25;
    mapa.set([(m >> 16) * f, (m >> 8 & 255) * f, (m & 255) * f, 255], k * 4);
  }
  postMessage({ druh: 'zaklad', teren: { body, barvy: barvyZeme, normaly, pole }, hloubka, mapa,
    data: { size, step, heights, kod, domy, dalka: data.dalka, trasy: roads, oblast: profil, pamatky: data.pamatky, spawn: data.spawn, origin: data.origin, waterLevel: data.waterLevel,
      budovy: buildings.length, cesty: roads.length, lanovky: data.lanovky, pokryv: !!data.cover, meta: data.meta } },
  [body.buffer, barvyZeme.buffer, normaly.buffer, pole.buffer, hloubka.buffer, mapa.buffer]);
}

function vytvorDil(a, b, detail) {
  const x0 = a * DIL, z0 = b * DIL;
  const { domy, cesty } = dil(x0, z0);
  const body = [], odstiny = [], uv = [], stromy = [];
  function bod(x, y, z, c, u = -1, v = -1, jas = 1) {
    body.push(x, y, z);
    odstiny.push(c.r * jas, c.g * jas, c.b * jas);
    uv.push(u, v);
  }
  postavDomy(domy, cesty, profil, detail, bod, barva, teren);
  for (const cesta of cesty) {
    const { x, z, w, dx, dz, len } = cesta;
    // Horolezecké trasy z mapy značí průchod, nevytvářejí dlážděný chodník.
    if (w < 3 && teren(x, z) + data.waterLevel > profil.snih) continue;
    const n = Math.ceil(len / (detail ? 2 : 7));
    const chodnik = w >= 5 && detail;
    function pruh(od, do_, c, h, povrch, kraj = h) {
      function vrchol(i, odsazeni) {
        const t = i / n + (i === 0 ? -.25 : i === n ? .25 : 0) / len;
        const u = x + dx * t + dz * odsazeni / len, v = z + dz * t - dx * odsazeni / len;
        bod(u, teren(u, v) + (odsazeni === od ? h : kraj), v, barva(c), povrch, t * len);
      }
      for (let i = 0; i < n; i++) {
        if (povrch === -1 || (povrch === -4 && chodnik)) {
          const t = (i + .5) / n, k = Math.sign(od) * (w / 2 + .55) / len;
          if (uCesty(x + dx*t + dz*k, z + dz*t - dx*k, 0, cesta)) continue;
        }
        vrchol(i, od); vrchol(i, do_); vrchol(i + 1, od);
        vrchol(i, do_); vrchol(i + 1, do_); vrchol(i + 1, od);
      }
    }
    const r = w / 2, dlazba = profil.region === 'monzun' ? 0xd6ac91 : 0xd7cbb7;
    pruh(-r, r, w < 3 ? 0xd3c3a9 : 0x686b72, .065, w < 3 ? -4 : -3);
    if (chodnik) {
      pruh(-r - 1.23, -r - .16, dlazba, .17, -4);
      pruh(r + .16, r + 1.23, dlazba, .17, -4);
      pruh(-r - .16, -r, 0xeee7d9, .18, -1, .07);
      pruh(r, r + .16, 0xeee7d9, .07, -1, .18);
      if (w >= 6) pruh(-.065, .065, 0xfff0c4, .094, -5);
    }
  }
  // Stabilní pořadí kandidátů drží stejné stromy při přepnutí detailu.
  const rng = generator([puvod, a + 4 * mrizka[0], b + 4 * mrizka[1]]);
  const sucho = profil.pas === 'sucho', zima = profil.pas === 'tundra';
  const mez = (profil.pas === 'savana' ? .06 : profil.pas === 'tropy' ? .19 : .024);
  for (let i = 0; i < (detail ? 900 : 250); i++) {
    const rx = rng(), rz = rng();
    // Řádky sadů drží rozestup přes hranice dílů. Prvních 250 bodů
    // z této permutace rovnoměrně pokryje i vzdálenou dlaždici.
    const j = (i * 337) % 900;
    const xs = x0 + (j % 30 + .35 + .3 * rx) * DIL / 30;
    const zs = z0 + (Math.floor(j / 30) + .35 + .3 * rz) * DIL / 30;
    const sad = profil.sady && typ(xs, zs) === 41;
    const x = sad ? xs : x0 + rx * DIL, z = sad ? zs : z0 + rz * DIL;
    const h = teren(x, z), t = typ(x, z);
    // Stejný počet odběrů náhody i při oříznutí cesty nebo lokálním zákazu stromů.
    const vyber = rng(), velikost = .56 + rng() * .78, otoceni = rng() * 6.28, druh = rng(), barva = rng();
    const nadMorem = h + data.waterLevel;
    const hustota = sad ? .82 : t === 10 || t === 95 ? .84 : t === 20 || t === 90 ? .21 : t === 30 ? .063 :
      t === 50 || t === 40 ? .026 : t ? 0 : sucho || zima ? .007 : mez;
    if (vyber >= hustota || h < (sad ? .3 : 1.05) || nadMorem >= profil.hranice || profil.pas === 'led') continue;
    if (Math.hypot(teren(x + 2, z) - h, teren(x, z + 2) - h) > 2.35 || strecha(x, z) > h) continue;
    if (data.bezStromu?.some(p => uvnitr(p, x, z))) continue;
    // Okolo místa přistání necháme průchod i průhled k jezeru.
    const sx = x - data.spawn[0], sz = z - data.spawn[1];
    if (sx * sx + sz * sz < 36 || (lokalita === 'naivasha' && sx < 0 && sx > -48 && Math.abs(sz + sx * .7) < 14)) continue;
    if (uCesty(x, z, 1.7)) continue;
    const vlhko = t === 90 || t === 95 || h < 8;
    const podil = sad ? (sucho && Math.abs(data.origin[1]) < 36 && nadMorem < 900 ? .91 : 0) :
      sucho ? (vlhko && t ? .53 : .01) : zima ? .04 :
      profil.pas === 'tropy' ? (nadMorem > 300 ? 0 : profil.region === 'monzun' ? .66 : vlhko ? .55 : .13) :
      profil.pas === 'mirne' ? omez(.14 + nadMorem / 1650, .14, .88) : .24;
    const meritko = sad ? (sucho && druh < podil ? .58 + velikost * .78 : .4 + velikost * .29) :
      velikost * (t === 20 || zima ? .48 : t === 50 ? .81 : 1);
    stromy.push(x, h - .27 * meritko, z, meritko, otoceni, druh < podil ? 1 : 0, barva);
  }
  const geo = new BufferGeometry();
  const pozice = new Float32Array(body), barvy = new Float32Array(odstiny), souradnice = new Float32Array(uv);
  geo.setAttribute('position', new BufferAttribute(pozice, 3));
  geo.computeVertexNormals();
  const normaly = geo.attributes.normal.array;
  const les = new Float32Array(stromy);
  postMessage({ druh: 'dil', id: klic(a, b), detail, body: pozice, barvy, normaly, uv: souradnice, les },
    [pozice.buffer, barvy.buffer, normaly.buffer, souradnice.buffer, les.buffer]);
}

self.onmessage = async ({ data: zprava }) => {
  try {
    if (zprava.druh === 'dil') return vytvorDil(zprava.x, zprava.z, zprava.detail);
    lokalita = zprava.id;
    let vrstvy;
    if (lokalita === 'online') {
      const { online } = await import('./online.js?v=e41ce850');
      const mapy = atlas();
      data = await online(zprava.bod, zprava.internet);
      vrstvy = await mapy;
    } else {
      const url = new URL('../../data/planeta/' + lokalita + '.json', import.meta.url);
      url.search = new URL(import.meta.url).search;
      const r = await fetch(url);
      if (!r.ok) throw new Error('Balíček není dostupný');
      data = await r.json();
    }
    const everest = upravEverest(data);
    const vyska = data.heights[Math.floor(data.heights.length / 2)] + data.waterLevel;
    profil = oblast(data.origin, lokalita, vrstvy, vyska);
    profil.everest = everest;
    profil.sady = !!data.cover?.includes(41);
    profil.snihNadHladinou = profil.snih - data.waterLevel;
    puvod = zprava.puvod || data.origin;
    mrizka = zprava.mrizka || [0, 0];
    ctverce.clear();
    useky.clear();
    upravPodklad(data);
    priprav();
  } catch (e) {
    postMessage({ druh: 'chyba', chyba: String(e.message) });
  }
};
