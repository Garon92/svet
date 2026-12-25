// Vikýře a střešní okna nad krovem. Kolik domů je má a jak vypadají, je odhad podle zvyků země:
// v Nizozemsku široký plochý vikýř, v Německu a Alpách sedlový nebo pultový, ve Skandinávii a na jihu vzácnost.
import { svahyKrovu } from './strechy.js?v=0e2abc97';
import { typ } from './ctvrt.js?v=0e2abc97';
import { vikyr } from './krytina.js?v=0e2abc97';

// Druh a procenta domů s vikýřem a se střešními okny. p = plochý široký, s = sedlový, c = pultový.
const zvyky = new Map([
  ['p', 'NLD34,26 GBR12,16 IMN8,12 IRL8,16'], ['c', 'DEU34,34 LUX26,30 CZE18,30 SVK14,28 POL15,30 HUN10,20 HRV8,12 ROU8,14 BGR6,12 SRB8,12'],
  ['s', 'AUT28,34 CHE34,30 LIE34,30 BEL20,28 DNK26,42 SWE20,10 NOR14,10 FIN6,4 ISL14,8 FRA20,30 SVN16,22 EST12,18 LVA14,18 LTU14,20 BLR6,10 UKR5,10 RUS6,6 USA10,4 CAN13,4 AUS2,4 NZL3,3 ARG3,2 CHL5,2 ITA4,16 ESP4,6 PRT5,4 JPN1,1'],
].flatMap(([druh, zeme]) => zeme.split(' ').map(z => { const [a, b] = z.slice(3).split(','); return [z.slice(0, 3), [a / 100, druh, b / 100]]; })));

export const zvykPodkrovi = (stat, region, sirka = 50) => stat === 'FRA' && sirka < 45.3 ? [.03, 's', .06] :
  zvyky.get(stat) || !stat && region === 'stred' && [.2, 'c', .28] || [.01, 's', .01];

const bez = new Set([typ.hala, typ.sklo, typ.statek, typ.dvorec, typ.obchod, typ.kancelare, typ.tovarna, typ.zdeny, typ.chram]);
const los = (d, k) => d.styl * k % 1;

// Svahy dost strmé a široké. rozsah(y) = od kolika do kolika metrů podél okapu sahá svah ve výšce y nad okapem.
function strme(d) {
  const a = svahyKrovu(d), ven = [];
  for (let i = 0; i < a.length; i += 4 + 2 * a[i]) {
    const n = a[i], h = a[i + 1], l = Math.hypot(a[i + 2], a[i + 3]);
    if (l < .5) continue;
    // Osa w míří do svahu nahoru, osa u podél okapu.
    const nx = a[i + 2] / l, nz = a[i + 3] / l, dx = nz, dz = -nx, body = [];
    let vrch = 0;
    for (let j = i + 4; j < i + 4 + 2 * n; j += 2) {
      const x = a[j], z = a[j + 1], y = h + a[i + 2] * x + a[i + 3] * z;
      body.push([x * dx + z * dz, y]); vrch = Math.max(vrch, y);
    }
    const rozsah = y => {
      let od = Infinity, do_ = -Infinity;
      for (let j = 0, k = n - 1; j < n; k = j++) {
        const [u, p] = body[k], [v, q] = body[j];
        if (Math.min(p, q) > y || Math.max(p, q) < y || p === q) continue;
        const t = u + (v - u) * (y - p) / (q - p);
        od = Math.min(od, t); do_ = Math.max(do_, t);
      }
      return [od, do_];
    };
    // Místo na svahu: t metrů podél okapu ve výšce y nad ním, posunuté o w do svahu.
    const misto = (t, y, w = 0) => { const b = (y - h) / l + w; return [dx * t - dz * b, dz * t + dx * b]; };
    ven.push({ i, l, dx, dz, vrch, misto, sirka: (...y) => y.map(rozsah).reduce(([a, b], [c, e]) => [Math.max(a, c), Math.min(b, e)]) });
  }
  return ven;
}

export function vikyreDomu(d, [podil, druh]) {
  const mestsky = d.arch === typ.mestsky || d.arch === typ.palac, ven = [];
  // Mansarda se staví kvůli obytnému podkroví, bez oken bývá výjimečně.
  if (d.hreben < 2.45 || bez.has(d.arch) || los(d, 211.3) > (d.krov.lomena ? .93 : Math.min(.8, podil * (mestsky ? 1.8 : 1)))) return ven;
  const h1 = los(d, 419.9), h2 = los(d, 877.1), tvar = druh === 'c' && h1 < .45 ? 's' : druh;
  const r = tvar === 's' ? .62 + .16 * h2 : tvar === 'c' ? .8 + .75 * h2 : .95 + .9 * h2, y0 = .72 + .3 * h1, yT = y0 + 1.32 + .12 * h2;
  strme(d).forEach((S, k) => {
    // Vikýř nemusí být na obou stranách. Na mansardě stojí v dolním strmém svahu.
    if (k && los(d, 97.7 * (k + 1)) > .55) return;
    const nej = yT + (tvar === 's' ? .8 * r : .1);
    if (S.vrch < nej + .12) return;
    const [od, do_] = S.sirka(y0, nej), L = do_ - od, sam = 2 * r + (tvar === 'p' ? .9 : 1.5);
    if (!(L >= sam)) return;
    const n = Math.min(mestsky ? 8 : 2, Math.max(1, Math.floor((L + .6) / (2 * r + (mestsky ? 1.9 : 2.6 + 2 * h1))))), s = (yT - y0) / S.l / 2;
    for (let i = 0; i < n; i++) {
      const [x, z] = S.misto(od + L * (i + .5) / n, y0, s);
      ven.push({ druh: 'vikyr', tvar, x, z, dx: S.dx, dz: S.dz, r, s, od: d.y + y0, vrch: d.y + yT, sklon: S.l });
    }
  });
  return ven;
}

const bila = 0xe9e6dc, boky = [0x5b5d5f, 0x6c6e70, 0x7a7469, 0xe2ded3, 0x4d5052], ramy = [0xe9e6dc, 0xe9e6dc, 0x6b4a33, 0x55585c];

// Vikýř z vlastního čela, dvou boků a střechy. Materiál střechy je stejný jako kolem.
export function kresliVikyr(d, o, bod, barva, detail, { c, krytina, povrch }) {
  const { x, z, dx, dz, r, s, od, vrch, tvar, sklon } = o, w0 = -s, h = vrch - od;
  const P = (u, w, y, b, k = -1, t = 0, jas = 1) => bod(x + u * dx - w * dz, y, z + u * dz + w * dx, b, k, t, jas);
  const ctverec = (a, b, e, f, ...m) => { for (const q of [a, b, e, a, e, f]) P(...q, ...m); };
  const zed = tvar === 'p' ? barva(bila) : c, bok = barva(tvar === 's' && d.styl * 61.7 % 1 < .4 ? bila : boky[Math.floor(d.styl * 23.3 % 1 * boky.length)]);
  const k = tvar === 's' ? .8 : tvar === 'c' ? .36 * sklon : 0, zad = tvar === 'c' ? h / (sklon - k) : h / sklon;
  ctverec([-r, w0, od - .08], [-r, w0, vrch], [r, w0, vrch], [r, w0, od - .08], zed, -1, 0, .95);
  // Okna čela: rám a sklo v podílech šířky a výšky jako u štítových oken.
  const kusu = tvar === 's' ? 1 : Math.max(1, Math.round(2 * r / 1.05)), sire = (2 * r - (tvar === 'p' ? .16 : .3)) / kusu, ram = barva(ramy[Math.floor(d.styl * 71.9 % 1 * ramy.length)]);
  for (let i = 0; i < kusu; i++) {
    const m = -r + (tvar === 'p' ? .08 : .15) + sire * (i + .5), q = sire / 2 - .03, y0 = od + .14, y1 = vrch - (tvar === 'p' ? .24 : .12);
    for (const [a, t] of [[-1, 0], [-1, 1], [1, 1], [-1, 0], [1, 1], [1, 0]]) P(m + a * q, w0 - .025, t ? y1 : y0, ram, vikyr + .5 + a * .32, .16 + t * .713, 1);
  }
  for (const a of [-1, 1]) for (const q of [[a * r, w0, od], [a * r, w0, vrch], [a * r, w0 + zad, vrch + k * (tvar === 'c' ? zad : 0)]]) P(...q, bok, -1, 0, .82);
  if (tvar === 's') {
    const yR = vrch + r * k, ov = .14, yE = vrch - ov * k, delka = Math.hypot(r + ov, yR - yE);
    for (const q of [[-r, w0, vrch], [0, w0, yR], [r, w0, vrch]]) P(...q, zed, -1, 0, .95);
    for (const a of [-1, 1]) for (const [t, w] of [[0, w0 - ov], [0, w0 + (yE - od) / sklon], [1, w0 + (yR - od) / sklon], [0, w0 - ov], [1, w0 + (yR - od) / sklon], [1, w0 - ov]])
      P(t ? 0 : a * (r + ov), w, t ? yR : yE, krytina, povrch + w, t * delka, a > 0 ? 1.02 : .96);
  } else if (tvar === 'c') {
    const ov = .2, m = Math.hypot(1, k);
    for (const [a, w] of [[-1, w0 - ov], [-1, w0 + zad], [1, w0 + zad], [-1, w0 - ov], [1, w0 + zad], [1, w0 - ov]]) P(a * (r + .1), w, vrch + k * (w - w0) + .03, krytina, povrch + a * r, (w - w0) * m, 1);
  } else {
    const lem = barva(d.styl * 61.7 % 1 < .7 ? bila : 0x55585a);
    ctverec([-r - .1, w0 - .16, vrch + .03], [-r - .1, w0 + zad, vrch + .03], [r + .1, w0 + zad, vrch + .03], [r + .1, w0 - .16, vrch + .03], barva(0x5e6163), -1, 0, 1);
    ctverec([-r - .1, w0 - .16, vrch - .19], [-r - .1, w0 - .16, vrch + .03], [r + .1, w0 - .16, vrch + .03], [r + .1, w0 - .16, vrch - .19], lem, -1, 0, 1);
    if (detail) for (const a of [-1, 1]) ctverec([a * (r + .1), w0 - .16, vrch - .19], [a * (r + .1), w0 - .16, vrch + .03], [a * (r + .1), w0 + zad, vrch + .03], [a * (r + .1), w0 + (h - .19) / sklon, vrch - .19], lem, -1, 0, .85);
  }
}

// Střešní okna leží v rovině střechy. Kreslí se jen u blízkých domů.
export function stresniOkna(d, podil, bod, barva) {
  if (d.hreben < 2.1 || bez.has(d.arch) || los(d, 643.7) > podil) return;
  const h1 = los(d, 1291.3), ram = barva(0x3f4245), sklo = barva(0x9aa3a8);
  strme(d).forEach((S, k) => {
    if (k && los(d, 173.3 * (k + 1)) > .5) return;
    const y = 1.35 + .35 * h1, c = 1 / Math.hypot(1, S.l), q = .39 + .08 * h1, svisle = .59 * S.l * c;
    if (S.vrch < y + svisle + .25) return;
    const [od, do_] = S.sirka(y - svisle, y + svisle), L = do_ - od - 1;
    if (!(L >= 1)) return;
    const n = Math.min(3, Math.max(1, Math.floor(L / (2.4 + 2.2 * h1))));
    for (let i = 0; i < n; i++) {
      const [x, z] = S.misto(od + .5 + L * (i + .5) / n, y);
      if (d.nastavby?.some(a => Math.hypot(a.x - x, a.z - z) < Math.hypot(a.r, a.s) + .75)) continue;
      const tabule = (g, vys, b, kod) => { for (const [a, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const w = t * (.59 + g) * c;
        bod(x + a * (q + g) * S.dx - w * S.dz, d.y + y + w * S.l + vys / c, z + a * (q + g) * S.dz + w * S.dx, b, kod ? vikyr + .5 + a * .32 : -1, kod ? .5 + t * .356 : 0, 1);
      } };
      tabule(.06, .05, ram); tabule(0, .062, sklo, true);
    }
  });
}
