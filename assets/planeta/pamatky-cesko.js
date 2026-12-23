// České památky. Osy jako v pamatky-modely.js: x doprava, y nahoru, z před průčelí,
// jednotky jsou metry. Zdroje rozměrů a co je odhad, viz docs/planeta-pamatky.md.
const PI = Math.PI, zn = [-1, 1];
const kolem = (s, f) => { for (let i = 0; i < 4; i++) s.posun([0, 0, 0], i * PI / 2, () => f(i)); };
const osm = (r, x = 0, z = 0) => Array.from({ length: 8 }, (_, i) => [x + r * Math.sin(PI / 8 + i * PI / 4), z + r * Math.cos(PI / 8 + i * PI / 4)]);

// ── Petřínská rozhledna ─────────────────────────────────────
// Osmiboká příhradová věž z natřené oceli, uvnitř roura výtahu a kolem ní dvě točitá
// schodiště. Nohy stojí vně světlého přízemního pavilonu a procházejí okrajem jeho střechy.
export function rozhledna(s) {
  const ocel = 0xa4aaac, svetla = 0xc4c9c8, zed = 0xeee4cd, okna = 0x46545c, sklo = 0xa9b8bb, plech = 0x8f999b, spodni = 0x596266, tabule = 0x7a2228;
  const profil = [[0, 14.3], [5.2, 12.2], [9.2, 10.7], [13, 9.4], [16.6, 8.3], [20, 7.5], [24.4, 6.05], [29, 5.2], [33.6, 4.55], [38.2, 4.05], [42.8, 3.6], [47, 3.3], [50.4, 3.1]];
  const r = y => { let i = 1; while (i < profil.length - 1 && profil[i][0] < y) i++; const [a, b] = [profil[i - 1], profil[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
  const pas = (p, q, w) => s.tyc(p, q, w, w, ocel, { n: 4, vicka: false });
  const kruh = (y, R = r(y)) => osm(R).map(([x, z]) => [x, y, z]);
  const stran = f => { for (let i = 0; i < 8; i++) s.posun([0, 0, 0], i * PI / 4, () => f(i)); };
  const komoly = (r0, y0, r1, y1, c) => { const A = kruh(y0, r0), B = kruh(y1, r1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; s.ctyr(A[i], A[j], B[j], B[i], c); } };
  const S = Math.sin(PI / 8), C = Math.cos(PI / 8);
  // Pavilon s nízkou plechovou střechou
  s.hranol(osm(12), -1, 4.7, zed);
  s.hranol(osm(12.15), -1, .7, 0xc9c0ac);
  s.hranol(osm(13), 4.7, 5, plech, { vrch: null, spodek: true });
  komoly(13, 5, 3.6, 7.7, plech);
  s.hranol(osm(3.6), 7.6, 7.9, plech);
  s.jenVidet(() => stran(i => {
    const z = 12 * C;
    for (const x of i % 4 ? [-2.8, 0, 2.8] : [-3.3, 3.3]) {
      s.kvadr([x - .75, 1, z], [x + .75, 3.7, z + .07], 0xf4efe2);
      s.kvadr([x - .6, 1.15, z + .07], [x + .6, 3.55, z + .1], okna);
      s.kvadr([x - .04, 1.15, z + .1], [x + .04, 3.55, z + .13], 0xf4efe2);
    }
    if (i % 4 === 0) {
      s.kvadr([-1.1, 0, z], [1.1, 3, z + .07], 0x3f342c);
      for (const x of zn) s.kvadr([x * 1.9 - .45, 1.3, z], [x * 1.9 + .45, 3.2, z + .08], tabule);
    }
    // Litinové vzpěry rozvírají horní konec každé nohy pod okap
    for (const x of zn) {
      let a;
      for (let k = 0; k <= 5; k++) {
        const u = k / 5 * PI / 2, y = 1.8 + 2.8 * Math.sin(u), v = r(y), p = [x * (v * S - 2.5 * (1 - Math.cos(u))), y, v * C];
        if (a) pas(a, p, .1);
        a = p;
      }
    }
  }));
  // Nohy na kamenných patkách, příhrady a vodorovné věnce
  for (const [x, z] of osm(14.3)) s.kvadr([x - .6, -1, z - .6], [x + .6, .35, z + .6], 0xb9b2a4);
  for (let k = 1; k < profil.length; k++) {
    const A = kruh(profil[k - 1][0]), B = kruh(profil[k][0]), w = k < 5 ? .19 : .14;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      pas(A[i], B[i], w);
      if (k > 1) { pas(B[i], B[j], w * .7); pas(A[i], B[j], w * .5); pas(A[j], B[i], w * .5); }
    }
  }
  // Výtah a schodiště, každé oběhne osu devětkrát
  s.rotace([[1.15, 7.8], [1.15, 50.6]], svetla, { n: 10 });
  for (const faze of [0, PI]) {
    let a;
    for (let k = 0; k <= 108; k++) {
      const u = k / 12 * 2 * PI + faze, y = 5 + k / 108 * 45.4, p = [2.2 * Math.sin(u), y, 2.2 * Math.cos(u)];
      if (a) { s.tyc(a, p, .22, .22, svetla, { n: 4, vicka: false }); s.tyc([a[0] * 1.2, a[1] + 1, a[2] * 1.2], [p[0] * 1.2, p[1] + 1, p[2] * 1.2], .05, .05, ocel, { n: 3, vicka: false }); }
      a = p;
    }
  }
  // Spodní ochoz ve 20 metrech nesou vzpěry, uprostřed je zasklená místnost
  s.hranol(osm(10), 19.6, 20, svetla, { spodek: true });
  { const A = kruh(16.6), B = kruh(19.6, 9.7); for (let i = 0; i < 8; i++) pas(A[i], B[i], .13); }
  {
    const h = osm(9.85);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [h[i], h[(i + 1) % 8]], q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (const d of [.12, 1.15]) s.tyc([a[0], 20 + d, a[1]], [b[0], 20 + d, b[1]], .05, .05, svetla, { n: 3, vicka: false });
      for (let k = 0; k < 6; k++) for (const [t0, t1] of [[k / 6, (k + 1) / 6], [(k + 1) / 6, k / 6]]) { const [x0, z0] = q(t0), [x1, z1] = q(t1); s.tyc([x0, 20.12, z0], [x1, 21.15, z1], .03, .03, svetla, { n: 3, vicka: false }); }
    }
  }
  s.hranol(osm(7.4), 20, 21, svetla, { spodek: true });
  s.hranol(osm(7.3), 21, 23.1, sklo, { spodek: true });
  for (const [x, z] of osm(7.35)) s.kvadr([x - .12, 21, z - .12], [x + .12, 23.1, z + .12], svetla);
  s.hranol(osm(7.8), 23.1, 23.4, svetla, { vrch: null, spodek: true });
  komoly(7.8, 23.4, 6, 24.2, plech);
  // Vyhlídková kabina v 51 metrech, zespodu tmavá, nad parapetem kolem dokola okna
  komoly(3.15, 48.6, 4.9, 50.5, spodni);
  s.hranol(osm(4.9), 50.5, 52.1, svetla, { vrch: plech });
  s.hranol(osm(4.75), 52.1, 53.9, okna, { spodek: true });
  { const A = osm(4.82); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; for (const t of [0, .5]) { const x = A[i][0] + (A[j][0] - A[i][0]) * t, z = A[i][1] + (A[j][1] - A[i][1]) * t; s.kvadr([x - .09, 52.1, z - .09], [x + .09, 53.9, z + .09], svetla); } } }
  s.hranol(osm(5.05), 53.9, 54.2, svetla, { vrch: null, spodek: true });
  komoly(5.05, 54.2, 1.5, 55.1, plech);
  s.rotace([[1.3, 55], [1.3, 56.9], [1.5, 56.9], [.5, 57.6]], svetla, { n: 8 });
  // Stožár s anténami
  s.tyc([0, 57.4, 0], [0, 65.5, 0], .32, .1, ocel, { n: 5 });
  for (let k = 0; k < 5; k++) { const y = 58.4 + k * 1.35, w = .95 - k * .12; s.kvadr([-w, y, -.06], [w, y + .5, .06], svetla); s.kvadr([-.06, y, -w], [.06, y + .5, w], svetla); }
}

// ── Pražské gotické brány ───────────────────────────────────
// Čtvercová věž s průjezdem v ose z, ochozem s cimbuřím, čtyřmi věžičkami a dlátkovou střechou.
function brana(s, { a, b, prujezd, pata, klenba, ochoz, vrch, kamen, strecha, vezicka, sochy, schodiste, hladkyZad }) {
  const tmavsi = s.krat(kamen, .74), svetlejsi = s.krat(kamen, 1.12), stin = 0x2f2b27, zlata = 0xd3a63f;
  // Průjezd s lomeným obloukem a pilíře po stranách
  const strana = f => { s.posun([0, 0, 0], 0, () => f(1)); s.posun([0, 0, 0], PI, () => f(-1)); };
  // Mělká výzdoba nemá spodní stěny. Ve srážkách by zastavila každého, kdo pod ní projde.
  const zdobena = f => s.jenVidet(() => { if (hladkyZad) f(1); else strana(f); });
  s.oblouk({ od: [-a, b], po: [a, b], y0: 0, y1: klenba, sirka: prujezd, pata, tvar: 1.18, hloubka: 2 * b, c: kamen, spaleta: tmavsi, n: 12 });
  s.posun([0, 0, 0], PI, () => s.oblouk({ od: [-a, b], po: [a, b], y0: 0, y1: klenba, sirka: prujezd, pata, tvar: 1.18, hloubka: .2, c: kamen, spaleta: tmavsi, n: 12 }));
  for (const x of zn) s.kvadr([Math.min(x * a, x * prujezd / 2), -1, -b + .01], [Math.max(x * a, x * prujezd / 2), klenba, b - .01], kamen);
  s.kvadr([-a, klenba, -b], [a, ochoz, b], kamen, { spodek: true });
  const vyska = ochoz - klenba;
  // Římsy, u mostecké věže pás znaků nad obloukem a dvě patra vysokých oken s kružbou
  for (const y of [klenba, klenba + vyska * .5, ochoz - .5]) {
    s.kvadr([-a - .25, y, -b - .25], [a + .25, y + .4, b + .25], svetlejsi, { spodek: true });
  }
  if (hladkyZad) s.jenVidet(() => s.posun([0, 0, 0], PI, () => { for (const y of [klenba + 3, klenba + vyska * .5 + 2.4]) for (const x of [-.42, .42]) { s.kvadr([x * a - .62, y, b], [x * a + .62, y + 3, b + .1], svetlejsi, { spodek: true }); s.kvadr([x * a - .42, y + .2, b + .1], [x * a + .42, y + 2.8, b + .13], stin); } }));
  zdobena(() => {
    const barvy = [0xb63a32, 0xe0c36a, 0x3d5f94, 0xe9e2d2, 0x55714c];
    if (sochy) for (let i = 0; i < 9; i++) { const x = -a * .8 + i * a * .2; s.kvadr([x - .36, klenba - 1.25, b], [x + .36, klenba - .3, b + .13], barvy[i * 3 % 5], { spodek: true }); }
    for (const [y, h] of [[klenba + .9, vyska * .5 - 1.7], [klenba + vyska * .5 + .9, vyska * .5 - 2.3]]) for (const x of [-.56, 0, .56]) {
      const v = x ? .9 : 1.05, X = x * a;
      s.kvadr([X - v - .22, y, b], [X + v + .22, y + h, b + .16], svetlejsi, { spodek: true });
      s.kvadr([X - v, y + .3, b + .16], [X + v, y + h * .76, b + .2], x || y > klenba + vyska * .4 ? stin : tmavsi);
      s.troj([X - v, y + h * .76, b + .2], [X + v, y + h * .76, b + .2], [X, y + h - .15, b + .2], x || y > klenba + vyska * .4 ? stin : tmavsi);
      s.kvadr([X - .07, y + .3, b + .2], [X + .07, y + h * .8, b + .27], svetlejsi);
    }
    // Sedící panovníci a světec nad obloukem
    if (sochy) for (const [x, h] of [[-.56, 2.1], [0, 2.7], [.56, 2.1]]) {
      const y = klenba + .9;
      s.rotace([[.62, y], [.55, y + h * .5], [.34, y + h * .78]], 0xd9ccb0, { x: x * a, z: b + .55, n: 8 });
      s.koule([x * a, y + h * .9, b + .55], [.24, .29, .24], 0xe3d6bb, { n: 8 });
      s.kvadr([x * a - .2, y + h * 1.0, b + .37], [x * a + .2, y + h * 1.09, b + .73], zlata);
    }
  });
  s.jenVidet(() => { for (const x of zn) for (const [y, h] of [[klenba + 2, 3.2], [klenba + vyska * .5 + 1.6, 3.2]]) s.kvadr([Math.min(x * a, x * (a + .05)), y, -.5], [Math.max(x * a, x * (a + .05)), y + h, .5], stin); });
  // Úzké točité schodiště v přístavku u boku
  if (schodiste) { const [x, z, w, d, y] = schodiste; s.kvadr([x - w, -1, z - d], [x + w, y, z + d], kamen); s.hranol([[x - w - .2, z - d - .2], [x + w, z - d - .2], [x + w, z + d + .2], [x - w - .2, z + d + .2]].reverse(), y, y + .3, svetlejsi); s.ctyr([x - w - .2, y + .3, z - d - .2], [x - w - .2, y + .3, z + d + .2], [x + w, y + 2.4, z + d + .2], [x + w, y + 2.4, z - d - .2], strecha); for (const k of [.3, .6, .85]) s.kvadr([x - w - .03, y * k, z - .25], [x - w + .02, y * k + 1.3, z + .25], stin); }
  // Ochoz s cimbuřím
  s.kvadr([-a - .55, ochoz - .1, -b - .55], [a + .55, ochoz + .3, b + .55], svetlejsi, { spodek: true });
  const zub = (x0, x1, z0, z1, h) => s.kvadr([x0, ochoz + .3, z0], [x1, ochoz + .3 + h, z1], kamen, { spodek: true });
  for (const k of zn) {
    zub(-a - .5, a + .5, Math.min(k * (b + .5), k * (b + .15)), Math.max(k * (b + .5), k * (b + .15)), .8);
    zub(Math.min(k * (a + .5), k * (a + .15)), Math.max(k * (a + .5), k * (a + .15)), -b - .15, b + .15, .8);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * a * .36, z = (i - 2) * b * .36;
      zub(x - .45, x + .45, Math.min(k * (b + .5), k * (b + .15)), Math.max(k * (b + .5), k * (b + .15)), 1.7);
      zub(Math.min(k * (a + .5), k * (a + .15)), Math.max(k * (a + .5), k * (a + .15)), z - .45, z + .45, 1.7);
    }
  }
  // Nárožní věžičky vyrůstají ze zdi pod ochozem
  for (const x of zn) for (const z of zn) {
    const X = x * (a - .1), Z = z * (b - .1), R = 1.15;
    s.rotace([[.15, ochoz - 4.2], [R, ochoz - 1.8], [R, ochoz + vezicka * .42], [R + .22, ochoz + vezicka * .42 + .1], [R + .22, ochoz + vezicka * .42 + .4]], kamen, { x: X, z: Z, n: 8 });
    for (let i = 0; i < 4; i++) { const u = i * PI / 2 + (x * z > 0 ? 0 : PI / 2), dx = Math.sin(u), dz = Math.cos(u); if (dx * x < -.5 || dz * z < -.5) continue; s.kvadr([X + dx * R - .18, ochoz + 1.3, Z + dz * R - .18], [X + dx * R + .18, ochoz + 2.9, Z + dz * R + .18], stin); }
    s.rotace([[R + .3, ochoz + vezicka * .42 + .4], [.1, ochoz + vezicka]], strecha, { x: X, z: Z, n: 8 });
    s.koule([X, ochoz + vezicka + .15, Z], [.2, .26, .2], zlata, { n: 8 });
  }
  // Dlátková střecha: široký dole, nahoře dlouhý hřeben
  const y0 = ochoz + .3, y1 = vrch - 1.6, u = a - .75, v = b - .75, hr = u * .62;
  const P = [[-u, y0, v], [u, y0, v], [u, y0, -v], [-u, y0, -v]], L = [-hr, y1, 0], R = [hr, y1, 0];
  s.ctyr(P[0], P[1], R, L, strecha); s.ctyr(P[2], P[3], L, R, strecha);
  s.troj(P[1], P[2], R, strecha); s.troj(P[3], P[0], L, strecha); s.ctyr(P[3], P[2], P[1], P[0], strecha);
  s.tyc(L, R, .16, .16, plechHrebenu, { n: 5 });
  for (const q of [L, R]) { s.tyc(q, [q[0], vrch, 0], .07, .03, zlata, { n: 5 }); s.koule([q[0], y1 + .75, 0], [.24, .24, .24], zlata, { n: 8 }); }
  // Vikýře po obou stranách
  strana(() => {
    const t = .3, z = v * (1 - t), y = y0 + (y1 - y0) * t;
    for (const x of [-.42, .42]) { s.kvadr([x * u - .5, y - .4, z - .6], [x * u + .5, y + 1, z + .35], kamen, { spodek: true }); s.kvadr([x * u - .28, y - .1, z + .35], [x * u + .28, y + .8, z + .39], stin); s.troj([x * u - .65, y + 1, z + .4], [x * u + .65, y + 1, z + .4], [x * u, y + 2.2, z + .4], strecha); s.ctyr([x * u + .65, y + 1, z + .4], [x * u + .65, y + 1, z - .9], [x * u, y + 2.2, z - 1.1], [x * u, y + 2.2, z + .4], strecha); s.ctyr([x * u - .65, y + 1, z - .9], [x * u - .65, y + 1, z + .4], [x * u, y + 2.2, z + .4], [x * u, y + 2.2, z - 1.1], strecha); }
  });
}
const plechHrebenu = 0x7d6a45;

export const mosteckaVez = s => brana(s, { a: 5.55, b: 5.55, prujezd: 8, pata: 5.4, klenba: 13.4, ochoz: 29.6, vrch: 47, kamen: 0x8f8168, strecha: 0x47474b, vezicka: 9.4, sochy: true, hladkyZad: true, schodiste: [-6.7, -.3, 1.25, 1.27, 27.2] });
export const prasnaBrana = s => brana(s, { a: 6.1, b: 6.1, prujezd: 6.36, pata: 6, klenba: 14.6, ochoz: 44, vrch: 65, kamen: 0x645a4b, strecha: 0x414449, vezicka: 11.5, sochy: false });

// ── Tančící dům ─────────────────────────────────────────────
// Osa x míří na východ a z na jih. Válcová věž stojí na nároží u řeky, skleněná vedle ní nad
// náměstím, trakt s poskakujícími okny pokračuje po nábřeží k jihu.
export function tanciciDum(s) {
  const omitka = 0xe9e4d8, spara = 0xd2cabb, sklo = 0x7fa3a6, ram = 0xeef1ee, okno = 0x44545c, beton = 0xc9c1b1, sit = 0x8d7a55;
  const patro = 3.25, dole = 4.2, vrch = 26.9;
  // Hlavní dům podél nábřeží a do náměstí
  const obrys = [[-10.2, 33], [-10.6, 17.8], [-9.4, 9], [-1.5, 6.5], [4, 4.5], [9.8, 5.6], [11.7, 23.2], [7.5, 25.5], [7.5, 32.8]];
  s.hranol(obrys, dole, vrch, omitka, { spodek: true });
  s.hranol(obrys.map(([x, z]) => [x * .93, 1.2 + z * .95]), -1, dole, 0x59636a);
  s.hranol(obrys.map(([x, z]) => [x * .86, 2 + z * .9]), vrch, vrch + 2.9, 0x9aa7ab, { spodek: true });
  // Sloupy podloubí
  for (let z = 10; z < 33; z += 4.5) s.rotace([[.45, -1], [.38, dole]], beton, { x: -10, z, n: 8 });
  // Okna vystupují z fasády a každé sedí jinak vysoko, mezi nimi běží vlnité římsy
  const stena = (A, B, n, faze) => {
    const dx = B[0] - A[0], dz = B[1] - A[1], d = Math.hypot(dx, dz), u = Math.atan2(dz, -dx) + PI / 2;
    s.posun([(A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2], Math.atan2(-dz, dx), () => {
      for (let k = 0; k < 7; k++) {
        const y0 = dole + k * patro + .75;
        for (let i = 0; i < n; i++) {
          const x = -d / 2 + (i + .5) / n * d, y = y0 + .42 * Math.sin(i * 1.7 + faze + k * .9);
          s.kvadr([x - .82, y, -.05], [x + .82, y + 1.9, .24], ram, { spodek: true });
          s.kvadr([x - .66, y + .16, .24], [x + .66, y + 1.74, .27], okno);
        }
        let a;
        for (let i = 0; i <= n * 3; i++) { const x = -d / 2 + i / n / 3 * d, p = [x, y0 - .42 + .22 * Math.sin(i * .57 + faze + k), .04]; if (a) s.tyc(a, p, .07, .07, spara, { n: 3, vicka: false }); a = p; }
      }
    });
    return u;
  };
  s.jenVidet(() => { stena([-9.4, 9], [-10.6, 17.8], 3, 0); stena([-10.6, 17.8], [-10.2, 33], 6, 1.1); stena([9.8, 5.6], [4, 4.5], 2, 2); });
  // Fred: válcová věž, nahoře se rozšiřuje a nese kovovou hlavu
  const F = [-6.6, 6.2];
  s.rotace([[4.2, dole], [4.5, 12], [4.9, 20], [5.3, vrch + .6]], omitka, { x: F[0], z: F[1], n: 28, hladce: true });
  s.hranol(Array.from({ length: 28 }, (_, i) => [F[0] + 4.25 * Math.sin(i * PI / 14), F[1] + 4.25 * Math.cos(i * PI / 14)]), dole - .06, dole + .02, omitka, { vrch: null, spodek: true });
  s.hranol(Array.from({ length: 16 }, (_, i) => [F[0] + 5.35 * Math.sin(i * PI / 8), F[1] + 5.35 * Math.cos(i * PI / 8)]), vrch + .4, vrch + .8, beton);
  for (const u of [2.5, 3.6, 4.7]) s.tyc([F[0] + 2.9 * Math.sin(u), -1, F[1] + 2.9 * Math.cos(u)], [F[0] + 2.9 * Math.sin(u), dole + .1, F[1] + 2.9 * Math.cos(u)], .75, .75, omitka, { n: 14 });
  s.jenVidet(() => { for (let k = 0; k < 7; k++) for (let i = 0; i < 6; i++) {
    const u = PI * .8 + i * PI * .155, y = dole + k * patro + .75 + .42 * Math.sin(i * 1.7 + k * .9 + 3), R = 4.2 + .045 * (y - dole);
    s.posun([F[0], 0, F[1]], u, () => { s.kvadr([-.8, y, R - .35], [.8, y + 1.9, R + .3], ram, { spodek: true }); s.kvadr([-.64, y + .16, R + .3], [.64, y + 1.74, R + .33], okno); });
  } });
  for (let i = 0; i < 9; i++) for (const smer of zn) {
    let a;
    for (let k = 0; k <= 8; k++) {
      const v = k / 8 * PI, u = i * 2 * PI / 9 + smer * v * .8, R = 3.5 * Math.sin(Math.max(.12, Math.min(PI - .25, v))), p = [F[0] + R * Math.sin(u), vrch + 3.9 - 3.4 * Math.cos(v), F[1] + R * Math.cos(u)];
      if (a) s.tyc(a, p, .1, .1, sit, { n: 3, vicka: false });
      a = p;
    }
  }
  s.rotace([[1.3, vrch + .8], [1.3, vrch + 4]], 0x6d6a60, { x: F[0], z: F[1], n: 10 });
  // Ginger: skleněné šaty se v pase zužují, sukně se rozlévá od řeky nad chodník. Každý pás má
  // výšku, poloměr a posun osy, úplně dole ho nesou šikmé sloupy.
  const G = [[-1, 4.1, 3.4, 2], [5, 5.4, 3.7, 1.6], [7.4, 4.75, 3.2, 1.8], [10.2, 3.75, 2.5, 2.1], [13, 2.9, 1.8, 2.45], [16, 2.5, 1.4, 2.6], [18.8, 2.65, 1.5, 2.6], [21.6, 2.95, 1.75, 2.5], [24.6, 3.25, 2, 2.4], [27.6, 3.45, 2.2, 2.35]], N = 20;
  const bod = (k, i) => { const [y, R, x, z] = G[k], u = i * 2 * PI / N; return [x + R * Math.sin(u), y, z + R * Math.cos(u)]; };
  for (let k = 1; k < G.length; k++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    if (k > 1) {
      s.ctyr(bod(k - 1, i), bod(k - 1, j), bod(k, j), bod(k, i), k + i & 1 ? sklo : 0x8db0b2);
      s.jenVidet(() => { s.tyc(bod(k - 1, i), bod(k, i), .06, .06, ram, { n: 3, vicka: false }); s.tyc(bod(k, i), bod(k, j), .06, .06, ram, { n: 3, vicka: false }); });
    } else if (i % 2) s.tyc(bod(0, i), bod(1, i), .38, .28, ram, { n: 6 });
  }
  const pudorysPasu = k => Array.from({ length: N }, (_, i) => { const q = bod(k, i); return [q[0], q[2]]; });
  s.hranol(pudorysPasu(1), 4.75, 5.02, beton, { vrch: null, spodek: true });
  s.hranol(pudorysPasu(G.length - 1), 27.1, 27.4, beton);
  // Terasa v pase mezi věžemi na jediné šikmé vzpěře
  s.hranol([[-2.6, 2.4], [-2.4, -2.6], [.9, -2.1], [1.4, .6]].reverse(), 15.9, 16.3, ram, { spodek: true });
  s.tyc([-.6, 12.4, .4], [-1.6, 15.9, -1.9], .3, .26, ram, { n: 6 });
  for (const [p, q] of [[[-2.6, 2.4], [-2.4, -2.6]], [[-2.4, -2.6], [.9, -2.1]]]) for (const d of [.55, 1.05]) s.jenVidet(() => s.tyc([p[0], 16.3 + d, p[1]], [q[0], 16.3 + d, q[1]], .035, .035, ram, { n: 3, vicka: false }));
}
