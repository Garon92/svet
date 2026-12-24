// Trojrozměrné modely slavných staveb. Rozměry a zdroje jsou v docs/planeta-pamatky.md,
// polohu a srážky řeší pamatky.js. Tvary jsou zjednodušené, poměry skutečné.
import { stavebnice } from './stavebnice.js?v=f868bafc';
import { campanile, bigben, sikmaVez, tokyoTower, taipei101 } from './pamatky-veze.js?v=f868bafc';
import { rozhledna, mosteckaVez, prasnaBrana, tanciciDum } from './pamatky-cesko.js?v=f868bafc';
import { srazkyModelu } from './pamatky-srazky.js?v=f868bafc';
import { generator, omez } from './prostor.js?v=f868bafc';
import { lezici } from './snih.js?v=f868bafc';

const PI = Math.PI, zn = [-1, 1];
const plynule = (a, b, x) => { const t = omez((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const otoc = ([x, z], u) => [x * Math.cos(u) + z * Math.sin(u), z * Math.cos(u) - x * Math.sin(u)];

// ── Tádž Mahal ──────────────────────────────────────────────
function tadzMahal(s) {
  const mramor = 0xf3eee5, stinny = 0xe2dbcf, vyklenek = 0xc3bbae, tma = 0x57514a, lem = 0xa9a093, zlata = 0xc79a3f;
  const Y = 6.7, P = 47.7;
  const ctyri = f => { for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => f(i)); };
  // Podnož se slepými oblouky a osmibokými baštami pod minarety.
  s.kvadr([-P, 0, -P], [P, Y, P], stinny);
  ctyri(() => {
    for (let i = 0; i < 26; i++) {
      const x = -39 + i * 3;
      s.oblouk({ od: [x, P + .35], po: [x + 3, P + .35], y0: 0, y1: Y, sirka: 2.1, pata: 3.6, tvar: 1.3, hloubka: .35, c: mramor, spaleta: stinny, tma: vyklenek, n: 6 });
    }
    s.kvadr([-P - .4, Y - .5, P], [P + .4, Y, P + .7], mramor, { spodek: true });
  });
  // Na podnož vedou uprostřed průčelí dvě ramena schodů, stoupají od středu do stran.
  for (const k of zn) {
    const z0 = P + .7, z1 = P + 3.4, zv = z1 + .4, x0 = k * 1.4, x1 = k * 12.4, x2 = k * 15, q = (a, b, c, d, barva) => (k > 0 ? s.ctyr(a, b, c, d, barva) : s.ctyr(b, a, d, c, barva));
    s.povrch(3);
    q([x0, 0, z1], [x1, Y, z1], [x1, Y, z0], [x0, 0, z0], mramor);
    s.povrch(0);
    s.kvadr([Math.min(x1, x2), 0, P], [Math.max(x1, x2), Y, z1], mramor);
    // Zábradelní zeď sleduje schody
    q([x0, 0, zv], [x1, 0, zv], [x1, Y + .95, zv], [x0, .95, zv], mramor);
    q([x1, 0, z1], [x0, 0, z1], [x0, .95, z1], [x1, Y + .95, z1], stinny);
    q([x0, .95, zv], [x1, Y + .95, zv], [x1, Y + .95, z1], [x0, .95, z1], mramor);
    s.kvadr([Math.min(x1, x2 + k * .4), 0, z1], [Math.max(x1, x2 + k * .4), Y + .95, zv], mramor);
    s.kvadr([Math.min(x2, x2 + k * .4), 0, P], [Math.max(x2, x2 + k * .4), Y + .95, z1], mramor);
    s.kvadr([Math.min(x0, x0 - k * .4), 0, z1], [Math.max(x0, x0 - k * .4), .95, zv], mramor);
  }
  const osmihran = (r, x = 0, z = 0, u = PI / 8) => Array.from({ length: 8 }, (_, i) => [x + r * Math.sin(u + i * PI / 4), z + r * Math.cos(u + i * PI / 4)]);
  for (const x of zn) for (const z of zn) s.hranol(osmihran(6.2, x * 43.6, z * 43.6), 0, Y + .02, mramor);

  // Hlavní stavba: čtverec se skosenými rohy, na každé straně vysoký portál.
  const H = 28.4, K = 7.4, Z = 22.4, vysek = H - K;
  const obvod = r => [[-r + K, r], [r - K, r], [r, r - K], [r, -r + K], [r - K, -r], [-r + K, -r], [-r, -r + K], [-r, r - K]];
  const okno = (od, po, y0) => {
    for (const [d, v] of [[0, 11.2], [11.2, 11.2]]) s.oblouk({ od, po, y0: y0 + d, y1: y0 + d + v, sirka: 5.9, pata: y0 + d + 4.9, tvar: 1.35, hloubka: 2.5, c: mramor, spaleta: stinny, tma: vyklenek, n: 10 });
  };
  s.posun([0, Y, 0], 0, () => {
    ctyri(() => {
      const p = 10.9;
      okno([-vysek, H], [-p, H], 0);
      okno([p, H], [vysek, H], 0);
      okno([vysek, H], [H, vysek], 0);
      // Dveře a mřížovaná okna uvnitř postranních výklenků.
      for (const x of [-(vysek + p) / 2, (vysek + p) / 2]) for (const y of [0, 11.2]) s.oblouk({ od: [x - 1.3, H - 2.42], po: [x + 1.3, H - 2.42], y0: y, y1: y + 5.2, sirka: 1.9, pata: y + 3, tvar: 1.3, hloubka: .3, c: stinny, tma, n: 6 });
      // Portál
      const c = H + 1.1, hl = 5.6;
      for (const x of zn) {
        const a = Math.min(x * p, x * 6.7), b = Math.max(x * p, x * 6.7);
        s.kvadr([a, 0, c - hl], [b, 30.4, c - .02], mramor);
      }
      s.kvadr([-6.7, 25.4, c - hl], [6.7, 30.4, c - .02], mramor, { spodek: true });
      s.oblouk({ od: [-p, c], po: [p, c], y0: 0, y1: 30.4, sirka: 13.2, pata: 15.4, tvar: 1.32, hloubka: hl, c: mramor, spaleta: stinny, n: 16 });
      s.oblouk({ od: [-6.7, c - hl], po: [6.7, c - hl], y0: 0, y1: 11.6, sirka: 5, pata: 6.2, tvar: 1.35, hloubka: 1.4, c: stinny, spaleta: vyklenek, tma, n: 10 });
      s.oblouk({ od: [-6.7, c - hl], po: [6.7, c - hl], y0: 11.6, y1: 25.6, sirka: 4.4, pata: 16.4, tvar: 1.35, hloubka: 1.1, c: stinny, spaleta: vyklenek, tma, n: 10 });
      // Pás s písmem kolem oblouku a květinové vzory v rozích
      for (const x of zn) s.kvadr([x * 8.9 - .55, .6, c], [x * 8.9 + .55, 28.2, c + .1], lem);
      s.kvadr([-9.45, 27.1, c], [9.45, 28.2, c + .1], lem);
      for (const x of zn) s.kvadr([x * 5.3 - 1.2, 22.9, c], [x * 5.3 + 1.2, 25.2, c + .08], lem);
      for (const x of zn) {
        s.rotace([[.62, 0], [.62, 32.4], [.95, 32.6], [.95, 33.2], [.5, 33.6]], mramor, { x: x * p, z: c, n: 8 });
        s.rotace([[.5, 33.6], [.95, 34.3], [.75, 35.2], [.1, 36.4]], mramor, { x: x * p, z: c, n: 8, hladce: true });
      }
      s.kvadr([-p - .3, 29.7, c - .4], [p + .3, 30.5, c + .35], mramor, { spodek: true });
    });
    for (const [x, z] of obvod(H)) {
      s.rotace([[.5, 0], [.5, 25.6], [.8, 25.8], [.8, 26.3], [.4, 26.6]], mramor, { x, z, n: 8 });
      s.rotace([[.4, 26.6], [.75, 27.2], [.08, 28.7]], mramor, { x, z, n: 8, hladce: true });
    }
    s.hranol(obvod(H - .05), Z - .4, Z, mramor);
    // Atika kolem střechy
    const o = obvod(H + .25), i = obvod(H - .7);
    for (let k = 0; k < 8; k++) if (k % 2) {
      const l = (k + 1) % 8;
      s.hranol([o[k], o[l], i[l], i[k]], Z - .5, Z + 1.5, mramor);
    } else for (const [a, b] of [[0, .24], [.76, 1]]) {
      const l = (k + 1) % 8, m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      s.hranol([m(o[k], o[l], a), m(o[k], o[l], b), m(i[k], i[l], b), m(i[k], i[l], a)], Z - .5, Z + 1.5, mramor);
    }
    // Tambur a cibulová kupole
    s.rotace([[10.7, Z], [10.7, Z + 1], [10.1, Z + 1.3], [10.1, Z + 6.4], [10.9, Z + 6.9], [10.9, Z + 7.4]], mramor, { n: 48 });
    s.rotace([[10.4, 29.8], [12, 32.6], [12.75, 36.6], [12.5, 41], [11.2, 45.6], [8.6, 50.2], [5, 54], [2.2, 56.2], [.9, 57.3]], mramor, { n: 48, hladce: true });
    s.rotace([[3.4, 55.1], [2.6, 56.1], [1.2, 57], [.8, 57.6]], stinny, { n: 16, hladce: true, vlna: u => 1 + .1 * Math.cos(16 * u) });
    s.tyc([0, 57.4, 0], [0, 66.3, 0], .32, .06, zlata, { n: 8 });
    for (const [y, r] of [[58.6, .95], [60.6, .7], [62.2, .5]]) s.koule([0, y, 0], [r, r * .85, r], zlata, { n: 12 });
    // Malé pavilonky vedle kupole
    for (const x of zn) for (const z of zn) pavilon(16.9 * x, 16.9 * z, Z, 4.3, 5.4, 1);
  });
  function pavilon(x, z, y, r, h, k) {
    s.hranol(osmihran(r + .5, x, z), y, y + .7 * k, mramor);
    for (let i = 0; i < 8; i++) {
      const u = PI / 8 + i * PI / 4;
      s.rotace([[.34 * k, y + .7 * k], [.28 * k, y + h]], mramor, { x: x + (r - .3) * Math.sin(u), z: z + (r - .3) * Math.cos(u), n: 6 });
    }
    // Pod stříškou bývá stín, jinak by pavilon vypadal prázdný.
    s.rotace([[r * .55, y + .7 * k], [r * .55, y + h]], vyklenek, { x, z, n: 8 });
    s.hranol(osmihran(r + .15, x, z), y + h, y + h + 1.1 * k, mramor);
    s.hranol(osmihran(r + 1.1 * k, x, z), y + h + .2 * k, y + h + .45 * k, stinny);
    const o = y + h + 1.1 * k;
    s.rotace([[r * .93, o], [r * 1.03, o + r * .33], [r * .98, o + r * .7], [r * .66, o + r * 1.2], [r * .24, o + r * 1.55], [r * .06, o + r * 1.72]], mramor, { x, z, n: 20, hladce: true });
    s.tyc([x, o + r * 1.65, z], [x, o + r * 2.15, z], .12 * k, .03, zlata, { n: 6 });
  }
  for (const x of zn) for (const z of zn) {
    const X = 43.6 * x, Q = 43.6 * z;
    s.povrch(1);
    s.rotace([[3.1, Y], [2.9, Y + 11.2]], mramor, { x: X, z: Q, n: 20 });
    s.rotace([[2.8, Y + 11.2], [2.6, Y + 22.2]], mramor, { x: X, z: Q, n: 20 });
    s.rotace([[2.5, Y + 22.2], [2.3, Y + 33]], mramor, { x: X, z: Q, n: 20 });
    s.povrch(0);
    for (const y of [11.2, 22.2, 33]) s.rotace([[2.5, Y + y - 1.1], [3.7, Y + y - .1], [3.8, Y + y + .1], [3.8, Y + y + 1], [3.6, Y + y + 1], [3.6, Y + y + .15], [2, Y + y + .15]], mramor, { x: X, z: Q, n: 20 });
    pavilon(X, Q, Y + 33.1, 2.2, 3.7, .6);
  }
}

// ── Koloseum ────────────────────────────────────────────────
function koloseum(s) {
  const travertin = 0xd8c5a0, stinny = 0xb79f7a, tma = 0x3b2e22, cihla = 0xb08762, hlina = 0x9a8263, tufa = 0xa98f6d;
  const A = 94, B = 78, N = 80, rng = generator('koloseum');
  // Stejně široké oblouky po celém obvodu elipsy.
  const uhly = [0], delky = [0], M = 1440;
  for (let i = 1; i <= M; i++) {
    const u = i * 2 * PI / M, d = Math.hypot(A * (Math.cos(u) - Math.cos(uhly.at(-1))), B * (Math.sin(u) - Math.sin(uhly.at(-1))));
    uhly.push(u); delky.push(delky.at(-1) + d);
  }
  const uhel = t => {
    const c = ((t % N) + N) % N / N * delky[M];
    let a = 0, b = M;
    while (b - a > 1) { const m = a + b >> 1; if (delky[m] <= c) a = m; else b = m; }
    return uhly[a] + (uhly[b] - uhly[a]) * (c - delky[a]) / (delky[b] - delky[a]);
  };
  // Bod na obvodu posunutém o k metrů dovnitř, pole 0 začíná na východním konci osy.
  const E = (t, k = 0) => { const u = uhel(t); return [(A - k) * Math.cos(u), (B - k) * Math.sin(u)]; };
  const patra = [[0, 10.5], [10.5, 22.3], [22.3, 33.9], [33.9, 48.5]];
  const pas = (t, k0, k1, y0, y1, c, spodek) => {
    const [a, b, p, q] = [E(t, k0), E(t + 1, k0), E(t + 1, k1), E(t, k1)];
    s.hranol([a, b, p, q], y0, y1, c);
    if (spodek) s.ctyr([a[0], y0, a[1]], [b[0], y0, b[1]], [p[0], y0, p[1]], [q[0], y0, q[1]], c);
  };
  // Sever leží na záporné ose z, tam vnější zeď stojí do plné výšky.
  function vnejsi(t, pater) {
    const od = E(t + 1), po = E(t);
    for (let j = 0; j < pater; j++) {
      const [y0, y1] = patra[j], parapet = j ? 1.3 : 0, c = s.krat(travertin, .94 + .1 * rng());
      s.povrch(1);
      if (parapet) s.ctyr([od[0], y0, od[1]], [po[0], y0, po[1]], [po[0], y0 + parapet, po[1]], [od[0], y0 + parapet, od[1]], c);
      if (j < 3) s.oblouk({ od, po, y0: y0 + parapet, y1, sirka: 4.25, pata: y0 + (j ? 5.6 : 4.95), tvar: 1, hloubka: 3.1, c, spaleta: stinny, tma, n: 10 });
      else if (t % 2) s.oblouk({ od, po, y0: y0 + 5.2, y1, sirka: 1.5, pata: y0 + 7.3, tvar: 0, hloubka: 1.2, c, spaleta: stinny, tma, n: 2 });
      else s.ctyr([od[0], y0 + 5.2, od[1]], [po[0], y0 + 5.2, po[1]], [po[0], y1, po[1]], [od[0], y1, od[1]], c);
      if (j === 3) s.ctyr([od[0], y0 + parapet, od[1]], [po[0], y0 + parapet, po[1]], [po[0], y0 + 5.2, po[1]], [od[0], y0 + 5.2, od[1]], c);
      s.povrch(0);
      // Polosloup mezi oblouky, nad ním průběžná římsa.
      const [a, b, p, q] = [E(t - .075, -.62), E(t + .075, -.62), E(t + .075, .1), E(t - .075, .1)];
      s.hranol([a, b, p, q], y0, y1 - 1.5, c);
      const [e, f, g, h] = [E(t - .1, -.75), E(t + .1, -.75), E(t + .1, .1), E(t - .1, .1)];
      s.hranol([e, f, g, h], y1 - 2.1, y1 - 1.4, c);
      pas(t, -.7, .1, y1 - 1.5, y1 - .75, c, true);
      pas(t, -1.05, .1, y1 - .75, y1, c, true);
    }
    const vrch = patra[pater - 1][1];
    // Zadní strana zdi se slepými oblouky
    for (let j = 0; j < pater; j++) {
      const [y0, y1] = patra[j];
      s.oblouk({ od: E(t, 3.3), po: E(t + 1, 3.3), y0, y1, sirka: 3.7, pata: y0 + 5, tvar: j === 3 ? 0 : 1, hloubka: .8, c: s.krat(cihla, .9 + .15 * rng()), spaleta: stinny, tma: j === 3 ? cihla : tma, n: 8 });
    }
    pas(t, 0, 3.3, vrch - .02, vrch + .02, stinny);
  }
  const ZAC = 43, KON = 76; // z 80 oblouků vnější zdi jich zbylo 33
  for (let t = ZAC; t < KON; t++) vnejsi(t, 4);
  // Na západě ji podpírají stupňovité oblouky, na východě hladký cihlový klín.
  [3, 2, 1].forEach((pater, i) => vnejsi(ZAC - 1 - i, pater));
  s.povrch(1);
  {
    const a = E(KON, -.6), b = E(KON, 3.4), dolu = E(KON + 2.3, -.6), dolu2 = E(KON + 2.3, 3.4), Y = 48.5, m = 8;
    s.ctyr([dolu[0], 0, dolu[1]], [a[0], 0, a[1]], [a[0], Y, a[1]], [dolu[0], m, dolu[1]], cihla);
    s.ctyr([b[0], 0, b[1]], [dolu2[0], 0, dolu2[1]], [dolu2[0], m, dolu2[1]], [b[0], Y, b[1]], cihla);
    s.ctyr([dolu[0], m, dolu[1]], [a[0], Y, a[1]], [b[0], Y, b[1]], [dolu2[0], m, dolu2[1]], cihla);
    s.ctyr([dolu2[0], 0, dolu2[1]], [dolu[0], 0, dolu[1]], [dolu[0], m, dolu[1]], [dolu2[0], m, dolu2[1]], cihla);
  }
  s.povrch(0);
  // Druhý prstenec obíhá dokola, na jihu je dnes průčelím stavby.
  const K = 12.8, zborene = t => 28.6 + 2.2 * Math.sin(t * .37) + 1.7 * Math.sin(t * 1.3 + 1) + 1.1 * Math.sin(t * 2.9);
  for (let t = 0; t < N; t++) {
    const od = E(t + 1, K), po = E(t, K), c = s.krat(tufa, .92 + .16 * rng());
    s.povrch(1);
    for (const [y0, y1, w] of [[0, 10.5, 4], [10.5, 21.4, 3.9]]) {
      s.oblouk({ od, po, y0, y1, sirka: w, pata: y0 + 5.2, tvar: 1, hloubka: 3.4, c, spaleta: stinny, tma: !y0 && (t === 0 || t === N / 2 - 1) ? undefined : tma, n: 10 });
      const [a, b, p, q] = [E(t - .1, K - .5), E(t + .1, K - .5), E(t + .1, K + .1), E(t - .1, K + .1)];
      s.hranol([a, b, p, q], y0, y1 - .6, c);
    }
    pas(t, K - .55, K + .1, 20.8, 21.4, c, true);
    pas(t, K - .45, K + .1, 9.9, 10.5, c, true);
    const v0 = zborene(t), v1 = zborene(t + 1), k1 = K + 3.4, [p, q] = [E(t + 1, k1), E(t, k1)];
    s.ctyr([od[0], 21.4, od[1]], [po[0], 21.4, po[1]], [po[0], v0, po[1]], [od[0], v1, od[1]], s.krat(cihla, .9 + .15 * rng()));
    s.ctyr([po[0], v0, po[1]], [q[0], v0, q[1]], [p[0], v1, p[1]], [od[0], v1, od[1]], cihla);
    s.ctyr([q[0], 4, q[1]], [p[0], 4, p[1]], [p[0], v1, p[1]], [q[0], v0, q[1]], s.krat(cihla, .85));
    s.povrch(0);
    // Podlaha chodeb mezi oběma prstenci
    if (t >= ZAC - 3 && t < KON + 1) pas(t, 3.2, K + .1, t >= ZAC && t < KON ? 21.6 : 9.6, t >= ZAC && t < KON ? 22.3 : 10.5, hlina);
  }
  // Hlediště: zbytky stupňů a radiálních zdí
  const ax = 43.4, az = 27.4, k0 = K + 3.3;
  const sedadla = (u, w) => {
    const r = [ax + (A - k0 - ax) * w, az + (B - k0 - az) * w], stupen = Math.floor(w * 11) / 11, zlom = plynule(.75, 1, w * 11 - Math.floor(w * 11));
    const hrby = .7 * Math.sin(u * 9 * PI + 3 * w) + .35 * Math.sin(u * 46 * PI) * Math.sin(w * 17);
    return [r[0] * Math.cos(2 * PI * u), 7.6 + 17.7 * (stupen + zlom / 11) + hrby * plynule(0, .25, w) * plynule(1, .9, w), -r[1] * Math.sin(2 * PI * u)];
  };
  // Brány na koncích delší osy: na východě stoupá chodba na podlahu arény, na západě
  // vede rovně do odkrytých chodeb pod ní. Východní má u arény zářez, dál vede klenutý tunel.
  const zc = (E(0, K)[1] + E(1, K)[1]) / 2, R = 1.8, X2 = E(.5, K + 3.3)[0] + .3, Xv = E(.5, K)[0] + .4;
  const hled = x => 7.6 + 17.7 * (x - ax) / (A - k0 - ax), brany = [{ smer: 1, vyska: 4.35, X0: ax - 1, X1: ax + 3.4 }, { smer: -1, vyska: .36, X0: ax - 1, X1: ax - .3 }];
  const vZarezu = (...P) => P.every(([x]) => x > 0) && P.some(([x]) => x < brany[0].X1) && Math.min(...P.map(q => q[2])) < zc + R && Math.max(...P.map(q => q[2])) > zc - R;
  s.plocha(sedadla, 160, 33, (u, w) => s.smes(hlina, w > .45 ? cihla : 0xb9a583, .35 + .4 * Math.sin(u * 77 + w * 13) ** 2), { obrat: true, vynech: vZarezu });
  for (const { smer, vyska, X0, X1 } of brany) s.posun([0, 0, 0], smer > 0 ? 0 : PI, () => {
    const q = zc * smer, zem = x => vyska * omez((Xv - x) / (Xv - ax), 0, 1) + .03, kryt = s.smes(hlina, 0xb9a583, .6);
    s.ctyr([X0, zem(X0), q - R], [X0, zem(X0), q + R], [Xv, zem(Xv), q + R], [Xv, zem(Xv), q - R], hlina);
    s.povrch(1);
    for (const k of zn) {
      const stena = (x0, x1, h0, h1, c) => { const P = [[x0, zem(x0) - .1, q + k * R], [x1, zem(x1) - .1, q + k * R], [x1, h1, q + k * R], [x0, h0, q + k * R]]; k < 0 ? s.ctyr(...P, c) : s.ctyr(P[1], P[0], P[3], P[2], c); };
      stena(X1, X2, zem(X1) + 2.7, zem(X2) + 2.7, cihla);
      if (X1 < ax) continue;
      // Boky zářezu přečnívají hlediště a zakryjí okraj otvoru.
      const xa = ax - .25, h0 = hled(ax) + .7, h1 = hled(X1) + 1.2, ven = q + k * (R + 1.9);
      stena(xa, X1, h0, h1, tufa);
      const V = [[xa, h0, q + k * R], [X1, h1, q + k * R], [X1, h1, ven], [xa, h0, ven]];
      k > 0 ? s.ctyr(V[3], V[2], V[1], V[0], kryt) : s.ctyr(...V, kryt);
      const L = [[xa, 0, ven], [X1, 0, ven], [X1, h1, ven], [xa, h0, ven]];
      k > 0 ? s.ctyr(...L, tufa) : s.ctyr(L[1], L[0], L[3], L[2], tufa);
      const C = [[xa, 0, q + k * R], [xa, 0, ven], [xa, h0, ven], [xa, h0, q + k * R]];
      k < 0 ? s.ctyr(C[1], C[0], C[3], C[2], tufa) : s.ctyr(...C, tufa);
    }
    // Klenba tunelu, čelo k aréně a zúžení za vnějším obloukem
    s.plocha((u, w) => { const x = X1 + (X2 - X1) * w, a = PI * u; return [x, zem(x) + 2.7 + R * Math.sin(a), q - R * Math.cos(a)]; }, 10, 8, s.krat(cihla, .92), { obrat: true });
    const celo = (x, od, po, y1, c) => s.oblouk({ od: [x, od], po: [x, po], y0: zem(x) - .1, y1, sirka: 2 * R, pata: zem(x) + 2.7, tvar: 1, hloubka: 0, c, n: 10 });
    if (X1 > ax) celo(X1, q - R - .1, q + R + .1, hled(X1) + 1.2, tufa); else celo(X1, q - R - .5, q + R + .5, 7.9, travertin);
    celo(X2, q + R + .7, q - R - .7, 7.6, cihla);
    s.povrch(0);
  });
  for (let i = 0; i < 64; i++) {
    const u = (i + .5) / 64, w0 = .3 + .25 * rng(), w1 = .98, h = 1.4 + 2.6 * rng();
    const [x0, y0, z0] = sedadla(u, w0), [x1, y1, z1] = sedadla(u, w1), l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * .55, nz = (x1 - x0) / l * .55;
    const P = [[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]], c = s.krat(cihla, .85 + .25 * rng());
    s.ctyr([P[1][0], y1 - 3, P[1][1]], [P[0][0], y0 - 3, P[0][1]], [P[0][0], y0 + h * .4, P[0][1]], [P[1][0], y1 + h, P[1][1]], c);
    s.ctyr([P[3][0], y0 - 3, P[3][1]], [P[2][0], y1 - 3, P[2][1]], [P[2][0], y1 + h, P[2][1]], [P[3][0], y0 + h * .4, P[3][1]], c);
    s.ctyr([P[0][0], y0 + h * .4, P[0][1]], [P[3][0], y0 + h * .4, P[3][1]], [P[2][0], y1 + h, P[2][1]], [P[1][0], y1 + h, P[1][1]], c);
  }
  // Aréna: ohrada, odkryté chodby pod zemí a kus nové podlahy na východě
  const jih = Math.acos((zc + R) / az), sever = Math.acos((zc - R) / az);
  s.rotace([[ax, 0], [ax, 7.9]], travertin, { n: 34, sz: az / ax, obrat: true, od: jih, uhel: 2 * jih });
  s.rotace([[ax, 0], [ax, 7.9]], travertin, { n: 38, sz: az / ax, obrat: true, od: 2 * PI - sever, uhel: 2 * (PI - sever) });
  s.plocha((u, w) => [1.01 * ax * w * Math.sin(2 * PI * u), .35, 1.01 * az * w * Math.cos(2 * PI * u)], 48, 1, 0x7f6c50, { obrat: true });
  for (let i = -7; i <= 7; i++) {
    const z = i * 3.3, x = ax * Math.sqrt(Math.max(0, 1 - (z / az) ** 2)) - 2;
    if (x > 6) s.kvadr([i === 0 || i === 1 ? 5 - x : -x, .3, z - .45], [Math.min(x, 20), 3.7 + .5 * rng(), z + .45], s.krat(cihla, .85 + .2 * rng()));
  }
  // Příčky mají mezery, hráč se chodbami dostane až pod novou podlahu.
  for (let i = -5; i <= 2; i++) for (let j = -5; j < 5; j++) {
    const c = s.krat(cihla, .8 + .2 * rng()), z = j * 3.3 + .4;
    if (j && (i + 2 * j + 20) % 3) s.kvadr([i * 7 - .4, .3, z], [i * 7 + .4, 3.2, z + 2.5], c);
  }
  s.kvadr([20, .3, -az * .87], [20.5, 3.95, az * .87], s.krat(cihla, .8));
  const podlaha = [];
  for (let i = 0; i <= 16; i++) { const z = az * (i / 8 - 1) * .87; podlaha.push([ax * Math.sqrt(1 - (z / az) ** 2) * .995, z]); }
  s.hranol([[20, -az * .87], ...podlaha, [20, az * .87]], 3.9, 4.35, 0xc7ab7c);
}

// ── Socha Svobody ───────────────────────────────────────────
function svoboda(s) {
  const zula = 0xcfc2a8, tmavsi = 0xa79a82, med = 0x7fb8a4, stin = 0x4f8a7a, ohen = 0xf0b93a, tma = 0x3f4038;
  // Pevnost ve tvaru jedenácticípé hvězdy
  const cipy = [1, 44, 78, 104, 135, 165, 191, 224, 255, 282, 318].map(u => u * PI / 180);
  const hvezda = r => cipy.flatMap((u, i) => {
    const v = (u + (cipy[i + 1] ?? cipy[0] + 2 * PI)) / 2;
    return [[-r * Math.sin(u), r * Math.cos(u)], [-.74 * r * Math.sin(v), .74 * r * Math.cos(v)]];
  }).reverse();
  s.povrch(1);
  s.hranol(hvezda(49), 0, 8.8, tmavsi, { vrch: 0x8b9a6b });
  s.hranol(hvezda(50), 8.2, 9.4, zula);
  // Stupňovitý základ a podstavec se sloupy
  s.kvadr([-20, 9, -20], [20, 12.4, 20], zula, { zuz: 1 });
  s.kvadr([-13.9, 12.4, -13.9], [13.9, 19.8, 13.9], zula, { zuz: 1.6 });
  const Y = 19.8;
  s.kvadr([-9.9, Y, -9.9], [9.9, Y + 6.2, 9.9], zula, { zuz: .5 });
  s.kvadr([-10.1, Y + 6.2, -10.1], [10.1, Y + 7.2, 10.1], zula, { spodek: true });
  for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => {
    s.kvadr([-8.9, Y + 7.2, 6], [-5.2, Y + 18.6, 8.7], zula, { zuz: .25 });
    s.kvadr([5.2, Y + 7.2, 6], [8.9, Y + 18.6, 8.7], zula, { zuz: .25 });
    for (const x of [-3.4, -1.15, 1.15, 3.4]) s.kvadr([x - .55, Y + 9, 7.2], [x + .55, Y + 17.4, 8.3], zula);
    s.kvadr([-5.4, Y + 7.2, 6.5], [5.4, Y + 9, 8.4], zula);
    for (const x of [-2.6, 0, 2.6]) s.kvadr([x - .8, Y + 2.6, 9.72], [x + .8, Y + 5, 9.86], tma);
  });
  s.kvadr([-6.6, Y + 7.2, -6.6], [6.6, Y + 18.6, 6.6], tma);
  s.kvadr([-8.9, Y + 17.4, -8.9], [8.9, Y + 19.8, 8.9], zula, { spodek: true });
  s.kvadr([-8.1, Y + 19.8, -8.1], [8.1, Y + 24.6, 8.1], zula, { zuz: .35 });
  s.kvadr([-8.6, Y + 24.6, -8.6], [8.6, Y + 25.8, 8.6], zula, { spodek: true });
  s.kvadr([-6.6, Y + 25.8, -6.6], [6.6, Y + 27.1, 6.6], zula);
  s.povrch(0);
  // Socha: roucho z vodorovných řezů s hlubokými záhyby
  s.posun([0, Y + 27.1, 0], 0, () => {
    const rez = [[0, 5.1, 4.7], [2, 4.9, 4.5], [8, 4.5, 4.1], [14, 4.35, 3.8], [18.5, 4.4, 3.6], [22.5, 4.75, 3.35], [25.3, 4.35, 2.9], [27, 2.9, 2.2], [28, 1.6, 1.6], [29.4, 1.35, 1.45]];
    const polomer = (y, o) => { let i = 1; while (i < rez.length - 1 && rez[i][0] < y) i++; const [a, b] = [rez[i - 1], rez[i]], t = plynule(a[0], b[0], y); return a[o] + (b[o] - a[o]) * t; };
    s.plocha((u, w) => {
      const k = 2 * PI * u, y = w * 29.4, sila = 1 - plynule(20, 27.5, y);
      // Svislé záhyby sukně, přes prsa šikmo přehozený plášť
      const zahyby = sila * (.05 * Math.sin(17 * k + 1.2 * Math.sin(y * .3)) + .045 * Math.sin(9 * k - .5 + y * .06)) + (1 - sila) * .025 * Math.sin(11 * k + y * 1.1);
      const plast = .07 * plynule(9, 13, y) * plynule(26, 21, y) * Math.sin(y * 1.15 + 2.2 * Math.sin(k)) * (.5 + .5 * Math.cos(k));
      const f = 1 + zahyby + plast;
      return [polomer(y, 1) * f * Math.sin(k), y, polomer(y, 2) * f * Math.cos(k)];
    }, 110, 66, (u, w) => s.smes(stin, med, .45 + .55 * plynule(-.6, .7, Math.sin(34 * PI * u + 1.2 * Math.sin(w * 8.8)))));
    // Hlava s vlasy, nosem a korunou o sedmi paprscích
    s.koule([0, 31.4, .15], [1.72, 2.5, 1.95], med, { n: 28 });
    s.plocha((u, w) => { const k = 2 * PI * u, q = (w - .5) * PI, f = 1 + .05 * Math.sin(14 * k); return [2.02 * f * Math.cos(q) * Math.sin(k), 32 + 2.1 * Math.sin(q), -.55 + 1.95 * f * Math.cos(q) * Math.cos(k)]; }, 48, 14, stin);
    s.koule([0, 31, -2.2], [.95, .95, 1.1], stin, { n: 14 });
    s.kvadr([-.27, 30.7, 1.85], [.27, 32.1, 2.42], med, { zuz: .1, zuzZ: .22 });
    for (const x of zn) { s.koule([x * .72, 31.85, 1.72], [.38, .17, .2], stin, { n: 10 }); s.kvadr([x * .72 - .45, 32.15, 1.55], [x * .72 + .45, 32.4, 2], med); }
    s.koule([0, 30.12, 1.75], [.5, .14, .2], stin, { n: 10 });
    s.rotace([[2.18, 32.5], [2.42, 33], [2.5, 33.9], [2.3, 33.9], [2.1, 33]], med, { z: -.2, n: 30 });
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) * .47, sx = Math.sin(u), cx = Math.cos(u);
      s.tyc([2.3 * sx, 33.7, 2.2 * cx - .2], [5.2 * sx, 36.1 + .5 * cx, 3.9 * cx - .2], .34, .05, med, { n: 5 });
    }
    // Pravá ruka s pochodní, široký rukáv spadlý k rameni
    s.tyc([-3.5, 24.6, 0], [-4.5, 30.6, .3], 1.75, 1.35, s.smes(stin, med, .7), { n: 20, vlna: (k, y) => 1 + .08 * Math.sin(7 * k + y) });
    s.tyc([-4.45, 30.2, .3], [-5.05, 38, .6], 1.02, .62, med, { n: 14 });
    s.koule([-5.1, 38.6, .7], [.75, .85, .8], med, { n: 12 });
    s.rotace([[.3, 36.9], [.42, 38.6], [.62, 40.4], [1.5, 41.4], [1.75, 41.6], [1.75, 42.3], [1.6, 42.3], [1.6, 41.8], [.9, 41.8], [.95, 42.7]], med, { x: -5.15, z: .75, n: 16 });
    s.rotace([[.7, 42.6], [1.15, 43.4], [1, 44.5], [.5, 45.4], [.05, 46.1]], ohen, { x: -5.15, z: .75, n: 14, hladce: true, vlna: (k, y) => 1 + .14 * Math.sin(5 * k + y * 2.2) });
    // Levá ruka drží desku s datem
    s.tyc([3.6, 24.6, .2], [5, 19.6, 1.1], 1.65, 1.35, s.smes(stin, med, .75), { n: 18, vlna: (k, y) => 1 + .07 * Math.sin(6 * k + y) });
    s.tyc([5, 19.6, 1.1], [3.7, 19.2, 4], 1.15, .72, med, { n: 14 });
    s.posun([4.55, 18.7, 3.1], .5, () => s.natoc(-.12, 0, -.13, () => { s.kvadr([-2.05, 0, -.3], [2.05, 7.1, .3], med, { spodek: true }); s.kvadr([-1.7, .4, .3], [1.7, 6.7, .36], stin); }));
    s.koule([3.5, 19.1, 4.3], [.8, .55, .6], med, { n: 10 });
    // Podstava a špička nohy pod lemem
    s.kvadr([-5.2, -.05, -4.9], [5.2, .5, 4.9], stin);
    s.koule([-1.7, .75, 4.9], [.75, .5, 1.2], med, { n: 10 });
  });
}

// ── Opera v Sydney ──────────────────────────────────────────
function opera(s) {
  const zula = 0xc9ab94, dlazba = 0xd9c2ad, keramika = 0xf6f1e4, okraj = 0xe5dcc8, sklo = 0x7a6650, R = 75.2;
  // Podnož a široké schodiště od jihu. Osy sálů se na severu lehce rozbíhají.
  const obrys = [[-56, 84], [56, 84], [58, 20], [52, -52], [30, -92], [6, -98], [-22, -96], [-48, -62], [-57, 10]];
  s.povrch(1);
  s.hranol(obrys, -1, 9.5, zula, { vrch: dlazba });
  s.povrch(0);
  s.jenVidet(() => { for (let i = 0; i < 48; i++) s.kvadr([-44, 9.5 * i / 48, 84], [44, 9.5 * (i + 1) / 48, 84 + (48 - i) * .46], dlazba); });
  s.jenSrazka(() => s.ctyr([-44, 0, 106], [44, 0, 106], [44, 9.5, 84], [-44, 9.5, 84], dlazba));
  s.kvadr([-45, 9.4, 34], [45, 13.4, 70], zula, { zuzZ: 1 });
  // Každá polovina skořepiny je výřez téže koule o poloměru 75,2 m, stejně jako
  // u skutečné stavby. Žebra vycházejí vějířem z paty a končí na hřebeni.
  const odecti = (a, b) => a.map((v, i) => v - b[i]), soucin = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kolmo = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function vejir(P, Q, S) {
    const a = odecti(Q, P), b = odecti(S, P), nn = kolmo(a, b), d = 2 * soucin(nn, nn), aa = soucin(a, a), bb = soucin(b, b);
    const k = kolmo(b.map((v, i) => aa * v - bb * a[i]).map(v => -v), nn).map(v => -v / d), r2 = soucin(k, k);
    const l = Math.sqrt(Math.max(0, R * R - r2) / soucin(nn, nn)), dve = zn.map(z => P.map((v, i) => v + k[i] + z * l * nn[i]));
    const C = dve[0][1] < dve[1][1] ? dve[0] : dve[1], uhelH = t => Math.atan2(t[1] - C[1], t[2] - C[2]);
    const rho = Math.sqrt(R * R - C[0] * C[0]), u0 = uhelH(Q), u1 = uhelH(S);
    // Bod na žebru: velká kružnice od paty (w = 0) ke hřebeni (w = 1).
    return (u, w) => {
      const t = u0 + (u1 - u0) * u, G = [0, C[1] + rho * Math.sin(t), C[2] + rho * Math.cos(t)];
      const g = odecti(P, C).map(v => v / R), h = odecti(G, C).map(v => v / R), o = Math.acos(omez(soucin(g, h), -1, 1)), so = Math.sin(o);
      const e = Math.sin((1 - w) * o) / so, f = Math.sin(w * o) / so;
      return g.map((v, i) => C[i] + R * (v * e + h[i] * f));
    };
  }
  // Pata, nízký konec hřebene v týlu a vrchol nad otvorem.
  function skorepina({ pata: [w, zp], tyl: [yq, zq], vrchol: [ys, zs], zem = 11 }) {
    const f = vejir([w, zem, zp], [0, yq, zq], [0, ys, zs]), smer = Math.sign(zs - zq);
    for (const x of zn) {
      s.povrch(2);
      s.plocha((u, v) => { const q = f(u, v); return [x * q[0], q[1], q[2]]; }, 20, 16, u => (Math.abs(u - .5) > .47 ? okraj : keramika), { obrat: (x > 0) === (smer > 0) });
      s.povrch(0);
      // Vnitřní strana a tloušťka okraje
      s.plocha((u, v) => { const q = f(u, v); return [x * q[0] * .975, q[1] - .8, q[2] - smer * .1]; }, 10, 10, 0x9c8f7d, { obrat: (x > 0) !== (smer > 0) });
      s.plocha((u, v) => { const q = f(1, u); return [x * q[0] * (1 - .025 * v), q[1] - .8 * v, q[2] - smer * .1 * v]; }, 16, 1, okraj, { obrat: (x > 0) === (smer > 0) });
    }
    // Prosklené čelo se drží okraje, jen je kousek uvnitř.
    s.plocha((u, v) => {
      const q = f(.93, v * .985), sirka = q[0] * .97;
      return [(2 * u - 1) * sirka, q[1] - .9, q[2] + smer * .5 * Math.sin(PI * u) * sirka * .16];
    }, 14, 14, (u, v) => ((Math.round(u * 14) & 1) ? sklo : s.krat(sklo, 1.25)), { obrat: smer < 0 });
  }
  // Od jihu: nízká skořepina k městu, pak tři stupňovitě klesající k přístavu.
  // Paty, týly a vrcholy podle zaměření, výšky od nábřeží.
  const sal = (x, z, uhel, rada) => s.posun([x, 0, z], uhel, () => {
    rada.forEach(skorepina);
    const [w, konec] = [rada[1].pata[0] * .54, rada.at(-1).pata[1]];
    s.kvadr([-w, 9.5, konec + 2], [w, 21, rada[0].pata[1] - 4], sklo, { zuz: 2.5 });
    // Boční skořepiny mezi patami
    for (const x of zn) for (let i = 1; i < rada.length; i++) {
      const [w0, z0] = rada[i - 1].pata, [w1, z1] = rada[i].pata, h = [0, 11, 13, 10][i] * w / 13;
      const A = [x * w0, 10.8, z0 - 1], B = [x * w1, 10.8, z1 + 1], D = [x * (w0 + w1) * .2, 11 + h, (z0 + z1) / 2];
      s.povrch(2);
      s.plocha((u, v) => {
        const p0 = [A[0] + (B[0] - A[0]) * u, A[1], A[2] + (B[2] - A[2]) * u], o = Math.sin(PI * v * .5);
        return [p0[0] + (D[0] - p0[0]) * v ** 1.6, p0[1] + (D[1] - p0[1]) * o, p0[2] + (D[2] - p0[2]) * v];
      }, 10, 8, keramika, { obrat: x < 0 });
      s.povrch(0);
    }
  });
  sal(-19.8, -27.8, .195, [
    { pata: [15.1, 54.8], tyl: [30, 34.8], vrchol: [40, 69.5] }, { pata: [24.7, 5.7], tyl: [31, 30.3], vrchol: [64, -13] },
    { pata: [27, -16.1], tyl: [45, -7.4], vrchol: [50, -31] }, { pata: [23.9, -37], tyl: [33.5, -28.1], vrchol: [38, -55.1] }]);
  sal(31.3, -31.3, -.195, [
    { pata: [11.1, 43.6], tyl: [29, 28.4], vrchol: [34, 54.7] }, { pata: [19, 3.9], tyl: [29, 24.6], vrchol: [58, -10] },
    { pata: [21.2, -12.5], tyl: [42, -7.1], vrchol: [46, -24.3] }, { pata: [18.7, -28.8], tyl: [31, -23.3], vrchol: [36, -43] }]);
  // Malá restaurace na jihozápadě
  s.posun([-28.6, 0, 51.3], 0, () => {
    skorepina({ pata: [13.6, 5.4], tyl: [19, -2.9], vrchol: [25, 24.2] });
    skorepina({ pata: [10.5, -7.9], tyl: [19, -2.9], vrchol: [23, -18.5] });
  });
}

// ── Kristus Spasitel ────────────────────────────────────────
function kristus(s) {
  const mastek = 0xd3d3c5, stin = 0xa9ab9d, zula = 0x8f887c;
  s.povrch(1);
  s.kvadr([-7.4, -4, -6.4], [7.4, 1.2, 6.4], zula);
  s.kvadr([-4.2, 1.2, -4.2], [4.2, 8, 4.2], 0x6f6a61, { zuz: .4 });
  s.kvadr([-4.4, 7.2, -4.4], [4.4, 8, 4.4], zula, { spodek: true });
  s.povrch(0);
  s.posun([0, 8, 0], 0, () => {
    const rez = [[0, 3.05, 2.75], [1.5, 2.9, 2.6], [9, 2.75, 2.35], [16, 2.95, 2.2], [20.5, 3.35, 2.15], [23, 3.1, 1.95], [24.7, 1.6, 1.4], [26, 1.05, 1.1]];
    const polomer = (y, o) => { let i = 1; while (i < rez.length - 1 && rez[i][0] < y) i++; const [a, b] = [rez[i - 1], rez[i]], t = plynule(a[0], b[0], y); return a[o] + (b[o] - a[o]) * t; };
    s.plocha((u, w) => {
      const k = 2 * PI * u, y = 26 * w, dole = 1 - plynule(18, 24, y);
      const f = 1 + dole * (.06 * Math.sin(13 * k + .8 * Math.sin(y * .25)) + .035 * Math.sin(7 * k + 1)) + .05 * plynule(12, 15, y) * plynule(23, 19, y) * Math.sin(1.3 * y + 2 * k);
      return [polomer(y, 1) * f * Math.sin(k), y, polomer(y, 2) * f * Math.cos(k)];
    }, 84, 48, (u, w) => s.smes(stin, mastek, .5 + .5 * plynule(-.7, .5, Math.sin(26 * PI * u + .8 * Math.sin(w * 6.5)))));
    // Rozpažené ruce se širokými rukávy
    for (const x of zn) {
      s.plocha((u, w) => {
        const k = 2 * PI * u, X = 1.6 + 10.2 * w, r = 1.7 - .72 * w, svis = (2.5 - 1.35 * w) * Math.max(0, -Math.cos(k)) * (1 + .06 * Math.sin(X * 2.6));
        return [x * X, 22.35 + .3 * w + r * Math.cos(k) - svis, r * .9 * Math.sin(k) * (1 + .07 * Math.sin(X * 3.1 + 2 * Math.cos(k)))];
      }, 28, 20, (u, w) => s.smes(stin, mastek, .62 + .38 * Math.sin(w * 42) ** 2), { obrat: x < 0 });
      // Ústí rukávu, uvnitř je stín
      s.plocha((u, w) => {
        const k = 2 * PI * u, r = .98 * w, svis = 1.15 * w * Math.max(0, -Math.cos(k));
        return [x * 11.75, 22.65 + r * Math.cos(k) - svis, r * .9 * Math.sin(k)];
      }, 28, 1, 0x7d7f73, { obrat: x > 0 });
      s.tyc([x * 11.5, 22.5, 0], [x * 13.1, 22.7, 0], .72, .5, mastek, { n: 12 });
      s.posun([x * 13.5, 22.7, .1], 0, () => { s.koule([0, 0, 0], [.95, .34, .62], mastek, { n: 12 }); s.koule([-x * .1, .3, .5], [.2, .42, .2], mastek, { n: 8 }); });
    }
    // Hlava s vousy a dlouhými vlasy, mírně skloněná
    s.posun([0, 26.2, .1], 0, () => s.natoc(.12, 0, 0, () => {
      s.koule([0, 1.75, .1], [1.06, 1.6, 1.22], mastek, { n: 24 });
      s.plocha((u, w) => { const o = .31 * (1 - plynule(.52, .92, w)), k = PI * (o + (2 - 2 * o) * u), q = (w - .42) * PI * .84, f = (1 + .05 * Math.sin(20 * k)) * (1 - .14 * o / .31 * Math.abs(2 * u - 1) ** 5); const dole = 1 + .16 * plynule(.55, .15, w); return [1.2 * dole * f * Math.cos(q) * Math.sin(k), 1.75 + 1.8 * Math.sin(q) - (w < .3 ? .6 * (.3 - w) : 0), .06 + 1.34 * f * Math.cos(q) * Math.cos(k)]; }, 40, 14, stin);
      s.koule([0, .55, .95], [.72, .75, .5], stin, { n: 14 });
      s.kvadr([-.17, 1.35, 1.2], [.17, 2.2, 1.58], mastek, { zuz: .06, zuzZ: .14 });
      for (const x of zn) s.koule([x * .42, 2.05, 1.12], [.24, .1, .12], stin, { n: 8 });
    }));
    // Srdce na hrudi a přehozený plášť
    s.koule([0, 19.6, 2.1], [.4, .5, .3], stin, { n: 10 });
    s.kvadr([-3.3, -.05, -3], [3.3, .4, 3], stin);
  });
}

// ── Stonehenge ──────────────────────────────────────────────
// Hrubě opracovaný kámen: zaoblený hranol s nerovnostmi.
function balvan(s, [x, y, z], [sirka, vyska, hloubka], uhel, semeno, c, naklon = 0) {
  const r = generator(semeno), f = Array.from({ length: 6 }, () => r() * 6.28), k = .82 + .3 * r();
  const barva = s.krat(c, .88 + .2 * r()), lisejnik = s.smes(barva, 0xb9b79a, .55);
  s.posun([x, y, z], uhel, () => s.natoc(naklon * (r() - .5), 0, naklon * (r() - .5), () => {
    s.plocha((u, w) => {
      const a = 2 * PI * u, co = Math.cos(a), si = Math.sin(a), h = Math.min(1, w * 1.12), vicko = omez((w - .893) / .107, 0, 1);
      const hrb = 1 + .05 * Math.sin(3 * a + f[0] + h * 2.4) + .045 * Math.sin(5 * a + f[1] - h * 5) + .03 * Math.sin(9 * h + f[2] + a);
      const uz = (1 - .16 * k * h ** 2) * hrb * Math.sqrt(1 - vicko * vicko);
      return [sirka / 2 * uz * Math.sign(si) * Math.abs(si) ** .55, vyska * (h * .96 + .04 * Math.sqrt(1 - (1 - vicko) ** 2)) + .07 * Math.sin(2 * a + f[3]) * h, hloubka / 2 * uz * Math.sign(co) * Math.abs(co) ** .55];
    }, 22, 13, (u, w) => (Math.sin(u * 31 + f[4]) * Math.sin(w * 11 + f[5]) > .45 ? lisejnik : barva));
  }));
}
function stonehenge(s) {
  const sarsen = 0x9b968b, modry = 0x6f7472, R = 15.4, osa = (49.95 - 180) * PI / 180;
  // Místa na kruhu se číslují po směru hodin od vchodu na severovýchodě.
  const kde = (cislo, r) => { const a = osa + (cislo - .5) * 12 * PI / 180; return [-r * Math.sin(a), r * Math.cos(a), -a]; };
  const stoji = [1, 2, 3, 4, 5, 6, 7, 10, 11, 16, 21, 22, 23, 27, 28, 29, 30], preklady = [30, 1, 4, 6, 21, 29];
  for (const n of stoji) { const [x, z, u] = kde(n, R); balvan(s, [x, -.1, z], [2.15, n === 11 ? 2.6 : 4.25, 1.15], u, 'sarsen' + n, sarsen, .05); }
  for (const n of preklady) { const [x, z, u] = kde(n + .5, R); balvan(s, [x, 4.05, z], [3.35, .85, 1.15], u, 'preklad' + n, sarsen); }
  // Podkova z trojic, otevřená ke vchodu
  const trojice = (azimut, r, h, levy, pravy, vrch) => {
    const a = (azimut - 180) * PI / 180, x = -r * Math.sin(a), z = r * Math.cos(a);
    s.posun([x, 0, z], -a, () => {
      if (levy) balvan(s, [-1.45, -.1, 0], [2.2, h, 1.35], 0, 'trilit' + azimut + 'a', sarsen, .03); else balvan(s, [-2, -.15, 2.2], [2.1, 1, h * .9], .35, 'lezi' + azimut, sarsen);
      if (pravy) balvan(s, [1.45, -.1, 0], [2.2, h, 1.35], 0, 'trilit' + azimut + 'b', sarsen, .03); else balvan(s, [2.2, -.15, 2.4], [2.1, 1, h * .8], -.3, 'lezi' + azimut, sarsen);
      if (vrch) balvan(s, [0, h - .15, 0], [4.8, 1.05, 1.4], 0, 'trilit' + azimut + 'c', sarsen);
    });
  };
  trojice(109, 8.1, 5.1, 1, 1, 1);
  trojice(169, 7.7, 5.3, 1, 1, 1);
  trojice(241, 8.1, 6.65, 0, 1, 0);
  trojice(290, 7.1, 5.3, 1, 1, 1);
  trojice(354, 9.1, 5.1, 1, 0, 0);
  // Menší modré kameny z Walesu
  const r = generator('modre');
  for (let i = 0; i < 30; i++) if (r() < .52) { const a = i * PI / 15 + .1 * r(), k = 12; balvan(s, [k * Math.sin(a), -.1, k * Math.cos(a)], [.75 + .3 * r(), .8 + 1.3 * r(), .6 + .2 * r()], a, 'modry' + i, modry, .3); }
  for (let i = 0; i < 11; i++) { const a = osa + PI * (.38 + i * .124); balvan(s, [-4.3 * Math.sin(a), -.1, 4.3 * Math.cos(a)], [.6, 1.5 + .8 * r(), .5], -a, 'vnitrni' + i, modry, .12); }
  // Povalené sarseny
  for (const n of [8.6, 12.7, 14.4, 19.2, 25.4]) { const [x, z, u] = kde(n, R - 1.4); balvan(s, [x, -.25, z], [2.1, 1, 3.6], u + .6, 'padly' + n, sarsen); }
}

// ── Chichén Itzá ────────────────────────────────────────────
function kukulkan(s) {
  const vapenec = 0xb9b2a0, svetly = 0xcfc8b6, stin = 0x8d8778, tma = 0x3a372f;
  const D = 27.6, H = 24, T = 9, V = H / T, krok = 2.21;
  s.povrch(1);
  for (let i = 0; i < T; i++) {
    const r = D - i * krok, y = i * V;
    // Zaoblené rohy stupňů
    const p = [];
    for (const [a, sx, sz] of [[0, 1, 1], [1, 1, -1], [2, -1, -1], [3, -1, 1]]) for (let j = 0; j <= 4; j++) {
      const u = PI / 2 * (j / 4 + a), k = 2.4;
      p.push([sx * (r - k) + k * Math.sin(u), sz * (r - k) + k * Math.cos(u)]);
    }
    const obvod = zmensi => p.map(([x, z]) => [x * (1 - zmensi / r), z * (1 - zmensi / r)]);
    s.hranol(obvod(0), y, y + V, s.krat(vapenec, .92 + .02 * (i % 3)), { horni: obvod(.42) });
    // Vystouplé panely na každém stupni
    const panelu = Math.max(2, 6 - Math.floor(i / 2)), od = 6.4, delka = (r - 2.6 - od) / panelu;
    for (let k = 0; k < 4; k++) s.posun([0, 0, 0], k * PI / 2, () => {
      for (const x of zn) for (let j = 0; j < panelu; j++) {
        const x0 = x * (od + j * delka + .25), x1 = x * (od + (j + 1) * delka - .25);
        s.kvadr([Math.min(x0, x1), y + .95, r - 1], [Math.max(x0, x1), y + V - .25, r - .02], svetly);
      }
    });
  }
  // Schodiště po 91 stupních a šikmé zábradlí
  const vrch = 10.4, pata = 33, S = 91;
  for (let k = 0; k < 4; k++) s.posun([0, 0, 0], k * PI / 2, () => {
    // Stupně jsou jen na pohled, nohy jdou po rampě ve stejném sklonu.
    s.jenVidet(() => {
      for (let i = 0; i < S; i++) {
        const y0 = i * H / S, y1 = (i + 1) * H / S, z0 = pata - (pata - vrch) * i / S, z1 = pata - (pata - vrch) * (i + 1) / S;
        s.ctyr([-4.4, y0, z0], [4.4, y0, z0], [4.4, y1, z0], [-4.4, y1, z0], i % 2 ? vapenec : stin);
        s.ctyr([-4.4, y1, z0], [4.4, y1, z0], [4.4, y1, z1], [-4.4, y1, z1], svetly);
      }
    });
    s.jenSrazka(() => s.ctyr([-4.4, 0, pata], [4.4, 0, pata], [4.4, H, vrch], [-4.4, H, vrch], svetly));
    s.kvadr([-5.6, H - 1, 9], [5.6, H, vrch], svetly);
    for (const x of zn) {
      const a = Math.min(x * 4.4, x * 5.6), b = Math.max(x * 4.4, x * 5.6), h = .55;
      s.ctyr([a, 0, pata + .5], [b, 0, pata + .5], [b, h + .2, pata + .5], [a, h + .2, pata + .5], svetly);
      s.ctyr([a, h + .2, pata + .5], [b, h + .2, pata + .5], [b, H + h, vrch], [a, H + h, vrch], svetly);
      for (const [q, smer] of [[a, -1], [b, 1]]) {
        const P = [[q, 0, pata + .5], [q, 0, vrch], [q, H + h, vrch], [q, h + .2, pata + .5]];
        smer > 0 ? s.ctyr(P[0], P[1], P[2], P[3], vapenec) : s.ctyr(P[3], P[2], P[1], P[0], vapenec);
      }
      // Hadí hlavy hlídají severní schodiště
      if (k === 2) {
        s.kvadr([a - .1, 0, pata + .4], [b + .1, 1.1, pata + 2.9], svetly, { zuzZ: .1 });
        s.kvadr([a, 1.35, pata + .4], [b, 2.1, pata + 2.7], svetly, { zuz: .2, spodek: true });
        s.kvadr([a + .15, 1.05, pata + .6], [b - .15, 1.4, pata + 2.4], tma);
        for (const o of [a + .15, b - .35]) s.kvadr([o, 1.7, pata + 1.5], [o + .2, 2.35, pata + 1.9], tma);
      }
    }
  });
  // Chrám na vrcholu s vchodem na sever a hadími sloupy
  const q = 7.45, r = 6.55;
  s.kvadr([-q - .8, H, -r - .8], [q + .8, H + .4, r + .8], vapenec);
  s.kvadr([-q, H + .4, -r + .9], [q, H + 4.2, r], vapenec, { zuz: .15 });
  s.kvadr([-q, H + .4, -r], [-3.05, H + 4.2, -r + 1.2], vapenec);
  s.kvadr([3.05, H + .4, -r], [q, H + 4.2, -r + 1.2], vapenec);
  s.kvadr([-3.05, H + .4, -r + .7], [3.05, H + 3.4, -r + .88], tma);
  for (const x of zn) s.rotace([[.48, H + .4], [.42, H + 3.4]], svetly, { x: x * 1.1, z: -r + .4, n: 8 });
  s.kvadr([-3.1, H + 3.3, -r], [3.1, H + 4.2, -r + 1.1], vapenec, { spodek: true });
  for (const [u, w, k] of [[0, 1.1, r], [PI / 2, .75, q], [-PI / 2, .75, q]]) s.posun([0, 0, 0], u, () => s.kvadr([-w, H + .4, k - .1], [w, H + 3, k + .04], tma));
  s.kvadr([-q - .25, H + 4.2, -r - .25], [q + .25, H + 4.6, r + .25], svetly, { spodek: true });
  s.kvadr([-q + .1, H + 4.6, -r + .1], [q - .1, H + 6, r - .1], vapenec, { zuz: .1 });
}

// ── Moai na Velikonočním ostrově ────────────────────────────
function moai(s, m) {
  const tuf = 0x8a7f6e, svetly = 0xa79b86, tma = 0x3d382f, skorie = 0x8b4434, cedic = 0x5d5850;
  const L = m.a - 6, v = 1.7, rada = 68, rng = generator('tongariki');
  // Dlouhá kamenná plošina s oblázkovou rampou do vnitrozemí
  s.povrch(1);
  s.kvadr([-L, -3, -5.2], [L, v, 2.4], cedic);
  s.povrch(0);
  s.ctyr([-L, 0, 9.5], [L, 0, 9.5], [L, v - .25, 2.4], [-L, v - .25, 2.4], 0x7d7668);
  for (const x of zn) { const a = [x * L, 0, 9.5], b = [x * L, v - .25, 2.4], c = [x * L, 0, 2.4]; x > 0 ? s.troj(a, c, b, 0x7d7668) : s.troj(a, b, c, 0x7d7668); }
  for (let i = 0; i < 150; i++) { const x = (rng() * 2 - 1) * L, t = rng(), r = .16 + .2 * rng(); s.koule([x, (1 - t) * (v - .3) + .03, 2.5 + 6.6 * t], [r * 1.2, r * .5, r], s.krat(0x827a6c, .8 + .4 * rng()), { n: 7 }); }
  const vysky = m.vysky, rozestup = rada / (vysky.length - 1);
  vysky.forEach((h, i) => s.posun([i * rozestup - rada / 2, v - .1, -1.4], (rng() - .5) * .08, () => {
    const c = s.smes(tuf, svetly, rng() * .8), hlava = h * .42, sirka = h * .36, hloubka = h * .22, telo = h - hlava;
    s.kvadr([-sirka * .62, -.1, -hloubka * .75], [sirka * .62, .45, hloubka * .75], cedic);
    const skvrny = generator('moai' + i), f = skvrny() * 6;
    const ton = (u, w) => s.krat(c, .9 + .16 * Math.sin(u * 23 + f) * Math.sin(w * 19 + f * 2));
    // Trup s břichem a rameny
    s.plocha((u, w) => {
      const a = 2 * PI * u, co = Math.cos(a), si = Math.sin(a), k = .9 + .13 * Math.sin(w * PI * .9) - .3 * plynule(.86, 1, w), bricho = .16 * Math.exp(-(((w - .32) / .22) ** 2));
      return [sirka / 2 * k * Math.sign(si) * Math.abs(si) ** .62, .4 + telo * w, hloubka / 2 * (k + (co > 0 ? bricho : 0)) * Math.sign(co) * Math.abs(co) ** .7];
    }, 24, 12, ton);
    // Paže přitisknuté k tělu, prsty pod břichem
    for (const x of zn) {
      s.tyc([x * sirka * .47, .4 + telo * .86, 0], [x * sirka * .49, .4 + telo * .3, hloubka * .12], h * .052, h * .044, c, { n: 8 });
      s.tyc([x * sirka * .48, .4 + telo * .3, hloubka * .15], [x * sirka * .1, .4 + telo * .17, hloubka * .5], h * .04, h * .026, c, { n: 8 });
    }
    // Hlava: vysoké čelo, hluboké oči ve stínu obočí, dlouhý nos a uši
    const y0 = .4 + telo * .93, W = sirka * .62, G = hloubka * .86;
    s.plocha((u, w) => {
      const a = 2 * PI * u, co = Math.cos(a), si = Math.sin(a), k = .86 + .14 * plynule(0, .22, w) - .1 * plynule(.7, 1, w) - .55 * plynule(.955, 1, w) ** 2;
      const vpred = co > 0 ? .1 * plynule(.2, .05, w) - .13 * plynule(.5, .57, w) * plynule(.72, .66, w) * plynule(.95, .5, Math.abs(si)) + .05 * plynule(.68, .74, w) : 0;
      return [W / 2 * k * Math.sign(si) * Math.abs(si) ** .6, y0 + hlava * w, G / 2 * (k + vpred * 2) * Math.sign(co) * Math.abs(co) ** .66];
    }, 28, 26, ton);
    const cely = G / 2;
    s.kvadr([-W * .46, y0 + hlava * .69, cely * .5], [W * .46, y0 + hlava * .77, cely * 1.16], c, { spodek: true, zuzZ: .05 });
    s.hranol([[-W * .13, cely * 1.36], [W * .13, cely * 1.36], [W * .1, cely * .6], [-W * .1, cely * .6]], y0 + hlava * .37, y0 + hlava * .71, c, { horni: [[-W * .07, cely * 1.12], [W * .07, cely * 1.12], [W * .07, cely * .6], [-W * .07, cely * .6]] });
    for (const x of zn) {
      s.koule([x * W * .27, y0 + hlava * .625, cely * .84], [W * .13, hlava * .034, .06 * h * .4], tma, { n: 10 });
      s.kvadr([x * W * .5 - .07 * W, y0 + hlava * .26, -cely * .2], [x * W * .5 + .07 * W, y0 + hlava * .74, cely * .16], c, { zuz: .02, spodek: true });
    }
    s.kvadr([-W * .23, y0 + hlava * .245, cely * .7], [W * .23, y0 + hlava * .285, cely * 1.13], c, { spodek: true });
    s.kvadr([-W * .21, y0 + hlava * .215, cely * .7], [W * .21, y0 + hlava * .24, cely * 1.03], tma);
    s.kvadr([-W * .21, y0 + hlava * .165, cely * .7], [W * .21, y0 + hlava * .212, cely * 1.1], c, { spodek: true });
    if (m.pukao?.includes(i)) {
      s.rotace([[W * .56, y0 + hlava], [W * .6, y0 + hlava + .4], [W * .56, y0 + hlava + h * .15], [W * .3, y0 + hlava + h * .16], [W * .28, y0 + hlava + h * .21], [0, y0 + hlava + h * .22]], skorie, { n: 18 });
    }
  }));
}

// ── Pokladnice v Petře ──────────────────────────────────────
function pokladnice(s) {
  const ruzova = 0xdda588, svetla = 0xecc2a6, stin = 0xb87f66, relief = 0xcd957a, tma = 0x3a2620, pruhy = [0xd2a084, 0xc28a6e, 0xe0b698, 0xb77c62, 0xd8a78b];
  const rng = generator('petra'), W = 13.2, H = 40.5;
  // Vrstvy pískovce se vlní, barva proto závisí hlavně na výšce.
  const vrstva = ([x, y, z]) => {
    const v = y * .42 + 1.3 * Math.sin(x * .09 + 1) + .8 * Math.sin((x + z) * .23) + .5 * Math.sin(y * 1.7 + x * .05), i = Math.floor(v), t = plynule(.55, 1, v - i);
    return s.smes(pruhy[((i % 5) + 5) % 5], pruhy[(((i + 1) % 5) + 5) % 5], t);
  };
  const hrbol = (x, y) => 1.5 * Math.sin(x * .21 + y * .13) + 1.1 * Math.sin(x * .47 - y * .29 + 2) + .6 * Math.sin(x * 1.1 + y * .8) + .35 * Math.sin(y * 2.1 + x * .3);
  const vrsek = x => 53 + 4 * Math.sin(x * .07 + 1) + 2.2 * Math.sin(x * .19) + 1.2 * Math.sin(x * .53);
  // Líc skály kolem vytesaného výklenku, nahoře se zaobluje dozadu.
  const lic = (x, y) => 2.6 + hrbol(x, y) * Math.min(1, Math.max(0, Math.abs(x) - W) / 3 + Math.max(0, y - H) / 3) -
    9 * ((y + 3) / (vrsek(x) + 3)) ** 6 - 14 * plynule(30, 46, Math.abs(x));
  const kus = (x0, x1, y0, nu, nv) => s.plocha((u, w) => {
    const x = x0 + (x1 - x0) * u, y = y0 + (vrsek(x) - y0) * w;
    return [x, y, lic(x, y)];
  }, nu, nv, (u, w, q) => vrstva(q));
  // Boky mají ve výšce stropu výklenku vodorovnou hranu, aby na sebe díly navázaly.
  for (const [x0, x1] of [[-46, -W], [W, 46]]) {
    s.plocha((u, w) => { const x = x0 + (x1 - x0) * u, y = -3 + (H + 3) * w; return [x, y, lic(x, y)]; }, 30, 28, (u, w, q) => vrstva(q));
    kus(x0, x1, H, 30, 10);
  }
  kus(-W, W, H, 22, 10);
  // Hřbet skály, aby stála i při pohledu shora
  for (const [x0, x1, nu] of [[-46, -W, 30], [-W, W, 22], [W, 46, 30]]) s.plocha((u, w) => {
    const x = x0 + (x1 - x0) * u;
    return [x, vrsek(x) - 14 * w ** 2 - w * Math.sin(x * .4 + w * 9), -6.4 + hrbol(x, vrsek(x)) - 14 * plynule(30, 46, Math.abs(x)) - 40 * w];
  }, nu, 8, (u, w, q) => vrstva(q));
  for (const x of zn) s.plocha((u, w) => [x * 46, -3 + (vrsek(x * 46) + 3) * w - 6 * u, -11.4 + hrbol(x * 46, w * 50) * (1 - u) - 38 * u], 8, 12, (u, w, q) => vrstva(q), { obrat: x < 0 });
  // Vytesané boky a strop výklenku
  const Z = -6.2;
  for (const x of zn) s.plocha((u, w) => { const y = -3 + (H + 3) * w; return [x * W, y, Z + (lic(W, y) - Z) * u]; }, 4, 28, (u, w, q) => s.krat(vrstva(q), .93), { obrat: x < 0 });
  s.plocha((u, w) => { const x = W * (2 * u - 1); return [x, H, Z + (lic(x, H) - Z) * w]; }, 22, 2, stin);
  s.kvadr([-W, -2, Z], [W, .35, 1.6], svetla);
  s.kvadr([-5.6, .35, .4], [5.6, .75, 2.6], svetla);
  s.kvadr([-5, -2, 2], [5, .4, 3.8], svetla);
  const sloup = (x, z, y0, y1, r, plny = true) => {
    const h = y1 - y0, hl = Math.min(1.9, h * .15);
    s.rotace([[r * 1.35, y0], [r * 1.35, y0 + .25], [r * 1.12, y0 + .5], [r, y0 + .65], [r * .87, y1 - hl]], ruzova, { x, z, n: 18 });
    // Korintská hlavice s listy
    s.rotace([[r * .9, y1 - hl], [r * 1.12, y1 - hl * .72], [r * .98, y1 - hl * .68], [r * 1.3, y1 - hl * .32], [r * 1.12, y1 - hl * .28], [r * 1.5, y1 - .22]], svetla, { x, z, n: 18, vlna: u => 1 + .07 * Math.cos(9 * u) });
    s.kvadr([x - r * 1.5, y1 - .24, z - r * 1.5], [x + r * 1.5, y1, z + r * 1.5], svetla, { spodek: true });
    if (!plny) s.kvadr([x - r * .95, y0, Z], [x + r * .95, y1, z], ruzova);
  };
  // Římsa: tři vystupující pásy, dolní s výzdobou
  const rimsa = (x0, x1, y0, y1, zz) => {
    const h = y1 - y0;
    s.kvadr([x0, y0, Z], [x1, y0 + h * .36, zz], ruzova, { spodek: true });
    s.kvadr([x0, y0 + h * .36, Z], [x1, y0 + h * .74, zz - .12], svetla);
    for (let x = x0 + .7; x < x1 - .4; x += 1.05) s.koule([x, y0 + h * .55, zz - .1], [.3, h * .13, .14], stin, { n: 8 });
    s.kvadr([x0 - .2, y0 + h * .74, Z], [x1 + .2, y0 + h * .86, zz + .3], svetla, { spodek: true });
    s.kvadr([x0 - .4, y0 + h * .86, Z], [x1 + .4, y1, zz + .55], ruzova, { spodek: true });
  };
  const stit = (x0, x1, xv, y0, yv, zz) => {
    const A = [x0, y0], B = [x1, y0], C = [xv, yv];
    s.troj([...A, zz - .5], [...B, zz - .5], [...C, zz - .5], svetla);
    for (const [p, q] of [[A, C], [C, B]]) if (Math.abs(q[0] - p[0]) > .1) {
      const t = .55;
      s.ctyr([p[0], p[1], zz], [q[0], q[1], zz], [q[0], q[1] + t, zz], [p[0], p[1] + t, zz], ruzova);
      s.ctyr([p[0], p[1] + t, zz], [q[0], q[1] + t, zz], [q[0], q[1] + t, Z], [p[0], p[1] + t, Z], ruzova);
      s.ctyr([p[0], p[1], zz - .5], [q[0], q[1], zz - .5], [q[0], q[1], zz], [p[0], p[1], zz], stin);
    }
  };
  // Dolní patro: šest sloupů, za prostředními je předsíň s vchodem
  const y0 = .75, y1 = 13.2, R = .78;
  for (const x of [-2.05, 2.05, -5.7, 5.7]) sloup(x, .2, y0, y1, R);
  for (const x of [-10.8, 10.8]) sloup(x, -2.4, y0 - .4, y1, R, false);
  for (const x of zn) {
    const a = Math.min(x * 6.6, x * W), b = Math.max(x * 6.6, x * W);
    s.kvadr([a, .3, Z], [b, y1, -3.1], ruzova);
    // Zvětralé reliéfy jezdců
    s.koule([x * 8.3, 6.6, -3.1], [.95, 1.6, .3], relief, { n: 12 }); s.koule([x * 8.6, 4.7, -3.1], [1.7, .9, .32], relief, { n: 12 });
    s.koule([x * 8.1, 8.5, -3.1], [.42, .55, .3], relief, { n: 10 }); s.koule([x * 10, 5.9, -3.1], [.5, .9, .28], relief, { n: 10 });
    for (const q of [7.4, 9.7]) s.koule([x * q, 3, -3.1], [.3, 1.5, .26], relief, { n: 8 });
    s.kvadr([Math.min(x * 5, x * 6.6), .3, Z], [Math.max(x * 5, x * 6.6), y1, -.5], ruzova);
  }
  s.kvadr([-5.1, .3, Z - .4], [5.1, y1, Z + .02], ruzova);
  s.kvadr([-2.3, .7, Z], [2.3, 9.4, Z + .25], svetla);
  s.kvadr([-1.75, .7, Z + .1], [1.75, 8.6, Z + .3], tma);
  s.ctyr([-5.1, y1 - .05, Z], [5.1, y1 - .05, Z], [5.1, y1 - .05, -.5], [-5.1, y1 - .05, -.5], stin);
  rimsa(-W + .1, W - .1, y1, 15.5, -1.9);
  rimsa(-6.9, 6.9, y1, 15.5, 1.1);
  stit(-7.3, 7.3, 0, 15.5, 18.9, 1.5);
  // Horní patro: kruhový pavilon mezi dvěma polovinami rozlomeného štítu
  s.kvadr([-W + .1, 15.5, Z], [W - .1, 19.2, -2.4], ruzova);
  s.kvadr([-W, 19, Z - .4], [W, H + .3, Z + .4], s.krat(ruzova, .9));
  const u0 = 19.2, u1 = 28.4;
  for (const x of zn) {
    const a = Math.min(x * 6, x * (W - .3)), b = Math.max(x * 6, x * (W - .3));
    s.kvadr([a, u0, Z], [b, u1, -3.8], ruzova);
    for (const q of [6.8, 11.9]) sloup(x * q, -3.2, u0, u1, .6, false);
    s.koule([x * 9.35, u0 + 3.4, -3.8], [.8, 2.3, .34], relief, { n: 12 }); s.koule([x * 9.35, u0 + 6.2, -3.8], [.4, .55, .32], relief, { n: 10 });
    rimsa(a, b, u1, 30.5, -2.5);
    if (x < 0) stit(-W, -5.6, -5.6, 30.5, 34.4, -2.1); else stit(5.6, W, 5.6, 30.5, 34.4, -2.1);
    s.kvadr([Math.min(x * 5.6, x * 7), 30.5, Z], [Math.max(x * 5.6, x * 7), 34.6, -2.6], ruzova);
  }
  const tz = -3.1, tr = 2.7;
  s.rotace([[tr + .5, u0 - .3], [tr + .5, u0 + .5], [tr - .3, u0 + .5], [tr - .3, u1]], ruzova, { z: tz, n: 32 });
  for (const k of [-1.35, -.48, .48, 1.35]) sloup((tr + .05) * Math.sin(k), tz + (tr + .05) * Math.cos(k), u0 + .4, u1, .5);
  s.koule([0, u0 + 4, tz + tr - .35], [.75, 2.6, .38], relief, { n: 14 }); s.koule([0, u0 + 7.1, tz + tr - .3], [.42, .56, .36], relief, { n: 10 });
  s.rotace([[tr + .1, u1], [tr + .55, u1], [tr + .5, u1 + .9], [tr + .75, u1 + 1.5], [tr + 1, u1 + 1.6], [tr + 1, u1 + 2.1]], svetla, { z: tz, n: 36 });
  s.rotace([[tr + 1, u1 + 2.1], [2.2, 32.6], [.95, 34.6], [.75, 35.2]], ruzova, { z: tz, n: 36 });
  s.rotace([[.75, 35.2], [1.15, 35.7], [1.15, 36], [.4, 36.1], [.45, 36.5], [1.25, 37.6], [1.3, 38.3], [.7, 39], [.35, 39.4], [.2, 39.9]], svetla, { z: tz, n: 20 });
  // Suť a písek u paty skály
  for (let i = 0; i < 46; i++) {
    const x = (rng() < .5 ? -1 : 1) * (14 + 30 * rng()), r = .3 + 1.1 * rng() ** 2;
    s.koule([x, r * .15, 4.5 + 5 * rng() - 14 * plynule(30, 46, Math.abs(x))], [r * 1.3, r * .8, r], s.krat(ruzova, .8 + .25 * rng()), { n: 7 });
  }
}

// ── Velká čínská zeď ────────────────────────────────────────
// Trasu, výšku ochozu a věže spočítá pamatky.js podle terénu ve výřezu.
function velkaZed(s, m) {
  const kamen = 0xa59b8a, spodni = 0x8d8577, dlazba = 0xb0a796, cihla = 0x9b9386, tma = 0x37332e, taska = 0x6a6a68;
  const S = 2.3, T0 = .48, rng = generator('zed');
  const uVeze = (x, z, r) => m.veze.some(v => Math.hypot(v[0] - x, v[2] - z) < r);
  for (const usek of m.useky) {
    const N = usek.length;
    if (N < 2) continue;
    const smer = usek.map((b, i) => { const p = usek[Math.max(0, i - 1)], q = usek[Math.min(N - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; return [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; });
    // Bod řezu: k metrů vpravo od osy, výška nad ochozem
    const B = (i, k, y) => [usek[i][0] - smer[i][1] * k, y, usek[i][2] + smer[i][0] * k];
    for (let i = 0; i < N - 1; i++) {
      const y0 = usek[i][1], y1 = usek[i + 1][1], c = s.krat(kamen, .93 + .12 * rng());
      if (uVeze((usek[i][0] + usek[i + 1][0]) / 2, (usek[i][2] + usek[i + 1][2]) / 2, 3.2)) continue;
      const strmy = Math.abs(y1 - y0) / Math.hypot(usek[i + 1][0] - usek[i][0], usek[i + 1][2] - usek[i][2]) > .22;
      s.povrch(strmy ? 3 : 0);
      s.ctyr(B(i, -S, y0), B(i, S, y0), B(i + 1, S, y1), B(i + 1, -S, y1), dlazba);
      s.povrch(1);
      for (const k of zn) {
        const venek = k * (S + T0), pata = k * (S + T0 + .75), d0 = usek[i][k < 0 ? 3 : 4] - 1.5, d1 = usek[i + 1][k < 0 ? 3 : 4] - 1.5, P = .95;
        const L = (a, b, c2, d, barva) => (k > 0 ? s.ctyr(a, b, c2, d, barva) : s.ctyr(d, c2, b, a, barva));
        // Vnější líc se dole rozšiřuje, dolní třetina je ze žulových kvádrů.
        const z0 = d0 + (y0 - d0) * .4, z1 = d1 + (y1 - d1) * .4, stredni = k * (S + T0 + .45);
        L(B(i, pata, d0), B(i + 1, pata, d1), B(i + 1, stredni, z1), B(i, stredni, z0), spodni);
        L(B(i, stredni, z0), B(i + 1, stredni, z1), B(i + 1, venek, y1 + P), B(i, venek, y0 + P), c);
        L(B(i + 1, k * S, y1), B(i, k * S, y0), B(i, k * S, y0 + P), B(i + 1, k * S, y1 + P), c);
        L(B(i, venek, y0 + P), B(i + 1, venek, y1 + P), B(i + 1, k * S, y1 + P), B(i, k * S, y0 + P), dlazba);
      }
    }
    // Cimbuří na obou stranách, jak je pro Mu-tchien-jü typické
    let zbytek = 0;
    for (let i = 0; i < N - 1; i++) {
      const [x0, y0, z0] = usek[i], [x1, y1, z1] = usek[i + 1], l = Math.hypot(x1 - x0, z1 - z0), uhel = Math.atan2(x1 - x0, z1 - z0);
      for (; zbytek < l; zbytek += 2.15) {
        const t = zbytek / l;
        if (uVeze(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 4.9)) continue;
        s.posun([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], uhel, () => {
          for (const k of zn) {
            const a = Math.min(k * S, k * (S + T0)), b = Math.max(k * S, k * (S + T0));
            s.kvadr([a, .7, -.62], [b, 1.78, .62], s.krat(cihla, .94 + .12 * rng()));
          }
        });
      }
      zbytek -= l;
    }
  }
  for (const [x, y, z, uhel, dno, patrova] of m.veze) s.posun([x, y, z], uhel, () => {
    const A = 5, D = 5.2, h = 5.6, strop = 3.7, tl = 1.1;
    s.povrch(1);
    s.kvadr([-A - .5, dno - y - 3, -D - .5], [A + .5, .02, D + .5], spodni, { zuz: .5 });
    s.kvadr([-A, strop, -D], [A, h, D], kamen, { spodek: true });
    // Uvnitř je síň se čtyřmi pilíři. Ve směru zdi vedou dveře, jinak klenutá okna.
    for (const k of zn) for (const q of zn) s.kvadr([k * 1.95 - .45, 0, q * 2 - .45], [k * 1.95 + .45, strop, q * 2 + .45], cihla);
    for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => {
      const w = i % 2 ? D : A, hr = i % 2 ? A : D, pole = 2 * w / 3;
      for (let j = 0; j < 3; j++) {
        const x0 = -w + pole * j, x1 = x0 + pole, brana = !(i % 2) && j === 1, y0 = brana ? 0 : 1.05;
        const otvor = { y0, y1: strop, sirka: brana ? 2.8 : 1.05, pata: brana ? 1.8 : 2.3, n: 8 };
        s.oblouk({ ...otvor, od: [x0, hr], po: [x1, hr], hloubka: tl, c: kamen, spaleta: cihla });
        s.oblouk({ ...otvor, od: [x1, hr - tl], po: [x0, hr - tl], hloubka: 0, c: cihla });
        if (y0) {
          s.ctyr([x0, 0, hr], [x1, 0, hr], [x1, y0, hr], [x0, y0, hr], kamen);
          s.ctyr([x1, 0, hr - tl], [x0, 0, hr - tl], [x0, y0, hr - tl], [x1, y0, hr - tl], cihla);
          s.ctyr([(x0 + x1) / 2 - .53, y0, hr], [(x0 + x1) / 2 + .53, y0, hr], [(x0 + x1) / 2 + .53, y0, hr - tl], [(x0 + x1) / 2 - .53, y0, hr - tl], cihla);
        }
        s.jenSrazka(() => {
          if (!brana) s.kvadr([x0, 0, hr - tl], [x1, strop, hr], kamen);
          else for (const k of zn) s.kvadr([Math.min(k * 1.4, k * pole / 2), 0, hr - tl], [Math.max(k * 1.4, k * pole / 2), strop, hr], kamen);
        });
      }
      s.povrch(0);
      s.kvadr([-w - .25, h - .45, hr], [w + .25, h, hr + .25], cihla, { spodek: true });
      // Co stojí nad průchodem, potřebuje spodní stěnu, jinak by hráče zastavilo i dole.
      s.kvadr([-w, h, hr - .45], [w, h + .8, hr], kamen, { spodek: true });
      for (let q = -w + .6; q < w; q += 1.86) s.kvadr([q - .55, h + .7, hr - .45], [q + .55, h + 1.6, hr], cihla, { spodek: true });
    });
    if (patrova) {
      // Strážní domek se sedlovou střechou
      s.kvadr([-2.6, h, -1.9], [2.6, h + 2.7, 1.9], cihla, { spodek: true });
      s.kvadr([-.6, h, 1.85], [.6, h + 2, 1.95], tma, { spodek: true });
      const y1 = h + 2.6, yh = h + 4.5;
      s.jenVidet(() => { for (const k of zn) {
        const q = [[-3.3, y1, k * 2.7], [3.3, y1, k * 2.7], [3.1, yh, 0], [-3.1, yh, 0]];
        k > 0 ? s.ctyr(...q, taska) : s.ctyr(q[1], q[0], q[3], q[2], taska);
        const r = [[k * 2.6, y1, 1.9], [k * 2.6, y1, -1.9], [k * 2.6, yh - .1, 0]];
        k > 0 ? s.troj(...r, cihla) : s.troj(r[1], r[0], r[2], cihla);
      } });
      s.kvadr([-3.3, yh - .12, -.18], [3.3, yh + .22, .18], taska, { spodek: true });
    }
  });
}

// ── Pyramida v Louvru ───────────────────────────────────────
function louvre(s, m) {
  const sklo = 0x6d8ea1, obloha = 0xbdd3de, ocel = 0xd8dcdc, zula = 0x98938a, tma = 0x34424a;
  // Tabule jsou kosočtverce, jen dole vyjdou trojúhelníky. Odlesk oblohy sílí nahoru.
  const jehlan = (r, h, n, lista) => {
    const rng = generator('louvre/' + r), L = Math.hypot(r, h), N = [0, r / L, h / L];
    const B = (i, j, o = 0) => [-r + (2 * i + j) * r / n, j * h / n + o * N[1], r - j * r / n + o * N[2]];
    const odstin = j => s.smes(sklo, obloha, .12 + .6 * j / n + .28 * rng());
    const pas = (a, b) => {
      const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), w = lista / l;
      const p = [(d[1] * N[2] - d[2] * N[1]) * w, (d[2] * N[0] - d[0] * N[2]) * w, (d[0] * N[1] - d[1] * N[0]) * w];
      const bod = (q, k) => q.map((v, o) => v + k * p[o]);
      s.ctyr(bod(a, -1), bod(a, 1), bod(b, 1), bod(b, -1), ocel);
    };
    for (let k = 0; k < 4; k++) s.posun([0, 0, 0], k * PI / 2, () => {
      for (let i = 0; i < n; i++) s.troj(B(i, 0), B(i + 1, 0), B(i, 1), odstin(0));
      for (let j = 0; j < n - 1; j++) for (let i = 1; i < n - j; i++) s.ctyr(B(i, j), B(i, j + 1), B(i - 1, j + 2), B(i - 1, j + 1), odstin(j + 1));
      s.jenVidet(() => {
        for (let i = 1; i < n; i++) { pas(B(i, 0, .05), B(i, n - i, .05)); pas(B(i, 0, .05), B(0, i, .05)); }
        s.tyc([-r, 0, r], [0, h, 0], lista * 1.9, lista * 1.5, ocel, { n: 6 });
      });
    });
  };
  const R = m.a - .4;
  s.kvadr([-m.a, -.6, -m.a], [m.a, .12, m.a], zula);
  s.posun([0, .1, 0], 0, () => jehlan(R, m.h - .1, 18, .075));
  // Vchod v průčelí k zahradám
  s.kvadr([-3.5, 0, R - 4], [3.5, 3.3, R + .3], sklo);
  s.kvadr([-3.8, 3.3, R - 4.2], [3.8, 3.6, R + .7], ocel, { spodek: true });
  s.jenVidet(() => {
    s.kvadr([-2.9, .1, R + .3], [2.9, 2.8, R + .36], tma);
    for (const x of [-2.9, -1.45, 0, 1.45, 2.9]) s.kvadr([x - .07, .1, R + .3], [x + .07, 3.3, R + .44], ocel);
  });
  for (const [x, z] of m.mensi) s.posun([x, -.15, z], PI / 4, () => {
    s.kvadr([-4.4, -.5, -4.4], [4.4, .2, 4.4], zula);
    jehlan(4.1, 5, 5, .05);
  });
}

export const modely = { pokladnice, velkaZed, tadzMahal, koloseum, svoboda, opera, kristus, stonehenge, kukulkan, moai, louvre,
  campanile, bigben, sikmaVez, tokyoTower, taipei101, rozhledna, mosteckaVez, prasnaBrana, tanciciDum };

// Barvu nesou vrcholy. Zblízka se přidá zrno, spáry kvádrů nebo dlaždice.
export function postavModel(T, m, pocasiZeme = { value: new T.Vector4(0, 0, 99999, 0) }) {
  const s = stavebnice(T);
  modely[m.model](s, m);
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { pocasiZeme, mPata: { value: mesh.position.y } });
    shader.vertexShader = 'varying vec3 mKde, mSmer; varying float mKamen; attribute float kamen;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n mKde=position; mSmer=normal; mKamen=kamen;');
    shader.fragmentShader = `varying vec3 mKde, mSmer; varying float mKamen;
      uniform vec4 pocasiZeme; uniform float mPata;
      ${lezici('pocasiZeme')}
      float mNahoda(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float mSum(vec2 p) { vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
        return mix(mix(mNahoda(i),mNahoda(i+vec2(1.,0.)),f.x),mix(mNahoda(i+vec2(0.,1.)),mNahoda(i+1.),f.x),f.y); }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 mn=abs(normalize(mSmer));
      vec2 mp=mn.y>.7 ? mKde.xz : vec2(mn.x>mn.z ? mKde.z : mKde.x,mKde.y);
      float mBod=max(fwidth(mp.x),fwidth(mp.y));
      float mZrno=mSum(mp*.35)*.5+mSum(mp*1.7)*.3+mSum(mp*7.)*.2*(1.-smoothstep(.03,.12,mBod));
      diffuseColor.rgb*=.9+.2*mZrno;
      if(mKamen>.5 && mKamen<1.5 && mn.y<.7) {
        float rada=floor(mp.y/.92), kus=mp.x/1.7+mod(rada,2.)*.5+.3*mNahoda(vec2(rada,3.));
        vec2 k=abs(vec2(fract(kus),fract(mp.y/.92))-.5);
        float spara=max(smoothstep(.47,.495,k.x),smoothstep(.455,.49,k.y));
        float blizko=1.-smoothstep(.05,.3,mBod);
        diffuseColor.rgb*=1.+blizko*(.13*(mNahoda(vec2(floor(kus),rada))-.5)-.2*spara);
      } else if(mKamen>2.5) {
        float schod=fract(mKde.y/.26), blizko=1.-smoothstep(.06,.4,fwidth(mKde.y)/.26);
        diffuseColor.rgb*=1.-blizko*.34*smoothstep(.62,.95,schod);
      } else if(mKamen>1.5) {
        vec2 d=mat2(.7071,-.7071,.7071,.7071)*vec2(mKde.z,mKde.y*1.25), k=abs(fract(d/1.25)-.5);
        diffuseColor.rgb*=1.-.1*(1.-smoothstep(.05,.45,mBod))*max(smoothstep(.45,.49,k.x),smoothstep(.45,.49,k.y));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(mZrno),max(pocasiZeme.y,leziSneh(mPata+mKde.y))*smoothstep(.42,.8,normalize(mSmer).y));`);
  };
  material.customProgramCacheKey = () => 'pamatka';
  const mesh = new T.Mesh(s.hotovo(), material);
  mesh.userData.trojuhelniku = s.pocet();
  mesh.userData.srazky = srazkyModelu(Float32Array.from(s.pevne));
  return mesh;
}
