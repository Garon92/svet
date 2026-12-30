import test from 'node:test';
import assert from './tvrzeni.mjs';
import { doMapy, zMapy } from '../assets/planeta/prostor.js';
import { zacatek, soused, mistniBod, predpoved, zmerRychlost, prenes, prechod, stropKeKraji, vyrovnejTempo, NEJRYCHLEJI } from '../assets/planeta/cesta.js';
import { pohyb } from '../assets/planeta/pohyb.js';

const blizko = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, [a, b].join(' × '));
for (const lat of [-90, -89.997, -85.001, 50, 0, 85.00001, 89.997, 90]) {
  test('Přelet a zpětný převod u 180. poledníku, šířka ' + lat, () => {
    const m = zacatek({ id: 'online', origin: [179.9999, lat] });
    for (const x of [-980, 0, 862]) for (const z of [-930, 0, 910]) {
      const bod = doMapy(m.origin, x, z);
      assert.ok(Math.abs(bod[1]) <= 90 && Math.abs(bod[0]) <= 180);
      const [u, v] = zMapy(m.origin, bod);
      blizko(x, u); blizko(z, v);
      if (!x && !z) continue;
      const p = { x, z };
      const cil = soused(m, p);
      assert.ok(prechod(m, p, cil));
      const [a, b] = mistniBod(m, p, cil);
      const [c, d] = mistniBod(cil, { x: a, z: b }, m);
      blizko(c, x); blizko(d, z);
    }
  });
}
test('Odlet z balíčku, přenos přes různou hladinu, otočení a návrat', () => {
  const m = zacatek({ id: 'rio', origin: [-43, -23] });
  const a = { x: 890, z: 150, y: 180, smer: .3, sklon: -.5, leti: true, vy: 12, stoji: false };
  const n = soused(m, a);
  assert.equal(prechod(m, { ...a, x: -850 }, n), false);
  assert.equal(soused(m, { x: 32, z: 210 }), null);
  const f = pohyb({ domy: [], size: 2, step: 10, heights: [5, 5, 5, 5] }, [0, 0], 0, () => {});
  prenes(m, a, n, f, -70);
  blizko(f.p.x, -134); blizko(f.p.z, 150);
  blizko(f.p.vyska, 105);
  for (const k of ['leti', 'smer', 'sklon', 'vy']) assert.equal(f.p[k], a[k]);
  assert.deepEqual(soused(n, { x: -930, z: -45 }), m);
});
test('Dlouhý okruh na severu nikdy nevynutí návrat přes kilometr stranou', () => {
  let m = zacatek({ id: 'online', origin: [0, 84.9] });
  for (const [x, z] of [[900, 0], [0, 900], [-900, 0], [0, -900]]) {
    for (let i = 0; i < 24; i++) {
      const p = { x, z }, cil = soused(m, p);
      assert.ok(prechod(m, p, cil));
      m = cil;
    }
  }
});
test('Přechod hranice mapy v podchodu pokračuje pod střechou, i při vzletu', () => {
  const m = zacatek({ id: 'online', origin:[14,50] });
  const a = { x: 890, z: 0, y: 75, smer: .3, sklon: -.5, leti:false, vy:0, stoji:true };
  const n = soused(m,a);
  const dum = { x0:-144, x1:-124, z0:-8, z1:8, y:19, min:8, vyska:11, podchod:true,
    p:[[-144,-8],[-124,-8],[-124,8],[-144,8]] };
  const f = pohyb({ domy:[dum], size:2, step:400, heights:[5,5,5,5] }, [0,0], 0, assert.fail);
  prenes(m,a,n,f,-70);
  blizko(f.p.x,-134);
  blizko(f.p.y,5);
  f.krok(1,0,1,0,false);
  blizko(f.p.rychlost,1.42);
  // Strop rychlosti před krajem světa platí pro chůzi i let, bez něj se nic nemění.
  f.krok(.05,0,1,0,true,3);
  blizko(f.p.rychlost,3);
  f.krok(.05,0,1,0,true,50);
  blizko(f.p.rychlost,8.4);
  prenes(m,{...a, leti:true, stoji:false, y:76},n,f,-70);
  assert.ok(f.p.leti && f.p.y >= 6 && f.p.y+1.8 < 8);
  f.krok(.05,0,0,1,false);
  assert.ok(f.p.leti && f.p.y+1.8 < 8);
});

// Let po dráze „kudy“ (rychlost v čase), sousední svět se chystá „nacitani“ sekund. Pravidla jsou
// stejná jako v proud.js, jen bez krajiny.
// S „odhadem“ hráče před krajem brzdí, jako když se další svět chystá pomalu.
function let_(kudy, doba, nacitani, origin = [14.4, 50.1], odhad = 0) {
  const dt = .05, ven = { nacteno: 0, vymen: 0, zmareno: 0, kraj: 0, mista: [], vraceni: 0, tempo: [], draha: 0 };
  let m = zacatek({ id: 'online', origin }), p = { x: 0, z: 0 }, dalsi = null, odkud = null, strop = NEJRYCHLEJI;
  const zbyva = t => kraj => !dalsi || !prechod(m, kraj, dalsi.m) ? odhad : Math.max(0, dalsi.hotovo - t);
  for (let t = 0; t < doba; t += dt) {
    let v = kudy(t);
    if (odhad) {
      const r = Math.hypot(...v), smer = v.map(q => q / r);
      strop = vyrovnejTempo(strop, stropKeKraji(p, smer, zbyva(t)), dt);
      v = smer.map(q => q * Math.min(r, strop));
      ven.tempo.push(Math.min(r, strop));
      ven.draha += Math.min(r, strop) * dt;
    }
    p = { x: p.x + v[0] * dt, z: p.z + v[1] * dt };
    ven.kraj = Math.max(ven.kraj, Math.abs(p.x), Math.abs(p.z));
    if (dalsi && t >= dalsi.hotovo && prechod(m, p, dalsi.m)) {
      const [x, z] = mistniBod(m, p, dalsi.m), klic = dalsi.m.mrizka.join();
      ven.mista.push(Math.max(Math.abs(p.x), Math.abs(p.z)));
      if (klic === odkud) ven.vraceni++;
      odkud = m.mrizka.join();
      m = dalsi.m; p = { x, z }; dalsi = null; ven.vymen++;
      assert.notEqual(soused(m, p)?.mrizka.join(), odkud, 'Hned po výměně se hra nesmí vracet');
      continue;
    }
    const cil = soused(m, p, v, odhad || undefined);
    if (!cil || dalsi && (dalsi.m.mrizka.join() === cil.mrizka.join() || prechod(m, predpoved(p, v, odhad || undefined), dalsi.m))) continue;
    if (dalsi) ven.zmareno++;
    dalsi = { m: cil, hotovo: t + nacitani };
    ven.nacteno++;
  }
  return ven;
}
test('Při letu kterýmkoli směrem se svět vymění včas', () => {
  for (const [rychlost, nacitani, nejdal] of [[1.42, 14, 640], [8.4, 14, 700], [29, 9, 760], [29, 13, 880], [120, 7, 1050]])
    for (let u = 0; u < 360; u += 7) {
      const smer = u * Math.PI / 180, v = [rychlost * Math.cos(smer), rychlost * Math.sin(smer)];
      const l = let_(() => v, 5200 / rychlost, nacitani);
      assert.ok(l.vymen >= 3, `${rychlost} m/s, ${u}°: jen ${l.vymen} výměn`);
      assert.ok(Math.max(...l.mista) <= nejdal, `${rychlost} m/s, ${u}°: výměna až ${Math.round(Math.max(...l.mista))} m od středu`);
      assert.ok(l.nacteno <= l.vymen + 2 && l.zmareno <= 1, `${rychlost} m/s, ${u}°: načteno ${l.nacteno}, výměn ${l.vymen}`);
      assert.equal(l.vraceni, 0);
    }
});
test('Když se další svět chystá pomalu, hráč zpomalí a na kraji nestojí', () => {
  // Dřív narazil na kraj a čekal. Na vytíženém počítači se svět při letu chystal i půl minuty.
  for (const [rychlost, nacitani, nejmin] of [[120, 6, 119], [120, 10, 60], [120, 14, 30], [120, 25, 8], [120, 40, 4], [29, 20, 28.9], [29, 30, 3], [29, 45, 3], [20, 20, 19.9], [1.42, 40, 1.4]])
    for (let u = 0; u < 360; u += 15) {
      const smer = u * Math.PI / 180, popis = `${rychlost} m/s, ${u}°, příprava ${nacitani} s`;
      const l = let_(() => [rychlost * Math.cos(smer), rychlost * Math.sin(smer)], Math.min(4000 / rychlost, 900) + 6 * nacitani, nacitani, undefined, nacitani);
      assert.ok(l.vymen >= (rychlost < 2 ? 1 : 2), `${popis}: jen ${l.vymen} výměn`);
      assert.ok(l.kraj <= 998, `${popis}: ${l.kraj} m od středu`);
      const pomalu = Math.min(...l.tempo);
      assert.ok(pomalu >= nejmin, `${popis}: nejpomaleji ${pomalu.toFixed(1)} m/s`);
      assert.ok(l.tempo.filter(q => q < Math.min(5, .9 * rychlost)).length < .01 * l.tempo.length, `${popis}: skoro stál`);
    }
});
test('Zpomalení je plynulé a daleko od kraje hráče nebrzdí', () => {
  const p = { x: 0, z: 0 }, dopredu = [1, 0];
  assert.equal(stropKeKraji(p, dopredu, () => 0), Infinity);
  assert.equal(stropKeKraji(p, dopredu, () => 5), 198);
  // Kilometr od kraje zůstane rychlý let rychlý, i kdyby příprava měla trvat minutu.
  assert.equal(stropKeKraji(p, dopredu, () => 60), 60);
  assert.ok(stropKeKraji({ x: 960, z: 0 }, dopredu, () => 20) < 3);
  assert.ok(stropKeKraji({ x: 960, z: 0 }, [-1, 0], () => 20) >= 60);
  // Šikmo rozhoduje bližší kraj a místo, kde na něj hráč narazí.
  let kde;
  stropKeKraji({ x: 200, z: -700 }, [.6, -.8], kraj => { kde = kraj; return 9; });
  assert.ok(Math.abs(kde.x - 425) < 1e-6 && Math.abs(kde.z + 1000) < 1e-6, JSON.stringify(kde));
  let v = 120;
  for (let i = 0; i < 60; i++) { const w = vyrovnejTempo(v, 10, 1 / 60); assert.ok(v - w <= 1.2 && w >= 10); v = w; }
  assert.ok(v < 51);
  assert.equal(vyrovnejTempo(150, Infinity, 9), NEJRYCHLEJI);
});
test('Přecházení sem a tam přes hranici svět pokaždé nemění', () => {
  // Kolem hranice ve 512 metrech, 80 metrů na obě strany.
  let cas = 0;
  const l = let_(t => { cas = t; return t < 60 ? [512 / 60, 0] : [8 * Math.sign(Math.sin((t - 60) * Math.PI / 20)), 0]; }, 600, 10);
  assert.ok(cas > 500 && l.vymen <= 1, `${l.vymen} výměn`);
});
test('Kdo se od hranice vrací, toho cesta zpátky nic nenačte', () => {
  const m = zacatek({ id: 'online', origin: [14, 50] });
  assert.equal(soused(m, { x: 600, z: 0 }, [-29, 0]), null);
  assert.ok(soused(m, { x: 400, z: 0 }, [29, 0]));
  assert.deepEqual(soused(m, { x: -300, z: 0 }, [120, 0]).mrizka, [1, 0]);
  assert.equal(soused(m, { x: 300, z: -300 }), null);
  // Šikmo a rychle rovnou přes roh, jinak by druhá výměna přišla pozdě.
  assert.deepEqual(soused(m, { x: -400, z: 300 }, [106, 56]).mrizka, [1, 1]);
  assert.deepEqual(soused(m, { x: 500, z: 100 }, [29, 3]).mrizka, [1, 0]);
});
test('Rychlost se měří ze skutečné dráhy a po skoku nebo pauze začíná od nuly', () => {
  const jdi = (v, od, kroku, dt = 16) => { for (let i = 1; i <= kroku; i++) { const ted = { t: od.t + dt, x: od.x + v[0] * dt / 1000, z: od.z + v[1] * dt / 1000 }; r = zmerRychlost(r, od, ted); od = ted; } return od; };
  let r = zmerRychlost([0, 0], undefined, { t: 5, x: 40, z: 3 });
  assert.deepEqual(r, [0, 0]);
  let kde = jdi([120, 0], { t: 0, x: 0, z: 0 }, 130);
  assert.ok(Math.abs(r[0] - 120) < 1 && r[1] === 0, r.join());
  // Zatáčka se projeví do sekundy.
  kde = jdi([0, -120], kde, 63);
  assert.ok(r[1] < -105 && r[0] < 12, r.join());
  // Skok o 400 metrů není let rychlostí 25 km za sekundu, soused se kvůli němu nechystá.
  const skok = { t: kde.t + 16, x: kde.x + 400, z: kde.z };
  assert.deepEqual(zmerRychlost(r, kde, skok), [0, 0]);
  assert.deepEqual(zmerRychlost(r, kde, { ...kde, t: kde.t + 900 }), [0, 0]);
  assert.deepEqual(zmerRychlost([7, 1], kde, { ...kde }), [7, 1]);
});
