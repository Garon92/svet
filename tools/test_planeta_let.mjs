// Hráč nesmí při letu ani při chůzi zůstat viset na překážce, když jde pořád dopředu.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { pohyb } from '../assets/planeta/pohyb.js';
import { prekazky } from '../assets/planeta/prekazky.js';

const dum = (x0, x1, z0, z1, vyska, min = 5) => ({ x0, x1, z0, z1, p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], min, y: min + vyska, vyska, podchod: min > 5 });
function svet({ stromy = [], domy = [] } = {}) {
  const data = { origin: [0, 0], size: 3, step: 1024, heights: Array(9).fill(5), domy, oblast: { pas: 'mirny' } };
  prekazky(data).pridej('0,0', new Float32Array(stromy.flatMap(([x, z, s]) => [x, 5, z, s, 0, 0, 0])));
  const f = pohyb(data, [0, 0], 0, () => {});
  return { data, f, p: f.p };
}
function jdi(f, sekund, { rychle = false, stoupani = 0, sleduj, fps = 60 } = {}) {
  for (let i = 0; i < sekund * fps; i++) { f.krok(1 / fps, 0, 1, stoupani, rychle); sleduj?.(); }
}
test('Strom přesně v cestě hráč obejde a kmenem neprojde', () => {
  for (const leti of [false, true]) for (const rychle of [false, true]) for (const smer of [0, 90, 180, 270, 45, 3]) {
    const s = Math.sin(smer * Math.PI / 180), c = Math.cos(smer * Math.PI / 180);
    const { data, f, p } = svet({ stromy: [[9 * s, -9 * c, 2.2]] }), q = prekazky(data).sloup(9 * s, -9 * c, 6);
    assert.ok(q.r > .2, 'strom má kmen');
    p.smer = smer * Math.PI / 180;
    if (leti) { f.jetpack(); f.krok(.4, 0, 0, 1); f.krok(.3, 0, 0, 0); p.y = 6.6; p.vy = 0; f.pokracuj(); }
    let nejbliz = Infinity;
    jdi(f, leti ? 1.5 : 12, { rychle, sleduj: () => { nejbliz = Math.min(nejbliz, Math.hypot(p.x - q.x, p.z - q.z)); } });
    const popis = `${leti ? 'let' : 'chůze'} ${rychle ? 'rychle ' : ''}${smer}°`;
    assert.ok(p.x * s - p.z * c > 11, `${popis}: zůstal ${(p.x * s - p.z * c).toFixed(2)} m od startu`);
    assert.ok(nejbliz >= q.r + .26, `${popis}: ${nejbliz.toFixed(2)} m od středu kmene`);
    assert.ok(Math.abs(p.x * c + p.z * s) < 3, `${popis}: uhnul moc daleko`);
    assert.equal(p.leti, leti);
  }
});
test('Při letu proti zdi vynese jetpack hráče nad střechu, chodec u zdi zůstane', () => {
  for (const rychle of [false, true]) for (const vyska of [6, 28, 90]) {
    const { f, p } = svet({ domy: [dum(-30, 30, -40, -20, vyska)] });
    f.jetpack(); jdi(f, .1); p.y = 8; p.vy = 0; f.pokracuj();
    let u = 0;
    for (let i = 0; i < 80 && p.z > -100; i++) jdi(f, .1, { rychle, sleduj: () => { if (p.rychlost < 1) u++; } });
    assert.ok(p.z < -100, `dům ${vyska} m: z ${p.z.toFixed(1)}`);
    assert.ok(p.leti && p.y >= 5 + vyska && p.y < 5 + vyska + 12, `dům ${vyska} m: výška ${p.y.toFixed(1)}`);
    assert.ok(u / 60 < .5 + vyska / (rychle ? 45 : 18), `dům ${vyska} m: u zdi ${(u / 60).toFixed(1)} s`);
  }
  const { f, p } = svet({ domy: [dum(-30, 30, -40, -20, 28)] });
  jdi(f, 20);
  assert.ok(p.z > -20 && p.z < -19 && p.y === 5 && !p.leti, JSON.stringify(p));
});
test('Kdo u zdi klesá, přistává nebo jen visí, toho jetpack nikam nenese', () => {
  for (const ukon of ['klesa', 'pristava', 'visi']) {
    const { f, p } = svet({ domy: [dum(-30, 30, -40, -20, 60)] });
    f.jetpack(); jdi(f, .1); p.y = 30; p.z = -19; p.vy = 0; f.pokracuj();
    if (ukon === 'pristava') f.jetpack();
    if (ukon === 'visi') for (let i = 0; i < 180; i++) f.krok(1 / 60, 0, 0, 0, false);
    else jdi(f, .8, { stoupani: ukon === 'klesa' ? -1 : 0 });
    assert.ok(ukon === 'visi' ? Math.abs(p.y - 30) < .01 : p.y < 30, `${ukon}: ${p.y.toFixed(1)}`);
  }
});
test('Pod stropem a na kraji světa se hráč nahoru nenese', () => {
  // Průjezd: nad hlavou je dům, před hráčem zeď.
  const { f, p } = svet({ domy: [dum(-30, 30, -20, 20, 30, 12), dum(-30, 30, -40, -10, 40)] });
  f.jetpack(); jdi(f, .1); p.y = 7; p.vy = 0; f.pokracuj();
  jdi(f, 5, { rychle: true });
  assert.ok(p.y + 1.81 <= 12.001 && p.z > -10, JSON.stringify(p));
  const k = svet();
  k.f.jetpack(); jdi(k.f, .1); k.p.y = 25; k.p.z = -990; k.p.vy = 0; k.f.pokracuj();
  jdi(k.f, 3, { rychle: true });
  assert.ok(k.p.z === -1000 && Math.abs(k.p.y - 25) < .01, JSON.stringify(k.p));
});
