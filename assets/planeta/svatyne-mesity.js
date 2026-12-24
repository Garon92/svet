// Mešity podle krajů a sikhské gurudváry. Obdélníkovou stavbu nahradí celý model,
// u složitějšího půdorysu zůstanou zdi z mapy a přibudou jen kopule a minarety.
// Průčelí je na +z, zem ve výšce 0. Tvar i barvy jsou odhad podle místních zvyklostí.
import { P, zn, stan, kopule, hrotice, sloup, schody } from './svatyne-strechy.js?v=49441c89';
import { omez } from './prostor.js?v=49441c89';

const PI = Math.PI;
const vyber = (a, los) => a[Math.min(a.length - 1, Math.floor(los * a.length))];
const olovo = 0x8d959b, zlata = 0xcf9b35, tma = 0x2f2a28, bila = 0xf2eee5;

// zdi: barvy omítky nebo kamene · kop: barvy bání · tvar: obrys báně · min: druh minaretu
export const kraje = {
  osman: { zdi: [0xe4decf, 0xd6cdba, 0xece7dc, 0xcbbfa8], kop: [olovo, 0x9aa0a3, olovo], tvar: 'polokoule', min: 'osman', okna: 0x55616a, lem: 0xc8bda6, r: .4, pocet: 1, vys: 1.15 },
  egypt: { zdi: [0xd9c49c, 0xcdb68c, 0xe2d3b2, 0xc9ab7c], kop: [0xd3bf98, 0xc8b28a, 0xdccba8], tvar: 'lomena', min: 'egypt', okna: 0x5b4a38, lem: 0xb98e62, r: .24, pocet: 1, vys: 1, pruhy: .55 },
  maghreb: { zdi: [0xefe6d6, 0xd9a684, 0xe6d2b4, 0xf3eee4], kop: [0x3f7d58], tvar: 'polokoule', min: 'maghreb', okna: 0x4a5a4c, lem: 0x3f7d58, r: 0, pocet: 0, vys: .95 },
  zaliv: { zdi: [0xf1ebdd, 0xe9ddc6, 0xf5f1e8, 0xe4d3b5], kop: [0xf1ebdd, 0x4f9a8f, 0xd9c69c, 0xf5f1e8, 0x6fa8b8], tvar: 'lomena', min: 'zaliv', okna: 0x6a7f86, lem: 0xd8c7a4, r: .27, pocet: 1, vys: 1 },
  jemen: { zdi: [0xf0e9db, 0xe6d9c0], kop: [0xf4efe4], tvar: 'polokoule', min: 'jemen', okna: 0x5a4a3a, lem: 0xf6f2ea, r: .2, pocet: 3, vys: .95 },
  persie: { zdi: [0xd2b48a, 0xc9a77a, 0xdcc4a0], kop: [0x3aa0a6, 0x2f8fa3, 0x46a99a], tvar: 'cibule', min: 'persie', okna: 0x3d5d68, lem: 0x2f86a0, r: .3, pocet: 1, vys: .85, ivan: true, kachle: true },
  mughal: { zdi: [0xf1ede4, 0xb9634a, 0xe9e2d2, 0xf4f1ea, 0xc7d6c0], kop: [0xf4f1ea, 0xf1ede4, 0x5f9a72, 0xf4f1ea], tvar: 'cibule', min: 'mughal', okna: 0x55706a, lem: 0x4f8f6a, r: .2, pocet: 3, vys: .9 },
  nusantara: { zdi: [0xf0ede2, 0xe6efe0, 0xf3e6c4, 0xdfeaea], kop: [0xb9c2c4, 0x3f9b6b, 0xd2a63c, 0x3a8fb0], tvar: 'cibule', min: 'nusantara', okna: 0x5d8a80, lem: 0x3f9b6b, r: .22, pocet: 1, vys: .95, tasky: .5 },
  afrika: { zdi: [0xefe9da, 0xe3d5b4, 0xdfe8dc, 0xf3efe6, 0xe9cfa6], kop: [0x4f9a6b, 0xc7cbc9, 0xf1ede2, 0x4f9a6b, 0xcfa03a], tvar: 'polokoule', min: 'afrika', okna: 0x5a7068, lem: 0x4f9a6b, r: .17, pocet: 1, vys: .85 },
  sahel: { zdi: [0xb58a62, 0xa97e58, 0xc09a70], kop: [], tvar: 'polokoule', min: 'sahel', okna: 0x3a2a1e, lem: 0xb58a62, r: 0, pocet: 0, vys: .9 },
};

// Štíhlý minaret: dřík, ochozy a vrchol podle kraje. `h` je celá výška, `r` poloměr dříku.
export function minaret(s, { x, z, h, r, druh, barva, lem, vrsek, jemne, dolu = 1, zlaty = zlata, pul = 0 }) {
  const n = jemne ? 14 : 7, valec = (prof, c, m = n) => s.rotace(prof, c, { x, z, n: m });
  const ochoz = (y, R, c = barva) => valec([[R * .98, y - R * .62], [R * 1.5, y - R * .08], [R * 1.56, y], [R * 1.56, y + .95], [R * 1.42, y + .95], [R * 1.42, y + .1], [R * .9, y + .1]], c);
  const hranol = (R, y0, y1, c, m = 8, u = PI / 8) => s.hranol(Array.from({ length: m }, (_, i) => [x + R * Math.sin(u + i * 2 * PI / m), z + R * Math.cos(u + i * 2 * PI / m)]), y0, y1, c);
  const ctverec = (R, y0, y1, c, zuz = 0) => s.kvadr([x - R, y0, z - R], [x + R, y1, z + R], c, { zuz });
  const okenka = (R, y, m) => { if (!jemne) return; s.povrch(P.okno); for (let i = 0; i < m; i++) s.posun([x, y, z], i * 2 * PI / m + pul, () => { s.ctyr([-.16, 0, R], [.16, 0, R], [.16, .85, R], [-.16, .85, R], tma); s.troj([-.16, .85, R], [.16, .85, R], [0, 1.1, R], tma); }); s.povrch(P.hladky); };
  const mesic = (y, v) => hrotice(s, x, y, z, v, zlaty, true, jemne);
  if (druh === 'osman') {
    const pata = h * .2, y1 = h * .74;
    s.povrch(P.kvadry); hranol(r * 1.75, -dolu, pata, barva); s.povrch(P.hladky);
    valec([[r * 1.7, pata], [r * 1.05, pata + r * 2.2], [r, pata + r * 2.4], [r * .93, y1]], barva);
    ochoz(y1, r * .93); if (h > 34) ochoz(h * .52, r * .96);
    valec([[r * .8, y1], [r * .78, h * .84], [r * .95, h * .845]], barva); okenka(r * .82, y1 + .3, 4);
    valec([[r * 1.02, h * .845], [r * .08, h]], vrsek);
    mesic(h - .1, omez(r * 1.2, .9, 2)); return;
  }
  if (druh === 'egypt') {
    s.povrch(P.kvadry);
    ctverec(r * 1.5, -dolu, h * .36, barva); s.povrch(P.hladky);
    ctverec(r * 1.95, h * .36, h * .36 + .9, lem); hranol(r * 1.35, h * .36, h * .62, barva); okenka(r * 1.27, h * .45, 8);
    ochoz(h * .62, r * 1.1); valec([[r * .85, h * .62], [r * .8, h * .8]], barva); ochoz(h * .8, r * .8);
    if (jemne) for (let i = 0; i < 6; i++) { const u = i * PI / 3; s.tyc([x + r * .6 * Math.sin(u), h * .8, z + r * .6 * Math.cos(u)], [x + r * .6 * Math.sin(u), h * .88, z + r * .6 * Math.cos(u)], .09, .09, barva, { n: 4, vicka: false }); }
    valec([[r * .35, h * .8], [r * .35, h * .88]], tma, 6);
    valec([[r * .8, h * .875], [r * .82, h * .89], [r * .4, h * .9], [r * .62, h * .935], [r * .5, h * .97], [r * .1, h]], barva); mesic(h - .1, omez(r, .7, 1.6)); return;
  }
  if (druh === 'maghreb') {
    const R = r * 1.75, Y = h * .76;
    s.povrch(P.hladky); ctverec(R, -dolu, Y, barva);
    // Síť oblouků a pás zelených kachlů
    for (let i = 0; i < 4; i++) s.posun([x, 0, z], i * PI / 2, () => {
      s.povrch(P.kachle); s.kvadr([-R * .74, Y * .56, R], [R * .74, Y * .86, R + .06], lem); s.kvadr([-R * 1.0, Y - R * .42, R], [R * 1.0, Y - .08, R + .07], lem); s.povrch(P.hladky);
      if (jemne) for (const k of [.18, .38]) { s.povrch(P.okno); s.ctyr([-.2, Y * k, R + .02], [.2, Y * k, R + .02], [.2, Y * k + 1.2, R + .02], [-.2, Y * k + 1.2, R + .02], tma); s.povrch(P.hladky); }
      const m = jemne ? 4 : 0; for (let k = 0; k <= m && m; k++) s.kvadr([-R + (2 * R - .42) * k / m, Y, R - .3], [-R + (2 * R - .42) * k / m + .42, Y + .62, R], barva);
    });
    ctverec(R * .5, Y, h * .93, barva); s.povrch(P.kachle); s.kvadr([x - R * .53, h * .885, z - R * .53], [x + R * .53, h * .92, z + R * .53], lem); s.povrch(P.hladky);
    kopule(s, { x, z, y: h * .93, r: R * .44, tvar: 'polokoule', barva, jemne: false });
    s.povrch(P.zlato); for (const [k, v] of [[.99, .3], [1.012, .22], [1.03, .15]]) s.koule([x, h * k, z], [v, v, v], zlaty, { n: 6 }); s.povrch(P.hladky); return;
  }
  if (druh === 'zaliv') {
    ctverec(r * 1.45, -dolu, h * .24, barva); hranol(r * 1.3, h * .24, h * .5, barva); okenka(r * 1.22, h * .34, 4);
    ochoz(h * .5, r * 1.05); valec([[r * .92, h * .5], [r * .86, h * .76]], barva); ochoz(h * .76, r * .84);
    valec([[r * .62, h * .76], [r * .6, h * .87], [r * .8, h * .875], [r * .8, h * .885]], barva); kopule(s, { x, z, y: h * .885, r: r * .66, h: r * 1.0, tvar: 'cibule', barva: vrsek, jemne: false }); mesic(h * .885 + r * 1.02, omez(r, .7, 1.6)); return;
  }
  if (druh === 'jemen') {
    ctverec(r * 1.4, -dolu, h * .22, barva); hranol(r * 1.25, h * .22, h * .34, barva);
    s.povrch(P.kachle); valec([[r * 1.02, h * .34], [r * .92, h * .7]], 0xb07a52); s.povrch(P.hladky);
    for (const k of [.36, .46, .56, .66]) valec([[r * 1.03, h * k], [r * 1.06, h * (k + .012)], [r * 1.02, h * (k + .024)]], lem);
    ochoz(h * .7, r * .92, lem); valec([[r * .62, h * .7], [r * .58, h * .9]], barva); kopule(s, { x, z, y: h * .9, r: r * .62, h: r * 1.1, barva: lem, jemne: false }); mesic(h * .9 + r * 1.08, omez(r * .9, .6, 1.4)); return;
  }
  if (druh === 'persie') {
    s.povrch(P.kachle); valec([[r * 1.2, -dolu], [r * 1.12, h * .1], [r * .8, h * .8]], barva); s.povrch(P.hladky);
    ochoz(h * .8, r * .8, lem); valec([[r * .6, h * .8], [r * .58, h * .91], [r * .82, h * .915], [r * .8, h * .925]], lem); kopule(s, { x, z, y: h * .925, r: r * .66, h: r * .95, tvar: 'cibule', barva: vrsek, jemne: false }); return;
  }
  if (druh === 'mughal') {
    s.povrch(P.hladky); hranol(r * 1.3, -dolu, h * .08, barva); valec([[r * 1.08, h * .08], [r * .82, h * .82]], barva);
    for (const k of [.34, .6, .82]) ochoz(h * k, r * (1.02 - .22 * k));
    if (jemne) for (let i = 0; i < 6; i++) { const u = i * PI / 3; s.tyc([x + r * .72 * Math.sin(u), h * .82, z + r * .72 * Math.cos(u)], [x + r * .72 * Math.sin(u), h * .915, z + r * .72 * Math.cos(u)], .1, .1, barva, { n: 4, vicka: false }); }
    valec([[r * .4, h * .82], [r * .4, h * .915]], tma, 6); valec([[r * 1.1, h * .912], [r * 1.12, h * .925], [r * .82, h * .93]], lem); kopule(s, { x, z, y: h * .928, r: r * .8, h: r * 1.05, tvar: 'cibule', barva: vrsek, jemne: false }); mesic(h * .928 + r * 1.08, omez(r * .8, .6, 1.4)); return;
  }
  if (druh === 'nusantara') {
    ctverec(r * 1.25, -dolu, h * .12, lem); hranol(r * 1.1, h * .12, h * .7, barva); for (const k of [.3, .5]) hranol(r * 1.18, h * k, h * k + .28, lem);
    hranol(r * 1.7, h * .7, h * .7 + .22, lem); hranol(r * 1.66, h * .7 + .22, h * .7 + 1, barva); hranol(r * .8, h * .7, h * .86, barva); okenka(r * .75, h * .73, 4);
    hranol(r * 1.15, h * .86, h * .87, lem); kopule(s, { x, z, y: h * .87, r: r * .92, h: r * 1.3, tvar: 'cibule', barva: vrsek, jemne: false, povrch: P.plech }); mesic(h * .87 + r * 1.35, omez(r * .9, .7, 1.6)); return;
  }
  if (druh === 'sahel') {
    const R = r * 2.1;
    s.povrch(P.hlina); s.kvadr([x - R, -dolu, z - R], [x + R, h * .9, z + R], barva, { zuz: R * .42 }); s.kvadr([x - R * .3, h * .86, z - R * .3], [x + R * .3, h, z + R * .3], barva, { zuz: R * .2 }); s.povrch(P.hladky);
    if (jemne) for (let k = 1; k < 5; k++) for (const u of [0, PI / 2]) s.posun([x, 0, z], u, () => { const q = R * (1 - .42 * k / 5) + .45, y = h * .9 * k / 5; for (const v of zn) s.tyc([v * R * .35, y, -q], [v * R * .35, y, q], .07, .07, 0x5a3d28, { n: 4 }); });
    return;
  }
  // Prostý zděný minaret africké mešity
  ctverec(r * 1.2, -dolu, h * .34, barva); hranol(r * 1.1, h * .34, h * .72, barva); okenka(r * 1.03, h * .46, 4);
  hranol(r * 1.7, h * .72, h * .72 + .2, lem); hranol(r * 1.66, h * .72 + .2, h * .72 + .95, barva); hranol(r * .8, h * .72, h * .89, barva);
  kopule(s, { x, z, y: h * .89, r: r * .85, h: r * 1.05, barva: vrsek, jemne: false }); mesic(h * .89 + r * 1.02, omez(r * .9, .6, 1.4));
}

// Okna s lomeným obloukem ve dvou řadách na zdi mezi x0 a x1
function radaOken(s, { x0, x1, z, y, v, sir, roztec, barva, lem, jemne, vynech = 0 }) {
  const n = Math.max(1, Math.round((x1 - x0) / roztec)), d = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + d * (i + .5), r = sir / 2;
    if (Math.abs(x) < vynech) continue;
    if (jemne) s.kvadr([x - r - .16, y - .2, z - .05], [x + r + .16, y - .02, z + .14], lem);
    if (jemne) { s.ctyr([x - r - .14, y, z + .02], [x + r + .14, y, z + .02], [x + r + .14, y + v, z + .02], [x - r - .14, y + v, z + .02], lem); s.troj([x - r - .14, y + v, z + .02], [x + r + .14, y + v, z + .02], [x, y + v + r * 1.5 + .16, z + .02], lem); }
    s.povrch(P.okno); s.ctyr([x - r, y, z + .04], [x + r, y, z + .04], [x + r, y + v, z + .04], [x - r, y + v, z + .04], barva); s.troj([x - r, y + v, z + .04], [x + r, y + v, z + .04], [x, y + v + r * 1.35, z + .04], barva); s.povrch(P.hladky);
  }
}
// Loubí s oblouky podél průčelí
function loubi(s, { a, z0, z1, y0, y1, n, barva, lem, tvar = 1.2, jemne, sloupky = false }) {
  const d = 2 * a / n;
  for (let i = 0; i < n; i++) s.oblouk({ od: [-a + i * d, z1], po: [-a + (i + 1) * d, z1], y0, y1, sirka: d * .78, pata: y0 + (y1 - y0) * .5, tvar, hloubka: .45, c: barva, spaleta: lem, n: jemne ? 8 : 4, pevna: false });
  for (const k of zn) s.posun([0, 0, 0], 0, () => s.oblouk({ od: k > 0 ? [a, z1] : [-a, z0], po: k > 0 ? [a, z0] : [-a, z1], y0, y1, sirka: (z1 - z0) * .7, pata: y0 + (y1 - y0) * .5, tvar, hloubka: .4, c: barva, spaleta: lem, n: jemne ? 8 : 4, pevna: false }));
  s.kvadr([-a, y1 - .02, z0], [a, y1 + .3, z1 + .15], lem, { spodek: true });
  if (sloupky && jemne) for (let i = 1; i < n; i++) sloup(s, -a + i * d, z1 - .22, y0, y0 + (y1 - y0) * .5, .16, lem);
}
const cimburi = (s, a, b, y, c, jemne, krok = 1.15) => {
  if (!jemne) { for (const [x0, z0, x1, z1] of [[-a, b - .3, a, b], [-a, -b, a, -b + .3], [-a, -b, -a + .3, b], [a - .3, -b, a, b]]) s.kvadr([x0, y, z0], [x1, y + .5, z1], c); return; }
  for (const [u, X, Z] of [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]]) s.posun([0, 0, 0], u, () => { const n = Math.min(34, Math.max(2, Math.round(2 * X / krok))), d = 2 * X / n; for (let i = 0; i < n; i++) s.troj([-X + d * (i + .08), y - .02, Z], [-X + d * (i + .92), y - .02, Z], [-X + d * (i + .5), y + krok * .72, Z - .02], c); s.kvadr([-X, y - .02, Z - .22], [X, y + .3, Z - .03], c); });
};

// q: w, l, h výška zdí, kraj, los, los2, jemne, dolu, pred volné místo před průčelím;
// bez `cely` také stred, polomer a rohy uvnitř půdorysu z mapy.
// Portál před zdí v rovině z = 0: lomený výklenek, boky a římsa. Nad nižší zdí má i záda.
function portal(s, { pw, ph, h, vyst, zed, lem, plocha, tmavy = 0x4f3a28, kachle, jemne, dolu = .3, dvere }) {
  s.povrch(kachle ? P.kachle : P.hladky);
  s.oblouk({ od: [-pw, vyst], po: [pw, vyst], y0: 0, y1: ph, sirka: pw * 1.32, pata: ph * .49, tvar: 1.35, hloubka: vyst - .02, c: plocha, spaleta: kachle ? zed : lem, tma: tmavy, n: jemne ? 12 : 5 });
  s.povrch(P.hladky);
  for (const k of zn) s.kvadr([k > 0 ? pw - .02 : -pw, -dolu, -.02], [k > 0 ? pw : -pw + .02, ph, vyst], zed);
  s.kvadr([-pw, ph - .02, -.4], [pw, ph + .3, vyst + .05], lem);
  if (ph > h + .4) s.kvadr([-pw, h - .4, -1], [pw, ph, -.02], zed);
  if (dvere) { const d = omez(pw * .42, .6, 1.5), y = Math.min(3.1, ph * .4); s.povrch(P.prkna); s.kvadr([-d, 0, 0], [d, y, .09], 0x5f4530); s.povrch(P.hladky); }
}

export function mesita(s, q) {
  const t = kraje[q.kraj] || kraje.zaliv, { w, l, jemne, los, los2, cely } = q, m = Math.min(w, l), a = w / 2, b = l / 2;
  const zed = q.zed ?? vyber(t.zdi, los), kop = vyber(t.kop.length ? t.kop : [zed], los2), h = q.h, plocha = Math.sqrt(w * l), hlina = q.kraj === 'sahel';
  const vysMin = omez((6.5 + 1.12 * plocha) * t.vys + h * .3, h * 1.6, q.kraj === 'osman' ? 60 : 46), rMin = omez(vysMin * .034, .55, 1.7);
  const pruhy = t.pruhy && los < t.pruhy;
  let rohy = q.rohy || [];
  if (cely) {
    const e = rMin * 1.9, zadni = hlina ? 0 : 1;
    rohy = q.kraj === 'persie' ? [] : q.kraj === 'mughal' ? [[a - e, b - e], [-a + e, b - e], [a - e, -b + e], [-a + e, -b + e]] : [[a - e, b - e], [-a + e, b - e], [a - e, -b + e * zadni]];
    // Zdi
    s.povrch(hlina ? P.hlina : pruhy ? P.vrstvy : ['osman', 'egypt'].includes(q.kraj) ? P.kvadry : P.hladky);
    s.kvadr([-a, -q.dolu, -b], [a, h, b], zed, { zuz: hlina ? h * .09 : 0 });
    s.povrch(P.hladky);
    if (hlina) {
      // Pilíře se špičkami a řady trámků trčících ze zdi
      s.povrch(P.hlina);
      for (const [u, X, Z] of [[0, a, b], [PI, a, b], [PI / 2, b, a], [-PI / 2, b, a]]) s.posun([0, 0, 0], u, () => {
        const n = Math.max(2, Math.round(2 * X / 3.1));
        for (let i = 0; i <= n; i++) { const x = (-X + 2 * X * i / n) * .97; s.povrch(P.hlina); s.kvadr([x - .5, -q.dolu, Z - h * .09 - .4], [x + .5, h + .3, Z + .28], zed, { zuz: .12 }); s.rotace([[.42, h + .28], [.34, h + 1], [.05, h + 1.75]], zed, { x, z: Z - h * .09 + .1, n: jemne ? 6 : 4 }); }
        s.povrch(P.hladky);
        if (jemne) for (let i = 0; i < n; i++) for (const y of [h * .45, h * .78]) { const x = (-X + 2 * X * (i + .5) / n) * .97; s.tyc([x, y, Z - h * .09], [x, y, Z + .55 - h * .06], .07, .06, 0x5a3d28, { n: 4 }); }
      });
      s.povrch(P.prkna); s.kvadr([-.75, 0, b - .1], [.75, Math.min(2.3, h * .7), b + .05], 0x6b4a30); s.povrch(P.hladky);
    } else {
      const loub = q.kraj !== 'persie' && q.kraj !== 'maghreb' && l > 8 && w > 7, hv = Math.min(h - .5, 4.6);
      const d = omez(l * .16, 1.8, 4.5), radOken = h > 6.4 ? 2 : 1, sir = omez(.55 + m * .02, .6, 1.3);
      for (const [u, X, Z, celo] of [[0, a, b, 1], [PI, a, b, 0], [PI / 2, b, a, 0], [-PI / 2, b, a, 0]]) s.posun([0, 0, 0], u, () => {
        for (let k = 0; k < radOken; k++) { const y = radOken > 1 ? h * (.12 + .46 * k) : h * .2; radaOken(s, { x0: -X * .92, x1: X * .92, z: Z, y: Math.max(.7, y), v: h * (radOken > 1 ? .2 : .36), sir, roztec: 3.1, barva: t.okna, lem: t.lem, jemne, vynech: celo && !k ? w * .2 : 0 }); }
        if (t.kachle) { s.povrch(P.kachle); s.kvadr([-X, h - .7, Z], [X, h - .1, Z + .05], t.lem); s.povrch(P.hladky); }
        else s.kvadr([-X - .1, h - .28, Z - .1], [X + .1, h, Z + .12], t.lem);
      });
      if (q.kraj === 'nusantara' && los2 < t.tasky) { /* střecha níž */ } else if (['egypt', 'maghreb', 'zaliv', 'afrika', 'jemen'].includes(q.kraj)) cimburi(s, a, b, h, q.kraj === 'maghreb' ? zed : t.lem, jemne);
      else for (const [x0, z0, x1, z1] of [[-a, b - .25, a, b], [-a, -b, a, -b + .25], [-a, -b, -a + .25, b], [a - .25, -b, a, b]]) s.kvadr([x0, h - .02, z0], [x1, h + .55, z1], zed);
      // Vchod
      if (t.ivan) {
        // Vysoký portál s lomeným výklenkem a párem štíhlých minaretů
        const pw = omez(w * .2, 2.2, 7), ph = h * 1.5, hl = omez(pw * .4, .9, 2.6);
        s.povrch(P.kachle);
        s.oblouk({ od: [-pw, b + .5], po: [pw, b + .5], y0: 0, y1: ph, sirka: pw * 1.36, pata: ph * .5, tvar: 1.35, hloubka: hl, c: t.lem, spaleta: zed, tma: 0x35606e, n: jemne ? 12 : 6 });
        s.kvadr([-pw, 0, b - hl], [-pw + .02, ph, b + .5], zed); s.kvadr([pw - .02, 0, b - hl], [pw, ph, b + .5], zed); s.kvadr([-pw, ph - .02, b - hl - .3], [pw, ph + .4, b + .55], t.lem); s.kvadr([-pw, h, b - hl - .3], [pw, ph, b - hl], zed); s.povrch(P.hladky);
        for (const k of zn) minaret(s, { x: k * (pw + rMin * .7), z: b - .1, h: vysMin, r: rMin * .8, druh: 'persie', barva: zed, lem: t.lem, vrsek: kop, jemne, dolu: q.dolu });
      } else if (loub && q.pred > 2 && ['osman', 'mughal', 'nusantara', 'afrika', 'zaliv'].includes(q.kraj)) {
        const n = 2 * Math.max(1, Math.round(w / 8)) + 1, z1 = b + Math.min(d, q.pred - .5);
        loubi(s, { a: a * .94, z0: b, z1, y0: 0, y1: hv, n, barva: zed, lem: t.lem, tvar: q.kraj === 'osman' ? 1.12 : 1.3, jemne });
        if (q.kraj === 'osman' && jemne) for (let i = 0; i < n; i++) kopule(s, { x: -a * .94 + 1.88 * a * (i + .5) / n, z: (b + z1) / 2, y: hv + .28, r: Math.min(z1 - b, 1.88 * a / n) * .44, h: Math.min(z1 - b, 1.88 * a / n) * .36, barva: kop, jemne: false });
      } else {
        s.posun([0, 0, b], 0, () => portal(s, { pw: omez(w * .13, 1, 3), ph: h * 1.12, h, vyst: .5, zed, lem: t.lem, plocha: pruhy ? t.lem : zed, jemne }));
      }
      s.povrch(P.prkna); s.kvadr([-omez(w * .06, .7, 1.4), 0, b], [omez(w * .06, .7, 1.4), Math.min(3, h * .6), b + .08], 0x5f4530); s.povrch(P.hladky);
    }
  }
  if (!cely && q.portal && !hlina) {
    const { bod: [x, z], uhel, delka, zem } = q.portal, pw = omez(delka * .2, 1.1, t.ivan ? 6.5 : 3.4);
    s.posun([x, zem, z], uhel, () => portal(s, { pw, ph: t.ivan ? omez(h * 1.4, pw * 2.2, pw * 3.4) : omez(h * 1.1, pw * 2, pw * 3.6), h: h - zem, vyst: t.ivan ? 1.1 : .55, zed, lem: t.lem, plocha: t.kachle || pruhy ? t.lem : zed, kachle: t.kachle, tmavy: t.kachle ? 0x35606e : undefined, jemne, dolu: 1.2, dvere: true }));
  }
  const [cx, cz] = q.stred || [0, 0], R = cely ? m / 2 : q.polomer;
  // Střechy: zelené jehlany v Maroku, stupňovité tašky v Indonésii, jinak báně
  if (q.kraj === 'maghreb') {
    if (cely) { const n = Math.max(1, Math.round(l / 8)); for (let i = 0; i < n; i++) s.posun([0, 0, -b + l * (i + .5) / n], 0, () => stan(s, { a: a * .88, b: l / n * .46, y: h + .1, h: Math.min(a, l / n) * .34, vrch: .02, prohyb: 0, barva: t.lem, jemne: false })); }
    else s.posun([cx, 0, cz], 0, () => stan(s, { a: R * .7, y: h - .2, h: R * .42, prohyb: 0, barva: t.lem, jemne: false }));
  } else if (q.kraj === 'nusantara' && cely && los2 < t.tasky) {
    // Tradiční střecha ve třech stupních nad sebou
    const cihlova = vyber([0xa8553a, 0x8f4a35, 0x3f7a5a], los); let y = h, A = a * 1.08, B = b * 1.08; const n = m > 9 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const posl = i === n - 1, hs = Math.min(A, B) * (posl ? 1 : .42);
      stan(s, { a: A, b: B, y, h: hs, vrch: posl ? .02 : .62, prohyb: .1, barva: cihlova, okraj: bila, presah: .5, jemne });
      if (!posl) { A *= .62; B *= .62; s.kvadr([-A + .25, y + hs - .1, -B + .25], [A - .25, y + hs + .9, B - .25], bila); y += hs + .85; A *= 1.13; B *= 1.13; } else y += hs;
    }
    hrotice(s, 0, y - .1, 0, omez(m * .12, .9, 2.4), 0xd8dcdc, true, jemne);
  } else if (t.r) {
    const r = omez(R * 2 * t.r * (q.kraj === 'osman' ? 1 : .92 + .25 * los2), .9, 15), zeb = t.tvar === 'lomena' && los2 > .4 ? 14 : 0, buben = omez(r * (t.tvar === 'cibule' ? .42 : .3), .4, 3.4);
    const ban = (x, z, r, b2 = buben) => kopule(s, { x, z, y: h - .05, r, h: r * (t.tvar === 'polokoule' ? .86 : 1.05), tvar: t.tvar, barva: kop, buben: b2, barvaBubnu: t.kachle ? t.lem : zed, okna: t.okna, zebra: zeb, jemne, povrch: t.kachle ? P.kachle : q.kraj === 'nusantara' ? P.plech : P.hladky, hrot: zlata, mesic: true });
    if (q.kraj === 'osman' && cely && r > 3) s.hranol(Array.from({ length: 8 }, (_, i) => [cx + r * 1.12 * Math.sin(PI / 8 + i * PI / 4), cz + r * 1.12 * Math.cos(PI / 8 + i * PI / 4)]), h - .1, h + r * .16, zed);
    ban(cx, cz, r);
    if (q.kraj === 'osman' && cely && r > 3 && jemne) for (const x of zn) for (const z of zn) kopule(s, { x: x * (a - r * .24), z: z * (b - r * .24), y: h, r: r * .2, h: r * .17, barva: kop, buben: .4, barvaBubnu: zed, jemne: false });
    if (t.pocet > 1 && w > r * 5) for (const k of zn) ban(cx + k * (cely ? w * .31 : r * 2.4), cz, r * (q.kraj === 'jemen' ? .9 : .7), buben * .75);
  }
  if (t.min && !t.ivan) {
    // Malá modlitebna má jeden minaret, velké mešity dva až čtyři.
    const n = hlina ? 1 : plocha > 34 ? (q.kraj === 'osman' || q.kraj === 'mughal' ? 4 : 2) : plocha > 21 && ['osman', 'mughal', 'zaliv', 'afrika', 'nusantara'].includes(q.kraj) ? 2 : 1;
    const mista = hlina && cely ? [[0, b - .6]] : rohy.slice(0, n);
    for (const [x, z] of mista) minaret(s, { x, z, h: vysMin * (hlina ? .52 : 1), r: rMin, druh: t.min, barva: q.kraj === 'mughal' && zed === 0xc7d6c0 ? bila : zed, lem: t.lem, vrsek: q.kraj === 'osman' ? olovo : kop, jemne, dolu: q.dolu });
  }
  if (cely && !hlina && q.pred > .6) schody(s, { z: b + (q.pred > 2 && l > 8 && w > 7 && !t.ivan && q.kraj !== 'maghreb' && q.kraj !== 'egypt' && q.kraj !== 'jemen' ? Math.min(omez(l * .16, 1.8, 4.5), q.pred - .5) : .5), w: omez(w * .3, 1.6, 7), y: .18, n: 1, hl: .4, barva: 0xbdb5a6 });
}

// Sikhská gurudvára: bílé zdi, žebrované báně a vysoký stožár se šafránovou látkou
export function gurudvara(s, q) {
  const { w, l, jemne, cely, los } = q, h = q.h, a = w / 2, b = l / 2, m = Math.min(w, l), [cx, cz] = q.stred || [0, 0], R = cely ? m / 2 : q.polomer, zlaty = q.zlaty || los < .3, kop = zlaty ? 0xd9a93f : bila;
  if (cely) {
    s.kvadr([-a, -q.dolu, -b], [a, q.zlaty ? h * .42 : h, b], bila);
    if (q.zlaty) { s.povrch(P.zlato); s.kvadr([-a, h * .42, -b], [a, h, b], 0xd9a93f); s.povrch(P.hladky); }
    for (const [u, X, Z, celo] of [[0, a, b, 1], [PI, a, b, 0], [PI / 2, b, a, 0], [-PI / 2, b, a, 0]]) s.posun([0, 0, 0], u, () => {
      const rad = h > 6.4 ? 2 : 1;
      for (let k = 0; k < rad; k++) radaOken(s, { x0: -X * .94, x1: X * .94, z: Z, y: h * (rad > 1 ? .1 + .47 * k : .18), v: h * (rad > 1 ? .24 : .4), sir: 1.2, roztec: 2.6, barva: 0x5a7a86, lem: 0xd9b45a, jemne, vynech: celo && !k ? 1.5 : 0 });
      s.kvadr([-X - .3, h - .3, Z - .1], [X + .3, h, Z + .35], 0xe4c98a);
    });
    for (const [x0, z0, x1, z1] of [[-a, b - .25, a, b], [-a, -b, a, -b + .25], [-a, -b, -a + .25, b], [a - .25, -b, a, b]]) s.kvadr([x0, h - .02, z0], [x1, h + .8, z1], bila);
    s.povrch(P.prkna); s.kvadr([-1, 0, b], [1, Math.min(3, h * .6), b + .08], 0x6f4a2a); s.povrch(P.hladky);
  }
  const r = omez(R * .52, 1.2, 7), Rr = q.rohy || [[a * .82, b * .82], [-a * .82, b * .82], [a * .82, -b * .82], [-a * .82, -b * .82]];
  kopule(s, { x: cx, z: cz, y: h, r, h: r * 1.05, tvar: 'cibule', barva: kop, buben: r * .5, barvaBubnu: bila, okna: 0x5a7a86, zebra: 14, jemne, povrch: zlaty ? P.zlato : P.hladky, hrot: zlata });
  for (const [x, z] of Rr.slice(0, 4)) {
    const k = r * .34;
    if (jemne) for (let i = 0; i < 6; i++) { const u = i * PI / 3; s.tyc([x + k * .8 * Math.sin(u), h, z + k * .8 * Math.cos(u)], [x + k * .8 * Math.sin(u), h + k * 1.9, z + k * .8 * Math.cos(u)], .09, .09, bila, { n: 4, vicka: false }); }
    s.rotace([[k * .5, h], [k * .5, h + k * 1.9]], 0xb9b2a4, { x, z, n: 6 }); s.rotace([[k * 1.2, h + k * 1.85], [k * 1.2, h + k * 2], [k * .9, h + k * 2.05]], bila, { x, z, n: 8 });
    kopule(s, { x, z, y: h + k * 2, r: k * .95, h: k, tvar: 'cibule', barva: kop, jemne: false, povrch: zlaty ? P.zlato : P.hladky, hrot: zlata });
  }
  if (q.pred > 2 && cely) { const v = omez(h * 2.2, 12, 26), x = a * .8, z = b + Math.min(1.6, q.pred - .6); s.tyc([x, -.5, z], [x, v, z], .2, .13, 0xe8872c, { n: 8, vicka: false }); hrotice(s, x, v, z, 1.1, 0xd8dcdc, false, jemne); const p = [[x, v - .4, z], [x, v - 2, z], [x + 2.2, v - 1.5, z + .2]]; s.troj(...p, 0xe8872c); s.troj(p[0], p[2], p[1], 0xe8872c); }
}
