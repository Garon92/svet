// Vjezdy k domům. Kde má dům před sebou nebo vedle sebe místo na auto, vede k němu z ulice zpevněný pruh.
// Polohu prozradí letecký snímek: dlažba, beton i asfalt mají méně barvy než trávník a záhony. Kde snímek
// nic neukazuje, zbývá odhad podle místa kolem domu a podle toho, kolik aut v zemi mají (docs/planeta-vjezdy.md).
import { generator, klicMista, omez, uvnitr } from './prostor.js?v=ee586d93';
import { typ } from './ctvrt.js?v=ee586d93';
import { motorizace } from './ulice-kraje.js?v=ee586d93';
import { bezAut, sirkaChodniku } from './pozemky.js?v=ee586d93';
import { VJEZDY_ZEMI } from './vjezdy-zeme.js?v=ee586d93';

// Jak silně stopa na snímku mění pravděpodobnost, že u domu vjezd je, a jaká bývá běžně.
const SMERNICE = .5, BEZNE = .9;
const DIL = 256, KROK = .5, PUL = 1.25, AUTO = 4.9, ZA_DUM = 8, ZA_GARAZI = 34, NEJUZSI = 2.35;
// Plot vedle domu stojí o kousek za průčelím, stejně ho staví ploty-domu.js.
export const PRICKA = 1.1;
const median = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0;

// Podíl vjezdů na dvě auta vedle sebe a podíl domů, které mají garáž rovnou v průčelí. Odhad.
const dvojite = { USA:.45, CAN:.45, AUS:.4, NZL:.38, ZAF:.33, ISR:.22, ARE:.4, QAT:.4, KWT:.4, SAU:.3 };
const garaze = { USA:.72, CAN:.72, AUS:.6, NZL:.6, ZAF:.45, GBR:.28, IRL:.25, FRA:.35, BEL:.4, LUX:.5, NLD:.18, DEU:.14, AUT:.2, CHE:.25,
  CZE:.2, SVK:.2, POL:.22, HUN:.15, SVN:.25, HRV:.2, ITA:.25, ESP:.35, PRT:.4, GRC:.2, BRA:.3, ARG:.45, URY:.35, CHL:.2, MEX:.4, COL:.3, PER:.3, TWN:.3, JPN:.06 };
const bezGaraze = new Set([typ.hlineny, typ.dvorec, typ.posuvne, typ.veranda, typ.letovisko, typ.pavlac]);
// Dřevěný dům s verandou má garáž v průčelí na předměstích Ameriky a Austrálie, na Sibiři nebo v tropech ne.
const naPredmesti = new Set(['USA', 'CAN', 'AUS', 'NZL']);
const druhy = ['asphalt', 'concrete', 'paving_stones', 'gravel', 'dirt'];
const povrchy = new Map(VJEZDY_ZEMI.split(';').map(r => [r.slice(0, 3), r.slice(3).split(',').map(Number)]));

// Průčelí v místních souřadnicích: u podél ulice od středu domu, v od zdi směrem do ulice.
// ulicePred najde vozovku i za chodníkem, který je v mapě zakreslený zvlášť.
export function pruceliPozemku(P, linie, ulicePred = () => undefined) {
  const { nx, nz, kam } = P.celo, tx = -nz, tz = nx, { q } = P, s = q.x * tx + q.z * tz, L = [];
  for (let l of linie) {
    if (l.osa.t.trida === 'path') l = { ...l, osa:ulicePred((l.ax + l.bx) / 2, (l.az + l.bz) / 2, nx, nz), chodnik:true };
    if (!l.osa || bezAut(l.osa.t)) continue;
    let U = l.ax * tx + l.az * tz - s, V = l.bx * tx + l.bz * tz - s, A = l.ax * nx + l.az * nz - kam, B = l.bx * nx + l.bz * nz - kam;
    if (U > V) [U, V, A, B] = [V, U, B, A];
    if (V - U > .5 && Math.abs(B - A) < V - U) L.push([U, A, V, B, l]);
  }
  if (!L.length) return;
  L.sort((a, b) => a[0] - b[0]);
  const podel = Math.abs(q.a * tx + q.b * tz) > .7;
  return { tx, tz, nx, nz, s, kam, L, od:L[0][0], do_:L.at(-1)[2], pul:podel ? q.r : q.s, hloubka:2 * (podel ? q.s : q.r),
    // Kousek za hranicí platí směr krajního úseku, pruh patřící sousedovi tak poznáme.
    usek(u) { return L.find(l => u >= l[0] - .3 && u <= l[2] + .3) || (u < L[0][0] ? L[0] : u > L.at(-1)[2] ? L.at(-1) : undefined); },
    // Vzdálenost hranice pozemku s ulicí od zdi domu.
    kraj(u) { const l = this.usek(u); return l && l[1] + (l[3] - l[1]) * omez((u - l[0]) / (l[2] - l[0]), -.5, 1.5); },
    bod(u, v) { return [(s + u) * tx + (kam + v) * nx, (s + u) * tz + (kam + v) * nz]; },
    mistni(x, z) { return [x * tx + z * tz - s, x * nx + z * nz - kam]; } };
}

// Zdi všech staveb v okolí průčelí: [u, v, u, v, dům, hrana].
export function zdiPruceli(F, domy, zaDum = ZA_DUM) {
  const ven = [], nejdal = Math.max(...F.L.map(l => Math.max(l[1], l[3])));
  for (const d of domy) {
    if (d.podchod) continue;
    const { p } = d;
    let [a, b] = F.mistni(...p[0]);
    for (let i = 0; i < p.length; i++) {
      const [c, e] = F.mistni(...p[(i + 1) % p.length]);
      if (Math.max(a, c) > F.od - 5 && Math.min(a, c) < F.do_ + 5 && Math.max(b, e) > -zaDum - 1 && Math.min(b, e) < nejdal) ven.push([a, b, c, e, d, i]);
      a = c; b = e;
    }
  }
  return ven;
}
// Jak daleko od ulice se dá zajet, než pruh narazí na zeď. Vrací i zeď, u které skončil.
function dojezd(F, zdi, u, pul, kraj, nejdal = Math.min(F.hloubka * .8, ZA_DUM)) {
  const zacatek = kraj - .3;
  let konec = -nejdal, zed;
  for (const q of zdi) {
    const [a, b, c, e] = q, od = Math.max(Math.min(a, c), u - pul), po = Math.min(Math.max(a, c), u + pul);
    if (od > po) continue;
    const svisla = Math.abs(c - a) < 1e-6, v1 = svisla ? b : b + (e - b) * (od - a) / (c - a), v2 = svisla ? e : b + (e - b) * (po - a) / (c - a);
    // Zeď celá před pozemkem nevadí. Ta, která jeho hranici protíná, zavře cestu hned na začátku.
    if (Math.min(v1, v2) >= zacatek) continue;
    const v = Math.min(Math.max(v1, v2), zacatek);
    // Na rohu začíná průčelí i boční zeď. Pruh končí u té, která stojí napříč.
    if (v > konec + .01 || zed && v > konec - .01 && Math.abs(c - a) > Math.abs(zed[2] - zed[0])) zed = q;
    konec = Math.max(konec, v);
  }
  return { konec, zed };
}
// Sahá sem některý dům až k ulici? Pruh by pak začínal uvnitř stavby.
const stavby = zdi => zdi.map(q => q[4]).filter((d, i, a) => d !== a[i - 1]);
function vDome(F, domy, u, kraj) {
  const [x, z] = F.bod(u, kraj - .35);
  return domy.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && uvnitr(d.p, x, z));
}

// Volné místo vedle domu: od zdi po hranici pozemku nebo po další stavbu. Zdi dál než dva a půl metru za průčelím nevadí.
export function mezera(F, zdi, u) {
  let od = F.od, po = F.do_;
  for (const [a, b, c, e] of zdi) {
    if (Math.max(b, e) < -2.5) continue;
    const t = Math.abs(e - b) < 1e-6 ? 0 : omez((-2.5 - b) / (e - b), 0, 1), m = a + (c - a) * t, [x, y] = Math.min(b, e) >= -2.5 ? [a, c] : b < e ? [m, c] : [a, m];
    if (Math.max(x, y) <= u) od = Math.max(od, x, y);
    else if (Math.min(x, y) >= u) po = Math.min(po, x, y);
    else return;
  }
  return [od, po];
}

// Zeleň, hnědá a jas před domem po sloupcích, zvlášť dvůr a zvlášť pás hned za hranicí pozemku.
export function profilPredku(F, zdi, barva) {
  const ven = [], zmer = (u, od, po, smer) => {
    let n = 0, g = 0, h = 0, l = 0;
    for (let v = od; smer * (po - v) >= 0; v += smer * .75) {
      const c = barva((F.s + u) * F.tx + (F.kam + v) * F.nx, (F.s + u) * F.tz + (F.kam + v) * F.nz);
      if (!c) continue;
      const [R, G, B] = c, s = R + G + B + 1;
      // Modrý bazén ani namodralý stín dlažba nejsou.
      n++; g += (2 * G - R - B) / s; h += Math.max(-.02, (R - B) / s); l += Math.log(G + 8);
    }
    return n ? [g / n, h / n, l / n] : undefined;
  };
  const domy = stavby(zdi);
  for (let u = F.od - 3; u <= F.do_ + 3 + 1e-6; u += KROK) {
    const kraj = F.kraj(u);
    if (kraj === undefined) continue;
    const konec = vDome(F, domy, u, kraj) ? kraj : dojezd(F, zdi, u, .1, kraj).konec;
    ven.push({ u, kraj, konec, dvur:barva && zmer(u, kraj - .3, Math.max(konec + .5, kraj - 12), -1), ulice:barva && zmer(u, kraj + .6, kraj + 3, 1) });
  }
  return ven;
}

// Průměr sloupců ve vzdálenosti od a do metrů po obou stranách.
// Průměr sloupců vzdálených od k-tého aspoň od a nejvýš po kroků.
function prumer(rada, klic, k, od, po) {
  let n = 0, a = 0, b = 0, c = 0;
  for (let i = Math.max(0, k - po), konec = Math.min(rada.length - 1, k + po); i <= konec; i++) {
    const q = Math.abs(i - k) >= od && rada[i]?.[klic];
    if (q) { n++; a += q[0]; b += q[1]; c += q[2]; }
  }
  return n ? [a / n, b / n, c / n] : undefined;
}

// Kde může pruh vést a jak moc pro to mluví snímek. Váhy vyšly z 2 547 domů v 35 zemích, u kterých příjezd
// do mapy zakreslili lidé. Dlažba je proti zbytku dvora méně zelená, méně hnědá a světlejší, a světlejší
// bývá i nájezd před ní. Vzor sousedních domů polohu nezpřesnil (docs/planeta-vjezdy.md).
export function kandidati(F, zdi, sloupce) {
  const doma = sloupce.filter(s => s.dvur && s.u >= F.od && s.u <= F.do_), stred = [0, 1, 2].map(i => median(doma.map(s => s.dvur[i]))), ven = [], za = [];
  // Sloupce podle pořadí, kde hranice pozemku chybí, zůstane mezera. Pruh na jedno auto zabere dva na každou stranu.
  const rada = [];
  for (const s of sloupce) rada[Math.round((s.u - sloupce[0].u) / KROK)] = s;
  for (let k = 0; k < rada.length; k++) {
    if (!rada[k]) continue;
    const { u } = rada[k], pres = Math.max(F.od - u, u - F.do_) + PUL;
    if (pres > 1.8) continue;
    let konec = -Infinity, kraj = Infinity;
    for (let i = Math.max(0, k - 2); i <= k + 2; i++) if (rada[i]) { konec = Math.max(konec, rada[i].konec); kraj = Math.min(kraj, rada[i].kraj); }
    if (kraj - konec < AUTO) continue;
    const vedle = Math.abs(u) - PUL > F.pul - .4 && konec < -2.5, misto = vedle && mezera(F, zdi, u), dvur = prumer(rada, 'dvur', k, 0, 2);
    let skore = .94 * ((misto ? omez((misto[1] - misto[0] - 2.5) / 3, 0, 1) : 0) - .31);
    if (dvur) {
      const pred = prumer(rada, 'ulice', k, 0, 2), okolo = prumer(rada, 'ulice', k, 4, 8);
      skore += -10.9 * (dvur[0] - stred[0]) - 25.5 * (dvur[1] - stred[1]) + 2.93 * (dvur[2] - stred[2]) - 5.1 * (dvur[0] - .04) + (pred && okolo ? 3.03 * (pred[2] - okolo[2]) : 0);
    }
    (pres > .05 ? za : ven).push({ u, konec, vedle, skore, jas:dvur ? Math.exp(dvur[2]) - 8 : 0, foto:!!dvur });
  }
  // Silnější stopa těsně za hranicí patří sousedovu vjezdu, jeho okraj si nepřipíšeme.
  for (const k of ven) k.skore -= .42 * Math.max(0, za.reduce((n, q) => Math.abs(q.u - k.u) < 3.1 ? Math.max(n, q.skore) : n, -99) - k.skore);
  // Jistota je podíl, který na nejlepší místo a nejbližší okolí připadne mezi všemi polohami.
  const nej = ven.reduce((n, k) => Math.max(n, k.skore), -99), soucet = ven.reduce((n, k) => n + (k.dil = Math.exp(k.skore - nej)), 0);
  for (const k of ven) k.dil /= soucet;
  return ven;
}

// Vjezd pro hlavní vlákno, vždy devět čísel: začátek u domu, konec u chodníku, půlka šířky, směr ulice,
// půlka sníženého obrubníku a jestli pruh vede přes chodník. Čtou je meritko.js a zivot.js.
export const udajeVjezdu = V => [V.od[0], V.od[1], V.do_[0], V.do_[1], V.W / 2, V.osa.dx / V.osa.len, V.osa.dz / V.osa.len, V.pul, V.chodnik ? 1 : 0];

// Kde se kvůli vjezdu sníží obrubník: úsek ulice a místo na něm. U zlomu ulice nájezd přesahuje i na sousední úsek.
export function snizenyObrubnik(V) {
  if (!V.chodnik) return [];
  const { t:{ p }, i, len } = V.osa, dosah = V.pul + 1.3, ven = [{ i, s:V.s }];
  if (V.s + dosah > len && i + 1 < p.length) ven.push({ i:i + 1, s:V.s - len });
  if (V.s < dosah && i > 1) ven.push({ i:i - 1, s:V.s + Math.hypot(p[i - 1][0] - p[i - 2][0], p[i - 1][1] - p[i - 2][1]) });
  return ven.map(q => ({ ...q, pul:V.pul, vlevo:V.vlevo }));
}

// deleni() vrátí pozemky, obraz je letecký výřez, teren výška země. pricka říká, že dvůr zavírá plot vedle domu,
// body(x,z,r) vrátí lampy, sloupy a lavičky v okolí, plot(a,b) plot zakreslený v mapě, který by pruh přeťal,
// a zabrano(x,z) parkoviště a hřiště.
export function vjezdyDomu({ data, stat, cesty, deleni, obraz, teren = () => 1, voda, pricka = false, body = () => [], plot = () => false, zabrano = () => false }) {
  const motor = motorizace(stat), bloky = new Map(), start = data.posunSveta?.[0] || data.posunSveta?.[1] ? undefined : data.spawn, vzorek = [0, 0, 0];
  const barva = obraz && ((x, z) => {
    const { rgba, n, krok, dx, dz } = obraz, a = n / 2 + (x + dx) / krok - .5, b = n / 2 + (z + dz) / krok - .5, i = Math.floor(a), j = Math.floor(b);
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return;
    const u = a - i, v = b - j, k = 4 * (i + n * j), l = k + 4 * n;
    for (let c = 0; c < 3; c++) vzorek[c] = (rgba[k + c] * (1 - u) + rgba[k + 4 + c] * u) * (1 - v) + (rgba[l + c] * (1 - u) + rgba[l + 4 + c] * u) * v;
    return vzorek;
  });
  // Příjezdy, které už zakreslili lidé.
  const pole = (x, z) => Math.floor(x / 64) * 1024 + Math.floor(z / 64), prijezdy = new Map();
  for (const t of cesty) if (['driveway', 'alley', 'parking_aisle'].includes(t.podtrida) || t.trida === 'service' && t.w < 5) for (let i = 1; i < t.p.length; i++) {
    const [x, z] = t.p[i - 1], dx = t.p[i][0] - x, dz = t.p[i][1] - z, n = Math.ceil(Math.hypot(dx, dz) / 2.5);
    for (let k = 0; k <= n; k++) { const X = x + dx * k / n, Z = z + dz * k / n, c = pole(X, Z); (prijezdy.get(c) || prijezdy.set(c, []).get(c)).push([X, Z, t]); }
  }
  function maPrijezd(P, F) {
    if (!prijezdy.size) return false;
    const { x, z } = P.q, vlastni = F.L.map(l => l[4].osa.t);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [X, Z, t] of prijezdy.get(pole(x + 64 * i, z + 64 * j)) || [])
      if (Math.abs(X - x) < 40 && Math.abs(Z - z) < 40 && !vlastni.includes(t) && uvnitr(P.p, X, Z)) {
        const [u, v] = F.mistni(X, Z);
        if (v > -F.hloubka - 3 && v < F.kraj(u)) return true;
      }
    return false;
  }

  // Samostatná garáž na zahradě říká jasně, kudy se k domu jezdí. Vrací osu vrat a zeď, ve které jsou.
  function kGarazi(P, F, zdi) {
    let nej;
    for (const d of P.domy) {
      if (d === P.d || !(d.garaz || d.kulna === 'garaz')) continue;
      for (const zed of zdi) {
        if (zed[4] !== d) continue;
        const [a, b, c, e] = zed, u = (a + c) / 2, v = Math.max(b, e), kraj = F.kraj(u);
        if (Math.abs(c - a) < 2.3 || Math.abs(e - b) > .45 * Math.abs(c - a) || u - 1.35 < F.od || u + 1.35 > F.do_ || kraj === undefined || kraj - v < 1.2 || kraj - v > ZA_GARAZI) continue;
        if (dojezd(F, zdi, u, 1.25, kraj, ZA_GARAZI).zed !== zed || nej && nej.v >= v) continue;
        nej = { u, v, W:Math.min(Math.abs(c - a) > 5 ? 5.2 : 2.8, Math.abs(c - a)) };
      }
    }
    return nej;
  }

  function rozhodni({ P, F, K, zdi, garaz }) {
    const { d } = P, los = generator(['vjezd', Math.round((d.styl || 0) * 1e7), Math.round(10 * P.S)]), [a, b, c, e, g, h, m] = [los(), los(), los(), los(), los(), los(), los()];
    const sirka = F.do_ - F.od;
    if (garaz) return motor > .25 || a < 3 * motor ? postav(P, F, zdi, { u:garaz.u, W:garaz.W, nejdal:ZA_GARAZI, los, e, g }) : undefined;
    let nej = K.reduce((a, b) => b.skore > a.skore ? b : a);
    const zaklad = motor * motor * (K.some(k => k.vedle) ? .88 : .7) * (sirka < 8.2 ? .4 : 1), jiste = nej.foto && K.reduce((n, k) => Math.abs(k.u - nej.u) < 1.6 ? n + k.dil : n, 0) > .45;
    // Kde je na snímku stopa výrazná, příjezd v mapě bývá třikrát častěji než tam, kde není.
    if (a > 1 / (1 + Math.exp(-Math.log(zaklad / (1 - zaklad)) - (nej.foto ? SMERNICE * (nej.skore - BEZNE) : 0)))) return;
    const garazVeDne = h < (garaze[stat] ?? .15 * motor) && !d.obchody?.length && !d.prodejna && (!bezGaraze.has(d.arch) || naPredmesti.has(stat) && d.arch === typ.veranda);
    // Kde bývá garáž v průčelí a snímek neukazuje jinam, vede vjezd k vratům u kraje domu, na té straně, pro kterou mluví víc.
    if (!jiste && garazVeDne) {
      const nejlepsi = smer => K.reduce((n, k) => k.u * smer > .5 ? Math.max(n, k.skore) : n, -99), smer = nejlepsi(1) >= nejlepsi(-1) ? 1 : -1, kam = smer * Math.max(0, F.pul - 2.1);
      nej = K.reduce((a, b) => Math.abs(b.u - kam) < Math.abs(a.u - kam) ? b : a);
    }
    // Šířku ukáže snímek, jinak zvyk země.
    let dvakrat = b < (dvojite[stat] ?? .1 * motor) && sirka > 12.5;
    if (jiste) {
      const mez = nej.skore - .42 * (nej.skore - median(K.map(k => k.skore))), blizko = K.filter(k => k.skore >= mez).map(k => k.u).sort((a, b) => a - b);
      let od = nej.u, po = nej.u;
      for (const u of blizko) if (u > po && u - po < KROK + .01) po = u;
      for (const u of blizko.reverse()) if (u < od && od - u < KROK + .01) od = u;
      // Pruh na jedno auto dává souvislou stopu do tří metrů a půl, na dvě auta přes čtyři.
      dvakrat = po - od > 3.6 && sirka > 7;
      nej = { ...nej, u:(od + po) / 2 };
    }
    let W = Math.min(dvakrat ? 5.1 + .5 * c : 2.65 + .4 * c, sirka - .4), u = nej.u, vrata;
    // Pruh, který jen zavadí o roh domu, projede vedle něj. Když se tam nevejde, skončí celý před zdí.
    let kraj = F.kraj(u), cil = kraj === undefined ? {} : dojezd(F, zdi, u, W / 2 + .12, kraj);
    if (cil.zed) {
      const lo = Math.min(cil.zed[0], cil.zed[2]), hi = Math.max(cil.zed[0], cil.zed[2]), uRohu = u < lo + .2 * W || u > hi - .2 * W, vlevo = u < (lo + hi) / 2;
      const uzky = Math.min(W, 2.65);
      for (const [kam, nejvic, dal] of uRohu && !(garazVeDne && !jiste) ? [[vlevo ? lo - uzky / 2 - .13 : hi + uzky / 2 + .13, 1.9, true], [vlevo ? Math.min(lo + W / 2 + .1, (lo + hi) / 2) : Math.max(hi - W / 2 - .1, (lo + hi) / 2), 2.4, false]] : []) {
        const pul = (dal ? uzky : W) / 2;
        if (Math.abs(kam - u) > nejvic || kam - pul < F.od + .05 || kam + pul > F.do_ - .05 || F.kraj(kam) === undefined) continue;
        const q = dojezd(F, zdi, kam, pul + .1, F.kraj(kam));
        if (dal ? q.konec > -2.5 : q.zed?.[4] !== cil.zed[4]) continue;
        u = kam; cil = q;
        break;
      }
    }
    // Vedle domu bývá místa jen na jedno auto. Pruh se do mezery vejde celý a neleze k sousedovi.
    if (cil.konec < -2.5) {
      const m = mezera(F, zdi, u);
      if (!m || m[1] - m[0] < NEJUZSI + .2) return;
      W = Math.min(W, m[1] - m[0] - .2);
      u = omez(u, m[0] + W / 2 + .1, m[1] - W / 2 - .1);
    }
    // Garáž v průčelí. Vjezd k ní dojede středem vrat, kvůli tomu smí o kousek uhnout.
    const { zed } = cil;
    if (zed?.[4] === d && garazVeDne) {
      const [A, B, C, D, , i] = zed, l = Math.hypot(C - A, D - B), w = dvakrat && l > 7.6 ? 4.6 : 2.45, rez = w / 2 + .35;
      const kde = omez(u, Math.min(A, C) + rez, Math.max(A, C) - rez), s = Math.abs(kde - A) / Math.abs(C - A || 1) * l;
      if (Math.max(B, D) > -2.5 && Math.abs(D - B) < .36 * Math.abs(C - A) && l > w + 1.9 && Math.abs(kde - u) < 1.8 && !d.vchody?.some(v => v.i === i && Math.abs(v.s - s) < w / 2 + .75)) {
        u = kde;
        vrata = { i, s, w, los:m };
      }
    }
    return postav(P, F, zdi, { u, W, vrata, nej, jiste, los, e, g });
  }

  // Přesný tvar pruhu od domu k chodníku. Prázdný výsledek znamená, že tudy vjezd vést nemůže.
  function postav(P, F, zdi, { u, W, vrata, nejdal, nej = { foto:false }, jiste = false, los, e, g }) {
    const { d } = P, dvakrat = W > 4, hranice = u => omez(u, F.od + W / 2 + .1, F.do_ - W / 2 - .1), pevne = vrata || nejdal;
    // Lampě, sloupu i lavičce se pruh vyhne, když má kam.
    const okolo = body(...F.bod(u, 4), 26).map(([x, z]) => F.mistni(x, z)), volno = u => !okolo.some(([a, b]) => Math.abs(a - u) < W / 2 + .3 && b > -(nejdal || 8) && b < F.kraj(a) + 4);
    if (!volno(hranice(u))) {
      const posun = pevne ? undefined : [.4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.2, -2.2].find(t => hranice(u + t) === u + t && volno(u + t));
      if (posun === undefined) return;
      u += posun;
    }
    u = hranice(u);
    const kraje = [u - W / 2, u, u + W / 2].map(u => F.kraj(u));
    // V mezeře uliční linie už něco vede, třeba pěšina.
    if (kraje.includes(undefined) || kraje.some((kraj, i) => vDome(F, stavby(zdi), u + (i - 1) * W / 2, kraj))) return;
    const nejbliz = Math.min(...kraje), nejdelsi = nejdal || Math.min(F.hloubka * .8, ZA_DUM);
    let { konec, zed } = dojezd(F, zdi, u, W / 2 + (nejdal ? -.1 : .08), nejbliz, nejdelsi);
    const vedle = konec < -2.5;
    // Vedle domu bývá v plotě branka na dvůr. Auto stojí před ní, když se tam vejde.
    if (vedle && !nejdal && pricka && nejbliz + PRICKA > AUTO + .3) { konec = -PRICKA + .15; zed = undefined; }
    if (nejbliz - konec < (nejdal ? 1 : AUTO)) return;
    const l = F.usek(u)[4], osa = l.chodnik && deleni().ulicePred(...F.bod(u, nejbliz), F.nx, F.nz) || l.osa, { t } = osa, vlevo = (P.q.x - osa.x) * osa.dz - (P.q.z - osa.z) * osa.dx > 0;
    // Kolmice od osy ulice k domu. Šikmo k ulici se pruh protáhne, nejvýš na dvojnásobek.
    const mx = (vlevo ? osa.dz : -osa.dz) / osa.len, mz = (vlevo ? -osa.dx : osa.dx) / osa.len, sikmo = -(F.nx * mx + F.nz * mz);
    if (sikmo < .5) return;
    const chodnik = sirkaChodniku(t, osa.i, vlevo), kam = t.w / 2 + (chodnik ? chodnik + .02 : -.06);
    // Ke zdi, která není rovnoběžná s ulicí, dojede pruh šikmým koncem.
    const uZdi = u => zed && Math.abs(zed[2] - zed[0]) > W * .8 ? omez(zed[1] + (zed[3] - zed[1]) * omez((u - zed[0]) / (zed[2] - zed[0]), 0, 1), konec - 1.6, konec) : konec;
    const pata = (u, kraj) => { const [x, z] = F.bod(u, kraj), v = kraj + omez(((x - osa.x) * mx + (z - osa.z) * mz - kam) / sikmo, 0, 14); return [...F.bod(u, v), v - konec]; };
    const V = { P, u, W, konec, vedle, sikmo, chodnik, kGarazi:!!nejdal, rohy:[F.bod(u - W / 2, uZdi(u - W / 2)), F.bod(u + W / 2, uZdi(u + W / 2)), F.bod(u + W / 2, kraje[2]), F.bod(u - W / 2, kraje[0])],
      paty:[pata(u - W / 2, kraje[0]), pata(u + W / 2, kraje[2])], n:[F.nx, F.nz], osa, vlevo, pul:W / 2 / sikmo, povrch:povrch(F, nej, jiste, u, kraje[1], e), odstin:.92 + .16 * g, los:los(), auta:[], foto:jiste };
    V.od = F.bod(u, konec); V.do_ = pata(u, kraje[1]);
    [V.x, V.z] = F.bod(u, (konec + kraje[1]) / 2);
    V.s = ((V.do_[0] - osa.x) * osa.dx + (V.do_[1] - osa.z) * osa.dz) / osa.len;
    const vysky = [V.od, F.bod(u, (konec + kraje[1]) / 2), V.do_].map(([x, z]) => voda?.(x, z) > 0 ? -1 : teren(x, z));
    if (Math.min(...vysky) < .08 || Math.abs(vysky[2] - vysky[0]) > .28 * V.do_[2] || plot(V.od, V.do_) ||
      [0, .25, .5, .75, 1].some(t => zabrano(V.od[0] + (V.do_[0] - V.od[0]) * t, V.od[1] + (V.do_[1] - V.od[1]) * t))) return;
    if (vrata) d.vrataGaraze = vrata;
    // Auta stojí nejčastěji přídí k domu. Kolik jich bývá doma, je odhad.
    const rad = Math.min(2, Math.floor((nejbliz - konec + .2) / 5.2)), sloupcu = dvakrat ? 2 : 1;
    for (let j = 0; j < rad; j++) for (let k = 0; k < sloupcu; k++) {
      const p = los(), smer = los() < .78 ? -1 : 1, posun = .25 * los(), sikma = .05 * (los() - .5), odstin = los();
      if (p > motor * (j || k ? .3 : .66)) continue;
      const v = konec + (vedle ? 2.5 : 2.85) + posun + 5.2 * j, [x, z] = F.bod(u + (dvakrat ? (k - .5) * W * .5 : 0), v), dx = smer * (F.nx - sikma * F.tx), dz = smer * (F.nz - sikma * F.tz);
      const y = teren(x, z), podel = (teren(x + 1.33 * dx, z + 1.33 * dz) - teren(x - 1.33 * dx, z - 1.33 * dz)) / 2.66, pricny = (teren(x - .85 * dz, z + .85 * dx) - teren(x + .85 * dz, z - .85 * dx)) / 1.7;
      if (v + 2.35 > nejbliz + .15 || y < .08 || Math.abs(podel) > .17 || Math.abs(pricny) > .12 || start && Math.hypot(start[0] - x, start[1] - z) < 3.6) continue;
      V.auta.push(x, z, dx, dz, odstin, Math.atan(pricny));
    }
    return V;
  }

  // Povrch podle značek v mapě pro danou zemi, světlý pruh na snímku bývá beton nebo dlažba.
  function povrch(F, nej, jiste, u, kraj, los) {
    const w = (povrchy.get(stat) || [55, 15, 8, 8, 14]).map((v, i) => .75 * v + .25 * (motor < .5 ? [15, 20, 5, 10, 50] : [50, 20, 18, 8, 4])[i]);
    // Hliněné příjezdy v mapě vedou hlavně k samotám, ve čtvrti jich je v bohatší zemi míň.
    w[4] *= 1.15 - motor; w[3] *= 1 - .4 * motor;
    if (jiste) {
      const ulice = barva(...F.bod(u, kraj + 4)), r = ulice ? nej.jas / (ulice[1] + 1) : 1;
      if (r > 1.18) { w[0] *= .3; w[1] *= 1.4; w[2] *= 1.3; } else if (r < .95) { w[1] *= .45; w[2] *= .6; }
    }
    let zbyva = los * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 5; i++) if ((zbyva -= w[i]) < 0) return druhy[i];
    return druhy[0];
  }

  function blok(cislo) {
    if (bloky.has(cislo)) return bloky.get(cislo);
    const ven = [], rada = [], podle = new Map(), { linie } = deleni().spocti(cislo);
    bloky.set(cislo, ven);
    for (const l of linie) if (l.osa && l.predni) (podle.get(l.A) || podle.set(l.A, []).get(l.A)).push(l);
    for (const [P, L] of podle) {
      if (!P.oploceny || !P.celo) continue;
      const F = pruceliPozemku(P, L, deleni().ulicePred);
      if (!F || F.do_ - F.od < 3) continue;
      const nejdal = Math.max(...F.L.map(l => Math.max(l[1], l[3])));
      if (nejdal < AUTO && Math.max(-F.pul - F.od, F.do_ - F.pul) < 2.6) continue;
      if (maPrijezd(P, F)) { P.sPrijezdem = true; continue; }
      const { x, z } = P.q, r = 32, sousedi = deleni().domyU(x - r, z - r, x + r, z + r), maGaraz = P.domy.some(d => d !== P.d && (d.garaz || d.kulna === 'garaz'));
      const dal = maGaraz && zdiPruceli(F, sousedi, ZA_GARAZI), garaz = dal && kGarazi(P, F, dal);
      if (garaz) { rada.push({ P, F, K:[], zdi:dal, garaz }); continue; }
      const zdi = zdiPruceli(F, sousedi), K = kandidati(F, zdi, profilPredku(F, zdi, barva));
      if (K.length) rada.push({ P, F, K, zdi });
    }
    for (const a of rada) {
      const V = rozhodni(a);
      if (V) { a.P.vjezd = V; ven.push(V); }
    }
    return ven;
  }
  return {
    blok,
    // Má v zemi auto dost domácností na to, aby vjezdy k ulici patřily?
    bezne:motor > .15,
    // Vjezdy, které by mohly zasáhnout do dílu krajiny. Díl kreslí jen ty se středem uvnitř.
    kolem(a, b) {
      const x0 = a * DIL, z0 = b * DIL;
      return deleni().kolem(x0, z0, x0 + DIL, z0 + DIL).flatMap(cislo => blok(cislo));
    },
    dil(a, b) { return this.kolem(a, b).filter(V => Math.floor(V.x / DIL) === a && Math.floor(V.z / DIL) === b); },
  };
}
