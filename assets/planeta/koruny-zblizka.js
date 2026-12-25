// Koruny zblízka. Prostorový model stromu má pár velkých trsů, u hráče by vypadaly jako
// tahy štětcem. Nejbližší stromy proto dostanou stovky větviček s listy na stejných
// místech, z modelu jim zůstane kmen s větvemi. Stejný strom se vyfotí i pro pohled
// zdálky (koruny-zdalky.js), tvar i barva tak při přechodu zůstanou.
import * as T from '../vendor/three-187/three.module.js';
import { PORADI_STROMU } from './patro-lesa.js?v=ee586d93';
import { generator } from './prostor.js?v=ee586d93';
import { VETVE, KURA, RADY, SIRKA, SLOUPCE, VYSKA, nakresliVetve } from './vetve-atlas.js?v=ee586d93';

// větev v atlasu, počet větviček, poloviční délka v metrech, sklon osy vzhůru, jas.
// Jas srovná průměrnou barvu s dálkovým modelem, aby strom při přechodu nepotemněl.
const LIST = {
  listnac: ['listnac', 430, .56, .1, 1.06],
  ovocny: ['listnac', 260, .46, .12, 1.08],
  briza: ['drobne', 390, .54, -.45, 1.04],
  oliva: ['uzke', 300, .46, .2, 1.12],
  prales: ['tropy', 460, .7, .05, 1.16],
  akacie: ['akacie', 420, .6, .05, .8],
  borovice: ['borovice', 420, .62, .35, .95],
  baobab: ['siroke', 90, .6, .1, 1],
  smrk: ['smrk', 0, 0, 0, 1.18],
  cypris: ['smrk', 0, 0, 0, 1.36],
  palma: ['palma', 0, 0, 0, 1.28],
};
// Volně rostoucí keře mají dlouhé výhony, okrasné jsou hustě sestříhané.
const KER = ['listnac', 120, .36, .55, 1.24], OKRASA = ['ker', 130, .27, .4, 1.26], KROVI = {
  volne: { tropy: ['tropy', 130, .34, .4, 1.02], sucho: ['uzke', 110, .34, .6, 1.22], more: ['uzke', 130, .34, .6, 1.24], step: ['drobne', 110, .34, .6, 1.24], savana: ['drobne', 115, .34, .5, 1.2] },
  okrasne: { tropy: ['tropy', 120, .27, .35, 1.05], sucho: ['uzke', 120, .28, .5, 1.22] },
};
// Kolik stromů a do jaké dálky je prostorových, potom totéž pro keře. Prolnutí se
// snímkem stromu zabere posledních pár metrů.
const UROVNE = [[12, 18, 24, 11], [26, 27, 40, 16], [54, 44, 130, 32]];
const KROK = 2.5;
export const PROLNUTI = [7, 4];
export const jeKer = typ => typ === 5 || typ === 9 || typ === 14 || typ >= 20 && typ <= 22;

export function vetevKoruny(druh, typ, oblast) {
  if (typ === 20 || typ === 21) return KROVI.okrasne[oblast.pas] || OKRASA;
  if (jeKer(typ)) return KROVI.volne[oblast.pas] || KER;
  const volba = LIST[druh];
  if (!volba) return null;
  const alej = typ === 8 || typ >= 10 && typ <= 13;
  // V alejích převládají javory, lípy a platany, v tropech stromy s velkým lesklým listem.
  if (druh === 'listnac' && (oblast.pas === 'tropy' || typ === 6)) return ['tropy', ...volba.slice(1)];
  if (druh === 'listnac' && alej) return ['siroke', ...volba.slice(1)];
  return volba;
}

// Vzor je podrobný vzdálený model: známe jeho trsy, rozměry i barvy.
export function korunaZblizka(vzor, druh, typ, oblast) {
  const volba = vetevKoruny(druh, typ, oblast), { trsy, tvar, uprava } = vzor.userData;
  if (!volba || !tvar) return null;
  const [vetev, pocet, delka, vzhuru, svetlost] = volba, bunka = VETVE[vetev];
  const los = generator(['koruna-zblizka', druh, String(typ)]);
  const { v, r, h, x: osa, barvy } = tvar;
  const body = [], normaly = [], odstiny = [], uv = [], index = [];
  const stred = new T.Vector3(osa * .6, v + h * .1, 0), rozmer = new T.Vector3(r, h * 1.15, r);
  const Q = new T.Vector3(), N = new T.Vector3(), A = new T.Vector3(), S = new T.Vector3(), O = new T.Vector3(), p = new T.Vector3(), n = new T.Vector3();
  const barva = new T.Color(), nahodny = u => u.set(los() - .5, los() - .5, los() - .5).multiplyScalar(2);

  const vBunce = (a, b, kde = bunka) => [(kde % SLOUPCE + .5 + a) / SLOUPCE, (RADY - 1 - Math.floor(kde / SLOUPCE) + .5 + b) / RADY];

  // Ven míří kolmice elipsoidu celé koruny, od ní se odvíjí světlo i sklon větvičky.
  function ven() {
    O.copy(Q).sub(stred).divide(rozmer);
    const kraj = O.length();
    O.divide(rozmer).normalize();
    return kraj;
  }
  // Větvička je list papíru přeložený podél osy, konec se trochu sklání.
  function vetvicka(d, s, jas, ton, kde = bunka) {
    const prvni = body.length / 3, zrcadlo = los() < .5 ? -1 : 1, lom = s * (.2 + .25 * los()), pokles = d * .16;
    S.crossVectors(A, N).normalize();
    barva.copy(barvy[1]).lerp(barvy[ton < 0 ? 0 : 2], Math.min(1, Math.abs(ton)));
    for (const j of [-1, 1]) for (const i of [-1, 0, 1]) {
      p.copy(Q).addScaledVector(A, j * d).addScaledVector(S, i * s).addScaledVector(N, (i ? -lom : 0) - (j > 0 ? pokles : 0));
      body.push(p.x, p.y, p.z);
      n.copy(O).multiplyScalar(.62).addScaledVector(N, .5).addScaledVector(S, i * .3);
      n.y += .12;
      n.normalize();
      normaly.push(n.x, n.y, n.z);
      const q = svetlost * jas * (j > 0 ? 1.06 : .86);
      odstiny.push(barva.r * q, barva.g * q, barva.b * q);
      uv.push(...vBunce(i * zrcadlo * .488, j * .488, kde));
    }
    for (const k of [0, 1]) index.push(prvni + k, prvni + k + 1, prvni + k + 3, prvni + k + 3, prvni + k + 1, prvni + k + 4);
  }
  // Tenká větev o třech stranách, zakončená do špičky.
  function prut(a, b, sila, spicka = .3) {
    const prvni = body.length / 3;
    A.copy(b).sub(a).normalize();
    N.set(0, 1, 0).addScaledVector(A, -A.y);
    if (N.lengthSq() < .01) N.set(1, 0, 0).addScaledVector(A, -A.x);
    N.normalize();
    S.crossVectors(A, N).normalize();
    for (let i = 0; i < 3; i++) {
      n.copy(N).multiplyScalar(Math.cos(i * 2.094)).addScaledVector(S, Math.sin(i * 2.094));
      for (const [kde, w] of [[a, sila], [b, sila * spicka]]) {
        body.push(kde.x + n.x * w, kde.y + n.y * w, kde.z + n.z * w);
        normaly.push(n.x, n.y, n.z);
        odstiny.push(tvar.kura.r * .8, tvar.kura.g * .8, tvar.kura.b * .8);
        uv.push(KURA / SIRKA / 2, 1 - KURA / VYSKA / 2);
      }
      const j = prvni + i * 2, k = prvni + (i + 1) % 3 * 2;
      index.push(j, j + 1, k, k, j + 1, k + 1);
    }
  }
  const a = new T.Vector3(), b = new T.Vector3();

  // Zpeřený list na stejném oblouku jako u vzdáleného modelu. Podél osy je zlomený,
  // lístky visí po stranách dolů a u starých spodních listů usychají.
  function listPalmy(t, otoc, jas) {
    const dilu = 7, u = t.a + otoc, dx = Math.cos(u), dz = Math.sin(u), prvni = body.length / 3, sirka = tvar.datle ? .5 : .62, suchy = t.u < .1;
    if (suchy) barva.setRGB(.42, .32, .19); else barva.copy(barvy[Math.min(2, Math.floor(t.u * 2.8))]).lerp(barvy[1], .35);
    for (let j = 0; j <= dilu; j++) {
      const q = j / dilu, stoupa = t.zdvih + t.oblouk * (1 - 2 * q), l = Math.hypot(t.delka, stoupa), y = v + t.zdvih * q + t.oblouk * q * (1 - q);
      for (const i of [-1, 0, 1]) {
        const w = i * sirka, dolu = i ? sirka * (suchy ? 1.1 : .3 + .5 * q) : 0;
        body.push(osa + dx * t.delka * q - dz * w, y - dolu, dz * t.delka * q + dx * w);
        n.set(-dx * stoupa / l * .5 + dx * .3 - dz * i * .5, t.delka / l + .25, -dz * stoupa / l * .5 + dz * .3 + dx * i * .5).normalize();
        normaly.push(n.x, n.y, n.z);
        const s = svetlost * jas * (.62 + .5 * q) * (i ? 1 : 1.1);
        odstiny.push(barva.r * s, barva.g * s, barva.b * s);
        uv.push(...vBunce(i * .29, q * .976 - .488));
      }
      if (j) for (const k of [0, 1]) { const p = prvni + (j - 1) * 3 + k; index.push(p, p + 1, p + 3, p + 3, p + 1, p + 4); }
    }
  }
  // Kulatý plod nebo pata uříznutého listu. Povrch si bere vzor kůry.
  function hrbol(x, y, z, s, vyska, r1, g1, b1) {
    const prvni = body.length / 3;
    for (const [X, Y, Z] of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]]) {
      body.push(x + X * s, y + Y * vyska, z + Z * s);
      normaly.push(X, Y, Z);
      odstiny.push(r1, g1, b1);
      uv.push(KURA / SIRKA / 2, 1 - KURA / VYSKA / 2);
    }
    for (let i = 0; i < 4; i++) { const k = 1 + i, l = 1 + (i + 1) % 4; index.push(prvni, prvni + l, prvni + k, prvni + 5, prvni + k, prvni + l); }
  }

  // Koruna jsou chomáče větviček na koncích větví. Mezi nimi zůstávají mezery a stín, obrys je
  // hrbolatý a nikde není vidět rovná plocha trsu ani paprsky větví z jednoho bodu.
  function chomace() {
    const ploche = druh === 'akacie' || druh === 'borovice', plocha = trsy.map(t => t.w * Math.hypot(t.vyska, t.sklon)), celkem = plocha.reduce((s, q) => s + q, 0);
    const vnitrnich = Math.round(pocet * .1), kolik = Math.max(5, Math.round(pocet / 12.5)), K = [];
    const nahodnyTrs = () => { let q = los() * celkem, i = 0; while (i < trsy.length - 1 && (q -= plocha[i]) > 0) i++; return trsy[i]; };
    // Konec každé větve nese chomáč. Další přibývají tam, kde je do hotových nejdál, koruna se tak
    // zaplní rovnoměrně.
    for (const t of trsy) if (t.konec) K.push({ misto: new T.Vector3(...t.konec), trs: t });
    for (let k = K.length; k < kolik; k++) {
      let nej = null, dal = -1;
      for (let j = 0; j < 12; j++) {
        const t = nahodnyTrs(), dx = Math.cos(t.a), dz = Math.sin(t.a), u = los() * 6.283, m = .86 * Math.sqrt(los()), e = Math.cos(u) * m, f = Math.sin(u) * m;
        Q.set(t.x + dx * e * t.w - dz * f * t.sklon, t.y + f * t.vyska, t.z + dz * e * t.w + dx * f * t.sklon);
        const kraj = ven(), mez = kraj > .84 ? .84 / kraj : kraj < .5 ? .5 / Math.max(.05, kraj) : 1;
        Q.sub(stred).multiplyScalar(mez).add(stred);
        const d = Math.min(9, ...K.map(c => c.misto.distanceTo(Q)));
        if (d > dal) { dal = d; nej = { misto: Q.clone(), trs: t }; }
      }
      K.push(nej);
    }
    const osaU = new T.Vector3(), osaV = new T.Vector3(), osaW = new T.Vector3(), C = new T.Vector3(), koruna = new T.Vector3(), pul = new T.Vector3();
    const naChomac = (pocet - vnitrnich) / K.length;
    for (const [k, { misto, trs: t }] of K.entries()) {
      Q.copy(misto);
      ven();
      koruna.copy(O);
      const polomer = r * (ploche ? .25 : .23) * (.8 + .45 * los()), n = Math.round(naChomac * (k + 1)) - Math.round(naChomac * k);
      osaW.copy(koruna).multiplyScalar(.6); osaW.y += .85; osaW.normalize();
      osaU.set(1, 0, 0).addScaledVector(osaW, -osaW.x).normalize();
      osaV.crossVectors(osaW, osaU);
      // Větev k chomáči vychází z konce rozsochy a cestou se zvedá.
      a.set(t.x, t.y - .1 * t.vyska, t.z).lerp(stred, .18);
      b.copy(misto).addScaledVector(osaW, -polomer * .35);
      const daleko = a.distanceTo(b);
      if (daleko > .5) {
        pul.copy(a).lerp(b, .55); pul.y += daleko * .1 * (ploche ? .3 : 1); pul.x += (los() - .5) * .16 * daleko; pul.z += (los() - .5) * .16 * daleko;
        const sila = .016 + .011 * Math.min(3, daleko);
        prut(a, pul, sila, .72);
        prut(pul, b, sila * .72, .5);
      }
      for (let i = 0; i < n; i++) {
        const cy = 1 - 1.62 * (i + .5) / n, u = i * 2.4 + k + los() * .8, c = Math.sqrt(Math.max(0, 1 - cy * cy)), m = polomer * (.5 + .55 * los());
        C.copy(osaW).multiplyScalar(cy).addScaledVector(osaU, Math.cos(u) * c).addScaledVector(osaV, Math.sin(u) * c);
        Q.copy(misto).addScaledVector(C, m); Q.y -= C.y * m * (ploche ? .55 : .18);
        let kraj = ven();
        if (kraj > 1.05) { Q.sub(stred).multiplyScalar(1.05 / kraj).add(stred); kraj = ven(); }
        nahodny(N).multiplyScalar(.75).addScaledVector(C, .45).addScaledVector(O, .35);
        N.y += .3;
        N.normalize();
        nahodny(A).multiplyScalar(.55).addScaledVector(C, .9).addScaledVector(O, .2);
        A.y += vzhuru;
        A.addScaledVector(N, -A.dot(N)).normalize();
        const mira = .8 + .4 * los(), d = delka * mira;
        // Chomáč má osvětlený vršek a tmavší spodek, celá koruna navíc tmavne dovnitř a dolů.
        const jas = (.5 + .54 * T.MathUtils.smoothstep(kraj, .3, .95)) * (.86 + .18 * T.MathUtils.smoothstep(O.y, -.7, .6)) * (.76 + .34 * T.MathUtils.smoothstep(C.y, -.7, .7)) * (.92 + .16 * los());
        if (i % 3 === 0) {
          pul.copy(Q).addScaledVector(A, -d * .85);
          const [ax, ay, az] = A, [nx, ny, nz] = N;
          prut(b, pul, .013, .45);
          A.set(ax, ay, az); N.set(nx, ny, nz);
        }
        // Světlo určuje hlavně chomáč, teprve potom celá koruna.
        O.multiplyScalar(.45).addScaledVector(C, .7).normalize();
        vetvicka(d, d * .94, jas, (los() - .5) * 1.1 + (C.y - .1) * .45);
      }
    }
    // Řídký tmavý vnitřek, aby strom nebyl skrz průhledný.
    for (let k = 0; k < vnitrnich; k++) {
      nahodny(Q).multiply(rozmer).multiplyScalar(.46).add(stred);
      ven();
      nahodny(N).normalize();
      nahodny(A).addScaledVector(N, -A.dot(N)).normalize();
      const d = delka * 1.4;
      vetvicka(d, d * .94, .48 + .1 * los(), -1);
    }
  }

  if (tvar.vejir) {
    // Vějíře na řapících tvoří kouli, pod ní visí sukně suchých listů.
    for (let i = 0; i < 46; i++) {
      const t = i / 46, u = i * 2.4, sy = 1 - 1.62 * t, c = Math.sqrt(Math.max(.04, 1 - sy * sy)), suchy = t > .72;
      O.set(Math.cos(u) * c, sy, Math.sin(u) * c).normalize();
      if (suchy) O.set(Math.cos(u) * .42, -.9, Math.sin(u) * .42).normalize();
      A.copy(O); A.y -= suchy ? .2 : .16; A.normalize();
      Q.set(osa + O.x * (suchy ? .62 : 1.05), v + (suchy ? .2 - 3.6 * (t - .72) : .1) + O.y * .95, O.z * (suchy ? .62 : 1.05));
      nahodny(N).multiplyScalar(.5); N.y += 1; N.addScaledVector(O, suchy ? 1.2 : .2).addScaledVector(A, -N.dot(A)).normalize();
      if (suchy) { const puvodni = [barvy[0], barvy[1]]; barvy[1] = barvy[0] = new T.Color(.4, .31, .19); vetvicka(.95, .9, .8 + .3 * los(), 0, VETVE.vejir); [barvy[0], barvy[1]] = puvodni; }
      else vetvicka(1.05, 1, (.72 + .34 * (O.y * .5 + .5)) * (.9 + .2 * los()), (los() - .5) * .8 + O.y * .3, VETVE.vejir);
    }
  } else if (vetev === 'palma') {
    for (const [i, t] of trsy.entries()) {
      listPalmy(t, 0, .92 + .16 * los());
      // Mezi listy vzdáleného modelu dorostou další, datlovník má korunu nejhustší.
      for (let k = 0; k < (tvar.datle ? 2 : i % 2); k++) listPalmy({ ...t, delka: t.delka * (.86 + .2 * los()), zdvih: t.zdvih + (los() - .3) * 1.1 }, 1.3 + k * 1.9 + los(), .8 + .2 * los());
    }
    if (tvar.datle) for (let i = 0; i < 26; i++) {
      const u = i * 2.4, y = v - .15 - i * .062;
      hrbol(osa * (1 - (v - y) * .11) + Math.cos(u) * .3, y, Math.sin(u) * .3, .12, .2, .3, .22, .14);
    } else if (oblast.pas === 'tropy') for (let i = 0; i < 9; i++) {
      const u = i * 2.4;
      hrbol(osa + Math.cos(u) * .36, v - .3 - .11 * (i % 3), Math.sin(u) * .36, .15, .17, i % 3 ? .3 : .42, i % 3 ? .36 : .27, .11);
    }
  } else if (jeKer(typ)) {
    // Výhony se od paty rozbíhají do kopule, spodní leží skoro na zemi. Uvnitř je tma.
    const okrasa = typ === 20 || typ === 21, R = r * (okrasa ? .86 : .56), H = v * (okrasa ? .9 : .82);
    const laloky = u => okrasa ? 1 : 1 + .3 * Math.sin(2 * u + 1.3) + .17 * Math.sin(5 * u + .7);
    for (let k = 0; k < pocet; k++) {
      const cy = 1 - (k + .5) / pocet, u = k * 2.4 + los() * .7, vnitrni = k % 6 === 5, m = (vnitrni ? .55 : okrasa ? .86 : .74) + (okrasa ? .14 : .3) * los(), c = Math.sqrt(1 - cy * cy);
      O.set(Math.cos(u) * c, cy, Math.sin(u) * c);
      // Divoký keř má výběžky a jednu stranu vyšší, sestříhaný je skoro polokoule.
      const lalok = laloky(u), vrsek = okrasa ? 1 : 1 + .3 * Math.sin(u + 2.1) * c;
      Q.set(O.x * R * m * lalok, H * (.1 + .9 * cy * m) * vrsek, O.z * R * m * lalok);
      nahodny(N).multiplyScalar(.5).addScaledVector(O, .8); N.y += .25; N.normalize();
      nahodny(A).multiplyScalar(.7).addScaledVector(O, okrasa ? .3 : .6); A.y += vzhuru + .35;
      A.addScaledVector(N, -A.dot(N)).normalize();
      const d = delka * (.8 + .4 * los()) * (vnitrni ? 1.5 : 1);
      vetvicka(d, d * .94, (vnitrni ? .42 : .74 + .3 * cy) * (.9 + .2 * los()) * (.72 + .28 * Math.min(1, Q.y / .5)), vnitrni ? -1 : (los() - .5) * 1.2 + (cy - .4) * .7);
    }
    // Květy má každý keř, ukážou se jen na některých a v teplé části roku.
    if (typ !== 20) for (let k = 0; k < 16; k++) {
      const cy = 1 - (k + .5) / 17, u = k * 2.4 + los(), c = Math.sqrt(1 - cy * cy), d = .3 + .1 * los();
      O.set(Math.cos(u) * c, cy, Math.sin(u) * c);
      Q.set(O.x * R * 1.02 * laloky(u), H * (.12 + .92 * cy) * (okrasa ? 1 : 1 + .3 * Math.sin(u + 2.1) * c), O.z * R * 1.02 * laloky(u));
      N.copy(O).addScaledVector(nahodny(S), .2).normalize();
      nahodny(A).addScaledVector(N, -A.dot(N)).normalize();
      vetvicka(d, d, 1, 0, VETVE.kvety);
    }
  } else if (vetev === 'smrk') {
    // Přesleny větví od země ke špičce. Dlouhá větev nese několik postranních.
    const uzky = druh === 'cypris', dole = v - h * (uzky ? .98 : .9), vrch = v + h * (uzky ? .98 : .96);
    const pater = uzky ? 22 : 21, sirka = t => uzky ? r * 1.05 * Math.min(1, (t + .06) * 5) * (1 - t) ** .55 : r * 1.12 * (1 - t) ** .86 + .12;
    for (let i = 0; i < pater; i++) {
      const t = i / (pater - .4), y = dole + (vrch - dole) * t, R = sirka(t), kolem = uzky ? 7 : Math.max(4, Math.round(7 - 3 * t));
      for (let k = 0; k < kolem; k++) {
        const u = i * 2.4 + (k + .5 * (los() - .5)) * Math.PI * 2 / kolem, cu = Math.cos(u), su = Math.sin(u), L = R * (.82 + .3 * los());
        const sklon = uzky ? 1.15 : -.34 + .75 * t * t, d = Math.min(uzky ? .55 : .74, .3 + L * .42);
        const kusu = uzky ? 1 : Math.max(1, Math.round(L / .95));
        if (!uzky && L > 1.1) prut(a.set(osa * t, y + .06, 0), b.set(cu * L * .85, y + L * sklon * .5, su * L * .85), .028);
        for (let q = 0; q < kusu; q++) {
          const f = kusu === 1 ? .55 : (q + .62) / kusu, bok = kusu === 1 ? 0 : (q === kusu - 1 ? 0 : (q + k) % 2 ? .75 : -.75) + (los() - .5) * .3;
          const w = u + bok;
          Q.set(cu * L * f + Math.cos(w) * d * .3, y + L * f * sklon * (uzky ? .3 : .55) + (los() - .5) * .16, su * L * f + Math.sin(w) * d * .3);
          O.set(cu, uzky ? .15 : .55, su).normalize();
          A.set(Math.cos(w), sklon + (los() - .5) * .3, Math.sin(w)).normalize();
          nahodny(N).multiplyScalar(.55);
          N.x += uzky ? cu : cu * .25; N.z += uzky ? su : su * .25; N.y += uzky ? .1 : 1;
          N.addScaledVector(A, -N.dot(A)).normalize();
          vetvicka(d, d * (uzky ? .62 : .8), (.5 + .5 * f) * (.76 + .3 * t) * (.93 + .16 * los()), los() * 1.2 - .75 + .5 * t);
        }
      }
      // Tmavý vnitřek, aby strom nebyl skrz průhledný.
      if (R > .5) for (let k = 0; k < 3; k++) {
        const u = i * 1.7 + k * 2.1;
        Q.set(Math.cos(u) * R * .28, y + .1, Math.sin(u) * R * .28);
        O.set(Math.cos(u), .2, Math.sin(u)).normalize();
        A.set(Math.cos(u) * .5, uzky ? 1 : -.45, Math.sin(u) * .5).normalize();
        N.copy(O).addScaledVector(A, -O.dot(A)).normalize();
        vetvicka(.72, Math.min(.72, R * .7), .36, -1);
      }
    }
  } else chomace();
  // Model stromu změřeného z fotky má jiné nasazení i šířku koruny.
  uprava?.(body);
  const geo = new T.BufferGeometry();
  for (const [jmeno, data, k] of [['position', body, 3], ['normal', normaly, 3], ['color', odstiny, 3], ['uv', uv, 2]]) geo.setAttribute(jmeno, new T.Float32BufferAttribute(data, k));
  geo.setIndex(index);
  return geo;
}

// Podíl kvetoucích keřů a jejich ladění: 0 mírný pás, 1 jih s buganvileemi a ibišky.
// Obojí je odhad podle krajiny.
export const kvetouci = pas => ({ tropy: [.42, 1], more: [.42, 1], savana: [.24, 1], sucho: [.24, 1], mirne: [.3, 0], hory: [.16, 0] }[pas] || [.1, 0]);

// Podíl stromů, které na podzim zčervenají. Javory a duby východu Severní Ameriky
// a východní Asie jsou jimi proslulé, v Evropě převládá žlutá. Podíly jsou odhad.
export const cervenyPodzim = ([lon, lat]) => lon > -100 && lon < -55 && lat > 30 && lat < 52 ? .42 : lon > 108 && lon < 147 && lat > 27 && lat < 47 ? .36 : .08;

// Atlas se kreslí jednou a sdílí ho i sousední výřez při přeletu.
let podklad, pocetAtlasu = 0;
export function atlasVetvi() {
  podklad ??= nakresliVetve();
  const textura = new T.CanvasTexture(podklad);
  textura.name = 'Větvičky zblízka';
  textura.anisotropy = 4;
  pocetAtlasu++;
  textura.addEventListener('dispose', function uvolni() {
    textura.removeEventListener('dispose', uvolni);
    if (--pocetAtlasu === 0) podklad = null;
  });
  return textura;
}

// Které stromy jsou prostorové, se přepočítá po pár krocích. Kamera a dosah jdou do
// společných veličin, podle nich se strom ve vrcholech střídá se svým snímkem.
// Druh má kostru z modelu a větvičky, kapradina jen kostru.
export function blizkeKoruny(scena, druhy, latky, blizko, meze) {
  const site = new Map();
  let x0 = NaN, y0 = NaN, z0 = NaN, mira = [0, 0], verze = -1, bylaUroven = -1;
  function sit(geo, { material, stin }, typ, n, spolecna) {
    // Pole patří jen této síti, vrcholy sdílí s modelem.
    const g = new T.BufferGeometry();
    g.index = geo.index;
    Object.assign(g.attributes, geo.attributes);
    for (const jmeno of ['opada', 'obal']) g.setAttribute(jmeno, spolecna?.geometry.attributes[jmeno] || new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    const m = new T.InstancedMesh(g, material, n);
    if (spolecna) { m.instanceMatrix = spolecna.instanceMatrix; m.instanceColor = spolecna.instanceColor; }
    else m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    m.count = 0;
    m.visible = m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    m.renderOrder = PORADI_STROMU;
    m.customDepthMaterial = stin;
    m.raycast = () => {};
    m.userData.druh = 'koruny';
    scena.add(m);
    return m;
  }
  function pridej(typ, { kostra, vetvicky }) {
    if (site.has(typ)) return;
    const n = UROVNE.at(-1)[jeKer(typ) ? 2 : 0], k = sit(kostra, latky.kostra, typ, n);
    site.set(typ, { kostra: k, vetvicky: vetvicky ? sit(vetvicky, latky.blizke, typ, n, k) : null });
    verze = -1;
  }
  for (const [typ, d] of druhy) pridej(typ, d);
  // Holé větve přibudou, teprve když je zima. Stojí na stejných místech jako kostra.
  function pridejHolou(typ, geo) {
    const s = site.get(typ);
    if (!s || s.hola) return;
    s.hola = sit(geo, latky.vetve, typ, UROVNE.at(-1)[jeKer(typ) ? 2 : 0], s.kostra);
    verze = -1;
  }
  function vyber(kamera, dily, uroven) {
    const dosahy = UROVNE[uroven], blizke = [[], []];
    for (const { detail, skupina } of dily) if (detail) for (const m of skupina.children) {
      if (!site.has(m.userData.typ)) continue;
      const e = m.instanceMatrix.array, ker = +jeKer(m.userData.typ), dosah = dosahy[2 * ker + 1] + KROK;
      for (let i = 0; i < m.count; i++) {
        const d = Math.hypot(e[16 * i + 12] - kamera.x, e[16 * i + 13] + (ker ? .7 : 5) - kamera.y, e[16 * i + 14] - kamera.z);
        if (d < dosah) blizke[ker].push({ m, i, d });
      }
    }
    // Je-li jich víc, než se vejde, zkrátí se dosah. Prolnutí pak začne blíž.
    mira = blizke.map((s, ker) => {
      const kolik = dosahy[2 * ker], dosah = dosahy[2 * ker + 1];
      s.sort((a, b) => a.d - b.d);
      return s.length > kolik ? Math.max(0, Math.min(dosah, s[kolik].d - KROK)) : dosah;
    });
    for (const { kostra } of site.values()) kostra.count = 0;
    for (const { m, i } of [...blizke[0].slice(0, dosahy[0]), ...blizke[1].slice(0, dosahy[2])]) {
      const { kostra: cil } = site.get(m.userData.typ), k = cil.count++, { opada, obal } = m.geometry.attributes, c = cil.geometry.attributes;
      cil.instanceMatrix.array.set(m.instanceMatrix.array.subarray(16 * i, 16 * i + 16), 16 * k);
      cil.instanceColor.array.set(m.instanceColor.array.subarray(3 * i, 3 * i + 3), 3 * k);
      // Strom změřený z fotky nese vlastní tvar a průsvit.
      for (let q = 0; q < 4; q++) {
        c.opada.array[4 * k + q] = opada.isInstancedBufferAttribute ? (q < opada.itemSize ? opada.array[opada.itemSize * i + q] : 0) : q ? 0 : opada.array[0];
        c.obal.array[4 * k + q] = obal ? obal.array[4 * i + q] : 0;
      }
    }
    for (const { kostra: m, vetvicky, hola } of site.values()) {
      m.visible = m.count > 0;
      if (m.count) for (const a of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.opada, m.geometry.attributes.obal]) a.needsUpdate = true;
      for (const s of [vetvicky, hola]) if (s) { s.count = m.count; s.visible = m.visible; }
    }
  }
  const vsechny = () => [...site.values()].flatMap(({ kostra, vetvicky, hola }) => [kostra, vetvicky, hola].filter(Boolean));
  return {
    pridej, pridejHolou,
    // Kamera je v souřadnicích výřezu, počátek posunu odečte materiál s celou scénou.
    krok(kamera, pocatek, dily, uroven, zmena) {
      const posun = Math.hypot(kamera.x - x0, kamera.y - y0, kamera.z - z0);
      if (!(posun < KROK) || zmena !== verze || uroven !== bylaUroven) {
        x0 = kamera.x; y0 = kamera.y; z0 = kamera.z; verze = zmena; bylaUroven = uroven;
        vyber(kamera, dily, uroven);
      }
      blizko.value.set(kamera.x - pocatek.x, kamera.y - pocatek.y, kamera.z - pocatek.z);
      meze.value.set(...mira);
    },
    pocet: () => [...site.values()].reduce((s, { kostra, vetvicky }) => s + (vetvicky?.visible ? vetvicky.count : 0), 0),
    zrus() { for (const m of vsechny()) { m.geometry.dispose(); m.dispose(); m.removeFromParent(); } },
  };
}
