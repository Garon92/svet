// Jednotky jsou metry. Zeměpisné body, rozměry a zdroje viz docs/planeta-pamatky.md.
// Worker připraví pouze polohu a podklad. Trojrozměrný model vznikne jednou pro celý výřez.
import { zMapy, omez, povrch, generator, meze, uvnitr } from './prostor.js?v=921a6654';

const stavby = [
  { id: 'eiffel', nazev: 'Eiffelova věž', bod: [2.294479, 48.858296], a: 62.5, b: 62.5, h: 330, uhel: .716,
    popis: 'Věž postavili pro světovou výstavu v Paříži v roce 1889. I s anténou měří 330 metrů. Kolik nohou ji podpírá?' },
  { id: 'pyramida', nazev: 'Chufuova pyramida', bod: [31.13422, 29.97915], a: 115.2, b: 115.2, h: 138, rady: 202,
    popis: 'Největší pyramida v Gíze je jediný ze sedmi divů starověkého světa, který stojí dodnes. Původně měřila přes 146 metrů.' },
  { id: 'pyramida', nazev: 'Rachefova pyramida', bod: [31.130972, 29.976], a: 107.6, b: 107.6, h: 136.5, rady: 196, obklad: true,
    popis: 'Stojí na vyšším místě než Chufuova pyramida. Vyletíš až k jejímu vrcholu? Ještě tam zbyl kus hladkého vápencového obložení.' },
  { id: 'pyramida', nazev: 'Menkaureova pyramida', bod: [31.128333, 29.9725], a: 52.3, b: 51.1, h: 61, rady: 86, zula: true,
    popis: 'Nejmenší ze tří velkých pyramid má dole žulové kameny. Dělníci je přivezli z Asuánu vzdáleného přes 800 kilometrů.' },
];

function kolem(stavba, okraj) {
  const { x, z, c, s, a, b } = stavba;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const u = i * (a + okraj), v = j * (b + okraj);
    return [x + c * u - s * v, z + s * u + c * v];
  });
}

export const obrysPamatky = m => kolem(m, 0);

function mistni({ x, z, c, s }, px, pz) {
  return [(px - x) * c + (pz - z) * s, (pz - z) * c - (px - x) * s];
}

// Shluky starověkých staveb podle OSM. Dlaždice slučují půdorysy ruin a domů
// stejné výšky. Podle polohy odhadneme podobu, nikoli účel jednotlivé stavby.
const giza = [
  // Západní pohřebiště
  [[31.1256,29.9832],[31.1279,29.9832],[31.1306,29.9815],[31.1331,29.9815],
    [31.1331,29.9778],[31.1261,29.9781]],
  // Východní pohřebiště, jižní řada a menší pyramidy
  [[31.1326,29.9780],[31.1353,29.9781],[31.1353,29.9800],[31.1383,29.9800],
    [31.1383,29.9765],[31.1326,29.9768]],
  // Centrální pohřebiště a okolí chrámů
  [[31.1321,29.9764],[31.1381,29.9757],[31.1381,29.9724],[31.1330,29.9723]],
  // Menkaureův komplex
  [[31.1268,29.9737],[31.1311,29.9730],[31.1311,29.9712],[31.1268,29.9712]],
];

function kamenneStavby(data) {
  const pole = giza.map(p => p.map(bod => zMapy(data.origin, bod)));
  for (const b of data.buildings) {
    const { x0, x1, z0, z1 } = meze(b.p);
    if (!pole.some(p => uvnitr(p, (x0 + x1) / 2, (z0 + z1) / 2))) continue;
    b.kamen = true;
    const rng = generator(b.id);
    b.h = b.h > 8 ? Math.min(7, b.h / 3) : 1 + 2.4 * rng();
  }
}

// Výšková mapa může obsahovat samotnou stavbu. Výšku terénu proto odečteme za jejími rohy.
export function upravPodklad(data) {
  const { size, step, heights, origin } = data;
  const stred = (size - 1) / 2, mez = stred * step;
  for (const popis of stavby) {
    if (Math.abs(origin[1] - popis.bod[1]) > .025) continue;
    const [x, z] = zMapy(origin, popis.bod);
    const { a, b, uhel = 0 } = popis;
    const r = Math.hypot(a, b) + 60;
    if (Math.abs(x) > mez + r || Math.abs(z) > mez + r) continue;
    const m = { ...popis, x, z, c: Math.cos(uhel), s: Math.sin(uhel) };
    const teren = povrch(data);
    const rohy = kolem(m, 10).map(([u, v]) => teren(u, v)).sort((a, b) => a - b);
    m.y = Math.max(.5, (rohy[1] + rohy[2]) / 2);
    (data.pamatky ||= []).push(m);
    (data.bezStromu ||= []).push(kolem(m, 6));
    // Odebrat i úlomky půdorysů rozdělených na hranici mapových dlaždic.
    data.buildings = data.buildings.filter(({ p }) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [px, pz] of p) {
        const [u, v] = mistni(m, px, pz);
        x0 = Math.min(x0, u); x1 = Math.max(x1, u);
        z0 = Math.min(z0, v); z1 = Math.max(z1, v);
      }
      return x0 > a + 1 || x1 < -a - 1 || z0 > b + 1 || z1 < -b - 1;
    });
    for (let j = Math.max(0, Math.ceil((z - r) / step) + stred); j < size && (j - stred) * step <= z + r; j++) {
      for (let i = Math.max(0, Math.ceil((x - r) / step) + stred); i < size && (i - stred) * step <= x + r; i++) {
        const [u, v] = mistni(m, (i - stred) * step, (j - stred) * step);
        const d = Math.max(Math.abs(u) - a, Math.abs(v) - b), k = i + size * j;
        if (d > 48 || (d > 12 && heights[k] <= 0)) continue;
        const t = omez((d - 12) / 36, 0, 1);
        heights[k] = m.y + (heights[k] - m.y) * t * t * (3 - 2 * t);
        if (data.cover && d < 5) data.cover[k] = m.id === 'eiffel' ? 50 : 60;
      }
    }
  }
  if (data.pamatky?.some(m => m.id === 'pyramida')) kamenneStavby(data);
}

const vrch = .038; // dnešní neúplné vrcholky
export function kolizePamatek(pamatky) {
  if (!pamatky?.length) return () => 0;
  return (x, z) => {
    for (const m of pamatky) {
      const [u, v] = mistni(m, x, z);
      if (m.id === 'eiffel') {
        // Pod oblouky lze procházet, na kamenné patky se dá přistát.
        if (Math.max(Math.abs(Math.abs(u) - 50), Math.abs(Math.abs(v) - 50)) <= 12.5) return m.y + 6;
      } else {
        const t = Math.min(1, (1 - Math.max(Math.abs(u) / m.a, Math.abs(v) / m.b)) / (1 - vrch));
        if (t > 0) return m.y + m.h * (m.obklad && t > Math.ceil(.8 * m.rady) / m.rady ? t : Math.ceil(t * m.rady) / m.rady);
      }
    }
    return 0;
  };
}

function vez(T) {
  const dily = [];
  const svisle = new T.Vector3(0, 1, 0), smer = new T.Vector3(), q = new T.Quaternion();
  const tmava = 0x563e33, ocel = 0x845d45, hrana = 0xac825b, zlata = 0xd8ae6d, sklo = 0x47616d;
  function kvadr(x, y, z, w, h, d, barva) {
    dily.push({ mat: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), barva });
  }
  function nosnik([x, y, z], [a, b, c], w, barva = ocel) {
    smer.set(a - x, b - y, c - z);
    const h = smer.length();
    q.setFromUnitVectors(svisle, smer.normalize());
    const mat = new T.Matrix4().makeRotationFromQuaternion(q);
    mat.scale(smer.set(w, h + w * .35, w)).setPosition((x + a) / 2, (y + b) / 2, (z + c) / 2);
    dily.push({ mat, barva });
  }
  // Vodorovné řezy jedné nohy – výška, odklon od osy, šířka příhrady.
  const noha = [[6, 50, 23], [14, 46, 22], [23, 42, 20], [32, 38, 18],
    [41, 34, 16], [49, 31, 15], [57, 28, 14], [68, 24, 13], [80, 20.5, 12],
    [92, 17.2, 10.6], [104, 14.3, 9.5], [115, 11.6, 8.6]];
  const zn = [-1, 1];
  function mriz(y, x, z, w) {
    return [[x-w/2,y,z-w/2], [x+w/2,y,z-w/2], [x+w/2,y,z+w/2], [x-w/2,y,z+w/2]];
  }
  function patro(a, b, tl, barva) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      nosnik(a[i], b[i], tl, barva);
      nosnik(a[i], a[j], tl * .55, tmava);
      nosnik(a[i], b[j], tl * .45);
      nosnik(a[j], b[i], tl * .45, hrana);
    }
  }
  for (const i of zn) for (const j of zn) {
    const x = 50 * i, z = 50 * j;
    kvadr(x, 2.4, z, 25, 5.2, 25, 0xb7aa93);
    kvadr(x, 5.5, z, 25, 1, 25, 0xdfd4bc);
    kvadr(x, 6.5, z, 23.8, 1, 23.8, tmava);
    let pred;
    for (const [y, r, w] of noha) {
      const rez = mriz(y, i * r, j * r, w);
      if (pred) patro(pred, rez, y < 58 ? 1.65 : 1.15, ocel);
      pred = rez;
    }
  }
  // Čtyři oblouky na nakloněných stranách věže a šikmé táhlo mezi žebry.
  for (const s of zn) for (const otoc of [false, true]) {
    const bod = (x, y) => otoc ? [s * (64.5 - .52 * y), y, x] : [x, y, s * (64.5 - .52 * y)];
    let a, b;
    for (let i = 0; i <= 28; i++) {
      const t = (i - 14) * .083, x = 39 * Math.sin(t), y = 1.5 + 39 * Math.cos(t);
      const u = bod(x, y), v = bod(42 * Math.sin(t), 1.5 + 42 * Math.cos(t));
      if (a) {
        nosnik(a, u, 1.25, tmava);
        nosnik(b, v, .85, hrana);
        nosnik(a, v, .4);
      }
      if (!(i % 2) && Math.abs(x) <= 29) nosnik(v, bod(x, 54), .58, ocel);
      a = u; b = v;
    }
  }
  // Zúžení nad druhou terasou, uprostřed výtahová šachta.
  const vrsek = [[115, 31.8], [130, 27], [145, 23], [160, 20], [175, 18], [190, 16],
    [205, 14.8], [220, 13.5], [235, 12.5], [250, 11.7], [263, 11], [276, 10.6]];
  for (let k = 1; k < vrsek.length; k++) {
    const [y, w] = vrsek[k], [v, b] = vrsek[k - 1];
    patro(mriz(v, 0, 0, b), mriz(y, 0, 0, w), .93, hrana);
  }
  kvadr(0, 195, 0, 3.5, 160, 3.5, tmava);
  // Terasy z prstenců se zábradlím, skleněné sály a průhledný střed prvního patra.
  for (const [y, w, hloubka] of [[57, 71, 15], [115, 38, 10], [276, 17, 7]]) {
    for (const s of zn) for (const otoc of [false, true]) {
      const okraj = w / 2;
      function pruh(t, v, r, delka, vyska, sirka, barva) {
        if (otoc) kvadr(r*s, y+v, t, sirka, vyska, delka, barva);
        else kvadr(t, y+v, r*s, delka, vyska, sirka, barva);
      }
      pruh(0, -2.4, okraj - hloubka/2, otoc ? w - 2*hloubka : w, 4.8, hloubka, tmava);
      pruh(0, -.2, okraj, w, .46, .52, zlata);
      pruh(0, -4.7, okraj, w, .5, .42, hrana);
      pruh(0, 1.3, okraj, w, .16, .16, zlata);
      pruh(0, 2.1, okraj - 4.5, w * .56, 4.2, 5, sklo);
      pruh(0, 4.3, okraj - 4.5, w * .6, .32, 5.7, hrana);
      const pocet = Math.round(w / 3.5);
      for (let i = 0; i < pocet; i++) {
        const x = (i + .5) * w/pocet - okraj;
        pruh(x, .66, okraj, .14, 1.3, .14, ocel);
        pruh(x, -2.4, okraj, .46, 4.1, .32, hrana);
        if (Math.abs(x) < w * .28) pruh(x, 2.1, okraj - 2, .22, 4.2, .25, zlata);
      }
    }
  }
  kvadr(0, 284, 0, 9, 10, 9, ocel);
  kvadr(0, 289, 0, 11, 1, 11, zlata);
  kvadr(0, 296, 0, 5, 14, 5, hrana);
  kvadr(0, 311, 0, 2, 20, 2, 0xd8cebc);
  kvadr(0, 325, 0, .85, 10, .85, 0xe9e3da);
  for (let y = 302; y < 321; y += 5) kvadr(0, y, 0, 3, 1.5, 3, 0x98422e);
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), dily.length);
  dily.forEach(({ mat, barva }, i) => { mesh.setMatrixAt(i, mat); mesh.setColorAt(i, new T.Color(barva)); });
  mesh.computeBoundingSphere();
  return mesh;
}

function pyramida(T, m) {
  const body = [], odstiny = [], spary = [], sklony = [], nahoda = generator(m.nazev);
  const sx = m.a * (1 - vrch) / m.h, sz = m.b * (1 - vrch) / m.h;
  const smery = [[0, sz, -1], [1, sx, 0], [0, sz, 1], [-1, sx, 0], [0, 1, 0]];
  function obvod(zmenseni, vyska) {
    const a = zmenseni * m.a, b = zmenseni * m.b;
    return [[-a, vyska, -b], [a, vyska, -b], [a, vyska, b], [-a, vyska, b]];
  }
  function plocha(a, b, c, d, barva, strana = 4) {
    for (const p of [a, b, c, a, c, d]) {
      body.push(...p);
      odstiny.push(barva.r, barva.g, barva.b);
      spary.push((p[0] + p[2]) * .55, p[1] * m.rady / m.h);
      sklony.push(...smery[strana]);
    }
  }
  function spoj(a, b, barva) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      plocha(a[i], b[i], b[j], a[j], barva, i);
    }
  }
  let spodek = obvod(1, -.2);
  for (let i = 0; i < m.rady; i++) {
    const t = i / m.rady, pristi = (i + 1) / m.rady;
    const vrsek = obvod(1 - pristi * (1 - vrch), pristi * m.h);
    if (m.obklad && t >= .8) spoj(spodek, vrsek, new T.Color(0xf8e3b8));
    else {
      const odstin = new T.Color(m.zula && t < .25 ? 0xb67757 : 0xe7be82).multiplyScalar(.87 + .2 * nahoda());
      const schod = obvod(1 - t * (1 - vrch), pristi * m.h);
      spoj(spodek, schod, odstin);
      spoj(schod, vrsek, odstin.multiplyScalar(1.05));
    }
    spodek = vrsek;
  }
  plocha(spodek[0], spodek[3], spodek[2], spodek[1], new T.Color(0xf4d8a6));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(spary, 2));
  g.setAttribute('sklon', new T.Float32BufferAttribute(sklony, 3));
  g.computeVertexNormals();
  // Z dálky se schody vejdou do jediného pixelu. Souvislé osvětlení stěny
  // zabrání blikání hran. Zblízka jsou vidět stupně i spáry jednotlivých kamenů.
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 kamen; attribute vec3 sklon;\n' + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float vzdalenost = length((modelViewMatrix * vec4(position, 1.)).xyz);
        objectNormal = mix(objectNormal, normalize(sklon), smoothstep(45., 260., vzdalenost));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n kamen = uv;');
    shader.fragmentShader = 'varying vec2 kamen;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float rada = floor(kamen.y - .0001);
      float kvadr = kamen.x + rada * .43;
      float odstin = fract(sin(dot(vec2(floor(kvadr), rada), vec2(12.9898, 78.233))) * 43758.54);
      float spara = 1. - smoothstep(.0, .04, abs(fract(kvadr + .5) - .5));
      diffuseColor.rgb *= mix(1., .89 + .2 * odstin - .23 * spara, smoothstep(.003, .014, gl_FragCoord.w));`);
  };
  material.customProgramCacheKey = () => 'pyramida';
  return new T.Mesh(g, material);
}

export function postavPamatky(T, scena, pamatky) {
  for (const m of pamatky || []) {
    const mesh = m.id === 'eiffel' ? vez(T) : pyramida(T, m);
    mesh.position.set(m.x, m.y, m.z);
    mesh.rotation.y = -(m.uhel || 0);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.objev = {
      id: m.id, nazev: m.nazev, popis: m.popis,
      puvod: 'Polohu známe z mapy. Tvar a barvy jsme podle skutečné památky vymodelovali pro hru.',
    };
    scena.add(mesh);
  }
}
