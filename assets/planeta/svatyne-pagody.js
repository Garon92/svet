// Věžové pagody východní Asie: jak je poznat v mapě a jak vypadají.
// Dřevěná má široké střechy nad sebou a kovový hrot, zděná krátké okapy a klenutá okna.
// Počet pater a výška jsou z mapy, když je uvádí. Jinak je hra odhadne z půdorysu.
import { P, zn, rez, schody } from './svatyne-strechy.js?v=e7a19b01';
import { omez } from './prostor.js?v=e7a19b01';

const PI = Math.PI, kamen = 0xa39d92, zlata = 0xcf9b35, tma = 0x2a2420;
const vyber = (a, los) => a[Math.min(a.length - 1, Math.floor(los * a.length))];
const lichy = n => 2 * Math.floor(n / 2) + 1;

// ── Poznávání ───────────────────────────────────────────────
// V Barmě, Thajsku a na Srí Lance se pagodou myslí stúpa, proto tu nejsou.
const druhy = { JPN: 'drevo', KOR: 'drevo', PRK: 'drevo', CHN: 'cihla', MNG: 'cihla', TWN: 'okapy', HKG: 'okapy', MAC: 'okapy', VNM: 'okapy', SGP: 'okapy', MYS: 'okapy' };
const pamatky = new Set(['monument', 'attraction', 'memorial', 'historic', 'tower']);
const chramy = new Set(['temple', 'shrine', 'religious', 'place_of_worship']);
// Výšku 3,66 m na patro doplňuje mapa sama, když zná jen počet pater. Pagoda bývá mnohem vyšší.
const patraZVysky = v => [3, 5, 7, 9, 13].find(n => Math.abs(Math.ceil(n * 3.66) - v) < .51);

export const maPagody = stat => !!druhy[stat];
// Štíhlá věž nad malým čtvercem nebo mnohoúhelníkem. Tak vypadá pagoda bez značky.
export const jeStihla = (d, o, m2) => { const m = Math.min(o.a, o.c); return m >= 3.4 && m < 38 && m > .8 * Math.max(o.a, o.c) && m2 > .68 * o.a * o.c && !d.diry?.length && (d.zdroj === 'vyska' || d.zdroj === 'model') && d.vyska + (d.hreben || 0) > 2.1 * m; };

function sestav({ stat, lat, los = .5, m, hran, H, patra }) {
  let druh = druhy[stat];
  if (druh === 'cihla' && lat < 33 && los < .75) druh = 'okapy';
  if (m < 4.2 && (H || 0) < 10 && druh === 'drevo' || m < 3) druh = 'kamen';
  let n = patra, vyska = H;
  if (druh === 'drevo') {
    n ||= H ? H > 2.05 * m && m > 9 ? 5 : 3 : m > 11.5 ? 5 : 3;
    vyska ||= omez((n < 3 ? 1.5 : n < 5 ? 2.25 : 2.75) * m, 6, 58);
    hran = 4;
  } else if (druh === 'kamen') {
    n = lichy(omez(n || (m > 3 ? 5 : 3), 3, 9)); vyska ||= 1.9 * m + .6; hran = Math.min(hran, 8);
  } else {
    const roztec = stat === 'VNM' ? omez(.16 * m + 1.4, 1.9, 5) : omez(.22 * m + 3, 3.2, 8.5);
    n ||= H ? lichy(omez(.88 * H / roztec, 3, 13)) : m > 8 ? 7 : 5;
    vyska ||= omez(n * roztec * 1.12, 7, 66);
  }
  return { stavitel: 'pagoda', nazev: 'Pagoda', strana: '', smer: [0, 1], druh, hran, patra: omez(Math.round(n), 2, 15), vez: vyska };
}

// `klid` změří vzdálenost od ulice pro auta, `clen` říká, že stavba leží uvnitř chrámového areálu.
export function vezovaPagoda(d, b, { stat, lat, los, m2, o, klid = () => 0, clen = false }) {
  const m = Math.min(o.a, o.c), znacka = b.typ === 'pagoda' || b.rodicTyp === 'pagoda';
  if (!druhy[stat] || m < 1.6 || m > 40 || m < .8 * Math.max(o.a, o.c) || m2 < .68 * o.a * o.c || d.diry?.length) return null;
  const hran = m2 > .93 * o.a * o.c || d.p.length < 6 ? 4 : d.p.length < 7 ? 6 : 8, v = d.vyska + (d.hreben || 0);
  const zMapy = d.zdroj === 'vyska' || d.zdroj === 'model', zPater = d.zdroj === 'model' && v < 2.2 * m && patraZVysky(v), stihla = jeStihla(d, o, m2);
  const nizka = !(b.levels >= 3) && !stihla && hran < 6;
  const ano = znacka ? stat !== 'VNM' && stat !== 'SGP' && stat !== 'MYS' || !nizka :
    pamatky.has(b.typ) ? b.levels >= 3 && zMapy && v > 1.9 * m :
    chramy.has(b.typ) ? (stihla && m < 26 || hran > 4 && m < 16 && zMapy && v > 1.8 * m || druhy[stat] === 'drevo' && m > .9 * Math.max(o.a, o.c) && m > 5 && m < 24 && !!zPater && v > 1.05 * m) && klid() > 9 :
    clen && stihla && m <= 26 && !b.vira && (druhy[stat] === 'drevo' ? d.p.length < 6 && m2 > .93 * o.a * o.c : hran > 4);
  if (!ano) return null;
  return sestav({ stat, lat, los, m, hran, H: zMapy && !zPater && v > 1.25 * m ? v : 0, patra: b.levels >= 2 ? b.levels : zPater || 0 });
}

// Slavná pagoda bývá v mapě poskládaná z dílů: tělo patra, širší římsa, užší tělo, zase římsa…
export function pagodaZDilu(dily, { stat, lat, los, obdelnik, obsah }) {
  if (!druhy[stat] || dily.length < 7) return null;
  const rada = [...dily].sort((a, b) => a.min - b.min || a.y - b.y), nej = dily.reduce((a, d) => obsah(d.p) > obsah(a.p) ? d : a), o = obdelnik(nej.p);
  const sirka = d => Math.max(d.x1 - d.x0, d.z1 - d.z0), x = (nej.x0 + nej.x1) / 2, z = (nej.z0 + nej.z1) / 2;
  if (!o || dily.some(d => Math.hypot((d.x0 + d.x1) / 2 - x, (d.z0 + d.z1) / 2 - z) > 2.5)) return null;
  let rimsy = 0;
  for (let i = 1; i < rada.length - 1; i++) if (sirka(rada[i]) > sirka(rada[i - 1]) + .4 && sirka(rada[i]) > sirka(rada[i + 1]) + .4) rimsy++;
  const zem = Math.min(...dily.map(d => d.min)), H = Math.max(...dily.map(d => d.y + (d.hreben || 0))) - zem, m = Math.min(o.a, o.c), m2 = obsah(nej.p);
  if (rimsy < 3 || m > 40 || H < 1.6 * m || H > 95) return null;
  return { d: nej, o, m2, volby: sestav({ stat, lat, los, m, hran: m2 > .93 * o.a * o.c ? 4 : nej.p.length === 6 ? 6 : 8, H, patra: rimsy + 1 }) };
}

// ── Modely ─────────────────────────────────────────────────
const strany = (s, n, f) => { for (let i = 0; i < n; i++) s.posun([0, 0, 0], i * 2 * PI / n, () => f(i)); };
const obrys = (n, r) => Array.from({ length: n }, (_, i) => { const u = (i + .5) * 2 * PI / n, R = r / Math.cos(PI / n); return [R * Math.sin(u), R * Math.cos(u)]; });

// Střecha dokola kolem věže: od okapu `r` ke zdi dalšího patra `r2`, nároží se zdvihá.
function plast(s, n, { r, r2, y, h, tl, zved = 0, presah, barva, podhled, prohyb = .28, povrch = P.tasky, jemne }) {
  const t = Math.tan(PI / n), nu = jemne ? n > 4 ? 4 : 6 : 2, nv = jemne ? 3 : 1, roh = q => zved * Math.abs(q) ** 3, c = r - presah;
  strany(s, n, () => {
    s.povrch(povrch);
    s.plocha((p, v) => { const R = r + (r2 - r) * v, q = 2 * p - 1; return [q * R * t, y + h * rez(v, prohyb) + roh(q) * (1 - v) ** 2, R]; }, nu, nv, barva);
    for (let i = 0; i < nu; i++) {
      const a = 2 * i / nu - 1, b = 2 * (i + 1) / nu - 1;
      s.povrch(P.hladky); s.ctyr([a * r * t, y + roh(a) - tl, r], [b * r * t, y + roh(b) - tl, r], [b * r * t, y + roh(b), r], [a * r * t, y + roh(a), r], barva);
      s.povrch(P.prkna); s.ctyr([a * c * t, y - tl + .05, c], [b * c * t, y - tl + .05, c], [b * r * t, y + roh(b) - tl, r], [a * r * t, y + roh(a) - tl, r], podhled);
    }
    s.povrch(P.hladky);
  });
}

function drevena(s, q) {
  const { vez: H, patra: n, jemne, los, los2 } = q, r0 = Math.min(q.w, q.l) / 2, korea = q.stat !== 'JPN', ruda = !korea && los < .42;
  const sloupky = korea ? 0x86422f : ruda ? 0xb0402c : vyber([0x4a382b, 0x5a4535, 0x3d3128], los2), konzole = korea ? 0x2e8270 : sloupky;
  const vypln = korea ? 0xd8c59b : ruda ? 0xf0ebdf : vyber([0xe4dccb, 0xe0d6c2, 0x7c6047], los2), dvere = korea ? 0x5d7d62 : ruda ? 0x8a3524 : 0x4a3626;
  const taska = vyber([0x62686e, 0x6d7278, 0x57605f, 0x6f8577], los2), zakl = omez(.09 * r0, .35, 1.4), uzeni = .66 + .1 * los2;
  const R = i => r0 * (1 - (1 - uzeni) * i / Math.max(1, n - 1)), B = i => .51 * R(i), strecha = i => i < n - 1 ? .42 * (R(i) - B(i + 1)) : .6 * R(i);
  let hrot = .3 * H, soucet = 0;
  for (let i = 0; i < n; i++) soucet += strecha(i);
  // Mnoho pater na malou výšku se stlačí, ať věž nepřeroste údaj z mapy.
  let zed = (H - hrot - zakl - soucet) / (n + .3), k = 1;
  if (zed < .8) { zed = .8; k = (H - hrot - zakl) / (soucet + zed * (n + .3)); }
  const S = 1.5 * B(0);
  s.povrch(P.kvadry); s.kvadr([-S, -q.dolu, -S], [S, zakl, S], kamen); s.povrch(P.hladky);
  schody(s, { z: S, w: .8 * B(0), y: zakl, hl: .28, barva: kamen, n: jemne ? undefined : 1 });
  let y = zakl;
  for (let i = 0; i < n; i++) {
    const r = R(i), b = B(i), h = zed * k * (i ? 1 : 1.3), o = y + h, e = r - b, hk = Math.min(.45 * h, .22 * e + .25), t = omez(.045 * b, .06, .2), d = .34 * b;
    s.kvadr([-b, y - .4, -b], [b, o, b], vypln);
    strany(s, 4, () => {
      const vrch = o - hk;
      s.povrch(P.dvere); s.ctyr([-d, y, b + .03], [d, y, b + .03], [d, vrch, b + .03], [-d, vrch, b + .03], dvere);
      if (jemne) for (const m of zn) { const a = m > 0 ? d + .13 * b : -b + .12 * b, c = m > 0 ? b - .12 * b : -d - .13 * b; s.ctyr([a, y + .3 * (vrch - y), b + .03], [c, y + .3 * (vrch - y), b + .03], [c, vrch - .1 * h, b + .03], [a, vrch - .1 * h, b + .03], ruda ? 0x4f7a5a : dvere); }
      s.povrch(P.hladky);
      for (const x of [-b, -d, d]) s.kvadr([x - t, y - .05, b - t], [x + t, o, b + 1.2 * t], sloupky);
      s.kvadr([-b - t, vrch - 1.6 * t, b - t], [b + t, vrch, b + 1.4 * t], sloupky);
      // Konzoly nesou široký okap, každá řada vystupuje dál.
      s.kvadr([-b - .2 * e, vrch + .25 * hk, b - t], [b + .2 * e, vrch + .55 * hk, b + .2 * e], konzole, { spodek: true });
      s.kvadr([-b - .42 * e, vrch + .6 * hk, b - t], [b + .42 * e, vrch + .92 * hk, b + .42 * e], konzole, { spodek: true });
      // Zábradlí ochozu
      if (i && jemne) {
        const g = b + .16 * e, u = y + omez(.24 * h, .3, .9);
        s.kvadr([-g, u - .08, g - .06], [g, u, g + .02], sloupky); s.kvadr([-g, u - .3, g - .05], [g, u - .24, g + .01], sloupky);
        for (let m = 0; m < 4; m++) { const x = -g + 2 * g * m / 4; s.kvadr([x - .05, y - .1, g - .06], [x + .05, u + .06, g + .04], sloupky); }
      }
    });
    const hs = strecha(i) * k;
    plast(s, 4, { r, r2: i < n - 1 ? B(i + 1) : .02, y: o, h: hs, tl: omez(.035 * r, .12, .32), zved: .07 * r, presah: e, barva: taska, podhled: sloupky, prohyb: .32, jemne });
    y = o + hs * (i < n - 1 ? .95 : .97);
  }
  // Kovový hrot: miska, devět kruhů, plamen a koule
  hrot = H - y;
  const m = omez(.055 * r0, .14, .55), bronz = los2 < .5 ? 0x5f6b5c : 0x94783c, kruhu = jemne ? 9 : 4;
  s.kvadr([-2.1 * m, y - .6 * m, -2.1 * m], [2.1 * m, y + .05 * hrot, 2.1 * m], bronz);
  s.rotace([[1.9 * m, y + .05 * hrot], [1.8 * m, y + .09 * hrot], [.9 * m, y + .13 * hrot], [.4 * m, y + .15 * hrot]], bronz, { n: jemne ? 12 : 6 });
  s.tyc([0, y, 0], [0, y + hrot, 0], .3 * m, .12 * m, bronz, { n: 6, vicka: false });
  for (let i = 0; i < kruhu; i++) { const u = y + hrot * (.2 + .54 * i / kruhu), v = hrot * .26 / kruhu, a = m * (2 - 1.1 * i / kruhu); s.rotace([[.7 * a, u], [a, u + .5 * v], [.7 * a, u + v]], bronz, { n: jemne ? 12 : 6 }); }
  if (jemne) for (const u of [0, PI / 2]) s.posun([0, 0, 0], u, () => s.kvadr([-1.3 * m, y + .78 * hrot, -.03], [1.3 * m, y + .9 * hrot, .03], bronz, { zuz: .8 * m, zuzZ: 0 }));
  s.rotace([[0, y + .93 * hrot], [.5 * m, y + .955 * hrot], [.32 * m, y + .98 * hrot], [0, y + hrot]], zlata, { n: 8 });
}

// Okno nebo dveře s půlkruhovým záklenkem
function klenute(s, z, y, w, h, c, jemne) {
  const n = jemne ? 6 : 3, bod = i => { const u = PI * i / n; return [w * Math.cos(u), y + h + w * Math.sin(u), z]; };
  s.ctyr([-w, y, z], [w, y, z], [w, y + h, z], [-w, y + h, z], c);
  for (let i = 0; i < n; i++) s.troj([0, y + h, z], bod(i), bod(i + 1), c);
}

function zdena(s, q) {
  const { vez: H, patra: n, hran, jemne, los, los2 } = q, r0 = Math.min(q.w, q.l) / 2, okapy = q.druh === 'okapy', viet = q.stat === 'VNM', t = Math.tan(PI / hran);
  const zdi = okapy ? viet ? vyber([0xcba088, 0xc08f78, 0xd6bfa2], los2) : vyber([0xe6dbc6, 0xd6bd96, 0xc7ad8f], los2) : vyber([0xa3937c, 0x968974, 0xb0a38e], los2);
  const ruda = viet ? 0x9c6a54 : 0x93392b, taska = viet ? 0x94644c : los < .3 ? 0xb98a3e : vyber([0x5f6668, 0x6b7072, 0x4f6a5a], los2), rimsa = okapy ? ruda : zdi;
  const hrot = H * (okapy ? .13 : .07), zakl = omez(.14 * r0, .35, 2.2), dole = (okapy ? viet ? .8 : .74 : .94) * r0, nahore = okapy ? .66 : hran === 4 ? .48 : .56;
  // Zděné pagody s hustými římsami mají vysoké přízemí a nízká další patra.
  const huste = !okapy && n >= 9, vaha = i => i ? huste ? 1 : 1.2 - .4 * i / n : huste ? 3 : 1.5, r = i => dole * (1 - (1 - nahore) * (i / n) ** (okapy ? 1 : 1.35));
  let soucet = .7;
  for (let i = 0; i < n; i++) soucet += vaha(i);
  const T = (H - hrot - zakl) / soucet;
  s.povrch(P.kvadry); s.hranol(obrys(hran, r0), -q.dolu, zakl, kamen); s.povrch(P.hladky);
  schody(s, { z: r0, w: .6 * r0, y: zakl, hl: .28, barva: kamen, n: jemne ? undefined : 1 });
  let y = zakl;
  for (let i = 0; i < n; i++) {
    const h = vaha(i) * T, a = r(i), b = i < n - 1 ? r(i + 1) : .02, hr = Math.min(.3 * h, okapy ? .34 * a : .2 * a), o = y + h - hr, posledni = i === n - 1;
    s.povrch(okapy ? P.hladky : P.cihly); s.hranol(obrys(hran, a), y - .1, posledni ? o : y + h, zdi); s.povrch(P.hladky);
    strany(s, hran, j => {
      const sirka = Math.min(.42 * a * t, .2 * h + .35, 1.5), volno = o - y, vyska = Math.min(volno * .5, 2.4 * sirka);
      if (hran === 4 || (i + j) % 2 === 0) {
        if (jemne) klenute(s, a + .03, y + (i ? .1 * volno : 0), sirka * 1.28, vyska * 1.02, okapy ? ruda : 0xbfb299, true);
        klenute(s, a + .06, y + (i ? .1 * volno : 0), sirka, vyska, tma, jemne);
      } else if (okapy && jemne) { s.povrch(P.dvere); s.ctyr([-sirka, y + .22 * volno, a + .03], [sirka, y + .22 * volno, a + .03], [sirka, y + .72 * volno, a + .03], [-sirka, y + .72 * volno, a + .03], ruda); s.povrch(P.hladky); }
      // Polosloup na nároží a vodorovný trám pod okapem
      const p = omez(.04 * a, .07, .26);
      if (okapy || jemne) s.kvadr([-a * t - p, y, a - p * 1.2], [-a * t + p, o, a + p * .7], rimsa);
      s.kvadr([-a * t, o - 1.8 * p, a - p], [a * t, o, a + p * .8], rimsa);
      if (okapy && i && jemne) { const g = 1.13 * a, u = y + Math.min(.95, .2 * h); s.kvadr([-g * t, u - .1, g - .06], [g * t, u, g + .02], ruda); s.kvadr([-g * t, y + .02, g - .05], [g * t, y + .12, g + .02], ruda); for (let m = 0; m < 3; m++) { const x = g * t * (2 * m / 3 - 1); s.kvadr([x - .05, y, g - .05], [x + .05, u + .05, g + .03], ruda); } }
    });
    if (okapy) {
      const venku = 1.34 * a + .25;
      plast(s, hran, { r: venku, r2: b, y: o, h: posledni ? .75 * a : hr, tl: omez(.03 * a, .1, .26), zved: (viet ? .1 : .15) * a, presah: venku - a, barva: taska, podhled: ruda, prohyb: .4, jemne });
      if (posledni) y = o + .75 * a;
    } else {
      // Římsa z vyložených cihel, každá řada přesahuje tu pod sebou.
      const rad = jemne ? 4 : 2, ven = .05 * a + .22;
      s.povrch(P.cihly);
      for (let m = 0; m < rad; m++) s.hranol(obrys(hran, a + ven * (m + 1) / rad), o + hr * .72 * m / rad, o + hr * .72 * (m + 1) / rad, rimsa, { spodek: true });
      s.hranol(obrys(hran, a + ven), o + hr * .72, posledni ? o + .6 * a : y + h, rimsa, { horni: obrys(hran, posledni ? .1 * a : b) });
      if (posledni) y = o + .6 * a;
      s.povrch(P.hladky);
    }
    if (!posledni) y += h;
  }
  const m = .16 * r(n - 1), zbyva = Math.max(.8, H - y), c = okapy ? zlata : 0x857a69;
  s.povrch(okapy ? P.zlato : P.hladky);
  s.rotace([[1.5 * m, y - .3 * m], [1.7 * m, y + .1 * zbyva], [.8 * m, y + .24 * zbyva], [1.25 * m, y + .4 * zbyva], [.6 * m, y + .56 * zbyva], [.75 * m, y + .66 * zbyva], [.2 * m, y + .8 * zbyva], [0, y + zbyva]], c, { n: jemne ? 14 : 7 });
  s.povrch(P.hladky);
}

// Malá kamenná pagoda, v Koreji stojí skoro na každém chrámovém nádvoří.
function kamenna(s, q) {
  const { vez: H, patra: n, hran, jemne, los2 } = q, r0 = Math.min(q.w, q.l) / 2, c = vyber([0xb5aea2, 0xa8a298, 0xbcb09c], los2), blok = (r, y0, y1, r1 = r) => s.hranol(obrys(hran, r), y0, y1, c, { horni: obrys(hran, r1), spodek: true });
  s.povrch(P.kvadry);
  blok(r0, -q.dolu, .1 * H); blok(.78 * r0, .1 * H, .23 * H); blok(.86 * r0, .23 * H, .26 * H);
  s.povrch(P.hladky);
  let y = .26 * H;
  const T = .6 * H / (n + .9);
  for (let i = 0; i < n; i++) {
    const a = r0 * (.56 - .26 * i / n), h = T * (i ? .42 : 1.3), v = T * .58, rad = jemne ? 3 : 1;
    blok(a, y, y + h); y += h;
    for (let k = 0; k < rad; k++) blok(a * (1.12 + .36 * (k + 1) / rad), y + v * .4 * k / rad, y + v * .4 * (k + 1) / rad);
    blok(a * 1.5, y + v * .4, y + v, a * .92); y += v;
  }
  s.rotace([[.12 * r0, y], [.16 * r0, y + .05 * H], [.05 * r0, y + .08 * H], [.08 * r0, y + .1 * H], [0, H]], c, { n: jemne ? 10 : 6 });
}

export function pagoda(s, q) { (q.druh === 'kamen' ? kamenna : q.druh === 'drevo' ? drevena : zdena)(s, q); }
