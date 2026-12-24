// Letadla na stojánce: hledání na snímku, model, stopy po vyfocených letadlech, nástupní mosty a technika.
import { test } from 'node:test';
import { Worker as Vlakno } from 'node:worker_threads';
import assert from './tvrzeni.mjs';
import { BARVA, jede, kresliLetiste, rozlozLetiste, stozary } from '../assets/planeta/letiste-kresba.js';
import { STOJANKA, TRAVNIK } from '../assets/planeta/letiste.js';
import { TYPY, dotykaSe, kolizeLetadla, naLetadle, pudorys, tvarLetadla, vLetadle } from '../assets/planeta/letadlo-tvar.js';
import { najdiLetadla, prohledejSnimek } from '../assets/planeta/letadla-misto.js';
import { nater } from '../assets/planeta/letadla-natery.js';
import { jeTryskac, letadlaNaSnimku, urciTyp, vypln } from '../assets/planeta/letadla-snimek.js';
import { stinFotky } from '../assets/planeta/letadla-stopy.js';
import { VOZY, kresliVuz, rozmistiTechniku } from '../assets/planeta/letistni-technika.js';
import { kresliChodbu, kresliMost, pripravNastup, zlomy } from '../assets/planeta/nastupni-mosty.js';
import { KROK as KROK_OBZORU, obrysOkoli } from '../assets/planeta/horizont.js';
import { popisVozu } from '../assets/planeta/stavby-popisy.js';
import { naDlazdicich, zalepDlazdici } from '../assets/planeta/letecky-mapa.js';

const N = 1024, KROK = 1.5, BETON = [142, 141, 137], BILA = [238, 238, 236];
const obdelnik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const blizko = (a, b, mez, text) => assert(Math.abs(a - b) <= mez, `${text || ''} ${a} není ${b} ± ${mez}`);
const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const letadlo = (typ, x, z, smer, vic = {}) => ({ typ, x, z, smer, meritko: 1, pred: 0, zad: 0, los: .5, kout: .5, ...vic });
function snimek(barva = BETON) {
  const rgba = new Uint8ClampedArray(N * N * 4);
  let los = 7;
  for (let k = 0; k < N * N; k++) { los = los * 16807 % 2147483647; const s = los % 9 - 4; for (let c = 0; c < 3; c++) rgba[4 * k + c] = barva[c] + s; rgba[4 * k + 3] = 255; }
  return { rgba, n: N, krok: KROK, dx: 0, dz: 0 };
}
const bod = ([x, z]) => [N / 2 + x / KROK - .5, N / 2 + z / KROK - .5];
const natri = (o, p, c) => vypln([p.map(bod)], N, N, k => { for (let q = 0; q < 3; q++) o.rgba[4 * k + q] = c[q]; });
// Skutečný model shora, posunutý o stín na metr výšky.
function vyfot(o, a, c = BILA, stin = [0, 0]) {
  const { position: p, index } = tvarLetadla(a.typ, 1), L = TYPY[a.typ].L;
  for (let i = 0; i < index.length; i += 3) natri(o, [0, 1, 2].map(k => { const q = 3 * index[i + k], [x, z] = naLetadle(a, p[q], p[q + 2] + L / 2); return [x + stin[0] * p[q + 1], z + stin[1] * p[q + 1]]; }), c);
}
const plocha = obdelnik(-700, -700, 700, 700);
const svet = (obraz, { domy = [], cesty = [], brany = [], pojezdy = [] } = {}) => ({ buildings: domy, roads: cesty, orto: obraz && { obraz }, letiste: { drahy: [], pojezdy, plochy: [{ druh: 'apron', p: plocha, diry: [] }], brany, heliporty: [] } });

test('Místo na letadle a zpět, i když je trup delší nebo kratší než předloha', () => {
  for (const [pred, zad] of [[0, 0], [3, 3], [-1.5, -1.5]]) {
    const a = letadlo('uzky', 120, -340, 2.1, { meritko: .9, pred, zad });
    for (const [s, o] of [[0, 0], [-3, 5.1], [17, 16], [-6, 36]]) { const [u, v] = vLetadle(a, ...naLetadle(a, s, o)); blizko(u, s, 1e-6); blizko(v, o, 1e-6); }
    blizko(vzd(naLetadle(a, 0, 0), naLetadle(a, 0, TYPY.uzky.L)), (TYPY.uzky.L + pred + zad) * .9, 1e-6, 'délka');
  }
});

test('Obrys letadla sedí na jeho model, vedle něj je volno', () => {
  for (const typ of Object.keys(TYPY)) {
    const a = letadlo(typ, 0, 0, .7), t = TYPY[typ], { position: p } = tvarLetadla(typ, 2);
    let mimo = 0;
    for (let i = 0; i < p.length; i += 3) if (!dotykaSe(a, ...naLetadle(a, p[i], p[i + 2] + t.L / 2), .9)) mimo++;
    assert(mimo < .03 * p.length / 3, `${typ}: ${mimo} bodů mimo obrys`);
    const { hrana: [pul], kridlo: [nabeh] } = pudorys(t);
    for (const [s, o] of [[0, -3], [0, t.L + 3], [pul + 3, t.L / 2], [-pul * .8, nabeh - 3]]) assert(!dotykaSe(a, ...naLetadle(a, s, o), 1), `${typ} ${s} ${o}`);
    for (const k of kolizeLetadla(a, () => 10)) assert(k.y >= 10 && k.h > 0 && k.y + k.h < 10 + t.vyska, typ);
  }
  // Pod trupem velkého letadla se dá projít, do kola se narazí.
  const k = kolizeLetadla(letadlo('siroky', 0, 0, 0), () => 0);
  assert(k.some(q => q.y > 2) && k.some(q => q.y === 0));
});

test('Z dálky má letadlo zlomek trojúhelníků, ale stejný obrys', () => {
  const rozsah = p => [0, 1, 2].map(k => { let m = 1e9, v = -1e9; for (let i = k; i < p.length; i += 3) { m = Math.min(m, p[i]); v = Math.max(v, p[i]); } return [m, v]; }).flat();
  for (const typ of Object.keys(TYPY)) {
    const [dalka, stred, blizko_] = [0, 1, 2].map(u => tvarLetadla(typ, u)), pocet = o => o.index.length / 3;
    assert(pocet(dalka) < 420 && pocet(stred) < 1200 && pocet(dalka) * 2 < pocet(stred) && pocet(stred) * 3 < pocet(blizko_), `${typ}: ${[dalka, stred, blizko_].map(pocet)}`);
    for (const o of [dalka, stred]) {
      assert(o.position.every(Number.isFinite) && o.normal.every(Number.isFinite), typ);
      // Jen malému letadlu zmizí z dálky tenká vrtule před přídí.
      rozsah(o.position).forEach((v, k) => blizko(v, rozsah(blizko_.position)[k], typ === 'vrtule' ? .45 : .15, `${typ} rozměr ${k}`));
    }
  }
});

test('Na snímku najde každý typ letadla v libovolném směru a pozná jeho velikost', async () => {
  const o = snimek(), vyfocena = [['uzky', -520, -500, .4], ['siroky', -300, -480, 2.2], ['velky', -40, -470, -1.3], ['region', 220, -500, 3.6], ['uzky', 460, -480, 5.1], ['turbo', -500, -250, 1.2], ['siroky', -260, -200, 5.6], ['tryskac', 0, -220, .9]].map(q => letadlo(...q));
  for (const a of vyfocena) vyfot(o, a, [70, 70, 68], [1.1, .5]);
  for (const a of vyfocena) vyfot(o, a);
  const { mista } = await najdiLetadla(svet(o), { mrizka: [0, 0] });
  for (const a of vyfocena) {
    const b = mista.find(m => vzd([m.x, m.z], [a.x, a.z]) < 9);
    assert(b, 'nenašlo ' + a.typ + ' ' + a.x);
    assert(Math.cos(b.smer - a.smer) > .97, `${a.typ} míří ${b.smer.toFixed(2)} místo ${a.smer}`);
    blizko(TYPY[b.typ].rozpeti * b.meritko, TYPY[a.typ].rozpeti, .2 * TYPY[a.typ].rozpeti, 'rozpětí ' + a.typ);
  }
  assert.equal(mista.length, vyfocena.length);
});

// Vlákno prohlížeče v Nodu: běží v něm stejný modul, jen zprávy předává parentPort.
class VlaknoProhlizece {
  constructor(adresa) {
    this.v = new Vlakno(`const { parentPort } = require('node:worker_threads'); globalThis.self = globalThis; globalThis.postMessage = q => parentPort.postMessage(q);
      import(${JSON.stringify(String(adresa))}).then(() => parentPort.on('message', data => self.onmessage({ data })));`, { eval: true });
    this.v.on('message', data => this.onmessage({ data }));
    this.v.on('error', e => this.onerror(e));
  }
  postMessage(zprava, predane) { this.v.postMessage(zprava, predane); }
  terminate() { this.v.terminate(); }
}
test('Hledání ve dvou vláknech najde totéž co v jednom a obejde se i bez druhého', async () => {
  // Mezi bílými vozíky pozná letadlo jen hledání křížů, předlohy samy ne.
  const o = snimek([160, 159, 156]), hledej = async () => (await najdiLetadla(svet({ ...o, rgba: o.rgba.slice() }), { mrizka: [0, 0] })).mista;
  let los = 11;
  const nahoda = () => (los = los * 16807 % 2147483647) / 2147483647;
  vyfot(o, letadlo('uzky', 0, 0, .7));
  for (let i = 0; i < 14; i++) { const s = nahoda() * 6.28, d = TYPY.uzky.rozpeti * (.3 + .3 * nahoda()), x = Math.cos(s) * d, z = Math.sin(s) * d; natri(o, obdelnik(x - 1.6, z - 3, x + 1.6, z + 3), BILA); }
  assert.equal((await letadlaNaSnimku(o, { plochy: [{ p: plocha }] }, [], Promise.resolve([]))).length, 0);
  const jedno = await hledej();
  assert.equal(jedno.length, 1);
  const zpravy = [];
  let porucha = false;
  try {
    globalThis.Worker = class extends VlaknoProhlizece {
      postMessage(z, p) { zpravy.push(z.jenKrize ? 'kříže' : z.ukol ? 'předlohy' : z.nalezene?.length > 0); if (porucha && z.jenKrize) this.onerror(); else super.postMessage(z, p); }
    };
    assert.deepEqual(await hledej(), jedno); assert.deepEqual(zpravy, ['předlohy', 'kříže', true]);
    porucha = true;
    assert.deepEqual(await hledej(), jedno); assert.deepEqual(zpravy.slice(3), ['předlohy', 'kříže', false]);
  } finally { delete globalThis.Worker; }
});

test('Letadlo se hledá dřív, než dorazí všechny domy, na střeše ale žádné nestojí', async () => {
  const kolik = async dum => {
    const o = snimek(); vyfot(o, letadlo('uzky', 0, 0, 0)); vyfot(o, letadlo('uzky', 200, 0, 0));
    const d = svet(o), nalez = prohledejSnimek(d, o);
    d.buildings.push(...dum);
    return (await najdiLetadla(d, { mrizka: [0, 0], nalez })).mista.map(a => Math.round(a.x / 100)).sort();
  };
  const p = obdelnik(-30, -30, 30, 30);
  assert.deepEqual(await kolik([]), [0, 2]); assert.deepEqual(await kolik([{ p, h: 9 }]), [2]);
  // Obrys, který na stojánce obkreslil počítač, je letadlo samo.
  assert.deepEqual(await kolik([{ p, h: 9, vida: true }]), [0, 2]);
});

test('Bílá střecha, číslo dráhy ani autobus nejsou letadlo a na trávě se nehledá', async () => {
  const o = snimek();
  natri(o, obdelnik(-300, -300, -250, -280), BILA); natri(o, obdelnik(100, -300, 113, -297), BILA);
  for (const [x, z] of [[0, 0], [14, 0]]) { natri(o, obdelnik(x, z, x + 3, z + 18), BILA); natri(o, obdelnik(x, z, x + 9, z + 3), BILA); }
  for (let i = 0; i < 6; i++) natri(o, obdelnik(200 + i * 3.6, 100, 201.8 + i * 3.6, 130), BILA);
  assert.equal((await najdiLetadla(svet(o), { mrizka: [0, 0] })).mista.length, 0);
  const a = letadlo('uzky', 0, 300, 0), d = svet(o);
  vyfot(o, a); d.letiste.plochy = [{ druh: 'apron', p: obdelnik(-700, -700, 700, 200), diry: [] }];
  assert.equal((await najdiLetadla(d, { mrizka: [0, 0] })).mista.length, 0);
});

test('Na letišti plném soukromých tryskáčů stačí i méně zřetelný a velké letadlo je tam soukromé', async () => {
  const sousedi = (...m) => d => m.filter(v => v < d).length, je = (jistota, soukrome, blizci = [], plocha = false) => jeTryskac({ jistota, plocha }, soukrome, sousedi(...blizci));
  assert(je(77, false) && je(70, true) && je(70, false, [], true) && je(70, false, [40, 60]) && je(63, true, [70, 85]));
  assert(!je(70, false) && !je(70, false, [40, 80]) && !je(63, false, [20, 30], true) && !je(63, true, [70]));
  const typ = (p, S, L, s) => urciTyp(p, { rozpeti: S, delka: L }, s).typ;
  assert.deepEqual(['region', 'uzky', 'turbo'].map(p => typ(p, 28, 29, true)), ['soukromy', 'soukromy', 'soukromy']);
  assert.deepEqual([typ('region', 28, 32, false), typ('region', 25, 32, false), typ('turbo', 27, 27, false), typ('uzky', 35, 38, true), typ('tryskac', 18, 19, true)], ['uzky', 'region', 'turbo', 'uzky', 'tryskac']);
  // Pět zřetelných tryskáčů pohromadě je takové letiště, jedno letadlo ne.
  const mista = [[-300, -300, .5], [-240, -300, .5], [-300, 100, 2.4], [250, 260, 4], [300, -200, 5.5]].map(([x, z, s]) => letadlo('region', x, z, s)), typy = async seznam => {
    const o = snimek();
    for (const a of seznam) vyfot(o, a);
    return (await letadlaNaSnimku(o, { arealy: [{ p: plocha }], rozsah: [-768, -768, 768, 768] }, [])).map(a => a.typ);
  };
  assert.deepEqual(await typy(mista), Array(5).fill('soukromy')); assert.deepEqual(await typy(mista.slice(0, 1)), ['region']);
});

test('V řadě sportovních letadel pozná i méně zřetelná, osamocená nechá být', async () => {
  const o = snimek(), jasna = BETON.map(c => c + 75), matna = BETON.map(c => c + 41);
  // Deváté je jen křížek, podle kterého se nepozná trup od křídel. Postaví se podle sousedů.
  for (const [a, b] of [[3.8, .8], [.8, 5.6]]) natri(o, obdelnik(112 - a, 60 - b, 112 + a, 60 + b), matna);
  for (let i = 0; i < 12; i++) if (i !== 8) vyfot(o, letadlo('vrtule', 14 * i, 60, i % 2 ? -Math.PI / 2 : Math.PI / 2), i === 3 ? matna : jasna);
  for (const [x, z] of [[-300, 0], [204, 300], [240, -312]]) vyfot(o, letadlo('vrtule', x, z, -Math.PI / 2), matna);
  const nalez = await letadlaNaSnimku(o, { arealy: [{ p: plocha }], rozsah: [-768, -768, 768, 768] }, []);
  assert.deepEqual(nalez.map(a => Math.round(a.x / 14 + 1)).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const a of nalez) assert(Math.abs(a.z - 60) < 4 && Math.abs(Math.cos(a.smer)) < .3, `${a.x} ${a.z} ${a.smer}`);
});

test('Ocas ani křídlo velkého letadla není malé letadlo', async () => {
  const o = snimek(), male = letadlo('vrtule', -300, 0, 0), kopie = () => ({ ...o, rgba: o.rgba.slice() }), typy = async minule => (await najdiLetadla(svet(kopie()), { mrizka: [0, 0], minule })).mista.map(a => a.typ);
  vyfot(o, male);
  assert.deepEqual(await typy(), ['vrtule']);
  // Sousední svět tu už zná velké letadlo a jeho ocas končí metr před středem toho malého.
  const u = TYPY.uzky.L / 2 + 1, sousedni = x => ({ mrizka: [0, 0], mista: [letadlo('uzky', x, 0, 0)] });
  assert.deepEqual(await typy(sousedni(-300 + u)), ['uzky']); assert.deepEqual(await typy(sousedni(-300 + u + 9)), ['uzky', 'vrtule']);
  // Dva velké tryskáče křídly přes sebe hledač nerozezná, malé z nich ale udělat nesmí.
  const p = snimek(); vyfot(p, letadlo('soukromy', 200, 0, 3.1654, { meritko: .926 })); vyfot(p, letadlo('soukromy', 220.9, 2.95, 5.6384, { meritko: 1.167 }));
  assert.deepEqual(await letadlaNaSnimku(p, { arealy: [{ p: plocha }], rozsah: [-768, -768, 768, 768] }, []), []);
});

test('Letadlo nezajede přídí do haly a ve vedlejším světě stojí na stejném místě se stejnými barvami', async () => {
  const o = snimek(), a = letadlo('uzky', 0, 0, -Math.PI / 2), hala = { p: obdelnik(-60, -60, 60, -16.4), h: 12, typ: 'terminal' };
  vyfot(o, a);
  const prvni = await najdiLetadla(svet(o, { domy: [hala] }), { mrizka: [3, -2] });
  assert.equal(prvni.mista.length, 1);
  const [m] = prvni.mista, prid = naLetadle(m, 0, 0);
  assert(prid[1] > -16.4 + 1.5 && prid[1] < -10, 'příď ' + prid[1]);
  // Druhý svět leží o 1024 m východně a jeho snímek už letadlo nevidí.
  const druhy = await najdiLetadla(svet(snimek()), { mrizka: [4, -2], minule: prvni });
  const [b] = druhy.mista;
  blizko(b.x, m.x - 1024, 1e-9); blizko(b.z, m.z, 1e-9);
  assert.deepEqual(nater(b, 'CZE'), nater(m, 'CZE'));
  // Stejné místo na Zemi najdou oba světy stejně, i kdyby si ho nepředaly.
  const p = snimek(); vyfot(p, letadlo('uzky', 540, 0, -Math.PI / 2));
  const q = snimek(); vyfot(q, letadlo('uzky', -484, 0, -Math.PI / 2));
  const [[u], [v]] = [(await najdiLetadla(svet(p), { mrizka: [0, 0] })).mista, (await najdiLetadla(svet(q), { mrizka: [1, 0] })).mista];
  assert.equal(u.kout, v.kout);
  assert.deepEqual(nater(u, 'CZE'), nater(v, 'CZE'));
});

test('Vyfocené letadlo i jeho stín zmizí ze snímku, zbytek plochy zůstane beze změny', async () => {
  const o = snimek(), cisty = snimek(), a = letadlo('uzky', 40, 60, .8);
  vyfot(o, a, [58, 58, 57], [1.2, -.7]); vyfot(o, a);
  const stin = stinFotky(o, [a]);
  assert(stin && stin.x > .6 && stin.z < -.2, JSON.stringify(stin));
  const puvodni = o.rgba.slice(), { zaplaty } = await najdiLetadla(svet(o), { mrizka: [0, 0] });
  let zbylo = 0, zmen = 0;
  for (let k = 0; k < N * N; k++) {
    zbylo += Math.abs(o.rgba[4 * k] - cisty.rgba[4 * k]) > 24;
    if (puvodni[4 * k] !== o.rgba[4 * k]) { zmen++; const x = (k % N - N / 2) * KROK, z = (Math.floor(k / N) - N / 2) * KROK; assert(vzd([x, z], [40, 60]) < 50, 'změna daleko'); }
  }
  // Špička stínu winglety smí zůstat, je to jeden bod.
  assert(zbylo < 4, 'zbylo ' + zbylo); assert(zmen > 200 && zmen < 2400, 'změn ' + zmen);
  // Stejnou záplatu dostane i dlaždice, kterou vidí hráč.
  const origin = [14.27, 50.108], z = 17, [l, t, r, b] = naDlazdicich(origin, z, [0, 20, 80, 100]);
  for (let y = Math.floor(t); y <= Math.floor(b); y++) for (let x = Math.floor(l); x <= Math.floor(r); x++) {
    const d = new Uint8ClampedArray(256 * 256 * 4).fill(255);
    zalepDlazdici(d, { z, x, y }, origin, zaplaty);
    const [X, Z] = [(l - x) * 256, (t - y) * 256], i = Math.floor(X + 40 / 80 * (r - l) * 256), j = Math.floor(Z + 40 / 80 * (b - t) * 256);
    if (i >= 0 && j >= 0 && i < 256 && j < 256) blizko(d[4 * (j * 256 + i)], BETON[0], 14, 'střed letadla');
  }
});

// Malé letiště: hala na severu, stojánka na jih od ní. Letadla stojí přídí k hale.
const HALA = { p: obdelnik(-120, -60, 120, -20), h: 12, typ: 'terminal' }, SEVER = -Math.PI / 2;
const druh = (x, z) => z > -60 && Math.abs(x) < 400 && z < 300 ? STOJANKA : TRAVNIK;
const stojiU = (x, typ = 'uzky', mezera = 8, vic) => letadlo(typ, x, -20 + mezera + TYPY[typ].L / 2, SEVER, vic);
const priprav = (letadla, cesty = [], { krabice = [], domy = [HALA] } = {}) => {
  const d = { buildings: [...domy], roads: cesty, letadla: { mista: letadla }, letiste: { drahy: [], pojezdy: [], brany: [{ ref: 'A1', x: 0, z: -20 }], plochy: [], heliporty: [] } };
  return { d, pocty: pripravNastup(d, druh, krabice), mosty: d.letiste.mosty };
};
const lavka = (p, vic = {}) => ({ trida: 'path', podtrida: 'footway', most: true, p, ...vic });
const uDveri = (a, m, dvere = 0) => vzd(m.osa.at(-1), naLetadle(a, -(TYPY[a.typ].R + 2.3), TYPY[a.typ].dvere[dvere]));

test('Most z mapy se napojí na levé dveře letadla a přestane být lávkou pro pěší', () => {
  const a = stojiU(0), chodnik = lavka([[150, -30], [150, 40]], { most: false }), schody = lavka([[60, -20], [60, 10]], { most: false, podtrida: 'steps' }), p = [[-22, -25], [-22, -12], [-9, -4]];
  for (const cesty of [[lavka(p)], [lavka(p, { most: false, podtrida: 'corridor' })], [lavka(p.slice(0, 2)), lavka([[-9.2, -4.1], [-22.2, -12.1]])]]) {
    const { d, pocty, mosty } = priprav([{ ...a }], [...cesty, chodnik, schody]);
    assert.equal(mosty.length, 1); assert.equal(pocty.uLetadla, 1); assert.equal(pocty.odhad, 0);
    const [m] = mosty;
    blizko(uDveri(a, m), 0, 1e-6, 'dveře'); blizko(m.prah, TYPY.uzky.prah, 1e-9);
    blizko(m.osa[0][1], -20, .1, 'začátek u zdi'); assert(m.smer[0] > .99, 'kabina hledí k letadlu');
    assert.deepEqual(d.roads, [chodnik, schody]);
    assert(d.letadla.mista[0].most);
  }
});

test('Prázdné stání má most zaparkovaný podle mapy, u cizího letadla se tunel zasune', () => {
  const p = [[-22, -25], [-22, -12], [-22, 14]];
  const [m] = priprav([], [lavka(p)]).mosty;
  assert.deepEqual(m.osa.at(-1), p[2]); assert.equal(m.prah, 3.3);
  // Křídlo stojí přes místo, kde by tunel končil, a levé dveře jsou na druhé straně letadla.
  const pres = letadlo('uzky', -22, 22, Math.PI), { mosty, pocty } = priprav([pres], [lavka(p)]);
  assert.equal(mosty.length, 1); assert.equal(pocty.uLetadla, 0);
  const [a, b] = mosty[0].osa.slice(-2);
  assert(b[1] < 8 && b[1] > -4, 'zasunutý konec ' + b[1]);
  for (let f = 0; f <= 1; f += .05) assert(!dotykaSe(pres, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 1.2));
  // Když není kam zasunout, most tam raději není.
  assert.equal(priprav([letadlo('uzky', -22, 8, Math.PI)], [lavka(p)]).mosty.length, 0);
});

test('Dva mosty z jedné chodby, dvoje dveře velkého letadla a mapa bez pevné chodby', () => {
  const a = stojiU(0, 'siroky', 10), k = o => naLetadle(a, -(TYPY.siroky.R + 5), o), u = [-34, -8];
  const { mosty, d } = priprav([a], [lavka([[-34, -24], u, k(6)]), lavka([u, k(17)])]);
  assert.equal(mosty.length, 2); assert.equal(d.roads.length, 0);
  assert.deepEqual(mosty.map(m => [0, 2].find(q => uDveri(a, m, q) < .01)).sort(), [0, 2]);
  assert.equal(mosty.filter(m => Math.abs(m.osa[0][1] + 20) < .1).length, 1, 'pevná chodba jen jednou');
  // Tunel začíná 14 m od zdi, chodba k němu se doplní.
  const b = stojiU(0), jen = priprav([b], [lavka([[-20, -6], [-10, 0], [-7, 1]])]).mosty;
  assert.equal(jen.length, 1); blizko(jen[0].osa[0][1], -20, .1); blizko(uDveri(b, jen[0]), 0, .01);
});

test('Bez mapy dostane most jen letadlo přídí u haly a vždycky zleva', () => {
  const u = [stojiU(-80), stojiU(-30, 'region', 10), stojiU(30, 'siroky', 12)], daleko = letadlo('uzky', 0, 180, SEVER), zady = letadlo('uzky', 90, 25, -SEVER), male = stojiU(75, 'vrtule', 14);
  const { mosty, pocty } = priprav([...u, daleko, zady, male]);
  assert.equal(pocty.odhad, mosty.length); assert(mosty.every(m => m.odhad));
  for (const a of u) {
    const m = mosty.find(q => uDveri(a, q) < .01);
    assert(m && a.most, a.typ);
    assert(vLetadle(a, ...m.osa.at(-2))[0] < -2, 'přijíždí zleva');
    for (const b of u) for (let f = 0; f <= 1; f += .05) { const [p, q] = m.osa.slice(-2); assert(!dotykaSe(b, p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, 1.2), 'tunel přes letadlo'); }
  }
  assert(!daleko.most && !zady.most && !male.most);
  // Malé letadlo stojí v cestě, most ho objede.
  const cil = stojiU(0), prekazka = letadlo('vrtule', -13, -12, 0), [m] = priprav([cil, prekazka]).mosty;
  assert(m);
  for (let f = 0; f <= 1; f += .05) { const [p, q] = m.osa.slice(-2); assert(!dotykaSe(prekazka, p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, 1.2), 'přes malé letadlo'); }
});

test('Krabička u haly je chodba na sloupech, osamělá krabička domek obsluhy', () => {
  const u = { p: obdelnik(-26, -20.5, -23, -6), h: 5 }, dal = { p: obdelnik(-26, -6, -14, -3), h: 5 }, sama = { p: obdelnik(60, 20, 68, 26), h: 4 };
  const { d } = priprav([], [], { krabice: [dal, u, sama] });
  assert.equal(d.letiste.chodby.length, 2);
  assert.deepEqual(d.buildings.filter(b => b !== HALA).map(b => [b === sama, b.typ, b.letiste]), [[true, 'industrial', true]]);
  // Mapa zná osu téhož mostu: obrys se už nekreslí.
  assert.equal(priprav([], [lavka([[-24.5, -25], [-24.5, 8]])], { krabice: [u] }).d.letiste.chodby.length, 0);
});

test('Rovná čára ztratí zbytečné body, zlom a rozdvojení zůstanou', () => {
  const p = [[0, 0], [5, .1], [10, 0], [10, 10], [10, 15], [10, 20]];
  assert.deepEqual(zlomy(p), [[0, 0], [10, 0], [10, 20]]);
  assert.deepEqual(zlomy(p, [false, false, false, false, true]), [[0, 0], [10, 0], [10, 15], [10, 20]]);
});

const sber = () => { const v = []; return { v, kresli: { bod: (x, y, z, c, kod) => v.push([x, y, z, c, kod]), barva: c => c, teren: () => 5, trojuhelniky: () => [] } }; };
test('Most drží podlahu u prahu dveří a nechá pod sebou projet vozy', () => {
  const a = stojiU(0), [m] = priprav([a], [lavka([[-22, -25], [-22, -12], [-9, -4]])]).mosty;
  for (const detail of [true, false]) {
    const { v, kresli } = sber(), pevny = [];
    kresliMost(m, detail, { ...kresli, pevny });
    assert(v.length % 3 === 0 && v.every(q => q.slice(0, 3).every(Number.isFinite) && q[3] !== undefined));
    assert(v.length / 3 < (detail ? 1400 : 420), 'trojúhelníků ' + v.length / 3);
    const uKabiny = v.filter(q => vzd([q[0], q[2]], m.osa.at(-1)) < 1.8 && q[1] > 5 + m.prah - .5);
    blizko(Math.min(...uKabiny.map(q => q[1])), 5 + m.prah, .3, 'podlaha kabiny');
    // Měch končí na trupu, dovnitř letadla nezasahuje.
    for (const q of v) if (q[1] > 7) { const [s, o] = vLetadle(a, q[0], q[2]), v2 = (q[1] - 5 - TYPY.uzky.osa) ** 2, R = Math.sqrt(Math.max(0, 1.98 ** 2 - v2)); if (o > 3 && o < 9) assert(-s > R - .25, `${s} ${q[1]}`); }
    assert(pevny.some(p => p.y >= 5 + 2.5) && pevny.some(p => p.y < 5.1), 'tunel nahoře, sloupy dole');
  }
  const { v, kresli } = sber();
  kresliChodbu(obdelnik(-26, -20, -23, -6), true, kresli);
  assert(v.length && Math.min(...v.map(q => q[1])) < 5 && v.some(q => q[1] > 11));
});

test('Technika stojí kolem letadla na volné ploše, nic se nepřekrývá a pokaždé vyjde stejně', () => {
  const letadla = Array.from({ length: 24 }, (_, i) => stojiU(-360 + i * 46, i % 5 === 3 ? 'siroky' : i % 7 === 5 ? 'region' : 'uzky', 9, { x: -360 + (i % 12) * 64, z: i < 12 ? 20 : 200, los: (i * .137 + .05) % 1 }));
  const { mosty } = priprav(letadla), volno = (x, z) => druh(x, z) === STOJANKA && z > -20, vozy = rozmistiTechniku(letadla, letadla, mosty, volno);
  const druhy = new Set(vozy.map(v => v.druh));
  for (const k of Object.keys(VOZY)) assert(druhy.has(k), 'chybí ' + k);
  vozy.forEach((v, i) => {
    for (const [x, z] of v.body) {
      assert(volno(x, z), v.druh);
      assert(!vozy.some((w, j) => j > i && w.body.some(q => vzd(q, [x, z]) < v.r + w.r)), 'překryv ' + v.druh);
      for (const m of mosty) assert(vzd(m.osa.at(-2), [x, z]) > .6 + v.r, 'sloup mostu');
      // Do trupu ani kol žádný vůz nezajede, pod křídlem stát smí.
      if (!['kuzel', 'klin'].includes(v.druh)) for (const a of letadla) for (const k of kolizeLetadla(a, () => 0)) if (k.y < 1) assert(vzd([k.x, k.z], [x, z]) > v.r + k.r - .5, `${v.druh} v kole ${a.typ}`);
    }
  });
  assert.deepEqual(rozmistiTechniku(letadla, letadla, mosty, volno), vozy);
  // Do sousedního letadla nezajede žádný vůz, ani když stojí těsně vedle sebe.
  const tesne = Array.from({ length: 14 }, (_, i) => letadlo('uzky', -200 + i * 29, 60, SEVER, { los: (i * .21 + .33) % 1 })), u = rozmistiTechniku(tesne, tesne, [], volno);
  assert(u.length > 20);
  for (const v of u) assert(tesne.filter(a => v.body.some(q => dotykaSe(a, ...q, v.r))).length < 2, 'cizí letadlo ' + v.druh);
  // Schody jen tam, kde není most.
  for (const v of vozy.filter(v => v.druh === 'schody')) { const a = letadla.reduce((p, q) => vzd([v.x, v.z], [q.x, q.z]) < vzd([v.x, v.z], [p.x, p.z]) ? q : p); assert(!a.most); }
  assert.equal(rozmistiTechniku([letadlo('vrtule', 0, 100, 0)], [], [], volno).length, 0);
});

test('Každý vůz má kresbu zblízka i z dálky a kartu pro děti', () => {
  for (const d of Object.keys(VOZY)) {
    const v = { druh: d, x: 10, z: -4, smer: .8, c: 1, los: .4, prah: 3.4, plny: true, oj: 5, kabel: [[12, 0], .5], hadice: [[9, 2], 3.6] }, [blizky, daleky] = [true, false].map(q => { const s = sber(); kresliVuz(v, q, s.kresli); return s.v; });
    assert(blizky.length && blizky.length % 3 === 0 && blizky.length / 3 < 900, d);
    assert(daleky.length / 3 < 140 && daleky.length < blizky.length, d);
    assert([...blizky, ...daleky].every(q => q.every(Number.isFinite)), d);
    const dosah = Math.max(...blizky.map(q => vzd([q[0], q[2]], [10, -4])));
    assert(dosah < Math.hypot(...VOZY[d].slice(0, 2)) / 2 + 6.2, d + ' ' + dosah);
    const { nazev, popis, puvod } = popisVozu(d);
    assert(nazev && popis.length > 25 && /[.!]$/.test(popis) && /hra/.test(puvod), d);
  }
});

test('Letadlo, které pojíždí, obsluhu nemá a čáru ke stání dostane jen stojící', () => {
  const a = letadlo('uzky', 0, 100, 0), stoji = letadlo('uzky', 0, 160, 0), l = { pojezdy: [{ p: [[-200, 101], [200, 99]] }, { p: [[-200, 160], [14, 160]] }], drahy: [], heliporty: [], plochy: [], brany: [{ ref: 'B7', x: 12, z: 162 }], mosty: [], chodby: [], haly: [], plocha: null };
  assert(jede(l, a) && !jede(l, stoji));
  const pole = { ...l, rastr: new Uint8Array(1280 * 1280).fill(STOJANKA) }, dily = {}, dil = (x, z) => dily[Math.floor(x / 256) + ',' + Math.floor(z / 256)] ??= {};
  const vysledek = rozlozLetiste(pole, dil, { teren: () => 5, strecha: () => 0, letadla: [a, stoji] });
  const vozy = Object.values(dily).flatMap(d => d.letiste?.vozy || []);
  assert(vozy.length && vozy.every(v => Math.abs(v.z - 160) < 30), 'obsluha jen u stojícího');
  assert(vysledek.pevne.length >= vozy.filter(v => VOZY[v.druh][2]).length);
});

test('Stožáry osvítí stojánku velkého letiště a nikomu nepřekážejí', () => {
  const letadla = [stojiU(-57), stojiU(0), stojiU(60)], { d } = priprav(letadla), l = { ...d.letiste, velke: true };
  const rastr = new Uint8Array(1280 * 1280);
  for (let k = 0; k < rastr.length; k++) rastr[k] = druh((k % 1280) * 2 - 1279, Math.floor(k / 1280) * 2 - 1279);
  const L = { ...l, rastr }, s = stozary(L, letadla, (x, z) => z > -19);
  assert(s.length >= 2, 'stožárů ' + s.length);
  s.forEach(([x, z], i) => { assert(!letadla.some(a => dotykaSe(a, x, z, 2.5))); assert(!s.some((q, j) => j > i && vzd(q, [x, z]) < 64)); });
  assert.equal(stozary({ ...L, velke: false }, letadla, () => true).length, 0);
  // Letadlo přídí přesně tam, kde by jinak stožár stál.
  const [m] = stozary({ ...L, mosty: [] }, [], (x, z) => z > -19 && Math.abs(x) < 110), pres = letadlo('uzky', m[0], m[1] + 1 + TYPY.uzky.L / 2, SEVER);
  assert(stozary({ ...L, mosty: [] }, [pres], (x, z) => z > -19 && Math.abs(x) < 110).every(([x, z]) => !dotykaSe(pres, x, z, 2.5)));
  const tma = obrysOkoli(() => 0, () => 0), svetlo = obrysOkoli(() => 0, () => 0, [], [[0, 0, 60, 175]]), M = Math.sqrt(tma.body.length / 4), stred = 4 * (Math.floor(M / 2) * (M + 1)) + 3;
  assert.equal(tma.body[stred], 0); blizko(svetlo.body[stred], 175, 4);
  let nejdal = 0;
  for (let k = 0; k < M * M; k++) if (svetlo.body[4 * k + 3]) nejdal = Math.max(nejdal, Math.hypot(k % M - (M - 1) / 2, Math.floor(k / M) - (M - 1) / 2) * KROK_OBZORU);
  assert(nejdal > 45 && nejdal <= 61, 'dosah ' + nejdal);
});
