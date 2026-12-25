// Kde ve hře stojí letadlo, tam ho letecký snímek ukazuje také, i s jeho stínem. Na zemi by
// zůstalo namalované vedle modelu. Z fotky proto zmizí a místo něj se doplní barva okolí.
import { TYPY, pudorys } from './letadlo-tvar.js?v=ee586d93';
import { omez, uvnitr } from './prostor.js?v=ee586d93';

const jas = (d, i) => .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
const vKridle = (x, o, [nabeh, sip, uTrupu, naKonci], [pul, , , od], e) => {
  const a = Math.abs(x), n = nabeh + sip * (a - od);
  return a < pul + e && o > n - e && o < n + uTrupu + (naKonci - uTrupu) * omez((a - od) / (pul - od), 0, 1) + e;
};
// Část letadla nad bodem (x vpravo, o od přídě), okraj je o e metrů širší. Posun (kx, ko) na metr
// výšky dá místo letadla jeho stín.
function pokryva(a, x, o, e, kx = 0, ko = 0) {
  const { telo: [R, osa, L], kridlo, hrana, vyskovka: [vo, vb, vc, vh], kyl: [ko0, kc, k0, k1], motor: [mx, mo, mr, ml] } = pudorys(TYPY[a.typ]), { pred, zad } = a;
  const q = o - ko * osa;
  if (Math.abs(x - kx * osa) < R + e && q > -e && q < L + pred + zad + e) return true;
  const h = hrana[1] + hrana[2] * .4 * hrana[0];
  if (vKridle(x - kx * h, o - ko * h - pred, kridlo, hrana, e)) return true;
  if (vKridle(x - kx * vh, o - ko * vh - pred - zad, [vo, .58, vc, vc * .38], [vb, 0, 0, 0], e)) return true;
  if (mr && Math.abs(Math.abs(x - kx * 2 * mr) - mx) < mr + e && o - ko * 2 * mr - pred > mo - e && o - ko * 2 * mr - pred < mo + ml + e) return true;
  if (kx || ko) for (let w = .1; w < 1; w += .2) {
    const v = k0 + w * (k1 - k0), z = ko0 + pred + zad + w * (k1 - k0) * .95;
    if (Math.abs(x - kx * v) < 1 + e + .1 * Math.abs(kx) * (k1 - k0) && o - ko * v > z - e && o - ko * v < z + kc + e) return true;
  }
  return false;
}
const osy = a => [Math.cos(a.smer), Math.sin(a.smer)];
// Místní bod v osách letadla: metry vpravo a od přídě, v rozměrech předlohy.
const naLetadlo = (a, x, z) => {
  const [c, s] = osy(a), dx = (x - a.x) / a.meritko, dz = (z - a.z) / a.meritko;
  return [c * dz - s * dx, TYPY[a.typ].L / 2 + a.pred - c * dx - s * dz];
};

// Kam a jak daleko padaly stíny ve chvíli focení: posun na metr výšky, nebo nic, když bylo pod mrakem.
export function stinFotky({ rgba, n, krok, dx, dz }, mista) {
  const cti = (x, z) => { const i = Math.floor(n / 2 + (x + dx) / krok), j = Math.floor(n / 2 + (z + dz) / krok); return i < 0 || j < 0 || i >= n || j >= n ? -1 : jas(rgba, 4 * (j * n + i)); };
  const vzorky = [];
  for (const a of [...mista].sort((p, q) => TYPY[q.typ].L - TYPY[p.typ].L).slice(0, 24)) {
    const t = TYPY[a.typ], [c, s] = osy(a), m = a.meritko, { telo: [R, osa, L], hrana, kridlo } = pudorys(t), body = [], okolo = [];
    const ven = (x, o, h) => { const v = t.L / 2 + a.pred - o; body.push([a.x + (c * v - s * x) * m, a.z + (s * v + c * x) * m, h * m]); };
    for (let o = .12 * L; o < .95 * L; o += .07 * L) ven(0, o, osa);
    for (const q of [-1, 1]) for (const f of [.35, .55, .75, .92]) ven(q * f * hrana[0], kridlo[0] + a.pred + kridlo[1] * (f * hrana[0] - hrana[3]) + .5 * kridlo[3], hrana[1] + hrana[2] * f * hrana[0]);
    for (let u = 0; u < 48; u++) { const v = cti(a.x + Math.cos(u * .1309) * (.5 * t.L + 9) * m, a.z + Math.sin(u * .1309) * (.5 * t.L + 9) * m); if (v >= 0) okolo.push(v); }
    if (okolo.length < 24) continue;
    okolo.sort((p, q) => p - q);
    vzorky.push({ a, R, body, zem: okolo[okolo.length >> 1] });
  }
  let nej = null;
  for (let u = 0; u < 24; u++) for (const d of [.4, .65, .95, 1.35, 1.9, 2.6]) {
    const kX = d * Math.cos(u * Math.PI / 12), kZ = d * Math.sin(u * Math.PI / 12);
    let soucet = 0, pocet = 0;
    for (const { a, body, zem } of vzorky) for (const [x, z, h] of body) {
      const X = x + kX * h, Z = z + kZ * h;
      if (pokryva(a, ...naLetadlo(a, X, Z), .8)) continue;
      const v = cti(X, Z);
      if (v >= 0) { soucet += omez((zem - v) / zem, -.3, .5); pocet++; }
    }
    // Krátký stín se z větší části schová pod letadlem, pár zbylých bodů nestačí.
    if (pocet > 5 * vzorky.length && (!nej || soucet / pocet > nej.sila)) nej = { x: kX, z: kZ, sila: soucet / pocet };
  }
  return nej?.sila > .1 ? nej : null;
}

// Plynule doplní body bez váhy z okolních. V poli jsou čtveřice R, G, B, váha.
function dopln(pole, w, h) {
  if (w <= 1 && h <= 1) return;
  const W = w + 1 >> 1, H = h + 1 >> 1, hrubsi = new Float32Array(W * H * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = 4 * (j * w + i), q = 4 * ((j >> 1) * W + (i >> 1)); for (let c = 0; c < 4; c++) hrubsi[q + c] += pole[k + c] * (c < 3 ? pole[k + 3] : 1); }
  for (let q = 0; q < hrubsi.length; q += 4) { const v = hrubsi[q + 3]; if (v) { for (let c = 0; c < 3; c++) hrubsi[q + c] /= v; hrubsi[q + 3] = Math.min(1, v); } }
  dopln(hrubsi, W, H);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = 4 * (j * w + i), vaha = pole[k + 3];
    if (vaha >= 1) continue;
    const x = omez((i - .5) / 2, 0, W - 1), y = omez((j - .5) / 2, 0, H - 1), a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, a1 = Math.min(W - 1, a + 1), b1 = Math.min(H - 1, b + 1);
    for (let c = 0; c < 3; c++) {
      const s = (hrubsi[4 * (b * W + a) + c] * (1 - u) + hrubsi[4 * (b * W + a1) + c] * u) * (1 - v) + (hrubsi[4 * (b1 * W + a) + c] * (1 - u) + hrubsi[4 * (b1 * W + a1) + c] * u) * v;
      pole[k + c] = pole[k + c] * vaha + s * (1 - vaha);
    }
    pole[k + 3] = 1;
  }
}

// Vrátí masku celého snímku: 1 letadlo nebo jeho stín, 2 dům, ze kterého se barva země nebere.
export function stopyLetadel(obraz, mista, domy = []) {
  const { rgba, n, krok, dx, dz } = obraz, maska = new Uint8Array(n * n), stin = stinFotky(obraz, mista), ramy = [];
  const bod = (v, d) => n / 2 + (v + d) / krok;
  for (const a of mista) {
    const t = TYPY[a.typ], m = a.meritko, [c, s] = osy(a), dosah = (Math.max(t.rozpeti, t.L + a.pred + a.zad) / 2 + 3) * m, vys = stin ? t.vyska * m : 0;
    const x0 = a.x - dosah + Math.min(0, vys * (stin?.x || 0)), x1 = a.x + dosah + Math.max(0, vys * (stin?.x || 0)), z0 = a.z - dosah + Math.min(0, vys * (stin?.z || 0)), z1 = a.z + dosah + Math.max(0, vys * (stin?.z || 0));
    const r = { i0: Math.max(0, Math.floor(bod(x0, dx)) - 9), i1: Math.min(n - 1, Math.ceil(bod(x1, dx)) + 9), j0: Math.max(0, Math.floor(bod(z0, dz)) - 9), j1: Math.min(n - 1, Math.ceil(bod(z1, dz)) + 9) };
    if (r.i1 - r.i0 < 4 || r.j1 - r.j0 < 4) continue;
    // Stín v osách letadla: doprava a dozadu na metr výšky.
    const kx = stin ? stin.z * c - stin.x * s : 0, ko = stin ? -stin.x * c - stin.z * s : 0;
    for (let j = r.j0; j <= r.j1; j++) for (let i = r.i0; i <= r.i1; i++) {
      const [x, o] = naLetadlo(a, (i + .5 - n / 2) * krok - dx, (j + .5 - n / 2) * krok - dz);
      if (pokryva(a, x, o, 1.7 / m) || stin && pokryva(a, x, o, 1.5 / m, kx, ko)) maska[j * n + i] = 1;
    }
    ramy.push(r);
  }
  for (const { p } of domy) {
    const X = p.map(q => bod(q[0], dx)), Z = p.map(q => bod(q[1], dz)), i0 = Math.floor(Math.min(...X)), i1 = Math.ceil(Math.max(...X)), j0 = Math.floor(Math.min(...Z)), j1 = Math.ceil(Math.max(...Z));
    if (!ramy.some(r => i1 >= r.i0 && i0 <= r.i1 && j1 >= r.j0 && j0 <= r.j1)) continue;
    const q = X.map((v, k) => [v, Z[k]]);
    for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) if (uvnitr(q, i + .5, j + .5)) maska[j * n + i] = 2;
  }
  // Skutečné letadlo je o kousek jiné než předloha. Co se od země liší a přiléhá, patří k němu.
  for (const r of ramy) {
    const svetla = [];
    for (let j = r.j0; j <= r.j1; j += 2) for (let i = r.i0; i <= r.i1; i += 2) if (!maska[j * n + i]) svetla.push(jas(rgba, 4 * (j * n + i)));
    if (!svetla.length) continue;
    const zem = svetla.sort((p, q) => p - q)[svetla.length >> 1];
    for (let kolo = 0; kolo < 3; kolo++) {
      const pridat = [];
      for (let j = Math.max(1, r.j0); j <= Math.min(n - 2, r.j1); j++) for (let i = Math.max(1, r.i0); i <= Math.min(n - 2, r.i1); i++) {
        const k = j * n + i;
        if (!maska[k] && (maska[k - 1] === 1 || maska[k + 1] === 1 || maska[k - n] === 1 || maska[k + n] === 1) && Math.abs(jas(rgba, 4 * k) - zem) > .13 * zem) pridat.push(k);
      }
      for (const k of pridat) maska[k] = 1;
    }
  }
  return { maska, ramy, stin };
}

// Přepíše letadla ve snímku barvou okolní země a vrátí záplaty pro dlaždice, které uvidí hráč.
export function zahladLetadla({ rgba, n, krok, dx, dz }, { maska, ramy }) {
  const zaplaty = ramy.map(({ i0, i1, j0, j1 }) => {
    const w = i1 - i0 + 1, h = j1 - j0 + 1, pole = new Float32Array(w * h * 4), ven = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = 4 * (j * w + i), q = (j + j0) * n + i + i0; 
      for (let c = 0; c < 3; c++) pole[k + c] = rgba[4 * q + c];
      // Bod hned vedle letadla má ještě kus jeho bílé nebo stínu.
      const vedle = maska[q - 1] | maska[q + 1] | maska[q - n] | maska[q + n] | maska[q - n - 1] | maska[q - n + 1] | maska[q + n - 1] | maska[q + n + 1];
      pole[k + 3] = maska[q] || !rgba[4 * q + 3] ? 0 : vedle ? .08 : 1;
    }
    dopln(pole, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = 4 * (j * w + i);
      let v = 0, vaha = 0;
      for (let b = Math.max(0, j - 1); b <= Math.min(h - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(w - 1, i + 1); a++) { v += maska[(b + j0) * n + a + i0] === 1; vaha++; }
      for (let c = 0; c < 3; c++) ven[k + c] = pole[k + c];
      ven[k + 3] = maska[(j + j0) * n + i + i0] === 1 ? 255 : 255 * Math.min(1, 1.4 * v / vaha) * (maska[(j + j0) * n + i + i0] === 0);
    }
    return { x0: (i0 + .5 - n / 2) * krok - dx, z0: (j0 + .5 - n / 2) * krok - dz, krok, w, h, rgba: ven, i0, j0 };
  });
  for (const { i0, j0, w, h, rgba: z } of zaplaty) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = 4 * (j * w + i), q = 4 * ((j + j0) * n + i + i0), a = z[k + 3] / 255;
    if (a) for (let c = 0; c < 3; c++) rgba[q + c] += (z[k + c] - rgba[q + c]) * a;
  }
  return zaplaty;
}
