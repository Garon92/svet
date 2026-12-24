// Velké nízké stavby bez účelu: haly, prodejny, dílny a skleníky, jejich stěny a střechy.
import { test } from 'node:test';
import fs from 'node:fs';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { hloubka, vzhledStrechy, velkeHaly } from '../assets/planeta/haly.js';
import { postavSklenik, lode, podSklem, vyskaSkleniku, FOLIE, TABULE, krytinaFolie, krytinaTabuli } from '../assets/planeta/sklenik.js';
import { modelDomu, okoliDomu, plocha } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { zed } from '../assets/planeta/ucel.js';
import { typZony } from '../assets/planeta/provoz.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { oznacUcel, popisStavby, puvodUcelu } from '../assets/planeta/stavby-popisy.js';
import { popisDomu } from '../assets/planeta/podklady.js';

const obdelnik = (x, z, w, h) => [[x, z], [x + w, z], [x + w, z + h], [x, z + h]];
const N = 1024, KROK = 1.5;
// Snímek, na kterém určí barvu místa funkce.
function snimek(barva) {
  const rgba = new Uint8ClampedArray(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [r, g, b] = barva((i + .5 - N / 2) * KROK, (j + .5 - N / 2) * KROK), o = 4 * (j * N + i);
    rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
  }
  return { rgba, n: N, krok: KROK, dx: 0, dz: 0 };
}
const pole = [96, 104, 70], bila = [205, 207, 203], uvnitr = (p, x, z) => x >= p[0][0] && x <= p[2][0] && z >= p[0][1] && z <= p[2][1];
function data(domy, { lide = 200, strecha = () => bila, zona = 0, vyska = 4 } = {}) {
  const zony = new Uint8Array(321 * 321).fill(zona);
  return { size: 321, step: 8, zony, populace: new Float32Array(1024).fill(lide), vyskyDomu: () => vyska,
    buildings: domy.map((p, id) => ({ id, p, h: 5 })), orto: { obraz: snimek((x, z) => { const i = domy.findIndex(p => uvnitr(p, x, z)); return i < 0 ? pole : strecha(x, z, i); }) } };
}
const typy = d => d.buildings.map(b => b.typ);
// Pestrá střecha slepeného bloku domků: každých šest metrů jiná a na každé komíny, stíny a harampádí.
const pestra = (x, z) => {
  const k = (Math.floor(x / 6) * 7 + Math.floor(z / 6) * 13) % 5, sum = ((Math.floor(x / 1.5) * 37 + Math.floor(z / 1.5) * 59) % 41 + 41) % 41 - 20;
  return [[150, 70, 50], [205, 200, 190], [90, 95, 100], [170, 150, 120], [120, 60, 45]][(k + 5) % 5].map(v => v + sum);
};
// Tabule: šedé s jemnými proužky po třech metrech.
const tabule = (x, z) => { const v = Math.floor(x / 1.5) % 2 ? 118 : 146; return [v, v + 3, v + 2]; };

test('Hloubka stavby je vzdálenost od stěny k nejvzdálenějšímu místu uvnitř', () => {
  assert.ok(Math.abs(hloubka(obdelnik(0, 0, 60, 24)) - 12) < 1.6);
  assert.ok(hloubka(obdelnik(0, 0, 120, 14)) <= 7);
  // Křídla do L jsou úzká, i když celek zabírá velký čtverec.
  assert.ok(hloubka([[0, 0], [60, 0], [60, 12], [12, 12], [12, 60], [0, 60]]) < 9);
});

test('Střecha haly je na snímku jednolitá, blok domků pestrý a lodě skleníku mají směr', () => {
  const p = obdelnik(-40, -20, 80, 40);
  const hala = vzhledStrechy(snimek(() => bila), p), domky = vzhledStrechy(snimek(pestra), p);
  assert.ok(hala.hrany < 2 && hala.skvrny < 2 && hala.jas > 200 && hala.sytost < 8);
  assert.ok(domky.hrany > 12 && domky.skvrny > 12);
  const sklo = vzhledStrechy(snimek(tabule), p);
  assert.ok(sklo.hrany > 15 && sklo.skvrny < 6, 'jemná kresba beze skvrn');
  // Proužky se střídají podél delší stěny, hřebeny tedy jdou napříč.
  assert.equal(sklo.napric, true);
  assert.equal(vzhledStrechy(snimek((x, z) => tabule(z, x)), p).napric, false);
  assert.equal(vzhledStrechy(snimek(() => bila), obdelnik(900, 900, 40, 40)), null, 'mimo snímek nevíme nic');
});

test('Hluboká stavba s jednolitou střechou je hala nebo prodejna, blok domků zůstane domem', () => {
  const mesto = { lide: 9000, vyska: 7 }, p = [obdelnik(0, 0, 90, 60)];
  let d = data(p, mesto); assert.equal(velkeHaly(d, 'FRA').haly, 1); assert.deepEqual(typy(d), ['warehouse']); assert.equal(d.buildings[0].odhadHaly, true);
  d = data(p, { ...mesto, strecha: pestra }); velkeHaly(d, 'IND'); assert.deepEqual(typy(d), [undefined]);
  d = data(p, { ...mesto, zona: typZony('retail') }); velkeHaly(d, 'FRA'); assert.deepEqual(typy(d), ['retail']); assert.equal(d.buildings[0].obchodniDum, 'prodejna');
  // Úzký dům, vysoká čtvrť, víc pater, dvůr i známý účel zůstávají.
  d = data([obdelnik(0, 0, 90, 14)], mesto); velkeHaly(d, 'FRA'); assert.deepEqual(typy(d), [undefined]);
  d = data(p, { ...mesto, vyska: 19 }); velkeHaly(d, 'FRA'); assert.deepEqual(typy(d), [undefined]);
  for (const v of [{ levels: 4 }, { diry: [obdelnik(30, 20, 20, 20)] }, { typ: 'school' }, { h: 21 }, { obchody: [1] }, { rodic: 'a' }, { tvar: 'dome' }]) {
    d = data(p, mesto); Object.assign(d.buildings[0], v); velkeHaly(d, 'FRA');
    assert.equal(d.buildings[0].typ, v.typ, JSON.stringify(Object.keys(v))); assert.ok(!d.buildings[0].odhadHaly);
  }
});

test('V průmyslové zóně je i menší stavba dílna, v chudé zemi může jít o domek', () => {
  const p = [obdelnik(0, 0, 12, 10), obdelnik(40, 0, 20, 19), obdelnik(80, 0, 6, 6)], zona = typZony('industrial');
  let d = data(p, { zona, lide: 3000 }); assert.equal(velkeHaly(d, 'DEU').dilny, 2); assert.deepEqual(typy(d), ['industrial', 'industrial', undefined]);
  d = data(p, { zona, lide: 3000 }); velkeHaly(d, 'COD'); assert.deepEqual(typy(d), [undefined, 'industrial', undefined]);
  d = data(p, { lide: 3000 }); velkeHaly(d, 'DEU'); assert.deepEqual(typy(d), [undefined, undefined, undefined]);
});

const osada = (n, x = 0) => Array.from({ length: n }, (_, i) => obdelnik(x + i % 3 * 90, Math.floor(i / 3) * 60, 70, 45));
test('Skleník prozradí bílá střecha v řídce obydlených polích a další skleníky kolem', () => {
  let d = data(osada(6)); assert.equal(velkeHaly(d, 'ESP').skleniky, 6); assert.ok(d.buildings.every(b => b.greenhouse && b.typ === 'greenhouse' && b.odhadHaly));
  d = data(osada(6), { lide: 9000 }); assert.equal(velkeHaly(d, 'ESP').skleniky, 0, 've městě jsou bílé střechy haly'); assert.ok(d.buildings.every(b => b.typ && !b.greenhouse));
  d = data(osada(2).concat([obdelnik(-300, -300, 60, 40), obdelnik(-380, 200, 60, 40), obdelnik(300, 300, 60, 40)]), { strecha: (x, z, i) => i < 2 ? bila : pestra(x, z) });
  assert.equal(velkeHaly(d, 'ESP').skleniky, 0, 'dva samotné nestačí');
  // Obyvatele neznáme: hra se neodváží.
  d = data(osada(6)); delete d.populace; assert.equal(velkeHaly(d, 'ESP').skleniky, 0);
  // Za okrajem snímku rozhodne, co převažuje na něm.
  const daleko = obdelnik(900, 900, 80, 50);
  d = data([...osada(6), daleko]); velkeHaly(d, 'ESP'); assert.equal(d.buildings[6].typ, 'greenhouse');
  d = data([...osada(6), daleko], { strecha: pestra }); velkeHaly(d, 'ESP'); assert.equal(d.buildings[6].typ, undefined);
});

test('Šedé tabule s jemnou kresbou jsou skleník jen tam, kde se pod sklem pěstuje', () => {
  let d = data(osada(6), { strecha: tabule }); assert.equal(velkeHaly(d, 'NLD').skleniky, 6); assert.ok(d.buildings.every(b => b.napric === true));
  d = data(osada(6), { strecha: tabule }); assert.equal(velkeHaly(d, 'BRA').skleniky, 0);
  assert.ok(podSklem('NLD') && podSklem('CZE') && !podSklem('ESP') && !podSklem('CHN') && !podSklem(null));
});

const rovina = () => 0, barva = h => new Color(h);
const staty = JSON.parse(fs.readFileSync('data/staty_hruby.json', 'utf8'));
const model = (b, misto) => { const d = { origin: misto, meta: {}, roads: [] }, profil = oblast(misto, undefined, { staty }, 50); return modelDomu({ id: 5, h: 5, p: obdelnik(0, 0, 70, 45), ...b }, d, profil, rovina, okoliDomu([])); };
test('Skleník dostane vlastní stěny a výšku, změřená výška má přednost', () => {
  const es = model({ typ: 'greenhouse', greenhouse: true }, [-2.75, 36.76]), nl = model({ typ: 'greenhouse', greenhouse: true }, [4.22, 51.99]);
  assert.equal(es.zed, zed.folie); assert.equal(nl.zed, zed.tabule); assert.equal(zed.folie, FOLIE); assert.equal(zed.tabule, TABULE);
  assert.ok(es.vyska >= 4 && es.vyska <= 5.3 && nl.vyska >= 5.2 && nl.vyska <= 6.8, es.vyska + ' ' + nl.vyska);
  assert.ok(es.sklenik && !es.stit);
  assert.equal(model({ typ: 'greenhouse', greenhouse: true, vyskaOSM: 8.5, h: 8.5 }, [4.22, 51.99]).vyska, 8.5);
  assert.ok(vyskaSkleniku(20, true, .5) < 2.8, 'zahradní skleník je po hlavu');
});

// Trojúhelníky skleníku: [stěny, střecha] s vrcholy {x,y,z,u,v}.
function telo(p, sklo, detail, extra = {}) {
  const d = { p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), z0: Math.min(...p.map(q => q[1])), z1: Math.max(...p.map(q => q[1])), y: 5, vyska: 5, min: -1.5, styl: .2, sklenik: true, ...extra };
  const b = []; postavSklenik(d, sklo, detail, (x, y, z, c, u, v) => b.push({ x, y, z, u, v }), barva);
  const t = []; for (let i = 0; i < b.length; i += 3) t.push(b.slice(i, i + 3));
  return [t.filter(q => q[0].u > -100), t.filter(q => q[0].u < -100)];
}
const pudorys = t => t.reduce((s, [a, b, c]) => s + ((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2, 0);
test('Střecha skleníku kryje celý půdorys, hledí nahoru a štíty na ni navazují', () => {
  const tvary = [obdelnik(0, 0, 70, 45), obdelnik(0, 0, 70, 45).reverse(), [[0, 0], [60, 0], [60, 22], [25, 22], [25, 50], [0, 50]], [[0, 0], [40, 8], [47, 40], [-5, 36]]];
  for (const p of tvary) for (const sklo of [false, true]) for (const extra of [{}, { napric: true }, { styl: .8 }]) {
    const [steny, strecha] = telo(p, sklo, true, extra), l = lode(p, sklo, extra.napric, extra.styl ?? .2), okap = 5 - l.zdvih;
    // Záporný obsah v rovině xz znamená normálu vzhůru.
    assert.ok(Math.abs(-pudorys(strecha) - plocha(p)) < .02 * plocha(p), 'bez děr a překryvů ' + pudorys(strecha).toFixed(1) + ' ' + plocha(p));
    assert.ok(strecha.every(t => pudorys([t]) <= 1e-9));
    for (const q of strecha.flat()) assert.ok(q.y > okap - 1e-6 && q.y < 5 + 1e-6);
    assert.ok(strecha.flat().some(q => q.y > 4.999) && strecha.flat().some(q => q.y < okap + 1e-3), 'hřebeny i žlaby');
    // Každý bod střechy na obvodu má pod sebou vršek stěny.
    const vrcholy = steny.flat(), klic = q => Math.round(q.x * 20) + ',' + Math.round(q.z * 20) + ',' + Math.round(q.y * 20);
    const horni = new Set(), okoli3 = [-1, 0, 1];
    for (const q of vrcholy) for (const a of okoli3) for (const b of okoli3) for (const c of okoli3) horni.add([Math.round(q.x * 20) + a, Math.round(q.z * 20) + b, Math.round(q.y * 20) + c].join());
    const naHrane = q => p.some(([a, b], i) => { const [e, f] = p[(i + 1) % p.length], L = Math.hypot(e - a, f - b), s = ((q.x - a) * (e - a) + (q.z - b) * (f - b)) / L; return s > -.01 && s < L + .01 && Math.abs((q.x - a) * (f - b) - (q.z - b) * (e - a)) / L < .01; });
    const okraj = strecha.flat().filter(naHrane); assert.ok(okraj.length > 8);
    assert.ok(okraj.every(q => horni.has(klic(q))), 'štít sahá ke střeše');
  }
});

test('Lodě jdou podél delší stěny, na pokyn ze snímku napříč', () => {
  const p = obdelnik(0, 0, 90, 30), podel = lode(p, true, false, .2), napric = lode(p, true, true, .2);
  assert.ok(Math.abs(podel.sx) > .99 && Math.abs(napric.sz) > .99);
  assert.ok(napric.n > 2 * podel.n && Math.abs(podel.roztec - 4) < .8 && Math.abs(napric.roztec - 4) < .8);
  assert.ok(lode(p, false, false, .8).oblouk && !lode(p, true, false, .8).oblouk && lode(obdelnik(0, 0, 4, 3), true, false, .2).n === 1);
  assert.ok(lode(obdelnik(0, 0, 900, 700), true, true, .2).n <= 60, 'obří skleník má omezený počet lodí');
});

test('Zdálky má skleník rovnou střechu a málo trojúhelníků, kód stěny a krytiny odpovídá materiálu', () => {
  const p = obdelnik(0, 0, 200, 150);
  for (const sklo of [false, true]) {
    const blizko = telo(p, sklo, true), daleko = telo(p, sklo, false);
    assert.ok(daleko.flat().length < 30 && blizko.flat().length > 60 && blizko.flat().length < 1400, blizko.flat().length);
    assert.ok(Math.abs(-pudorys(daleko[1]) - 30000) < 1);
    const kod = sklo ? TABULE : FOLIE, druh = sklo ? krytinaTabuli : krytinaFolie;
    for (const q of blizko[0].flat()) {
      assert.equal(Math.floor(.5 - q.u), kod);
      // Materiál čte ze svislé souřadnice metry nad zemí.
      const metry = (q.v - Math.floor(q.v / 8) * 8 - .5) * 2; assert.ok(Math.abs(metry - Math.max(0, q.y)) < .011, metry + ' ' + q.y);
    }
    for (const q of blizko[1].flat()) assert.ok(Math.abs(q.u - druh) < 400);
  }
  const m = fs.readFileSync('assets/planeta/fasada.js', 'utf8'), k = fs.readFileSync('assets/planeta/krytina.js', 'utf8'), f = fs.readFileSync('assets/planeta/letecky-kresba.js', 'utf8');
  assert.ok(m.indexOf('patro.x < -69.5') < m.indexOf('patro.x < -63.5') && m.indexOf('patro.x < -63.5') < m.indexOf('patro.x < -61.5') && m.indexOf('patro.x < -61.5') < m.indexOf('patro.x < -51.5'));
  assert.ok(k.indexOf('patro.x<-35500.') < k.indexOf('patro.x<-30500.') && f.includes('patro.x< -35500.'), 'střechu skleníku kryje letecký snímek jako ostatní');
});

test('Stěna haly nese metry nad zemí a každá hala má v materiálu svou výšku', () => {
  assert.equal(zed.svetlik, 64);
  const d = model({ typ: 'warehouse', vyskaOSM: 7.4, h: 7.4 }, [14.51, 50.08]); assert.equal(d.zed, zed.svetlik);
  const body = [], znaky = []; let ted = [0, 0];
  postavDomy([d], [], oblast([14.51, 50.08], undefined, { staty }, 50), false, (x, y, z, c, u = -1, v = 0) => { if (Math.floor(.5 - u) === zed.svetlik) { body.push({ y, v }); znaky.push(ted); } }, barva, rovina,
    { strecha: () => -Infinity, dvere: (a, b) => { ted = [a, b]; } });
  assert.ok(body.length >= 24); assert.deepEqual(ted, [0, 0], 'další dům už hodnoty haly nedostane');
  for (const [i, q] of body.entries()) {
    const metry = (q.v - Math.floor(q.v / 8) * 8 - 1.5) * 4; assert.ok(Math.abs(metry - q.y) < .02, metry + ' ' + q.y);
    assert.equal(znaky[i][0], 740); assert.ok(znaky[i][1] >= 1 && znaky[i][1] < 1000);
  }
});

test('Karta pojmenuje stavbu podle účelu a přizná, co hra jen odhadla', () => {
  const karta = (b, m2 = 3150) => { const d = model(b, [14.51, 50.08]); if (m2 < 450) oznacUcel(d, b, m2); return { nazev: popisStavby(d)[0], puvod: popisDomu(d), d }; };
  let k = karta({ typ: 'warehouse', odhadHaly: true }); assert.equal(k.nazev, 'Hala'); assert.match(k.puvod, /Účel stavby v mapě chybí.*leteckého snímku/); assert.doesNotMatch(k.puvod, /kostel/);
  // Hala ze zóny se dřív představila jako kostel.
  k = karta({ typ: 'industrial', odhadZony: true }); assert.equal(k.nazev, 'Hala'); assert.match(k.puvod, /podle plochy v mapě/); assert.ok(!k.d.odvozenyTvar);
  k = karta({ typ: 'school', odhadZony: true }); assert.equal(k.nazev, 'Škola'); assert.doesNotMatch(k.puvod, /kostel/);
  assert.equal(karta({ typ: 'industrial' }, 300).nazev, 'Dílna nebo sklad');
  k = karta({ typ: 'church' }); assert.equal(k.nazev, 'Kostel'); assert.equal(puvodUcelu(k.d), '');
  assert.equal(karta({ typ: 'greenhouse', greenhouse: true }).nazev, 'Skleník');
  assert.equal(popisStavby(model({ typ: 'greenhouse', greenhouse: true }, [-2.75, 36.76]))[0], 'Fóliovník');
  assert.equal(karta({}).nazev, 'Dům'); assert.equal(karta({ typ: 'constructor' }).nazev, 'Dům');
  assert.equal(popisStavby({ ucel: 'bytovy', obchody: [1] })[0], 'Dům s obchodem nebo službou'); assert.equal(popisStavby({ ucel: 'skola', obchody: [1] })[0], 'Škola');
  assert.match(karta({ obkres: true }).puvod, /^V mapě tenhle dům chybí/); assert.match(karta({ vida: true }).puvod, /rozpoznal počítač/); assert.match(karta({}).puvod, /^Půdorys vychází z mapy/);
});

test('Zařazení běží po přiřazení provozoven a před určením stěn', () => {
  const s = fs.readFileSync('assets/planeta/svet.js', 'utf8'), a = s.indexOf('priradProvoz(data);'), b = s.indexOf('velkeHaly({...data,zony},profil.stat || profil.odhadJizdy)'), c = s.indexOf('ucelDilu(buildings);'), z = s.indexOf('const {zony}=data;');
  assert.ok(z > 0 && z < a && a < b && b < c);
  // Přiřazení provozoven zóny z dat maže, hala je proto dostane zvlášť.
  assert.ok(fs.readFileSync('assets/planeta/provoz.js', 'utf8').includes('delete data.zony;'));
});
