// Velká čínská zeď u Mu-tchien-jü. Osa hradby a věže pocházejí z OpenStreetMap,
// výšku ochozu dopočítáme z terénu. Model staví pamatky-modely.js.
import { zMapy, povrch, omez, meze } from './prostor.js?v=03e5d8b3';

// Souřadnice jsou v miliontinách stupně od věží průsmyku Čeng-kuan-tchaj.
const STRED = [116.565769, 40.430185];
const OSY = [
  [[-7832,11610],[-7660,11139],[-7446,10897],[-7023,10851],[-6815,10743],[-6219,10246],[-5632,10352],[-5541,10304],[-5301,9907],
    [-4342,8150],[-4490,7777],[-4421,7346],[-4331,7201],[-4060,7006],[-3706,6528],[-3786,6080],[-3733,5748],[-3852,5578],
    [-3804,5207],[-3665,5074],[-2285,4214],[-2221,3998],[-1581,2984],[-1720,2790],[-1868,2351],[-1804,2105],[-1390,1660],
    [-1235,1323],[-1263,718],[-616,442],[149,-117],[146,-315],[210,-416],[658,-864],[854,-942],[1315,-947],[1698,-1109],
    [1945,-1140],[2967,-1038],[3625,-900],[4423,-603],[4613,-467],[4714,-224],[4930,7],[5282,242],[5495,693],[5793,1014],
    [6017,1132],[6428,1192],[6797,1431],[6865,1542],[6964,2310],[7335,2505],[7881,3059],[8049,3475],[8264,3698],[9199,4158],
    [9193,4862],[9532,5345],[10155,5640],[10961,5777],[11636,6386],[12558,6711],[12575,6786],[12305,7094],[12249,7323],[12581,7498]],
  [[12895,8425],[13199,8841],[13642,9279],[14066,9559],[14212,9541],[14430,9416],[14709,9454],[14902,9561],[15720,9514],
    [17107,10098],[17743,10316],[18070,10373],[18362,10576]],
  // Jižní větev od rohové věže
  [[2409,-1111],[2226,-1619],[2000,-1891],[1859,-1972],[1802,-2075],[1784,-2333],[1807,-2452],[1736,-2774],[1661,-2845],
    [1432,-2987],[1431,-3016],[1289,-3172],[476,-3626],[390,-3722],[279,-3934],[570,-4098],[676,-4311],[790,-4452],[954,-4550],
    [1157,-4615],[1202,-4647],[1351,-4824],[1431,-4998],[1490,-5251],[1527,-5305],[1648,-5370],[1816,-5535],[1900,-5653],
    [1952,-5783],[2022,-5836],[2194,-5833],[2298,-5870],[2433,-5864],[2575,-5993],[2614,-6125],[2533,-6361],[2606,-6582],
    [2861,-7127],[3029,-7379]],
];
const VEZE = [[-7774,11553],[-6628,10614],[-5630,10349],[-4954,9268],[-4337,8140],[-3156,6473],[-3741,5921],[-3279,4836],[-2283,4194],
  [-1607,2915],[-1237,1313],[-711,486],[0,0],[391,-598],[1205,-938],[2407,-1113],[4172,-703],[6937,1929],[7881,3059],[9153,4126],
  [9590,5379],[11786,6463],[15024,9559],[16569,9887],[285,-3939],[2637,-6183],[3029,-7379]];

const KROK = 4, VYSKA = 6.2, BOK = 3.5;

// Ostré rohy osy dvakrát seřízneme a rozdělíme ji na stejně dlouhé díly.
function rozdel(body) {
  for (let k = 0; k < 2; k++) body = body.flatMap((p, i) => {
    const q = body[i + 1];
    if (!q) return [p];
    const dil = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return i ? [dil(.25), dil(.75)] : [p, dil(.75)];
  });
  const ven = [body[0]];
  let zbyva = KROK;
  for (let i = 1; i < body.length; i++) {
    const [x, z] = body[i - 1], dx = body[i][0] - x, dz = body[i][1] - z, l = Math.hypot(dx, dz);
    let d = zbyva;
    for (; d <= l; d += KROK) ven.push([x + dx * d / l, z + dz * d / l]);
    zbyva = d - l;
  }
  return ven;
}

function vyhlad(v, r) {
  return v.map((_, i) => {
    let s = 0, w = 0;
    for (let j = Math.max(0, i - r); j <= Math.min(v.length - 1, i + r); j++) { const k = r + 1 - Math.abs(i - j); s += v[j] * k; w += k; }
    return s / w;
  });
}

export function pripravZed(data) {
  const { origin, size, step } = data;
  if (Math.abs(origin[1] - STRED[1]) > .03 || Math.abs(origin[0] - STRED[0]) > .04) return;
  const mez = (size - 1) / 2 * step + 12, teren = povrch(data), uvnitrVyrezu = ([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < mez;
  const bod = ([a, b]) => zMapy(origin, [STRED[0] + a * 1e-6, STRED[1] + b * 1e-6]);
  const stredy = VEZE.map(bod), useky = [], veze = [];
  for (const osa of OSY) {
    const body = rozdel(osa.map(bod)), N = body.length;
    const smer = body.map((_, i) => {
      const p = body[Math.max(0, i - 1)], q = body[Math.min(N - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    });
    // Zem po obou stranách hradby, vlevo a vpravo od směru osy
    const paty = body.map(([x, z], i) => [1, -1].map(k => teren(x + smer[i][1] * BOK * k, z - smer[i][0] * BOK * k)));
    const zem = body.map(([x, z], i) => Math.max(teren(x, z), ...paty[i]));
    let ochoz = vyhlad(vyhlad(zem, 3), 3).map((h, i) => Math.max(h + VYSKA, zem[i] + 4.2));
    ochoz = vyhlad(ochoz, 2);
    // Věž potřebuje rovnou podlahu, ochoz k ní proto plynule doběhne.
    stredy.forEach(([x, z], n) => {
      let k = -1, nej = 14;
      body.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < nej) { nej = d; k = i; } });
      if (k < 0 || veze.some(v => Math.hypot(v[0] - body[k][0], v[2] - body[k][1]) < 14)) return;
      const y = ochoz[k];
      for (let i = Math.max(0, k - 5); i <= Math.min(N - 1, k + 5); i++) {
        const t = omez((Math.abs(i - k) * KROK - 6) / 12, 0, 1);
        ochoz[i] = y + (ochoz[i] - y) * t * t * (3 - 2 * t);
      }
      const [vx, vz] = body[k];
      const dno = Math.min(...[[-6, -6], [6, -6], [6, 6], [-6, 6]].map(([a, b]) => teren(vx + a, vz + b)));
      if (uvnitrVyrezu(body[k])) veze.push([vx, y, vz, Math.atan2(...smer[k]), dno, n % 3 === 1]);
    });
    let usek;
    body.forEach((p, i) => {
      if (!uvnitrVyrezu(p)) { usek = null; return; }
      if (!usek) useky.push(usek = []);
      usek.push([p[0], ochoz[i], p[1], ...paty[i]]);
    });
  }
  const platne = useky.filter(u => u.length > 2);
  if (!platne.length) return;
  // Kolem hradby je vykácený pás, aby z ní bylo vidět do kraje.
  for (const u of platne) for (let i = 0; i < u.length - 1; i += 10) {
    const p = u[i], q = u[Math.min(u.length - 1, i + 11)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
    const a = (q[2] - p[2]) / l * 13, b = (q[0] - p[0]) / l * 13;
    const pas = [[p[0] + a, p[2] - b], [q[0] + a, q[2] - b], [q[0] - a, q[2] + b], [p[0] - a, p[2] + b]];
    (data.bezStromu ||= []).push(pas);
    (data.bezPlotu ||= []).push(pas);
  }
  const uZdi = (x, z, r) => platne.some(u => u.some(p => Math.hypot(p[0] - x, p[2] - z) < r));
  // Mapa vede kusy hradby i věže také jako budovy, na modelu by stály domy.
  data.buildings = data.buildings.filter(({ p }) => {
    const { x0, x1, z0, z1 } = meze(p);
    return !uZdi((x0 + x1) / 2, (z0 + z1) / 2, 9) && !p.some(([x, z]) => uZdi(x, z, 6));
  });
  // Cestu po ochozu má mapa také, pod hradbou by nedávala smysl.
  data.roads = data.roads.flatMap(cesta => {
    const kusy = [];
    let kus;
    for (const b of cesta.p) if (uZdi(b[0], b[1], 7)) kus = null; else { if (!kus) kusy.push(kus = []); kus.push(b); }
    return kusy.length === 1 && kusy[0].length === cesta.p.length ? [cesta] : kusy.filter(k => k.length > 1).map(p => ({ ...cesta, p }));
  });
  return { id: 'velkaZed', model: 'velkaZed', nazev: 'Velká čínská zeď', x: 0, y: 0, z: 0, c: 1, s: 0, a: mez, b: mez, h: VYSKA, useky: platne, veze,
    popis: 'Hradba se vine po hřebenech hor. Vojáci si z věží dávali znamení, ve dne kouřem a v noci ohněm.' };
}

// Kdo dopadne poblíž hradby, začne na ochozu a dívá se tam, kudy se vine nejhezčí kus.
export function startNaZdi(zed, [px, pz], teren) {
  let nej;
  for (const u of zed?.useky || []) for (let i = 0; i < u.length; i++) {
    const [x, y, z] = u[i], d = Math.hypot(x - px, z - pz);
    if (d > 90 || zed.veze.some(v => Math.hypot(v[0] - x, v[2] - z) < 13)) continue;
    for (const kam of [1, -1]) {
      const cil = u[i + 8 * kam], zady = u[i - kam];
      // Kamera stojí za zády, ochoz proto za hráčem nesmí stoupat.
      if (!cil || !zady || zady[1] > y + .9) continue;
      const smer = Math.atan2(cil[0] - x, z - cil[2]), oci = y + 1.6;
      let videt = 0, sklon = 0, uhly = 0;
      for (let j = 10; j < 150; j += 2) {
        const b = u[i + j * kam];
        if (!b) break;
        const dx = b[0] - x, dz = b[2] - z, r = Math.hypot(dx, dz), a = Math.atan2(Math.sin(Math.atan2(dx, -dz) - smer), Math.cos(Math.atan2(dx, -dz) - smer));
        if (Math.abs(a) > .6) continue;
        let volno = true;
        for (let q = 12; q < r - 8 && volno; q += 12) volno = teren(x + dx * q / r, z + dz * q / r) < oci + (b[1] + 1 - oci) * q / r;
        if (volno) { videt++; sklon += Math.atan2(b[1] - oci, r); uhly += a; }
      }
      const skore = videt - d * .06;
      if (!nej || skore > nej.skore) nej = { skore, x, y, z, smer: smer + (videt ? .35 * uhly / videt : 0), sklon: omez(videt ? .7 * sklon / videt : 0, -.16, .12) };
    }
  }
  if (!nej) return;
  const { skore, ...start } = nej;
  return start;
}
