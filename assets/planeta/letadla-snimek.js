// Najde na leteckém snímku letadla, která na něm stála, aby jejich modely ve hře parkovaly
// na stejných místech. Hledá se podobnost s celým vykresleným půdorysem ve čtyřiadvaceti
// směrech. Body půdorysů jsou v metrech od středu křídla, u dopředu, v do strany.
import { TYPY } from './letadlo-tvar.js?v=423d6fd3';

const obe = p => [p, p.map(([u, v]) => [u, -v])];
const trup = (nos, ocas, r, od, k = 2) => [[nos, 0], [nos - k, r], [ocas + od, r], [ocas, .25 * r], [ocas, -.25 * r], [ocas + od, -r], [nos - k, -r]];
const kridla = (...hrana) => [...hrana, ...hrana.slice().reverse().filter(b => b[1]).map(([u, v]) => [u, -v])];
const rovne = (nos, ocas, S) => [trup(nos, ocas, 1.35, 6.4), [[1.35, 0], [1.1, 4.9], [.65, S], [-.95, S], [-1.45, 4.9], [-1.45, -4.9], [-.95, -S], [.65, -S], [1.1, -4.9]],
  ...obe([[3.3, 3.6], [3.3, 4.6], [-2.2, 4.6], [-2.2, 3.6]]), [[ocas + 2.5, 0], [ocas + 2.2, 3.65], [ocas + .8, 3.65], [ocas + .5, 0], [ocas + .8, -3.65], [ocas + 2.2, -3.65]]];
// S je rozpětí, L délka, nos vzdálenost přídě od středu křídla. Na místech `bily` musí být
// letadlo (příď a křídlo), na místech `zem` vedle trupu naopak zem. Zkoušejí se první.
const TVARY = {
  vrtule: { S: 10.8, L: 8, nos: 2.6, meritka: [1], bily: [[[1.7, 0], [.2, 0]], [[.1, 2.2], [.1, 3.6]]], zem: [[[3.3, 2.6], [2.7, 4]], [[-2.9, 2.3], [-3, 3.8]]],
    p: [[[2.4, .45], [2.6, 0], [2.4, -.45], [-1.2, -.6], [-5, -.25], [-5, .25], [-1.2, .6]], [[.85, -5.4], [.85, 5.4], [-.65, 5.4], [-.65, -5.4]], [[-4.2, -1.75], [-4.2, 1.75], [-5.1, 1.75], [-5.1, -1.75]]] },
  tryskac: { S: 17.5, L: 18, nos: 9.6, meritka: [.8, .95, 1.13, 1.35], bily: [[[7.4, 0], [6, 0], [4.6, 0]], [[-1.5, 4.2], [-2, 5.4], [-2.6, 6.8]]], zem: [[[6.4, 3.2], [5, 4.2], [3.8, 5.4]], [[-5.4, 5], [-5.6, 6.6]]],
    p: [trup(9.6, -8.4, .85, 1.8), [[2.1, 0], [-2.7, 8.75], [-3.9, 8.75], [-2.2, 0], [-3.9, -8.75], [-2.7, -8.75]], ...obe([[-3.6, .9], [-3.6, 2.3], [-6.6, 2.3], [-6.6, .9]]), [[-6.9, 0], [-8.6, 3.5], [-9.6, 3.5], [-9.2, 0], [-9.6, -3.5], [-8.6, -3.5]]] },
  // Dopravní letadlo s vrtulemi a rovným křídlem: kratší jako ATR 72, delší jako Dash 8.
  turbo: { S: 27, L: 27, nos: 11.6, meritka: [.9, 1.02], bily: [[[10, 0], [8, 0], [6, 0]], [[0, 6.5], [-.1, 8.5], [-.1, 10.5]]], zem: [[[6.5, 4.5], [5.5, 7], [4.5, 10]], [[-6, 5.5], [-7, 9]]], p: rovne(11.6, -15.4, 13.5) },
  dash: { S: 28.4, L: 32.6, nos: 14.6, meritka: [1], bily: [[[12, 0], [9.5, 0], [7, 0]], [[0, 6.5], [-.1, 8.5], [-.1, 10.5]]], zem: [[[6.5, 4.5], [5.5, 7], [4.5, 10]], [[-6, 5.5], [-7, 9]]], p: rovne(14.6, -18, 14.2) },
  // Menší tryskové s motory u ocasu.
  region: { S: 25.5, L: 33, nos: 17.2, meritka: [.94, 1.08], bily: [[[14, 0], [11, 0], [8, 0]], [[-.6, 5.4], [-1.8, 7.6], [-3, 10]]], zem: [[[11, 5], [8, 6.5], [5, 9]], [[-9.4, 6.5], [-10, 9.5]]],
    p: [trup(17.2, -15.8, 1.35, 3.8), [[4.4, 0], [1.6, 4], [-3.4, 12.75], [-4.8, 12.75], [-3.2, 4], [-3.2, -4], [-4.8, -12.75], [-3.4, -12.75], [1.6, -4]], ...obe([[-6.2, 1.3], [-6.2, 3], [-10.4, 3], [-10.4, 1.3]]), [[-12.6, 0], [-15, 4.3], [-16.2, 4.3], [-15.6, 0], [-16.2, -4.3], [-15, -4.3]]] },
  // Běžné dopravní s jednou uličkou, pak širokotrupé a čtyřmotorové.
  uzky: { S: 34.8, L: 38, nos: 17.6, meritka: [.92, 1.03], bily: [[[14, 0], [11, 0], [8, 0]], [[-.8, 8], [-2.4, 11], [-4, 14]]], zem: [[[12, 6], [9, 9], [6, 12]], [[-9.5, 7], [-11, 11]]],
    p: [trup(17.6, -20.4, 1.9, 8.4), [[5.6, 0], [2.6, 5], [-4.6, 17.4], [-6.2, 17.4], [-3.6, 5.6], [-3.6, -5.6], [-6.2, -17.4], [-4.6, -17.4], [2.6, -5]], ...obe([[5.4, 4.9], [5.4, 6.9], [1, 6.9], [1, 4.9]]), [[-14, 0], [-17.6, 6.2], [-19.4, 6.2], [-18.6, 0], [-19.4, -6.2], [-17.6, -6.2]]] },
  siroky: { S: 60.5, L: 64, nos: 29.5, meritka: [.8, .91, 1.02], bily: [[[24, 0], [19, 0], [13, 0]], [[-3, 13], [-6.5, 18], [-9.6, 23]]], zem: [[[20, 10], [15, 15], [8, 21]], [[-15.5, 11], [-19.5, 18]]],
    p: [trup(29.5, -34.5, 2.95, 13, 4), [[10, 0], [5.4, 8.6], [-11.6, 30.2], [-13.6, 30.2], [-6.2, 10], [-6, 0], [-6.2, -10], [-13.6, -30.2], [-11.6, -30.2], [5.4, -8.6]], ...obe([[8.6, 8], [8.6, 11.4], [1.6, 11.4], [1.6, 8]]), [[-24.6, 0], [-31, 10], [-33.2, 10], [-31.6, 0], [-33.2, -10], [-31, -10]]] },
  velky: { S: 72, L: 72, nos: 33, meritka: [.91, 1.07], bily: [[[27, 0], [21, 0], [15, 0]], [[-2, 14], [-6.5, 20], [-11, 27]]], zem: [[[22, 12], [16, 17], [10, 24]], [[-16.5, 13], [-21, 21]]],
    p: [trup(33, -39, 3.4, 15, 5), [[14, 0], [8, 9], [-14, 36], [-16.5, 36], [-7.6, 12], [-7, 0], [-7.6, -12], [-16.5, -36], [-14, -36], [8, -9]], ...obe([[11, 10.4], [11, 13.6], [4.4, 13.6], [4.4, 10.4]]), ...obe([[.4, 20.4], [.4, 23.2], [-5, 23.2], [-5, 20.4]]), [[-27, 0], [-34, 11.4], [-36.6, 11.4], [-35, 0], [-36.6, -11.4], [-34, -11.4]]] }
};
const SMERU = 24, UHEL = 2 * Math.PI / SMERU;
const uvnitr = (p, x, y) => { let c = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > y !== p[b][1] > y && x < (p[b][0] - p[a][0]) * (y - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]) c = !c; return c; };

// Půdorys rozostřený na velikost bodu snímku, po půl metru. Z něj se berou všechny směry.
function podoba({ S, L, p }) {
  const R = Math.ceil(Math.max(S, L) * .5 + 8), n = R * 4 + 1, a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / 2 - R, v = j / 2 - R; if (p.some(q => uvnitr(q, u, v))) a[j * n + i] = 1; }
  for (const [z, d, krok] of [[a, b, 1], [b, a, n]]) for (let k = krok; k < n * n - krok; k++) d[k] = (z[k - krok] + z[k] + z[k + krok]) / 3;
  return (u, v) => {
    const x = (u + R) * 2, y = (v + R) * 2, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, k = j * n + i;
    return i < 0 || j < 0 || i > n - 2 || j > n - 2 ? 0 : (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g;
  };
}
// Kolik z bodu snímku letadlo zakryje. Průměr předlohy je nula a její velikost jedna.
function predloha(tvar, vzorek, smer, meritko, krok, n, okno) {
  const R = (okno || Math.max(tvar.S, tvar.L) * .5 * meritko + 2.6) / krok, r = Math.ceil(R), c = Math.cos(smer), s = Math.sin(smer), kde = [], w = [];
  // Příď bývá od středu křídla jinak daleko než ocas, okno je proto posunuté na střed trupu.
  const posun = okno ? 0 : (tvar.nos - tvar.L / 2) * meritko / krok, su = Math.round(posun * c), sv = Math.round(posun * s);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.hypot(i, j) > R) continue;
    const x = (i + su) * krok / meritko, z = (j + sv) * krok / meritko;
    kde.push((j + sv) * n + i + su); w.push(vzorek(x * c + z * s, z * c - x * s));
  }
  const m = w.reduce((q, v) => q + v, 0) / w.length, d = Math.sqrt(w.reduce((q, v) => q + (v - m) ** 2, 0));
  const misto = strana => ([u, v]) => Math.round((u * s + strana * v * c) * meritko / krok) * n + Math.round((u * c - strana * v * s) * meritko / krok);
  const [prid, kridlo] = tvar.bily, [pred, za] = tvar.zem;
  return { kde: Int32Array.from(kde), w: Float32Array.from(w, v => (v - m) / d), d, m, smer, meritko, L: tvar.L * meritko,
    bily: [prid.map(misto(1)), kridlo.map(misto(1)), kridlo.map(misto(-1))], zem: [pred.map(misto(1)), pred.map(misto(-1)), za.map(misto(1)), za.map(misto(-1))] };
}
const sady = new Map();
function sada(typ, krok, n, okno) {
  const klic = typ + '|' + krok + '|' + n + '|' + (okno || '');
  let q = sady.get(klic);
  if (!q) {
    const tvar = TVARY[typ], vzorek = podoba(tvar);
    sady.set(klic, q = tvar.meritka.map(m => Array.from({ length: SMERU }, (_, h) => predloha(tvar, vzorek, h * UHEL, m, krok, n, okno))));
  }
  return q;
}

// Kolik z cesty od barvy země k bílé bod urazil. Stín ani tmavá skvrna pod zem nejdou.
// Zem je střední hodnota okna 24 × 24 bodů. Žluté čáry a zelený nátěr zmizí samy,
// protože se bere nejslabší ze tří barev.
function nadZemi(rgba, n) {
  const K = 8, m = Math.ceil(n / K), svet = new Uint8Array(n * n), zem = new Float32Array((m + 1) * (m + 1)), hist = new Uint16Array(256), ven = new Float32Array(n * n);
  for (let k = 0, i = 0; k < n * n; k++, i += 4) svet[k] = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
  for (let b = 0; b <= m; b++) for (let a = 0; a <= m; a++) {
    let pocet = 0, v = 0;
    hist.fill(0);
    for (let j = Math.max(0, b * K - 12); j < Math.min(n, b * K + 12); j++) for (let i = Math.max(0, a * K - 12); i < Math.min(n, a * K + 12); i++) { hist[svet[j * n + i]]++; pocet++; }
    for (let s = 0; s < pocet / 2;) s += hist[v++];
    zem[b * (m + 1) + a] = v;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = i / K | 0, b = j / K | 0, p = i / K - a, q = j / K - b, o = b * (m + 1) + a;
    const z = (zem[o] * (1 - p) + zem[o + 1] * p) * (1 - q) + (zem[o + m + 1] * (1 - p) + zem[o + m + 2] * p) * q;
    ven[j * n + i] = Math.max(0, Math.min(1, (svet[j * n + i] - z - 6) / Math.max(30, 235 - z)));
  }
  return ven;
}
// Převaha zelené v okolí bodu, po osmi bodech. Tráva se tak pozná i bez družice.
function zelenOkoli(rgba, n) {
  const K = 8, m = Math.ceil(n / K), v = new Float32Array(m * m), h = [];
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
    h.length = 0;
    for (let j = Math.max(0, b * K - 4); j < Math.min(n, b * K + 12); j += 2) for (let i = Math.max(0, a * K - 4); i < Math.min(n, a * K + 12); i += 2) {
      const q = 4 * (j * n + i);
      h.push(rgba[q + 1] - Math.max(rgba[q], rgba[q + 2]) * .6 - Math.min(rgba[q], rgba[q + 2]) * .4);
    }
    v[b * m + a] = h.sort((x, y) => x - y)[h.length >> 1];
  }
  return k => v[(k / n >> 3) * m + (k % n >> 3)];
}

// Jeden nebo víc obrysů v bodech rastru, díry se tím vynechají samy.
export function vypln(obrysy, sirka, vyska, zapis) {
  let z0 = Infinity, z1 = -Infinity;
  for (const p of obrysy) for (const [, y] of p) { z0 = Math.min(z0, y); z1 = Math.max(z1, y); }
  for (let j = Math.max(0, Math.ceil(z0)); j <= Math.min(vyska - 1, z1); j++) {
    const pruseciky = [];
    for (const p of obrysy) for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
      const [x, y] = p[a], [u, v] = p[b];
      if (y > j !== v > j) pruseciky.push(x + (j - y) / (v - y) * (u - x));
    }
    pruseciky.sort((a, b) => a - b);
    for (let a = 0; a + 1 < pruseciky.length; a += 2)
      for (let i = Math.max(0, Math.ceil(pruseciky[a])); i <= Math.min(sirka - 1, pruseciky[a + 1]); i++) zapis(j * sirka + i);
  }
}
export function podelCary(p, polomer, sirka, vyska, zapis) {
  for (let a = 1; a < p.length; a++) {
    const [x, y] = p[a - 1], [u, v] = p[a], kroku = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / polomer * 1.6));
    for (let k = 0; k <= kroku; k++) kruh(x + (u - x) * k / kroku, y + (v - y) * k / kroku, polomer, sirka, vyska, zapis);
  }
}
function kruh(x, y, r, sirka, vyska, zapis) {
  for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(vyska - 1, y + r); j++) {
    const d = Math.sqrt(r * r - (j - y) ** 2);
    for (let i = Math.max(0, Math.ceil(x - d)); i <= Math.min(sirka - 1, x + d); i++) zapis(j * sirka + i);
  }
}

const ROZPETI = [28, 35, 46, 61], RADIUS = 48, POMER = 1.06, HRUD = .13;
const VAHY = [1, 1, 1.3, 1.3, .7, .6, .6, .25], SOUCET = VAHY.reduce((a, b) => a + b);
// Skóre, od kterého je nález letadlem. Volné plochy bez brány potřebují víc.
const JISTE = 27;

// Body šablony v metrech: u dopředu od přídě (proto záporné), v do strany. Posouvá se
// podle bodu na hrudi trupu. První seznam leží na letadle, druhý na zemi těsně vedle něj.
function sablona(S, L) {
  const kridlo = (s, t) => [-.4 * L - .27 * S * t, s * (2.2 + t * (S / 2 - 2.2))], b = Math.max(5.2, .13 * S);
  const vedle = (s, body) => body.flatMap(t => [.15 * L, -.13 * L].map(d => [kridlo(s, t)[0] + d, kridlo(s, t)[1]]));
  return [
    [[-.06, -.13, -.2, -.27].map(u => [u * L, 0]), [-.07, -.16, -.25].flatMap(u => [[u * L, b], [u * L, -b]])],
    [[-.62, -.7, -.78, -.86].map(u => [u * L, 0]), [-.66, -.74, -.81].flatMap(u => [[u * L, b], [u * L, -b]])],
    ...[-1, 1].map(s => [[.18, .34, .5, .66, .82].map(t => kridlo(s, t)), vedle(s, [.4, .6, .8])]),
    [[[-.945 * L, -.1 * S], [-.945 * L, .1 * S], [-.93 * L, -.05 * S], [-.93 * L, .05 * S]],
      [[-1.06 * L, -.09 * S], [-1.06 * L, .09 * S], [-.945 * L, -.27 * S], [-.945 * L, .27 * S]]],
    ...[-1, 1].map(s => [[.62, .74, .86].map(t => kridlo(s, t)), [1.13, 1.2, 1.27].map(t => kridlo(s, t))]),
    [[-.05, -.08, -.11].map(u => [u * L, 0]), [[.05 * L, 0], [.08 * L, -.03 * S], [.08 * L, .03 * S], [.1 * L, 0]]]
  ];
}
const pamet = new Map();
function posuny(S, L, smer, krok, n) {
  const klic = S.toFixed(1) + '|' + L.toFixed(1) + '|' + smer.toFixed(3) + '|' + n;
  let q = pamet.get(klic);
  if (!q) {
    const c = Math.cos(smer) / krok, s = Math.sin(smer) / krok;
    q = sablona(S, L).flat().map(b => Int32Array.from(b, ([u, v]) => Math.round((u + HRUD * L) * s + v * c) * n + Math.round((u + HRUD * L) * c - v * s)));
    pamet.set(klic, q);
  }
  return q;
}
// Jeden bod smí rušit vozík nebo stín: na letadle platí druhý nejtmavší vzorek, vedle něj druhý
// nejjasnější. Ze tří vzorků na konci křídla platí všechny.
function nejtmavsi(svet, i, o) {
  let a = 255, b = 255;
  for (let t = 0; t < o.length; t++) { const h = svet[i + o[t]]; b = Math.min(b, Math.max(a, h)); a = Math.min(a, h); }
  return o.length > 3 ? b : a;
}
function nejjasnejsi(svet, i, o) {
  let a = 0, b = 0;
  for (let t = 0; t < o.length; t++) { const h = svet[i + o[t]]; b = Math.max(b, Math.min(a, h)); a = Math.max(a, h); }
  return o.length > 3 ? b : a;
}
function skore(svet, dum, i, q, S, mez) {
  let soucet = 0, nejmin = 99, domu = 0, zeme = 0, slabych = 1;
  for (let g = 0; g < 8; g++) {
    const uvnitr = q[2 * g], okoli = nejjasnejsi(svet, i, q[2 * g + 1]);
    // Na světlém betonu se bílé letadlo liší méně než na asfaltu.
    if (!g) zeme = Math.min(2.2, Math.max(.8, 95 / (255 - okoli)));
    const r = (nejtmavsi(svet, i, uvnitr) - okoli) * zeme;
    if (g < 4 && r < nejmin) nejmin = r; else if (g === 4 && r + 8 < nejmin) nejmin = r + 8;
    if (nejmin < 1 && --slabych < 0) return -99;
    if (nejmin < 1) nejmin = 99;
    soucet += VAHY[g] * Math.min(42, Math.max(-22, r));
    // Trup rozhodne o většině míst dřív, než přijdou na řadu křídla.
    if (g === 1 && soucet < mez) return -99;
    for (let a = 0; a < uvnitr.length; a++) if (dum[i + uvnitr[a]] && ++domu > 1) return -99;
  }
  return soucet / SOUCET * (S / 35) ** .35;
}

// Průměr okolí ve čtverci o straně 2r + 1, počítaný klouzavě po řádcích a sloupcích.
function rozmaz(svet, n, r) {
  const a = new Float32Array(n * n), b = new Float32Array(n * n), w = 2 * r + 1;
  for (let j = 0; j < n; j++) for (let i = -r, s = 0; i < n + r; i++) {
    if (i + r < n) s += svet[j * n + i + r];
    if (i - r - 1 >= 0) s -= svet[j * n + i - r - 1];
    if (i >= 0 && i < n) a[j * n + i] = s / w;
  }
  for (let i = 0; i < n; i++) for (let j = -r, s = 0; j < n + r; j++) {
    if (j + r < n) s += a[(j + r) * n + i];
    if (j - r - 1 >= 0) s -= a[(j - r - 1) * n + i];
    if (j >= 0 && j < n) b[j * n + i] = s / w;
  }
  return b;
}
// Letiště: plochy a pojezdy z mapy, brany jsou body u terminálů. Stavby jsou obrysy
// v metrech, světové souřadnice x na východ a z na jih.
export function najdiKrize({ rgba, n, krok, dx, dz }, { plochy = [], pojezdy = [], brany = [] }, stavby, mez = JISTE) {
  const bod = ([x, z]) => [n / 2 + (x + dx) / krok - .5, n / 2 + (z + dz) / krok - .5];
  const maska = new Uint8Array(n * n), dum = new Uint8Array(n * n), svet = new Uint8Array(n * n);
  for (const a of plochy) {
    const p = a.p.map(bod);
    vypln([p], n, n, k => { maska[k] = 1; });
    podelCary([...p, p[0]], 12 / krok, n, n, k => { maska[k] = 1; });
  }
  for (const c of pojezdy) podelCary(c.p.map(bod), 22 / krok, n, n, k => { maska[k] = 1; });
  for (const b of brany) kruh(...bod([b.x, b.z]), 82 / krok, n, n, k => { maska[k] = 1; });
  for (const p of stavby) vypln([p.map(bod)], n, n, k => { dum[k] = 1; });
  // Letadla jsou bílá, beton bývá žlutavý. Nejslabší barva je proto odliší líp než jas.
  for (let k = 0, i = 0; k < n * n; k++, i += 4) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    svet[k] = .5 * Math.min(r, g, b) + .5 * (.299 * r + .587 * g + .114 * b);
  }
  const kraj = Math.ceil(RADIUS / krok * 1.6), nalezy = [], okoli = rozmaz(svet, n, 9), hrudi = [];
  for (let j = kraj; j < n - kraj; j += 2) for (let i = kraj; i < n - kraj; i += 2) {
    const k = j * n + i;
    if (maska[k] && !dum[k] && svet[k] > 95 && svet[k] - okoli[k] > .11 * (255 - okoli[k])) hrudi.push(k);
  }
  // Letadlo u terminálu k němu stojí čelem. Opačný směr je možný, ale vzácný.
  const kDomu = (i, smer, L) => {
    const c = Math.cos(smer) / krok, s = Math.sin(smer) / krok;
    let q = dum[i + Math.round((HRUD * L + 3) * s) * n + Math.round((HRUD * L + 3) * c)] ? .6 : 1;
    for (const d of [6, 12, 18, 24, 30]) if (dum[i + Math.round((HRUD * L + d) * s) * n + Math.round((HRUD * L + d) * c)]) { q *= 1.35; break; }
    for (const d of [6, 12, 18, 24, 30]) if (dum[i - Math.round(((1 - HRUD) * L + d) * s) * n - Math.round(((1 - HRUD) * L + d) * c)]) { q *= .8; break; }
    return q;
  };
  for (const S of ROZPETI) for (let h = 0; h < 30; h++) {
    const smer = h * Math.PI / 15, L = S * POMER, q = posuny(S, L, smer, krok, n);
    for (const k of hrudi) {
      let v = skore(svet, dum, k, q, S, 14);
      if (v > 6 && (v *= kDomu(k, smer, L)) > .5 * mez) nalezy.push([v, k, smer, S, L]);
    }
  }
  nalezy.sort((a, b) => b[0] - a[0]);
  // Stejné letadlo se ozve mnohokrát, v podobném směru a poloze stačí nejlepší dvě velikosti.
  const hrube = [];
  for (const a of nalezy) {
    if (hrube.length >= 260) break;
    const x = a[1] % n, y = a[1] / n | 0;
    if (hrube.every(b => Math.abs(b[1] % n - x) > 5 || Math.abs((b[1] / n | 0) - y) > 5 || Math.abs(b[3] - a[3]) > 12 || Math.cos(b[2] - a[2]) < .88)) hrube.push(a);
  }
  const zkus = (nej, k, smer, S, L) => {
    const v = skore(svet, dum, k, posuny(S, L, smer, krok, n), S, 14);
    if (v < 6 || v * 1.35 <= nej[0]) return nej;
    const w = v * kDomu(k, smer, L);
    return w > nej[0] ? [w, k, smer, S, L] : nej;
  };
  // Nejdřív směr a poloha, potom velikost a štíhlost, nakonec ještě jednou poloha.
  const doladPolohu = (a, h, d) => {
    let nej = a;
    for (let s = -h; s <= h; s++) for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++)
      if (s || y || x) nej = zkus(nej, a[1] + y * n + x, a[2] + s * .07, a[3], a[4]);
    return nej;
  };
  const jemne = hrube.map(a => {
    let nej = doladPolohu(a, 2, 1);
    const [, k, smer, S] = nej;
    for (const m of [.84, .92, 1, 1.1]) for (const stihlost of [.98, 1.1]) for (const d of [-2, 0, 2])
      nej = zkus(nej, k + Math.round(d * Math.sin(smer)) * n + Math.round(d * Math.cos(smer)), smer, S * m, S * m * stihlost);
    return doladPolohu(nej, 1, 1);
  }).sort((a, b) => b[0] - a[0]);
  const letadla = [];
  for (const [v, k, smer, S, L] of jemne) {
    if (v < mez) break;
    const x = (k % n + .5 - n / 2) * krok - dx + HRUD * L * Math.cos(smer), z = ((k / n | 0) + .5 - n / 2) * krok - dz + HRUD * L * Math.sin(smer), sx = x - .45 * L * Math.cos(smer), sz = z - .45 * L * Math.sin(smer);
    if (letadla.every(b => Math.hypot(b.sx - sx, b.sz - sz) > .42 * (b.rozpeti + S))) letadla.push({ x, z, sx, sz, smer, rozpeti:S, delka:L, jistota:v });
  }
  pamet.clear();
  return letadla;
}

const KOLEM = [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]];

// Stojánky malých letišť v mapě často chybí. Hledá se proto v celém areálu, kde neroste tráva.
// Skutečná délka a rozpětí. Konce křídel jsou na snímku tenčí než bod, předloha proto
// často sedne na menší letadlo. Měří se, kam až je trup a křídlo světlejší než zem.
function rozmery(svet, n, krok, bod, a) {
  const [i0, j0] = bod([a.kx, a.kz]), c = Math.cos(a.smer) / krok, s = Math.sin(a.smer) / krok, velke = a.rozpeti > 40;
  const v = (u, w) => {
    const x = i0 + u * c - w * s, y = j0 + u * s + w * c, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, k = j * n + i;
    return i < 0 || j < 0 || i > n - 2 || j > n - 2 ? 0 : (svet[k] * (1 - f) + svet[k + 1] * f) * (1 - g) + (svet[k + n] * (1 - f) + svet[k + n + 1] * f) * g;
  };
  const pul = velke ? 2 : 1, stred = (h, od) => h.slice(od).sort((x, y) => x - y)[(h.length - od) >> 1];
  // Jde od středu ven, dokud dva vzorky za sebou neklesnou pod polovinu jasu trupu.
  const konec = (vzorek, od, mez, prah) => { let k = od; for (let d = od, tma = 0; d < mez && tma < 3; d += .75) { if (vzorek(d) > prah) { k = d; tma = 0; } else tma++; } return k; };
  const trup = d => Math.max(v(d, 0), v(d, pul * .7), v(d, -pul * .7)), nosu = a.delka * .46, ocasu = a.delka - nosu;
  const jas = stred(Array.from({ length: 20 }, (_, k) => trup((k / 19 - .5) * a.delka * .7)), 0);
  const pred = konec(trup, nosu * .5, nosu * 1.5, jas * .5), za = konec(d => trup(-d), ocasu * .5, ocasu * 1.5, jas * .5);
  const sip = SIP[a.typ], kridlo = (d, strana) => { let m = 0; for (let u = -2.25; u <= 3; u += .75) m = Math.max(m, v(sip[0] - sip[1] * d + u, strana * d)); return m; };
  const strany = [1, -1].map(q => { const h = stred(Array.from({ length: 12 }, (_, k) => kridlo((.2 + k * .03) * a.rozpeti, q)), 0); return konec(d => kridlo(d, q), a.rozpeti * .3, a.rozpeti * .85, h * .45); });
  return { delka: pred + za + .75, rozpeti: 2 * Math.min(Math.max(...strany), Math.min(...strany) * 1.25) + .75, pred, za };
}
// Osa křídla: kde začíná u trupu a o kolik se s každým metrem ven stáčí dozadu.
const SIP = { vrtule: [.1, 0], tryskac: [.6, .47], turbo: [0, 0], dash: [0, 0], region: [1.6, .45], uzky: [2.2, .42], siroky: [3.4, .52], velky: [5, .56] };

// Zůstane tryskáč, který není úplně zřetelný? Mezi soukromými letadly spíš ano.
export const jeTryskac = ({ jistota, plocha }, soukrome, sousedu) => jistota < 66 ? soukrome && sousedu(90) > 1 : soukrome || jistota > 76 || !!plocha || sousedu(75) > 1;
// Kříže hledá na velkém letišti jiné vlákno, `krize` je slib jeho výsledku.
export async function letadlaNaSnimku({ rgba, n, krok, dx, dz }, { plochy = [], pojezdy = [], arealy = [], drahy = [], brany = [], velke, rozsah }, stavby, krize) {
  const bod = ([x, z]) => [n / 2 + (x + dx) / krok - .5, n / 2 + (z + dz) / krok - .5], maska = new Uint8Array(n * n), zelen = zelenOkoli(rgba, n);
  for (const a of arealy) vypln([a.p.map(bod)], n, n, k => { if (zelen(k) < 7) maska[k] = 1; });
  for (const a of plochy) {
    const p = a.p.map(bod);
    vypln([p], n, n, k => { maska[k] = 2; });
    podelCary([...p, p[0]], 8 / krok, n, n, k => { maska[k] = 2; });
  }
  for (const c of pojezdy) podelCary(c.p.map(bod), 14 / krok, n, n, k => { maska[k] ||= 1; });
  // Čísla a pruhy na dráze mají velikost malého letadla.
  for (const d of drahy) podelCary([d.a, d.b].map(bod), 25 / krok, n, n, k => { maska[k] = 0; });
  for (const p of stavby) vypln([p.map(bod)], n, n, k => { maska[k] = 9; });
  if (rozsah) {
    const [i0, j0] = bod(rozsah), [i1, j1] = bod(rozsah.slice(2));
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) if (i < i0 || i > i1 || j < j0 || j > j1) maska[k] = 0;
  }
  const svet = nadZemi(rgba, n), vse = [], mozna = [];
  const shoda = (k, { kde, w }) => {
    let s = 0, ss = 0, c = 0;
    for (let t = 0; t < kde.length; t++) { const v = svet[k + kde[t]]; s += v; ss += v * v; c += v * w[t]; }
    return [c / Math.sqrt(Math.max(.05, ss - s * s / kde.length)), c, s / kde.length];
  };
  const prumer = (k, o) => { let s = 0; for (let t = 0; t < o.length; t++) s += svet[k + o[t]]; return s / o.length; };
  // Bílá střecha nebo přívěs vyplní i místa vedle trupu. U letadla je tam zem.
  const moznaLetadlo = (k, { bily, zem }) => {
    let slabsi = 1, tmave = 0;
    for (let t = 0; t < 3; t++) { slabsi = Math.min(slabsi, prumer(k, bily[t])); if (slabsi < .13) return false; }
    for (let t = 0; t < 4; t++) if (prumer(k, zem[t]) < slabsi * .72) tmave++;
    return tmave > 2;
  };
  const jeLetadlo = (k, { bily, zem }) => {
    const slabsi = Math.min(...bily.map(o => prumer(k, o))), vedle = zem.map(o => prumer(k, o)).sort((a, b) => a - b);
    return slabsi > .15 && slabsi - vedle[2] > .06 && slabsi - vedle[1] > .13;
  };
  const vDomech = (k, { kde, w }) => { let v = 0, m = 0; for (let t = 0; t < kde.length; t += 3) if (w[t] > 0) { v++; if (maska[k + kde[t]] === 9) m++; } return m / v; };
  for (const typ of Object.keys(TVARY)) {
    if (velke && typ === 'vrtule') continue;
    const tvar = TVARY[typ], S = sada(typ, krok, n), pocet = S.length, kraj = Math.ceil((Math.max(tvar.S, tvar.L) * .5 + Math.abs(tvar.nos - tvar.L / 2)) * tvar.meritka.at(-1) / krok) + 5;
    for (let j = kraj; j < n - kraj; j++) for (let i = kraj + (j & 1); i < n - kraj; i += 2) {
      const k = j * n + i;
      if (!maska[k] || maska[k] === 9 || svet[k] < .2) continue;
      let okoli = 0;
      for (const [a, b] of KOLEM) okoli += svet[k + b * n + a] / 8;
      if (svet[k] - okoli < .06) continue;
      let hrube = 0, hm = 0, hh = 0;
      for (let m = 0; m < pocet; m++) for (let h = 0; h < SMERU; h++) if (typ === 'vrtule' || moznaLetadlo(k, S[m][h])) { const r = shoda(k, S[m][h])[0]; if (r > hrube) { hrube = r; hm = m; hh = h; } }
      if (hrube < .52) continue;
      let nej = [0];
      for (let m = Math.max(0, hm - 1); m <= Math.min(pocet - 1, hm + 1); m++) for (const h of [hh + SMERU - 1, hh, hh + 1]) for (const q of [k, k - 1, k + 1, k - n, k + n]) {
        const p = S[m][h % SMERU], [r, c, stred] = shoda(q, p);
        if (r > nej[0]) nej = [r, c / p.d, q, h % SMERU, m, stred - c / p.d * p.m];
      }
      const [r, zisk, q, h, m, zem] = nej;
      if (r * 100 < MEZ[typ] - 8 || zisk < (typ === 'vrtule' ? .15 : .36)) continue;
      const p = S[m][h];
      if (vDomech(q, p) > .06) continue;
      const sedi = r * 100 >= MEZ[typ] && (typ === 'vrtule' ? zisk >= .26 : zem <= .5 * zisk && jeLetadlo(q, p));
      (sedi ? vse : mozna).push({ typ, r, zisk, k: q, h, m });
    }
  }
  const ven = [];
  // Kříž menšího letadla sedí i napříč většího. O druhu a směru proto rozhodne okno, do
  // kterého se vejdou všechna, a při shodě to s delším trupem.
  const naSvete = k => [(k % n + .5 - n / 2) * krok - dx, ((k / n | 0) + .5 - n / 2) * krok - dz];
  // Na velkém letišti se malá hledají jen stranou od bran: vozíky a mosty u nich vypadají podobně.
  const uBran = k => { const [x, z] = naSvete(k); return velke && brany.some(b => Math.hypot(b.x - x, b.z - z) < 140); };
  const okna = ['tryskac', 'turbo', 'dash', 'region', 'uzky'].flatMap(typ => sada(typ, krok, n, 22).flatMap((q, m) => q.map(({ w }, h) => ({ typ, m, h, w }))));
  const { kde } = sada('uzky', krok, n, 22)[0][0];
  // Hodnoty v okně kolem bodu bez průměru. Všechny předlohy se s nimi porovnají nejdřív posunuté
  // po dvou bodech, po jednom už jen ty nejlepší.
  const okno = k => {
    const v = Float32Array.from(kde, o => svet[k + o]), stred = v.reduce((a, b) => a + b) / v.length;
    let s = 0;
    for (let t = 0; t < v.length; t++) s += (v[t] -= stred) * v[t];
    return { k, v, d: Math.sqrt(Math.max(.05, s)) };
  };
  const vOkne = ({ v, d }, { typ, w }) => { let c = 0; for (let t = 0; t < v.length; t++) c += v[t] * w[t]; return c / d - (typ === 'tryskac' ? .015 : 0); };
  const souboj = a => {
    const kolem = Array.from({ length: 25 }, (_, q) => okno(a.k + ((q / 5 | 0) - 2) * n + q % 5 - 2)), hrubsi = kolem.filter((_, q) => !(q % 5 % 2) && !((q / 5 | 0) % 2));
    const zkus = okna.filter(p => p.typ !== 'tryskac' || !uBran(a.k)).map(p => [Math.max(...hrubsi.map(o => vOkne(o, p))), p]).sort((p, q) => q[0] - p[0]).slice(0, 24);
    let nej = [vOkne(kolem[12], okna.find(p => p.typ === a.typ && p.m === a.m && p.h === a.h)) + (a.typ === 'tryskac' && a.r > .7 ? .045 : 0), a];
    for (const [, p] of zkus) for (const o of kolem) { const r = vOkne(o, p); if (r > nej[0]) nej = [r, { typ: p.typ, m: p.m, h: p.h, k: o.k }]; }
    return { ...a, ...nej[1] };
  };
  const umisti = a => {
    const tvar = TVARY[a.typ], M = tvar.meritka[a.m], [x, z] = naSvete(a.k);
    // Směr mezi dvěma předlohami dopočítá vrchol paraboly.
    const P = sada(a.typ, krok, n)[a.m], [l, s, p] = [-1, 0, 1].map(d => shoda(a.k, P[(a.h + d + SMERU) % SMERU])[0]), smer = (a.h + Math.max(-.5, Math.min(.5, .5 * (l - p) / Math.min(-1e-6, l - 2 * s + p)))) * UHEL;
    const c = Math.cos(smer), q = Math.sin(smer), nos = tvar.nos * M, pul = nos - tvar.L * M / 2;
    return { x: x + nos * c, z: z + nos * q, sx: x + pul * c, sz: z + pul * q, kx: x, kz: z, smer, rozpeti: tvar.S * M, delka: tvar.L * M, typ: a.typ, jistota: 100 * a.r, zisk: a.zisk, plocha: maska[a.k] === 2 };
  };
  const vyber = seznam => {
    for (const a of seznam) {
      if (a.typ === 'tryskac' && uBran(a.k)) continue;
      const tvar = TVARY[a.typ], M = tvar.meritka[a.m], [x, z] = naSvete(a.k);
      if (ven.some(b => Math.hypot(b.kx - x, b.kz - z) < .36 * (b.rozpeti + tvar.S * M))) continue;
      ven.push(umisti(a.typ !== 'vrtule' && tvar.S < 40 ? souboj(a) : a));
    }
  };
  const slaby = a => a.typ === 'tryskac' && a.r < .66;
  vyber(vse.sort((a, b) => b.r - a.r).filter(a => !slaby(a)));
  // Kde stojí jistých tryskáčů víc, tam jsou to i ty méně zřetelné.
  const soukrome = !velke && ven.filter(a => a.typ !== 'vrtule' && a.jistota > 76).length > 3;
  if (soukrome) vyber(vse.filter(slaby));
  // Osamělé sportovní letadlo musí být jisté, v řadě za jistým stačí méně. Tryskáč je
  // větší a bílý, stačí mu slabší podoba. Čáry a vozíky mívají jen čtvrtinu jeho jasu.
  const jiste = ven.filter(a => a.typ !== 'vrtule' || a.jistota > 78 && a.zisk > .3);
  const blizko = (a, m) => jiste.filter(b => b !== a && Math.hypot(a.kx - b.kx, a.kz - b.kz) < m).length;
  const letadla = ven.filter(a => jiste.includes(a) ? a.typ !== 'tryskac' || jeTryskac(a, soukrome, m => blizko(a, m)) : a.zisk > .4 && blizko(a, 45));
  // Dopravní letadlo mimo stojánku se napříč podobá tryskáči. Rozhodne předloha, která ho našla sama.
  for (const a of ven) if (a.typ === 'tryskac' && !letadla.includes(a)) {
    const b = vse.find(b => b.typ !== 'tryskac' && b.typ !== 'vrtule' && naSvete(b.k).every((v, i) => Math.abs(v - (i ? a.kz : a.kx)) < 7));
    if (b) letadla.push(umisti(b));
  }
  // Na světlém betonu mezi vozíky je podoba slabá. Tam rozhodnou ramena kříže a předloha
  // jen potvrdí, že letadlo opravdu leží podél, a ne napříč.
  if (plochy.length) for (const a of await krize || najdiKrize({ rgba, n, krok, dx, dz }, { plochy, pojezdy, brany }, stavby)) {
    if (letadla.some(b => Math.hypot(a.sx - b.sx, a.sz - b.sz) < .42 * Math.max(a.rozpeti, b.rozpeti))) continue;
    const i0 = Math.round(n / 2 + (a.sx + dx) / krok - .5), j0 = Math.round(n / 2 + (a.sz + dz) / krok - .5), nej = [null, [.5], [0]];
    for (const typ of ['region', 'uzky', 'siroky', 'velky']) sada(typ, krok, n).forEach((q, m) => q.forEach((p, h) => {
      const d = Math.abs(((p.smer - a.smer) * 180 / Math.PI + 900) % 360 - 180), kam = d < 20 ? 1 : d > 60 && d < 120 ? 2 : 0, o = Math.ceil(p.L * .62 / krok) + 6;
      if (kam && i0 > o && j0 > o && i0 < n - o && j0 < n - o) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
        const k = (j0 + j) * n + i0 + i, r = svet[k] < .2 ? 0 : shoda(k, p)[0];
        if (r > nej[kam][0]) nej[kam] = [r, { typ, m, h, k, r, zisk: 0 }];
      }
    }));
    if (nej[1][1] && nej[1][0] > nej[2][0] - (a.jistota > 50 ? .06 : .03)) letadla.push({ ...umisti(nej[1][1]), jistota: 100 * nej[1][0] });
  }
  // Sportovní letadla stojí v řadách těsně u sebe. Mezi jistými proto stačí slabší podoba, čím
  // víc jich kolem je, tím slabší. O směru napoví, kam míří ostatní.
  const rada = letadla.filter(a => a.typ === 'vrtule');
  for (const a of [...vse, ...mozna].sort((a, b) => b.r - a.r)) {
    if (a.typ !== 'vrtule') continue;
    const [x, z] = naSvete(a.k), sousede = rada.filter(b => Math.hypot(b.kx - x, b.kz - z) < 45);
    if (sousede.length < 3 || letadla.some(b => Math.hypot(b.kx - x, b.kz - z) < .36 * (b.rozpeti + TVARY.vrtule.S))) continue;
    if (a.zisk < (sousede.length > 4 ? .36 : .56) * sousede.map(b => b.zisk).sort((p, q) => p - q)[sousede.length >> 1]) continue;
    let nej = [0];
    sada('vrtule', krok, n)[0].forEach((p, h) => {
      const podel = sousede.filter(b => Math.cos(2 * (b.smer - h * UHEL)) > .85).length / sousede.length, r = shoda(a.k, p)[0] + .12 * podel;
      if (r > nej[0]) nej = [r, h];
    });
    letadla.push(umisti({ ...a, h: nej[1] }));
  }
  return letadla.filter(a => a.typ !== 'vrtule' || svetlaPlocha(svet, n, krok, bod, a) < 115).map(a => ({ x: a.kx, z: a.kz, smer: a.smer, jistota: a.jistota, ...urciTyp(a.typ, rozmery(svet, n, krok, bod, a), soukrome) }));
}
// Špička nebo křídlo velkého letadla vypadá jako malé letadlo, souvislá světlá plocha pod ním je
// ale mnohem větší. Vrací její metry čtvereční, sportovní letadlo jich má kolem třiceti.
function svetlaPlocha(svet, n, krok, bod, { kx, kz, zisk }) {
  const [ci, cj] = bod([kx, kz]).map(Math.round), dosah = (16 / krok) ** 2, videl = new Set(), fronta = KOLEM.map(([a, b]) => (cj + Math.sign(b)) * n + ci + Math.sign(a)).concat(cj * n + ci);
  let bodu = 0;
  while (fronta.length) {
    const k = fronta.pop(), i = k % n - ci, j = (k / n | 0) - cj;
    if (videl.has(k) || i * i + j * j > dosah) continue;
    videl.add(k);
    if (svet[k] < .42 * zisk) continue;
    bodu++;
    fronta.push(k - 1, k + 1, k - n, k + n);
  }
  return bodu * krok * krok;
}
// O typu rozhoduje změřené rozpětí. Délka vychází kratší, když barevný ocas nebo příď splyne
// se zemí, proto se trup podle ní jen prodlouží, zkrátí se nejvýš o málo. Na letišti pro
// soukromé lety bývá i letadlo velké jako menší dopravní soukromé.
export function urciTyp(podoba, { rozpeti: S, delka: L }, soukrome = false) {
  const rovne = !soukrome && (podoba === 'turbo' || podoba === 'dash');
  const typ = podoba === 'vrtule' ? 'vrtule' : S > 46 ? podoba === 'velky' && S > 62 ? 'velky' : 'siroky' : rovne && S > 20 && S < 32 ? 'turbo' :
    S > 22.4 && S < 31.5 && soukrome ? 'soukromy' : S > 26.4 ? 'uzky' : S > 22.4 ? 'region' : 'tryskac';
  const t = TYPY[typ], [od, po] = { vrtule: [1, 1], uzky: S > 31.5 ? [1, 1] : [.74, .86], siroky: [.79, 1.08], velky: [.96, 1.2], region: [.9, 1.06], turbo: [.92, 1.06], tryskac: [.66, 1.14], soukromy: [.8, 1.08] }[typ];
  const meritko = Math.min(po, Math.max(od, S / t.rozpeti));
  if (!t.rezy) return { typ, meritko, pred: 0, zad: 0 };
  const navic = L / meritko - t.L, [, , nejmin, nejminZad] = t.rezy, zmena = Math.max(-.075 * t.L, Math.min(.18 * t.L, navic));
  // O víc než desetinu kratší trup je spíš nedoměřený.
  const d = navic < -.1 * t.L ? 0 : zmena;
  return { typ, meritko, pred: Math.max(nejmin, .48 * d), zad: Math.max(nejminZad, .52 * d) };
}
// Od jaké podoby je nález letadlem. U větších se v okně sejdou i vozíky, mosty a stíny.
const MEZ = { vrtule: 64, tryskac: 61, turbo: 66, dash: 66, region: 64, uzky: 62, siroky: 60, velky: 60 };
