import { DIL, omez } from './prostor.js?v=27da7ac0';
import { sousedniZastavba, sirsiZastavba, typLouky } from './skladba.js?v=27da7ac0';
import { HRISTE, LOUKA, PARK, ZAHRADA, zelen as zelenBarvy } from './puda.js?v=27da7ac0';
import { zahon } from './osev.js?v=27da7ac0';

// Kde a jaká tráva roste. Pracovní vlákno pro každý podrobný díl vyrobí mapu po metru
// a stébla podle ní osadí až grafická karta (trava.js). Na bod připadají čtyři bajty:
//   0 vzdálenost od cesty, domu nebo jiné překážky, 128 je hrana a DILKU dílků metr,
//   1 výška porostu v metrech jako VRCH·(v/255)²,
//   2 hustota,
//   3 druh porostu.
// Hrana je uložená jako vzdálenost, trávník proto končí rovně podél chodníku i při metru na bod.
export const DILKU = 48, VRCH = 2.6, BLOK = 8;
export const DRUH = { travnik: 1, louka: 2, step: 3, rakos: 4, les: 5, tundra: 6, obili: 7, poust: 8, ryze: 9, kukurice: 10, slunecnice: 11 };
const N = DIL, DOSAH = 127 / DILKU;

// Kolik z možného výparu pokryjí srážky. Výpar podle Holdridge (1967): 58,93 mm ročně na
// stupeň průměru, do kterého se mráz počítá jako nula. Pod čtvrtinou je poušť, do tří
// čtvrtin step a savana, od jedné výš louka zůstane zelená většinu roku.
export function vlaha(podnebi) {
  if (!podnebi) return 1;
  const t = (omez(podnebi.leden, 0, 30) + omez(podnebi.cervenec, 0, 30)) / 2;
  return podnebi.srazky / (58.93 * Math.max(3, t));
}
// Jak silně letecký snímek srovnat s hnědou zemí: 1 v poušti a polopoušti, 0 tam, kde
// srážky pokryjí aspoň 60 % možného výparu.
export function suchoKraje(podnebi) {
  const u = omez((vlaha(podnebi) - .35) / .25, 0, 1);
  return 1 - u * u * (3 - 2 * u);
}

// Co na volné zemi vyroste samo: druh, výška v metrech a hustota.
export function prirodniTrava(pas, v) {
  const mezi = (a, b) => omez((v - a) / (b - a), 0, 1);
  if (pas === 'led') return null;
  if (pas === 'tundra') return [DRUH.tundra, .13, .8];
  if (pas === 'hory' && v > .6) return [DRUH.tundra, .19, .9];
  if (v < .03) return null;
  if (v < .2) return [DRUH.poust, .14 + .8 * v, .03 + 1.3 * mezi(.02, .2) * .22];
  if (pas === 'savana' || v < .75) return [DRUH.step, (.3 + .5 * mezi(.2, .8)) * (pas === 'savana' ? 1.2 : 1), .4 + .5 * mezi(.2, .7)];
  return [DRUH.louka, pas === 'tropy' ? .58 : .42, 1];
}

// t je druh pokryvu a u využití pozemku. Zeleň říká, nakolik tu trávník ukazuje snímek
// (-1 dlažba, 0 nevíme, 1 trávník), louka je výsledek typLouky().
export function travaMista(t, u, { pas, v, zelen = 0, louka = 2, nalet = 0, prales = false, tropy = false }) {
  const volna = prirodniTrava(pas, v), sucho = v < .35;
  // V suchém městě roste trávník jen tam, kde ho zavlažují.
  const travnik = hustota => sucho && zelen < .2 && u !== PARK ? volna && [volna[0], Math.min(.14, volna[1]), volna[2] * .5] : [DRUH.travnik, .062, hustota];
  if (u === HRISTE) return null;
  if (t === 40) return tropy ? [DRUH.ryze, .62, 1] : [DRUH.obili, .92, 1];
  if (t === 41) return sucho ? volna && [volna[0], .16, volna[2] * .6] : [DRUH.louka, .15, .9];
  // Za polárním kruhem roste v mokřadu suchopýr a ostřice, rákos až jižněji.
  if (t === 90) return pas === 'tundra' || pas === 'led' ? [DRUH.step, .3, .95] : pas === 'sever' ? [DRUH.step, .55, .95] : [DRUH.rakos, 1.45, .95];
  if (t === 100) return [DRUH.tundra, .08, .7];
  if (t === 50) {
    if (nalet > .25) return [DRUH.louka, .34, nalet];
    if (zelen <= 0 && u !== ZAHRADA && u !== PARK) return null;
    return travnik(zelen > 0 ? omez(zelen * 2, 0, 1) : .8);
  }
  if (!volna) return null;
  if (t === 60) return volna[0] === DRUH.poust ? [DRUH.poust, volna[1], volna[2] * .5] : volna[0] === DRUH.tundra ? [DRUH.tundra, .1, .16] :
    volna[0] === DRUH.step ? [DRUH.step, volna[1] * .5, .12] : null;
  if (t === 20) return [volna[0], volna[1] * (volna[0] === DRUH.louka ? .8 : 1), volna[2] * .6];
  if (t === 10) {
    if (prales) return [DRUH.les, .26, .12];
    if (pas === 'sever') return [DRUH.les, .16, .55];
    if (volna[0] === DRUH.step) return [DRUH.step, volna[1] * .8, volna[2] * .75];
    return volna[0] === DRUH.louka ? [DRUH.les, .26, pas === 'more' ? .3 : .45] : volna;
  }
  if (t !== 30) return null;
  if (nalet > .31) return [volna[0], volna[1] * 1.1, volna[2]];
  if (louka === 0) return travnik(zelen < -.3 ? 0 : 1);
  return louka === 1 ? [volna[0], volna[1] * .6, volna[2]] : volna;
}

// Jak vysoko stojí plodina, řekne snímek: na zeleném nebo zlatém poli je plně vzrostlá,
// na holé hlíně teprve vzchází. Meze polí jsou tak ve hře tam, kde ve skutečnosti.
// Vrací 1 až 255, nula znamená, že pole na snímku vidět není.
export function vzrustPoli({ size, step, orto, rgb }, kod) {
  if (!kod.includes(40) || !orto && !rgb) return null;
  const vzrust = new Uint8Array(kod.length), stred = (size - 1) / 2;
  for (let k = 0; k < kod.length; k++) {
    if (kod[k] !== 40) continue;
    const x = (k % size - stred) * step, z = (Math.floor(k / size) - stred) * step;
    let soucet = 0, n = 0;
    if (orto) for (const [p, r] of [[0, 0], [2.6, 1.1], [-2.6, -1.1], [-1.1, 2.6], [1.1, -2.6]]) {
      const v = zelenBarvy(orto(x + p, z + r));
      if (v != null) { soucet += v; n++; }
    }
    const v = n > 1 ? soucet / n : zelenBarvy(rgb?.[k]);
    if (v == null) continue;
    const u = omez((v - .13) / .37, 0, 1);
    vzrust[k] = 1 + Math.round(254 * u * u * (3 - 2 * u));
  }
  return vzrust;
}

// Hladký šum pro nepravidelné hranice mezi porosty.
const mriz = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function sum(x, z) {
  const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
  return (1 - w) * ((1 - u) * mriz(i, j) + u * mriz(i + 1, j)) + w * ((1 - u) * mriz(i, j + 1) + u * mriz(i + 1, j + 1));
}

// Vzdálenost středu každého metru od nejbližší překážky, uvnitř záporná. Počítá se jen
// v pásu, který se vejde do bajtu, dál je volno.
export function vzdalenosti(x0, z0, useky, plochy) {
  const pole = new Float32Array(N * N).fill(9);
  const bunky = (od, do_, zacatek) => [Math.max(0, Math.ceil(od - zacatek - .5)), Math.min(N - 1, Math.floor(do_ - zacatek - .5))];
  function pas(x, z, dx, dz, kraj, vlevo = 0, vpravo = 0) {
    const r = kraj + Math.max(vlevo, vpravo) + DOSAH, delka = dx * dx + dz * dz || 1e-9;
    const [a, b] = bunky(Math.min(x, x + dx) - r, Math.max(x, x + dx) + r, x0), [c, d] = bunky(Math.min(z, z + dz) - r, Math.max(z, z + dz) + r, z0);
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      const p = x0 + i + .5 - x, q = z0 + j + .5 - z, f = omez((p * dx + q * dz) / delka, 0, 1);
      const v = Math.hypot(p - dx * f, q - dz * f) - kraj - (p * dz - q * dx > 0 ? vlevo : vpravo);
      if (v < pole[i + N * j]) pole[i + N * j] = v;
    }
  }
  for (const r of useky) {
    const { trasa = {}, w } = r;
    if (trasa.koleje) pas(r.x, r.z, r.dx, r.dz, w / 2 + .6);
    else if (r.sChodnikem) { const [vlevo, vpravo] = trasa.kraje?.[r.i] || [1.53, 1.53]; pas(r.x, r.z, r.dx, r.dz, w / 2 + .1, vlevo, vpravo); }
    else pas(r.x, r.z, r.dx, r.dz, w / 2 + .03);
  }
  const uvnitr = new Uint8Array(N * N);
  for (const b of plochy) {
    if (b.x0 > x0 + N + 3 || b.x1 < x0 - 3 || b.z0 > z0 + N + 3 || b.z1 < z0 - 3) continue;
    const kruhy = b.diry?.length ? [b.p, ...b.diry] : [b.p];
    for (const p of kruhy) for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i], [u, v] = p[(i + 1) % p.length];
      pas(x, z, u - x, v - z, .1);
    }
    // Vnitřek po řádcích, průsečíky řádku s obvodem i s dvory.
    const [c, d] = bunky(b.z0, b.z1, z0);
    for (let j = c; j <= d; j++) {
      const z = z0 + j + .5, pruseciky = [];
      for (const p of kruhy) for (let i = 0; i < p.length; i++) {
        const [x, a] = p[i], [u, k] = p[(i + 1) % p.length];
        if ((a > z) !== (k > z)) pruseciky.push(x + (u - x) * (z - a) / (k - a));
      }
      pruseciky.sort((a, b) => a - b);
      for (let i = 1; i < pruseciky.length; i += 2) {
        const [a, e] = bunky(pruseciky[i - 1], pruseciky[i], x0);
        for (let q = a; q <= e; q++) uvnitr[q + N * j] = 1;
      }
    }
  }
  for (let k = 0; k < pole.length; k++) if (uvnitr[k]) pole[k] = -Math.abs(pole[k]);
  return pole;
}

export function mapaTravy({ x0, z0, data, profil, teren, voda, zahrady, useky, plochy }) {
  if (profil.pas === 'led') return null;
  const { size, step, heights, kod, uziti, nalet, waterLevel = 0 } = data, stred = (size - 1) / 2;
  const v = vlaha(profil.podnebi), tropy = profil.pas === 'tropy', M = DIL / step + 3;
  const druhy = new Uint8Array(M * M), vysky = new Float32Array(M * M), hustoty = new Float32Array(M * M), vzrust = new Float32Array(M * M);
  const zelenost = (x, z) => {
    if (!zahrady || Math.max(Math.abs(x), Math.abs(z)) > 510) return 0;
    const m = zahrady[2 * (Math.round((x + 511) / 2) + 512 * Math.round((z + 511) / 2))];
    return m > 128 ? (m - 128) / 64 : m < 118 ? (m - 128) / 76 : 0;
  };
  const okolnosti = { pas: profil.pas, v, prales: profil.prales, tropy };
  let nejnizsi = Infinity, neco = false, mokro = false;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = x0 + (i - 1) * step, z = z0 + (j - 1) * step, a = Math.round(stred + x / step), b = Math.round(stred + z / step);
    if (a < 1 || b < 1 || a >= size - 1 || b >= size - 1) continue;
    const k = a + size * b, t = kod[k], u = uziti?.[k], h = heights[k], q = i + M * j;
    nejnizsi = Math.min(nejnizsi, h);
    if (data.hloubky?.[k] > -1) mokro = true;
    // Zeleň v uzlu je průměr okolí, přesný tvar dvora doplní až mapa zahrad po metrech.
    const zelen = t === 50 || t === 30 ? Math.max(...[[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([p, r]) => zelenost(x + p, z + r))) : 0;
    const louka = t === 30 || t === 41 ? typLouky(t, u, sousedniZastavba(kod, size, k), sirsiZastavba(kod, size, k)) : 2;
    let c = travaMista(t, u, { ...okolnosti, zelen, louka, nalet: (nalet?.[k] || 0) / 255 });
    if (!c) continue;
    const nadMorem = h + waterLevel, sklon = Math.hypot(heights[k + 1] - heights[k - 1], heights[k + size] - heights[k - size]) / (2 * step);
    // Nad hranicí lesa je krátká horská tráva, k věčnému sněhu řídne.
    if (nadMorem > profil.hranice && t !== 40 && c[1] > .2) c = [DRUH.tundra, .17, c[2]];
    const hustota = c[2] * omez((profil.snih - nadMorem) / 450, 0, 1) * (1 - omez((sklon - .62) / .6, 0, 1));
    if (hustota < .01) continue;
    // Mezi domy vysoká tráva nezůstane, i když pozemku nikdo neříká zahrada.
    const lide = c[0] === DRUH.step || c[0] === DRUH.louka ? omez(sirsiZastavba(kod, size, k) / 12, 0, 1) : 0;
    druhy[q] = c[0]; vysky[q] = c[1] * (1 - .72 * lide); hustoty[q] = hustota;
    vzrust[q] = data.vzrustPoli?.[k] ? data.vzrustPoli[k] / 255 : .8;
    neco = true;
  }
  if (!neco) return null;
  const [posunX, posunZ] = profil.posun || [0, 0], volno = vzdalenosti(x0, z0, useky, plochy);
  const mapa = new Uint8Array(N * N * 4), bloky = new Uint8Array((N / BLOK) ** 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const n = i + N * j, o = volno[n];
    if (o < -.5) continue;
    const x = x0 + i + .5, z = z0 + j + .5;
    // Hranice pokryvu má kroky po osmi metrech. Šum ji rozvlní.
    const a = omez((i + .5) / step + 1 + .62 * (sum((x + posunX) / 5.3, (z + posunZ) / 5.3) - .5), 0, M - 1.001), b = omez((j + .5) / step + 1 + .62 * (sum((x + posunX) / 5.3 + 71.7, (z + posunZ) / 5.3) - .5), 0, M - 1.001);
    const p = Math.floor(a), r = Math.floor(b), f = a - p, g = b - r, q = p + M * r;
    let hustota = 0, vyska = 0, druh = 0, nej = 0, rust = 0;
    for (let s = 0; s < 4; s++) {
      const e = q + (s & 1) + M * (s >> 1), w = (s & 1 ? f : 1 - f) * (s >> 1 ? g : 1 - g) * hustoty[e];
      hustota += w;
      vyska += w * vysky[e];
      rust += w * vzrust[e];
      if (w > nej) { nej = w; druh = druhy[e]; }
    }
    if (hustota < .02) continue;
    vyska /= hustota; rust /= hustota;
    if (druh === DRUH.travnik || druh === DRUH.louka) {
      const zelen = zelenost(x, z);
      if (zelen < 0) hustota *= omez(1 + 1.6 * zelen, 0, 1);
      else if (druh === DRUH.travnik && kod[Math.round(stred + x / step) + size * Math.round(stred + z / step)] === 50) hustota *= omez(zelen * 3, 0, 1);
    }
    if (druh === DRUH.obili || druh === DRUH.ryze) {
      const plodina = zahon(x + posunX, z + posunZ, tropy).druh;
      if (plodina) { druh = plodina === 1 ? DRUH.kukurice : DRUH.slunecnice; vyska = plodina === 1 ? 2.25 : 1.6; }
      vyska *= .13 + .87 * rust;
      hustota = Math.min(1, hustota * 1.6) * (.55 + .45 * rust);
    } else if (druh === DRUH.step || druh === DRUH.louka) {
      // U domů a cest je tráva sešlapaná, spasená nebo posekaná.
      vyska = Math.min(vyska, .1 + .13 * Math.max(0, o));
    }
    if (nejnizsi < 1.5) hustota *= omez((teren(x, z) - .16) / .4, 0, 1);
    if (mokro && voda && voda(x, z) > -.04) continue;
    if (hustota < .02) continue;
    mapa[4 * n] = omez(Math.round(128 + o * DILKU), 0, 255);
    mapa[4 * n + 1] = Math.round(255 * Math.sqrt(omez(vyska / VRCH, 0, 1)));
    mapa[4 * n + 2] = Math.round(255 * hustota);
    mapa[4 * n + 3] = druh;
    // Blok si pamatuje nejvyšší porost, podle něj se pozná, zda ho hráč uvidí.
    const blok = (i / BLOK | 0) + N / BLOK * (j / BLOK | 0);
    if (o > 0) bloky[blok] = Math.max(bloky[blok], mapa[4 * n + 1], 1);
  }
  return bloky.some(Boolean) ? { mapa, bloky } : null;
}
