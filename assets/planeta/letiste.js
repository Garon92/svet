// Letiště. Osy drah, pojezdové dráhy, odbavovací plochy a východy k letadlům jsou z mapy,
// šířka dráhy a její práh z leteckého snímku. Podrobnosti v docs/planeta-letiste.md.
import { clipPolyline, clipPolygon, classifyRings } from '../vendor/vektor/vektor.js';
import { omez } from './prostor.js?v=27da7ac0';
import { SEKANA } from './puda.js?v=27da7ac0';
import { ASFALT, BETON } from './dlazba.js?v=27da7ac0';
import { podelCary, vypln } from './letadla-snimek.js?v=27da7ac0';

const R = 1280;
export const PLOCHA = 102;

// Vrstva aeroway jedné mapové dlaždice, oříznutá na její vlastní část výřezu.
export function zapisLetiste(vrstva, prevedBod, box) {
  const cil = { drahy: [], pojezdy: [], plochy: [], brany: [], heliporty: [] };
  if (!vrstva) return cil;
  const bod = p => prevedBod(p, vrstva.extent);
  for (let k = 0; k < vrstva.length; k++) {
    const f = vrstva.feature(k), t = f.properties, druh = t.class, ref = String(t.ref || '');
    if (f.type === 1) {
      const kam = druh === 'gate' ? cil.brany : druh === 'helipad' ? cil.heliporty : null;
      for (const [p] of kam ? f.loadGeometry() : []) {
        const [x, z] = bod(p);
        if (x >= box[0] && x < box[2] && z >= box[1] && z < box[3]) kam.push({ ref, x, z });
      }
    } else if (f.type === 2) {
      const kam = druh === 'runway' ? cil.drahy : druh === 'taxiway' ? cil.pojezdy : null;
      for (const linie of kam ? f.loadGeometry() : []) {
        for (const p of clipPolyline(linie.map(bod), box)) if (p.length > 1) kam.push({ ref, p });
      }
    } else if (['runway', 'taxiway', 'apron', 'aerodrome', 'helipad'].includes(druh)) {
      for (const poly of classifyRings(f.loadGeometry())) {
        const [p, ...diry] = poly.map(r => clipPolygon(r.map(bod), box));
        if (p?.length >= 3) cil.plochy.push({ druh, ref, p, diry: diry.filter(q => q.length >= 3) });
      }
    }
  }
  return cil;
}

// Dlaždice se do dat přidá až celá, vadná by nechala půl dráhy.
export function pridejLetiste(data, cil) {
  const l = data.letiste ??= { drahy: [], pojezdy: [], plochy: [], brany: [], heliporty: [] };
  for (const k of Object.keys(l)) l[k].push(...cil[k]);
}

const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const oznaceni = ref => {
  const c = ref.toUpperCase().replace(/\s/g, '').split(/[/;-]/).filter(s => /^(0?[1-9]|[12]\d|3[0-6])[LRCTGW]?$/.test(s));
  return c.length === 2 ? c.map(s => /^\d(\D|$)/.test(s) ? '0' + s : s) : [];
};
const klicRef = ref => oznaceni(ref).sort().join('/') || ref;

// Dráhu rozříznutou dlaždicemi a křižovatkami spojíme zpátky do jedné rovné čáry.
export function spojDrahy(kusy) {
  const zbyva = kusy.map(k => ({ ref: k.ref, a: k.p[0], b: k.p[k.p.length - 1] })).filter(k => vzd(k.a, k.b) > 1);
  const drahy = [];
  while (zbyva.length) {
    const d = zbyva.pop();
    for (let zmena = true; zmena;) {
      zmena = false;
      for (let i = 0; i < zbyva.length; i++) {
        const k = zbyva[i];
        if (k.ref && d.ref && klicRef(k.ref) !== klicRef(d.ref)) continue;
        const u = [d.b[0] - d.a[0], d.b[1] - d.a[1]], v = [k.b[0] - k.a[0], k.b[1] - k.a[1]];
        const L = Math.hypot(...u), M = Math.hypot(...v), kosinus = (u[0] * v[0] + u[1] * v[1]) / (L * M);
        if (Math.abs(kosinus) < (Math.min(L, M) < 30 ? .95 : .9985)) continue;
        // Na stejné přímce a bez mezery větší než křižovatka.
        const podel = p => ((p[0] - d.a[0]) * u[0] + (p[1] - d.a[1]) * u[1]) / L, stranou = p => Math.abs((p[0] - d.a[0]) * u[1] - (p[1] - d.a[1]) * u[0]) / L;
        if (Math.max(stranou(k.a), stranou(k.b)) > 4) continue;
        const [od, po] = [podel(k.a), podel(k.b)].sort((x, y) => x - y);
        if (od > L + 6 || po < -6) continue;
        const konce = [d.a, d.b, k.a, k.b].sort((x, y) => podel(x) - podel(y));
        [d.a, d.b] = [konce[0], konce[3]];
        d.ref ||= k.ref;
        zbyva.splice(i, 1);
        zmena = true;
        break;
      }
    }
    if (vzd(d.a, d.b) > 60) drahy.push(d);
  }
  return drahy;
}

// Číslo na prahu je kurz v desítkách stupňů. Které patří ke kterému konci, řekne směr dráhy.
export function cislaDrahy({ ref, a, b }) {
  const c = oznaceni(ref), kurz = (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360;
  if (!c.length) return ['', ''];
  const rozdil = s => Math.abs((parseInt(s, 10) * 10 - kurz + 540) % 360 - 180);
  return rozdil(c[0]) <= rozdil(c[1]) ? c : [c[1], c[0]];
}

const jas = (rgba, k) => .3 * rgba[k] + .59 * rgba[k + 1] + .11 * rgba[k + 2];
// Jas snímku v metrech od středu výřezu, bez snímku NaN.
function ctiJas({ rgba, n, krok, dx, dz }) {
  return (x, z) => {
    const u = n / 2 + (x + dx) / krok - .5, v = n / 2 + (z + dz) / krok - .5, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return NaN;
    const k = (i + n * j) * 4, r = n * 4, p = u - i, q = v - j;
    if (!rgba[k + 3] || !rgba[k + r + 7]) return NaN;
    return (jas(rgba, k) * (1 - p) + jas(rgba, k + 4) * p) * (1 - q) + (jas(rgba, k + r) * (1 - p) + jas(rgba, k + r + 4) * p) * q;
  };
}

// Příčný řez dráhou zprůměrovaný po její délce. Bílé postranní čáry jsou úzké a souměrné podle osy,
// ta v mapě ale může být o pár metrů vedle. Vrací šířku a posun osy doprava ve směru dráhy.
function sirkaZeSnimku(svetlost, { a, b }) {
  const L = vzd(a, b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, M = 60, D = .75, rez = [];
  for (let o = -M; o <= M; o++) {
    let s = 0, k = 0;
    for (let t = 20; t < L - 20; t += 4) {
      const v = svetlost(a[0] + ux * t - uz * o * D, a[1] + uz * t + ux * o * D);
      if (v === v) { s += v; k++; }
    }
    if (k < 40) return null;
    rez.push(s / k);
  }
  const strana = (i, z) => rez[i] - .5 * (rez[i + 3 * z] + rez[i + 4 * z]);
  const spicka = o => { const i = o + M, l = strana(i, -1), p = strana(i, 1); return Math.min(l, p) < 2.5 ? 0 : (l + p) / 2; };
  const nalezy = [];
  for (let o = 10; o <= 42; o++) for (let e = -4; e <= 4; e++) {
    const s = Math.min(spicka(e + o), spicka(e - o));
    if (s > 5) nalezy.push([s, o * 2 * D, e * D]);
  }
  // Vnitřní dvojice patří značkám pro dosednutí, okraj je ta nejširší dost výrazná.
  const mez = .55 * Math.max(...nalezy.map(n => n[0])), okraje = nalezy.filter(n => n[0] >= mez), nejvic = Math.max(...okraje.map(n => n[1]));
  const n = okraje.filter(n => n[1] > nejvic - 3).sort((x, y) => y[0] - x[0])[0];
  return n ? { sirka: n[1], posun: n[2] } : null;
}

const SIRKY = [18, 23, 30, 45, 60];
const zaokrouhli = w => SIRKY.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);

// Práh dráhy pozná podle pruhů: aspoň třicet metrů dlouhé světlé pole přes celou šířku, před ním i za ním
// tma. Značky pro dosednutí jsou také bílé, ale nesahají od osy až k okraji. Rozhoduje proto nejtmavší část
// šířky. Vrací vzdálenost začátku pruhů od konce dráhy a jejich délku.
function prahZeSnimku(svetlost, a, b, w) {
  const L = vzd(a, b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, K = 2, casti = Math.max(2, Math.round((w / 2 - 4) / 5)), pas = (w / 2 - 3.5) / casti, kus = [];
  for (let t = -20; t < Math.min(L * .55, 1150); t += K) {
    const rada = [];
    for (let c = 0; c < 2 * casti; c++) {
      const e = c % 2 ? 1 : -1, o = 1.8 + pas * (c >> 1);
      let s = 0;
      for (let q = 0; q < 6; q++) { const v = e * (o + pas * (q + .5) / 6); s += svetlost(a[0] + ux * t - uz * v, a[1] + uz * t + ux * v) / 6; }
      rada.push(s);
    }
    kus.push(rada);
  }
  const prumer = (i, od, po, c) => { let s = 0; for (let j = od; j < po; j++) s += kus[i + j][c]; return s / (po - od); };
  // Každá třetina délky musí být světlá sama, jinak by pruhy předstíralo i stojící letadlo.
  const kontrast = (i, delka) => {
    const d = (delka - 2) / 3 | 0;
    let min = Infinity;
    for (let c = 0; c < 2 * casti; c++) {
      const pred = prumer(i, -6, -2, c), za = prumer(i, delka + 3, delka + 6, c);
      const uvnitr = Math.min(prumer(i, 1, 1 + d, c), prumer(i, 1 + d, 1 + 2 * d, c), prumer(i, 1 + 2 * d, delka - 1, c));
      // Na okraji snímku může strana před prahem chybět, nález pak musí být dvakrát výraznější.
      min = Math.min(min, pred === pred ? uvnitr - Math.max(pred, za) : .5 * (uvnitr - za));
    }
    return min;
  };
  let nej = 0, kde = null;
  for (const delka of [15, 23]) for (let i = 6; i + delka + 6 < kus.length; i++) {
    const s = kontrast(i, delka) * (delka > 15 ? 1.08 : 1);
    if (s > nej) { nej = s; kde = [i * K - 20, delka * K]; }
  }
  return nej > 9 ? kde : null;
}

// Travnatou dráhu pozná družicový pokryv, prašnou navíc hnědá barva na snímku.
function povrchDrahy({ a, b }, { cover, size, step }, obraz) {
  const stred = (size - 1) / 2, L = vzd(a, b), barva = [0, 0, 0];
  let zelen = 0, hola = 0, n = 0, nn = 0;
  for (let t = 10; t < L - 10; t += 4) {
    const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L;
    const k = cover?.[Math.round(stred + x / step) + size * Math.round(stred + z / step)];
    if ([10, 20, 30, 40, 90, 100].includes(k)) zelen++; else if (k === 60) hola++;
    n++;
    if (!obraz) continue;
    const i = Math.floor(obraz.n / 2 + (x + obraz.dx) / obraz.krok), j = Math.floor(obraz.n / 2 + (z + obraz.dz) / obraz.krok), o = (i + obraz.n * j) * 4;
    if (i < 0 || j < 0 || i >= obraz.n || j >= obraz.n || !obraz.rgba[o + 3]) continue;
    for (let c = 0; c < 3; c++) barva[c] += obraz.rgba[o + c];
    nn++;
  }
  if (zelen > n / 2) return 'trava';
  const [r, , m] = barva;
  return hola > n / 2 && nn > 20 && r > 1.24 * m && L < 1900 ? 'hlina' : 'zpevneny';
}

const naKraji = ([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > R - 4;

export function popisDrahy(d, data, obraz) {
  const svetlost = obraz && ctiJas(obraz), povrch = povrchDrahy(d, data, obraz), zpevnena = povrch === 'zpevneny', L = vzd(d.a, d.b);
  const u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L], [cisloA, cisloB] = cislaDrahy(d);
  let zMapy = 0, nejdelsi = 0;
  for (const q of data.letiste.plochy) if (q.druh === 'runway') {
    let strana = 0, min = Infinity, max = -Infinity;
    for (const [x, z] of q.p) {
      strana = Math.max(strana, Math.abs((x - d.a[0]) * u[1] - (z - d.a[1]) * u[0]));
      const t = (x - d.a[0]) * u[0] + (z - d.a[1]) * u[1];
      min = Math.min(min, t); max = Math.max(max, t);
    }
    if (strana < 40 && max - min > 2 * strana && max > 0 && min < L && max - min > nejdelsi) { nejdelsi = max - min; zMapy = 2 * strana; }
  }
  const n = zpevnena && svetlost ? sirkaZeSnimku(svetlost, d) : null;
  // Dráha přes okraj výřezu je delší, než je vidět, a tedy nejspíš velká.
  const velka = /[LCR]/.test(cisloA) && L > 1300 || L > 1900 || L > 700 && (naKraji(d.a) || naKraji(d.b));
  const w = !zpevnena ? omez(zMapy || 26, 15, 40) : zaokrouhli(n?.sirka || zMapy || (velka ? 45 : L > 1200 ? 30 : 23));
  const posun = p => n ? [p[0] - u[1] * n.posun, p[1] + u[0] * n.posun] : p, a = posun(d.a), b = posun(d.b);
  const konec = (p, q, cislo) => {
    if (naKraji(p)) return null;
    const prah = zpevnena && svetlost ? prahZeSnimku(svetlost, p, q, w) : null;
    return { cislo, prah: prah ? Math.max(0, prah[0] - 3) : 0, pruhy: prah?.[1], videny: !!prah };
  };
  return { ref: d.ref, a, b, w, povrch, zeSnimku: !!n, A: konec(a, b, cisloA), B: konec(b, a, cisloB) };
}

// Druhy plochy v rastru po dvou metrech přes celý výřez.
export const DRAHA = 1, POJEZD = 2, STOJANKA = 3, TRAVNIK = 4, LETOVA = 5;
const M = R, bodRastru = ([x, z]) => [(x + R) / 2 - .5, (z + R) / 2 - .5];
export const jeZpevnena = d => d > 0 && d < TRAVNIK;

// Mapa zná jen část betonu. Kolik ho je ve skutečnosti, prozradí barva snímku: beton a asfalt
// jsou šedé, tráva, hlína i písek barevné. Mimo snímek rozhodne družicový pokryv.
function zpevnenaPodleSnimku(pole, { cover, size, step, buildings = [] }, obraz) {
  const seda = new Int8Array(M * M).fill(-1), stred = (size - 1) / 2;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const m = i + M * j;
    if (pole[m] !== TRAVNIK) continue;
    const x = 2 * i + 1 - R, z = 2 * j + 1 - R;
    const u = obraz ? Math.floor(obraz.n / 2 + (x + obraz.dx) / obraz.krok) : -1, v = obraz ? Math.floor(obraz.n / 2 + (z + obraz.dz) / obraz.krok) : -1, o = obraz ? (u + obraz.n * v) * 4 : 0;
    if (u < 0 || v < 0 || u >= obraz.n || v >= obraz.n || !obraz.rgba[o + 3]) {
      seda[m] = cover?.[Math.round(stred + x / step) + size * Math.round(stred + z / step)] === 50 ? 1 : 0;
      continue;
    }
    const r = obraz.rgba[o], g = obraz.rgba[o + 1], b = obraz.rgba[o + 2], max = Math.max(r, g, b);
    // Kde družice hlásí trávu, musí být obrázek opravdu šedý. Suchá tráva v létě bývá skoro bez barvy.
    const pokryv = cover?.[Math.round(stred + x / step) + size * Math.round(stred + z / step)], sytost = (max - Math.min(r, g, b)) / max;
    // Starší beton je v teplých krajích narůžovělý, pozná se podle světlosti.
    const beton = pokryv === 50 && max > 165 && r >= g && g >= b && sytost < .27;
    seda[m] = max < 78 && b >= r ? 2 : beton || sytost < (SEDA[pokryv] ?? .115) ? 1 : 0;
  }
  // Stín a dům povrch zakrývají, z obrázku se tam nepozná. Převezme se z nejbližšího viditelného místa.
  for (const d of buildings) if (d.p?.length > 2) vypln([d.p.map(bodRastru)], M, M, m => { if (seda[m] >= 0) seda[m] = 2; });
  let fronta = [];
  for (let m = 0; m < seda.length; m++) if (seda[m] === 0 || seda[m] === 1) for (const q of [-1, 1, -M, M]) if (seda[m + q] === 2) { fronta.push(m); break; }
  while (fronta.length) {
    const dalsi = [];
    for (const m of fronta) for (const q of [-1, 1, -M, M]) if (seda[m + q] === 2) { seda[m + q] = seda[m]; dalsi.push(m + q); }
    fronta = dalsi;
  }
  // Osamělé body a úzké pruhy rozhodne okolí deset krát deset metrů.
  for (let j = 2; j < M - 2; j++) for (let i = 2; i < M - 2; i++) {
    const m = i + M * j;
    if (seda[m] < 0) continue;
    let ano = 0, n = 0;
    for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const s = seda[m + p + M * q]; if (s >= 0) { ano += s; n++; } }
    if (ano * 2 > n) pole[m] = STOJANKA;
  }
}
const SEDA = { 50: .15, 30: .065, 40: .065, 20: .065, 10: .065, 90: .065, 100: .065 };

// Velké dráhy mívají po stranách ještě sedm a půl metru asfaltu, aby motory nevířily hlínu.
// Jestli tam opravdu je, řekne snímek. Kde není vidět, platí to, co je obvyklé.
function okrajDrahy(d, pole, obraz) {
  if (d.w < 45) return 1;
  const L = vzd(d.a, d.b), u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L];
  let n = 0, sede = 0;
  for (let t = 60; t < L - 60; t += 8) for (const s of [-1, 1]) {
    const o = s * (d.w / 2 + 4), x = d.a[0] + u[0] * t - u[1] * o, z = d.a[1] + u[1] * t + u[0] * o;
    if (!obraz || Math.max(Math.abs(x + obraz.dx), Math.abs(z + obraz.dz)) > obraz.n * obraz.krok / 2 - 4) continue;
    n++;
    if (jeZpevnena(pole[Math.round((x + R) / 2 - .5) + M * Math.round((z + R) / 2 - .5)])) sede++;
  }
  return n < 24 || sede > .5 * n ? 7.5 : 1;
}

function rastruj(l, data, obraz) {
  const pole = new Uint8Array(M * M);
  const zpevnene = l.drahy.some(d => d.povrch === 'zpevneny');
  const plocha = (druh, kod) => { for (const q of l.plochy) if (q.druh === druh) {
    // Na malém letišti v savaně je plocha pro letadla z udusané hlíny, ne z betonu.
    const c = [0, 0, 0], bunky = [];
    vypln([q.p, ...q.diry || []].map(p => p.map(bodRastru)), M, M, k => {
      bunky.push(k);
      if (l.velke || !obraz || kod === TRAVNIK) return;
      const i = Math.floor(obraz.n / 2 + (2 * (k % M) + 1 - R + obraz.dx) / obraz.krok), j = Math.floor(obraz.n / 2 + (2 * Math.floor(k / M) + 1 - R + obraz.dz) / obraz.krok), o = 4 * (i + obraz.n * j);
      if (i >= 0 && j >= 0 && i < obraz.n && j < obraz.n && obraz.rgba[o + 3]) for (let s = 0; s < 3; s++) c[s] += obraz.rgba[o + s];
    });
    const max = Math.max(...c), prirodni = kod !== TRAVNIK && !l.velke && (max ? (max - Math.min(...c)) / max > .28 : !zpevnene);
    for (const k of bunky) pole[k] = prirodni ? LETOVA : kod;
  } };
  plocha('aerodrome', TRAVNIK);
  for (let m = 0; m < pole.length; m++) if (pole[m] && jeVoda(data, 2 * (m % M) + 1 - R, 2 * Math.floor(m / M) + 1 - R)) pole[m] = 0;
  if (l.velke) zpevnenaPodleSnimku(pole, data, obraz);
  for (const d of l.drahy) if (d.povrch !== 'zpevneny') vypln([pasDrahy(d, d.w / 2).map(bodRastru)], M, M, k => { pole[k] = LETOVA; });
  else d.okraj = okrajDrahy(d, pole, l.velke && obraz);
  plocha('apron', STOJANKA);
  plocha('helipad', STOJANKA);
  plocha('taxiway', POJEZD);
  if (zpevnene) for (const c of l.pojezdy) podelCary(c.p.map(bodRastru), (l.velke ? 12 : 5.5) / 2, M, M, k => { if (pole[k] !== STOJANKA) pole[k] = POJEZD; });
  for (const d of l.drahy) if (d.povrch === 'zpevneny') vypln([pasDrahy(d, d.w / 2 + d.okraj).map(bodRastru)], M, M, k => { pole[k] = DRAHA; });
  return pole;
}
const pasDrahy = ({ a, b }, r) => {
  const L = vzd(a, b), x = (b[1] - a[1]) / L * r, z = (a[0] - b[0]) / L * r;
  return [[a[0] - x, a[1] - z], [b[0] - x, b[1] - z], [b[0] + x, b[1] + z], [a[0] + x, a[1] + z]];
};
export const druhPlochy = (l, x, z) => {
  const i = Math.round((x + R) / 2 - .5), j = Math.round((z + R) / 2 - .5);
  return l?.rastr && i >= 0 && j >= 0 && i < M && j < M ? l.rastr[i + M * j] : 0;
};

// Hydroplány přistávají na hladině. Takovou dráhu mapa zná, vydláždit ani namalovat se ale nedá.
const jeVoda = ({ cover, size, step }, x, z) => cover?.[Math.round((size - 1) / 2 + x / step) + size * Math.round((size - 1) / 2 + z / step)] === 80;
function naVode(data, p) {
  let voda = 0, celkem = 0;
  for (let i = 1; i < p.length; i++) for (let j = 0, n = Math.ceil(vzd(p[i - 1], p[i]) / 8); j < n; j++) {
    const f = (j + .5) / n;
    if (jeVoda(data, p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f)) voda++;
    celkem++;
  }
  return voda * 2 > celkem;
}

// Z čar mapy udělá dráhy s šířkou, prahy a čísly a rastr ploch. Bez letiště data uklidí.
export function pripravLetiste(data) {
  const l = data.letiste;
  if (l) {
    l.drahy = spojDrahy(l.drahy).filter(d => !naVode(data, [d.a, d.b]));
    l.pojezdy = l.pojezdy.filter(c => !naVode(data, c.p));
    l.plochy = l.plochy.filter(q => q.druh === 'aerodrome' || !naVode(data, [...q.p, q.p[0]]));
  }
  if (!l || !(l.drahy.length + l.pojezdy.length + l.heliporty.length + l.plochy.some(q => q.druh !== 'aerodrome'))) return void delete data.letiste;
  const obraz = data.orto?.obraz;
  l.drahy = l.drahy.map(d => popisDrahy(d, data, obraz));
  l.velke = l.brany.length > 3 || l.drahy.some(d => d.w >= 45);
  // Samotný heliport na střeše nemocnice žádnou plochu nepotřebuje.
  if (l.drahy.length + l.pojezdy.length || l.plochy.some(q => q.druh !== 'aerodrome' && q.druh !== 'helipad')) l.rastr = rastruj(l, data, obraz);
  return l;
}

// Výškopis z družic má na letišti boule po letadlech a halách. Každé zpevněné místo dostane
// výšku roviny proložené okolními zpevněnými body, takže sklon dráhy v Lukle zůstane.
export function srovnejLetiste(data) {
  const l = data.letiste;
  if (!l?.rastr) return 0;
  const { size: n, step, heights } = data, stred = (n - 1) / 2, vaha = new Float32Array(n * n), dum = new Uint8Array(n * n), odstup = new Uint8Array(n * n).fill(9);
  for (const b of data.buildings || []) vypln([b.p.map(([x, z]) => [stred + x / step, stred + z / step])], n, n, k => { dum[k] = 1; });
  for (let k = 0; k < n * n; k++) {
    const x = (k % n - stred) * step, z = (Math.floor(k / n) - stred) * step;
    let s = 0;
    for (const [a, b] of [[0, 0], [2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6]]) if (jeZpevnena(druhPlochy(l, x + a, z + b))) s++;
    if (s > 1) { odstup[k] = 0; vaha[k] = 1; }
  }
  // Dvě buňky kolem domu zkresluje jeho vlastní výška.
  for (let k = 0; k < n * n; k++) if (dum[k]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    const i = k % n + a, j = Math.floor(k / n) + b;
    if (i >= 0 && j >= 0 && i < n && j < n) vaha[i + n * j] = 0;
  }
  for (let r = 1; r <= 5; r++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = i + n * j;
    if (odstup[k] > r && Math.min(odstup[k - 1], odstup[k + 1], odstup[k - n], odstup[k + n]) === r - 1) odstup[k] = r;
  }
  // Vážené součty pro rovinu h = a + b·i + c·j v okně se σ 40 m.
  const P = 13, g = Array.from({ length: 2 * P + 1 }, (_, i) => Math.exp(-(((i - P) / 5) ** 2) / 2)), pomoc = new Float64Array(n * n);
  const rozmaz = f => {
    const v = new Float64Array(n * n);
    for (let k = 0; k < n * n; k++) if (vaha[k]) v[k] = f(k % n - stred, Math.floor(k / n) - stred, k);
    for (const [zdroj, cil, krok] of [[v, pomoc, 1], [pomoc, v, n]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = i + n * j, q = krok === 1 ? i : j;
      if (cil === v && odstup[k] > 5) { cil[k] = 0; continue; }
      let s = 0;
      for (let d = Math.max(-P, -q); d <= Math.min(P, n - 1 - q); d++) s += g[d + P] * zdroj[k + d * krok];
      cil[k] = s;
    }
    return v;
  };
  const S = rozmaz(() => 1), X = rozmaz(i => i), Z = rozmaz((i, j) => j), XX = rozmaz(i => i * i), XZ = rozmaz((i, j) => i * j), ZZ = rozmaz((i, j) => j * j);
  const H = rozmaz((i, j, k) => heights[k]), XH = rozmaz((i, j, k) => i * heights[k]), ZH = rozmaz((i, j, k) => j * heights[k]);
  const nove = new Map();
  for (let k = 0; k < n * n; k++) {
    if (odstup[k] > 5 || S[k] < 4 || heights[k] <= 0 && odstup[k]) continue;
    const s = S[k], x = X[k] / s, z = Z[k] / s, h = H[k] / s, a = XX[k] / s - x * x + .4, b = XZ[k] / s - x * z, c = ZZ[k] / s - z * z + .4, p = XH[k] / s - x * h, q = ZH[k] / s - z * h, D = a * c - b * b;
    const v = h + (p * c - q * b) / D * (k % n - stred - x) + (q * a - p * b) / D * (Math.floor(k / n) - stred - z), t = 1 - odstup[k] / 6, f = (odstup[k] ? t * t * (3 - 2 * t) : 1) * omez((s - 4) / 16, 0, 1);
    nove.set(k, heights[k] + (v - heights[k]) * f);
  }
  // Hloubka vody se měří ode dna. Dno jezera a moře proto zůstane, jak je, a na břehu se nepohne hladina.
  const voda = data.hloubky, mokra = k => voda ? voda[k] > 0 : heights[k] <= 0, sousedi = [-1, 1, n, -n, n - 1, 1 - n];
  let zmena = 0;
  const breh = [];
  for (const k of nove.keys()) if (mokra(k)) nove.delete(k); else if (sousedi.some(d => mokra(k + d))) breh.push([k, voda ? heights[k] + voda[k] : 0]);
  for (const [k, h] of nove) { zmena = Math.max(zmena, Math.abs(h - heights[k])); heights[k] = h; }
  for (const [k, hladina] of breh) {
    heights[k] = Math.max(heights[k], hladina + .05);
    if (voda) voda[k] = hladina - heights[k];
  }
  return zmena;
}

// Znaky z rovných tahů v poli 3 × 9, tak jak se malují na dráhy. Mezery oddělují body, středníky tahy.
const PISMO = {
  0: '.4,.4 2.6,.4 2.6,8.6 .4,8.6 .4,.4', 1: '1.5,0 1.5,8.6;.5,7.3 1.5,8.6', 2: '.1,8.6 2.6,8.6 2.6,5 .4,.4 2.9,.4', 3: '.1,8.6 2.6,8.6 2.6,.4 .1,.4;.8,4.6 2.6,4.6',
  4: '2.1,0 2.1,9;2.1,8.7 .3,3 3,3', 5: '2.8,8.6 .4,8.6 .4,5 2.6,5 2.6,.4 .1,.4', 6: '2.7,8.6 .4,8.6 .4,.4 2.6,.4 2.6,4.9 .4,4.9', 7: '.1,8.6 2.6,8.6 1.1,0',
  8: '.4,.4 2.6,.4 2.6,8.6 .4,8.6 .4,.4;.4,4.6 2.6,4.6', 9: '.3,.4 2.6,.4 2.6,8.6 .4,8.6 .4,4.1 2.6,4.1', '-': '.6,4.5 2.4,4.5',
  A: '0,0 1.5,8.8 3,0;.7,3 2.3,3', B: '.4,.4 .4,8.6 2.3,8.6 2.3,4.8 .4,4.8;2.3,4.8 2.7,4.2 2.7,.4 .4,.4', C: '2.8,8.6 .4,8.6 .4,.4 2.8,.4', D: '.4,.4 .4,8.6 1.9,8.6 2.7,7.2 2.7,1.8 1.9,.4 .4,.4',
  E: '2.8,8.6 .4,8.6 .4,.4 2.8,.4;.4,4.6 2.2,4.6', F: '2.8,8.6 .4,8.6 .4,0;.4,4.6 2.2,4.6', G: '2.7,8.6 .4,8.6 .4,.4 2.6,.4 2.6,4 1.5,4', H: '.4,0 .4,9;2.6,0 2.6,9;.4,4.6 2.6,4.6',
  I: '1.5,0 1.5,9', J: '2.4,9 2.4,.4 .4,.4 .4,2.4', K: '.4,0 .4,9;2.8,8.8 .4,4.2;1,5.2 2.8,.2', L: '.4,9 .4,.4 2.9,.4', M: '.3,0 .3,8.6 1.5,4.6 2.7,8.6 2.7,0', N: '.4,0 .4,8.6 2.6,.4 2.6,9',
  P: '.4,0 .4,8.6 2.6,8.6 2.6,4.4 .4,4.4', Q: '.4,.4 2.6,.4 2.6,8.6 .4,8.6 .4,.4;1.7,2 2.9,-.3', R: '.4,0 .4,8.6 2.6,8.6 2.6,4.6 .4,4.6;1.3,4.6 2.8,.1', S: '2.7,8.6 .4,8.6 .4,4.8 2.6,4.8 2.6,.4 .3,.4',
  T: '.1,8.6 2.9,8.6;1.5,8.6 1.5,0', U: '.4,9 .4,.4 2.6,.4 2.6,9', V: '.2,9 1.5,.3 2.8,9', W: '.1,9 .8,.3 1.5,5 2.2,.3 2.9,9', X: '.2,0 2.8,9;.2,9 2.8,0', Y: '.2,9 1.5,4.4 2.8,9;1.5,4.4 1.5,0', Z: '.2,8.6 2.7,8.6 .3,.4 2.8,.4'
};
PISMO.O = PISMO[0];

// Text jako čtyřúhelníky v metrech, střed dole v počátku. Tah je devítina až desetina výšky.
export function tahy(text, vyska) {
  const m = vyska / 9, krok = 4.4, znaky = [...text].filter(z => PISMO[z] || z === ' '), ven = [], x0 = -(znaky.length * krok - 1.4) / 2;
  znaky.forEach((z, i) => {
    for (const tah of (PISMO[z] || '').split(';')) {
      const b = tah.split(' ').filter(Boolean).map(p => p.split(',').map(Number));
      for (let j = 1; j < b.length; j++) {
        const [x, y] = b[j - 1], [u, v] = b[j], d = Math.hypot(u - x, v - y) || 1, p = (u - x) / d * .42, q = (v - y) / d * .42;
        ven.push([[x - p - q, y - q + p], [x - p + q, y - q - p], [u + p + q, v + q - p], [u + p - q, v + q + p]].map(([a, b]) => [(a + x0 + i * krok) * m, b * m]));
      }
    }
  });
  return ven;
}

const BILA = 0xe9eae6, ZLUTA = 0xe8b62c, CERVENA = 0xb9281f;
// Souřadnice na dráze: t metrů za koncem a směrem k druhému konci, o metrů doprava.
const osy = (a, b) => {
  const L = vzd(a, b), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L;
  return { L, bod: (t, o) => [a[0] + x * t - z * o, a[1] + z * t + x * o], x, z };
};

// Vodorovné značení podle předpisu ICAO Annex 14, ve Spojených státech podle FAA AC 150/5340-1:
// pruhy na prahu, číslo dráhy, osa, body pro dosednutí a postranní čáry.
export function znackyDrah(l, usa) {
  const ven = [], pridej = (o, t0, t1, o0, o1, c = BILA) => ven.push({ p: [o.bod(t0, o0), o.bod(t0, o1), o.bod(t1, o1), o.bod(t1, o0)], c });
  for (const d of l.drahy) {
    if (d.povrch !== 'zpevneny') continue;
    const { w } = d, celek = osy(d.a, d.b), volno = [];
    const konec = (k, a, b) => {
      if (!k) return 0;
      const o = osy(a, b), od = k.prah, pruh = k.pruhy || (usa && w > 25 ? 46 : 30), ma = k.cislo || w >= 30;
      if (!ma) return od;
      if (w >= 23 || !usa) {
        // Počet pruhů prozrazuje šířku: 4 na 18 metrech, 6 na 23, 8 na 30, 12 na 45 a 16 na 60.
        const n = Math.max(2, Math.round(w / 7.5));
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) pridej(o, od + 6, od + 6 + pruh, s * (1.8 + i * 3.6), s * (3.6 + i * 3.6));
      }
      // Posunutý práh má příčnou čáru a před ní šipky, po kterých se smí jen pojíždět.
      if (od > 40) {
        pridej(o, od, od + 3, -w / 2 + 1, w / 2 - 1);
        for (let t = od - 34; t > 10; t -= 60) {
          pridej(o, t - 24, t, -.45, .45);
          for (const s of [-1, 1]) ven.push({ p: [o.bod(t + 10, 0), o.bod(t - 1, s * 3), o.bod(t - 1, s * 1.9), o.bod(t + 6, 0)], c: BILA });
        }
      }
      let t = od + 6 + pruh + 12;
      const cislo = usa ? k.cislo.replace(/^0/, '') : k.cislo, v = w >= 45 ? 18 : w >= 30 ? 14 : 9, pismeno = cislo.replace(/\d/g, ''), cisla = cislo.replace(/\D/g, '');
      for (const text of [pismeno, cisla]) if (text) {
        for (const q of tahy(text, v)) ven.push({ p: q.map(([x, y]) => o.bod(t + y, x)), c: BILA });
        t += v + 8;
      }
      if (w >= 30 && o.L - od > 900) {
        const cil = usa ? 311 : o.L > 2400 || w >= 45 ? 400 : 300, sirka = w >= 45 ? 8 : 5, vnitrni = w >= 45 ? 9 : 6;
        for (const s of [-1, 1]) pridej(o, od + cil, od + cil + 46, s * vnitrni, s * (vnitrni + sirka));
        if (w >= 45) for (const [kolik, kde] of usa ? [[3, 152], [2, 457], [2, 610], [1, 762], [1, 914]] : [[3, 150], [2, 550], [2, 700], [1, 850]])
          for (const s of [-1, 1]) for (let i = 0; i < kolik; i++) pridej(o, od + kde, od + kde + 23, s * (9 + 3.3 * i), s * (10.8 + 3.3 * i));
      }
      return t + 4;
    };
    const od = konec(d.A, d.a, d.b), po = konec(d.B, d.b, d.a), cara = usa ? 36.6 : 30, mezera = usa ? 24.4 : 20, siroka = w >= 45 ? .45 : .25;
    if (d.A?.cislo || d.B?.cislo || w >= 30) for (let t = od; t < celek.L - po - 4; t += cara + mezera) pridej(celek, t, Math.min(t + cara, celek.L - po), -siroka, siroka);
    if (w >= 30 || d.zeSnimku) for (const s of [-1, 1]) for (let t = 0; t < celek.L; t += 90) pridej(celek, t, Math.min(t + 90, celek.L), s * (w / 2 - (w >= 45 ? .9 : .5)), s * w / 2);
  }
  return ven;
}

// Zpevněné buňky výškové mřížky dostanou kód dlážděné plochy, trávník mezi dráhami se seká.
export function pokryjLetiste(data, kod) {
  const l = data.letiste;
  if (!l?.rastr) return;
  const { size: n, step } = data, stred = (n - 1) / 2, cover = data.cover;
  for (let k = 0; k < n * n; k++) {
    const x = (k % n - stred) * step, z = (Math.floor(k / n) - stred) * step, d = druhPlochy(l, x, z);
    if (!d || kod[k] === 80) continue;
    if (!jeZpevnena(d)) {
      if (d === LETOVA || [10, 20, 40, 60, 90].includes(kod[k]) && !(cover?.[k] === 10 && !blizkoPlochy(l, x, z))) kod[k] = kod[k] === 60 && d !== LETOVA ? 60 : 30;
      if (data.uziti && kod[k] === 30) data.uziti[k] = SEKANA;
      continue;
    }
    let s = 0;
    for (const a of [-3, -1, 1, 3]) for (const b of [-3, -1, 1, 3]) if (jeZpevnena(druhPlochy(l, x + a, z + b))) s++;
    if (s > 7) { kod[k] = PLOCHA; if (data.uziti) data.uziti[k] = 0; }
  }
}
// U dráhy ani na stojánce nic neroste a nestojí tam lampy ani lavičky.
export const bezPorostu = l => (x, z) => { const d = druhPlochy(l, x, z); return d > 0 && (d !== TRAVNIK || blizkoPlochy(l, x, z)); };
const blizkoPlochy = (l, x, z) => [[40, 0], [-40, 0], [0, 40], [0, -40]].some(([a, b]) => jeZpevnena(druhPlochy(l, x + a, z + b)));

// Druh letištní plochy v každé buňce výškové mřížky, pro kartu místa.
export function druhyBunek({ letiste, size: n, step }) {
  if (!letiste?.rastr) return null;
  const stred = (n - 1) / 2;
  return Uint8Array.from({ length: n * n }, (_, k) => druhPlochy(letiste, (k % n - stred) * step, (Math.floor(k / n) - stred) * step));
}

// Dvoumetrová mapa povrchu kolem hráče: asfalt drah, betonové desky stojánek, mezi nimi tráva.
export function zpevniMapu(mapa, l) {
  if (!l?.rastr) return mapa;
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const k = 2 * (i + 512 * j), d = l.rastr[i + 384 + M * (j + 384)];
    if (!jeZpevnena(d)) continue;
    // Na kraji pojezdu, kde snímek vidí trávu, tráva zůstane.
    if (d === POJEZD && mapa[k] > 170) continue;
    mapa[k] = 0;
    mapa[k + 1] = d === STOJANKA ? BETON : ASFALT;
  }
  // Za okrajem mapy se opakuje její krajní buňka. Dostane povrch, který směrem ven převládá.
  for (let k = 0; k < 512; k++) for (const [i, j, di, dj] of [[0, k, -1, 0], [511, k, 1, 0], [k, 0, 0, -1], [k, 511, 0, 1]]) {
    let desky = 0;
    for (let r = 2; r < 380; r += 3) {
      const d = l.rastr[i + 384 + r * di + M * (j + 384 + r * dj)];
      if (jeZpevnena(d)) desky += d === STOJANKA ? 1 : -1;
    }
    mapa[2 * (i + 512 * j) + 1] = desky > 0 ? BETON : ASFALT;
  }
  return mapa;
}

// Podle čeho se pozná stavba na letišti. Mapa většinou říká jen to, že tam něco stojí.
const BEZNE = new Set(['yes', 'building', 'building_part', 'part', 'other', 'unclassified', 'unknown', 'construction', 'industrial', 'commercial', 'warehouse', 'transportation', 'terminal', 'airport_terminal', 'service', 'public', 'retail']);
const obvodBodu = p => {
  const ven = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = vzd(a, b), n = Math.max(1, Math.round(L / 9));
    for (let j = 0; j < n; j++) ven.push([a[0] + (b[0] - a[0]) * (j + .5) / n, a[1] + (b[1] - a[1]) * (j + .5) / n, (b[1] - a[1]) / L, (a[0] - b[0]) / L]);
  }
  return ven;
};
const obsah = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };

export function oznacLetiste(data) {
  const l = data.letiste, pocty = { terminaly: 0, hangary: 0, veze: 0, technicke: 0, omyly: 0 };
  if (!l?.rastr) return pocty;
  const uBran = p => l.brany.reduce((s, g) => s + (p.some(([x, z]) => Math.hypot(x - g.x, z - g.z) < 24) ? 1 : 0), 0);
  const zbyva = [], terminaly = [];
  for (const b of data.buildings) {
    const m2 = Math.abs(obsah(b.p)), smer = obsah(b.p) > 0 ? 1 : -1;
    let cx = 0, cz = 0;
    for (const [x, z] of b.p) { cx += x / b.p.length; cz += z / b.p.length; }
    const okraj = m2 > 60 ? obvodBodu(b.p) : b.p.map(([x, z]) => [x, z, 0, 0]);
    // Kolik zdí hledí na odbavovací plochu nebo pojezdovou dráhu.
    const venku = okraj.filter(([x, z, nx, nz]) => jeZpevnena(druhPlochy(l, x + nx * smer * 9, z + nz * smer * 9))).length / okraj.length;
    const pod = druhPlochy(l, cx, cz);
    if (!pod && venku < .2) { zbyva.push(b); continue; }
    // Kdo hledal obrysy domů na snímcích počítačem, měl za střechy i letadla a vozíky na ploše.
    if (b.vida && (pod === DRAHA || pod === POJEZD || pod === STOJANKA && m2 < 900 && venku > .8)) { pocty.omyly++; continue; }
    const typ = BEZNE.has(b.typ) || !b.typ, bran = m2 > 60 || typ ? uBran(okraj) : 0, v = b.vyskaOSM || b.h || 5;
    // Drobné obrysy u bran jsou chodby k nástupním mostům, kreslí je nastupni-mosty.js.
    if (typ && bran && m2 < 150 && v < 9 && !b.spodek) { if (!b.vida) (l.krabice ||= []).push(b); continue; }
    zbyva.push(b);
    b.letiste = true;
    if (b.typ === 'control_tower' || (typ || ['tower', 'observation_tower'].includes(b.typ)) && v > 20 && m2 < 420 && v > 1.25 * Math.sqrt(m2)) { b.typ = 'control_tower'; pocty.veze++; continue; }
    if (!typ && b.typ !== 'hangar') continue;
    if (/terminal/.test(b.typ || '') && m2 > 300 || bran && m2 > 700) { b.typ = 'terminal'; b.odhadUcelu = !bran; terminaly.push({ b, m2, okraj }); pocty.terminaly++; continue; }
    b.hala = { m2, okraj, venku, cx, cz };
  }
  // Po stojánce chodí jen lidé z letiště a cestující od autobusu ke schůdkům, ulice to není.
  for (const t of data.roads || []) if (!t.most && !t.tunel && !t.koleje) {
    let n = 0, uvnitr = 0;
    for (let i = 1; i < t.p.length; i++) for (const f of [.2, .5, .8]) { n++; if (jeZpevnena(druhPlochy(l, t.p[i - 1][0] + (t.p[i][0] - t.p[i - 1][0]) * f, t.p[i - 1][1] + (t.p[i][1] - t.p[i - 1][1]) * f))) uvnitr++; }
    if (uvnitr > .6 * n) t.letiste = t.bezPesich = true;
  }
  // Velká budova hned vedle odbavovací haly k ní patří, kancelář nebo hotel stojí kousek od ní.
  // Opodál u plochy bývá hangár nebo nákladní hala.
  const kHale = okraj => {
    let d = Infinity;
    for (const t of terminaly) for (let i = 0; i < okraj.length; i += 2) for (let j = 0; j < t.okraj.length; j += 2) d = Math.min(d, Math.hypot(okraj[i][0] - t.okraj[j][0], okraj[i][1] - t.okraj[j][1]));
    return d;
  };
  const uprav = (b, typ) => { b.typ = typ; b.odhadUcelu = true; };
  // Haly na sebe navazují, každá nově poznaná proto může prozradit další.
  for (let dal = true; dal;) {
    dal = false;
    for (const b of zbyva) if (b.hala && b.typ !== 'hangar') {
      const { m2, okraj, venku } = b.hala;
      if (!(m2 > 1500 && venku > .12 || m2 > 1200 && venku > .3)) continue;
      const d = kHale(okraj);
      if (!(m2 > 1500 && venku > .12 && d < 24 || m2 > 1200 && venku > .3 && d < 60)) continue;
      delete b.hala;
      uprav(b, 'terminal'); terminaly.push({ b, m2, okraj }); pocty.terminaly++; dal = true;
    }
  }
  for (const b of zbyva) if (b.hala) {
    const { m2, okraj, venku } = b.hala, neznama = !b.typ || b.typ === 'yes' || b.typ === 'transportation', v = b.vyskaOSM || b.h || 5, d = kHale(okraj);
    delete b.hala;
    if (b.typ !== 'hangar' && m2 > 380 && (d < 60 || v > 14 + .3 * Math.sqrt(m2))) { if (neznama) uprav(b, 'office'); }
    else if (b.typ === 'hangar' || m2 > 380 && venku > .16) { uprav(b, 'hangar'); pocty.hangary++; }
    else if (m2 < 380 && neznama && !(b.levels > 1)) { uprav(b, 'industrial'); pocty.technicke++; }
    else if (b.typ === 'transportation') uprav(b, 'warehouse');
  }
  // Výška do pěti metrů znamená neznámou, nebo jedno podlaží. Odbavovací hala má dvě vysoká.
  for (const { b, m2 } of terminaly) if (!(b.vyskaOSM > 0) && !(b.levels > 1) && !b.spodek && !(b.h > 5)) {
    b.h = omez(9.5 + .035 * Math.sqrt(m2) + .002 * Math.min(m2, 2500), 10, 21);
    b.modelVysky = true;
  }
  for (const b of zbyva) if (b.typ === 'hangar' && !(b.vyskaOSM > 0) && !(b.h > 5)) { b.h = omez(5.5 + .11 * Math.sqrt(Math.abs(obsah(b.p))), 6.5, 21); b.modelVysky = true; }
  data.buildings = zbyva.flatMap(b => b.typ === 'control_tower' && b.letiste ? ridiciVez(b) : [b]);
  return pocty;
}

// Mapa zná z řídicí věže většinou jen obrys a výšku. Skutečná má štíhlý dřík, nahoře ochoz
// a prosklenou kabinu širší než dřík, na její střeše bývají antény.
export function ridiciVez(b) {
  const m2 = Math.abs(obsah(b.p)), spodek = b.spodek || 0, h = b.vyskaOSM || b.h || 5;
  if (spodek || b.rodic) {
    // Věž rozdělená v mapě na díly: široký díl nad zemí je kabina nebo podlaží pod ní.
    if (spodek && m2 > 45 && h - spodek > 2.4) b.kabina = true;
    return [b];
  }
  if (h < 11 || m2 > 700) return [b];
  const r = Math.sqrt(m2 / Math.PI), kabina = omez(r, 3.6, 7.5), drik = Math.min(r, h < 17 ? .92 * r : Math.max(2.1, .6 * kabina)), vyska = omez(.06 * h + 2.4, 3.6, 5.2);
  const cx = b.p.reduce((s, p) => s + p[0], 0) / b.p.length, cz = b.p.reduce((s, p) => s + p[1], 0) / b.p.length;
  // Kabina je mnohoúhelník se zkosenými rohy, ať má mapa obrys jakýkoli.
  const kruh = (k, n = 8) => Array.from({ length: n }, (_, i) => { const u = 2 * Math.PI * (i + .5) / n; return [cx + k * Math.cos(u), cz + k * Math.sin(u)]; });
  const dil = (jm, p, od, po, navic) => ({ ...b, id: b.id + '/' + jm, p, diry: undefined, spodek: od, h: po, vyskaOSM: undefined, modelVysky: true, levels: undefined, rodic: b.id, ...navic });
  const vrch = h - vyska;
  return [
    { ...b, p: b.p.map(([x, z]) => [cx + (x - cx) * drik / r, cz + (z - cz) * drik / r]), diry: undefined, h: vrch - .9, vyskaOSM: b.vyskaOSM && vrch - .9, tvar: 'flat' },
    dil('ochoz', kruh(kabina * 1.12), vrch - .9, vrch, { tvar: 'flat' }),
    dil('kabina', kruh(kabina), vrch, h - .55, { tvar: 'flat', kabina: true }),
    dil('strecha', kruh(kabina * 1.1), h - .55, h, { tvar: 'flat' }),
    dil('antena', kruh(.13, 4), h, h + omez(.05 * h + 2, 3, 7), { tvar: 'flat' }),
  ];
}
