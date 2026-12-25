// Holé koruny. V zimě je vidět celé větvení stromu, a z pár plochých trsů proto vzejít nemůže.
// Od rozsoch modelu tu doroste souvislá síť větví: každá další se připojí tam, odkud to má
// k ní i ke kmeni nejblíž, stejně jako u skutečného stromu, a silnější je ta, která nese víc
// ostatních. Nejtenčí větvičky dokreslí vzor na ploškách, které z nich vyrůstají.
import * as T from '../vendor/three-187/three.module.js';
import { generator } from './prostor.js?v=bfd31c0c';
import { jeKer } from './koruny-zblizka.js?v=bfd31c0c';

// Kolik uzlů má síť, poloviční délka plošky s větvičkami v metrech a sklon jejích větviček vzhůru.
const DRUH = { listnac: [190, .58, .2], ovocny: [120, .46, .25], briza: [200, .56, -.4], ker: [64, .3, .55] };
// Jak moc se vyplatí držet blízko kmene, místo aby se větev táhla od souseda k sousedovi.
const VYVAZENI = .32;
// Políčko kůry v atlasu porostu, viz nakresliListi ve vegetace.js.
const KURA = [.543, .425, .49];

// Větev o třech stranách. Tenčí větve navazují na silnější přesně v uzlu.
export const silaVetve = nese => .0036 + .0043 * Math.sqrt(nese);

// Vzor plošky: z paty tři výhony, z nich střídavě kratší postranní a na nich ještě jednoleté.
// Úsek je [x, y, a, b, tloušťka] v dílech plošky, y roste od paty ke špičce.
export function vzorVetvicek(varianta = 0) {
  const los = generator('hole-vetvicky-' + varianta), useky = [];
  const roste = (x, y, uhel, delka, sila, rad) => {
    const n = rad ? 4 : 9, ohyb = (los() - .5) * .5;
    let strana = los() < .5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      uhel += ohyb / n + (los() - .5) * (rad ? .16 : .13) - Math.sin(uhel) * .03;
      const a = x + Math.sin(uhel) * delka / n, b = y + Math.cos(uhel) * delka / n;
      if (a < .02 || a > .98 || b > .985 || b < .005) return;
      useky.push([x, y, a, b, sila * (1 - .55 * i / n)]);
      x = a; y = b;
      if (rad < 2 && (i > 0 || rad) && i < n - 1) {
        roste(x, y, uhel + strana * (.62 + .3 * los()), delka * (rad ? .5 : .5 - .3 * i / n) * (.75 + .5 * los()), sila * .58, rad + 1);
        strana = -strana;
      }
    }
  };
  for (const [u, d] of [[0, .95], [-.5, .74], [.52, .76]]) roste(.5 + u * .02, 0, u + (los() - .5) * .16, d, .0108, 0);
  return useky;
}
// Každá úroveň textury se kreslí znovu, tenká čára v ní jen zprůhlední. Nejmenší vzniknou
// zmenšením, jinak by z větviček zbyl hranatý závoj přes celou plošku.
export function vetvickyHole() {
  const vzory = [0, 1].map(vzorVetvicek), urovne = [];
  for (let n = 512; n >= 1; n >>= 1) {
    const c = document.createElement('canvas');
    c.width = 2 * n;
    c.height = n;
    const g = c.getContext('2d');
    g.lineCap = 'round';
    g.strokeStyle = '#fff';
    if (n < 64) g.drawImage(urovne.at(-1), 0, 0, 2 * n, n);
    else vzory.forEach((useky, i) => {
      for (const [x, y, a, b, s] of useky) {
        const w = s * n;
        g.globalAlpha = Math.min(1, w ** .75);
        g.lineWidth = Math.max(1, w);
        g.beginPath(); g.moveTo((x + i) * n, (1 - y) * n); g.lineTo((a + i) * n, (1 - b) * n); g.stroke();
      }
    });
    urovne.push(c);
  }
  // Poslední úroveň obdélníku má jediný bod.
  const bod = document.createElement('canvas');
  bod.width = bod.height = 1;
  bod.getContext('2d').drawImage(urovne.at(-1), 0, 0, 1, 1);
  urovne.push(bod);
  const t = new T.CanvasTexture(urovne[0]);
  t.name = 'Holé větvičky';
  t.mipmaps = urovne;
  t.generateMipmaps = false;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

export function holaKoruna(vzor, druh, typ) {
  const { tvar, vetve, uprava, opada } = vzor.userData, volba = DRUH[druh];
  if (!opada || !tvar || !volba) return null;
  const [pocet, delka, vzhuru] = volba, ker = jeKer(typ), { v, r, h, x: osa, kura } = tvar;
  const los = generator(['hola-koruna', druh, String(typ)]);
  // Uzel: místo, směr, odkud vyrůstá, vzdálenost ke kmeni po větvích a kolik dalších nese.
  const uzly = [], uzel = (p, smer, predek, cesta) => uzly.push({ p, smer, predek, cesta, deti: 0, nese: 0 }) - 1;
  const vektor = (x, y, z) => new T.Vector3(x, y, z);
  if (ker) for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + los(), s = vektor(Math.cos(a) * .5, 1, Math.sin(a) * .5).normalize();
    uzel(vektor(Math.cos(a) * .09, .02, Math.sin(a) * .09), s, -1, 0);
  } else for (const [x, y, z, a, b, c, dolni, horni] of vetve) {
    // Kořenové náběhy a drobné výhony modelu síť nenesou, spodek kmene zůstane holý.
    const od = vektor(x, y, z), smer = vektor(a, b, c).sub(od), l = smer.length();
    if (b < y || dolni < .03) continue;
    smer.divideScalar(l);
    for (let i = 1, n = Math.ceil(l / .45); i <= n; i++) {
      const p = od.clone().addScaledVector(smer, l * i / n);
      if (p.y > v - h * .85 && (Math.hypot(p.x, p.z) > .5 || p.y > v - h * .3)) uzel(p, smer, -1, Math.hypot(p.x, p.z) + Math.max(0, p.y - v + h));
      // Z konce rozsochy pokračuje větev stejně silná, uříznutý pahýl by jinak trčel do prázdna.
      if (i === n && uzly.length && uzly.at(-1).p === p) uzly.at(-1).sila = horni;
    }
  }
  const zaklad = uzly.length;
  if (!zaklad) return null;

  // Cíle větví vyplní korunu rovnoměrně, u okraje hustěji. Obrys není hladký elipsoid.
  const stred = ker ? vektor(0, v * .1, 0) : vektor(osa * .6, v + h * .1, 0), pul = ker ? vektor(r * .62, v * .84, r * .62) : vektor(r * .83, h * .98, r * .83);
  const f1 = los() * 6.28, f2 = los() * 6.28, cile = [];
  // Níž než listí nesahá ani holá koruna, pod stromem se dá projít.
  const dno = ker ? 0 : v - h * .74;
  while (cile.length < pocet) {
    let nej = null, dal = -1;
    for (let j = 0; j < 9; j++) {
      const cy = ker ? los() : los() * 2 - 1, u = los() * 6.283, c = Math.sqrt(1 - cy * cy), m = los() ** .4;
      const lalok = 1 + .13 * Math.sin(2 * u + f1 + cy) + .1 * Math.sin(5 * u + f2 + 2.4 * cy);
      const p = vektor(Math.cos(u) * c * m * lalok, cy * m * lalok, Math.sin(u) * c * m * lalok).multiply(pul).add(stred);
      if (p.y < dno + .25) continue;
      let d = 9;
      for (const q of cile) d = Math.min(d, q.distanceToSquared(p));
      if (d > dal) { dal = d; nej = p; }
    }
    if (nej) cile.push(nej);
  }

  // Strom s nejkratšími větvemi, který si zároveň hlídá délku cesty ke kmeni. Větev se
  // nerada vrací zpátky a z jednoho uzlu jich nevyrůstá celý trs.
  const u = vektor(), cena = (cil, q) => {
    const d = u.copy(cil).sub(q.p).length();
    return d * (1.55 - .55 * u.dot(q.smer) / (d || 1)) * (1 + .22 * Math.max(0, q.deti - 1)) * (q.sila && !q.deti ? .55 : 1) + VYVAZENI * q.cesta;
  };
  const nej = cile.map(c => { let k = 0, s = Infinity; for (let i = 0; i < zaklad; i++) { const w = cena(c, uzly[i]); if (w < s) { s = w; k = i; } } return [s, k]; });
  const ceka = new Set(cile.keys());
  while (ceka.size) {
    let i = -1;
    for (const j of ceka) if (i < 0 || nej[j][0] < nej[i][0]) i = j;
    ceka.delete(i);
    const predek = nej[i][1], q = uzly[predek], d = cile[i].distanceTo(q.p), smer = cile[i].clone().sub(q.p).divideScalar(d || 1);
    q.deti++;
    const k = uzel(cile[i], smer, predek, q.cesta + d);
    for (const j of ceka) { const w = cena(cile[j], uzly[k]); if (w < nej[j][0]) nej[j] = [w, k]; }
  }
  for (let i = uzly.length - 1; i >= zaklad; i--) { uzly[i].nese++; uzly[uzly[i].predek].nese += uzly[i].nese; }
  // Nejtěžší větev v uzlu je pokračováním té předchozí a tenčí se zvolna, ostatní z ní vyrůstají.
  for (let i = zaklad; i < uzly.length; i++) { const q = uzly[i], z = uzly[q.predek]; if (!z.hlavni || q.nese > uzly[z.hlavni].nese) z.hlavni = i; }
  for (let i = zaklad; i < uzly.length; i++) {
    const q = uzly[i], z = uzly[q.predek];
    q.sila = silaVetve(q.nese) * (ker ? .5 : 1);
    if (z.hlavni === i && z.sila) q.sila = Math.max(q.sila, z.sila * .72);
  }

  const body = [], normaly = [], odstiny = [], uv = [], index = [];
  const A = vektor(), N = vektor(), S = vektor(), n = vektor(), O = vektor(), Q = vektor(), W = vektor();
  const nahodny = p => p.set(los() - .5, los() - .5, los() - .5).multiplyScalar(2);
  function bod(p, nx, ny, nz, jas, a, b) {
    body.push(p.x, p.y, p.z);
    const l = Math.hypot(nx, ny, nz) || 1;
    normaly.push(nx / l, ny / l, nz / l);
    odstiny.push(kura.r * jas, kura.g * jas, kura.b * jas);
    uv.push(a, b);
  }
  function vetev(a, b, r0, r1) {
    A.copy(b).sub(a).normalize();
    N.set(0, 1, 0).addScaledVector(A, -A.y);
    if (N.lengthSq() < .01) N.set(1, 0, 0).addScaledVector(A, -A.x);
    N.normalize();
    S.crossVectors(A, N);
    const prvni = body.length / 3;
    for (let i = 0; i < 3; i++) {
      n.copy(N).multiplyScalar(Math.cos(i * 2.094)).addScaledVector(S, Math.sin(i * 2.094));
      bod(W.copy(a).addScaledVector(n, r0), n.x, n.y, n.z, .62, KURA[0] + .012 * (i - 1), KURA[1]);
      bod(W.copy(b).addScaledVector(n, r1), n.x, n.y, n.z, .7, KURA[0] + .012 * (i - 1), KURA[2]);
      const j = prvni + 2 * i, k = prvni + 2 * ((i + 1) % 3);
      index.push(j, j + 1, k, k, j + 1, k + 1);
    }
  }
  // Ploška s větvičkami: patu má v uzlu a rozvírá se ve směru větve.
  function vetvicky(p, smer, d, otoc) {
    A.copy(smer);
    N.set(Math.sin(otoc * 7.3), .35, Math.cos(otoc * 7.3)).addScaledVector(A, -N.dot(A)).normalize();
    S.crossVectors(A, N);
    N.multiplyScalar(Math.cos(otoc)).addScaledVector(S, Math.sin(otoc)).normalize();
    S.crossVectors(A, N);
    const prvni = body.length / 3, zrcadlo = los() < .5 ? -1 : 1, kde = los() < .5 ? .25 : .75;
    for (const j of [0, 1]) for (const i of [-1, 1]) {
      Q.copy(p).addScaledVector(A, 2 * d * j - .05 * d).addScaledVector(S, i * d * .94);
      bod(Q, O.x * .7 + N.x * .45 + S.x * i * .3, O.y * .7 + N.y * .45 + .25, O.z * .7 + N.z * .45 + S.z * i * .3, 1, kde + zrcadlo * i * .248, .502 + j * .496);
    }
    index.push(prvni, prvni + 1, prvni + 2, prvni + 2, prvni + 1, prvni + 3);
  }
  const stredVetve = vektor(), smer = vektor();
  for (let i = zaklad; i < uzly.length; i++) {
    const q = uzly[i], z = uzly[q.predek], d = q.p.distanceTo(z.p), r1 = q.sila, r0 = z.hlavni === i && z.sila ? z.sila : Math.min(r1 * 1.3, z.sila || Infinity);
    // Delší větev se cestou zvlní.
    if (d > .7) {
      nahodny(stredVetve).multiplyScalar(d * .07);
      stredVetve.y += d * .035;
      stredVetve.add(z.p).lerp(vektor().copy(q.p).add(nahodny(smer).multiplyScalar(d * .04)), .5).lerp(vektor().copy(z.p).lerp(q.p, .5), .15);
      vetev(z.p, stredVetve, r0, (r0 + r1) / 2);
      vetev(stredVetve, q.p, (r0 + r1) / 2, r1);
    } else vetev(z.p, q.p, r0, r1);
    O.copy(q.p).sub(stred).divide(pul);
    if (O.lengthSq() < 1e-6) O.set(0, 1, 0); else O.normalize();
    const plosek = q.deti ? q.nese > 9 ? 0 : 1 : 2, otoc = los() * 6.283;
    for (let k = 0; k < plosek; k++) {
      nahodny(smer).multiplyScalar(.42).addScaledVector(q.smer, q.deti ? .35 : .75).addScaledVector(O, .5);
      smer.y += vzhuru;
      smer.normalize();
      const d = delka * (.78 + .4 * los());
      smer.y = Math.max(smer.y, (dno - q.p.y) / (2 * d));
      vetvicky(q.p, smer.normalize(), d, otoc + k * (1.2 + .7 * los()));
    }
  }
  uprava?.(body);
  const geo = new T.BufferGeometry();
  for (const [jmeno, data, k] of [['position', body, 3], ['normal', normaly, 3], ['color', odstiny, 3], ['uv', uv, 2]]) geo.setAttribute(jmeno, new T.Float32BufferAttribute(data, k));
  geo.setIndex(index);
  return geo;
}
