// Modulový worker. Základ se přenese jednou, podrobnosti až na vyžádání, po dlaždicích.
import { Color, ShapeUtils, Vector2, BufferGeometry, BufferAttribute } from '../vendor/three-187/three.core.js';
import { DIL, klic, generator, meze, uvnitr, indexBudov, omez, povrch } from './prostor.js?v=86617177';

let data, teren, strecha, typ, lokalita;
const ctverce = new Map();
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
    const nahoda = generator([data.origin, b.id]);
    const v = b.greenhouse ? 3 : b.h > 0 ? b.h : b.levels ? b.levels * 3.2 : (1 + Math.floor(nahoda() * (lokalita === 'rio' ? 5 : 2))) * 3.2;
    const stit = lokalita === 'kochi' && b.p.length === 4 && nahoda() > .3;
    const d = { ...box, stit, vyskaOSM: data.meta ? 0 : b.h, p: b.p, sklenik: b.greenhouse, min: Infinity, y: -Infinity, styl: nahoda() };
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
      const segment = { x, z, dx, dz, w, len };
      const r = w / 2 + 3;
      for (let a = Math.floor((Math.min(x, xx) - r) / DIL); a <= Math.floor((Math.max(x, xx) + r) / DIL); a++) {
        for (let b = Math.floor((Math.min(z, zz) - r) / DIL); b <= Math.floor((Math.max(z, zz) + r) / DIL); b++) {
          dil(a * DIL, b * DIL).cesty.push(segment);
        }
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
  const jezero = lokalita === 'naivasha';
  const mapa = new Uint8ClampedArray(heights.length * 4);
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k], t = kod[k], sklon = normaly[k * 3 + 1];
    const les = t === 10 || t === 95, pisek = t === 101 || (!jezero && h <= 1.8 && sklon > .91 && (t === 80 || t === 60));
    const snih = t === 70 || h > 4300;
    const skala = sklon < .71 || (t === 60 && h > 28 && lokalita === 'rio');
    const odstin = snih ? 0xf2f6ff : pisek ? 0xf3ce91 : skala ? 0x867c73 :
      t === 50 ? 0xbfb5a2 : t === 60 ? 0xd7b276 : les ? 0x407f42 :
      t === 90 ? 0x71a36a : jezero ? 0xb5b65f : t === 40 ? 0xb2c471 : 0x8ebe61;
    const c = barva(odstin);
    const jas = (.85 + rng() * .23) * (skala ? .8 + .17 * Math.sin(h * .42) : 1);
    barvyZeme.set([c.r * jas, c.g * jas, c.b * jas], k * 3);
    const m = h <= 0 ? 0x218fa6 : odstin;
    const f = .82 + normaly[k * 3 + 1] * .18 - normaly[k * 3] * .25;
    mapa.set([(m >> 16) * f, (m >> 8 & 255) * f, (m & 255) * f, 255], k * 4);
  }
  postMessage({ druh: 'zaklad', teren: { body, barvy: barvyZeme, normaly, pole }, hloubka, mapa,
    data: { size, step, heights, kod, domy, spawn: data.spawn, origin: data.origin, waterLevel: data.waterLevel,
      budovy: buildings.length, cesty: roads.length, lanovky: data.lanovky, pokryv: !!data.cover, meta: data.meta } },
  [body.buffer, barvyZeme.buffer, normaly.buffer, pole.buffer, hloubka.buffer, mapa.buffer]);
}

const fasady = {
  rio: [0xffe6bc, 0xf6f1db, 0xd69c78, 0x94c8c0, 0xffca7a, 0xe7d9c7],
  kochi: [0xfff6d8, 0xffe9ad, 0xaacbcc, 0xffd0b9, 0xf3eddd],
  naivasha: [0xe3b78f, 0xf8ebc7, 0xc98e69, 0xe3d7c8],
};
function vytvorDil(a, b, detail) {
  const x0 = a * DIL, z0 = b * DIL;
  const { domy, cesty } = dil(x0, z0);
  const body = [], odstiny = [], uv = [], stromy = [];
  function bod(x, y, z, c, u = -1, v = -1, jas = 1) {
    body.push(x, y, z);
    odstiny.push(c.r * jas, c.g * jas, c.b * jas);
    uv.push(u, v);
  }
  const sada = fasady[lokalita] || fasady.rio;
  for (const d of domy) {
    const { min, y, p, styl } = d;
    const barvaDomu = barva(sada[Math.floor(styl * sada.length)]);
    const strecha = barva(d.sklenik ? 0xdddfe2 : lokalita === 'kochi' || styl < .33 ? 0xb75938 : styl < .7 ? 0xa7a29c : 0xe6d4bb);
    const obrys = p.map(([x, z]) => new Vector2(x, z));
    const stit = d.stit;
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % p.length];
      const u = Math.max(1, Math.round(Math.hypot(x - xx, z - zz) / 3.8));
      const v = Math.max(1, Math.round((y - min) / 3.3));
      bod(x, min, z, barvaDomu, 0, 0, .66); bod(x, y, z, barvaDomu, 0, v); bod(xx, y, zz, barvaDomu, u, v);
      bod(xx, y, zz, barvaDomu, u, v); bod(xx, min, zz, barvaDomu, u, 0, .66); bod(x, min, z, barvaDomu, 0, 0, .66);
      if (stit) {
        bod(x, y, z, strecha); bod(xx, y, zz, strecha); bod(cx, y + 1.4, cz, strecha);
      }
    }
    if (!stit) for (const t of ShapeUtils.triangulateShape(obrys, [])) {
      for (const i of t) bod(p[i][0], y, p[i][1], strecha);
    }
  }
  for (const { x, z, w, dx, dz, len } of cesty) {
    if (Math.floor((x + dx / 2) / DIL) !== a || Math.floor((z + dz / 2) / DIL) !== b) continue;
    const n = Math.ceil(len / (detail ? 2 : 7));
    const chodnik = w >= 5 && detail;
    function pruh(od, do_, c, h) {
      function vrchol(i, odsazeni) {
        const t = i / n + (i === 0 ? -.25 : i === n ? .25 : 0) / len;
        const u = x + dx * t + dz * odsazeni / len, v = z + dz * t - dx * odsazeni / len;
        bod(u, teren(u, v) + h, v, barva(c));
      }
      for (let i = 0; i < n; i++) {
        vrchol(i, od); vrchol(i, do_); vrchol(i + 1, od);
        vrchol(i, do_); vrchol(i + 1, do_); vrchol(i + 1, od);
      }
    }
    pruh(-w / 2, w / 2, w < 3 ? 0xd3c3a9 : 0x686b72, .06);
    if (chodnik) {
      pruh(-w / 2 - 1.1, -w / 2, 0xddd4c6, .11);
      pruh(w / 2, w / 2 + 1.1, 0xddd4c6, .11);
      if (w >= 6) pruh(-.07, .07, 0xffdf8f, .09);
    }
  }
  // Stabilní pořadí kandidátů drží stejné stromy při přepnutí detailu.
  const rng = generator([data.origin, a, b]);
  const tropy = Math.abs(data.origin[1]) < 26 && lokalita !== 'naivasha';
  for (let i = 0; i < (detail ? 900 : 250); i++) {
    const x = x0 + rng() * DIL, z = z0 + rng() * DIL;
    const h = teren(x, z), t = typ(x, z);
    const hustota = t === 10 || t === 95 ? .88 : t === 20 || t === 90 ? .29 : t === 30 ? .12 :
      t === 50 || t === 40 ? .037 : t === 101 || t === 60 || h > 3000 || !t ? 0 : .055;
    if (h < 1.2 || rng() > hustota || Math.abs(teren(x + 2, z) - h) > 2.4 || strecha(x, z) > h) continue;
    // Okolo místa přistání necháme průchod i průhled k jezeru.
    const sx = x - data.spawn[0], sz = z - data.spawn[1];
    if (sx * sx + sz * sz < 36 || (lokalita === 'naivasha' && sx < 0 && sx > -48 && Math.abs(sz + sx * .7) < 14)) continue;
    if (cesty.some((r) => {
      const f = omez(((x - r.x) * r.dx + (z - r.z) * r.dz) / r.len ** 2, 0, 1);
      return (x - r.x - r.dx * f) ** 2 + (z - r.z - r.dz * f) ** 2 < (r.w / 2 + 1.7) ** 2;
    })) continue;
    const palma = tropy && h < 36 && rng() < (lokalita === 'kochi' ? .66 : .36);
    stromy.push(x, h - .38, z, .55 + rng() * .8, rng() * 6.28, palma ? 1 : 0, rng());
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
    if (lokalita === 'online') {
      const { online } = await import('./online.js?v=86617177');
      data = await online(zprava.bod);
    } else {
      const url = new URL('../../data/planeta/' + lokalita + '.json', import.meta.url);
      url.search = new URL(import.meta.url).search;
      const r = await fetch(url);
      if (!r.ok) throw new Error('Balíček není dostupný');
      data = await r.json();
    }
    priprav();
  } catch (e) {
    postMessage({ druh: 'chyba', chyba: String(e.message) });
  }
};
