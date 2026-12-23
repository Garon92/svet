import { test } from 'node:test';
import assert from 'node:assert/strict';
import { natahniDraty, podilUlic, druhSloupu, kresliSloup } from '../assets/planeta/dratovi.js';

// Rovná ulice podél osy x s domy po obou stranách, rozdělená na úseky po 60 m.
function ulice({ w = 6, delka = 300, vyska = 7, odstup = 6, trida = 'residential', dira } = {}) {
  const trasa = {}, cesty = [], domy = [];
  for (let x = 0; x < delka; x += 60) cesty.push({ x, z:0, dx:60, dz:0, w, len:60, delka:x, trida, trasa });
  for (let x = 5; x < delka; x += 14) for (const s of [-1, 1]) {
    const z0 = s * (w / 2 + odstup), z1 = z0 + s * 9, a = Math.min(z0, z1), b = Math.max(z0, z1);
    domy.push({ x0:x, x1:x + 10, z0:a, z1:b, y:vyska, vyska, p:[[x, a], [x + 10, a], [x + 10, b], [x, b]] });
  }
  if (dira) domy.push(dira);
  return { cesty, domy };
}
const strechaZ = domy => (x, z) => domy.reduce((y, d) => x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1 ? Math.max(y, d.y) : y, -Infinity);
function natahni(u, profil, navic = {}) {
  const data = { meta:{}, bezStromu:[] }, pole = { domy:u.domy, cesty:u.cesty, ...navic };
  natahniDraty([pole], data, profil, { teren:() => 1, strecha:strechaZ(u.domy), vPlose:() => false, dil:() => pole,
    uCesty:(x, z, rezerva, vlastni) => u.cesty.some(c => c !== vlastni && x > c.x && x < c.x + c.dx && Math.abs(z) < c.w / 2 + rezerva && c.trasa !== vlastni?.trasa) });
  return { data, pole, draty:data.draty, sloupy:pole.sloupy || [] };
}
const japonsko = { stat:'JPN', region:'vychod', vlevo:true, raz:{ draty:1 } }, indie = { stat:'IND', region:'monzun', vlevo:true, raz:{ draty:1 } };

test('Sloupy stojí podél ulice mimo vozovku a dráty mezi nimi visí nad ní', () => {
  for (const profil of [japonsko, indie, { stat:'USA', region:'zapad', raz:{ draty:1 } }]) {
    const u = ulice(), { data, draty, sloupy } = natahni(u, profil), n = draty.length / 8;
    assert.ok(sloupy.length >= 7 && sloupy.length <= 14, profil.stat + ' ' + sloupy.length);
    assert.equal(data.meta.sloupyOdhad, sloupy.length);
    assert.equal(new Set(sloupy.map(s => Math.sign(s.z))).size, 1, 'celá řada je na jedné straně');
    for (const s of sloupy) {
      assert.ok(Math.abs(s.z) > 3.2 && Math.abs(s.z) < 4.2, String(s.z));
      assert.equal(s.druh, druhSloupu(profil.stat));
      // Konzoly míří napříč ulicí.
      assert.ok(Math.abs(s.nx) < 1e-9 && Math.abs(Math.abs(s.nz) - 1) < 1e-9);
    }
    const x = sloupy.map(s => s.x).sort((a, b) => a - b);
    for (let i = 1; i < x.length; i++) assert.ok(x[i] - x[i - 1] > 18 && x[i] - x[i - 1] < 55, x.join());
    assert.ok(n > sloupy.length * 4 && draty.every(Number.isFinite));
    for (let i = 0; i < draty.length; i += 8) {
      const L = Math.hypot(draty[i] - draty[i + 3], draty[i + 2] - draty[i + 5]), nejniz = Math.min(draty[i + 1], draty[i + 4]) - draty[i + 6];
      assert.ok(L < 70 && draty[i + 6] >= 0 && draty[i + 7] > .004 && draty[i + 7] < .05);
      if (L > 20) assert.ok(nejniz > 1 + 3.3, 'drát nízko nad ulicí ' + nejniz);
    }
  }
  // V Indii je svazek kabelů, ve Spojených státech ne.
  assert.ok(natahni(ulice(), indie).draty.length > 1.3 * natahni(ulice(), { ...indie, stat:'KEN' }).draty.length);
});

test('Drát neprojde domem, vyhne se lampě a každý dům má nejvýš jednu přípojku', () => {
  const volne = natahni(ulice(), japonsko), kusy = p => p.draty.length / 8;
  // Úzká věž uprostřed rozpětí mezi dvěma sloupy.
  const [s1, s2] = volne.sloupy.slice().sort((a, b) => a.x - b.x).slice(3, 5), X = (s1.x + s2.x) / 2;
  const ucpane = natahni(ulice({ dira:{ x0:X - 4, x1:X + 4, z0:-9, z1:9, y:30, vyska:30, p:[[X - 4, -9], [X + 4, -9], [X + 4, 9], [X - 4, 9]] } }), japonsko);
  for (let i = 0; i < ucpane.draty.length; i += 8) {
    const d = ucpane.draty.subarray(i, i + 8), L = Math.hypot(d[0] - d[3], d[2] - d[5]);
    if (L > 18) assert.ok(!(Math.min(d[0], d[3]) < X - 4 && Math.max(d[0], d[3]) > X + 4), 'drát vede skrz věž');
  }
  assert.equal(ucpane.sloupy.length, volne.sloupy.length);
  assert.ok(kusy(ucpane) < kusy(volne) - 4);
  const lampy = volne.sloupy.map(s => [s.x, s.z]), sLampami = natahni(ulice(), japonsko, { lampy });
  for (const s of sLampami.sloupy) for (const [x, z] of lampy) assert.ok(Math.hypot(s.x - x, s.z - z) > 1);
  // Přípojky končí na obvodu domů, každá na jiném.
  const u = ulice(), { draty } = natahni(u, japonsko), cile = [];
  for (let i = 0; i < draty.length; i += 8) {
    const [X, Y, Z] = draty.subarray(i + 3, i + 6), d = u.domy.find(d => X > d.x0 - .01 && X < d.x1 + .01 && Math.min(Math.abs(Z - d.z0), Math.abs(Z - d.z1)) < .01);
    if (d) { cile.push(d); assert.ok(Y < d.y); }
  }
  assert.ok(cile.length > 6 && new Set(cile).size === cile.length, String(cile.length));
  // Dlouhý dům stojí u několika sloupů, přípojku má přesto jednu.
  const dlouhy = ulice();
  dlouhy.domy = [[-18, -9], [9, 18]].map(([a, b]) => ({ x0:0, x1:300, z0:a, z1:b, y:7, vyska:7, p:[[0, a], [300, a], [300, b], [0, b]] }));
  dlouhy.domy.push({ ...dlouhy.domy[0], x0:900, x1:910, p:[[900, 9], [910, 9], [910, 18], [900, 18]] });
  const r = natahni(dlouhy, japonsko).draty;
  let pripojky = 0;
  for (let i = 0; i < r.length; i += 8) if (Math.abs(Math.abs(r[i + 5]) - 9) < .01) pripojky++;
  assert.equal(pripojky, 2);
});

test('Kde proud vede pod zemí, sloupy nejsou', () => {
  assert.equal(natahni(ulice(), { ...japonsko, raz:{ draty:.02 } }).draty, undefined);
  assert.equal(natahni(ulice({ trida:'motorway' }), japonsko).sloupy.length, 0);
  // Evropská vesnice sloupy mívá, činžovní čtvrť ne.
  const cesko = { stat:'CZE', region:'stred', raz:{ draty:.4 } };
  assert.ok(podilUlic(cesko, 'CZE', 6, 6) > .3 && podilUlic(cesko, 'CZE', 6, 16) === 0);
  assert.ok(podilUlic(japonsko, 'JPN', 16, 12) < .4 * podilUlic(japonsko, 'JPN', 6, 12));
  assert.ok(podilUlic({ region:'zapad', raz:{ draty:.8 } }, 'USA', 7, 30) < .1);
});

test('Sloup je uzavřená síť správné výšky', () => {
  for (const druh of ['japonsky', 'dreveny', 'betonovy']) {
    const body = [], h = 9;
    kresliSloup({ x:5, y:2, z:-3, h, ux:1, uz:0, nx:0, nz:1, druh, trafo:true, odstin:.4 }, (x, y, z, barva, u, v, jas) => body.push([x, y, z, jas]), c => c);
    assert.equal(body.length % 3, 0);
    assert.ok(body.length > 60 && body.length < 1500, druh + ' ' + body.length);
    assert.ok(body.flat().every(Number.isFinite));
    const y = body.map(b => b[1]);
    assert.ok(Math.abs(Math.min(...y) - 1.6) < .01 && Math.abs(Math.max(...y) - 11) < .1, druh);
    assert.ok(body.every(b => Math.hypot(b[0] - 5, b[2] + 3) < 1.3));
  }
});
