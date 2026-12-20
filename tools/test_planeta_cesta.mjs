import test from 'node:test';
import assert from 'node:assert/strict';
import { doMapy, zMapy } from '../assets/planeta/prostor.js';
import { zacatek, soused, mistniBod, prenes, prechod } from '../assets/planeta/cesta.js';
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
  prenes(m,{...a, leti:true, stoji:false, y:76},n,f,-70);
  assert.ok(f.p.leti && f.p.y >= 6 && f.p.y+1.8 < 8);
  f.krok(.05,0,0,1,false);
  assert.ok(f.p.leti && f.p.y+1.8 < 8);
});
