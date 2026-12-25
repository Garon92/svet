// Šířka ulic, chodníky a řady stojících aut. Bez sítě a bez prohlížeče.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { odhadSirky, sirkyUlic, sirkyChodniku } from '../assets/planeta/sirky-ulic.js';
import { jizdniPas, obsazenost, radyAut, radyUlice } from '../assets/planeta/rady-aut.js';
import { mistaStani } from '../assets/planeta/zivot-parkovani.js';
import { stojiciAuta } from '../assets/planeta/zivot-stojici.js';
import { pasChodce, pasUlice, spojTrasy, vPasu } from '../assets/planeta/zivot-trasy.js';
import { znaceniVozovky } from '../assets/planeta/znaceni.js';

const dum = (x, z, a = 6, b = 6, h = 14) => ({ p:[[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], h });
// Ulice podél osy x s domy po obou stranách, průčelí jsou `mezera` metrů od osy.
const blok = (mezera, { h = 14, od = -120, do_ = 120 } = {}) => {
  const domy = [];
  for (let x = od + 6; x < do_; x += 12) for (const s of [-1, 1]) domy.push(dum(x, s * (mezera + 6), 6, 6, h));
  return domy;
};
const ulice = (navic = {}) => ({ id:7, trida:'minor', w:5.5, p:[[-120, 0], [0, 0], [120, 0]], kotva:[1, 2, 3, 4], usek:[0, 0], ...navic });
const lidi = n => new Float32Array(1024).fill(n);
const priprav = (roads, buildings, lide = 9000, stat = 'CZE') => {
  const data = { roads, buildings, populace:lidi(lide), meta:{} }, zaznam = sirkyUlic(data, stat);
  sirkyChodniku(zaznam);
  return { data, zaznam };
};

test('Odhad šířky roste s místem mezi domy, s hustotou i s významem ulice a liší se podle země', () => {
  const zaklad = { trida:'minor', mezi:16, lide:9000, stat:'CZE' }, w = navic => odhadSirky({ ...zaklad, ...navic });
  assert.ok(w({ mezi:20 }) > w({}) && w({}) > w({ mezi:9 }));
  assert.ok(w({ lide:20000 }) > w({}) && w({ trida:'secondary' }) > w({ trida:'tertiary' }) && w({ trida:'tertiary' }) > w({}));
  assert.ok(w({ stat:'USA' }) > w({}) + .4 && w({ stat:'JPN' }) < w({}) - 1.5);
  // Mezi poli zůstává obvyklá šířka silnice, v Americe je širší.
  assert.ok(Math.abs(w({ mezi:0, lide:50 }) - 5.5) < .01 && Math.abs(w({ mezi:0, lide:50, stat:'USA' }) - 7.4) < .01);
  for (const stat of ['CZE', 'USA', 'JPN', 'IND', 'KEN', undefined]) for (const mezi of [0, 5, 12, 40]) for (const lide of [-1, 0, 500, 60000]) {
    const v = odhadSirky({ trida:'minor', mezi, lide, stat });
    assert.ok(v > 2.5 && v < 15, [stat, mezi, lide, v].join(' '));
  }
});

test('Vozovka se vejde mezi domy a chodník v bloku sahá až k průčelí', () => {
  for (const mezera of [5, 7, 9, 12]) {
    const { data } = priprav([ulice()], blok(mezera)), [t] = data.roads;
    assert.ok(t.odhadSirky && t.w / 2 <= mezera - .3 && t.w >= 5, `${mezera} ${t.w}`);
    for (const i of [1, 2]) for (const k of [0, 1]) {
      const chodnik = t.kraje?.[i]?.[k] ?? 1.53;
      assert.ok(t.w / 2 + chodnik <= mezera + .11, `${mezera} ${t.w} ${chodnik}`);
      if (mezera - t.w / 2 < 5) assert.ok(t.w / 2 + chodnik > mezera - .6, `${mezera} ${t.w} ${chodnik}`);
    }
  }
  // Úzká ulička je dlážděná od zdi ke zdi.
  const { data:{ roads:[uzka] } } = priprav([ulice()], blok(2.7), 20000, 'ITA');
  assert.ok(uzka.odZdi && uzka.w >= 4.5 && uzka.w <= 5.4, String(uzka.w));
  const { data:{ roads:[pesina] } } = priprav([ulice({ trida:'path', podtrida:'footway', w:1.65 })], blok(1.9), 20000, 'MAR');
  assert.ok(pesina.w > 3 && pesina.w <= 3.81, String(pesina.w));
});

test('Šířka z mapy platí a odhad nezasáhne do souběžné vozovky, chodníku ani do vody', () => {
  const { data:{ roads:[zMapy] } } = priprav([ulice({ w:6.2, sirkaZMapy:true })], blok(11));
  assert.equal(zMapy.w, 6.2);
  const vedle = [ulice({ jednosmerka:1 }), ulice({ id:8, jednosmerka:-1, p:[[-120, 7], [120, 7]] })];
  const { data:{ roads:[a, b] } } = priprav(vedle, [...blok(20)], 20000, 'USA');
  assert.ok(a.w / 2 + b.w / 2 <= 7, [a.w, b.w].join(' '));
  const chodnik = ulice({ id:9, trida:'path', podtrida:'footway', w:2, p:[[-120, 4.4], [120, 4.4]] });
  const { data:{ roads:[u] } } = priprav([ulice(), chodnik], blok(14), 20000, 'USA');
  assert.ok(u.w / 2 <= 3.5, String(u.w));
  const data = { roads:[ulice()], buildings:blok(14), populace:lidi(20000), meta:{} };
  sirkyUlic(data, 'USA', (x, z) => z > 3.6);
  assert.ok(data.roads[0].w / 2 <= 3.7, String(data.roads[0].w));
  // Mosty, dálnice, dvory a polní cesty mají dál svou obvyklou šířku.
  for (const navic of [{ most:true }, { trida:'primary', w:8.5 }, { trida:'service', w:3.5 }, { trida:'track', w:3 }, { podtrida:'alley', w:3 }]) {
    const { data:{ roads:[t] } } = priprav([ulice(navic)], blok(12));
    assert.equal(t.w, navic.w ?? 5.5);
  }
});

test('Navazující kusy ulice mají podobnou šířku a stejně vyjdou i v useknutém výřezu', () => {
  const kusy = [];
  for (let k = 0; k < 6; k++) kusy.push(ulice({ id:k, p:[[k * 80, 0], [k * 80 + 80, 0]], kotva:[k, 0, k + 1, 0] }));
  const domy = blok(8, { od:0, do_:240 }).concat(blok(11, { od:240, do_:480 }));
  const { data } = priprav(kusy, domy), w = data.roads.map(t => t.w);
  for (let k = 1; k < 6; k++) assert.ok(Math.abs(w[k] - w[k - 1]) <= 1.5, w.join(' '));
  // Druhý svět vidí jen část první ulice, začíná 24 m od jejího začátku.
  const cela = priprav([ulice({ p:[[-120, 0], [120, 0]] })], blok(9)).data.roads[0];
  const cast = priprav([ulice({ p:[[-96, 0], [120, 0]], usek:[24, 0] })], blok(9)).data.roads[0];
  assert.equal(cast.w, cela.w);
  assert.deepEqual(cast.kraje?.[1], cela.kraje?.[1]);
});

test('Řady aut se vejdou vedle jízdního pruhu a jejich počet odpovídá čtvrti', () => {
  const okoli = { mezi:18, lide:12000, stat:'CZE', vlevo:false };
  const prumer = (navic, o = okoli) => { let s = 0; for (let k = 0; k < 400; k++) { const r = radyUlice(ulice({ w:9, kotva:[k, 1, 2, 3], ...navic }), o); s += r ? r[1] + r[3] : 0; } return s / 400; };
  for (let k = 0; k < 300; k++) for (const [w, trida, jednosmerka] of [[5, 'minor', 0], [6, 'minor', 1], [8, 'tertiary', 0], [10, 'minor', -1], [12, 'secondary', 0]]) {
    const t = ulice({ w, trida, jednosmerka, kotva:[k, w, 0, 0] }), r = radyUlice(t, okoli);
    if (!r) continue;
    const [volno, posun] = jizdniPas({ w, rady:r });
    assert.ok(volno >= (jednosmerka ? 3 : 3.6) - 1e-9 && Math.abs(posun) + volno / 2 <= w / 2 + 1e-9, r.join(' '));
    assert.ok(r[1] >= 0 && r[1] <= 1 && r[3] >= 0 && r[3] <= 1 && (r[0] > 0 || r[2] > 0));
    assert.deepEqual(radyUlice(t, okoli), r);
  }
  assert.ok(prumer({ w:10 }) > prumer({ w:7 }) && prumer({ w:7 }) > prumer({ w:5.5 }));
  assert.ok(prumer({}) > 1.6 * prumer({}, { ...okoli, lide:900, mezi:0 }));
  assert.ok(prumer({}, { ...okoli, stat:'ESP' }) > 1.5 * prumer({}, { ...okoli, stat:'JPN' }));
  assert.ok(obsazenost({ w:9, trida:'minor', lide:9000, stat:'DEU' }) > obsazenost({ w:9, trida:'secondary', lide:9000, stat:'DEU' }));
  // Zákaz stání z mapy platí a stání z mapy neostane prázdné.
  for (let k = 0; k < 200; k++) {
    const zakaz = radyUlice(ulice({ w:9, kotva:[k, 0, 0, 0], parkovani:[-1, 0] }), okoli), oba = radyUlice(ulice({ w:9, kotva:[k, 0, 0, 0], parkovani:[-1, -1] }), okoli);
    assert.ok(!zakaz?.[0] && !oba);
    assert.ok(radyUlice(ulice({ w:9, kotva:[k, 0, 0, 0], parkovani:[0, 1] }), okoli)[2] > 0);
  }
  // V jednosměrce stojí auta u kraje, kde se jezdí, a na mostě ani u dvora nestojí.
  for (const [vlevo, strana] of [[false, 2], [true, 0]]) {
    const r = [...Array(300).keys()].map(k => radyUlice(ulice({ w:6, jednosmerka:1, kotva:[k, 5, 5, 5] }), { ...okoli, vlevo })).filter(Boolean);
    assert.ok(r.length > 100 && r.every(q => q[strana] > 0));
  }
  for (const navic of [{ most:true }, { podtrida:'alley' }, { trida:'primary' }, { zakaz:true }, { w:4.5 }]) assert.equal(radyUlice(ulice({ w:9, ...navic }), okoli), undefined);
  const { zaznam } = priprav([ulice()], blok(11), 15000);
  assert.ok(radyAut(zaznam, 'CZE', false) <= 1);
  assert.equal(radyAut(zaznam, 'CZE', null), 0);
});

// Rovná čtvrť bez domů. Svět posunutý o `dx` vidí ulici useknutou okrajem.
function svet(dx, navic = {}) {
  const p = [[Math.max(-1280, -900 - dx), 0], [Math.min(1280, 900 - dx), 0]], n = 321;
  const pricna = { id:3, trida:'minor', w:7, p:[[200 - dx, -200], [200 - dx, 200]], kotva:[9, 9, 9, 9], usek:[0, 0] };
  const t = { id:2, trida:'minor', w:9, rady:[2.05, .8, 2.05, .5], p, kotva:[5, 5, 6, 6], usek:[p[0][0] + dx + 900, 0], ...navic };
  return { trasy:[t, pricna], size:n, step:8, cover:new Uint8Array(n * n).fill(50), kod:new Uint8Array(n * n).fill(50) };
}
const vsechna = (data, vlevo = false) => mistaStani(data, () => 3, () => -Infinity, vlevo, () => 1).flatMap(u => u.auta());

test('Auta stojí u obrubníku, mimo křižovatku a v sousedním světě na stejných místech', () => {
  const a = vsechna(svet(0)), b = vsechna(svet(1024));
  assert.ok(a.length > 220 && a.length < 460, String(a.length));
  for (const o of a) {
    assert.ok(Math.abs(o.z) + .95 <= 4.55 && Math.abs(o.z) > 3, String(o.z));
    assert.ok(Math.abs(o.x - 200) > 5.5, String(o.x));
    // Vpravo od osy stojí auto po směru jízdy vpravo.
    assert.ok(o.dx * o.z > 0);
  }
  assert.ok(vsechna(svet(0), true).every(o => o.dx * o.z < 0));
  const klic = (o, dx) => [Math.round((o.x + dx) * 20), Math.round(o.z * 20), Math.round(o.barva * 1e6)].join(' ');
  const prvni = new Set(a.filter(o => o.x > -200).map(o => klic(o, 0))), druhy = b.filter(o => o.x + 1024 > -200).map(o => klic(o, 1024));
  assert.ok(druhy.length > 100 && druhy.every(k => prvni.has(k)) && druhy.length === prvni.size, [druhy.length, prvni.size].join(' '));
  const kolme = vsechna(svet(0, { w:12, rady:[4.8, .9, 0, 0] }));
  assert.ok(kolme.length > 300 && kolme.every(o => Math.abs(o.dz) > .95 && Math.abs(o.z) + 2.2 <= 6.2));
  const sikme = vsechna(svet(0, { w:12, jednosmerka:1, rady:[4.8, .9, 0, 0] }));
  assert.ok(sikme.length > 250 && sikme.every(o => o.dx > .4 && o.dx < .6));
});

test('Pruh pro jízdu navazuje plynule, chodec na širokém chodníku i u zdi zůstane na svém pásu', () => {
  const kus = (id, x, w, rady, navic) => ({ id, trida:'minor', w, rady, p:[[x, 0], [x + 100, 0]], kotva:[id, 0, id, 1], ...navic });
  const [t] = spojTrasy([kus(1, 0, 9, [2.05, .8, 0, 0], { kraje:{ 1:[4, 3] } }), kus(2, 100, 7, undefined), kus(3, 200, 10, [2.05, .8, 2.05, .8], { kraje:{ 1:[1.2, 0] } })]);
  t.s = [0, 100, 200, 300];
  const pas = pasUlice(t, t.s), v = [0, 0];
  assert.ok(Math.abs(pas.nejuz - 5.9) < 1e-9);
  let minule;
  for (let d = 0; d <= 300; d++) {
    vPasu(pas, d, v);
    const w = [9, 7, 10][Math.min(2, Math.floor(d / 100))];
    assert.ok(Math.abs(v[1]) + v[0] / 2 <= w / 2 + 1.1, `${d} ${v}`);
    if (minule) assert.ok(Math.abs(v[0] - minule[0]) < .3 && Math.abs(v[1] - minule[1]) < .12, `${d} ${v}`);
    minule = [...v];
  }
  const o = { barva:.4 };
  const uKraje = (i, d, s) => { const k = pasChodce(t, i, d, s, o); assert.ok(k >= o.meze[0] && k <= o.meze[1], [i, d, s, k, ...o.meze].join(' ')); return k; };
  assert.ok(uKraje(1, 50, -1) > 4.5 && uKraje(1, 50, -1) < 8.5 && uKraje(1, 50, 1) < 7.5);
  for (let d = 90; d < 110; d += .25) { const i = d < 100 ? 1 : 2, a = uKraje(i, d, -1), b = uKraje(d + .25 < 100 ? 1 : 2, d + .25, -1); assert.ok(Math.abs(a - b) < .75, `${d} ${a} ${b}`); }
  // V uličce bez chodníku se chodí po vozovce u zdi.
  const [uzka] = spojTrasy([kus(1, 0, 5, undefined, { odZdi:true })]);
  uzka.s = [0, 100];
  assert.ok(pasChodce(uzka, 1, 50, 1, o) < 2.5 && o.meze[1] < 2.5 && o.meze[0] > 0);
});

test('Čáry dělí místo, které vedle stojících aut zbývá, a krajní čára u nich není', () => {
  const osa = cary => cary.filter(([a, b, , k]) => b - a < .3 && Math.abs((a + b) / 2) < 3).map(([a, b]) => (a + b) / 2);
  const bez = znaceniVozovky({ trida:'tertiary' }, 11, 'CZE', [2, 2]), s = znaceniVozovky({ trida:'tertiary', rady:[4.8, .8, 0, 0] }, 11, 'CZE', [2, 2]);
  assert.ok(osa(bez).length && s.length);
  // Řada je vlevo, takže se dělicí čára posune doprava, tedy do záporných čísel.
  assert.ok(s.some(([a, b]) => Math.abs((a + b) / 2 + 2.4) < .2), JSON.stringify(s));
  const kraj = rady => znaceniVozovky({ trida:'minor', rady }, 6, 'JPN', [0, 0]).length;
  assert.ok(kraj([2, .5, 0, 0]) < kraj(undefined));
});

test('Vrstva stojících aut drží strop, uklízí vjezdy a nepřeskládává se, když hráč stojí', () => {
  const scena = new T.Group(), ukoly = mistaStani(svet(0), () => 3, () => -Infinity, false, () => 1);
  let vyrobeno = 0, prirazeno = 0;
  const vyrob = (tvar, zdalky, pocet) => {
    vyrobeno++;
    const geo = new T.BoxGeometry(1.8, 1.5, 4.4), m = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), pocet);
    geo.setAttribute('zivot', new T.InstancedBufferAttribute(new Float32Array(3 * pocet), 3));
    m.name = 'stani';
    return m;
  };
  const vrstva = stojiciAuta(T, scena, { ukoly, dosah:188, uspora:false, zem:() => 3, smi:() => true, priprav:o => { o.sit = 'a' + Math.floor(o.barva * 3); prirazeno++; }, vyrob, uklid() {} });
  const kamera = new T.PerspectiveCamera(60, 1.7, .1, 1000), p = { x:0, y:3, z:0 };
  kamera.position.set(0, 5, 0); kamera.lookAt(100, 4, 0); kamera.updateMatrixWorld();
  const auta = []; const seznam = { pridej:o => auta.push(o) }, pohyb = { zarad() {} };
  const krok = () => { auta.length = 0; vrstva.krok(p, kamera, seznam, pohyb); return auta.length; };
  for (let k = 0; k < 200; k++) krok();
  const vidi = krok(), verze = () => scena.children.filter(c => c.name === 'stani').reduce((s, m) => s + m.instanceMatrix.version, 0), pred = verze();
  assert.ok(vidi > 25 && vidi <= 420, String(vidi));
  assert.equal(scena.children.filter(c => c.name === 'stani').reduce((s, m) => s + m.count, 0), vidi);
  for (let k = 0; k < 30; k++) krok();
  assert.equal(verze(), pred);
  assert.ok(vyrobeno <= 12 && prirazeno <= vrstva.vsechna().length);
  // Za zády zůstanou jen auta nablízku, po otočení se objeví ostatní.
  assert.ok(auta.every(o => o.x > -47));
  kamera.lookAt(-100, 4, 0); kamera.updateMatrixWorld(); krok();
  assert.ok(auta.some(o => o.x < -90) && !auta.some(o => o.x > 47));
  // Vjezd na dvůr se uvolní, převzaté auto zmizí a nic se nezdvojí.
  const cil = auta.find(o => o.x < -20), u = [cil.x, cil.z + 9, cil.x, cil.z > 0 ? 4.5 : -4.5, 1.5, 1, 0, 1.5, 2];
  assert.equal(vrstva.dvur('0,0', { vjezdy:Float32Array.from(u) }), true);
  assert.equal(vrstva.dvur('0,0', { vjezdy:Float32Array.from(u) }), false);
  krok();
  assert.ok(!auta.includes(cil) && !vrstva.vsechna().includes(cil));
  const vzato = auta[0], predtim = auta.length;
  vzato.prevzaty = true;
  krok();
  assert.ok(!auta.includes(vzato) && auta.length === predtim - 1);
  assert.equal(new Set(auta).size, auta.length);
  vrstva.zrus();
  assert.equal(scena.children.length, 0);
});

test('Ulice se nerozšíří přes dům, který vystupuje z řady', () => {
  const dum = (x, z, w, d) => ({ p:[[x, z], [x + w, z], [x + w, z + d], [x, z + d]], h:9 });
  const sirka = vystouply => {
    const buildings = [];
    for (let x = -200; x < 200; x += 14) for (const k of [-1, 1]) buildings.push(dum(x, k > 0 ? 9 : -19, 13.5, 10));
    if (vystouply) buildings.push(dum(10, 3.2, 12, 8));
    const t = { trida:'minor', w:5.5, p:[[-200, 0], [200, 0]], kotva:[1, 2, 3, 4], usek:[0, 400] };
    sirkyUlic({ roads:[t], buildings, populace:null, origin:[14, 50], meta:{} }, 'CZE', null);
    return t.w;
  };
  const volna = sirka(false);
  assert.ok(volna > 6.5, `bez překážky má být ulice široká, vyšlo ${volna}`);
  assert.ok(sirka(true) <= 6.4, `dům 3,2 metru od osy ji nepustí dál, vyšlo ${sirka(true)}`);
  assert.ok(sirka(true) >= 5.5, 'a užší než obvykle kvůli jednomu domu nebude');
});
