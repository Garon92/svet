// Skutečná výška vrcholů. Výškopis ostré štíty zprůměruje s okolím: Fitz Royi
// v něm chybí přes 800 metrů a Matterhornu na obzoru 500. Mapa zná polohu i výšku
// vrcholu, terén k ní proto dotáhneme. Měření tvarů je v docs/planeta-vyskopis.md.
import { omez, zMapy } from './prostor.js?v=e6a51173';
import { jmenoMista } from './ulice.js?v=e6a51173';

const OKRAJ = 1280;

// Body z jedné dlaždice bez přesahů, které patří sousední.
export function ctiVrcholy(vrstva, bod, cil) {
  for (let k = 0; k < (vrstva?.length || 0) && cil.length < 600; k++) {
    const f = vrstva.feature(k), t = f.properties;
    if (f.type !== 1 || t.class !== 'peak' && t.class !== 'volcano') continue;
    const p = f.loadGeometry()[0][0], nazev = jmenoMista(t), ele = Number(t.ele);
    if (p.x < 0 || p.y < 0 || p.x >= vrstva.extent || p.y >= vrstva.extent) continue;
    if (!nazev && !(ele > 0)) continue;
    const [x, z] = bod(p, vrstva.extent);
    cil.push({ x, z, ...nazev && { nazev }, ...ele > 0 && ele < 8900 && { ele }, ...t.class === 'volcano' && { sopka: true } });
  }
}

const kolem = ({ pole, n }, a, b, r, krok, f) => {
  for (let j = b - r; j <= b + r; j += krok) for (let i = a - r; i <= a + r; i += krok) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    const h = pole[j * n + i], d = Math.hypot(i - a, j - b);
    if (d <= r && Number.isFinite(h)) f(h, d);
  }
};

// Nejvyšší bod sítě u vrcholu a kolik mu chybí do výšky z mapy. Mapa občas uvádí
// stopy nebo výšku jiného kopce, proto nesmí chybět o moc víc, než kolik měří hora
// nad okolím: nejvíc sraženému Fitz Royi chybí 1,5násobek, výšce ve stopách vždy
// aspoň 2,28. Neuvěřitelnou výšku zahodíme, aby ji hra ani nikomu neřekla.
export function uVrcholu(v, sit) {
  const { pole, n, krok } = sit, S = (n - 1) / 2;
  const a = Math.round(v.x / krok) + S, b = Math.round(v.z / krok) + S;
  if (!(v.ele > 0) || a < 0 || b < 0 || a >= n || b >= n || !Number.isFinite(pole[b * n + a])) return;
  let vrch = -Infinity, dole = Infinity, vedle = -Infinity, val = -Infinity, soucet = 0, pocet = 0;
  const u = Math.max(60 / krok, 1.45), prstenec = Math.max(250 / krok, 2.3);
  const r = Math.max(200 / krok, 1.45), krater = v.sopka ? Math.max(1000 / krok, 3) : 0;
  kolem(sit, a, b, Math.ceil(u), 1, (h, d) => { if (d <= u) vrch = Math.max(vrch, h); });
  kolem(sit, a, b, Math.ceil(Math.max(800 / krok, 5)), Math.ceil(32 / krok), h => { dole = Math.min(dole, h); });
  const chybi = v.ele - vrch;
  if (chybi > Math.min(950, 1.8 * (vrch - dole + krok / 3)) || -chybi > Math.max(300, .3 * vrch)) {
    delete v.ele;
    return;
  }
  // Značka v kráteru nebo pod vyšším hřebenem není špička, kterou by síť ztratila.
  kolem(sit, a, b, Math.ceil(Math.max(krater, prstenec + 1)), 1, (h, d) => {
    if (d <= r) vedle = Math.max(vedle, h);
    else if (d <= krater) val = Math.max(val, h);
    if (Math.abs(d - prstenec) < .75) { soucet += h; pocet++; }
  });
  const jinde = vedle >= v.ele - 3 || val >= v.ele - 40 || vrch < soucet / pocet;
  return { vrch, dole, chybi: jinde ? 0 : Math.max(0, chybi) };
}

// Blízký terén. Strmost roste s tím, kolik chybí, ale stěna zůstane schůdná pro
// oko: tisícimetrová věž se zvedá od paty, menší štít se jen přiostří u vrcholu.
export function zvysVrcholy(data) {
  const { heights, cover, size: n, step, waterLevel, vrcholy, meta } = data;
  if (!vrcholy?.length || meta?.zaloha) return 0;
  const puvodni = heights.slice(), S = (n - 1) / 2;
  let pocet = 0;
  const sit = { pole: puvodni.map(h => h + waterLevel), n, krok: step };
  for (const v of vrcholy) {
    const a = Math.round(v.x / step) + S, b = Math.round(v.z / step) + S, bod = uVrcholu(v, sit);
    // Laserové měření ztrácí jen samotnou špičku. Větší rozdíl znamená jinou skálu.
    if (!(bod?.chybi >= 3) || meta?.laser && bod.chybi > 45) continue;
    const temeno = bod.vrch - .35 * (bod.vrch - bod.dole);
    const cil = v.ele - waterLevel, D = cil - puvodni[b * n + a];
    let R = omez(3 * D, 100, 450);
    const okno = Math.ceil(R / step), pole = [];
    for (let j = Math.max(0, b - okno); j <= Math.min(n - 1, b + okno); j++)
      for (let i = Math.max(0, a - okno); i <= Math.min(n - 1, a + okno); i++) {
        const k = j * n + i, d = Math.hypot(i - a, j - b) * step;
        if (d >= R) continue;
        // Útes u vody se zvedne jen nad souší, hladina zůstane rovná. Jezírko
        // přímo na temeni, třeba na Sigiriji, by ho ale drželo dole.
        if (cover?.[k] === 80 && sit.pole[k] < temeno) R = Math.min(R, Math.max(40, d - step));
        else pole.push(k, d);
      }
    const p = omez(2.4 * R / D, 1.2, 3);
    for (let q = 0; q < pole.length; q += 2) {
      const k = pole[q], d = pole[q + 1];
      if (d >= R) continue;
      const h = Math.min(cil - .35 * d, puvodni[k] + D * (1 - d / R) ** p);
      if (h > heights[k]) heights[k] = h;
      if (cover?.[k] === 80) cover[k] = 60;
      // Úprava terénu pod domy by špičku mezi chatami zase srovnala, viz terenMesta.
      if (h > puvodni[k] + 4) (data.stit ??= new Uint8Array(heights.length))[k] = 1;
    }
    pocet++;
  }
  return pocet;
}

// Obzor je síť paprsků a řad vzdálených až stovky metrů. Špička mezi ně propadne,
// i když ji výškopis zná. Nejbližší bod sítě proto dostane výšku vrcholu a okolí
// se k němu zvedne. Posun na řadu nejde od středu výřezu poznat.
export function zvysObzor(body, { delka, sirka, pasy, r, step, waterLevel }, vrcholy) {
  const n = delka / 4, pomer = delka / sirka, posledni = pasy.length - 1;
  const zakriveni = k => (body[k * 3] ** 2 + body[k * 3 + 2] ** 2) / 12742000;
  const puvodni = Float32Array.from({ length: body.length / 3 }, (_, k) => body[k * 3 + 1] + zakriveni(k));
  let pocet = 0;
  for (const { x, z, ele, strop } of vrcholy || []) {
    const d = Math.max(Math.abs(x), Math.abs(z)) - r;
    if (!(ele > 0) || d < 60 || d > pasy[posledni]) continue;
    let rada = 1;
    while (rada < posledni && pasy[rada + 1] - d < d - pasy[rada]) rada++;
    const a = x * r / (d + r), b = z * r / (d + r);
    const s = b <= -r + .01 ? (a + r) / step : a >= r - .01 ? n + (b + r) / step :
      b >= r - .01 ? 2 * n + (r - a) / step : 3 * n + (r - b) / step;
    const smer = Math.round(s / pomer) % sirka, bod = (j, i) => delka + (j - 1) * sirka + (i % sirka + sirka) % sirka;
    const vrch = bod(rada, smer), cil = Math.min(ele, strop ?? ele) - waterLevel, D = cil - puvodni[vrch];
    if (!(D > 3 && D < 1600)) continue;
    const dal = omez((d - 3200) / 1600, 0, 1);
    const R = omez(4 * D, 128, 450) * (1 - dal) + omez(5 * D, 480, 1400) * dal, p = omez(3.5 * R / D, 1.2, 1.4);
    const roztec = step * pomer * (d + r) / r, sirky = Math.ceil(1.5 * R / roztec);
    for (let j = rada; j > 0 && pasy[rada] - pasy[j] < 1.5 * R; j--) zvedni(j);
    for (let j = rada + 1; j <= posledni && pasy[j] - pasy[rada] < 1.5 * R; j++) zvedni(j);
    function zvedni(j) {
      // U hranice výřezu musí obzor dál navazovat na podrobný terén.
      const navaznost = omez(pasy[j] / 260, 0, 1);
      for (let i = smer - sirky; i <= smer + sirky; i++) {
        const k = bod(j, i), e = Math.hypot(body[k * 3] - body[vrch * 3], body[k * 3 + 2] - body[vrch * 3 + 2]);
        if (e >= R) continue;
        const h = Math.min(cil - .35 * e, puvodni[k] + D * navaznost * (1 - e / R) ** p) - zakriveni(k);
        if (h > body[k * 3 + 1]) body[k * 3 + 1] = h;
      }
    }
    pocet++;
  }
  return pocet;
}

// Slavné hory světa má atlas i s českými jmény. Soubor už bývá stažený kvůli glóbu.
export async function vrcholyAtlasu(origin, dosah = 41000) {
  const url = new URL('../../data/priroda_popisky.json', import.meta.url);
  url.search = new URL(import.meta.url).search;
  const r = await fetch(url);
  if (!r.ok) return [];
  return (await r.json()).features.filter(f => f.properties.vrstva === 'vrchol').flatMap(f => {
    const [x, z] = zMapy(origin, f.geometry.coordinates);
    return Math.max(Math.abs(x), Math.abs(z)) < dosah ? [{ x, z, nazev: f.properties.name, ele: f.properties.vyska, atlas: true }] : [];
  });
}

const daleko = v => Math.max(Math.abs(v.x), Math.abs(v.z));

// Do deseti kilometrů zná vrcholy mapa, dál jen atlas. Kde se sejdou, platí
// přesnější poloha z mapy a české jméno z atlasu. Sopka s kráterem a vršek pod
// vyšším hřebenem špičku nemají, tak jim ji ani v dálce nepřidáme.
export function vrcholyObzoru({ predhuri, pohori }, mapa, atlas) {
  const vse = mapa.slice();
  for (const v of atlas) {
    const stejny = vse.find(w => !w.atlas && Math.hypot(w.x - v.x, w.z - v.z) < 700 && Math.abs((w.ele ?? v.ele) - v.ele) < 60);
    if (stejny) Object.assign(stejny, { nazev: v.nazev, slavny: true });
    else vse.push(v);
  }
  return vse.filter(v => {
    const sit = predhuri && daleko(v) < (predhuri.n - 3) * predhuri.krok / 2 ? predhuri : pohori;
    const bod = sit && uVrcholu(v, sit);
    if (bod && !bod.chybi) v.strop = bod.vrch + 40;
    return bod || !v.ele && v.nazev;
  });
}

// Ve výřezu platí vrcholy z podrobné mapy, za ním vzdálené.
export function spojVrcholy({ vrcholy, stity = [] }) {
  if (!vrcholy) return stity;
  const slavne = stity.filter(v => v.slavny || v.atlas);
  const blizke = vrcholy.filter(v => daleko(v) < OKRAJ).map(v => {
    const jmeno = slavne.find(w => Math.hypot(w.x - v.x, w.z - v.z) < 200 && Math.abs((w.ele ?? 0) - (v.ele ?? 0)) < 60)?.nazev;
    return jmeno ? { ...v, nazev: jmeno } : v;
  });
  return [...blizke, ...stity.filter(v => daleko(v) >= OKRAJ)];
}
