// Chrámy a svatyně podle víry a země. Půdorys je z mapy, tvar a barvy jsou odhad podle místních zvyklostí.
// Každý model má průčelí na +z, šířku `w` podél x, hloubku `l` podél z a zem ve výšce 0.
import { P, zn, prohnuta, sedlova, stan, kopule, hrotice, sloup, schody } from './svatyne-strechy.js?v=12371438';
import { omez } from './prostor.js?v=12371438';

const PI = Math.PI;
const vyber = (a, los) => a[Math.min(a.length - 1, Math.floor(los * a.length))];
const kamen = 0xa39d92, zlata = 0xcf9b35, tma = 0x2b2522;

// Stěny mezi sloupky. Prostřední pole průčelí jsou dveře, ostatní výplň.
// U brány s cestou skrz zůstane prostřední pole vpředu i vzadu volné, vrátí se šířka průchodu.
function stenySini(s, { A, B, y0, y1, sloupky, vypln, dvere, tram, r = .12, roztec = 2.3, vzadu = vypln, jemne, pruchod = false }) {
  let volno = 0;
  const stran = [[0, A, B, 1], [PI, A, B, 0], [PI / 2, B, A, 0], [-PI / 2, B, A, 0]];
  for (const [u, X, Z, celo] of stran) s.posun([0, 0, 0], u, () => {
    const n = Math.max(1, Math.round(2 * X / roztec)), d = 2 * X / n, z = Z - r * .5;
    for (let i = 0; i < n; i++) {
      const a = -X + i * d, b = a + d, stred = Math.abs(i + .5 - n / 2) < Math.max(1, n * .34), je = celo ? stred || n < 4 : false;
      const skrz = pruchod && X === A && Z === B && (u === 0 || u === PI) && Math.abs(i + .5 - n / 2) < Math.max(.51, n * .2);
      if (skrz) volno = Math.max(volno, Math.abs(a), Math.abs(b));
      else if (je) {
        const pul = y0 + (y1 - y0) * .3;
        s.povrch(P.prkna); s.ctyr([a, y0, z], [b, y0, z], [b, pul, z], [a, pul, z], dvere);
        s.povrch(P.dvere); s.ctyr([a, pul, z], [b, pul, z], [b, y1, z], [a, y1, z], dvere); s.povrch(P.hladky);
      } else {
        const v = celo ? vypln : vzadu, sokl = y0 + (y1 - y0) * .28;
        s.ctyr([a, sokl, z], [b, sokl, z], [b, y1, z], [a, y1, z], v);
        s.povrch(P.prkna); s.ctyr([a, y0, z], [b, y0, z], [b, sokl, z], [a, sokl, z], sloupky); s.povrch(P.hladky);
        if (celo || !((i + 1) % 2) && jemne) {
          const m = d * .24, h0 = sokl + (y1 - sokl) * .12, h1 = y1 - (y1 - y0) * .2;
          s.povrch(P.dvere); s.ctyr([a + m, h0, z + .03], [b - m, h0, z + .03], [b - m, h1, z + .03], [a + m, h1, z + .03], dvere); s.povrch(P.hladky);
        }
      }
      if (jemne || !i) sloup(s, a, Z - r * .3, y0, y1, r, sloupky);
    }
    // Vodorovné trámy
    s.kvadr([-X - r, y1 - .34, Z - r], [X + r, y1, Z + r * .9], tram);
    if (jemne && !(pruchod && X === A && Z === B)) s.kvadr([-X, y0 + (y1 - y0) * .28 - .06, Z - r], [X, y0 + (y1 - y0) * .28 + .06, Z + r * .5], sloupky);
  });
  return volno;
}

// ── Východní Asie: síň na podnoži s prohnutou střechou ─────────────────────
const taskaJP = [0x6d7278, 0x62686e, 0x797d7f, 0x6d756f];
const slohy = {
  japonsko: { taska: taskaJP, sloupky: [0x3b2b20, 0x4d382a, 0x2f2620], vypln: 0xe8e2d5, dvere: 0x5a4330, tram: 0x35281f, stit: 0xe3dccd, hreben: 0x686d72,
    sklon: .74, prohyb: .34, zved: .028, konce: 0, valba: .45, presah: .13, zed: [1.75, .15, 2.45, 6.2], podnoz: [.3, .035, .35, 1.4] },
  cina: { taska: [0xb38d4a, 0x587a60, 0x7a7d7a, 0x73776f, 0x6e726f], sloupky: [0x86352a, 0x7a2f25], vypln: 0x94473a, dvere: 0x6a2e24, tram: 0x3f6e70, stit: 0x8a4335, hreben: 0x64805e,
    sklon: .7, prohyb: .46, zved: .06, konce: .35, valba: .5, presah: .13, zed: [2, .17, 2.8, 7], podnoz: [.35, .05, .5, 2] },
  minnan: { taska: [0xb06a45, 0xa66040, 0xb88a4a], sloupky: [0x8a352a, 0x943d30], vypln: 0xa35240, dvere: 0x7a3026, tram: 0x3f7a76, stit: 0xa05040, hreben: 0x55856c,
    sklon: .6, prohyb: .5, zved: .05, konce: 1, valba: 0, presah: .1, zed: [2.1, .16, 2.9, 6.5], podnoz: [.25, .04, .35, 1.3] },
  vietnam: { taska: [0x8f4f37, 0x7d4531, 0xa05a3a], sloupky: [0x5a2f20, 0x6d3222], vypln: 0xdfae4c, dvere: 0x6a2f20, tram: 0x8a3a24, stit: 0xd9a443, hreben: 0xa87a56,
    sklon: .78, prohyb: .4, zved: .045, konce: .55, valba: 0, presah: .11, zed: [1.8, .1, 2.4, 4.6], podnoz: [.25, .03, .35, 1.1] },
  korea: { taska: [0x6f7375, 0x787b7b, 0x666b6e], sloupky: [0x86422f, 0x8f4a36], vypln: 0xd8c59b, dvere: 0x5d7d62, tram: 0x2e8270, stit: 0xcfc3a8, hreben: 0x63676a,
    sklon: .72, prohyb: .42, zved: .055, konce: .2, valba: .5, presah: .16, zed: [1.9, .14, 2.5, 5.8], podnoz: [.5, .05, .7, 1.8] },
  // Kérala a Srí Lanka mají strmé taškové střechy bez prohnutí.
  kerala: { taska: [0xa5533a, 0x94482f, 0xb06544], sloupky: [0x5f3d28, 0x6d4a30], vypln: 0xe7dcc6, dvere: 0x5a3622, tram: 0x5f3d28, stit: 0x6a4428, hreben: 0x8a4630,
    sklon: .95, prohyb: .04, zved: 0, konce: 0, valba: .62, presah: .15, zed: [1.8, .11, 2.3, 4.4], podnoz: [.4, .03, .5, 1.1] },
  cejlon: { taska: [0xa85c40, 0x9a5038, 0xb46a48], sloupky: [0xf0ece2, 0xe9e2d2], vypln: 0xf2eee5, dvere: 0x6a3f28, tram: 0xe3d2a8, stit: 0xefe8d8, hreben: 0x94482f,
    sklon: .8, prohyb: .1, zved: 0, konce: 0, valba: .7, presah: .12, zed: [2, .14, 2.5, 5.2], podnoz: [.4, .04, .5, 1.3] },
};

function sin(s, q, t, { w = q.w, l = q.l, z = 0, celni = true, dvojita = false, vRade = false } = {}) {
  const m = Math.min(w, l), { jemne, los } = q, mez = ([a, k, lo, hi]) => omez(a + k * m, lo, hi);
  // Brána nemá schody, průchodem se jde po zemi. Obří síň potřebuje i vyšší stěny.
  const presah = omez(t.presah * m, .5, 2.4), pod = q.brana || q.otevrena ? .12 : mez(t.podnoz), sklon = t.sklon * m / 2 * omez(1.06 - m * .006, .78, 1.05);
  // Změřená výška z mapy upraví stěny i střechu ve stejném poměru.
  const zed = mez(t.zed) + .13 * Math.max(0, m - 34), odhad = pod + zed + sklon + (dvojita ? .42 * zed + .22 * sklon - .1 : 0), f = q.znama && z === 0 && !vRade ? omez(q.znama / odhad, .75, 1.6) : 1;
  const hz = Math.max(zed * f, q.svetla ? q.svetla + .2 : 0), a = w / 2, b = l / 2, A = a - presah, B = b - presah;
  const sloupky = vyber(t.sloupky, q.los2), taska = q.taska ?? vyber(t.taska, los), y1 = pod + hz;
  s.posun([0, 0, z], 0, () => {
    const volno = q.otevrena ? sloupovi(s, { A, B, y0: pod, y1, sloupky, tram: t.tram, r: .13, jemne }) : stenySini(s, { A, B, y0: pod, y1, sloupky, vypln: q.zed ?? t.vypln, dvere: t.dvere, tram: t.tram, r: omez(.07 + m * .009, .09, .3), roztec: omez(1.7 + m * .07, 1.8, 3.6), jemne, pruchod: q.volna });
    s.povrch(P.kvadry);
    if (volno) for (const k of zn) s.kvadr([Math.min(k * volno, k * (A + presah * .55)), -q.dolu, -B - presah * .55], [Math.max(k * volno, k * (A + presah * .55)), pod, B + presah * .55], kamen);
    else s.kvadr([-A - presah * .55, -q.dolu, -B - presah * .55], [A + presah * .55, pod, B + presah * .55], kamen);
    s.povrch(P.hladky);
    if (volno) {
      for (const k of zn) s.kvadr([Math.min(k * volno, k * (volno + .16)), 0, -B], [Math.max(k * volno, k * (volno + .16)), y1, B], sloupky);
      s.kvadr([-volno, y1 - .3, -B], [volno, y1 - .05, B], t.tram);
    }
    if (celni && !q.brana && !q.otevrena) schody(s, { z: B + presah * .55, w: omez(w * .28, 1.4, 6), y: pod, hl: .28, barva: kamen, n: jemne ? undefined : 1 });
    // Přední řada volných sloupů nese okap
    if (presah > .8 && jemne && !q.otevrena) {
      const n = Math.max(2, Math.round(2 * A / 3.2));
      for (let i = 0; i <= n; i++) sloup(s, -A + 2 * A * i / n, B + presah * .42, pod, y1 + .05, omez(.06 + m * .007, .08, .24), sloupky, kamen);
    }
    const strecha = (a, b, y, h, extra = {}) => {
      const [X, Z, u] = vRade || a >= b * .98 ? [a, b, 0] : [b, a, PI / 2], valba = t.valba;
      s.posun([0, 0, 0], u, () => prohnuta(s, { a: X, b: Z, r: valba ? Math.max(.22 * X, X - valba * Z) : X, y, h, stit: valba, zved: omez(t.zved * m + .12, .12, 1.4), prohyb: t.prohyb, presah,
        tl: omez(.12 + m * .006, .14, .32), barva: taska, podhled: sloupky, celo: t.stit, hreben: q.taska ?? (t.konce > .9 ? t.hreben : taska), konce: omez(t.konce * (.35 + m * .04), 0, 1.7), jemne, ...extra }));
    };
    const h = sklon * f;
    // Čtvercová kaple má stanovou střechu s hrotem.
    if (!vRade && Math.abs(w / l - 1) < .13 && m < 11 && t.valba) {
      stan(s, { a, b, y: y1, h: h * 1.02, prohyb: t.prohyb, barva: taska, okraj: taska, podhled: sloupky, presah, zved: omez(t.zved * m + .12, .12, 1.2), jemne });
      hrotice(s, 0, y1 + h * 1.02, 0, omez(.12 * m, .5, 1.3), 0x6f8a78, false, jemne);
    } else if (dvojita) {
      // Dvojitý okap: nižší plášť kolem dokola a nad ním užší horní síň.
      const k = .72, hs = h * .42;
      stan(s, { a, b, y: y1, h: hs, vrch: k, prohyb: .3, barva: taska, okraj: taska, podhled: sloupky, presah, zved: omez(t.zved * m, .2, 1.2), jemne });
      const A2 = a * k - presah * .6, B2 = b * k - presah * .6, y2 = y1 + hs - .1, hh = hz * .42;
      s.kvadr([-A2, y2 - .4, -B2], [A2, y2 + hh, B2], q.zed ?? t.vypln);
      s.kvadr([-A2 - .06, y2 + hh * .42, -B2 - .06], [A2 + .06, y2 + hh, B2 + .06], t.tram);
      strecha(a * k + presah * .25, b * k + presah * .25, y2 + hh, h * .8);
    } else strecha(a, b, y1, h);
  });
  return y1;
}

// Chodba kolem nádvoří bez stěn: dvě řady sloupů a trámy pod střechou
function sloupovi(s, { A, B, y0, y1, sloupky, tram, r, jemne }) {
  const podel = A >= B, L = podel ? A : B, W = podel ? B : A, n = Math.max(2, Math.round(2 * L / 3.4));
  s.posun([0, 0, 0], podel ? 0 : PI / 2, () => {
    for (const k of zn) {
      for (let i = 0; i <= n; i++) if (jemne || !(i % 2)) sloup(s, -L + 2 * L * i / n, k * (W - r), y0, y1, r, sloupky, kamen);
      s.kvadr([-L - r, y1 - .3, k * (W - r) - r], [L + r, y1, k * (W - r) + r], tram, { spodek: true });
    }
    if (jemne) for (let i = 0; i <= n; i++) { const x = -L + 2 * L * i / n; s.kvadr([x - .09, y1 - .26, -W], [x + .09, y1 - .06, W], sloupky, { spodek: true }); }
  });
  return 0;
}

// Úzký a hluboký dům mezi sousedy se rozdělí na několik síní za sebou.
function siniZaSebou(s, q, t, hloubka) {
  const n = Math.max(1, Math.round(q.l / hloubka)), d = q.l / n;
  for (let i = 0; i < n; i++) sin(s, q, t, { l: d * (n > 1 ? 1.02 : 1), z: q.l / 2 - d * (i + .5), celni: !i, dvojita: false, vRade: n > 1 });
}

const lucerna = (s, x, z, h, jemne) => {
  s.rotace([[h * .2, 0], [h * .2, h * .1], [h * .075, h * .14], [h * .075, h * .5], [h * .19, h * .56], [h * .19, h * .62]], kamen, { x, z, n: 6 });
  s.povrch(P.svetlo); s.kvadr([x - h * .1, h * .62, z - h * .1], [x + h * .1, h * .8, z + h * .1], 0xe9ddc0); s.povrch(P.hladky);
  s.rotace([[h * .27, h * .78], [h * .24, h * .84], [h * .05, h * .95], [h * .06, h], [0, h * 1.06]], kamen, { x, z, n: jemne ? 6 : 4 });
};
function kadidlo(s, z, m) {
  const r = omez(.05 * m, .35, .9);
  s.povrch(P.zlato);
  s.rotace([[r * .5, r * .35], [r, r * .8], [r * 1.05, r * 1.35], [r * .95, r * 1.4]], 0x6b5a3a, { z, n: 12 });
  for (let i = 0; i < 3; i++) { const u = i / 3 * 2 * PI + .5; s.tyc([Math.sin(u) * r * .8, 0, z + Math.cos(u) * r * .8], [Math.sin(u) * r * .62, r * .7, z + Math.cos(u) * r * .62], r * .12, r * .15, 0x6b5a3a, { n: 5, vicka: false }); }
  s.povrch(P.hladky);
}

export function japonsko(s, q) {
  const { w, l } = q, t = slohy.japonsko;
  sin(s, q, t, { dvojita: Math.min(w, l) > 24 && q.los2 > .4 || Math.min(w, l) > 32 });
  if (q.pred > 5 && w > 6) for (const k of zn) lucerna(s, k * Math.min(w * .32, 4.5), l / 2 + Math.min(q.pred - 1.5, 3.6), omez(1.4 + w * .04, 1.6, 2.6), q.jemne);
}
export function cina(s, q) {
  const t = q.minnan ? slohy.minnan : slohy.cina, m = Math.min(q.w, q.l);
  if (q.l > q.w * 1.7) siniZaSebou(s, q, t, omez(q.w * .95, 5, 14)); else sin(s, q, t, { dvojita: m > 13 && q.los2 > .35 });
  if (q.pred > 4 && q.jemne && !q.modlitebna) kadidlo(s, q.l / 2 + 2.4, m);
}
export function vietnam(s, q) {
  if (q.l > q.w * 1.45) siniZaSebou(s, q, slohy.vietnam, omez(q.w * .8, 4, 9)); else sin(s, q, slohy.vietnam);
}
export const kerala = (s, q) => sin(s, q, slohy.kerala, { dvojita: Math.min(q.w, q.l) > 9 });
export const cejlon = (s, q) => sin(s, q, slohy.cejlon, { dvojita: Math.min(q.w, q.l) > 9 });
export const korea = (s, q) => sin(s, q, slohy.korea, { dvojita: q.dvojita || Math.min(q.w, q.l) > 15 && q.los2 > .5 });

// Brána torii: dva sloupy mírně nakloněné k sobě, rovné břevno a nad ním prohnutý překlad.
export function torii(s, { z, w, h, barva, vrch, jemne = true }) {
  const r = h * .052, n = jemne ? 9 : 5, x = w / 2;
  for (const k of zn) {
    s.tyc([k * (x + h * .035), -.4, z], [k * x, h * .9, z], r * 1.08, r * .94, barva, { n, vicka: false });
    s.rotace([[r * 1.5, -.4], [r * 1.5, h * .05], [r * 1.12, h * .065]], vrch, { x: k * (x + h * .03), z, n });
  }
  s.kvadr([-x * 1.32, h * .69, z - r * .5], [x * 1.32, h * .765, z + r * .5], barva);
  s.kvadr([-r * .9, h * .76, z - r * .45], [r * .9, h * .89, z + r * .45], barva);
  const m = jemne ? 8 : 4, W = x * 1.56, y = u => h * (.885 + .055 * Math.abs(u) ** 2.6);
  for (let i = 0; i < m; i++) {
    const u0 = 2 * i / m - 1, u1 = 2 * (i + 1) / m - 1;
    for (const [d0, d1, g, c] of [[0, .055, r * 1, barva], [.055, .105, r * 1.35, vrch]]) {
      const p = (u, d, q) => [u * W * (1 + d * .35), y(u) + h * d, z + q * g];
      s.ctyr(p(u0, d0, 1), p(u1, d0, 1), p(u1, d1, 1), p(u0, d1, 1), c); s.ctyr(p(u1, d0, -1), p(u0, d0, -1), p(u0, d1, -1), p(u1, d1, -1), c);
      s.ctyr(p(u0, d1, 1), p(u1, d1, 1), p(u1, d1, -1), p(u0, d1, -1), c); s.ctyr(p(u0, d0, -1), p(u1, d0, -1), p(u1, d0, 1), p(u0, d0, 1), c);
      if (!i) s.ctyr(p(u0, d0, -1), p(u0, d0, 1), p(u0, d1, 1), p(u0, d1, -1), c);
      if (i === m - 1) s.ctyr(p(u1, d0, 1), p(u1, d0, -1), p(u1, d1, -1), p(u1, d1, 1), c);
    }
  }
}

// Bílé hradní zdi s řadou malých oken za svislou mříží
function bileZdi(s, A, B, y0, y1, bila, jemne, roztec = 3.4) {
  s.kvadr([-A, y0, -B], [A, y1, B], bila);
  if (y1 - y0 < 1.5) return;
  const v = omez((y1 - y0) * .3, .95, 1.5), r = v * .36;
  for (const [u, X, Z] of [[0, A, B], [PI, A, B], [PI / 2, B, A], [-PI / 2, B, A]]) s.posun([0, 0, 0], u, () => {
    const n = Math.max(1, Math.round(2 * X / roztec)), d = 2 * X / n, y = y0 + (y1 - y0) * .42;
    s.povrch(P.prkna);
    for (let i = 0; i < n; i++) if (X > 1.1 && (jemne || n < 9 || i % 2)) { const x = -X + (i + .5) * d; s.ctyr([x - r, y, Z + .03], [x + r, y, Z + .03], [x + r, y + v, Z + .03], [x - r, y + v, Z + .03], 0x4a443d); }
    s.povrch(P.hladky);
  });
}

// Hlavní hradní věž: šikmá kamenná podezdívka, zužující se bílá patra a zlaté ryby na hřebeni.
export function tensu(s, q) {
  const { w, l, patra, jemne, los, dolu } = q, taska = vyber(taskaJP, los), bila = 0xf3f0e8, h0 = patra[0].od, n = patra.length;
  const sikmo = y => .27 * h0 * Math.pow(omez(1 - y / h0, 0, 1.2), 1.7), radky = jemne ? [-dolu, .18 * h0, .42 * h0, .7 * h0, h0] : [-dolu, .4 * h0, h0];
  s.povrch(P.kvadry);
  for (let i = 1; i < radky.length; i++) {
    const y0 = radky[i - 1], y1 = radky[i], A0 = w / 2 + .12 + sikmo(y0), A1 = w / 2 + .12 + sikmo(y1), B0 = l / 2 + .12 + sikmo(y0), B1 = l / 2 + .12 + sikmo(y1);
    s.ctyr([-A0, y0, B0], [A0, y0, B0], [A1, y1, B1], [-A1, y1, B1], 0x9d978b); s.ctyr([A0, y0, -B0], [-A0, y0, -B0], [-A1, y1, -B1], [A1, y1, -B1], 0x9d978b);
    s.ctyr([A0, y0, B0], [A0, y0, -B0], [A1, y1, -B1], [A1, y1, B1], 0x9d978b); s.ctyr([-A0, y0, -B0], [-A0, y0, B0], [-A1, y1, B1], [-A1, y1, -B1], 0x9d978b);
  }
  s.ctyr([-w / 2 - .12, h0, l / 2 + .12], [w / 2 + .12, h0, l / 2 + .12], [w / 2 + .12, h0, -l / 2 - .12], [-w / 2 - .12, h0, -l / 2 - .12], 0x9d978b);
  s.povrch(P.hladky);
  patra.forEach(({ k, od, do: okap }, i) => {
    const A = w * k / 2, B = l * k / 2, presah = omez(.07 * Math.min(A, B) + .7, .9, 1.7), vyssi = patra[i + 1], a = A + presah, b = B + presah;
    bileZdi(s, A, B, od, okap, bila, jemne, 2.7);
    if (!vyssi) {
      const [X, Z, u] = a >= b ? [a, b, 0] : [b, a, PI / 2], h = .72 * Z;
      s.posun([0, 0, 0], u, () => {
        prohnuta(s, { a: X, b: Z, r: Math.max(.45 * X, X - .5 * Z), y: okap, h, stit: .52, zved: .05 * Z, prohyb: .3, presah, tl: .25, barva: taska, podhled: bila, celo: bila, hreben: taska, konce: 0, jemne });
        s.povrch(P.zlato);
        for (const k of zn) s.tyc([k * Math.max(.45 * X, X - .5 * Z) * .94, okap + h, 0], [k * Math.max(.45 * X, X - .5 * Z) * 1.02, okap + h + .16 * Z, 0], .05 * Z, .02 * Z, zlata, { n: 5 });
        s.povrch(P.hladky);
      });
      return;
    }
    const A2 = w * vyssi.k / 2, B2 = l * vyssi.k / 2, vrch = Math.max(A2 / a, B2 / b) * .985, h = Math.max(.5, .6 * Math.min(a - A2, b - B2));
    stan(s, { a, b, y: okap, h, vrch, prohyb: .22, barva: taska, okraj: taska, podhled: bila, presah, zved: .035 * Math.min(a, b), jemne });
    // Trojúhelníkové štíty na střechách mezi patry, střídavě vpředu a po stranách
    const boky = i % 2 ? [[PI / 2, b, a, A2], [-PI / 2, b, a, A2]] : [[0, a, b, B2], [PI, a, b, B2]];
    for (const [u, sirka, ven, zed] of boky) s.posun([0, 0, 0], u, () => {
      const g = sirka * (i ? .3 : .38), hl = (ven - zed * .9) / 2;
      s.posun([0, 0, ven * .985 - hl], PI / 2, () => prohnuta(s, { a: hl, b: g, r: hl, y: okap + h * .12, h: Math.min(g * .78, (vyssi.do - okap) * .8), stit: 0, zved: 0, prohyb: .3, presah: .25, tl: .18, barva: taska, podhled: bila, celo: bila, hreben: taska, konce: 0, jemne }));
    });
  });
}

// Hradní věž jagura a chodby na hradbách: bílé zdi, malá okna s mříží a šedé tašky.
export function jagura(s, q) {
  const { w, l, jemne, los } = q, m = Math.min(w, l), a = w / 2, b = l / 2, { presah, zed, patro, plast, sklon } = miryJagury(w, l), taska = vyber(taskaJP, los), bila = 0xf0ede5;
  const zdi = (A, B, y0, y1) => bileZdi(s, A, B, y0, y1, bila, jemne);
  const strecha = (a, b, y, h) => {
    const [X, Z, u] = a >= b * .98 ? [a, b, 0] : [b, a, PI / 2], dlouha = X > 2.2 * Z;
    s.posun([0, 0, 0], u, () => prohnuta(s, { a: X, b: Z, r: dlouha ? X : Math.max(.25 * X, X - .55 * Z), y, h, stit: dlouha ? 0 : .55, zved: omez(.02 * m, .05, .3), prohyb: .24, presah, tl: .2, barva: taska, podhled: bila, celo: bila, hreben: taska, konce: 0, jemne }));
  };
  const A = a - presah, B = b - presah;
  s.povrch(P.kvadry); s.kvadr([-A - .2, -q.dolu, -B - .2], [A + .2, .4, B + .2], 0x8f897d); s.povrch(P.hladky);
  zdi(A, B, .4, zed);
  if (!patro) { strecha(a, b, zed, sklon * m); return; }
  const k = .74, A2 = a * k - presah * .5, B2 = b * k - presah * .5, y2 = zed + plast;
  stan(s, { a, b, y: zed, h: plast, vrch: k, prohyb: .24, barva: taska, okraj: taska, podhled: bila, presah, zved: omez(.02 * m, .05, .3), jemne });
  zdi(A2, B2, y2 - .3, y2 + patro);
  strecha(a * k + presah * .4, b * k + presah * .4, y2 + patro, sklon * m * k);
}
// Míry věže jagura sdílí model i výška pro chůzi po střeše. Chodba na hradbách má jediné patro.
export function miryJagury(w, l) {
  const m = Math.min(w, l), vez = m > 6.2 && Math.max(w, l) < 2.1 * m;
  return { presah: omez(.06 * m + .3, .4, 1), zed: .4 + omez(2.3 + .09 * m, 2.5, 4), patro: vez ? omez(1.6 + .08 * m, 2, 3.4) : 0, plast: vez ? .13 * m : 0, sklon: .31 };
}

// Šintoistická svatyně na nízké podnoži, střecha nad schody protažená dopředu.
export function sinto(s, q) {
  const { w, l, jemne, los } = q, m = Math.min(w, l), cervena = q.cervena, a = w / 2, b = l / 2;
  const drevo = cervena ? 0xc8412a : vyber([0x6b4a32, 0x7c5a3e, 0x54402f], q.los2), krytina = vyber([0x64706a, 0x6f9080, 0x6a5d50, 0x686d71], los);
  const presah = omez(.14 * m, .4, 1.6), pod = q.brana ? .12 : omez(.35 + .06 * m, .45, 1.5), hz = Math.max(omez(1.35 + .16 * m, 1.7, 4.6), q.svetla ? q.svetla + .2 : 0), A = a - presah, B = b - presah, y1 = pod + hz;
  const volno = stenySini(s, { A, B, y0: pod, y1, sloupky: drevo, vypln: 0xeee7d9, dvere: cervena ? 0xb04a33 : 0x6d5139, tram: drevo, r: omez(.06 + m * .01, .08, .22), roztec: 1.9, jemne, pruchod: q.volna });
  for (const k of volno ? zn : [0]) {
    const od = k ? Math.min(k * volno, k * A) : -A, po = k ? Math.max(k * volno, k * A) : A;
    s.povrch(P.kvadry); s.kvadr([od - .25, -q.dolu, -B - .25], [po + .25, pod * .55, B + .25], kamen); s.povrch(P.hladky);
    s.kvadr([od - .2, pod * .55, -B - .2], [po + .2, pod, B + .2], drevo);
    if (k) s.kvadr([k * volno - .08, 0, -B], [k * volno + .08, y1, B], drevo);
  }
  if (!q.brana) schody(s, { z: B + .2, w: omez(w * .36, .9, 4), y: pod, hl: .24, barva: drevo, n: jemne ? undefined : 1 });
  const h = b * .82, vrsek = y1 + h;
  prohnuta(s, { a, b, r: a, y: y1, h, stit: 0, zved: .05 + .01 * m, prohyb: .44, presah, tl: .2, barva: krytina, podhled: drevo, celo: cervena ? 0xeee7d9 : drevo, hreben: krytina, povrch: los > .5 && los < .75 ? P.dosky : P.tasky, jemne });
  if (jemne) {
    // Zkřížená prkna a polena na hřebeni
    const g = omez(.05 * m, .1, .3), d = h * .34;
    for (const k of zn) for (const u of zn) s.tyc([k * (a - presah * .5), vrsek - d * .25, u * d * .32], [k * (a - presah * .5), vrsek + d, -u * d * .45], g * .4, g * .32, drevo, { n: 4 });
    const n = Math.max(2, Math.round(a / .9));
    for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 * (a - presah) - (a - presah); s.tyc([x, vrsek + g * 1.7, -g * 2.4], [x, vrsek + g * 1.7, g * 2.4], g * .5, g * .5, drevo, { n: 6 }); }
    // Slaměné lano nad vchodem
    s.tyc([-A * .5, y1 - .42, B + presah * .5], [A * .5, y1 - .42, B + presah * .5], .07, .07, 0xd8c48a, { n: 5 });
  }
  if (q.pred > 3.2) torii(s, { z: l / 2 + Math.min(q.pred - .8, omez(l * .7, 2.6, 9)), w: omez(w * .42, 1.5, 4.6), h: omez(1.9 + w * .16, 2.4, 5.4), barva: cervena || q.los2 < .35 ? 0xc9432b : 0xa7a298, vrch: cervena || q.los2 < .35 ? 0x2c2a2a : 0x99948a, jemne });
  if (q.pred > 6 && jemne) for (const k of zn) lucerna(s, k * omez(w * .4, 1.4, 4), l / 2 + 1.6, 1.7, jemne);
}

// ── Jihovýchodní Asie: vat se strmými střechami nad sebou ──────────────────
const vaty = {
  THA: { pole: [0xc7602a, 0xbf5a28, 0x2f6d4c, 0xa8402a], lem: [0x2f6b4a, 0x2f6b4a, 0xc9742c, 0x2f6b4a], stit: 0xb9852f, sklon: 1.5, patra: 3 },
  LAO: { pole: [0x9a4a32, 0x8a4630], lem: [0x7a3d2a], stit: 0xb8862f, sklon: 1.15, patra: 3 },
  KHM: { pole: [0xd29a35, 0xc98b2e], lem: [0x3d7a4d], stit: 0xc0902f, sklon: 1.45, patra: 3 },
  MMR: { pole: [0x9a3a2a, 0x3f7a52], lem: [0xc79a35], stit: 0xc99a35, sklon: 1, patra: 3 },
};
export function vat(s, q) {
  const { w, l, jemne, los } = q, t = vaty[q.stat] || vaty.THA, i = Math.min(t.pole.length - 1, Math.floor(los * t.pole.length)), pole = t.pole[i], lem = t.lem[Math.min(i, t.lem.length - 1)];
  const presah = omez(.13 * w, .5, 1.8), pod = omez(.25 + .055 * w, .45, 1.6), hz = omez(1.6 + .24 * w, 2.7, 8), a = w / 2, b = l / 2, A = a - presah, y1 = pod + hz, bila = 0xf0ece2;
  s.kvadr([-A - .5, -q.dolu, -b + .1], [A + .5, pod * .5, b - .1], bila); s.kvadr([-A - .22, pod * .5, -b + .5], [A + .22, pod, b - .5], bila);
  schody(s, { z: b - .5, w: omez(w * .3, 1.4, 5), y: pod, hl: .26, barva: 0xd9d3c6, n: jemne ? undefined : 1 });
  // Předsíň se sloupy vpředu i vzadu, zdi s úzkými okny ve zlatých rámech
  const zed = b - presah - omez(.12 * l, 1.2, 3.4);
  s.kvadr([-A, pod, -zed], [A, y1, zed], bila);
  const okno = (x, y, h, sir) => {
    s.povrch(P.zlato); s.kvadr([x - sir * .72, y - .1, 0], [x + sir * .72, y + h + .06, .07], zlata); s.troj([x - sir * .9, y + h, .1], [x + sir * .9, y + h, .1], [x, y + h + sir * 1.7, .06], zlata);
    s.povrch(P.okno); s.ctyr([x - sir * .5, y, .08], [x + sir * .5, y, .08], [x + sir * .5, y + h, .08], [x - sir * .5, y + h, .08], 0x4a2118); s.povrch(P.hladky);
  };
  const n = Math.max(2, Math.round(2 * zed / 2.7));
  for (const k of zn) s.posun([k * A, 0, 0], k * PI / 2, () => { for (let i = 0; i < n; i++) okno(-zed + 2 * zed * (i + .5) / n, pod + hz * .2, hz * .46, .72); });
  for (const k of zn) s.posun([0, 0, k * zed], k > 0 ? 0 : PI, () => { okno(0, pod + .02, hz * .62, omez(w * .13, .9, 2)); if (w > 8) for (const u of zn) okno(u * A * .6, pod + hz * .15, hz * .46, .7); });
  const ns = Math.max(3, Math.round(2 * A / 2.6)), rs = omez(.03 * w, .13, .34);
  for (const k of zn) for (let i = 0; i <= ns; i++) { s.povrch(P.hladky); sloup(s, -A + 2 * A * i / ns, k * (b - presah - .1), pod, y1, rs, bila, zlata); }
  // Spodní pláště po stranách a nad nimi strmé střechy, každá kratší a výš
  const krok = omez(.075 * w, .32, 1.2), sir = .66 * a, hs = (a - sir) * .75, H = sir * t.sklon, pat = Math.min(t.patra, l > w * 1.15 ? 3 : 2);
  s.povrch(P.tasky);
  for (const k of zn) {
    const q0 = k > 0 ? [[a, y1 - .1, b], [a, y1 - .1, -b], [sir * .9, y1 + hs, -b], [sir * .9, y1 + hs, b]] : [[-a, y1 - .1, -b], [-a, y1 - .1, b], [-sir * .9, y1 + hs, b], [-sir * .9, y1 + hs, -b]];
    s.ctyr(...q0, pole);
  }
  s.povrch(P.hladky);
  for (const k of zn) { s.ctyr(...(k > 0 ? [[a, y1 - .28, -b], [a, y1 - .28, b], [0, y1 - .02, b], [0, y1 - .02, -b]] : [[-a, y1 - .28, b], [-a, y1 - .28, -b], [0, y1 - .02, -b], [0, y1 - .02, b]]), 0x6d2c20);
    s.ctyr(...(k > 0 ? [[a, y1 - .28, b], [a, y1 - .28, -b], [a, y1 - .1, -b], [a, y1 - .1, b]] : [[-a, y1 - .28, -b], [-a, y1 - .28, b], [-a, y1 - .1, b], [-a, y1 - .1, -b]]), zlata); }
  // Čelo pod štítem
  for (const k of zn) s.kvadr([-a * .98, y1 - .3, k * (b - .22) - .1], [a * .98, y1 + .02, k * (b - .22) + .1], zlata);
  for (let i = 0; i < pat; i++) {
    const d = b * (1 - i * (pat > 2 ? .26 : .34));
    sedlova(s, { a: sir, z0: -d, z1: d, y: y1 + hs * .82 + i * krok, h: H, barva: pole, lem, lista: zlata, stit: t.stit, ozdoba: q.los2 < .4 ? P.ozdobaModra : P.ozdoba, zved: q.stat === 'LAO' ? .3 : 0, roh: omez(.07 * w, .4, 1.25), jemne });
    // Štít spodního pláště vpředu
    if (!i) for (const k of zn) { const z = k * (d - .18), p = [[-a * .96, y1 - .05, z], [a * .96, y1 - .05, z], [sir * .92, y1 + hs * .9, z], [-sir * .92, y1 + hs * .9, z]]; s.povrch(q.los2 < .4 ? P.ozdobaModra : P.ozdoba); if (k > 0) s.ctyr(...p, t.stit); else s.ctyr(p[1], p[0], p[3], p[2], t.stit); s.povrch(P.hladky); }
  }
  // V Barmě stojí uprostřed hřebene stupňovitá věžička se zlatým hrotem.
  if (q.stat === 'MMR') {
    let y = y1 + hs * .82 + (pat - 1) * krok + H * .72, r = omez(.17 * w, .8, 3);
    for (let i = 0; i < 4; i++) { s.kvadr([-r * .7, y - .2, -r * .7], [r * .7, y + r * .5, r * .7], 0xb04a30); s.posun([0, 0, 0], 0, () => stan(s, { a: r, y: y + r * .5, h: r * .55, vrch: .35, barva: pole, okraj: zlata, jemne: false })); y += r * .95; r *= .72; }
    hrotice(s, 0, y, 0, r * 3.4, zlata, false, jemne);
  }
}

// ── Stúpy ─────────────────────────────────────────────────────
export function stupa(s, q) {
  const { jemne, los } = q, R = Math.min(q.w, q.l) / 2, n = jemne ? 32 : 14, bila = 0xf1eee6;
  if (q.stat === 'LKA') {
    s.rotace([[R, -q.dolu], [R, .35], [R * .97, .4], [R * .97, R * .12], [R * .9, R * .13], [R * .9, R * .22], [R * .83, R * .23], [R * .83, R * .32]], bila, { n });
    s.rotace([[R * .8, R * .3], [R * .79, R * .55], [R * .7, R * .84], [R * .52, R * 1.05], [R * .26, R * 1.17], [0, R * 1.2]], bila, { n, hladce: jemne });
    s.kvadr([-R * .17, R * 1.12, -R * .17], [R * .17, R * 1.42, R * .17], bila); s.kvadr([-R * .2, R * 1.42, -R * .2], [R * .2, R * 1.47, R * .2], bila);
    s.rotace([[R * .1, R * 1.47], [R * .085, R * 1.6], [R * .04, R * 2], [R * .015, R * 2.2]], 0xe6dfcf, { n: 12 });
    hrotice(s, 0, R * 2.16, 0, R * .22, zlata, false, jemne);
    return;
  }
  if (q.stat === 'NPL' || q.stat === 'BTN') {
    for (const [r, y0, y1] of [[1, -q.dolu, R * .16], [.86, R * .16, R * .3]]) s.kvadr([-R * r, y0, -R * r], [R * r, y1, R * r], bila);
    s.rotace([[R * .74, R * .3], [R * .74, R * .36], [R * .72, R * .58], [R * .6, R * .84], [R * .38, R * 1.02], [R * .14, R * 1.08], [0, R * 1.09]], bila, { n, hladce: jemne });
    const y = R * 1.02, h = R * .17;
    s.povrch(P.zlato); s.kvadr([-h, y, -h], [h, y + h * 1.7, h], zlata); s.povrch(P.hladky);
    // Oči na všech čtyřech stranách
    for (let i = 0; i < 4; i++) s.posun([0, y + h * .95, 0], i * PI / 2, () => {
      for (const k of zn) { s.kvadr([k * h * .48 - h * .3, -h * .12, h], [k * h * .48 + h * .3, h * .16, h + .02], bila); s.kvadr([k * h * .48 - h * .1, -h * .1, h], [k * h * .48 + h * .1, h * .14, h + .035], 0x223a66); s.kvadr([k * h * .48 - h * .36, h * .27, h], [k * h * .48 + h * .36, h * .38, h + .03], 0x223a66); }
      s.kvadr([-h * .06, -h * .55, h], [h * .06, -h * .16, h + .03], 0xb04a30);
    });
    s.povrch(P.zlato);
    for (let i = 0; i < (jemne ? 13 : 4); i++) { const t = i / (jemne ? 13 : 4), r = h * (1.02 - .82 * t), d = R * .62 / (jemne ? 13 : 4); s.kvadr([-r, y + h * 1.7 + i * d, -r], [r, y + h * 1.7 + (i + .82) * d, r], zlata); }
    s.povrch(P.hladky);
    hrotice(s, 0, y + h * 1.7 + R * .6, 0, R * .3, zlata, false, jemne);
    // Praporky od vrcholu k rohům podnože
    if (jemne) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < 12; i++) {
      const bod = t => [x * R * (.12 + .84 * t), y + R * .7 - (y + R * .7 - R * .4) * t - Math.sin(t * PI) * R * .16, z * R * (.12 + .84 * t)], A = bod((i + .15) / 12), B = bod((i + .85) / 12), d = R * .045, c = [0x2f62b0, 0xf0ece2, 0xb8322c, 0x3c8a4a, 0xdcb02f][i % 5];
      const p = [[A[0], A[1] - d, A[2]], [B[0], B[1] - d, B[2]], B, A]; s.ctyr(...p, c); s.ctyr(p[1], p[0], p[3], p[2], c);
    }
    return;
  }
  // Zvonovitá stúpa z Barmy a Thajska
  const zlate = !q.cihla && (q.stat === 'MMR' || los < .45), c = zlate ? 0xd3a13a : q.cihla && los > .16 ? 0x996c58 : bila;
  s.kvadr([-R, -q.dolu, -R], [R, R * .16, R], q.cihla ? c : bila);
  s.povrch(zlate ? P.zlato : P.hladky);
  for (let i = 0; i < 3; i++) { const r = R * (.9 - i * .1); s.hranol(Array.from({ length: 8 }, (_, k) => [r * Math.sin((k + .5) * PI / 4), r * Math.cos((k + .5) * PI / 4)]), R * (.14 + i * .13), R * (.28 + i * .13), c); }
  s.rotace([[R * .66, R * .54], [R * .67, R * .6], [R * .6, R * .66], [R * .6, R * .74], [R * .52, R * .8], [R * .47, R * 1.05], [R * .36, R * 1.35], [R * .24, R * 1.55], [R * .19, R * 1.62]], c, { n, hladce: jemne });
  s.rotace([[R * .2, R * 1.6], [R * .2, R * 1.7], [R * .14, R * 1.71]], c, { n: 16 });
  const kr = jemne ? 9 : 3;
  for (let i = 0; i < kr; i++) { const t = i / kr, r = R * (.16 - .12 * t), y = R * (1.7 + .62 * t), d = R * .62 / kr; s.rotace([[r * .82, y], [r, y + d * .4], [r * .82, y + d]], c, { n: jemne ? 14 : 8 }); }
  s.povrch(P.hladky);
  hrotice(s, 0, R * 2.3, 0, R * .5, zlata, false, jemne);
}

// ── Indie a Nepál ─────────────────────────────────────────────
// Půdorys věže s výstupky uprostřed stran, díky nim má svislá žebra.
const zebra = a => { const p = []; for (let i = 0; i < 4; i++) { const u = i * PI / 2, bod = (x, z) => p.push([x * Math.cos(u) + z * Math.sin(u), z * Math.cos(u) - x * Math.sin(u)]); for (const [x, z] of [[-.78, .86], [-.5, .86], [-.5, .95], [-.24, .95], [-.24, 1.03], [.24, 1.03], [.24, .95], [.5, .95], [.5, .86], [.78, .86]]) bod(x * a, z * a); } return p; };
function sikhara(s, { z = 0, y, a, h, barva, jemne, vlajka = true }) {
  const n = jemne ? 8 : 3, k = t => 1 - .66 * t ** 2.3 - .06 * t, vrstva = t => zebra(a * k(t));
  s.povrch(P.rimsy);
  s.posun([0, 0, z], 0, () => { for (let i = 0; i < n; i++) s.hranol(vrstva(i / n), y + h * i / n, y + h * (i + 1) / n, barva, { horni: vrstva((i + 1) / n), vrch: i === n - 1 ? barva : null }); });
  s.povrch(P.hladky);
  const r = a * .36, Y = y + h;
  s.rotace([[r * .7, Y - .05], [r * .7, Y + r * .22]], barva, { z, n: 12 });
  s.rotace([[r * .75, Y + r * .2], [r * 1.15, Y + r * .42], [r * 1.15, Y + r * .58], [r * .75, Y + r * .82]], barva, { z, n: jemne ? 32 : 10, vlna: jemne ? u => 1 + .07 * Math.cos(u * 16) : undefined });
  hrotice(s, 0, Y + r * .8, z, omez(a * .55, .5, 2.6), zlata, false, jemne);
  if (vlajka) {
    const v = omez(a * 1.1, 1, 3.4), x = r * .4, y0 = Y + r * .6;
    s.tyc([x, y0, z], [x, y0 + v * 1.5, z], .035, .025, 0x6d5a40, { n: 4, vicka: false });
    const p = [[x, y0 + v * 1.45, z], [x, y0 + v * .95, z], [x + v * .8, y0 + v * 1.1, z + .1]]; s.troj(...p, 0xe5701e); s.troj(p[0], p[2], p[1], 0xe5701e);
  }
}
// Veranda s oblouky a stupňovitou stříškou před věží
function mandapa(s, { a, z0, z1, y0, y1, barva, svetla, jemne, dolu }) {
  s.kvadr([-a - .35, -dolu, z0 - .3], [a + .35, y0, z1 + .35], svetla);
  const n = Math.max(1, Math.round(2 * a / 2.2)), m = Math.max(1, Math.round((z1 - z0) / 2.4));
  const strana = (od, po, k) => { for (let i = 0; i < k; i++) { const f = t => [od[0] + (po[0] - od[0]) * t, od[1] + (po[1] - od[1]) * t]; s.oblouk({ od: f(i / k), po: f((i + 1) / k), y0, y1, sirka: Math.hypot(po[0] - od[0], po[1] - od[1]) / k * .66, pata: y0 + (y1 - y0) * .52, tvar: 1.25, hloubka: .4, c: barva, spaleta: svetla, tma, n: jemne ? 6 : 3, pevna: false }); } };
  strana([-a, z1], [a, z1], n); strana([a, z1], [a, z0], m); strana([-a, z0], [-a, z1], m);
  s.kvadr([-a - .25, y1, z0 - .2], [a + .25, y1 + .28, z1 + .25], svetla);
}
const barvyNagara = [[0xeee9df, 0xe2dccf], [0xf0ece4, 0xd9cdb8], [0xd2985c, 0xf0e2c4], [0xc9a074, 0xdcc6a2], [0xb0604a, 0xe9d9bd], [0xdcb566, 0xf0e6d0], [0xd9a08a, 0xf0e4d8]];
export function nagara(s, q) {
  const { w, l, jemne, los } = q, [barva, svetla] = q.mramor ? [0xf2eee6, 0xe4ddd0] : vyber(barvyNagara, los), a = Math.min(w * .42, l * .3, 7.5), pod = omez(.3 + .05 * w, .35, 1.4), hz = omez(1.9 + .11 * Math.min(w, l), 2.4, 5);
  const zVez = -l / 2 + a * 1.18, zPred = zVez + a * 1.02, y1 = pod + hz, hs = omez(a * 2.7, 3, 19);
  // Svatyně pod věží
  s.kvadr([-a * 1.12, -q.dolu, -l / 2], [a * 1.12, pod, zPred + .2], svetla);
  s.povrch(P.rimsy); s.hranol(zebra(a).map(([x, z]) => [x, z + zVez]), pod, y1, barva); s.povrch(P.hladky);
  sikhara(s, { z: zVez, y: y1, a, h: hs, barva, jemne });
  if (l > 4.2) {
    const A = w / 2 * .92, z1 = l / 2 - .35;
    mandapa(s, { a: A, z0: zPred, z1, y0: pod, y1, barva, svetla, jemne, dolu: q.dolu });
    // Nad verandou stupňovitý jehlan nebo báň
    const d = z1 - zPred, r = Math.min(A, d / 2) * .9, z = zPred + d / 2;
    if (los % .29 < .14 || q.mramor) kopule(s, { z, y: y1 + .25, r: r * .82, h: r * .74, tvar: 'polokoule', barva: svetla, buben: .3, jemne, hrot: zlata });
    else { s.povrch(P.rimsy); let y = y1 + .28; const n = jemne ? 5 : 2; for (let i = 0; i < n; i++) { const k = r * (1 - i / n * .82), v = r * .92 / n; s.kvadr([-k, y, z - k], [k, y + v, z + k], barva, { zuz: v * .35 }); y += v; } s.povrch(P.hladky); hrotice(s, 0, y, z, omez(r * .5, .4, 1.4), zlata, false, jemne); }
  }
  schody(s, { z: l / 2 - .35, w: omez(w * .4, 1.2, 4), y: pod, hl: .26, barva: svetla, n: jemne ? undefined : 1 });
}

// Pestrá stupňovitá brána jihoindických chrámů
function gopuram(s, { z, w, d, h, y = 0, dolu = 0, brana = true, jemne, los }) {
  const zaklad = h * .27, n = jemne ? omez(Math.round(h < 20 ? h / 3 : h / 5), 3, 9) : h > 20 ? 5 : 3, barvy = [0x4f9a92, 0xd98f4a, 0xc9667a, 0x5a86b8, 0xd8b44a, 0x7fae5a, 0xb86a9a], posun = Math.floor(los * 7);
  s.posun([0, y, z], 0, () => {
    s.povrch(P.kvadry);
    if (brana) {
      const sir = omez(w * .3, 1.3, 4.5);
      for (const k of zn) s.kvadr([Math.min(k * sir / 2, k * w / 2), -dolu, -d / 2], [Math.max(k * sir / 2, k * w / 2), zaklad, d / 2], 0xb9ab95);
      s.kvadr([-sir / 2, zaklad * .78, -d / 2], [sir / 2, zaklad, d / 2], 0xb9ab95, { spodek: true });
      s.povrch(P.prkna);
      if (brana === 'volna') for (const k of zn) s.kvadr([Math.min(k * sir / 2, k * (sir / 2 - .12)), 0, -sir / 2], [Math.max(k * sir / 2, k * (sir / 2 - .12)), zaklad * .74, 0], 0x5a3a26);
      else s.kvadr([-sir / 2, 0, -.12], [sir / 2, zaklad * .78, .12], 0x5a3a26);
    } else s.kvadr([-w / 2, -dolu, -d / 2], [w / 2, zaklad, d / 2], 0xd9c9ae);
    s.povrch(P.hladky);
    s.kvadr([-w / 2 - .2, zaklad, -d / 2 - .2], [w / 2 + .2, zaklad + h * .02, d / 2 + .2], 0xe6d7b4);
    let Y = zaklad + h * .02;
    const hp = h * .53 / n;
    for (let i = 0; i < n; i++) {
      const k = 1 - .5 * (i + .35) / n, W = w * k / 2, D = d * k / 2, v = hp * (1.12 - .24 * i / n);
      s.povrch(P.sochy); s.kvadr([-W, Y, -D], [W, Y + v * .74, D], barvy[(i + posun) % 7], { zuz: v * .07 }); s.povrch(P.hladky);
      s.kvadr([-W - .1, Y + v * .74, -D - .1], [W + .1, Y + v * .86, D + .1], 0xe9d9ac); s.povrch(P.sochy); s.kvadr([-W * .96, Y + v * .86, -D * .94], [W * .96, Y + v, D * .94], barvy[(i + posun + 3) % 7]); s.povrch(P.hladky);
      if (jemne) for (const q of zn) s.kvadr([-W * .17, Y, q * D - .12], [W * .17, Y + v * .8, q * D + .16], barvy[(i + posun + 5) % 7]);
      Y += v;
    }
    // Valená střecha s řadou zlatých nádob
    const W = w * .27, r = d * .3, m = jemne ? 10 : 5;
    s.povrch(P.sochy);
    for (let i = 0; i < m; i++) { const u0 = -PI / 2 + PI * i / m, u1 = -PI / 2 + PI * (i + 1) / m, b = u => [r * Math.sin(u) * 1.05, Y + r * 1.15 * Math.cos(u)]; const [a0, h0] = b(u0), [a1, h1] = b(u1); s.ctyr([W, h0, a0], [-W, h0, a0], [-W, h1, a1], [W, h1, a1], barvy[(posun + 1) % 7]); for (const q of zn) { const p = [[q * W, Y, 0], [q * W, h0, a0], [q * W, h1, a1]]; if (q > 0) s.troj(p[0], p[1], p[2], 0xe0b84c); else s.troj(p[0], p[2], p[1], 0xe0b84c); } }
    s.povrch(P.hladky);
    const pocet = jemne ? Math.max(3, Math.min(7, Math.round(w * .5) | 1)) : 3;
    for (let i = 0; i < pocet; i++) { const x = W * (2 * (i + .5) / pocet - 1); s.posun([x, 0, 0], 0, () => hrotice(s, 0, Y + r * 1.12, 0, omez(h * .07, .4, 1.5), zlata, false, jemne)); }
  });
}
const tmavsi = (c, k = .62) => [16, 8, 0].reduce((q, b) => q | Math.round((c >> b & 255) * k) << b, 0);
// Trojúhelníkový štít nad vchodem, sahá od průčelí `z` dozadu k `zad`
function stitek(s, a, y, z, h, zad, c) {
  s.troj([-a, y, z], [a, y, z], [0, y + h, z], c);
  s.ctyr([a, y, z], [a, y, zad], [0, y + h, zad], [0, y + h, z], c); s.ctyr([-a, y, zad], [-a, y, z], [0, y + h, z], [0, y + h, zad], c);
}

// Tmavé kamenné čandi z Jávy: stupňovitá věž s patry malých zvonů
export function candi(s, q) {
  const { jemne, los } = q, a = Math.min(q.w, q.l) / 2, H = q.znama > 6 ? omez(q.znama, a * 2, a * 6) : a * 3.1, kamen = vyber([0x77716a, 0x6d675f, 0x827a70], los), tmavy = 0x57514b;
  const zvon = (x, y, z, r) => s.rotace([[r, y], [r * .98, y + r * .7], [r * .7, y + r * 1.3], [r * .25, y + r * 1.6], [r * .16, y + r * 2.4], [0, y + r * 3]], kamen, { x, z, n: jemne ? 10 : 6 });
  const p = H * .07, b = a * .64, y0 = p * 2, y1 = y0 + H * .27;
  s.povrch(P.kvadry);
  s.kvadr([-a, -q.dolu, -a], [a, p, a], kamen); s.kvadr([-a * .88, p, -a * .88], [a * .88, y0, a * .88], kamen);
  s.kvadr([-b, y0, -b], [b, y1, b], kamen);
  for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => {
    const d = omez(b * .3, .35, 1.6), v = (y1 - y0) * .62;
    s.povrch(P.kvadry); s.kvadr([-b * .42, y0, b], [b * .42, y1 - .05, b * 1.24], kamen); s.kvadr([-b * .5, y1 - H * .03, b], [b * .5, y1 + H * .02, b * 1.3], kamen);
    s.povrch(P.hladky); s.ctyr([-d, y0, b * 1.245], [d, y0, b * 1.245], [d, y0 + v, b * 1.245], [-d, y0 + v, b * 1.245], 0x24201d);
  });
  s.povrch(P.rimsy); s.kvadr([-b * 1.1, y1, -b * 1.1], [b * 1.1, y1 + H * .025, b * 1.1], kamen);
  let y = y1 + H * .025, r = b * .98;
  for (let i = 0; i < 3; i++) {
    const v = H * (.115 - .015 * i), k = r * .8;
    s.povrch(P.rimsy); s.kvadr([-k, y, -k], [k, y + v, k], kamen); s.kvadr([-r * .9, y + v * .8, -r * .9], [r * .9, y + v, r * .9], kamen); s.povrch(P.hladky);
    const m = r * .13;
    for (const x of zn) for (const z of zn) zvon(x * r * .87, y, z * r * .87, m);
    if (jemne) for (const k2 of zn) { zvon(0, y, k2 * r * .9, m); zvon(k2 * r * .9, y, 0, m); }
    y += v; r *= .72;
  }
  zvon(0, y, 0, Math.max(.2, (H - y) / 3));
  schody(s, { z: a, w: omez(a * .5, .9, 4), y: y0, hl: .3, barva: tmavy, n: jemne ? undefined : 1 });
}

// Cihlové chrámy Baganu: krychle s předsíněmi, terasy a štíhlý zvon na vrcholu
export function bagan(s, q) {
  const { jemne, los, los2 } = q, a = Math.min(q.w, q.l) / 2, H = q.znama > 7 ? omez(q.znama, a * 1.7, a * 4) : a * 2.5, bily = los < .13, c = bily ? 0xe6decf : vyber([0x9c6d58, 0x8f624f, 0xa87c66], los2), zlaty = los2 < .22;
  const b = a * .74, y1 = H * .3, zed = () => s.povrch(bily ? P.hladky : P.cihly);
  zed(); s.kvadr([-a * .95, -q.dolu, -a * .95], [a * .95, .35, a * .95], c); s.kvadr([-b, .3, -b], [b, y1, b], c);
  for (let i = 0; i < (los > .55 && a > 5 ? 4 : 1); i++) s.posun([0, 0, 0], i * PI / 2, () => {
    const p = a * .3, h = y1 * .8, d = omez(p * .42, .4, 1.7);
    zed(); s.kvadr([-p, .3, b - .1], [p, h, a * .97], c); stitek(s, p, h, a * .97, y1 * .34, b, c);
    s.povrch(P.hladky); s.ctyr([-d, .3, a * .975], [d, .3, a * .975], [d, h * .56, a * .975], [-d, h * .56, a * .975], 0x241c17); s.troj([-d, h * .56, a * .975], [d, h * .56, a * .975], [0, h * .8, a * .975], 0x241c17);
  });
  let y = y1, r = b;
  for (let i = 0; i < 3; i++) {
    const v = H * (.075 - .01 * i);
    zed(); s.kvadr([-r, y, -r], [r, y + v, r], c); s.kvadr([-r * 1.02, y + v * .82, -r * 1.02], [r * 1.02, y + v, r * 1.02], c);
    if (jemne || a > 12) for (const x of zn) for (const z of zn) s.rotace([[r * .09, y + v], [r * .08, y + v + r * .12], [r * .03, y + v + r * .2], [0, y + v + r * .34]], c, { x: x * r * .9, z: z * r * .9, n: 6 });
    y += v; r *= .8;
  }
  const hs = H * .27, k = r * .92;
  s.povrch(zlaty ? P.zlato : bily ? P.hladky : P.cihly);
  const ct = t => { const m = k * (1 - .1 * t - .62 * t ** 2.6); return zebra(m); }, n = jemne ? 6 : 3;
  for (let i = 0; i < n; i++) s.hranol(ct(i / n), y + hs * i / n, y + hs * (i + 1) / n, zlaty ? zlata : c, { horni: ct((i + 1) / n) });
  const Y = y + hs, m = k * .3;
  s.rotace([[m, Y], [m * 1.1, Y + m * .5], [m * .7, Y + m * 1.1], [m * .42, Y + (H - Y) * .4], [m * .14, H]], zlaty ? zlata : c, { n: jemne ? 14 : 7 });
  s.povrch(P.hladky); hrotice(s, 0, H - .1, 0, omez(H * .05, .35, 2), zlata, false, jemne);
}

// Khmerská věž prasat: odstupňovaný půdorys a vrchol jako lotosové poupě
export function prasat(s, q) {
  const { jemne, los } = q, a = Math.min(q.w, q.l) / 2, H = q.znama > 6 ? omez(q.znama, a * 2.4, a * 7) : a * 4.2, kamen = vyber([0x958c7c, 0x877f71, 0xa08f78, 0x9c7a62], los);
  const b = a * .74, y0 = H * .06, y1 = y0 + H * .27, n = jemne ? 5 : 3;
  s.povrch(P.kvadry); s.kvadr([-a, -q.dolu, -a], [a, y0 * .5, a], kamen); s.kvadr([-a * .9, y0 * .5, -a * .9], [a * .9, y0, a * .9], kamen);
  s.povrch(P.rimsy); s.hranol(zebra(b), y0, y1, kamen);
  for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => {
    const p = b * .46, h = (y1 - y0) * .8, d = omez(p * .5, .3, 1);
    s.povrch(P.kvadry); s.kvadr([-p, y0, b * .8], [p, y0 + h, b * 1.2], kamen); stitek(s, p * 1.12, y0 + h, b * 1.2, h * .5, b * .8, kamen);
    s.povrch(P.hladky); s.ctyr([-d, y0, b * 1.205], [d, y0, b * 1.205], [d, y0 + h * .74, b * 1.205], [-d, y0 + h * .74, b * 1.205], i ? tmavsi(kamen) : 0x211d19);
  });
  // Pater ubývá po křivce poupěte, na rozích stojí kamenné špičky.
  const hs = H * .56, sir = t => b * 1.04 * Math.sqrt(Math.max(.02, 1 - t ** 1.7)) * (1 - .16 * t);
  for (let i = 0; i < n; i++) {
    const r = sir(i / n), v = hs / n, y = y1 + v * i;
    s.povrch(P.rimsy); s.hranol(zebra(r), y, y + v * .82, kamen, { horni: zebra(r * .93) }); s.hranol(zebra(r * 1.03), y + v * .82, y + v, kamen, { horni: zebra(sir((i + 1) / n) * 1.02), spodek: true });
    if (jemne) { s.povrch(P.hladky); for (let j = 0; j < 4; j++) s.posun([0, y, 0], j * PI / 2 + PI / 4, () => { const x = r * 1.02; s.troj([-r * .11, 0, x], [r * .11, 0, x], [0, v * .8, x * .97], kamen); s.troj([r * .11, 0, x], [-r * .11, 0, x], [0, v * .8, x * .97], kamen); }); }
  }
  const y = y1 + hs, r = sir((n - .35) / n);
  s.povrch(P.hladky); s.rotace([[r * .8, y - .05], [r * .95, y + r * .3], [r * .6, y + r * .75], [r * .3, y + r], [r * .34, y + r * 1.2], [0, y1 + hs + Math.max(r * 1.9, H * .11)]], kamen, { n: jemne ? 14 : 7 });
  schody(s, { z: a, w: omez(a * .5, .9, 3), y: y0, hl: .3, barva: tmavsi(kamen), n: jemne ? undefined : 1 });
}

// Samostatná brána velkého chrámu, výšku zná mapa
export function gopura(s, q) {
  gopuram(s, { z: 0, w: q.w, d: q.l, h: q.h, dolu: q.dolu, brana: q.volna ? 'volna' : true, jemne: q.jemne, los: q.los });
}

export function dravida(s, q) {
  const { w, l, jemne, los } = q, brana = w > 7 && l > 9, hz = omez(2.6 + .05 * w, 2.9, 5), gw = omez(w * .46, 4, 17), gd = brana ? omez(gw * .6, 2.6, 10) : 0, z1 = l / 2 - gd * .55;
  // Ohradní zeď se svislými červenobílými pruhy
  s.povrch(P.pruhy); s.kvadr([-w / 2, -q.dolu, -l / 2], [w / 2, hz, brana ? z1 : l / 2], 0xf0e8dc); s.povrch(P.hladky);
  s.kvadr([-w / 2 - .12, hz, -l / 2 - .12], [w / 2 + .12, hz + .22, (brana ? z1 : l / 2) + .12], 0xe3d2ad);
  if (brana) gopuram(s, { z: l / 2 - gd / 2, w: gw, d: gd, h: omez(gw * 1.5, 7, 30), dolu: q.dolu, jemne, los });
  else { s.povrch(P.prkna); s.kvadr([-omez(w * .16, .5, 1.2), 0, l / 2], [omez(w * .16, .5, 1.2), hz * .74, l / 2 + .06], 0x6b3f24); s.povrch(P.hladky); }
  // Věžička nad svatyní, u velkého chrámu ještě jedna
  const a = omez(Math.min(w, l) * (brana ? .17 : .27), 1, 3.6);
  gopuram(s, { z: -l / 2 + (brana ? l * .3 : l * .42), y: hz, w: a * 2, d: a * 2, h: a * 3, brana: false, jemne, los: q.los2 });
}

// Patrová pagoda z Káthmándú: cihlová cella, řezané dřevo a široké střechy na vzpěrách
export function nepal(s, q) {
  const { jemne, los } = q, W = q.w, L = q.l, m = Math.min(W, L), st = m > 5 ? Math.max(2, Math.min(4, Math.round(m * .32))) : 1, sch = omez(.22 + m * .03, .25, .7);
  const cihla = 0x9c4a32, drevo = 0x4a2d1c, zlaty = los < .3, taska = 0x7a4a35, patra = m < 4 ? 1 : m > 9 || q.los2 > .45 ? 3 : 2;
  let A = W / 2, B = L / 2, y = 0;
  s.povrch(P.cihly);
  for (let i = 0; i < st; i++) { s.kvadr([-A, i ? y - .02 : -q.dolu, -B], [A, y + sch, B], 0x93503a); y += sch; A -= omez(m * .045, .22, .8); B -= omez(m * .045, .22, .8); }
  s.povrch(P.hladky);
  let a = A * .74, b = B * .74, h = omez(1.7 + m * .13, 1.9, 4.2);
  for (let i = 0; i < patra; i++) {
    const presah = omez(m * .2, .6, 2.3) * (1 - i * .16), vrch = i === patra - 1, ra = a + presah, rb = b + presah;
    s.povrch(P.cihly); s.kvadr([-a, y - .3, -b], [a, y + h, b], cihla); s.povrch(P.hladky);
    for (const [u, X, Z] of [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]]) s.posun([0, 0, 0], u, () => {
      const d = omez(X * .42, .35, 1.3);
      s.povrch(P.dvere); s.kvadr([-d, y + (i ? h * .3 : .02), Z], [d, y + h * .74, Z + .09], drevo); s.povrch(P.prkna); s.kvadr([-d * 1.6, y + h * .74, Z], [d * 1.6, y + h * .84, Z + .16], drevo); s.povrch(P.hladky);
      s.kvadr([-X - .05, y + h - .18, Z - .05], [X + .05, y + h, Z + .1], drevo);
      // Šikmé vzpěry pod okapem
      const n = jemne ? Math.max(2, Math.round(X * 2 / 1.1)) : 0;
      for (let k = 0; k <= n && n; k++) { const x = -X + 2 * X * k / n; s.tyc([x, y + h * .56, Z + .04], [x * 1.04, y + h + .05, Z + presah * .72], .055, .055, k % 2 ? 0x8a3a26 : drevo, { n: 4, vicka: false }); }
    });
    y += h;
    const hs = Math.min(ra, rb) * (vrch ? .86 : .5);
    stan(s, { a: ra, b: rb, y, h: hs, vrch: vrch ? .04 : .56, prohyb: .12, barva: zlaty && vrch ? zlata : taska, okraj: drevo, podhled: drevo, presah, tl: .14, povrch: zlaty && vrch ? P.zlato : P.tasky, jemne });
    y += vrch ? hs : hs * .82; a *= .68; b *= .68; h *= .62;
  }
  hrotice(s, 0, y, 0, omez(m * .2, .7, 2.4), zlata, false, jemne);
}

// Himálajský klášter: bílé zdi zužující se nahoru, rudý pás a zlatá stříška
export function tibet(s, q) {
  const { w, l, jemne } = q, m = Math.min(w, l), hz = omez(2.8 + m * .32, 3.6, 13), a = w / 2, b = l / 2, zuz = hz * .07, bila = 0xeee8dc, rud = 0x7a2a22, pater = Math.max(1, Math.round(hz / 3.4));
  s.kvadr([-a, -q.dolu, -b], [a, 0, b], 0xa39a8c);
  s.kvadr([-a, 0, -b], [a, hz, b], bila, { zuz });
  const k = y => zuz * y / hz;
  for (const [u, X, Z] of [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]]) s.posun([0, 0, 0], u, () => {
    const o = k(hz - .9);
    s.kvadr([-X + o - .05, hz - Math.min(1.1, hz * .2), Z - o - .06], [X - o + .05, hz + .25, Z - o + .1], rud);
    s.kvadr([-X + o - .1, hz + .2, Z - o - .1], [X - o + .1, hz + .36, Z - o + .22], 0xe3d6b8);
    const n = Math.max(1, Math.round(2 * X / 3));
    for (let p = 0; p < pater; p++) for (let i = 0; i < n; i++) {
      if (!p && !u && Math.abs(i + .5 - n / 2) < .8) continue;
      const x = -X * .88 + 1.76 * X * (i + .5) / n, y = p * hz / pater + .95, h = 1.35, z = Z - k(y) + .02, d = .52;
      if (y + h > hz - 1) continue;
      s.ctyr([x - d - .24, y - .16, z + .02], [x + d + .24, y - .16, z + .02], [x + d + .1, y + h + .12, z + .02 - k(h)], [x - d - .1, y + h + .12, z + .02 - k(h)], tma);
      s.povrch(P.okno); s.ctyr([x - d, y, z + .05], [x + d, y, z + .05], [x + d, y + h, z + .05 - k(h)], [x - d, y + h, z + .05 - k(h)], 0x5a3f30); s.povrch(P.hladky);
      if (jemne) s.kvadr([x - d - .2, y + h, z - k(h)], [x + d + .2, y + h + .3, z + .28], 0xe9dfc8);
    }
  });
  // Vchod se sloupy
  const d = omez(w * .14, .9, 2.6);
  s.povrch(P.prkna); s.kvadr([-d, 0, b], [d, omez(hz * .5, 2.3, 3.6), b + .08], 0x8a2f22); s.povrch(P.hladky);
  if (jemne) { for (const x of zn) sloup(s, x * (d + .5), b + 1.5, 0, omez(hz * .55, 2.6, 4), .16, 0xa8382a, kamen); s.kvadr([-d - 1, omez(hz * .55, 2.6, 4), b - .2], [d + 1, omez(hz * .55, 2.6, 4) + .5, b + 1.9], rud, { spodek: true }); s.kvadr([-d - 1.1, omez(hz * .55, 2.6, 4) + .5, b - .2], [d + 1.1, omez(hz * .55, 2.6, 4) + .64, b + 2.05], zlata); }
  const r = omez(m * .2, 1, 4.5);
  s.kvadr([-r * .78, hz, -r * .6], [r * .78, hz + r * .6, r * .6], rud);
  s.posun([0, 0, 0], 0, () => prohnuta(s, { a: r * 1.25, b: r, r: r * .75, y: hz + r * .6, h: r * .62, stit: .5, zved: .16 * r, prohyb: .4, presah: r * .35, tl: .12, barva: zlata, podhled: 0x6a3a24, celo: rud, povrch: P.zlato, jemne }));
  for (const x of zn) for (const z of zn) hrotice(s, x * (a - zuz - .5), hz + .3, z * (b - zuz - .5), omez(m * .1, .7, 1.7), zlata, false, jemne);
}

// Balijská věž meru s vrstvami černých došků
export function bali(s, q) {
  const { w, l, jemne, los, los2 } = q, m = Math.min(w, l), cihla = 0x9c5f48, sedy = 0x8c8579, doskova = los2 < .6;
  s.povrch(P.kvadry); s.kvadr([-w / 2, -q.dolu, -l / 2], [w / 2, .4, l / 2], sedy);
  // Otevřený pavilon bale vzadu, věž meru vpředu stranou. Malá svatyně má jen věž.
  const a = m < 4.6 ? m / 2 : omez(m * .19, 1.15, 2.1), mx = m < 4.6 ? 0 : (los < .5 ? 1 : -1) * w * .25, mz = m < 4.6 ? 0 : l / 2 - a * 1.25;
  if (m >= 4.6) {
    const A = w * .44, B = Math.max(1.5, l * .27), z = -l / 2 + B + .25, y0 = .95, y1 = y0 + omez(1.9 + .07 * m, 2.1, 3.2);
    s.povrch(P.cihly); s.kvadr([-A, .4, z - B], [A, y0, z + B], cihla); s.kvadr([-A * .94, y0, z - B * .92], [A * .94, y1, z - B * .92 + .22], cihla); s.povrch(P.hladky);
    const nx = Math.max(1, Math.round(2 * A / 3)), nz = Math.max(1, Math.round(2 * B / 3));
    s.povrch(P.prkna);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (!(i % nx) || !(j % nz)) { const x = (2 * i / nx - 1) * A * .92, c = z + (2 * j / nz - 1) * B * .88; s.kvadr([x - .1, y0, c - .1], [x + .1, y1, c + .1], 0x7a5233); }
    s.povrch(P.hladky);
    s.posun([0, 0, z], 0, () => stan(s, { a: A + .75, b: B + .75, y: y1 - .1, h: Math.min(A, B) * 1.05, vrch: .04, prohyb: .12, barva: doskova ? 0x37312c : 0xa8604a, okraj: 0x4a3c30, podhled: 0x6a5540, presah: .75, tl: doskova ? .34 : .16, povrch: doskova ? P.dosky : P.tasky, jemne }));
  }
  s.posun([mx, 0, mz], 0, () => {
    // Pater bývá lichý počet, jedenáct jen u hlavních chrámů.
    const n = los < .55 ? 3 : los < .82 ? 5 : los < .95 ? 7 : 11;
    s.povrch(P.cihly); s.kvadr([-a * .78, .4, -a * .78], [a * .78, .4 + a * .55, a * .78], cihla); s.povrch(P.hladky);
    let y = .4 + a * .55, r = a * 1.05;
    s.povrch(P.prkna); s.kvadr([-a * .48, y, -a * .48], [a * .48, y + a * .85, a * .48], 0x6a4526); s.povrch(P.hladky);
    y += a * .85;
    for (let i = 0; i < n; i++) {
      const v = a * (n > 5 ? .32 : .42) * (1 - i / n * .4);
      stan(s, { a: r, y, h: v, vrch: .58, prohyb: 0, barva: 0x37312c, okraj: 0x3f3831, podhled: 0x54402f, presah: r * .4, tl: v * .5, povrch: P.dosky, jemne: false });
      s.kvadr([-r * .4, y + v * .9, -r * .4], [r * .4, y + v * 1.5, r * .4], 0x7a4a28);
      y += v * 1.42; r *= n > 5 ? .89 : .8;
    }
    stan(s, { a: r, y, h: r * 1.1, prohyb: 0, barva: 0x37312c, presah: r * .4, povrch: P.dosky, jemne: false }); hrotice(s, 0, y + r, 0, a * .24, zlata, false, jemne);
  });
  // Rozpolcená brána
  if (q.pred > 4) {
    const z = l / 2 + Math.min(q.pred - 1.2, 3), h = omez(1.6 + m * .22, 2.6, 5.5), n = jemne ? 5 : 3;
    for (const k of zn) for (let i = 0; i < n; i++) {
      const u = h * .36 * (1 - i / n);
      s.povrch(i % 2 ? P.kvadry : P.cihly);
      s.kvadr([Math.min(k * .55, k * (.55 + u)), i ? h * i / n : -q.dolu, z - u * .45], [Math.max(k * .55, k * (.55 + u)), h * (i + 1) / n, z + u * .45], i % 2 ? sedy : cihla);
    }
    s.povrch(P.hladky);
  }
}
