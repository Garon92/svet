// Slavné věže. Osy jako v pamatky-modely.js: x doprava, y nahoru, z před průčelí,
// jednotky jsou metry. Zdroje rozměrů viz docs/planeta-pamatky.md.
const PI = Math.PI, zn = [-1, 1];

// Kotouč a mezikruží čelem k +z, na ciferníky a znaky.
function kotouc(s, [x, y, z], r, c, n = 32) {
  for (let i = 0; i < n; i++) {
    const a = 2 * PI * i / n, b = 2 * PI * (i + 1) / n;
    s.troj([x, y, z], [x + r * Math.cos(a), y + r * Math.sin(a), z], [x + r * Math.cos(b), y + r * Math.sin(b), z], c);
  }
}
function mezikruzi(s, [x, y, z], r0, r1, c, n = 32) {
  const B = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a), z];
  for (let i = 0; i < n; i++) {
    const a = 2 * PI * i / n, b = 2 * PI * (i + 1) / n;
    s.ctyr(B(r0, a), B(r1, a), B(r1, b), B(r0, b), c);
  }
}
// Čtyři stejné strany věže
const kolem = (s, f) => { for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => f(i)); };

// ── Zvonice svatého Marka v Benátkách ───────────────────────
export function campanile(s) {
  const cihla = 0xa9583b, stin = 0x8a4530, kamen = 0xe8e1d2, tma = 0x3d342e, med = 0x6f9c88, zlato = 0xe2b13c, mramor = 0xc58f7c;
  const R = 6.05;
  s.kvadr([-R - 1.2, -.6, -R - 1.2], [R + 1.2, .32, R + 1.2], kamen);
  s.kvadr([-R - .55, .3, -R - .55], [R + .55, .95, R + .55], kamen, { zuz: .35 });
  // Cihlový dřík: na každé straně pět lizén a mezi nimi čtyři slepé oblouky
  s.kvadr([-R + .5, .9, -R + .5], [R - .5, 50, R - .5], stin);
  const kraj = i => -R + i * (2 * R - 1.25) / 4;
  kolem(s, strana => {
    for (let i = 0; i < 5; i++) s.kvadr([kraj(i), .9, R - .55], [kraj(i) + 1.25, 49.9, R], cihla);
    for (let i = 0; i < 4; i++) {
      s.oblouk({ od: [kraj(i) + 1.25, R], po: [kraj(i + 1), R], y0: 46.6, y1: 49.9, sirka: kraj(1) - kraj(0) - 1.25, pata: 47.6, hloubka: .48, c: cihla, spaleta: stin, tma: stin, n: 6, pevna: false });
      // Okénka osvětlují rampu, po které se nahoru dalo vyjet i na koni.
      if (i === 1 || i === 2) for (let k = 0; k < 6; k++) {
        const y = 6 + 7 * k + (strana + i % 2 * 2) * 1.75, x = (kraj(i) + 1.25 + kraj(i + 1)) / 2;
        s.kvadr([x - .24, y, R - .5], [x + .24, y + 1.25, R - .44], tma);
      }
    }
  });
  // Bílé patro se zvony
  s.kvadr([-R - .2, 49.9, -R - .2], [R + .2, 51, R + .2], kamen, { spodek: true });
  s.kvadr([-R - .55, 51, -R - .55], [R + .55, 51.7, R + .55], kamen, { spodek: true });
  s.kvadr([-R + .1, 51.7, -R + .1], [R - .1, 55, R - .1], kamen);
  s.kvadr([-R + 1.7, 55, -R + 1.7], [R - 1.7, 63, R - 1.7], tma);
  kolem(s, () => {
    s.kvadr([-R + .1, 55, R - 1.5], [-R + 1.35, 63, R - .1], kamen);
    for (let i = 0; i < 4; i++) {
      const a = -R + 1.35 + i * (2 * R - 2.7) / 4, b = a + (2 * R - 2.7) / 4;
      s.oblouk({ od: [a, R - .15], po: [b, R - .15], y0: 55, y1: 63, sirka: b - a - .55, pata: 60.2, hloubka: 1.35, c: kamen, spaleta: s.krat(kamen, .82), n: 8 });
      s.kvadr([a + .1, 56.1, R - .7], [b - .1, 56.3, R - .5], kamen);
    }
  });
  for (const [r, y0, y1] of [[R + .15, 63, 64], [R + .6, 64, 64.7], [R + .35, 64.7, 65.1]]) s.kvadr([-r, y0, -r], [r, y1, r], kamen, { spodek: true });
  kolem(s, () => {
    s.kvadr([-R - .2, 66.15, R], [R + .2, 66.4, R + .28], kamen);
    for (let i = 0; i <= 12; i++) s.kvadr([-R + i * R / 6 - .1, 65.1, R + .04], [-R + i * R / 6 + .1, 66.15, R + .24], kamen);
  });
  // Cihlová nástavba s reliéfy: lev svatého Marka a postava Benátek
  const Q = 5.15;
  s.kvadr([-Q, 65.1, -Q], [Q, 73.4, Q], cihla);
  kolem(s, i => {
    for (const x of zn) s.kvadr([x * (Q - .45) - .5, 65.1, Q - .4], [x * (Q - .45) + .5, 73.4, Q + .12], kamen);
    s.kvadr([-3.7, 66.7, Q], [3.7, 72.4, Q + .08], s.krat(kamen, .86));
    const z = Q + .2;
    if (i % 2 === 0) {
      s.koule([-.2, 69.3, z], [1.75, .72, .3], kamen, { n: 14 });
      s.koule([1.75, 70.2, z + .05], [.78, .82, .36], kamen, { n: 12 });
      for (const x of [-1.6, -.9, .8]) s.tyc([x, 69, z], [x - .1, 67.4, z], .24, .18, kamen, { n: 6 });
      s.kvadr([1.5, 67.3, z - .1], [2.6, 68.5, z + .16], kamen);
      s.tyc([-.3, 69.7, z], [-1.9, 71.7, z], .5, .12, kamen, { n: 6, zplost: .5 });
      s.tyc([-1.9, 69.4, z], [-2.9, 70.6, z], .13, .1, kamen, { n: 5 });
    } else {
      s.tyc([0, 67.3, z], [0, 70.2, z], 1.15, .6, kamen, { n: 10, zplost: .35 });
      s.koule([0, 71.1, z], [.42, .52, .3], kamen, { n: 10 });
      for (const x of zn) s.tyc([x * .6, 70, z], [x * 1.7, 69.6, z], .2, .14, kamen, { n: 6 });
    }
  });
  for (const [r, y0, y1] of [[Q + .3, 73.4, 74.1], [Q + .75, 74.1, 74.7]]) s.kvadr([-r, y0, -r], [r, y1, r], kamen, { spodek: true });
  // Měděný jehlan a zlatý anděl
  const J = Q + .3;
  s.kvadr([-J, 74.7, -J], [J, 94.4, J], med, { zuz: J - .3 });
  kolem(s, () => {
    for (const t of [-.72, -.24, .24, .72]) s.tyc([J * t, 74.9, J], [.3 * t, 94.2, .3], .09, .05, s.krat(med, .84), { n: 4, vicka: false });
    s.tyc([J, 74.7, J], [.3, 94.4, .3], .2, .1, s.krat(med, 1.12), { n: 5, vicka: false });
  });
  s.koule([0, 94.8, 0], [.55, .55, .55], zlato, { n: 12 });
  s.rotace([[.62, 95.2], [.5, 96], [.3, 96.9], [.36, 97.3], [.14, 97.7]], zlato, { n: 10 });
  s.koule([0, 98.05, 0], [.25, .31, .25], zlato, { n: 10 });
  for (const x of zn) s.ctyr([x * .12, 96.7, -.15], [x * 1.25, 96.4, -.45], [x * 1.05, 98.3, -.5], [x * .2, 97.6, -.2], zlato), s.ctyr([x * .2, 97.6, -.2], [x * 1.05, 98.3, -.5], [x * 1.25, 96.4, -.45], [x * .12, 96.7, -.15], zlato);
  s.tyc([.3, 97.3, 0], [.75, 98.5, .25], .1, .07, zlato, { n: 5 });
  // Loggetta u paty věže
  const Z = R + .55, K = R + 6.6;
  s.kvadr([-7.45, -.3, Z - 1], [7.45, .55, K + .7], kamen);
  s.kvadr([-7, .55, Z - 1], [7, 6.2, K - .9], mramor);
  for (let i = 0; i < 3; i++) s.oblouk({ od: [-4.65 + i * 3.1, K - .35], po: [-1.55 + i * 3.1, K - .35], y0: .55, y1: 5.6, sirka: 2.15, pata: 3.3, hloubka: .52, c: mramor, spaleta: kamen, tma, n: 8 });
  for (const x of zn) s.kvadr([Math.min(x * 4.65, x * 7), .55, K - .9], [Math.max(x * 4.65, x * 7), 5.6, K - .35], mramor);
  for (const x of [-6.7, -4.95, -4.35, -1.85, -1.25, 1.25, 1.85, 4.35, 4.95, 6.7]) s.rotace([[.24, .55], [.2, .8], [.17, 4.8], [.25, 5.2]], kamen, { x, z: K - .05, n: 8 });
  s.kvadr([-7.2, 5.2, K - 1.1], [7.2, 5.8, K + .25], kamen, { spodek: true });
  s.kvadr([-7, 5.8, Z - 1], [7, 7.9, K - .15], mramor);
  for (let i = 0; i < 3; i++) s.kvadr([-4.2 + i * 3.1, 6.1, K - .15], [-2 + i * 3.1, 7.6, K - .06], kamen);
  s.kvadr([-7.25, 7.9, Z - 1], [7.25, 8.3, K + .1], kamen, { spodek: true });
  s.kvadr([-7.1, 9, K - .3], [7.1, 9.2, K], kamen);
  for (let i = 0; i <= 14; i++) s.kvadr([-7 + i - .08, 8.3, K - .25], [-7 + i + .08, 9, K - .08], kamen);
}

// ── Big Ben ─────────────────────────────────────────────────
export function bigben(s) {
  const kamen = 0xcdb68b, stin = 0xa48e67, tma = 0x3f3a33, zlato = 0xd9ab3a, modra = 0x1f3558, cifernik = 0xf5f1e2, krov = 0x586369, svetlejsi = 0x6d7a80;
  const R = 6.1;
  s.kvadr([-R - 1.15, -.8, -R - 1.15], [R + 1.15, 1.2, R + 1.15], kamen);
  s.kvadr([-R - .8, 1.2, -R - .8], [R + .8, 3.4, R + .8], kamen, { zuz: .35 });
  s.kvadr([-R + .75, 3.2, -R + .75], [R - .75, 50.5, R - .75], stin);
  // Nárožní pilíře a tři pole svislých žeber s úzkými okny
  kolem(s, () => {
    s.kvadr([-R - .45, 3, R - 1.5], [-R + 1.5, 50.5, R + .45], kamen);
    for (let i = 1; i < 9; i++) {
      const x = -R + 1.5 + i * (2 * R - 3) / 9, sila = i % 3 ? .13 : .34, z = i % 3 ? R - .42 : R - .1;
      s.kvadr([x - sila, 3.2, R - .8], [x + sila, 49.4, z], kamen);
    }
    for (let k = 0; k < 6; k++) {
      const y = 4.6 + k * 7.5;
      s.kvadr([-R + 1.4, y + 6.05, R - .8], [R - 1.4, y + 7.1, R - .22], kamen, { spodek: true });
      for (let i = 0; i < 9; i++) {
        const x = -R + 1.5 + (i + .5) * (2 * R - 3) / 9;
        s.kvadr([x - .29, y + .7, R - .76], [x + .29, y + 5.1, R - .7], tma);
      }
    }
  });
  // Patro s ciferníky je širší než dřík.
  for (const [r, y0, y1] of [[R + .55, 49.4, 50.2], [R + .95, 50.2, 51]]) s.kvadr([-r, y0, -r], [r, y1, r], kamen, { spodek: true });
  const C = R + .75, S = 55.4;
  s.kvadr([-C, 51, -C], [C, 61, C], kamen);
  kolem(s, () => {
    s.kvadr([-C - .5, 50.6, C - 1.2], [-C + 1.2, 61.6, C + .5], kamen);
    s.kvadr([-4.55, S - 4.5, C], [4.55, S + 4.5, C + .12], zlato);
    s.kvadr([-4.2, S - 4.15, C + .1], [4.2, S + 4.15, C + .18], modra);
    const z = C + .2;
    kotouc(s, [0, S, z], 3.5, zlato, 40);
    kotouc(s, [0, S, z + .02], 3.32, cifernik, 40);
    mezikruzi(s, [0, S, z + .04], 2.25, 2.36, modra, 40);
    mezikruzi(s, [0, S, z + .04], 3.12, 3.22, modra, 40);
    // Římské číslice zdálky splynou v čárky
    const ruka = (uhel, od, po, w, w2, zz, c) => {
      const u = Math.sin(uhel), v = Math.cos(uhel), B = (r, q) => [r * u + q * v, S + r * v - q * u, zz];
      s.ctyr(B(od, -w), B(od, w), B(po, w2), B(po, -w2), c);
    };
    for (let i = 0; i < 12; i++) ruka(i * PI / 6, 2.44, 3.04, i % 3 ? .12 : .2, i % 3 ? .12 : .2, z + .05, modra);
    for (let i = 0; i < 12; i++) ruka(i * PI / 6 + PI / 12, .5, 2.2, .025, .025, z + .03, s.krat(cifernik, .72));
    ruka(10.15 * PI / 6, -.7, 2.05, .17, .1, z + .08, modra);
    ruka(9 * PI / 30, -.9, 3.05, .12, .06, z + .1, modra);
    kotouc(s, [0, S, z + .12], .26, modra, 12);
    // Zlatý pás a malé štíty nad ciferníkem
    s.kvadr([-C + 1.2, 60.15, C], [C - 1.2, 60.75, C + .16], zlato);
    for (let i = 0; i < 7; i++) { const x = -4.5 + i * 1.5; s.troj([x - .7, 61.4, C + .3], [x + .7, 61.4, C + .3], [x, 62.9, C + .3], kamen); s.troj([x + .7, 61.4, C + .3], [x - .7, 61.4, C + .3], [x, 62.9, C + .3], kamen); }
  });
  s.kvadr([-C - .55, 61, -C - .55], [C + .55, 61.6, C + .55], kamen, { spodek: true });
  // Zvonové patro s úzkými lomenými okny
  const P = C - .75;
  s.kvadr([-P + 1.4, 61.6, -P + 1.4], [P - 1.4, 68, P - 1.4], tma);
  kolem(s, () => {
    for (let i = 0; i < 7; i++) {
      const w = 2 * P / 7, a = -P + i * w;
      s.oblouk({ od: [a, P], po: [a + w, P], y0: 61.6, y1: 68, sirka: w - .55, pata: 65.6, tvar: 1.5, hloubka: 1, c: kamen, spaleta: stin, n: 6 });
    }
    // Nárožní věžičky
    s.posun([-C + .3, 0, C - .3], 0, () => {
      s.kvadr([-.75, 61.6, -.75], [.75, 66, .75], kamen);
      s.kvadr([-.95, 66, -.95], [.95, 66.35, .95], zlato, { spodek: true });
      s.kvadr([-.7, 66.35, -.7], [.7, 70.6, .7], krov, { zuz: .66 });
      s.koule([0, 70.8, 0], [.2, .3, .2], zlato, { n: 8 });
    });
  });
  s.kvadr([-P - .4, 68, -P - .4], [P + .4, 68.6, P + .4], zlato, { spodek: true });
  // Litinová střecha s vikýři, prosklená lucerna a špice
  const strecha = (r0, y0, r1, y1, c) => s.kvadr([-r0, y0, -r0], [r0, y1, r0], c, { zuz: r0 - r1 });
  strecha(P + .2, 68.6, 3.2, 79.4, krov);
  kolem(s, () => {
    for (const [y, r, pocet] of [[70.2, 5.4, 4], [74.2, 4.15, 3]]) for (let i = 0; i < pocet; i++) {
      const x = (i - (pocet - 1) / 2) * 2.1;
      s.kvadr([x - .5, y, r - 1.6], [x + .5, y + 1.3, r + .55], svetlejsi);
      s.kvadr([x - .3, y + .2, r + .55], [x + .3, y + 1.1, r + .58], tma);
      for (const [a, b] of [[x - .62, x + .62], [x + .62, x - .62]]) s.troj([a, y + 1.3, r + .56], [b, y + 1.3, r + .56], [x, y + 2.5, r + .56], zlato);
    }
    s.tyc([P + .2, 68.6, P + .2], [3.2, 79.4, 3.2], .16, .13, zlato, { n: 5, vicka: false });
  });
  s.kvadr([-3.5, 79.4, -3.5], [3.5, 80, 3.5], zlato, { spodek: true });
  s.kvadr([-2, 80, -2], [2, 84, 2], 0xe9e6cf);
  kolem(s, () => {
    for (let i = 0; i < 4; i++) { const w = 1.5, a = -3 + i * w; s.oblouk({ od: [a, 3], po: [a + w, 3], y0: 80, y1: 84, sirka: 1.08, pata: 82.4, tvar: 1.4, hloubka: .4, c: svetlejsi, spaleta: krov, n: 4 }); }
  });
  s.kvadr([-3.35, 84, -3.35], [3.35, 84.5, 3.35], zlato, { spodek: true });
  strecha(3.1, 84.5, .22, 93.6, krov);
  kolem(s, () => {
    s.tyc([3.1, 84.5, 3.1], [.22, 93.6, .22], .12, .08, zlato, { n: 5, vicka: false });
    s.kvadr([-.5, 85.6, 1.4], [.5, 86.9, 3.1], svetlejsi);
    for (const [a, b] of [[-.62, .62], [.62, -.62]]) s.troj([a, 86.9, 3.12], [b, 86.9, 3.12], [0, 88.1, 3.12], zlato);
  });
  s.koule([0, 94, 0], [.42, .42, .42], zlato, { n: 10 });
  s.tyc([0, 94, 0], [0, 96.3, 0], .1, .05, zlato, { n: 6 });
  s.kvadr([-.5, 95.2, -.06], [.5, 95.4, .06], zlato);
}

// ── Šikmá věž v Pise ────────────────────────────────────────
export function sikmaVez(s) {
  const mramor = 0xe7e3d8, sedy = 0xc6c3ba, stin = 0xa9a59b, tma = 0x54504a;
  // Prohlubeň kolem paty: chodník a kamenný prstenec
  s.rotace([[11.6, -.5], [11.6, .5], [11.1, .5], [11.1, .06], [7, .06]], sedy, { n: 40 });
  // Naklání se k jihu o necelé čtyři stupně. Místní osa z míří také k jihu.
  s.natoc(3.97 * PI / 180, 0, 0, () => {
    const B = (r, k, n) => [r * Math.sin(2 * PI * k / n), r * Math.cos(2 * PI * k / n)];
    const prstenec = (r0, r1, y0, y1, c, n = 45) => s.rotace([[r0, y0], [r1, y0], [r1, y1], [r0, y1]], c, { n });
    // Přízemí s patnácti slepými oblouky na polosloupech
    s.rotace([[7.95, -1.4], [7.95, .5], [7.55, .8]], sedy, { n: 45 });
    s.rotace([[7.2, .5], [7.2, 11.6]], mramor, { n: 45, patro: 6 });
    for (let k = 0; k < 15; k++) {
      const [x, z] = B(7.45, k, 15);
      s.rotace([[.42, .8], [.34, 1.2], [.31, 8], [.46, 8.7]], mramor, { x, z, n: 8 });
      s.oblouk({ od: B(7.62, k, 15), po: B(7.62, k + 1, 15), y0: 8.7, y1: 11.7, sirka: 2.5, pata: 8.8, hloubka: .42, c: mramor, spaleta: sedy, n: 8 });
      // Kosočtverec v poli oblouku, na západě dveře
      s.posun([0, 0, 0], 2 * PI * (k + .5) / 15, () => {
        const q = 7.22;
        s.ctyr([0, 7.5, q], [.6, 8.25, q], [0, 9, q], [-.6, 8.25, q], stin);
        if (k === 11) s.kvadr([-.8, .8, q - .2], [.8, 4.4, q + .08], tma);
      });
    }
    prstenec(7, 7.95, 11.6, 12.4, sedy);
    // Šest ochozů, v každém třicet sloupků
    for (let p = 0; p < 6; p++) {
      const y = 12.4 + p * 5.88;
      s.rotace([[6.3, y], [6.3, y + 5.88]], sedy, { n: 45 });
      for (let k = 0; k < 30; k++) {
        const [x, z] = B(7.5, k, 30);
        s.rotace([[.25, y], [.17, y + .3], [.155, y + 3], [.27, y + 3.4]], mramor, { x, z, n: 6 });
        s.oblouk({ od: B(7.68, k, 30), po: B(7.68, k + 1, 30), y0: y + 3.4, y1: y + 5.2, sirka: 1.22, pata: y + 3.45, hloubka: .4, c: mramor, spaleta: sedy, n: 6 });
        if (k % 5 === p % 5) s.posun([0, 0, 0], 2 * PI * (k + .5) / 30, () => s.kvadr([-.35, y + .2, 6.1], [.35, y + 2.5, 6.36], tma));
      }
      prstenec(6.2, 7.95, y + 5.2, y + 5.55, sedy);
      prstenec(6.2, 7.8, y + 5.55, y + 5.88, mramor);
    }
    // Zvonice je užší, zvony visí v šesti velkých obloucích.
    const Y = 47.7;
    s.rotace([[4.6, Y], [4.6, 54.2]], tma, { n: 24 });
    for (let k = 0; k < 12; k++) {
      const velky = k % 2 === 0;
      s.oblouk({ od: B(6.1, k, 12), po: B(6.1, k + 1, 12), y0: Y, y1: 54.2, sirka: velky ? 2.05 : 1.15, pata: velky ? 51.4 : 50.4, hloubka: 1, c: k % 2 ? sedy : mramor, spaleta: stin, n: 8 });
      const [x, z] = B(6.18, k, 12);
      s.rotace([[.2, Y], [.17, Y + .4], [.16, 53.3], [.26, 53.8]], mramor, { x, z, n: 6 });
      if (velky) s.posun([0, 0, 0], 2 * PI * (k + .5) / 12, () => s.rotace([[.62, 49.6], [.45, 50.3], [.34, 51], [.12, 51.3]], 0x6b6a4d, { x: 0, z: 5.3, n: 10 }));
    }
    prstenec(4.4, 6.45, 54.2, 54.75, mramor, 36);
    prstenec(4.4, 6.3, 54.75, 55.1, sedy, 36);
    s.rotace([[6.3, 55.05], [0, 55.1]], sedy, { n: 36 });
    s.rotace([[5.9, 56.15], [6.05, 56.15]], sedy, { n: 36 });
    for (let k = 0; k < 24; k++) { const [x, z] = B(6, k, 24), [u, v] = B(6, k + 1, 24); s.tyc([x, 55.1, z], [x, 56.15, z], .05, .05, stin, { n: 4, vicka: false }); s.tyc([x, 56.15, z], [u, 56.15, v], .05, .05, stin, { n: 4, vicka: false }); }
  });
}

// ── Tokyo Tower ─────────────────────────────────────────────
export function tokyoTower(s) {
  const oranz = 0xdc4a22, bila = 0xf1efe8, okna = 0x3e4d5a, beton = 0xb9b6ae, cihla = 0xb98379;
  // Sedm stejně vysokých pruhů, dole i nahoře oranžový
  const barva = y => Math.floor(Math.min(332, y) / 47.56) % 2 ? bila : oranz;
  const pas = (p, r, w) => s.tyc(p, r, w, w, barva((p[1] + r[1]) / 2), { n: 4, vicka: false });
  // Vzdálenost nárožních nosníků od osy. Do 97 metrů podle řezů v mapě.
  const profil = [[0, 44], [14, 39], [28, 33.6], [42, 28.4], [54, 24], [66, 20.2], [77, 17.2], [88, 15], [98, 13.4], [110, 12], [122, 10.9], [134, 10], [146, 9.3],
    [157, 8.6], [168, 7.9], [179, 7.2], [190, 6.6], [201, 6], [212, 5.4], [223, 4.9], [234, 4.4], [246, 3.9]];
  const w = y => { let i = 1; while (i < profil.length - 1 && profil[i][0] < y) i++; const [a, b] = [profil[i - 1], profil[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
  const vzpery = (A, B, sila, vodorovne = true) => {
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      pas(A[i], B[i], sila);
      pas(A[i], B[j], sila * .5); pas(A[j], B[i], sila * .5);
      if (vodorovne) pas(B[i], B[j], sila * .6);
    }
  };
  // Čtyři příhradové nohy, od 54 metrů jediný dřík
  for (const i of zn) for (const j of zn) {
    const rez = y => { const v = w(y), t = 7.4 - .032 * y; return [[i * v, y, j * v], [i * v, y, j * (v - t)], [i * (v - t), y, j * (v - t)], [i * (v - t), y, j * v]]; };
    s.kvadr([i * 40.3 - 4.6, -1, j * 40.3 - 4.6], [i * 40.3 + 4.6, 4.2, j * 40.3 + 4.6], beton, { zuz: .5 });
    const patra = [3.5, 14, 28, 42, 54];
    for (let k = 1; k < patra.length; k++) vzpery(rez(patra[k - 1]), rez(patra[k]), .62);
  }
  kolem(s, () => {
    // Oblouk mezi nohama a příhradový pás nad ním
    let a, b;
    for (let i = 0; i <= 16; i++) {
      const u = (i / 16 - .5) * 2, y = 24 + 17.5 * Math.sqrt(1 - u * u * .98), z = w(y) - .6;
      const p = [u * (w(24) - 6.6), y, z], q = [u * (w(24) - 5.4), y + 2.6, w(y + 2.6) - .6];
      if (a) { pas(a, p, .34); pas(b, q, .34); pas(a, q, .18); pas(b, p, .18); }
      a = p; b = q;
    }
    for (let i = 0; i < 6; i++) {
      const v = w(46) - 6, x = -v + i * v / 3, x1 = x + v / 3, z = w(46), z1 = w(54), q = z1 / z;
      pas([x, 46, z], [x1, 46, z], .3); pas([x, 46, z], [x1 * q, 54, z1], .22); pas([x1, 46, z], [x * q, 54, z1], .22); pas([x * q, 54, z1], [x1 * q, 54, z1], .36);
    }
  });
  const ctverec = y => { const v = w(y); return [[-v, y, v], [v, y, v], [v, y, -v], [-v, y, -v]]; };
  const patra = profil.map(p => p[0]).filter(y => y >= 54);
  for (let k = 1; k < patra.length; k++) vzpery(ctverec(patra[k - 1]), ctverec(patra[k]), patra[k] < 100 ? .62 : patra[k] < 150 ? .5 : .36);
  // Výtahová šachta
  for (const [y0, y1] of [[20, 47.5], [47.5, 95], [95, 145]]) s.kvadr([-2.7, y0, -2.7], [2.7, y1, 2.7], s.smes(barva((y0 + y1) / 2), 0xd3d6d6, .55));
  s.kvadr([-1.5, 157, -1.5], [1.5, 247, 1.5], 0xd3d6d6);
  // Dvoupatrová vyhlídka ve 150 metrech a malá ve 250 metrech
  s.kvadr([-11.6, 144.6, -11.6], [11.6, 146.6, 11.6], bila, { spodek: true, zuz: -1.2 });
  s.kvadr([-12.8, 146.6, -12.8], [12.8, 156.4, 12.8], bila);
  kolem(s, () => { for (const y of [147.7, 152.3]) { s.kvadr([-12, y, 12.8], [12, y + 2.6, 12.9], okna); for (let i = 0; i <= 12; i++) s.kvadr([-12 + 2 * i - .1, y, 12.9], [-12 + 2 * i + .1, y + 2.6, 12.98], bila); } });
  s.kvadr([-11, 156.4, -11], [11, 158.4, 11], bila, { zuz: 1.4 });
  s.rotace([[4.2, 245.6], [6.1, 247.4], [6.1, 248.3]], bila, { n: 16 });
  s.rotace([[6.05, 248.3], [6.05, 250.9]], okna, { n: 16 });
  s.rotace([[6.2, 250.9], [6.2, 252], [4.6, 253.2], [0, 253.3]], bila, { n: 16 });
  // Anténa se zužuje po stupních
  for (const [r0, r1, y0, y1] of [[2.5, 2.1, 253, 268], [1.75, 1.5, 268, 285.4], [1.5, 1.2, 285.4, 302], [.75, .6, 302, 318], [.3, .12, 318, 332.9]]) {
    s.tyc([0, y0, 0], [0, y1, 0], r0, r1, barva((y0 + y1) / 2), { n: 8, vicka: false });
    s.rotace([[0, y0], [r0 + .5, y0], [r0 + .5, y0 + .5], [0, y0 + .5]], barva(y0 + 1), { n: 10 });
  }
  // Budova mezi nohama podle půdorysu z mapy
  s.kvadr([-38.4, -.5, -22.6], [38, 19.4, 23.4], cihla);
  s.kvadr([16.4, -.5, 23.4], [38, 14.6, 29.6], cihla);
  s.kvadr([-38.7, 19.4, -22.9], [38.3, 20.2, 23.7], 0xd8d4cb, { spodek: true });
  s.jenVidet(() => {
    for (let k = 0; k < 4; k++) {
      const y = 1.6 + k * 4.6;
      if (k < 3) { s.kvadr([18.2, y, 29.6], [36.2, y + 2.4, 29.68], okna); s.kvadr([38, y, 23.8], [38.08, y + 2.4, 28.8], okna); }
      s.kvadr([-36.6, y, 23.4], [k === 3 ? 36.2 : 16.2, y + 2.4, 23.48], okna); s.kvadr([-36.6, y, -22.68], [36.2, y + 2.4, -22.6], okna);
      s.kvadr([38, y, -20.8], [38.08, y + 2.4, 21.6], okna); s.kvadr([-38.48, y, -20.8], [-38.4, y + 2.4, 21.6], okna);
    }
  });
}

// ── Tchaj-pej 101 ───────────────────────────────────────────
export function taipei101(s) {
  const sklo = 0x5d8f8d, pas = 0x93b8b1, kov = 0xc6d3ce, stin = 0x3c6264, zlato = 0xcdb676;
  // Rohy mají dva zářezy, aby se vítr lépe rozrazil.
  const obrys = (r, q = .085 * r) => {
    const b = [];
    for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const roh = [[r, r - 2 * q], [r - q, r - 2 * q], [r - q, r - q], [r - 2 * q, r - q], [r - 2 * q, r]].map(([x, z]) => [i * x, j * z]);
      b.push(...(i * j > 0 ? roh : roh.reverse()));
    }
    return b;
  };
  const patro = (y0, y1, r0, r1) => {
    const m = y0 + (y1 - y0) * .3, r = r0 + (r1 - r0) * .3;
    s.hranol(obrys(r0), y0, m, pas, { horni: obrys(r), vrch: null });
    s.hranol(obrys(r), m, y1, sklo, { horni: obrys(r1), vrch: null });
  };
  const deska = (r, y0, y1, c = kov) => { s.hranol(obrys(r), y0, y1, c); s.hranol(obrys(r), y0 - .02, y0, stin, { vrch: null }); };
  s.hranol(obrys(30.4), -1, 6, kov);
  // Dolních 25 pater se směrem nahoru zužuje.
  for (let i = 0; i < 24; i++) { const y = 6 + i * 4.25, r = t => 29.6 - 7.4 * t / 24; patro(y, y + 4.25, r(i), r(i + 1)); }
  deska(23.4, 108, 110);
  // Osm dílů po osmi patrech se naopak rozevírá jako květ bambusu.
  const V = 34.4;
  for (let d = 0; d < 8; d++) {
    const y0 = 110 + d * V, r = t => 22 + 4.3 * t / 8;
    for (let i = 0; i < 8; i++) patro(y0 + i * (V - 1.6) / 8, y0 + (i + 1) * (V - 1.6) / 8, r(i), r(i + 1));
    deska(26.9, y0 + V - 1.6, y0 + V);
    // Ozdoby žu-i uprostřed stran a na rozích
    kolem(s, () => {
      s.posun([0, y0 + V - 3.6, 26.35], 0, () => { s.rotace([[0, -.35], [2.2, -.35], [2.2, .35], [0, .35]], kov, { n: 14 }); });
      s.kvadr([-2.3, y0 + V - 5.8, 25.6], [2.3, y0 + V - 1.4, 26.75], kov, { zuz: .5, zuzZ: 0 });
      mezikruzi(s, [0, y0 + V - 3.6, 26.8], .7, 1.5, zlato, 18);
    });
  }
  // Čtyři mince nad podnoží
  kolem(s, () => {
    s.kvadr([-5.4, 102.6, 21.6], [5.4, 113.4, 23.3], kov, { zuz: 1.2, zuzZ: 0 });
    mezikruzi(s, [0, 108, 23.36], 2.4, 4.8, zlato, 28);
    s.kvadr([-1.2, 106.8, 23.3], [1.2, 109.2, 23.4], stin);
  });
  // Vršek ze zužujících se stupňů a špice
  const Y = 110 + 8 * V;
  for (const [r, y0, y1, n] of [[16.5, Y, Y + 15, 4], [14, Y + 15, Y + 31, 4], [11, Y + 31, 439, 3], [7.4, 439, 449.2, 2]]) {
    for (let i = 0; i < n; i++) patro(y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n, r, r);
    deska(r + .7, y1 - .9, y1);
  }
  for (let i = 0; i < 6; i++) {
    const y = 449.2 + i * 6.8, r = 3.6 - .42 * i;
    s.rotace([[r * .82, y], [r, y + 5.9], [r + .5, y + 5.9], [r + .5, y + 6.8], [0, y + 6.8]], i % 2 ? kov : pas, { n: 12 });
  }
  s.rotace([[.9, 490], [.75, 499], [.2, 508]], kov, { n: 8 });
}
