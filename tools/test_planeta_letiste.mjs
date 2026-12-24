// Letiště: dráhy a jejich značení, beton a tráva podle snímku, rovný povrch, haly, hangáry a věže.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { ASFALT, BETON } from '../assets/planeta/dlazba.js';
import { SEKANA } from '../assets/planeta/puda.js';
import { sitStrech } from '../assets/planeta/chybejici-domy.js';
import { najdiLetadla, vypln } from '../assets/planeta/letadla-snimek.js';
import { cekaciMista, kresliLetiste, odstinDrahy, rozlozLetiste, BARVA, POVRCH_DRAHY } from '../assets/planeta/letiste-kresba.js';
import {
  DRAHA, LETOVA, PLOCHA, POJEZD, STOJANKA, TRAVNIK, bezPorostu, cislaDrahy, druhPlochy, druhyBunek, jeZpevnena, oznacLetiste,
  pokryjLetiste, popisDrahy, pridejLetiste, pripravLetiste, ridiciVez, spojDrahy, srovnejLetiste, tahy, zapisLetiste, znackyDrah, zpevniMapu,
} from '../assets/planeta/letiste.js';

const N = 1024, KROK = 1.5, SEDY = [128, 129, 127], TRAVA = [92, 112, 62], BILA = [236, 236, 232];
const obdelnik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const uvnitr = (x, z, [x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1;
const blizko = (a, b, mez, text) => assert(Math.abs(a - b) <= mez, `${text || ''} ${a} není ${b} ± ${mez}`);
// Snímek, na kterém určí barvu místa funkce.
function snimek(barva) {
  const rgba = new Uint8ClampedArray(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = barva((i + .5 - N / 2) * KROK, (j + .5 - N / 2) * KROK), o = 4 * (j * N + i);
    rgba[o] = c[0]; rgba[o + 1] = c[1]; rgba[o + 2] = c[2]; rgba[o + 3] = 255;
  }
  return { rgba, n: N, krok: KROK, dx: 0, dz: 0 };
}
const areal = obdelnik(-1000, -500, 1000, 500);
function data({ drahy = [], pojezdy = [], plochy = [], brany = [], heliporty = [], domy = [], cesty = [], pokryv = 30, obraz = null, vyska = () => 300 } = {}) {
  const size = 321, step = 8, heights = new Float32Array(size * size);
  for (let k = 0; k < heights.length; k++) heights[k] = vyska((k % size - 160) * step, (Math.floor(k / size) - 160) * step);
  return {
    size, step, heights, cover: new Uint8Array(size * size).fill(pokryv), uziti: new Uint8Array(size * size), buildings: domy, roads: cesty,
    letiste: { drahy, pojezdy, plochy: [{ druh: 'aerodrome', ref: '', p: areal, diry: [] }, ...plochy], brany, heliporty }, orto: obraz && { obraz },
  };
}
const osa = { ref: '09/27', p: [[-1000, 0], [1000, 0]] };
const popsana = (d, w = 45) => ({ ref: d.ref, a: d.p[0], b: d.p[1], w, povrch: 'zpevneny', A: { cislo: '09', prah: 0 }, B: { cislo: '27', prah: 0 } });

test('Dlaždice mapy dá dráhy, plochy a brány oříznuté na svou část výřezu', () => {
  const g = (type, properties, ...casti) => ({ type, properties, loadGeometry: () => casti.map(p => p.map(([x, y]) => ({ x, y }))) });
  const f = [g(2, { class: 'runway', ref: '09/27' }, [[-50, 100], [4000, 100]]), g(2, { class: 'taxiway', ref: 'A' }, [[10, 10], [60, 10]]), g(1, { class: 'gate', ref: 'C4' }, [[20, 30]]),
    g(1, { class: 'gate', ref: 'Z' }, [[3000, 30]]), g(3, { class: 'apron' }, [[0, 0], [50, 0], [50, 50], [0, 50], [0, 0]]), g(2, { class: 'jina' }, [[0, 0], [9, 9]])];
  const cil = zapisLetiste({ length: f.length, extent: 4096, feature: k => f[k] }, p => [p.x, p.y], [0, 0, 1000, 1000]);
  assert.deepEqual(cil.drahy, [{ ref: '09/27', p: [[0, 100], [1000, 100]] }]);
  assert.equal(cil.pojezdy.length, 1);
  assert.deepEqual(cil.brany, [{ ref: 'C4', x: 20, z: 30 }]);
  assert.equal(cil.plochy[0].druh, 'apron');
  const d = {};
  pridejLetiste(d, cil); pridejLetiste(d, cil);
  assert.equal(d.letiste.drahy.length, 2);
  assert.equal(zapisLetiste(null).drahy.length, 0);
});

test('Rozříznutá dráha se spojí, křížící ani souběžná se k ní nepřidá', () => {
  const kusy = [{ ref: '09/27', p: [[0, 0], [500, 0]] }, { ref: '09/27', p: [[1200, 1], [500, 0]] }, { ref: '', p: [[1200, 1], [1500, 1]] },
    { ref: '18/36', p: [[600, -400], [600, 400]] }, { ref: '09R/27L', p: [[0, 60], [900, 60]] }, { ref: '09/27', p: [[2200, 0], [2230, 0]] },
    { ref: '', p: [[0, 30], [900, 30]] }];
  const drahy = spojDrahy(kusy).map(d => [d.ref, Math.round(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]))]).sort();
  assert.deepEqual(drahy, [['', 900], ['09/27', 1500], ['09R/27L', 900], ['18/36', 800]]);
});

test('Číslo prahu odpovídá kurzu, i když mapa dráhu kreslí obráceně', () => {
  assert.deepEqual(cislaDrahy({ ref: '09/27', a: [0, 0], b: [900, 0] }), ['09', '27']);
  assert.deepEqual(cislaDrahy({ ref: '09/27', a: [900, 0], b: [0, 0] }), ['27', '09']);
  assert.deepEqual(cislaDrahy({ ref: '6L-24R', a: [0, 0], b: [500, -300] }), ['06L', '24R']);
  assert.deepEqual(cislaDrahy({ ref: 'H1', a: [0, 0], b: [500, 0] }), ['', '']);
});

test('Šířka, posunutá osa a práh dráhy se přečtou ze snímku', () => {
  // Skutečná osa leží dva metry jižně od čáry v mapě, práh je 200 metrů za začátkem.
  const pruh = o => Math.abs(o) > 1.5 && Math.abs(o) < 19 && Math.floor((Math.abs(o) - 1.8) / 1.8) % 2 === 0;
  const obraz = snimek((x, z) => { const o = z - 2, t = x + 700;
    if (x < -700 || Math.abs(o) > 27) return TRAVA;
    return Math.abs(Math.abs(o) - 22) < .8 || t > 206 && t < 236 && pruh(o) ? BILA : SEDY; });
  const kratka = { ref: '09/27', p: [[-700, 0], [900, 0]] }, d = data({ drahy: [kratka], obraz, pokryv: 50 }), r = popisDrahy({ ref: '09/27', a: kratka.p[0], b: kratka.p[1] }, d, obraz);
  assert.equal(r.w, 45);
  assert(r.zeSnimku);
  blizko(r.a[1], 2, 1.6, 'posun osy');
  blizko(r.A.prah, 203, 9, 'posunutý práh');
  assert.equal(r.B.prah, 0);
  assert.equal(r.povrch, 'zpevneny');
  const louka = popisDrahy({ ref: '09/27', a: [-300, 0], b: [300, 0] }, data({ obraz: snimek(() => TRAVA) }), null);
  assert.equal(louka.povrch, 'trava');
  assert(louka.w <= 40);
  // Konec na hranici výřezu není konec dráhy.
  assert.equal(popisDrahy({ ref: '09/27', a: [-1280, 0], b: [300, 0] }, d, null).A, null);
});

test('Beton mimo plochy v mapě pozná hra podle barvy, stín a dům převezme od okolí', () => {
  const beton = [-400, 100, 0, 400], suchy = [100, 200, 300, 400], hala = [-250, 200, -150, 300], stin = [-150, 200, -120, 300];
  const barva = (x, z) => uvnitr(x, z, stin) ? [40, 44, 52] : uvnitr(x, z, hala) ? [150, 60, 50] : uvnitr(x, z, beton) ? SEDY : uvnitr(x, z, suchy) || uvnitr(x, z, [-60, 340, -20, 380]) ? [120, 118, 109] : Math.abs(z) < 32 ? SEDY : TRAVA;
  const d = data({ drahy: [osa], obraz: snimek(barva), domy: [{ p: obdelnik(...hala) }] });
  const zastaveno = (x, z) => { d.cover[Math.round(x / 8) + 160 + 321 * (Math.round(z / 8) + 160)] = 50; };
  for (let x = -400; x <= 0; x += 8) for (let z = 100; z <= 400; z += 8) zastaveno(x, z);
  for (let x = -1000; x <= 1000; x += 8) for (let z = -24; z <= 24; z += 8) zastaveno(x, z);
  const l = pripravLetiste(d);
  assert(l.velke);
  assert.equal(druhPlochy(l, -350, 150), STOJANKA);
  assert.equal(druhPlochy(l, -200, 250), STOJANKA, 'pod halou');
  assert.equal(druhPlochy(l, -135, 250), STOJANKA, 've stínu haly');
  assert.equal(druhPlochy(l, -500, 300), TRAVNIK);
  // Suchá tráva je skoro bez barvy, družice ji ale za beton nepovažuje.
  assert.equal(druhPlochy(l, 200, 300), TRAVNIK, 'suchá tráva');
  assert.equal(druhPlochy(l, -40, 360), STOJANKA, 'stejná barva v zástavbě');
  assert.equal(druhPlochy(l, 0, 0), DRAHA);
  assert.equal(l.drahy[0].okraj, 7.5);
  assert.equal(druhPlochy(l, 0, 28), DRAHA, 'zpevněná krajnice');
  assert.equal(druhPlochy(l, 0, 700), 0, 'mimo letiště');
  // Bez šedých pruhů vedle dráhy krajnice není.
  const uzka = pripravLetiste(data({ drahy: [osa], pokryv: 60, obraz: snimek((x, z) => Math.abs(z) < 22 ? SEDY : TRAVA) }));
  assert.equal(uzka.drahy[0].w, 45);
  assert.equal(uzka.drahy[0].okraj, 1);
});

test('Malé letiště v savaně nemá beton, letiště s šedou plochou ano', () => {
  const stani = { druh: 'apron', ref: '', p: obdelnik(-60, 40, 60, 120), diry: [] }, kratka = { ref: '', p: [[-300, 0], [300, 0]] };
  const hlina = pripravLetiste(data({ drahy: [kratka], plochy: [stani], pokryv: 60, obraz: snimek(() => [178, 140, 98]) }));
  assert.equal(hlina.drahy[0].povrch, 'hlina');
  assert.equal(druhPlochy(hlina, 0, 80), LETOVA);
  assert(!jeZpevnena(druhPlochy(hlina, 0, 0)));
  const asfalt = pripravLetiste(data({ drahy: [kratka], plochy: [stani], pokryv: 50, obraz: snimek(() => SEDY) }));
  assert.equal(druhPlochy(asfalt, 0, 80), STOJANKA);
  // Heliport na střeše nemocnice žádnou plochu nedostane, prázdné letiště zmizí.
  const strecha = data({ heliporty: [{ ref: '', x: 5, z: 5 }] });
  assert.equal(pripravLetiste(strecha).rastr, undefined);
  const nic = data();
  assert.equal(pripravLetiste(nic), undefined);
  assert.equal(nic.letiste, undefined);
});

const rovne = () => { const d = data({ drahy: [osa], pojezdy: [{ ref: 'A', p: [[-300, 0], [-300, 300]] }], plochy: [{ druh: 'apron', ref: '', p: obdelnik(-400, 200, 900, 400), diry: [] }, { druh: 'apron', ref: '', p: obdelnik(560, -400, 900, -300), diry: [] }], pokryv: 60 }); pripravLetiste(d); return d; };

test('Boule z družicového výškopisu zmizí, sklon dráhy zůstane', () => {
  const d = data({ drahy: [osa], pokryv: 60, vyska: (x, z) => 300 + .05 * x + (Math.abs(x - 200) < 12 && Math.abs(z) < 12 ? 6 : 0) });
  pripravLetiste(d);
  const h = (x, z) => d.heights[Math.round(x / 8) + 160 + 321 * (Math.round(z / 8) + 160)];
  assert.equal(h(200, 0), 316);
  assert(srovnejLetiste(d) > 5);
  blizko(h(200, 0), 310, 1, 'boule');
  blizko(h(-400, 0), 280, .1, 'sklon');
  blizko(h(992, 0), 349.6, .3, 'sklon na konci dráhy');
  blizko(h(0, 400), 300, 1e-4, 'daleko od dráhy');
});

test('Hladina vedle letiště zůstane, dráhy hydroplánů se nedláždí', () => {
  // Na sever od dráhy leží jezero, na něm hydroplány přistávají. Letiště je jednou nad ním, jednou v polderu pod hrází.
  const jezero = [-600, -304, 600, -64], hladina = 292, mokro = k => uvnitr((k % 321 - 160) * 8, (Math.floor(k / 321) - 160) * 8, jezero);
  for (const pole of [300, 285]) {
    const d = data({ drahy: [osa, { ref: '08W/26W', p: [[-560, -200], [560, -200]] }], pojezdy: [{ ref: '', p: [[-500, -200], [-500, -120]] }], pokryv: 60, vyska: (x, z) => uvnitr(x, z, jezero) ? hladina - 3 : z > -48 ? pole : 293 });
    d.hloubky = Float32Array.from(d.heights, (h, k) => mokro(k) ? 3 : -.55);
    const body = [...d.heights.keys()], dno = body.filter(mokro), breh = body.filter(k => !mokro(k) && [-1, 1, 321, -321, 320, -320].some(o => mokro(k + o)));
    for (const k of dno) d.cover[k] = 80;
    for (const k of breh) d.hloubky[k] = hladina - d.heights[k];
    const l = pripravLetiste(d), puvodni = d.heights.slice();
    assert.deepEqual([l.drahy.length, l.pojezdy.length], [1, 0]);
    assert.equal(druhPlochy(l, 0, -200), 0);
    srovnejLetiste(d);
    assert(breh.some(k => Math.abs(d.heights[k] - puvodni[k]) > .5), 'břeh se má srovnat');
    assert(dno.every(k => d.heights[k] === hladina - 3 && d.hloubky[k] === 3), 'dno');
    assert(breh.every(k => Math.abs(d.heights[k] + d.hloubky[k] - hladina) < 1e-3 && d.heights[k] > hladina), 'břeh');
    const kod = new Uint8Array(321 * 321).fill(80);
    pokryjLetiste(d, kod);
    assert(kod.every(k => k === 80), 'voda zůstane vodou');
  }
});

test('Povrch letiště má v mapě kódů, na podrobné mapě i za jejím okrajem správný materiál', () => {
  const d = rovne(), kod = new Uint8Array(321 * 321).fill(40), k = (x, z) => Math.round(x / 8) + 160 + 321 * (Math.round(z / 8) + 160);
  kod[k(600, -200)] = 10; kod[k(-704, -304)] = 80;
  pokryjLetiste(d, kod);
  assert.equal(kod[k(0, 0)], PLOCHA);
  assert.equal(kod[k(0, 304)], PLOCHA);
  assert.equal(kod[k(600, -200)], 30, 'les uprostřed letiště');
  assert.equal(d.uziti[k(600, -200)], SEKANA);
  assert.equal(kod[k(-704, -304)], 80, 'voda');
  assert.equal(kod[k(0, 1000)], 40, 'pole za plotem');
  const roste = bezPorostu(d.letiste);
  assert(roste(0, 0) && roste(0, 48) && !roste(600, -200) && !roste(0, 1000));
  const mapa = zpevniMapu(new Uint8Array(2 * 512 * 512).fill(200), d.letiste), m = (x, z) => 2 * (Math.round((x + 511) / 2) + 512 * Math.round((z + 511) / 2));
  assert.equal(mapa[m(0, 0) + 1], ASFALT);
  assert.equal(mapa[m(0, 300) + 1], BETON);
  assert.equal(mapa[m(0, 300)], 0);
  assert.equal(mapa[m(0, -200)], 200, 'trávník se nemění');
  // Krajní bunka se opakuje ven, na východ pokračuje dráha i stojánka.
  assert.deepEqual([mapa[m(511, 1) + 1], mapa[m(511, 300) + 1]], [ASFALT, BETON]);
  assert.deepEqual([...mapa.subarray(m(511, -351), m(511, -351) + 2)], [200, BETON], 'stojánka začíná až za okrajem');
  assert.equal(druhyBunek(d)[k(0, 0)], DRAHA);
  assert.equal(druhyBunek({ letiste: { heliporty: [] }, size: 3, step: 8 }), null);
});

test('Dráha má pruhy podle šířky, čísla čitelná při přistání a americká bez nuly', () => {
  const d = popsana(osa), x = q => q.p.map(b => b[0] + 1000), vRade = (znacky, od, po) => znacky.filter(q => Math.min(...x(q)) > od - .1 && Math.max(...x(q)) < po + .1);
  const pruhu = w => vRade(znackyDrah({ drahy: [{ ...d, w }] }), 6, 36).filter(q => Math.max(...x(q)) - Math.min(...x(q)) > 29).length;
  assert.deepEqual([18, 23, 30, 45, 60].map(pruhu), [4, 6, 8, 12, 16]);
  // Nula na začátku se v Americe nepíše a číslo tam leží za delšími pruhy.
  assert.equal(vRade(znackyDrah({ drahy: [d] }, false), 48, 66).length, tahy('09', 18).length);
  assert.equal(vRade(znackyDrah({ drahy: [d] }, true), 64, 82).length, tahy('9', 18).length);
  // Písmeno čte pilot, který přilétá od západu: svislý tah L má po levé, tedy severní straně.
  const pismeno = vRade(znackyDrah({ drahy: [{ ...d, A: { cislo: '09L', prah: 0 } }] }), 47, 68), delka = q => Math.max(...x(q)) - Math.min(...x(q)), svisly = pismeno.sort((a, b) => delka(b) - delka(a))[0];
  assert.equal(pismeno.length, 2);
  blizko(delka(svisly), 18, 1, 'výška písmene');
  assert(svisly.p.every(b => b[1] < 0));
  assert.equal(tahy(' ', 9).length, 0);
  assert.equal(znackyDrah({ drahy: [{ ...d, povrch: 'trava' }] }).length, 0);
});

test('Účel staveb na letišti nezávisí na pořadí v mapě', () => {
  const dum = (id, x0, z0, x1, z1, navic) => ({ id, p: obdelnik(x0, z0, x1, z1), h: 5, ...navic });
  const stavby = () => [dum('kridlo', 102, 420, 200, 470), dum('dalsi', 204, 420, 300, 470), dum('hala', 0, 420, 100, 470), dum('hangar', -380, 420, -300, 470), dum('letadlo', -200, 260, -170, 280, { vida: true }),
    dum('most', 40, 408, 46, 419), dum('bouda', -500, 430, -490, 440), dum('byt', 0, 900, 40, 940, { typ: 'apartments' }), dum('kancl', 130, 480, 160, 510, { h: 24 })];
  const vysledek = obrat => {
    const d = data({ drahy: [osa], plochy: [{ druh: 'apron', ref: '', p: obdelnik(-520, 200, 400, 419), diry: [] }], brany: [10, 30, 50, 70].map(x => ({ ref: 'A', x, z: 417 })), domy: obrat ? stavby().reverse() : stavby(),
      cesty: [{ p: [[-300, 300], [300, 300]] }, { p: [[0, 900], [400, 900]] }, { p: [[-300, 300], [300, 300]], tunel: true }] });
    pripravLetiste(d);
    const pocty = oznacLetiste(d);
    assert.deepEqual(d.roads.map(t => !!t.bezPesich), [true, false, false]);
    assert(d.buildings.every(b => !('hala' in b)));
    return [Object.fromEntries(d.buildings.map(b => [b.id, b.typ || '']).sort()), pocty, d.buildings];
  };
  const [typy, pocty, domy] = vysledek(false);
  assert.deepEqual(typy, { bouda: 'industrial', byt: 'apartments', dalsi: 'terminal', hala: 'terminal', hangar: 'hangar', kancl: 'office', kridlo: 'terminal' });
  assert.deepEqual(vysledek(true)[0], typy);
  assert.equal(pocty.omyly, 1);
  const podle = id => domy.find(b => b.id === id);
  assert(podle('hala').h >= 10 && podle('hangar').h > 9 && podle('kancl').h === 24);
  assert(!podle('hala').odhadUcelu && podle('kridlo').odhadUcelu, 'odhad se přizná');
});

test('Řídicí věž dostane štíhlý dřík, širší prosklenou kabinu a stejnou celkovou výšku', () => {
  const [drik, ...dily] = ridiciVez({ id: 'v', p: obdelnik(-5, -5, 5, 5), h: 40, typ: 'control_tower', letiste: true }), sirka = b => Math.max(...b.p.map(p => p[0])) - Math.min(...b.p.map(p => p[0]));
  const kabina = dily.find(b => b.kabina), strecha = dily.find(b => b.id === 'v/strecha');
  assert.equal(strecha.h, 40);
  assert(sirka(kabina) > 1.4 * sirka(drik), 'kabina přečnívá');
  assert(kabina.spodek > .8 * 40 && kabina.h - kabina.spodek > 2.4);
  assert(dily.every(b => b.rodic === 'v' && b.spodek >= drik.h - .01));
  // Nízká budova s řídicím sálem ani věž rozdělená v mapě se nepřestavuje.
  assert.equal(ridiciVez({ id: 'n', p: obdelnik(0, 0, 9, 9), h: 9 }).length, 1);
  const dil = ridiciVez({ id: 'd', p: obdelnik(0, 0, 9, 9), h: 40, spodek: 35, rodic: 'x' });
  assert(dil.length === 1 && dil[0].kabina);
});

test('Kresba dráhy leží na zemi, míří nahoru a u pojezdu čeká čára i cedule', () => {
  const d = rovne(), l = d.letiste, dily = new Map(), dil = (x, z) => { const k = Math.floor(x / 256) + '/' + Math.floor(z / 256); if (!dily.has(k)) dily.set(k, {}); return dily.get(k); };
  l.drahy = [{ ...popsana(osa), okraj: 7.5 }];
  const cekani = cekaciMista(l);
  assert.equal(cekani.length, 1);
  blizko(cekani[0].z, 90, .1, 'odstup čáry');
  assert.equal(cekani[0].text, '09-27');
  assert(cekani[0].dz < 0, 'míří k dráze');
  const { svetla } = rozlozLetiste(l, dil, { teren: () => 5, strecha: () => 0 });
  assert.deepEqual([...new Set(svetla.map(s => s[2]))].sort(), [0, 1, 2, 3]);
  const vse = [...dily.values()].map(q => q.letiste).filter(Boolean);
  assert(vse.some(q => q.cedule.some(c => c.text === '09-27')) && vse.some(q => q.rukavy.length));
  // Krajnice sahá sedm a půl metru za okraj dráhy.
  blizko(Math.max(...vse.flatMap(q => q.povrch.flatMap(({ p }) => p.map(b => Math.abs(b[1]))))), 30, .01, 'krajnice');
  const body = [];
  for (const q of vse) kresliLetiste(q, false, { bod: (x, y, z, c, kod) => body.push([x, y, z, kod]), pocet: () => body.length, barva: c => c, teren: (x, z) => 5 + .01 * x, strecha: () => 0, krok: 8, vrstvy: [], predmety: [] });
  assert(body.length > 3000 && body.length % 3 === 0);
  let dolu = 0, vedle = 0;
  for (let i = 0; i < body.length; i += 3) {
    const [a, b, c] = body.slice(i, i + 3);
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < -1e-6) dolu++;
    for (const p of [a, b, c]) if (Math.abs(p[1] - 5 - .01 * p[0] - .045) > .02) vedle++;
  }
  assert.deepEqual([dolu, vedle], [0, 0]);
  const kody = new Set(body.map(b => Math.round(b[3])));
  assert(kody.has(POVRCH_DRAHY) && kody.has(BARVA));
});

test('Barva dráhy pochází ze snímku, ale není bílá ani černá', () => {
  const d = popsana(osa), svetly = odstinDrahy(d, snimek(() => [250, 250, 250])), tmavy = odstinDrahy(d, snimek(() => [20, 20, 22]));
  assert(svetly >> 16 < 190 && tmavy >> 16 > 40);
  assert.equal(odstinDrahy(d, null), null);
});

test('Na betonu letiště se nedokreslují chybějící domy', () => {
  const cover = new Uint8Array(321 * 321).fill(50), strech = letiste => sitStrech(() => .5, { size: 321, step: 8, cover, letiste }).reduce((a, b) => a + b, 0);
  const vse = strech(null), bez = strech({ plochy: [{ druh: 'aerodrome', p: areal }] }), heliport = strech({ plochy: [{ druh: 'helipad', p: areal }] });
  blizko((vse - bez) * 2 * 64, 2000 * 1000, 60000, 'vynechaná plocha');
  assert.equal(heliport, vse);
});

test('Hledač najde na snímku letadlo i s kurzem, prázdný beton ani autobus ho nesplete', () => {
  // Trup, šípová křídla a ocas letadla dlouhého 37 m s přídí v bodě x, z.
  const kresli = (obraz, x, z, smer, dily, barva) => {
    const c = Math.cos(smer), s = Math.sin(smer);
    for (const p of dily) vypln([p.map(([u, v]) => [N / 2 + (x + u * c - v * s) / KROK - .5, N / 2 + (z + u * s + v * c) / KROK - .5])], N, N, k => { for (let q = 0; q < 3; q++) obraz.rgba[4 * k + q] = barva[q]; });
  };
  const letadlo = [[[0, -.8], [0, .8], [-3, 2], [-30, 2], [-37, .6], [-37, -.6], [-30, -2], [-3, -2]], ...[-1, 1].map(s => [[-12, 1.8 * s], [-20, 17.5 * s], [-22.5, 17.5 * s], [-20, 1.8 * s]]), ...[-1, 1].map(s => [[-31, s], [-35, 6.2 * s], [-37, 6.2 * s], [-36, s]])];
  const letiste = { plochy: [{ p: obdelnik(-400, -300, 400, 300) }] }, obraz = snimek(() => SEDY);
  assert.equal(najdiLetadla(obraz, letiste, []).length, 0);
  kresli(obraz, 100, -200, 0, [obdelnik(-12, -1.4, 0, 1.4)], BILA);
  kresli(obraz, -120, 40, 2.2, letadlo, BILA);
  const nalez = najdiLetadla(obraz, letiste, []);
  assert.equal(nalez.length, 1);
  const [n] = nalez;
  blizko(n.x, -120, 4, 'příď x'); blizko(n.z, 40, 4, 'příď z');
  assert(Math.cos(n.smer - 2.2) > .985, 'kurz ' + n.smer);
  blizko(n.rozpeti, 35, 7, 'rozpětí');
  // Mimo letištní plochu se nehledá, dům zakryje všechno pod sebou.
  assert.equal(najdiLetadla(obraz, { plochy: [{ p: obdelnik(200, 200, 300, 300) }] }, []).length, 0);
  assert.equal(najdiLetadla(obraz, letiste, [obdelnik(-160, 0, -80, 60)]).length, 0);
});
