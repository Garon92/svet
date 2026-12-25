// node --test tools/test_planeta_trava.mjs
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { DIL } from '../assets/planeta/prostor.js';
import { BLOK, DILKU, DRUH, VRCH, mapaTravy, prirodniTrava, travaMista, vzdalenosti, vzrustPoli } from '../assets/planeta/mapa-travy.js';
import { vlaha } from '../assets/planeta/klima.js';
import { NEJVIC, UROVNE, dosahTravy, hustotaStebel, poleStebel, poleVZaberu, rozdelPole } from '../assets/planeta/trava.js';
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from '../assets/vendor/three-187/three.module.js';
import { trsPodrostu } from '../assets/planeta/podrost.js';
import { zahon } from '../assets/planeta/osev.js';
import { LOUKA, PARK, ZAHRADA, HRISTE } from '../assets/planeta/puda.js';

// Zaokrouhlené dlouhodobé průměry: leden, červenec a srážky za rok.
const PODNEBI = {
  praha: { leden: -1, cervenec: 19, srazky: 530 }, sahara: { leden: 12, cervenec: 34, srazky: 20 },
  serengeti: { leden: 21, cervenec: 19, srazky: 800 }, mongolsko: { leden: -22, cervenec: 16, srazky: 250 },
  kongo: { leden: 25, cervenec: 24, srazky: 1700 }, gobi: { leden: -15, cervenec: 23, srazky: 130 },
};
const blizko = (a, b, o = 1e-6) => assert.ok(Math.abs(a - b) <= o, a + ' ≠ ' + b);

test('Vláha jde od pouště přes step a savanu k louce', () => {
  const v = Object.fromEntries(Object.entries(PODNEBI).map(([k, p]) => [k, vlaha(p)]));
  assert.ok(v.sahara < .03 && v.gobi < .25, JSON.stringify(v));
  assert.ok(v.mongolsko > .25 && v.mongolsko < .75 && v.serengeti > .4 && v.serengeti < .75, JSON.stringify(v));
  assert.ok(v.praha > .75 && v.kongo > 1, JSON.stringify(v));
  assert.equal(vlaha(undefined), 1);
  // Mráz se počítá jako nula, jinak by tundra vyšla jako prales.
  assert.equal(vlaha({ leden: -40, cervenec: 10, srazky: 200 }), vlaha({ leden: 0, cervenec: 10, srazky: 200 }));
});

test('Na volné zemi roste to, co podnebí unese', () => {
  const druh = (pas, p) => prirodniTrava(pas, vlaha(PODNEBI[p]))?.[0];
  assert.equal(druh('mirne', 'praha'), DRUH.louka);
  assert.equal(druh('savana', 'serengeti'), DRUH.step);
  assert.equal(druh('step', 'mongolsko'), DRUH.step);
  assert.equal(druh('sucho', 'gobi'), DRUH.poust);
  assert.equal(druh('sucho', 'sahara'), undefined);
  assert.equal(prirodniTrava('led', 1), null);
  assert.equal(prirodniTrava('tundra', .2)[0], DRUH.tundra);
  // Savana je vyšší než step při stejné vláze a s vláhou tráva houstne i roste.
  assert.ok(prirodniTrava('savana', .6)[1] > prirodniTrava('step', .6)[1]);
  for (let v = .21; v < .7; v += .05) {
    const [, h, n] = prirodniTrava('step', v), [, H, M] = prirodniTrava('step', v + .05);
    assert.ok(H >= h && M >= n);
  }
});

test('Pokryv a využití pozemku rozhodnou o druhu porostu', () => {
  const mirne = { pas: 'mirne', v: 1 }, poust = { pas: 'sucho', v: .1 };
  assert.equal(travaMista(40, 0, mirne)[0], DRUH.obili);
  assert.equal(travaMista(40, 0, { ...mirne, tropy: true })[0], DRUH.ryze);
  for (const t of [10, 20, 30, 40, 50, 60, 90]) assert.equal(travaMista(t, HRISTE, mirne), null);
  for (const t of [0, 70, 80, 101, 102, 103]) assert.equal(travaMista(t, 0, mirne), null, 'pokryv ' + t);
  // Mokřad: rákos na jihu, ostřice na severu, nízký suchopýr v tundře.
  const vysky = ['mirne', 'sever', 'tundra'].map(pas => travaMista(90, 0, { pas, v: 1 }));
  assert.deepEqual(vysky.map(m => m[0]), [DRUH.rakos, DRUH.step, DRUH.step]);
  assert.ok(vysky[0][1] > 1.2 && vysky[1][1] < .8 && vysky[2][1] < .4);
  // Mezi domy je tráva na zahradě, v parku a tam, kde ji ukazuje snímek.
  assert.equal(travaMista(50, 0, mirne), null);
  for (const u of [ZAHRADA, PARK]) assert.equal(travaMista(50, u, mirne)[0], DRUH.travnik);
  assert.equal(travaMista(50, 0, { ...mirne, zelen: .5 })[0], DRUH.travnik);
  // V poušti je trávník jen zavlažovaný.
  assert.equal(travaMista(50, ZAHRADA, { ...poust, zelen: .1 })[0], DRUH.poust);
  assert.equal(travaMista(50, ZAHRADA, { ...poust, zelen: .6 })[0], DRUH.travnik);
  assert.equal(travaMista(50, PARK, poust)[0], DRUH.travnik);
  // Holá země: v mírném pásu nic, na poušti řídké trsy, na horách nízká tráva.
  assert.equal(travaMista(60, 0, mirne), null);
  assert.ok(travaMista(60, 0, poust)[2] < travaMista(30, 0, poust)[2]);
  assert.equal(travaMista(60, 0, { pas: 'hory', v: 1 })[0], DRUH.tundra);
  // Louka uprostřed města je sečený trávník.
  assert.equal(travaMista(30, 0, { ...mirne, louka: 0 })[0], DRUH.travnik);
  assert.ok(travaMista(30, 0, { ...mirne, louka: 1 })[1] < travaMista(30, 0, mirne)[1]);
  assert.equal(travaMista(10, 0, { ...mirne, prales: true })[0], DRUH.les);
});

const ZELENA = 0x4f8a3c, HLINA = 0x8a6a4a;
test('Vzrůst pole čte snímek: zelené je vysoké, holá hlína nízká', () => {
  const kod = new Uint8Array(25).fill(40);
  kod[0] = 30;
  const data = { size: 5, step: 8, orto: x => x < 0 ? ZELENA : HLINA }, v = vzrustPoli(data, kod);
  assert.equal(v[0], 0, 'mimo pole se nic neodhaduje');
  assert.ok(v[5] > 230 && v[9] < 30 && v[9] > 0, [v[5], v[9]].join());
  // Hranice leží tam, kde na snímku, ne na okraji pozemku.
  assert.ok(v[11] > 200 && v[13] < 60);
  // Mimo letecký snímek poslouží družice, bez obojího zůstane „nevíme“.
  const druzice = vzrustPoli({ size: 5, step: 8, orto: () => undefined, rgb: new Array(25).fill(ZELENA) }, kod);
  assert.ok(druzice[12] > 230);
  assert.equal(vzrustPoli({ size: 5, step: 8, orto: () => undefined }, kod)[12], 0);
  assert.equal(vzrustPoli({ size: 5, step: 8 }, kod), null);
  assert.equal(vzrustPoli(data, new Uint8Array(25).fill(30)), null);
});

const usek = (x, z, dx, dz, w, o = {}) => ({ x, z, dx, dz, w, i: 0, trasa: {}, ...o });
const plocha = (p, diry) => ({ p, diry, x0: Math.min(...p.map(b => b[0])), x1: Math.max(...p.map(b => b[0])), z0: Math.min(...p.map(b => b[1])), z1: Math.max(...p.map(b => b[1])) });
const ctverec = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
const metr = (pole, x, z) => pole[Math.floor(x) + DIL * Math.floor(z)];

test('Vzdálenost se počítá od okraje chodníku, zdi i kolejí', () => {
  const cesta = usek(-20, 100.5, 300, 0, 6, { sChodnikem: true, trasa: { kraje: { 0: [2, 1] } } });
  const v = vzdalenosti(0, 0, [cesta, usek(-20, 180.5, 300, 0, 2), usek(-20, 220.5, 300, 0, 3, { trasa: { koleje: true } })], []);
  // Chodník je na každé straně jinak široký.
  blizko(metr(v, 50, 106), 6 - 3.1 - 1, 1e-4);
  blizko(metr(v, 50, 94), 6 - 3.1 - 2, 1e-4);
  assert.ok(metr(v, 50, 101) < 0);
  blizko(metr(v, 50, 183), 3 - 1.03, 1e-4);
  blizko(metr(v, 50, 223), 3 - 2.1, 1e-4);
  assert.equal(metr(v, 50, 140), 9, 'daleko od všeho je volno');
});

test('Uvnitř domu tráva neroste, ve dvoře ano', () => {
  const v = vzdalenosti(0, 0, [], [plocha(ctverec(100, 100, 30), [ctverec(100, 100, 12)])]);
  assert.ok(metr(v, 80, 100) < 0 && metr(v, 100, 72) < 0);
  assert.ok(metr(v, 100, 100) > 2 && metr(v, 50, 100) > 2);
  blizko(metr(v, 131, 100), 1.4, 1e-4);
  blizko(metr(v, 110, 100), 1.4, 1e-4);
  // Dům přes hranu dílku vymaže jen svou část.
  const u = vzdalenosti(0, 0, [], [plocha(ctverec(0, 0, 10))]);
  assert.ok(metr(u, 5, 5) < 0 && metr(u, 14, 5) > 2);
});

const N = 81;
const krajina = (t, o = {}) => ({ size: N, step: 8, heights: new Float32Array(N * N).fill(10), kod: new Uint8Array(N * N).fill(t), uziti: new Uint8Array(N * N).fill(t === 30 ? LOUKA : 0), waterLevel: 0, ...o });
const osad = (data, o = {}) => mapaTravy({ x0: 0, z0: 0, data, profil: { pas: 'mirne', podnebi: PODNEBI.praha, hranice: 1500, snih: 2800, ...o.profil }, teren: o.teren || (() => 10), voda: o.voda, useky: o.useky || [], plochy: o.plochy || [] });
const bod = (m, x, z) => { const k = 4 * (x + DIL * z); return { okraj: (m[k] - 128) / DILKU, vyska: VRCH * (m[k + 1] / 255) ** 2, hustota: m[k + 2] / 255, druh: m[k + 3] }; };

test('Louka zaroste celý díl kromě cesty a domu', () => {
  const dum = plocha(ctverec(60, 60, 20)), { mapa, bloky } = osad(krajina(30), { useky: [usek(-20, 200.5, 300, 0, 4)], plochy: [dum] });
  const volne = bod(mapa, 150, 100);
  assert.equal(volne.druh, DRUH.louka);
  blizko(volne.vyska, .42, .02);
  assert.ok(volne.hustota > .98);
  assert.equal(bod(mapa, 60, 60).hustota, 0);
  // Vzdálenost od cesty je v mapě přesnější než metr, ve kterém leží.
  blizko(bod(mapa, 150, 204).okraj, 4 - 2.03, .02);
  blizko(bod(mapa, 150, 203).okraj, 3 - 2.03, .02);
  assert.ok(bod(mapa, 150, 202).okraj < 0);
  const S = DIL / BLOK;
  assert.equal(bloky.length, S * S);
  assert.equal(bloky[Math.floor(60 / BLOK) + S * Math.floor(60 / BLOK)], 0);
  // Číslo bloku je nejvyšší porost v něm, i když tráva u cesty a domu klesá.
  let ruzne = 0;
  for (let bj = 0; bj < S; bj++) for (let bi = 0; bi < S; bi++) {
    const vysky = [];
    for (let j = 0; j < BLOK; j++) for (let i = 0; i < BLOK; i++) {
      const n = 4 * (bi * BLOK + i + DIL * (bj * BLOK + j));
      if (mapa[n] > 128) vysky.push(mapa[n + 1]);
    }
    assert.equal(bloky[bi + S * bj], Math.max(0, ...vysky));
    if (vysky.length && Math.max(...vysky) > vysky.at(-1) + 5) ruzne++;
  }
  assert.ok(ruzne > 10, ruzne);
  assert.ok(bloky.filter(Boolean).length > .95 * S * S);
});

test('U cest, domů a uprostřed zástavby je divoká tráva nízká', () => {
  const profil = { pas: 'savana', podnebi: PODNEBI.kongo }, savana = krajina(30);
  savana.uziti.fill(0);
  const volna = osad(savana, { profil, useky: [usek(-20, 200.5, 300, 0, 4)], plochy: [plocha(ctverec(60, 60, 20))] }).mapa;
  const daleko = bod(volna, 150, 100).vyska;
  assert.ok(daleko > .8, 'v savaně po pás: ' + daleko);
  assert.ok(bod(volna, 150, 204).vyska < .45 && bod(volna, 82, 60).vyska < .45, 'u cesty a zdi po kolena');
  blizko(bod(volna, 150, 215).vyska, daleko, .03);
  // Osada mezi stromy: třetina uzlů v okolí osmdesáti metrů je zastavěná.
  const osada = krajina(10), haj = bod(osad(krajina(10), { profil }).mapa, 130, 100).vyska;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (i % 3 === 0) osada.kod[i + N * j] = 50;
  const mezi = osad(osada, { profil }).mapa;
  let nejvyssi = 0;
  for (let x = 90; x < 170; x++) nejvyssi = Math.max(nejvyssi, bod(mezi, x, 100).vyska);
  assert.ok(haj > .7 && nejvyssi > .2 && nejvyssi < .75 * haj, `v osadě ${nejvyssi}, v háji ${haj}`);
});

test('Tráva nevleze do vody, na pláž, na skálu ani na led', () => {
  assert.equal(osad(krajina(80)), null);
  assert.equal(osad(krajina(30), { profil: { pas: 'led' } }), null);
  assert.equal(osad(krajina(30), { profil: { snih: 5 } }), null, 'nad sněžnou čárou');
  const svah = krajina(30);
  for (let k = 0; k < N * N; k++) svah.heights[k] = 10 + 8 * 1.4 * (k % N);
  assert.equal(osad(svah), null, 'na stěně');
  // Hloubka jezera je známá po uzlech, břeh po metrech.
  const jezero = osad(krajina(30, { hloubky: new Float32Array(N * N) }), { voda: x => x < 100 ? 1 : -2 }).mapa;
  assert.equal(bod(jezero, 90, 50).hustota, 0);
  assert.ok(bod(jezero, 110, 50).hustota > .9);
  const breh = osad(krajina(30, { heights: new Float32Array(N * N).fill(1) }), { teren: x => x < 100 ? .1 : 2 }).mapa;
  assert.equal(bod(breh, 90, 50).hustota, 0);
  assert.ok(bod(breh, 110, 50).hustota > .9);
});

test('Nad hranicí lesa je louka nízká a ke sněhu řídne', () => {
  const hory = osad(krajina(30), { profil: { hranice: 5, snih: 235 } }).mapa, m = bod(hory, 100, 100);
  assert.equal(m.druh, DRUH.tundra);
  blizko(m.vyska, .17, .02);
  blizko(m.hustota, .5, .02);
  // Výška hry je od místní hladiny, hranice lesa od moře.
  assert.equal(bod(osad(krajina(30, { waterLevel: 2000 })).mapa, 100, 100).druh, DRUH.tundra);
});

test('Pole má plodinu podle osevu a výšku podle snímku', () => {
  const vzrostle = osad(krajina(40, { vzrustPoli: new Uint8Array(N * N).fill(255) })).mapa;
  const mlade = osad(krajina(40, { vzrustPoli: new Uint8Array(N * N).fill(1) })).mapa;
  const cekane = { [DRUH.obili]: .92, [DRUH.kukurice]: 2.25, [DRUH.slunecnice]: 1.6 };
  const videne = new Set();
  for (let z = 4; z < DIL; z += 12) for (let x = 4; x < DIL; x += 12) {
    const a = bod(vzrostle, x, z), b = bod(mlade, x, z), k = zahon(x + .5, z + .5, false).druh;
    assert.equal(a.druh, [DRUH.obili, DRUH.kukurice, DRUH.slunecnice][k]);
    blizko(a.vyska, cekane[a.druh], .03);
    blizko(b.vyska, cekane[a.druh] * .13, .03);
    assert.ok(b.hustota < .65 && a.hustota > .95);
    videne.add(a.druh);
  }
  assert.ok(videne.size > 1);
  // V tropech je rýže, slunečnice ne.
  const tropy = osad(krajina(40), { profil: { pas: 'tropy', podnebi: PODNEBI.kongo } }).mapa;
  for (let k = 3; k < tropy.length; k += 4) assert.ok([0, DRUH.ryze, DRUH.kukurice].includes(tropy[k]));
});

test('Každé stéblo má v poli své pořadí i všechny rohy', () => {
  for (const u of UROVNE) {
    const b = poleStebel(u), stebla = new Map();
    assert.equal(b.length, 4 * u.pole ** 2 * u.stebel * u.troj * 3);
    for (let k = 0; k < b.length; k += 4) {
      assert.ok(b[k] < u.pole && b[k + 1] < u.pole);
      // Stejně si pořadí a roh rozloží stínovací program.
      const poradi = b[k + 2] + 256 * (b[k + 3] >> 5), roh = b[k + 3] & 31, id = b[k] + 8 * b[k + 1] + 64 * poradi;
      assert.ok(poradi < u.stebel);
      stebla.set(id, (stebla.get(id) || 0) | 1 << roh);
    }
    assert.equal(stebla.size, u.pole ** 2 * u.stebel);
    const vsechny = u.troj === 3 ? 0b111111111 : 0b111000000000;
    for (const v of stebla.values()) assert.equal(v, vsechny);
  }
});

const rozdel = (oko, dosah, vidi = () => true, roste = () => true) => {
  const pole = [];
  rozdelPole(oko, 0, dosah, vidi, roste, (l, x, z) => pole.push({ l, x, z, s: UROVNE[l].pole }));
  return pole;
};
test('Pole pokryjí okolí beze zbytku, jednou a s dostatkem stébel', () => {
  for (const oko of [{ x: .3, y: 1.7, z: -.6 }, { x: -301.4, y: 4, z: 77.7 }, { x: 12, y: 48, z: 9 }]) {
    const dosah = 118, pole = rozdel(oko, dosah), h = Math.max(0, oko.y - 3), pokryto = new Map();
    for (const p of pole) {
      for (let j = 0; j < p.s; j++) for (let i = 0; i < p.s; i++) {
        const id = p.x + i + ',' + (p.z + j);
        assert.ok(!pokryto.has(id), 'dvakrát ' + id);
        pokryto.set(id, p.l);
      }
      const dx = Math.max(p.x - oko.x, 0, oko.x - p.x - p.s), dz = Math.max(p.z - oko.z, 0, oko.z - p.z - p.s);
      assert.ok(UROVNE[p.l].stebel >= hustotaStebel(Math.hypot(dx, dz, h)) * .99, 'málo stébel');
    }
    for (let a = 0; a < 6.28; a += .1) for (let r = 0; r < Math.sqrt(dosah ** 2 - h ** 2) - .1; r += 1.7) {
      const x = Math.floor(oko.x + r * Math.cos(a)), z = Math.floor(oko.z + r * Math.sin(a));
      assert.ok(pokryto.has(x + ',' + z), 'díra ' + x + ' ' + z);
    }
    // Víc polí jedné úrovně už se do vyhrazené paměti nevejde.
    for (let l = 0; l < UROVNE.length; l++) assert.ok(pole.filter(p => p.l === l).length <= 640);
  }
  assert.equal(rozdel({ x: 0, y: 200, z: 0 }, 118).length, 0, 'z výšky se stébla nekreslí');
});

test('Mimo záběr a na holé zemi žádné pole nevznikne', () => {
  const oko = { x: 0, y: 1.7, z: 0 };
  const vpravo = rozdel(oko, 74, (x, z, s) => x + s > 0);
  assert.ok(vpravo.length && vpravo.every(p => p.x + p.s > 0));
  const zahon_ = rozdel(oko, 74, undefined, (x, z, s) => x < 10 && x + s > 2 && z < 10 && z + s > 2);
  assert.ok(zahon_.length && zahon_.every(p => p.x < 10 && p.z < 10 && p.x + p.s > 2 && p.z + p.s > 2));
  assert.equal(rozdel(oko, 74, undefined, () => false).length, 0);
});

test('Kvádr pole obsáhne svah i vzrostlé trsy', () => {
  let kvadr;
  const teren = (x, z) => .5 * x + .2 * z, pole = kod => poleVZaberu({ intersectsBox: b => { kvadr = b; return true; } }, teren, () => kod);
  for (const kod of [39, 111, 237]) {
    const vrch = 2.6 * (kod / 255) ** 2;
    assert.ok(pole(kod)(16, -8, 8));
    assert.ok(kvadr.min.y <= teren(16, -8) && kvadr.max.y >= teren(24, 0) + 1.3 * vrch, `${kvadr.min.y} ${kvadr.max.y}`);
    assert.ok(kvadr.max.y < teren(24, 0) + .25 + 2.4 * vrch);
    for (const [od, k, o] of [[16, 24, 'x'], [-8, 0, 'z']]) assert.ok(kvadr.min[o] < od - .3 * vrch && kvadr.max[o] > k + .3 * vrch && kvadr.min[o] > od - .3 - vrch);
  }
});

test('V záběru nechybí žádné stéblo a za zády se žádné nepočítá', () => {
  const teren = (x, z) => .32 * x - .11 * z, kamera = new PerspectiveCamera(60, 16 / 9, .1, 500), zaber = new Frustum(), bod = new Vector3();
  for (const [kod, vrch] of [[39, .07], [111, .5], [237, 2.25]]) for (const [otoceni, sklon] of [[0, 0], [2.2, -.35], [4.4, .2]]) {
    kamera.position.set(3.4, teren(3.4, -8.2) + 1.7, -8.2);
    kamera.rotation.set(sklon, otoceni, 0, 'YXZ');
    kamera.updateMatrixWorld();
    zaber.setFromProjectionMatrix(new Matrix4().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    const pokryto = new Set(), vsude = [], oko = kamera.position, poli = [];
    rozdelPole(oko, teren(oko.x, oko.z), 60, poleVZaberu(zaber, teren, () => kod), () => true, (l, x, z) => {
      const s = UROVNE[l].pole;
      poli.push([l, s]);
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) pokryto.add(x + i + ',' + (z + j));
    });
    rozdelPole(oko, teren(oko.x, oko.z), 60, () => true, () => true, l => vsude.push(l));
    // Pata, prostředek i nakloněná špička každého stébla, které je v obraze.
    for (let z = -60; z < 45; z += .7) for (let x = -50; x < 60; x += .7) for (const [dx, y] of [[0, 0], [.1 * vrch, .5 * vrch], [-.3 * vrch, vrch]]) {
      bod.set(x + dx, teren(x, z) + y, z);
      if (bod.distanceTo(oko) > 55 || !zaber.containsPoint(bod)) continue;
      assert.ok(pokryto.has(Math.floor(x) + ',' + Math.floor(z)), `chybí ${x.toFixed(1)} ${z.toFixed(1)}`);
    }
    // Záběr je široký 91°. Vysoký porost přesahuje, nízký trávník skoro ne.
    assert.ok(poli.length < vsude.length * (kod === 39 ? .36 : .5), `${poli.length} z ${vsude.length}`);
    if (kod === 39 && !sklon) assert.ok(poli.filter(([l]) => l === 0).length < 26, 'pod dolním okrajem obrazu se skoro nic nepočítá');
  }
});

test('Stébel ubývá s dálkou a úsporný režim kreslí jen okolí', () => {
  assert.equal(hustotaStebel(0), NEJVIC);
  for (let d = 0; d < 118; d += 3) assert.ok(hustotaStebel(d + 3) < hustotaStebel(d));
  for (const [i, u] of UROVNE.entries()) assert.ok(u.stebel >= hustotaStebel(i ? UROVNE[i - 1].dal : 0) * .99, 'úroveň ' + i);
  assert.ok(UROVNE.at(-1).dal >= dosahTravy(2, false));
  assert.ok(dosahTravy(0, false) < dosahTravy(1, false) && dosahTravy(1, false) < dosahTravy(2, false));
  assert.equal(dosahTravy(0, true), 0);
  assert.ok(dosahTravy(1, true) < dosahTravy(0, false));
});

test('Kameny jsou nízké, zčásti v zemi a barvu berou z okolí', () => {
  const g = trsPodrostu(5, false), { position: p, color: c, normal: n, zila, rust } = g.attributes;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  assert.ok(max.y > .08 && max.y < .3, 'vrchol ' + max.y);
  assert.ok(min.y < 0, 'kámen leží na zemi jen bodem');
  for (let i = 0; i < p.count; i++) {
    // Číslo žilnatiny 3 říká programu, že jde o kámen. Vlastní barvu nemá, jen stín u země.
    assert.equal(zila.getX(i), 3);
    assert.equal(rust.getX(i), 0);
    assert.ok(c.getX(i) === c.getY(i) && c.getY(i) === c.getZ(i) && c.getX(i) <= 1);
    blizko(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), 1, 1e-5);
  }
  g.dispose();
});
