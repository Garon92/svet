// Domy tam, kde je mapa nemá. Družicová mapa zástavby říká, kolik střech v místě je,
// půdorysy v datech kolik jich už známe. Kde velká část chybí, obkreslí je hra
// z leteckého snímku. Poloha je skutečná, tvar, výška a vzhled jsou odhad.
import { generator, meze, omez } from './prostor.js?v=bfd31c0c';
import { rozdelObrys } from './parcely.js?v=bfd31c0c';
import { plocha } from './zastavba.js?v=bfd31c0c';
import { BYDLENI, HRISTE, PARK, LES } from './puda.js?v=bfd31c0c';
import { typZony } from './provoz.js?v=bfd31c0c';

// Buňky navazují i mezi sousedními výřezy, ty jsou od sebe 1024 metrů.
export const BUNKA = 128, POLOMER = 10, KROK = 1.6, BODU = 1600;
const NEZASTAVENO = new Set([70, 80, 81, 82, 83, 101]);

// Areál letiště v rastru. Beton stojánky družice považuje za střechy a stojící letadla
// by obkreslování mělo za domy, proto se tam nic nedokresluje.
function naLetisti(M, n, letiste, bod, hodnota) {
  for (const a of letiste?.plochy || []) if (a.druh !== 'helipad') vybarvi(M, n, a.p.map(bod), hodnota);
  return M;
}

// Podíl střech v síti výřezu. Na vodě, na hřišti a na pláži žádné nečekáme,
// světlý písek i beton družice za střechu občas považuje.
export function sitStrech(podil, { size:n, step, cover, uziti, letiste }) {
  const s = new Float32Array(n * n), c = (n - 1) / 2, areal = naLetisti(new Uint8Array(n * n), n, letiste, ([x, z]) => [x / step + n / 2, z / step + n / 2], 1);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    if (areal[k] || NEZASTAVENO.has(cover?.[k]) || [HRISTE, PARK, LES].includes(uziti?.[k])) continue;
    s[k] = podil((i - c) * step, (j - c) * step) || 0;
  }
  return s;
}

// Kolik plochy buňky mají pod střechou podle družice (s) a podle půdorysů (m),
// z toho kolik jich rozpoznal stroj a nikdo je nezmapoval (a).
export function porovnej({ size:n, step, buildings }, s) {
  const S = 2 * POLOMER, bunky = [], c = (n - 1) / 2, d = BUNKA / step;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let soucet = 0, pocet = 0;
    for (let v = 0; v < d; v++) for (let u = 0; u < d; u++) {
      const x = c + (i - POLOMER) * d + u, z = c + (j - POLOMER) * d + v;
      if (x < 0 || z < 0 || x >= n || z >= n) continue;
      soucet += s[z * n + x]; pocet++;
    }
    bunky.push({ i:i - POLOMER, j:j - POLOMER, s:pocet ? soucet / pocet : 0, m:0, a:0 });
  }
  for (const b of buildings) {
    if (b.spodek || b.rodic) continue;
    const { x0, x1, z0, z1 } = meze(b.p), sirka = Math.max(.5, x1 - x0), hloubka = Math.max(.5, z1 - z0);
    const hustota = (plocha(b.p) - (b.diry || []).reduce((a, p) => a + plocha(p), 0)) / (sirka * hloubka * BUNKA * BUNKA);
    for (let j = Math.floor(z0 / BUNKA); j <= Math.floor(z1 / BUNKA); j++) for (let i = Math.floor(x0 / BUNKA); i <= Math.floor(x1 / BUNKA); i++) {
      const q = bunky[(j + POLOMER) * S + i + POLOMER];
      if (!q || i < -POLOMER || i >= POLOMER || j < -POLOMER || j >= POLOMER) continue;
      const kus = hustota * Math.max(0, Math.min(x1, (i + 1) * BUNKA) - Math.max(x0, i * BUNKA)) * Math.max(0, Math.min(z1, (j + 1) * BUNKA) - Math.max(z0, j * BUNKA));
      q.m += kus;
      if (b.vida) q.a += kus;
    }
  }
  return bunky;
}

// V úplně zmapovaných městech je bez domů nejvýš pár buněk ze sta, bývají to dvory,
// kolejiště a holá půda, které družice spletla se střechami. Dokreslujeme jen tam,
// kde prázdných buněk zbývá aspoň desetina. Cíl zůstává pod odhadem družice.
const PLNO = .85;
export function kdeChybi(bunky) {
  const mesto = bunky.filter(b => b.s >= .15), prazdne = mesto.filter(b => b.m < .15 * b.s).length;
  if (prazdne < 3 || prazdne < .1 * mesto.length) return [];
  return bunky.filter(b => b.s >= .08 && b.m < .5 * PLNO * b.s && PLNO * b.s - b.m > .03).map(b => ({ ...b, cil:PLNO * b.s - b.m }));
}

// Kde domy rozpoznal jen stroj, bývá jich v husté čtvrti sotva polovina. Buňka je ale jen
// podezřelá: družice drobné domky v zahradách nadsazuje. Rozhodne až vzhled volné plochy
// na snímku. Čtvrť, kterou zmapovali lidé, se bere jako úplná.
export function kdeZbyva(bunky) {
  return bunky.filter(b => b.s >= .12 && b.a > .5 * b.m && b.m < .8 * PLNO * b.s && PLNO * b.s - b.m > .03).map(b => ({ ...b, cil:PLNO * b.s - b.m, overit:true }));
}

// Mnohoúhelník do rastru po řádcích.
export function vybarvi(M, n, p, hodnota) {
  let a = Infinity, b = -Infinity;
  for (const [, v] of p) { a = Math.min(a, v); b = Math.max(b, v); }
  for (let j = Math.max(0, Math.ceil(a - .5)); j <= Math.min(n - 1, b - .5); j++) {
    const xs = [], v = j + .5;
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
      const [x, y] = p[i], [u, w] = p[k];
      if ((y > v) !== (w > v)) xs.push(x + (v - y) * (u - x) / (w - y));
    }
    xs.sort((x, y) => x - y);
    for (let i = 0; i + 1 < xs.length; i += 2) M.fill(hodnota, j * n + omez(Math.ceil(xs[i] - .5), 0, n), j * n + omez(Math.ceil(xs[i + 1] - .5), 0, n));
  }
}

// Kam se dům postavit smí: ne na cestu, koleje, vodu, hřiště, parkoviště, letiště ani na dům z mapy.
export function volnaMista(data) {
  const M = new Uint8Array(BODU * BODU).fill(1), bod = ([x, z]) => [x / KROK + BODU / 2, z / KROK + BODU / 2], { size:n, step, cover } = data, d = step / KROK, posun = BODU / 2 - (n - 1) / 2 * d;
  if (cover) for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    if (!NEZASTAVENO.has(cover[k])) continue;
    const x = Math.round(posun + (i - .5) * d), z = Math.round(posun + (j - .5) * d);
    for (let v = Math.max(0, z); v < Math.min(BODU, z + d); v++) M.fill(0, v * BODU + omez(x, 0, BODU), v * BODU + omez(x + d, 0, BODU));
  }
  for (const c of data.roads || []) {
    if (c.tunel || !(c.p?.length > 1)) continue;
    const r = (c.trida === 'path' ? Math.min(2, c.w || 2) / 2 : (c.w || 4) / 2 + (['trunk', 'motorway', 'primary', 'secondary'].includes(c.trida) ? 3 : 1)) / KROK;
    for (let i = 1; i < c.p.length; i++) {
      const [x, z] = bod(c.p[i - 1]), [u, v] = bod(c.p[i]), l = Math.hypot(u - x, v - z) || 1, a = (u - x) / l * r, b = (v - z) / l * r;
      vybarvi(M, BODU, [[x - b, z + a], [u - b, v + a], [u + b, v - a], [x + b, z - a]], 0);
    }
  }
  for (const seznam of [data.hriste, data.parkoviste]) for (const b of seznam || []) {
    const p = Array.isArray(b.p?.[0]?.[0]) ? b.p[0] : b.p;
    if (p?.length > 2) vybarvi(M, BODU, p.map(bod), 0);
  }
  for (const b of data.buildings) if (!b.spodek && !b.rodic) vybarvi(M, BODU, b.p.map(bod), 0);
  return naLetisti(M, BODU, data.letiste, bod, 0);
}

// Nejvýš čtyři díly podle kvadrantů, každý se svým výřezem snímku a s okrajem pro okolí.
const OKRAJ = 108;
export function rozdel(bunky) {
  const dily = new Map(), pul = BUNKA / KROK;
  for (const b of bunky) {
    const k = (b.i < 0 ? 0 : 1) + (b.j < 0 ? 0 : 2);
    if (!dily.has(k)) dily.set(k, []);
    dily.get(k).push(b);
  }
  return [...dily.values()].map(b => {
    const u0 = (Math.min(...b.map(q => q.i)) + POLOMER) * pul - OKRAJ, u1 = (Math.max(...b.map(q => q.i)) + POLOMER + 1) * pul + OKRAJ;
    const v0 = (Math.min(...b.map(q => q.j)) + POLOMER) * pul - OKRAJ, v1 = (Math.max(...b.map(q => q.j)) + POLOMER + 1) * pul + OKRAJ;
    return { u0, v0, n:Math.max(u1 - u0, v1 - v0), bunky:b };
  });
}

// Výřez rastru, mimo snímek zůstanou nuly.
export function vyrizni(a, n, u0, v0, m, slozek = 1) {
  const ven = new a.constructor(m * m * slozek);
  for (let v = Math.max(0, -v0); v < Math.min(m, n - v0); v++) {
    const od = Math.max(0, -u0), po = Math.min(m, n - u0);
    if (po > od) ven.set(a.subarray(((v + v0) * n + u0 + od) * slozek, ((v + v0) * n + u0 + po) * slozek), (v * m + od) * slozek);
  }
  return ven;
}

// Hromady kontejnerů vypadají z letadla jako střechy. Prozradí je víc odstínů v jednom obrysu,
// a to u moře nebo na průmyslové ploše u vody či kolejí, kudy nevede obyčejná ulice.
// Vrací mapu buněk: SKLAD jsou kontejnery, ZAVOD továrna nebo zbytek přístavu bez bytů.
export const SKLAD = 2, ZAVOD = 1;
export function prekladiste(podle, data) {
  const S = 2 * POLOMER, pole = () => new Float32Array(S * S), voda = pole(), prumysl = pole(), byty = pole(), ulice = pole(), kolej = pole(), { size:n, step, cover, zony, uziti } = data;
  const bunka = (x, z) => { const i = Math.floor(x / BUNKA) + POLOMER, j = Math.floor(z / BUNKA) + POLOMER; return i >= 0 && j >= 0 && i < S && j < S ? j * S + i : -1; };
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const q = bunka((i - (n - 1) / 2) * step, (j - (n - 1) / 2) * step), c = cover?.[k], m = (step / BUNKA) ** 2;
    if (q < 0) continue;
    if (c >= 80 && c < 84) voda[q] += m;
    if (zony?.[k] === typZony('industrial')) prumysl[q] += m;
    if (uziti?.[k] === BYDLENI) byty[q] += m;
  }
  for (const { trida, p } of data.roads || []) for (let i = 1; i < p?.length; i++) {
    const q = bunka((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2);
    if (q < 0) continue;
    if (trida === 'rail') kolej[q] = 1;
    else if (trida === 'minor') ulice[q] += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  }
  const pobliz = (q, d, f) => { const i = q % S, j = Math.floor(q / S); for (let v = Math.max(0, j - d); v <= Math.min(S - 1, j + d); v++) for (let u = Math.max(0, i - d); u <= Math.min(S - 1, i + d); u++) if (f(v * S + u)) return true; return false; };
  const podil = pole(), ano = new Set(), ven = new Map(), nabrezi = [], klic = k => (k % S - POLOMER) + ',' + (Math.floor(k / S) - POLOMER);
  for (const [k, r] of podle) {
    const [i, j] = k.split(',').map(Number), q = (j + POLOMER) * S + i + POLOMER;
    if (ulice[q] > 40 || byty[q] > .3) continue;
    const uVody = pobliz(q, 7, k => voda[k] > .25), uMore = uVody && data.meta?.more;
    if (prumysl[q] > .5) ven.set(k, ZAVOD);
    else if (uMore) nabrezi.push(q);
    if (r.length > 2 && (uMore || prumysl[q] > .5 && (uVody || pobliz(q, 2, k => kolej[k])))) podil[q] = r.filter(o => o.pestrost > 12).length / r.length;
  }
  const jadro = k => podil[k] >= .18, okoli = (k, f) => { const ven = []; pobliz(k, 1, q => { if (q !== k && f(q)) ven.push(q); return false; }); return ven; };
  for (let k = 0; k < S * S; k++) if (jadro(k) || podil[k] >= .07 && okoli(k, jadro).length > 1) ano.add(k);
  // Pár pestrých střech pohromadě je i ve městě, překladiště zabírá aspoň sedm hektarů.
  while (ano.size) {
    const kus = [ano.values().next().value];
    ano.delete(kus[0]);
    for (const k of kus) for (const q of okoli(k, q => ano.has(q))) { ano.delete(q); kus.push(q); }
    if (kus.length > 3) for (const k of kus) ven.set(klic(k), SKLAD);
  }
  // Mola a nábřeží hned vedle kontejnerů patří k přístavu, i když tu mapa průmysl nemá.
  for (const q of nabrezi) if (!ven.has(klic(q)) && pobliz(q, 2, k => ven.get(klic(k)) === SKLAD)) ven.set(klic(q), ZAVOD);
  return ven;
}

// Obdélníky z obrysů střech jako stavby v místních metrech. Dlouhé a splynulé obrysy se
// rozdělí na domy, jaké se v zemi stavějí.
export const KONTEJNER = [12.19, 2.44, 2.59];
export function naDomy(strechy, { i, j }, druh, { obvykle, vyska } = {}) {
  const domy = [], roh = q => Math.round(q * 100) / 100;
  strechy.forEach((o, k) => {
    const r = { ...o, x:(o.u - BODU / 2) * KROK, z:(o.v - BODU / 2) * KROK, a:o.a * KROK, b:o.b * KROK }, klic = `${i}/${j}/${k}`, navic = {};
    const m2 = 4 * r.a * r.b;
    if (druh === SKLAD) {
      // Mezi kontejnery jsou jízdní pruhy a stíny, domy tam nestojí. Velká hala jednoho odstínu ano.
      if (r.pestrost >= 9) Object.assign(navic, { typ:'kontejnery', tvar:'flat', vyskaOSM:KONTEJNER[2] * (2 + Math.floor(3.4 * generator(['kontejnery', klic])())) });
      else if (m2 > 1200 && r.pestrost < 7) navic.typ = 'industrial';
      else return;
    } else if (druh === ZAVOD) {
      // V továrně ani v přístavu nestojí obytné domky. Drobný obrys bývá nákladní auto nebo materiál.
      if (m2 < 90) return;
      navic.typ = 'industrial';
    }
    const prumer = vyska?.(r.x, r.z) || 0, dily = druh || !obvykle ? [r] : rozdelObrys(r, prumer, obvykle, klic);
    // Ve vysoké čtvrti bývá obrys jen kusem většího domu, výška se pak neodhaduje podle jeho plochy.
    if (!druh && obvykle && prumer > obvykle[3]) navic.usek = 420;
    dily.forEach((d, m) => domy.push({ id:`obkres/${klic}${dily.length > 1 ? '/' + m : ''}`, obkres:true, ...navic,
      p:[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [roh(d.x + a * d.a * d.co - b * d.b * d.si), roh(d.z + a * d.a * d.si + b * d.b * d.co)]) }));
  });
  return domy;
}
