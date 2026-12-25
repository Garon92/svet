// Ohyby ulic: sousední úseky se dotknou v ose úhlu, takže mezi nimi nezbude klín bez povrchu.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { navaznosti, zkoseni } from '../assets/planeta/ohyby.js';

// Roh úseku v půdorysu tak, jak ho staví svet.js: posun podél ulice je sklon krát vzdálenost od osy.
const usek = (trasa, i) => { const [a, b] = [trasa.p[i - 1], trasa.p[i]], dx = b[0] - a[0], dz = b[1] - a[1]; return { x: a[0], z: a[1], dx, dz, len: Math.hypot(dx, dz), posun: 0, i, trasa }; };
const roh = (u, sklon, konec, bok) => { const t = (konec ? u.len : 0) + bok * sklon, x = u.dx / u.len, z = u.dz / u.len; return [u.x + x * t + z * bok, u.z + z * t - x * bok]; };
const daleko = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

test('Rohy sousedních úseků splynou v každém ohybu do sta stupňů', () => {
  for (const uhel of [-95, -60, -20, -3, 3, 20, 45, 60, 90, 95]) for (const natoceni of [0, 37, 170]) {
    const s = d => { const a = d * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; }, [a, b] = [s(natoceni), s(natoceni + uhel)];
    const t = { p: [[-30 * a[0], -30 * a[1]], [0, 0], [25 * b[0], 25 * b[1]]] }, [u, v] = [usek(t, 1), usek(t, 2)], [, konec] = zkoseni(u, new Map()), [zacatek] = zkoseni(v, new Map());
    for (const bok of [-3, -1, 2, 4]) assert.ok(daleko(roh(u, konec, true, bok), roh(v, zacatek, false, bok)) < 1e-9, `${uhel}°, ${bok} m od osy`);
  }
});

test('Přímý kus se neseřezává, ostrý roh a slepý konec zůstanou bez zkosení', () => {
  const rovne = { p: [[0, 0], [10, 0], [20, 0]] };
  assert.ok(Math.abs(zkoseni(usek(rovne, 1))[1]) < 1e-12);
  assert.deepEqual([zkoseni(usek(rovne, 1))[0], zkoseni(usek(rovne, 2))[1]], [undefined, undefined]);
  // Dlouhý úsek se dělí na kusy, uvnitř navazují kolmo.
  const dlouhy = { p: [[0, 0], [200, 0], [200, 50]] }, kus = { dx: 80, dz: 0, len: 80, posun: 60, i: 1, trasa: dlouhy };
  assert.deepEqual(zkoseni(kus), [0, 0]);
  assert.notEqual(zkoseni({ ...kus, posun: 120 })[1], 0);
  const zpatky = { p: [[0, 0], [10, 0], [1, 3]] };
  assert.equal(zkoseni(usek(zpatky, 1))[1], undefined);
  // Zdvojený bod v mapě směr neztratí.
  const zdvojeny = { p: [[0, 0], [10, 0], [10, 0], [10, 10]] };
  assert.ok(Math.abs(Math.abs(zkoseni(usek(zdvojeny, 1))[1]) - 1) < 1e-9);
});

test('Ulice rozdělená v mapě na dvě linky drží pohromadě v obou směrech kreslení', () => {
  const a = [[0, 0], [30, 0]], b = [[30, 0], [50, 20]];
  for (const [p, q] of [[a, b], [a, b.toReversed()], [a.toReversed(), b], [a.toReversed(), b.toReversed()]]) {
    const s = { p }, t = { p: q }, smery = navaznosti([s, t]), uzel = [30, 0];
    const rohy = [s, t].map(c => { const u = usek(c, 1), konec = daleko(c.p[1], uzel) < 1, k = zkoseni(u, smery); assert.equal(k[konec ? 0 : 1], undefined); return [-2, 2].map(bok => roh(u, k[konec ? 1 : 0], konec, bok)); });
    for (const r of rohy[0]) assert.ok(Math.min(...rohy[1].map(o => daleko(r, o))) < 1e-9, JSON.stringify([p, q]));
  }
  // Uzavřený okruh navazuje sám na sebe.
  const okruh = { p: [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]] }, smery = navaznosti([okruh]);
  assert.ok(daleko(roh(usek(okruh, 4), zkoseni(usek(okruh, 4), smery)[1], true, 2), roh(usek(okruh, 1), zkoseni(usek(okruh, 1), smery)[0], false, 2)) < 1e-9);
});

test('Křižovatka, most nad silnicí ani přejezd se za ohyb nepovažují', () => {
  const a = { p: [[0, 0], [30, 0]] }, b = { p: [[30, 0], [50, 20]] }, c = { p: [[30, 0], [30, -40]] }, prubezna = { p: [[30, -20], [30, 0], [30, 20]] };
  assert.equal(navaznosti([a, b]).size, 2);
  for (const dalsi of [c, prubezna]) assert.equal(navaznosti([a, b, dalsi]).size, 0);
  assert.equal(navaznosti([a, { ...b, koleje: true }]).size, 0);
  assert.equal(navaznosti([a, { ...b, most: [5, 5] }]).size, 0);
  assert.equal(navaznosti([{ p: [[0, 0]] }, { p: [] }]).size, 0);
});
