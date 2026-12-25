import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from './tvrzeni.mjs';
import { rozdelPozemky, vPasu } from '../assets/planeta/pozemky.js';
import { zvykPlotu, vyberPlot, zemePlotu, druhyPlotu } from '../assets/planeta/ploty-zeme.js';
import { plotyDomu, plotyZMapy, kolizePozemku } from '../assets/planeta/ploty-domu.js';
import { kresliPloty, barvyPlotu, sluc } from '../assets/planeta/plot-kresba.js';
import { kolizePlotu } from '../assets/planeta/oploceni.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { popisPlotu } from '../assets/planeta/ploty-popisy.js';
import { zavazi } from '../assets/planeta/zivot-parkovani.js';
import { prekazky } from '../assets/planeta/prekazky.js';

const obdelnik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const dum = (x0, z0, x1, z1, styl, navic = {}) => ({ p:obdelnik(x0, z0, x1, z1), x0, x1, z0, z1, y:0, min:0, vyska:5, arch:typ.omitka, stit:true, styl, ...navic });
const ulice = (p, w = 6) => ({ p, w, trida:'minor', podtrida:'residential', povrch:'paved' });

// Dvě rovnoběžné ulice a mezi nimi dvě řady domů zády k sobě, jako v předměstí.
function ctvrt(posun = 0) {
  const domy = [];
  for (let i = 0; i < 6; i++) for (const [z0, z1] of [[-24, -15], [15, 24]])
    domy.push(dum(-48 + 17 * i - posun, z0, -38 + 17 * i - posun, z1, (.137 + .311 * i + (z0 > 0 ? .53 : 0)) % 1));
  const cesty = [ulice([[-300 - posun, -34], [300 - posun, -34]]), ulice([[-300 - posun, 34], [300 - posun, 34]]), ulice([[-70 - posun, -60], [-70 - posun, 60]]), ulice([[72 - posun, -60], [72 - posun, 60]])];
  return { domy, cesty };
}
const svet = (stat, posun = 0) => {
  const { domy, cesty } = ctvrt(posun), profil = { stat, pas:'mirne', region:'stred', fasady:[0xe0d8c8] };
  const data = { origin:[10 + posun / (111320 * Math.cos(50 * Math.PI / 180)), 50], posunSveta:[posun, 0], spawn:[0, 34], ploty:[], hriste:[], parkoviste:[] };
  return { domy, cesty, profil, data, ploty:plotyDomu({ data, domy, cesty, profil, teren:() => 5 }) };
};
const vsechny = P => { const ven = []; for (let a = -5; a <= 4; a++) for (let b = -5; b <= 4; b++) ven.push(...P.dil(a, b)); return ven; };

test('Pás kolem ulice má na každé straně vlastní šířku', () => {
  const s = { x:0, z:0, dx:10, dz:0, len:10 };
  // Vlevo od osy je směr (dz, -dx), tedy k záporným z.
  const [od, po] = vPasu(5, -20, 0, 1, 40, s, 3, 2);
  assert.ok(Math.abs(od - 17) < .01 && Math.abs(po - 22) < .01, `${od} ${po}`);
  assert.equal(vPasu(5, 3, 1, 0, 4, s, 3, 2), null);
});

test('Řada domů: hranice uprostřed mezer, vpředu za chodníkem a vzadu mezi zahradami', () => {
  const { domy, cesty } = ctvrt(), V = rozdelPozemky({ domy, cesty });
  const { pozemky, linie } = V.spocti(V.blok(-10, 0));
  assert.equal(pozemky.length, 12);
  assert.ok(pozemky.every(P => P.domy.length === 1 && P.celo));
  // Boční hranice leží v půli sedmimetrové mezery, zadní ve středu bloku.
  const bocni = linie.filter(l => !l.osa && Math.abs(l.ax - l.bx) < .01).map(l => l.ax);
  for (let i = 0; i < 5; i++) assert.ok(bocni.some(x => Math.abs(x - (-34.5 + 17 * i)) < .05), `mezera ${i}`);
  assert.ok(linie.some(l => !l.osa && Math.abs(l.az) < .05 && Math.abs(l.bz) < .05), 'zadní hranice');
  // Přední plot stojí za krajem chodníku: půl vozovky, chodník a rezerva.
  const predni = linie.filter(l => l.osa && l.predni && Math.abs(l.az - l.bz) < .01);
  assert.ok(predni.length >= 12 && predni.every(l => Math.abs(Math.abs(l.az) - (34 - 3 - 1.53 - .25)) < .02));
  // Průčelí se dívá do své ulice.
  for (const P of pozemky) assert.equal(Math.sign(P.celo.nz), Math.sign(P.q.z));
});

test('Kůlna patří k domu a stavení kolem dvora jsou jeden pozemek', () => {
  const cesty = [ulice([[-200, 30], [200, 30]])];
  const domy = [dum(0, 0, 10, 9, .2), dum(12, 0, 15, 4, .4), dum(40, 0, 50, 9, .6)];
  const V = rozdelPozemky({ domy, cesty }), { pozemky } = V.spocti(V.blok(5, 5));
  assert.deepEqual(pozemky.map(P => P.domy.length).sort(), [1, 2]);
  const dvur = [dum(0, 0, 8, 4, .1), dum(0, 10, 8, 14, .3), dum(12, 0, 16, 9, .5), dum(60, 0, 70, 9, .7)];
  const D = rozdelPozemky({ domy:dvur, cesty, dvur:[27, 25, 6] }), W = rozdelPozemky({ domy:dvur, cesty });
  assert.equal(D.spocti(D.blok(5, 5)).pozemky.length, 2);
  assert.equal(W.spocti(W.blok(5, 5)).pozemky.length, 4);
});

test('Zvyklosti má každá země a podíly dávají celek', () => {
  const staty = Object.keys(JSON.parse(readFileSync(new URL('../data/staty_info.json', import.meta.url))));
  const zname = zemePlotu();
  assert.deepEqual(staty.filter(s => !zname.includes(s)), []);
  assert.equal(new Set(zname).size, zname.length);
  for (const s of staty) for (const pole of [zvykPlotu(s).predni, zvykPlotu(s).zadni]) {
    assert.ok(Math.abs(pole.reduce((a, q) => a + q.vaha, 0) - 1) < 1e-9);
    assert.ok(pole.every(q => q.druh === 'nic' || druhyPlotu[q.druh] && q.h[0] <= q.h[1] && q.h[0] > .3 && q.h[1] < 3.2), s);
  }
  const podil = (pole, ...druhy) => pole.filter(q => druhy.includes(q.druh)).reduce((s, q) => s + q.vaha, 0);
  // Trávník před americkým domem je otevřený, ruský dům stojí za plechem, saharský za zdí.
  assert.ok(podil(zvykPlotu('USA').predni, 'nic') > .8);
  assert.ok(podil(zvykPlotu('RUS').predni, 'plech', 'prkna', 'planky') > .55 && podil(zvykPlotu('RUS').predni, 'nic') < .1);
  assert.ok(podil(zvykPlotu('EGY').predni, 'omitka', 'tvarnice', 'kamen') > .8);
  assert.ok(podil(zvykPlotu('GBR').zadni, 'lamely') > .5 && podil(zvykPlotu('GBR').predni, 'zidka', 'zivy') > .5);
  assert.ok(podil(zvykPlotu('USA', true).zadni, 'tvarnice') > .4 && podil(zvykPlotu('USA').zadni, 'tvarnice') === 0);
  assert.equal(vyberPlot([{ druh:'nic', vaha:1 }], .4, .5).h, 0);
});

test('Žádný plot nestojí v domě ani na ulici a ke každému domu se dá dojít', () => {
  for (const stat of ['RUS', 'EGY', 'GBR', 'JPN', 'CZE', 'BRA']) {
    const { domy, ploty } = svet(stat), kusy = vsechny(ploty);
    assert.ok(kusy.length > 40, stat + ' ' + kusy.length);
    for (const q of kusy) for (const t of [0, .5, 1]) {
      const x = q.a[0] + (q.b[0] - q.a[0]) * t, z = q.a[1] + (q.b[1] - q.a[1]) * t;
      assert.ok(!domy.some(d => x > d.x0 + .05 && x < d.x1 - .05 && z > d.z0 + .05 && z < d.z1 - .05), `${stat} plot v domě ${x} ${z}`);
      assert.ok(Math.abs(Math.abs(z) - 34) > 3 && Math.abs(x + 70) > 3 && Math.abs(x - 72) > 3, `${stat} plot na vozovce ${x} ${z}`);
    }
    // Rozlévání z ulice po čtvrt metru: brankou se musí dostat ke zdi každého domu.
    const naraz = kolizePlotu(Array.from({ length:kolizePozemku(kusy).length / 8 }, (_, i) => kolizePozemku(kusy).subarray(8 * i, 8 * i + 8)));
    const N = 640, krok = .25, bylo = new Uint8Array(N * N), fronta = [[0, (34 + 80) / krok | 0]], v = i => -80 + (i + .5) * krok;
    fronta[0][0] = 80 / krok | 0;
    bylo[fronta[0][0] + N * fronta[0][1]] = 1;
    while (fronta.length) {
      const [i, j] = fronta.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const u = i + a, w = j + b, k = u + N * w;
        if (u < 0 || w < 0 || u >= N || w >= N || bylo[k]) continue;
        const x = v(u), z = v(w);
        if (naraz?.(x, z, 5, .26) || domy.some(d => x > d.x0 - .26 && x < d.x1 + .26 && z > d.z0 - .26 && z < d.z1 + .26)) continue;
        bylo[k] = 1;
        fronta.push([u, w]);
      }
    }
    for (const d of domy) {
      const z = d.z0 > 0 ? d.z1 + .7 : d.z0 - .7, k = Math.floor(((d.x0 + d.x1) / 2 + 80) / krok) + N * Math.floor((z + 80) / krok);
      assert.ok(bylo[k], `${stat}: k domu na ${d.x0}, ${d.z0} nevede cesta`);
    }
  }
});

test('Vedlejší svět postaví stejné ploty', () => {
  const popis = (s, posun) => new Set(vsechny(s.ploty).map(q => [Math.round(10 * (q.a[0] + posun)), Math.round(10 * q.a[1]), Math.round(10 * (q.b[0] + posun)), Math.round(10 * q.b[1]), q.druh, Math.round(100 * q.h)].join()));
  const A = popis(svet('UKR'), 0), B = popis(svet('UKR', 1024), 1024);
  const spolecne = [...A].filter(k => B.has(k)).length;
  assert.ok(spolecne > .97 * A.size && A.size === B.size, `${spolecne} z ${A.size}, ${B.size}`);
});

test('Materiál z mapy má přednost, jinak rozhodne zvyklost země', () => {
  const kus = (druh, navic) => ({ a:[0, 0], b:[4, 0], y0:1, y1:1, druh, h:1.6, linie:{ p:[[navic.x || 0, 0], [9, 0]] }, ...navic });
  const data = { origin:[14, 50], posunSveta:[0, 0] };
  const podoba = (stat, druh, navic = {}) => plotyZMapy([kus(druh, navic)], data, { stat }).kusy[0]?.druh;
  assert.equal(podoba('EGY', 'wall', { material:'brick' }), 'cihla');
  assert.equal(podoba('CZE', 'wall', { material:'stone' }), 'kamen');
  assert.equal(podoba('CZE', 'fence', { forma:'chain_link' }), 'pletivo');
  assert.equal(podoba('CZE', 'hedge'), 'zivy');
  assert.equal(podoba('CZE', 'fence', { h:3.15 }), 'pletivo');
  const druhy = (stat, druh) => new Set([...Array(40).keys()].map(x => podoba(stat, druh, { x:7 * x })));
  assert.ok(druhy('RUS', 'fence').has('plech') && !druhy('GBR', 'fence').has('plech'));
  assert.ok([...druhy('EGY', 'wall')].every(k => ['omitka', 'kamen', 'tvarnice'].includes(k)));
  // Malovaná zeď, zábradlí a hradby mají vlastní kresbu.
  const { kusy, zbytek } = plotyZMapy([kus('wall', { malba:'mural' }), kus('railing', {}), kus('city_wall', {})], data, { stat:'CZE' });
  assert.deepEqual([kusy.length, zbytek.length], [0, 3]);
});

test('Kresba má souřadnice ve svém rozsahu, vzdálená je úsporná a stíny mají vrata i ploty', () => {
  for (const stat of ['RUS', 'MLI', 'GBR', 'JPN', 'CHL', 'CZE', 'AUS', 'KEN']) {
    const s = svet(stat), kusy = vsechny(s.ploty), pocty = [];
    for (const detail of [true, false]) {
      let bodu = 0, udaje = null;
      const predmety = [];
      kresliPloty(kusy, detail, { barva:h => { assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffff, `${stat} barva ${h}`); return h; }, stat, nater:barvyPlotu(s.profil), predmety, pozice:() => bodu / 3,
        udaj:(k, m) => { udaje = k === undefined ? null : [k, m]; if (udaje) assert.ok(k >= 0 && k < 21000 && m >= 0 && m < 32000); },
        bod:(x, y, z, c, u, v) => { bodu++; assert.ok([x, y, z, u, v].every(Number.isFinite) && u > -88.3 && u < -85.6 && udaje, `${stat} ${u}`); } });
      assert.equal(udaje, null);
      pocty.push(bodu / 3);
      // Karta předmětu pokryje celou síť bez mezer.
      assert.equal(predmety.reduce((n, p) => n + p.do - p.od, 0), bodu / 3);
    }
    assert.ok(pocty[1] < .5 * pocty[0] && pocty[0] < 40 * kusy.length, `${stat} ${pocty}`);
  }
});

test('Vzdálený plot drží výšku svahu, neuzavře vjezd a nezmění délku', () => {
  // Svah s hrbem: spojit se smí jen úseky, které leží skoro v přímce.
  const y = x => 5 + .02 * x + (Math.abs(x - 30) < 8 ? 1.4 * (1 - Math.abs(x - 30) / 8) : 0), linie = {}, kusy = [];
  for (let x = 0; x < 60; x += 2) {
    if (x === 14) { kusy.push({ a:[x, 0], b:[x + 2, 0], y0:y(x), y1:y(x + 2), druh:'vrata', sloh:'plech', w:2, h:1.9, linie, barva:{ los:.3, styl:.3 } }); continue; }
    kusy.push({ a:[x, 0], b:[x + 2, 0], y0:y(x), y1:y(x + 2), druh:'plech', h:1.9, linie, barva:{ los:.3, styl:.3 }, prubeh:x, navazuje:x > 0 && x !== 16, dalsi:x !== 12 && x < 58 });
  }
  const nakresli = detail => {
    const vrsek = [];
    kresliPloty(kusy, detail, { barva:h => h, stat:'RUS', nater:() => 0x808080, predmety:[], pozice:() => vrsek.length, udaj() {}, bod:(x, yy) => vrsek.push([x, yy]) });
    return vrsek;
  };
  const blizko = nakresli(true), daleko = nakresli(false);
  assert.ok(daleko.length < .4 * blizko.length, `${daleko.length} z ${blizko.length}`);
  for (const [x, yy] of daleko) if (yy > y(x) + 1.2) assert.ok(Math.abs(yy - y(x) - 1.9) < .35, `${x} ${yy - y(x)}`);
  const kraje = pole => [Math.min(...pole.map(b => b[0])), Math.max(...pole.map(b => b[0]))].map(x => Math.round(x) | 0);
  assert.deepEqual(kraje(daleko), kraje(blizko));
  // Plocha plotu od 12. do 14. metru končí u vrat a pokračuje až za nimi.
  assert.ok(daleko.some(b => b[0] === 14) && daleko.some(b => b[0] === 16));
});

test('Auto odhadnuté na místo plotu ustoupí, vedle plotu zůstane', () => {
  const K = prekazky({ domy:[] }), q = K.ploty('0,0', Float32Array.of(0, 0, 40, 0, 5, 5, 1.8, .05));
  const naraz = q.naraz, teren = () => 5, auto = (z, dx = 1, dz = 0) => ({ x:20, z, dx, dz });
  assert.ok(zavazi(auto(.4), naraz, teren) && zavazi(auto(0, 0, 1), naraz, teren) && zavazi(auto(2, 0, 1), naraz, teren));
  assert.ok(!zavazi(auto(1.4), naraz, teren) && !zavazi(auto(3, 0, 1), naraz, teren));
  assert.ok(q.x0 <= 0 && q.x1 >= 40 && K.naraz(20, .1, 5) && !K.naraz(20, .1, 7));
  assert.equal(K.ploty('0,0', null), undefined);
  assert.ok(!K.naraz(20, .1, 5));
});

test('Každý druh plotu má na kartě vlastní jméno a vysvětlení', () => {
  const karty = [...Object.keys(druhyPlotu), 'branka', 'vrata'].map(typ => popisPlotu({ typ, odhad:true }));
  assert.equal(new Set(karty.map(k => k.nazev)).size, karty.length);
  assert.equal(new Set(karty.map(k => k.popis)).size, karty.length);
  assert.ok(karty.every(k => k.puvod.includes('odhaduje') && !/undefined/.test(k.nazev + k.popis)));
  assert.ok(popisPlotu({ typ:'mriz', odhad:false }).puvod.startsWith('Oplocení je v mapě'));
  assert.equal(popisPlotu({ typ:'city_wall' }).nazev, 'Hradební zeď');
});

test('Po plotech nezůstávají pahýly bez opory', () => {
  for (const stat of ['PHL', 'ARG', 'RUS', 'EGY', 'GBR', 'JPN']) {
    const { domy, ploty } = svet(stat), kusy = vsechny(ploty);
    const kUsecce = (x, z, [a, b], [c, d]) => {
      const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
      return Math.hypot(x - a - t * u, z - b - t * v);
    };
    for (const q of kusy) {
      const delka = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
      if (delka > 1.2) continue;
      // Krátký kus se vždy opírá o jiný plot nebo o dům, aspoň na jednom konci o další kus téhož plotu.
      const opreny = ([x, z]) => domy.some(d => d.p.some((a, i) => kUsecce(x, z, a, d.p[(i + 1) % 4]) < .9)) || kusy.some(r => r !== q && kUsecce(x, z, r.a, r.b) < .45);
      assert.ok(opreny(q.a) || opreny(q.b), `${stat} ${q.a} ${q.b}`);
    }
  }
});

test('Stín s mezerami dostanou jen ploty, kterými prosvítá slunce', () => {
  const deravy = new Set([10, 11, 12, 13, 16, 19]);
  for (const stat of ['RUS', 'JPN', 'ZAF', 'GBR', 'CZE', 'ARG']) {
    const s = svet(stat), kody = [];
    let udaj;
    const hranice = kresliPloty(vsechny(s.ploty), true, { barva:h => h, stat, nater:barvyPlotu(s.profil), predmety:[], pozice:() => kody.length / 3,
      udaj:k => { udaj = k; }, bod() { kody.push(Math.floor(udaj / 1000)); } });
    assert.ok(hranice > 0 && hranice < kody.length / 3, stat);
    assert.ok(!kody.slice(0, 3 * hranice).some(k => deravy.has(k)), stat + ': mříž mezi plnými ploty');
    const derave = kody.slice(3 * hranice).filter(k => deravy.has(k)).length;
    assert.ok(derave > .1 * (kody.length - 3 * hranice), stat);
  }
});

test('V dálce se spojí jen kusy plotu, které na sebe sahají', () => {
  const linie = {}, kus = (a, b, navazuje) => ({ a, b, y0:3, y1:3, druh:'zivy', h:1.5, linie, navazuje, barva:{ los:.4, styl:.4 } });
  // Živý plot z dílu odejde a vrátí se do něj jinudy, chybějící část leží v sousedním dílu.
  const zpet = [kus([0, 0], [6, 0], false), kus([6, 0], [12, 0], true), kus([12, 5], [6, 5], true), kus([6, 5], [0, 5], true)];
  assert.deepEqual(sluc(zpet).map(q => [q.a, q.b]), [[[0, 0], [12, 0]], [[12, 5], [0, 5]]]);
  // Konec druhé části přesně na začátku první by po spojení dal plot nulové délky bez směru.
  const tam = [kus([0, 0], [6, 0], false), kus([9, 0], [0, 0], true)];
  for (const detail of [false, true]) {
    const cisla = [];
    kresliPloty([...tam, kus([4, 4], [4, 4], false)], detail, { barva:h => h, stat:'MAR', nater:() => 0x808080, predmety:[], pozice:() => cisla.length / 3, udaj() {}, bod:(...v) => cisla.push(...v.slice(0, 3)) });
    assert.ok(cisla.length > 0);
    assert.ok(cisla.every(Number.isFinite), 'neplatný bod plotu');
  }
});
