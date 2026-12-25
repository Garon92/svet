// Střechy obyčejných domů: krov složený podle půdorysu, štíty, komíny a vikýře. Bez sítě.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { krov, stenyKrovu, stityKrovu, hrebenKrovu, okrajeKrovu } from '../assets/planeta/krov.js';
import { konecHrebene, maSikmou, sklonZeme, volbaKrovu } from '../assets/planeta/krov-domu.js';
import { sitStrechy, vyskaStrechy, svahyKrovu, hrebenDomu, krovDomu, sklonKrovu } from '../assets/planeta/strechy.js';
import { oznacBloky } from '../assets/planeta/bloky.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { indexBudov, vBudove } from '../assets/planeta/prostor.js';
import { pripravStrechy } from '../assets/planeta/vybaveni-strech.js';
import { kominyDomu, zvykKominu } from '../assets/planeta/kominy.js';
import { vikyreDomu, zvykPodkrovi } from '../assets/planeta/vikyre.js';
import { druhPole, BEZ_OKEN, PRAZDNE, NASOBEK } from '../assets/planeta/slepa-pole.js';
import { STRECHY_ZEMI } from '../assets/planeta/strechy-zeme.js';
import { typ } from '../assets/planeta/ctvrt.js';

const obdelnik = (x, z, l, w) => [[x, z], [x + l, z], [x + l, z + w], [x, z + w]];
const otoc = (p, u) => p.map(([x, z]) => [x * Math.cos(u) - z * Math.sin(u), x * Math.sin(u) + z * Math.cos(u)]);
const blizko = (a, b, tol = 1e-6, text = '') => assert.ok(Math.abs(a - b) <= tol, `${text} ${a} ≠ ${b}`);
const obsah = p => Math.abs(p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0)) / 2;
const profil = (stat, region = 'zapad', vic = {}) => ({ stat, region, valba: .6, fasady: [0xd9cdb4], strechy: [0x8a4b36], bod: [0, 50], ...vic });
const data = { origin: [0, 50], meta: {} }, rovina = () => 10;
const model = (b, p = profil('GBR')) => modelDomu({ id: 7, h: 8, tvar: 'gabled', ...b }, data, p, rovina);
const L = [[0, 0], [14, 0], [14, 6], [6, 6], [6, 13], [0, 13]], T = [[0, 0], [18, 0], [18, 7], [12, 7], [12, 13], [6, 13], [6, 7], [0, 7]];

// Výška střechy krovu v násobcích sklonu, jako nejvyšší svah nad bodem.
function vyska(k, x, z) {
  const { c, s } = k.z, u = x * c + z * s, v = z * c - x * s;
  let nej = -Infinity;
  for (const { telo, r } of k.plochy) {
    const strany = telo.map(([a, b], i) => { const [d, e] = telo[(i + 1) % telo.length]; return (d - a) * (v - b) - (e - b) * (u - a); });
    if (strany.every(t => t > -1e-7) || strany.every(t => t < 1e-7)) nej = Math.max(nej, r[0] * u + r[1] * v + r[2]);
  }
  return nej;
}

test('Krov zakryje celý půdorys, nikde nezeje díra a okap leží všude stejně vysoko', () => {
  for (const [p, volby] of [[obdelnik(0, 0, 12, 8), { konec: 'stit' }], [L, { konec: 'stit' }], [T, { konec: 'stit' }], [L, { konec: 'valba' }], [T, { konec: 'polovalba' }],
    [obdelnik(0, 0, 12, 8), { konec: 'valba', lomena: true }]]) for (const uhel of [0, .4, 2.3]) for (const obr of [false, true]) {
    let q = otoc(p, uhel);
    if (obr) q = q.slice().reverse();
    const k = krov(q, { ...volby, presah: .4, presahStitu: .2 });
    assert.ok(k, JSON.stringify(volby));
    const x = q.map(a => a[0]), z = q.map(a => a[1]);
    for (let i = 0; i < 160; i++) {
      const a = Math.min(...x) + (i * .618034 % 1) * (Math.max(...x) - Math.min(...x)), b = Math.min(...z) + (i * .754878 % 1) * (Math.max(...z) - Math.min(...z));
      if (!vBudove({ p: q }, a, b)) continue;
      const h = vyska(k, a, b);
      assert.ok(h > -1e-6 && h <= k.rozpon + 1e-6, `${JSON.stringify(volby)}: výška ${h}`);
    }
    // Okapy přečnívají, proto končí pod úrovní zdi, a to všechny stejně.
    const okapy = okrajeKrovu(k).filter(o => o.okap);
    if (!volby.lomena && volby.konec !== 'polovalba') for (const o of okapy) { blizko(o.ha, -.4, 1e-6, 'okap'); blizko(o.hb, -.4, 1e-6, 'okap'); }
    assert.ok(okapy.length >= 2);
  }
});

test('Zeď nad okapem vyplní přesně prostor pod střechou', () => {
  for (const [p, konec] of [[obdelnik(0, 0, 12, 8), 'stit'], [L, 'stit'], [T, 'stit'], [obdelnik(0, 0, 12, 8), 'polovalba']]) for (const presahStitu of [0, .25]) {
    const k = krov(p, { konec, presah: .4, presahStitu });
    for (const { i, usek: [od, a, do_, b] } of stenyKrovu(k)) {
      const [x, z] = p[i], [u, v] = p[(i + 1) % p.length], [cx, cz] = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
      const l = Math.hypot(u - x, v - z), t = (od + do_) / 2, X = x + (u - x) * t, Z = z + (v - z) * t;
      // O milimetr dovnitř, aby bod neležel přesně na hraně.
      const n = [-(v - z) / l, (u - x) / l], s = Math.sign(n[0] * (cx - X) + n[1] * (cz - Z)) || 1;
      blizko(vyska(k, X + n[0] * s * .001, Z + n[1] * s * .001), (a + b) / 2, .01, 'vrch zdi');
      assert.ok(od < do_ && a >= 0 && b >= 0);
    }
  }
});

test('Řadový dům má hřeben od společné zdi ke společné zdi, i když je hlubší než širší', () => {
  const rada = Array.from({ length: 5 }, (_, i) => ({ id: i, p: obdelnik(i * 5, 0, 5, 11), h: 8, tvar: undefined }));
  oznacBloky(rada);
  assert.deepEqual(rada.map(b => b.spolecne?.length ?? 0), [1, 2, 2, 2, 1]);
  const domy = rada.map(b => modelDomu(b, data, profil('GBR', 'zapad', { valba: 1 }), rovina)).filter(d => d.krov);
  assert.ok(domy.length >= 3);
  for (const d of domy) {
    const [x, z, , u, v] = hrebenDomu(d);
    assert.ok(Math.abs(u - x) > 4 * Math.abs(v - z), 'hřeben míří podél řady');
    blizko(z, 5.5, 1e-6, 'hřeben leží uprostřed hloubky');
  }
  // Volně stojící dům stejných rozměrů má hřeben podél delší strany.
  const [x, z, , u, v] = hrebenDomu(model({ p: obdelnik(0, 0, 5, 11) }));
  assert.ok(Math.abs(v - z) > 4 * Math.abs(u - x));
});

test('Značka v mapě určí tvar i směr střechy, výška hřebene sedí', () => {
  const p = obdelnik(0, 0, 14, 9);
  for (const [tvar, stitu] of [['gabled', 2], ['hipped', 0], ['half-hipped', 2], ['gambrel', 2], ['mansard', 0]]) assert.equal(stityKrovu(krovDomu(model({ p, tvar }))).length, stitu, tvar);
  const smer = b => { const [x, z, , u, v] = hrebenDomu(model({ p, ...b })); return Math.abs(u - x) > Math.abs(v - z) ? 'x' : 'z'; };
  assert.deepEqual([smer({ orientaceStrechy: 'along' }), smer({ orientaceStrechy: 'across' }), smer({ smerStrechy: 90 }), smer({ smerStrechy: 0 })], ['x', 'z', 'z', 'x']);
  const d = model({ p, vyskaStrechy: 3.2 });
  blizko(d.hreben, 3.2); blizko(vyskaStrechy(d, 7, 4.5), 3.2);
  blizko(Math.max(...sitStrechy(d).flat().map(q => q[2])), 3.2);
});

test('Po střeše se chodí po stejných plochách, jaké se kreslí', () => {
  for (const [p, tvar] of [[obdelnik(0, 0, 14, 9), 'gabled'], [L, 'hipped'], [T, 'gabled'], [otoc(L, .7), 'half-hipped'], [obdelnik(0, 0, 12, 10), 'mansard']]) {
    const d = model({ p, tvar }), f = indexBudov([d]);
    let stresni = 0;
    for (const t of sitStrechy(d)) {
      const [x, z, h] = [0, 1, 2].map(i => (t[0][i] + t[1][i] + t[2][i]) / 3);
      stresni += obsah(t.map(q => [q[0], q[1]]));
      if (h > .01 && vBudove(d, x, z)) blizko(f(x, z), d.y + h, 1e-6, tvar);
    }
    assert.ok(stresni > obsah(p) && stresni < obsah(p) * 1.45, 'střecha přesahuje půdorys jen o okraje');
  }
});

test('Řady tašek běží podél okapu a po svahu nahoru, v metrech', () => {
  for (const uhel of [0, 1.1]) for (const t of sitStrechy(model({ p: otoc(L, uhel), tvar: 'hipped' }))) {
    assert.equal(t.material, 6);
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
      const [a, b] = [t[i], t[j]];
      blizko(Math.hypot(a[3] - b[3], a[4] - b[4]), Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), 1e-6, 'měřítko');
      if (Math.abs(a[2] - b[2]) > .05) assert.ok((a[4] - b[4]) * (a[2] - b[2]) > 0, 'druhá osa roste vzhůru');
    }
  }
});

function vykresli(domy, detail, p = profil('GBR')) {
  const body = [];
  let kod = 0;
  postavDomy(domy, [], p, detail, (x, y, z, c, u = -1, v = 0, jas = 1) => { assert.ok([x, y, z, c.r, u, v, jas].every(Number.isFinite)); body.push({ x, y, z, u, v, kod }); }, k => new Color(k), rovina,
    { strecha: indexBudov(domy), uCesty: () => false, typ: () => 50, pole: k => { kod = k; }, px: 5, pz: 5 });
  assert.equal(body.length % 3, 0);
  return body;
}

test('Štít pokračuje ve zdivu stěny pod sebou a nemá pole s okny', () => {
  assert.ok(druhPole(3, 5, BEZ_OKEN) === PRAZDNE && BEZ_OKEN < NASOBEK);
  for (const arch of ['cihla', 'vila', 'statek', 'drevo']) for (const detail of [0, 2]) {
    const d = { ...model({ p: obdelnik(0, 0, 12, 9), h: 9 }), arch: typ[arch] }, body = vykresli([d], detail);
    const stit = [];
    for (let i = 0; i < body.length; i += 3) {
      const t = body.slice(i, i + 3);
      if (t.every(q => Math.abs(q.x) < 1e-6 && q.y > d.y - 1e-6) && t.some(q => q.y > d.y + .5)) stit.push(t);
    }
    const plocha = stit.reduce((s, t) => s + obsah(t.map(q => [q.z, q.y])), 0);
    blizko(plocha, 9 * d.hreben / 2, .01, arch + ': trojúhelník štítu');
    for (const t of stit) for (const q of t) assert.ok(q.u >= 0 ? q.kod === BEZ_OKEN : q.u < -28, `${arch}: kód ${q.u}`);
  }
});

test('Okraje střechy dostane jen blízký dům a nic z nich neleží nad střechou', () => {
  const d = model({ p: L, h: 8 }), blizky = vykresli([d], 2), daleky = vykresli([d], 0);
  assert.ok(blizky.length > daleky.length + 60);
  const vrch = Math.max(...daleky.map(q => q.y));
  assert.ok(blizky.every(q => q.y <= vrch + .05));
});

test('Tvar a sklon se řídí zemí: štíty v Nizozemsku, valby v Portugalsku, strmě na severu, mírně na jihu', () => {
  const podil = (stat, arch = typ.vila) => Array.from({ length: 400 }, (_, i) => konecHrebene(stat, 'zapad', arch, false, (i + .5) / 400)).filter(k => k === 'stit').length / 400;
  assert.ok(podil('NLD') > .88 && podil('NLD') > podil('PRT') + .3);
  assert.ok(podil('PRT', typ.statek) > podil('PRT'));
  for (const [strma, mirna] of [['GBR', 'ITA'], ['NLD', 'ESP'], ['CZE', 'TUR'], ['DEU', 'GRC']]) assert.ok(sklonZeme(strma)[0] > sklonZeme(mirna)[1], `${strma} proti ${mirna}`);
  assert.ok(sklonZeme('FRA', 'zapad', 49)[0] > sklonZeme('FRA', 'stredomori', 43.6)[1]);
  const zeme = STRECHY_ZEMI.split(';');
  assert.ok(zeme.length > 190);
  for (const r of zeme) { assert.match(r, /^[A-Z]{3}\d+,\d+,\d+$/); const [a, b, c] = r.slice(3).split(',').map(Number); assert.ok(a + b <= 100 && c <= 100); }
});

// Podíl šikmých střech v pravidelné čtvrti domů, které mapa bez střechy jen obkreslila.
function podilSikmych(stat, { arch = typ.vila, p = .85, v = 7, m2 = 110, rady = false, misto = [2, 49], podnebi } = {}) {
  let n = 0;
  for (let i = 0; i < 600; i++) {
    const x = i % 30 * 37 - 550, z = Math.floor(i / 30) * 41 - 400;
    n += maSikmou({ id: i + 1, p: obdelnik(x, z, 11, 9), mistoRady: rady ? [Math.floor(x / 150) * 150, z] : undefined }, { origin: misto }, stat, { arch, p, v, m2, podnebi });
  }
  return n / 600;
}

test('Plochou, nebo šikmou střechu určí země, velikost a výška domu', () => {
  const cihla = { arch: typ.bytovy, p: .14 };
  for (const [stat, od, do_] of [['GBR', .95, 1], ['NOR', .9, 1], ['CZE', .8, 1], ['MEX', 0, .15], ['EGY', 0, .06], ['JOR', 0, .06]]) {
    const u = podilSikmych(stat);
    assert.ok(u >= od && u <= do_, `${stat} ${u}`);
  }
  // Velký a vysoký dům bývá plochý častěji než domek vedle něj, na horách i v paneláku.
  for (const stat of ['CZE', 'POL', 'ESP', 'CHN']) {
    const maly = podilSikmych(stat), velky = podilSikmych(stat, { ...cihla, v: 24, m2: 900 });
    assert.ok(maly > velky + .25, `${stat} ${maly} ${velky}`);
  }
  assert.equal(podilSikmych('GBR', { arch: typ.sklo, p: 0 }), 0);
});

test('Poušť a řadové domy v Severní Americe mají střechu plochou, i když jinde v zemi převažuje sedlo', () => {
  const sucho = { leden: 23, cervenec: 17, srazky: 12 }, vlhko = { leden: 15, cervenec: 12, srazky: 800 };
  assert.ok(podilSikmych('PER', { podnebi: vlhko }) > podilSikmych('PER', { podnebi: sucho }) + .1);
  const cihla = { arch: typ.radovy, p: .82, v: 9 };
  assert.ok(podilSikmych('USA', { ...cihla, rady: true, misto: [-73.95, 40.68] }) < .3 && podilSikmych('USA', { ...cihla, misto: [-73.95, 40.68] }) > .8);
  assert.ok(podilSikmych('USA', { ...cihla, rady: true, misto: [-90.06, 29.96] }) > .8);
  assert.ok(podilSikmych('CAN', { ...cihla, rady: true, misto: [-73.6, 45.5] }) < .35);
});

test('Sousedé ve spojené řadě mívají střechu stejnou a z vedlejšího světa vyjde totéž', () => {
  const b = (i, rada) => ({ id: 100 + i, p: obdelnik(i * 6, 0, 6, 9), mistoRady: rada }), volby = { arch: typ.bytovy, p: .3, v: 12, m2: 200 };
  let stejne = 0, jine = 0;
  for (let r = 0; r < 60; r++) {
    const D = { origin: [14 + r * .01, 50] }, rada = Array.from({ length: 6 }, (_, i) => maSikmou({ ...b(i, [0, 0]), id: r * 10 + i }, D, 'POL', volby));
    const volne = Array.from({ length: 6 }, (_, i) => maSikmou({ ...b(i), id: r * 10 + i, p: obdelnik(i * 200, 0, 6, 9) }, D, 'POL', volby));
    stejne += rada.filter((v, i) => i && v === rada[i - 1]).length; jine += volne.filter((v, i) => i && v === volne[i - 1]).length;
  }
  assert.ok(stejne > jine + 40, `${stejne} proti ${jine}`);
  // Vedlejší svět má počátek jinde, místo na Zemi je stejné.
  const k = 111320, D = { origin: [14.4, 50.1] }, posun = [1024, -1024], E = { origin: [14.4 + posun[0] / (k * Math.cos(50.1 * Math.PI / 180)), 50.1 - posun[1] / k] };
  for (let i = 0; i < 80; i++) {
    const p = obdelnik(i * 31 % 700, i * 47 % 700, 12, 9);
    assert.equal(maSikmou({ id: i, p }, D, 'POL', volby), maSikmou({ id: i, p: p.map(([x, z]) => [x - posun[0], z - posun[1]]) }, E, 'POL', volby));
  }
});

test('Sklon střechy nezávisí na šířce domu a hřeben nízkého domu smí být vyšší než zdi', () => {
  const uhel = d => Math.atan(d.hreben / krovDomu(d).rozpon) * 180 / Math.PI;
  const CZ = profil('CZE', 'stred'), D = { origin: [14.4, 50.1], meta: {} };
  for (let i = 0; i < 40; i++) {
    const dum = (w, h) => modelDomu({ id: i, p: obdelnik(0, 0, w * 1.4, w), h, tvar: 'gabled' }, D, CZ, rovina), uzky = uhel(dum(7, 12)), siroky = uhel(dum(12, 16));
    assert.ok(uzky > 26 && uzky < 38, 'sklon ' + uzky);
    blizko(uzky, siroky, .5, 'stejný sklon');
  }
  // Statek hluboký dvanáct metrů má zeď tři a půl metru vysokou a střechu vyšší než ona.
  const statek = modelDomu({ id: 3, p: obdelnik(0, 0, 24, 13), h: 8.4, typ: 'farm', tvar: 'gabled' }, D, CZ, rovina);
  assert.ok(statek.hreben > 3.6 && statek.vyska > 2.4, `${statek.hreben} ${statek.vyska}`);
});

test('Hala mívá mírný štít, velká hala častěji rovnou střechu', () => {
  const podil = m2 => podilSikmych('CZE', { arch: typ.hala, p: .5, v: 6, m2 });
  assert.ok(podil(200) > .6 && podil(5000) < .35, `${podil(200)} ${podil(5000)}`);
  for (let i = 0; i < 50; i++) {
    const { sklon } = volbaKrovu({ id: i, p: obdelnik(0, 0, 30, 18) }, { origin: [14, 50] }, profil('CZE', 'stred'), typ.hala, 6), u = Math.atan(sklon) * 180 / Math.PI;
    assert.ok(u >= 10 && u <= 27, 'sklon haly ' + u);
  }
});

const ctvrt = (stat, region, n = 60, vic = {}) => {
  const p = profil(stat, region, { valba: 1, ...vic });
  const domy = Array.from({ length: n }, (_, i) => modelDomu({ id: i + 1, p: obdelnik(i % 10 * 25 - 120, Math.floor(i / 10) * 25 - 60, 13, 10), h: 9.5, tvar: 'gabled' }, data, p, rovina));
  const meta = {};
  pripravStrechy(domy, p, indexBudov(domy), meta);
  return { domy, meta, p };
};

test('Komíny a vikýře má čtvrť podle zvyků země a stojí na střeše svého domu', () => {
  const [anglie, cesko, keno, holandsko, japonsko] = [['GBR'], ['CZE', 'stred'], ['KEN', 'tropy'], ['NLD'], ['JPN', 'monzun']].map(a => ctvrt(...a));
  assert.ok(anglie.meta.kominy > 35 && cesko.meta.kominy > 35, `${anglie.meta.kominy}, ${cesko.meta.kominy}`);
  assert.equal(keno.meta.kominy, 0); assert.equal(japonsko.meta.kominy, 0);
  assert.ok(holandsko.meta.vikyre > 12 && keno.meta.vikyre < 5, `${holandsko.meta.vikyre}, ${keno.meta.vikyre}`);
  for (const { domy } of [anglie, cesko, holandsko]) for (const d of domy) for (const o of d.nastavby || []) {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) assert.ok(vBudove(d, o.x + a * o.r * o.dx - b * o.s * o.dz, o.z + a * o.r * o.dz + b * o.s * o.dx), o.druh);
    if (o.druh === 'komin') assert.ok(o.vrch > d.y + d.hreben + .25 && o.od < d.y + d.hreben);
    if (o.druh === 'vikyr') {
      // Přední čelo stojí na svahu a střecha vikýře do svahu zajede.
      const kde = w => [o.x - o.dz * w, o.z + o.dx * w];
      blizko(d.y + vyskaStrechy(d, ...kde(-o.s)), o.od, .02, 'pata vikýře'); blizko(d.y + vyskaStrechy(d, ...kde(o.s)), o.vrch, .02, 'zadní hrana');
      assert.ok(o.vrch < d.y + d.hreben);
    }
  }
  for (const { domy, p } of [anglie, holandsko, cesko]) for (const detail of [0, 2]) vykresli(domy.slice(0, 20), detail, p);
});

test('Komín řadového domu stojí u společné zdi na stejné straně a sousedovi nepřekáží', () => {
  const rada = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, p: i % 2 ? obdelnik(i * 5, 0, 5, 9) : obdelnik(i * 5, 0, 5, 9).slice().reverse(), h: 8.5, tvar: 'gabled' }));
  oznacBloky(rada);
  const p = profil('GBR', 'zapad', { valba: 1 }), domy = rada.map(b => modelDomu(b, data, p, rovina));
  const mista = domy.map(d => kominyDomu(d, [1, 'p'])[0]).map((o, i) => o && o.x - i * 5).filter(Number.isFinite);
  assert.ok(mista.length >= 5);
  for (const x of mista.slice(1)) blizko(x, mista[0], .35, 'strana domu');
  assert.deepEqual(zvykKominu('KEN', 'tropy'), [0, 'c']);
  assert.equal(zvykKominu('CHN', 'vychod', 23)[0], 0); assert.ok(zvykKominu('CHN', 'vychod', 45)[0] > .2);
});

test('Mírná nebo nízká střecha vikýř nedostane', () => {
  const p = obdelnik(0, 0, 13, 10), vikyru = vyska => Array.from({ length: 40 }, (_, i) => vikyreDomu(model({ id: i, p, h: 11, vyskaStrechy: vyska }), [1, 's']).length).reduce((a, b) => a + b, 0);
  assert.equal(vikyru(1.8), 0); assert.ok(vikyru(4.6) > 20);
  assert.ok(zvykPodkrovi('DEU', 'stred')[0] > .2 && zvykPodkrovi('ESP', 'stredomori')[0] < .1);
});

test('Mansardu má zhruba polovina vyšších městských domů ve Francii, jinde výjimečně a nízký dům nikdy', () => {
  const podil = (stat, sirka, h) => {
    let s = 0, n = 0, svikyrem = 0;
    for (let i = 1; i <= 400; i++) {
      const d = modelDomu({ id: i, h, typ: 'apartments', rok: 1890, p: obdelnik(0, 0, 15, 11), tvar: undefined },
        { ...data, origin: [2, sirka] }, profil(stat, 'zapad', { bod: [2, sirka] }), rovina);
      if (!d.krov || ![typ.mestsky, typ.palac].includes(d.arch)) continue;
      n++;
      if (d.krov.lomena) {
        s++;
        if (vikyreDomu(d, zvykPodkrovi(stat, 'zapad', sirka)).length) svikyrem++;
      }
    }
    return [n ? s / n : 0, n, s ? svikyrem / s : 1];
  };
  const [francie, n, vikyre] = podil('FRA', 48.8, 15);
  assert.ok(n > 100, `městských domů se šikmou střechou je dost: ${n}`);
  assert.ok(francie > .4 && francie < .64, `Francie ${francie}`);
  assert.ok(vikyre > .8, `pod mansardou se bydlí: ${vikyre}`);
  assert.ok(podil('FRA', 43.5, 15)[0] < .16, 'jih Francie');
  assert.equal(podil('KEN', -1.3, 15)[0], 0);
  assert.equal(podil('FRA', 48.8, 6)[0], 0);
});

test('Tisíce střech zaberou paměť v řádu jednotek kilobajtů na dům', () => {
  const d = model({ p: T, tvar: 'gabled' });
  assert.ok(svahyKrovu(d).length < 160);
  assert.ok(sklonKrovu(d) > .1);
  assert.deepEqual(Object.keys(d.krov).filter(k => !['konec', 'presah', 'presahStitu', 'spolecne', 'rada', 'lomena', 'smer', 'napric'].includes(k)), []);
});
