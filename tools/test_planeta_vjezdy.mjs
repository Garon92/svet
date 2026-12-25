import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from './tvrzeni.mjs';
import { rozdelPozemky } from '../assets/planeta/pozemky.js';
import { zvykPlotu } from '../assets/planeta/ploty-zeme.js';
import { plotyDomu, maPozemek } from '../assets/planeta/ploty-domu.js';
import { vjezdyDomu, udajeVjezdu, snizenyObrubnik } from '../assets/planeta/vjezdy.js';
import { VJEZDY_ZEMI } from '../assets/planeta/vjezdy-zeme.js';
import { kresliVjezd, vrataGaraze } from '../assets/planeta/vjezd-kresba.js';
import { povrchCesty } from '../assets/planeta/meritko.js';
import { rozdelPruh } from '../assets/planeta/domy.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { popisVjezdu } from '../assets/planeta/ploty-popisy.js';

const obdelnik = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const dum = (x0, z0, x1, z1, styl, navic = {}) => ({ p:obdelnik(x0, z0, x1, z1), x0, x1, z0, z1, y:5.2, min:0, vyska:5, arch:typ.vila, stit:true, styl, ...navic });
const ulice = (p, w = 6, navic = {}) => ({ p, w, trida:'minor', podtrida:'residential', povrch:'paved', ...navic });
// Dvě ulice a mezi nimi dvě řady domů zády k sobě. Před domem je 5,2 m, mezi domy sedm.
function ctvrt({ posun = 0, domu = 34, od = -289, osa = 34, zlom = 0, jeUlice = {}, navic = () => ({}), dalsi = [] } = {}) {
  const domy = [];
  for (let i = 0; i < domu; i++) for (const [z0, z1] of [[-24, -15], [15, 24]]) {
    const x = od + 17 * i;
    domy.push(dum(x - posun, z0, x + 10 - posun, z1, (.137 + .311 * i + (z0 > 0 ? .53 : 0)) % 1, navic(i, z0)));
  }
  const cesty = [...[-osa, osa].map(z => ulice(Array.from({ length:9 }, (_, i) => [-400 + 100 * i - posun, z + (i % 2) * zlom * Math.sign(z)]), 6, jeUlice)), ...dalsi];
  return { domy, cesty };
}
function svet(stat, { posun = 0, obraz, teren = () => 5, data:vic = {}, kolem = {}, ...jak } = {}) {
  const { domy, cesty } = ctvrt({ posun, ...jak }), z = zvykPlotu(stat), deleni = rozdelPozemky({ domy, cesty, vhodny:maPozemek, dvur:z.dvur, odstup:z.odstup });
  const data = { origin:[10 + posun / (111320 * Math.cos(50 * Math.PI / 180)), 50], posunSveta:[posun, 0], spawn:[0, 34], ploty:[], hriste:[], parkoviste:[], ...vic };
  const J = vjezdyDomu({ data, stat, cesty, deleni:() => deleni, obraz, teren, pricka:!!z.pricka, ...kolem });
  const vse = deleni.bloky.flatMap(b => J.blok(b)), pozemku = deleni.bloky.reduce((n, b) => n + deleni.spocti(b).pozemky.filter(P => P.oploceny && P.celo).length, 0);
  return { domy, cesty, data, deleni, J, vse, pozemku, podil:vse.length / pozemku };
}
const uvnitr = (d, x, z, o = .05) => x > d.x0 + o && x < d.x1 - o && z > d.z0 + o && z < d.z1 - o;
const naPruhu = (V, t, s) => { const [a, b] = V.rohy, [l, r] = V.paty, k = .5 + s / V.W; return [0, 1].map(i => (a[i] + (b[i] - a[i]) * k) * (1 - t) + (l[i] + (r[i] - l[i]) * k) * t); };

test('Vjezd vede od domu k chodníku, nezasahuje do staveb a podíl odpovídá počtu aut v zemi', () => {
  for (const [stat, od, po] of [['USA', .6, 1], ['GBR', .35, .95], ['CZE', .3, .9], ['KEN', .01, .3], ['MLI', 0, .2]]) {
    const { vse, podil, domy, pozemku } = svet(stat);
    assert.ok(pozemku > 63, `${stat} pozemků ${pozemku}`);
    assert.ok(podil >= od && podil <= po, `${stat} ${podil}`);
    for (const V of vse) {
      assert.ok(V.W > 2.3 && V.W < 5.8 && [...V.rohy.flat(), ...V.paty.flat(), V.s, V.pul].every(Number.isFinite), stat);
      for (const t of [0, .25, .5, .75, 1]) for (const s of [-.45, 0, .45]) { const [x, z] = naPruhu(V, t, s * V.W); assert.ok(!domy.some(d => uvnitr(d, x, z)), `${stat} vjezd v domě ${x} ${z}`); }
      // Vnější kraj chodníku je 31 − 1,53 m od osy bloku, pruh k němu dosáhne a dál už ne.
      for (const [, z] of V.paty) assert.ok(Math.abs(Math.abs(z) - (31 - 1.53 - .02)) < .03, `${stat} pata ${z}`);
      assert.ok(V.do_[2] > 4.9, `${stat} délka ${V.do_[2]}`);
    }
  }
});

// Trávník, na něm místa, která vybere druh(x, z, dům): barva, nebo nic.
function snimek(druh, jak) {
  const n = 1024, krok = 1.5, rgba = new Uint8ClampedArray(4 * n * n), { domy } = ctvrt(jak);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * krok, z = (j + .5 - n / 2) * krok;
    let barva;
    if (Math.abs(z) > 14 && Math.abs(z) < 33) for (const d of domy) if (!barva && Math.sign(d.z0) === Math.sign(z) && Math.abs(x - d.x0 - 5) < 12) barva = druh(x, z, d);
    rgba.set([...(barva || [96, 121, 66]), 255], 4 * (i + n * j));
  }
  return { rgba, n, krok, dx:0, dz:0 };
}
const DLAZBA = [158, 154, 149];

test('Letecký snímek ukáže, kudy vjezd vede', () => {
  // Dlažba leží vždy na straně s vyšším x, hned vedle domu.
  const { vse, podil } = svet('GBR', { obraz:snimek((x, z, d) => x > d.x1 + .2 && x < d.x1 + 3.3 && Math.abs(z) < 30 && DLAZBA) }), bez = svet('GBR');
  const spravne = q => q.vse.filter(V => { const d = V.P.d; return V.x > d.x1 && V.x < d.x1 + 3.5; }).length / q.vse.length;
  assert.ok(podil > .8 && podil > bez.podil && spravne({ vse }) > .9 && spravne(bez) < .75, `${podil} ${bez.podil} ${spravne({ vse })} ${spravne(bez)}`);
  assert.ok(vse.filter(V => V.foto).length > .6 * vse.length);
  assert.ok(vse.filter(V => V.W > 4).length < .1 * vse.length, 'úzký pruh není pro dvě auta');
});

test('Na snímku se pozná široký vjezd a bazén ani stín se za dlažbu nepočítá', () => {
  const siroky = svet('GBR', { obraz:snimek((x, z, d) => x > d.x0 + 1 && x < d.x0 + 7 && DLAZBA) }).vse;
  assert.ok(siroky.filter(V => V.W > 4 && Math.abs(V.x - V.P.d.x0 - 4) < 1.2).length > .7 * siroky.length, `široký ${siroky.filter(V => V.W > 4).length} z ${siroky.length}`);
  for (const barva of [[70, 170, 205], [34, 44, 52]]) {
    const { vse } = svet('GBR', { obraz:snimek((x, z, d) => x > d.x1 + .2 && x < d.x1 + 3.3 ? DLAZBA : x < d.x0 - .2 && x > d.x0 - 3.3 && Math.abs(z) < 27 && barva) });
    const vedle = vse.filter(V => V.x < V.P.d.x0).length / vse.length;
    assert.ok(vedle < .06, `${barva} ${vedle}`);
  }
  // Celý předek je vydlážděný. Kudy se jezdí, prozradí jen světlý nájezd přes trávník u silnice.
  const najezd = svet('GBR', { obraz:snimek((x, z, d) => Math.abs(z) < 30 ? [128, 126, 120] : x > d.x1 + .2 && x < d.x1 + 3.3 && [205, 203, 198]) }).vse;
  assert.ok(najezd.filter(V => V.x > V.P.d.x1 && V.x < V.P.d.x1 + 3.5).length > .7 * najezd.length, `nájezd ${najezd.filter(V => V.x > V.P.d.x1).length} z ${najezd.length}`);
});

test('Chodník zakreslený v mapě zvlášť dům od vozovky neodřízne', () => {
  // Vozovka je 9 m daleko, před ní vede samostatný chodník a za domy široká ulička.
  const podel = (z, w, navic) => ulice([-3, -2, -1, 0, 1, 2, 3].map(k => [130 * k, z]), w, navic);
  const chodniky = [-34.6, 34.6].map(z => podel(z, 1.65, { trida:'path', podtrida:'footway' })), ulicka = podel(0, 5, { trida:'service', podtrida:'alley' });
  const jak = { osa:40, jeUlice:{ kraje:Array.from({ length:9 }, () => [0, 0]) } }, bez = svet('USA', jak), s = svet('USA', { ...jak, dalsi:chodniky }), sUlickou = svet('USA', { ...jak, dalsi:[...chodniky, ulicka] });
  assert.ok(s.podil > .6 && s.podil > bez.podil - .15, `${s.podil} ${bez.podil}`);
  for (const V of s.vse) {
    assert.ok(V.osa.t.trida === 'minor' && V.paty.every(([, z]) => Math.abs(Math.abs(z) - 37.06) < .03), `pata ${V.paty}`);
    assert.ok(V.chodnik === 0 && snizenyObrubnik(V).length === 0);
    for (let k = 0; k < V.auta.length; k += 6) assert.ok(Math.abs(V.auta[k + 1]) < 33.6 - 2, 'auto nestojí na chodníku');
  }
  // Kde se vozovka za rovným chodníkem lomí, končí pruh u úseku, ke kterému opravdu vede.
  const lomena = svet('USA', { ...jak, zlom:8, dalsi:chodniky }).vse;
  assert.ok(lomena.length > 30);
  for (const V of lomena) for (const [x, z] of V.paty) assert.ok(Math.abs(Math.abs(z) - 37.06 - 8 * (1 - Math.abs((x + 400) / 100 % 2 - 1))) < .4, `zlom ${x} ${z}`);
  // Průčelí zůstane k ulici, i když je zadní ulička blíž.
  for (const b of sUlickou.deleni.bloky) for (const P of sUlickou.deleni.spocti(b).pozemky) if (P.celo) assert.ok(P.celo.nz * Math.sign(P.q.z) > .9, `průčelí ${P.q.x} ${P.q.z}`);
  // Pěšina v parku bez vozovky vjezd nedostane.
  assert.equal(svet('USA', { domu:8, dalsi:chodniky, osa:900 }).vse.length, 0);
});

test('Když dům stojí až u ulice, pruh nezačne uvnitř stavby', () => {
  // Každý třetí dům sahá až na hranici pozemku, některé stojí i kousek za ní.
  for (const kam of [29.2, 29.4, 30.2]) {
    const { vse, domy } = svet('USA', { navic:(i, z0) => {
      if (i % 3) return {};
      const x = -289 + 17 * i, [a, b] = z0 > 0 ? [15, kam] : [-kam, -15];
      return { p:obdelnik(x, a, x + 10, b), z0:a, z1:b };
    } });
    assert.ok(vse.length > 30, `${kam} vjezdů ${vse.length}`);
    // Vedle dlouhého domu zbývá sedm metrů, vjezd se tam často vejde.
    if (kam < 29.5) assert.ok(vse.filter(V => V.P.d.z1 - V.P.d.z0 > 10).length > 6, `${kam} u dlouhých`);
    for (const V of vse) {
      for (const t of [0, .3, .6, .9]) for (const s of [-.45, 0, .45]) { const [x, z] = naPruhu(V, t, s * V.W); assert.ok(!domy.some(d => uvnitr(d, x, z)), `${kam} vjezd v domě ${x} ${z}`); }
      for (let k = 0; k < V.auta.length; k += 6) for (const s of [-2.1, 0, 2.1]) assert.ok(!domy.some(d => uvnitr(d, V.auta[k] + s * V.auta[k + 2], V.auta[k + 1] + s * V.auta[k + 3])), `${kam} auto v domě`);
    }
  }
});

test('Ke garáži na zahradě vede vjezd až k vratům', () => {
  // Garáž stojí za domem u společné hranice, vraty do ulice.
  const { domy } = ctvrt(), garaze = [];
  for (const [k, d] of domy.entries()) if (k % 4 < 2) garaze.push(dum(d.x1 + .4, d.z0 > 0 ? 6 : -11, d.x1 + 3.3, d.z0 > 0 ? 11 : -6, .3, { kulna:'garaz', vyska:2.6 }));
  const cesty = ctvrt().cesty, vse = [...domy, ...garaze], D = rozdelPozemky({ domy:vse, cesty, vhodny:maPozemek });
  const J = vjezdyDomu({ data:{ origin:[14, 50], posunSveta:[0, 0] }, stat:'CZE', cesty, deleni:() => D, teren:() => 5, pricka:true });
  const V = D.bloky.flatMap(b => J.blok(b)), k = V.filter(v => v.kGarazi);
  assert.ok(k.length > .8 * garaze.length, `${k.length} z ${garaze.length}`);
  for (const v of k) {
    const g = v.P.domy.find(d => d.kulna);
    assert.ok(Math.abs(v.od[0] - (g.x0 + g.x1) / 2) < .4, 'osa vrat');
    assert.ok(Math.abs(Math.abs(v.od[1]) - 11) < .05, `konec u vrat ${v.od[1]}`);
  }
  // Garáž, která stojí až na chodníku, má vrata rovnou do ulice a pruh skrz ni nevede.
  const uUlice = domy.map(d => dum(d.x1 + .4, d.z0 > 0 ? 23.6 : -29.6, d.x1 + 3.3, d.z0 > 0 ? 29.6 : -23.6, .3, { kulna:'garaz', vyska:2.6 }));
  const D2 = rozdelPozemky({ domy:[...domy, ...uUlice], cesty, vhodny:maPozemek }), J2 = vjezdyDomu({ data:{ origin:[14, 50], posunSveta:[0, 0] }, stat:'CZE', cesty, deleni:() => D2, teren:() => 5, pricka:true });
  for (const v of D2.bloky.flatMap(b => J2.blok(b))) for (const t of [.05, .3, .6, .9]) for (const s of [-.4, 0, .4]) { const [x, z] = naPruhu(v, t, s * v.W); assert.ok(!uUlice.some(d => uvnitr(d, x, z)), `vjezd skrz garáž ${x} ${z}`); }
});

test('Garážová vrata stojí v ose vjezdu a jen v zemích, kde bývají v průčelí', () => {
  const sVraty = stat => svet(stat).vse.filter(V => V.P.d.vrataGaraze);
  const usa = sVraty('USA');
  assert.ok(usa.length > 8, `${usa.length}`);
  for (const V of usa) {
    const { i, s, w } = V.P.d.vrataGaraze, { p } = V.P.d, [a, b] = [p[i], p[(i + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const x = a[0] + (b[0] - a[0]) * s / l;
    assert.ok(Math.abs(a[1] - b[1]) < .01 && Math.sign(a[1]) === Math.sign(V.n[1]) && s - w / 2 > .2 && s + w / 2 < l - .2);
    assert.ok(Math.abs(x - V.od[0]) < .05 && w <= V.W + .1, `${x} ${V.od[0]}`);
  }
  assert.equal(sVraty('MLI').length + sVraty('RUS').length, 0);
});

test('Auta stojí na vjezdu před domem, na svahu a na místě přistání ne', () => {
  const kontrola = s => { let n = 0; for (const V of s.vse) for (let i = 0; i < V.auta.length; i += 6) {
    const [x, z, dx, dz, barva, pricny] = V.auta.slice(i, i + 6);
    n++;
    assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < .01 && Math.abs(dz) > .98 && barva >= 0 && barva < 1 && Math.abs(pricny) < .12);
    for (const k of [-2.1, 0, 2.1]) assert.ok(!s.domy.some(d => uvnitr(d, x + k * dx, z + k * dz)), `auto v domě ${x} ${z}`);
    assert.ok(Math.abs(z) + 2.2 < 29.6, `auto na chodníku ${z}`);
  } return n; };
  const usa = kontrola(svet('USA'));
  assert.ok(usa > 25 && kontrola(svet('MLI')) < 6);
  assert.equal(kontrola(svet('USA', { teren:(x, z) => 60 + .24 * z })), 0);
  const u = svet('USA').vse.find(V => V.auta.length), [x, z] = u.auta, s = svet('USA', { data:{ spawn:[x, z] } });
  for (const V of s.vse) for (let i = 0; i < V.auta.length; i += 6) assert.ok(Math.hypot(V.auta[i] - x, V.auta[i + 1] - z) > 3.5);
});

test('Vjezd nevede přes parkoviště, plot ani sloup z mapy a zakreslený příjezd nezdvojí', () => {
  const vse = svet('USA').vse.length;
  assert.equal(svet('USA', { kolem:{ zabrano:() => true } }).vse.length, 0);
  assert.equal(svet('USA', { kolem:{ plot:() => true } }).vse.length, 0);
  // Sloup veřejného osvětlení stojí před každým vjezdem, pruh se mu vyhne.
  const sloupy = svet('USA').vse.map(V => naPruhu(V, .9, 0)), s = svet('USA', { kolem:{ body:(x, z, r) => sloupy.filter(q => Math.hypot(q[0] - x, q[1] - z) < r) } });
  assert.ok(s.vse.length > .12 * vse, `${s.vse.length} z ${vse}`);
  for (const V of s.vse) for (const [x, z] of sloupy) if (Math.sign(z) === Math.sign(V.do_[1])) assert.ok(Math.abs(x - V.do_[0]) > V.W / 2 + .1, `sloup ve vjezdu ${x} ${V.do_[0]}`);
  const { domy } = ctvrt(), prijezdy = domy.filter(d => d.z0 > 0).map(d => ulice([[d.x1 + 2, 34], [d.x1 + 2, 18]], 3, { trida:'service', podtrida:'driveway' }));
  const m = svet('USA', { dalsi:prijezdy });
  assert.ok(m.vse.length > 15 && m.vse.every(V => V.do_[1] < 0));
});

test('Plot nechá vjezdu mezeru a ta má podle zvyku vrata', () => {
  for (const stat of ['RUS', 'GBR', 'CZE', 'ZAF']) {
    const { domy, cesty } = ctvrt(), profil = { stat, pas:'mirne', region:'stred', fasady:[0xe0d8c8] };
    const data = { origin:[10, 50], posunSveta:[0, 0], spawn:[0, 34], ploty:[], hriste:[], parkoviste:[] }, P = plotyDomu({ data, domy, cesty, profil, teren:() => 5 });
    const kusy = [], vjezdy = new Set(); let vrat = 0;
    for (let a = -3; a <= 2; a++) for (let b = -2; b <= 1; b++) { kusy.push(...P.dil(a, b)); for (const V of P.vjezdy.dil(a, b)) vjezdy.add(V); }
    assert.ok(vjezdy.size > 12, `${stat} ${vjezdy.size}`);
    for (const V of vjezdy) for (const q of kusy) for (const k of [.2, .5, .8]) {
      const x = q.a[0] + (q.b[0] - q.a[0]) * k - V.od[0], z = q.a[1] + (q.b[1] - q.a[1]) * k - V.od[1], dx = V.do_[0] - V.od[0], dz = V.do_[1] - V.od[1], l = Math.hypot(dx, dz), t = (x * dx + z * dz) / l;
      if (t < .3 || t > l || Math.abs(x * dz - z * dx) / l > V.W / 2 - .25) continue;
      assert.equal(q.druh, 'vrata', `${stat} přes vjezd vede ${q.druh}`);
      vrat++;
    }
    assert.ok(vrat > 4, `${stat} vrat ${vrat}`);
  }
});

test('Dvůr za zdí mívá vrata častěji tam, kde mají lidé víc peněz', () => {
  // Hodnota HDP je v tabulce ve statisících dolarů. Záměna jednotek by udělala ze všech zemí chudé.
  const podil = stat => {
    const { domy, cesty } = ctvrt(), data = { origin:[45, 24], posunSveta:[0, 0], spawn:[0, 34], ploty:[], hriste:[], parkoviste:[] };
    const P = plotyDomu({ data, domy, cesty, profil:{ stat, pas:'mirne', region:'stred', fasady:[0xe0d8c8] }, teren:() => 5, zabrano:() => true }), linie = new Set();
    for (let a = -3; a <= 2; a++) for (let b = -2; b <= 1; b++) for (const q of P.dil(a, b)) if (q.druh === 'vrata') linie.add(Math.round(q.a[0] / 17) + '/' + Math.sign(q.a[1]));
    return linie.size / domy.length;
  };
  const [bohaty, chudy] = [podil('GAB'), podil('NER')];
  assert.ok(bohaty > .1 && chudy < .5 * bohaty, `${bohaty} ${chudy}`);
});

test('Vedlejší svět má vjezdy i auta na stejných místech', () => {
  const popis = (s, posun) => new Set(s.vse.map(V => [Math.round(5 * (V.x + posun)), Math.round(5 * V.z), Math.round(10 * V.W), V.povrch, V.auta.length].join()));
  const A = popis(svet('USA', { domu:14, od:0 }), 0), B = popis(svet('USA', { domu:14, od:0, posun:1024 }), 1024), spolecne = [...A].filter(k => B.has(k)).length;
  assert.ok(spolecne > .93 * A.size && Math.abs(A.size - B.size) < 3, `${spolecne} z ${A.size}, ${B.size}`);
});

test('Pod nohama je pruh i snížený obrubník stejně vysoko jako na obrázku', () => {
  const { vse, cesty } = svet('USA'), data = { trasy:cesty.map(c => ({ ...c, trida:'minor' })), heights:new Float32Array(9).fill(5), size:3, step:1000, origin:[10, 50] };
  const P = povrchCesty(data), V = vse.find(v => v.chodnik && v.W < 3.2), [x, z] = V.do_, smer = Math.sign(z), radek = udajeVjezdu(V);
  assert.equal(radek.length, 9);
  const chodnik = [x, smer * 30.2], mimo = P(...chodnik);
  P.vjezdy('0,0', Float32Array.from(vse.flatMap(udajeVjezdu)));
  assert.ok(mimo > .14 && Math.abs(P(...chodnik) - .058) < .01, `${mimo} ${P(...chodnik)}`);
  for (const v of vse) assert.ok(Math.abs(P(v.x, v.z) - .05) < 1e-6 && Math.abs(P(v.do_[0], Math.sign(v.do_[1]) * 30.2) - .058) < .01, 'každý vjezd');
  assert.equal(P(x + V.W / 2 + 40, smer * 27), 0);
  // Tentýž díl v jiném detailu výšky nezdvojí a prázdný díl nic nerozbije.
  P.vjezdy('0,0', Float32Array.from(vse.flatMap(udajeVjezdu)));
  P.vjezdy('1,0', undefined);
  assert.ok(Math.abs(P(...chodnik) - .058) < .01);
});

test('U zlomu ulice pokračuje snížený obrubník na sousedním úseku', () => {
  const t = { p:[[0, 0], [20, 0], [50, 0], [60, 0]] }, V = (s, i = 2) => ({ chodnik:1.5, pul:1.6, vlevo:true, s, osa:{ t, i, len:[0, 20, 30, 10][i] } });
  assert.deepEqual(snizenyObrubnik(V(15)), [{ i:2, s:15, pul:1.6, vlevo:true }]);
  assert.deepEqual(snizenyObrubnik(V(29)).map(q => [q.i, q.s]), [[2, 29], [3, -1]]);
  assert.deepEqual(snizenyObrubnik(V(1)).map(q => [q.i, q.s]), [[2, 1], [1, 21]]);
  assert.deepEqual(snizenyObrubnik(V(9, 3)).map(q => q.i), [3]);
  assert.deepEqual(snizenyObrubnik({ ...V(15), chodnik:0 }), []);
});

test('Tabulka povrchů obsahuje jen známé země a dává dohromady sto procent', () => {
  const staty = Object.keys(JSON.parse(readFileSync(new URL('../data/staty_info.json', import.meta.url)))), radky = VJEZDY_ZEMI.split(';');
  assert.ok(radky.length > 120 && new Set(radky.map(r => r.slice(0, 3))).size === radky.length);
  for (const r of radky) {
    const v = r.slice(3).split(',').map(Number);
    assert.ok(staty.includes(r.slice(0, 3)) && v.length === 5 && v.every(x => x >= 0) && Math.abs(v.reduce((a, b) => a + b) - 100) < 4, r);
  }
  const povrchy = stat => { const o = {}, { vse } = svet(stat); for (const V of vse) o[V.povrch] = (o[V.povrch] || 0) + 1 / vse.length; return o; };
  assert.ok((povrchy('POL').paving_stones || 0) > (povrchy('USA').paving_stones || 0));
});

test('Pruh i vrata mají platné souřadnice a dívají se správným směrem', () => {
  const { vse, domy } = svet('USA'), teren = () => 5;
  let trojuhelniku = 0;
  for (const V of vse) {
    const body = [];
    kresliVjezd(V, 8, { barva:h => h, teren, rozdelPruh, bod:(...b) => body.push(b) });
    assert.ok(body.length >= 6 && body.length % 3 === 0 && body.flat().every(Number.isFinite));
    for (let i = 0; i < body.length; i += 3) {
      const [a, b, c] = body.slice(i, i + 3), normala = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      assert.ok(normala > -1e-9, 'pruh leží rubem nahoru');
      assert.ok([a, b, c].every(q => q[1] >= 5.049 && q[1] <= 5.054));
      trojuhelniku++;
    }
  }
  assert.ok(trojuhelniku < 14 * vse.length);
  for (const d of domy) if (d.vrataGaraze) {
    const { i, s, w } = d.vrataGaraze, [a, b] = [d.p[i], d.p[(i + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    // Vnější normála zdi obdélníku.
    const mx = (d.x0 + d.x1) / 2, mz = (d.z0 + d.z1) / 2, ven = Math.sign(-uz * (a[0] - mx) + ux * (a[1] - mz)) || 1, f = { x:a[0], z:a[1], ux, uz, nx:-uz * ven, nz:ux * ven };
    const body = [], kody = [];
    vrataGaraze({ ...d, y:12 }, f, 'USA', (...q) => body.push(q), h => h, teren, { dvere:(...k) => kody.push(k) });
    assert.ok(body.length === 12 && body.flat().every(Number.isFinite) && kody[0][0] % 10 === 8 && kody.at(-1).join() === '0,0');
    const [x, , z] = body.at(-1), podel = (x - a[0]) * ux + (z - a[1]) * uz;
    assert.ok(Math.abs(podel - (s - w / 2)) < .01 && (x - a[0]) * f.nx + (z - a[1]) * f.nz > .03, 'vrata jsou před zdí');
  }
});

test('Karta vjezdu poví, co hra viděla na snímku a co odhaduje', () => {
  const texty = ['asphalt', 'concrete', 'paving_stones', 'gravel', 'dirt'].flatMap(povrch => [true, false].map(foto => popisVjezdu({ povrch, foto })));
  assert.equal(new Set(texty.map(t => t.nazev + t.popis + t.puvod)).size, 10);
  for (const t of texty) assert.ok(!/undefined/.test(t.nazev + t.popis + t.puvod) && /odhad/i.test(t.puvod));
});
