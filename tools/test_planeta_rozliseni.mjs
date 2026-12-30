import test from 'node:test';
import assert from './tvrzeni.mjs';
import { plynulost, rozliseni, JEMNE } from '../assets/planeta/rozliseni.js';

// Kolikrát a ve kterých vteřinách se změnila velikost obrazu. Každá změna je krátké zastavení.
function beh(r, rada, naMiste) {
  const zmeny = [];
  rada.forEach((fps, s) => { if (r.vterina(fps, naMiste)) zmeny.push(s + 1); });
  return zmeny;
}
const plynule = n => Array(n).fill(60);

test('Bez jemného obrazu se plynulá hra velikosti ani nedotkne', () => {
  const r = rozliseni();
  assert.deepEqual(beh(r, [...plynule(5), 20, ...plynule(20), 50, 40, 30, 45, ...plynule(60)]), []);
  assert.equal(r.meritko, 1);
});

test('Jemný obraz přijde, když hráč stojí, nejvýš ve dvou krocích', () => {
  const r = rozliseni(JEMNE);
  assert.deepEqual(beh(r, plynule(30), true), [3, 6]);
  assert.equal(r.meritko, JEMNE);
  assert.ok(JEMNE ** 2 * 2.25 <= 4.61);
});

test('Za letu se obraz zvětší nejvýš jednou za půl minuty', () => {
  assert.deepEqual(beh(rozliseni(JEMNE), plynule(120), false), [30, 60]);
  // Rychlý displej na tom nic nemění.
  assert.deepEqual(beh(rozliseni(JEMNE), Array(29).fill(120), false), []);
});

test('Co zařízení zvládlo minule, platí od začátku a dál se nemění', () => {
  const r = rozliseni(JEMNE);
  beh(r, plynule(12), true);
  assert.equal(r.overeno, JEMNE);
  const dalsi = rozliseni(JEMNE, r.overeno);
  assert.equal(dalsi.meritko, JEMNE);
  assert.deepEqual(beh(dalsi, plynule(120), false), []);
  assert.equal(rozliseni(1, 1.43).meritko, 1, 'Úsporný režim jemný obraz nedostane');
  assert.equal(rozliseni(JEMNE, NaN).meritko, 1);
  assert.equal(rozliseni(JEMNE, .1).meritko, .58);
});

test('Čerstvě zvětšený obraz platí za ověřený, až když pár vteřin běží plynule', () => {
  const r = rozliseni(JEMNE);
  beh(r, plynule(3), true);
  assert.ok(r.meritko > 1 && r.overeno === 1);
  beh(r, [50, 50]);
  assert.equal(r.meritko, 1);
  assert.equal(r.overeno, 1);
});

test('Při poklesu se vrátí o krok a hned to znovu nezkouší', () => {
  const r = rozliseni(JEMNE, JEMNE);
  assert.equal(r.vterina(50), false, 'Jediná pomalá vteřina obraz nemění');
  assert.equal(r.vterina(50), true);
  assert.ok(r.meritko < JEMNE && r.meritko > 1);
  assert.equal(r.overeno, r.meritko);
  let ceka = 0;
  while (!r.vterina(60)) ceka++;
  assert.ok(ceka >= 24, 'Čekal ' + ceka);
  // Střídání 60 a 50 snímků nesmí obraz přepínat pořád dokola.
  const zmen = beh(r, Array.from({ length: 120 }, (_, s) => s % 4 < 2 ? 60 : 50)).length;
  assert.ok(zmen <= 3, 'Přepnutí ' + zmen);
});

test('Pomalý počítač dostane menší obraz a po uklidnění se vrátí najednou, ne po kouskách', () => {
  const r = rozliseni(JEMNE, JEMNE);
  assert.equal(r.vterina(20), false, 'Jediný zásek obraz nemění');
  assert.equal(r.vterina(20), true);
  assert.ok(Math.abs(r.meritko - .785) < 1e-9);
  assert.deepEqual(beh(r, plynule(26), true), [25]);
  assert.equal(r.meritko, 1);
  const slaby = rozliseni(1);
  beh(slaby, Array(20).fill(12));
  assert.equal(slaby.meritko, .58);
});

test('Úsporný režim se stropem 30 snímků za vteřinu nemá rychlý počítač za pomalý', () => {
  const r = rozliseni();
  // Pomalé vteřiny obraz zmenší, po pauze se ale při plynulém chodu vrátí na plnou velikost.
  for (const fps of [12, 15, 14, 18]) r.vterina(plynulost(fps, true));
  assert.ok(r.meritko < .7);
  for (let s = 0; s < 40; s++) r.vterina(plynulost(27 + s % 4, true));
  assert.equal(r.meritko, 1);
  for (const fps of [20, 23, 26]) assert.equal(r.vterina(plynulost(fps, true)), false, 'mezi 20 a 27 se nic nemění');
  assert.equal(r.vterina(plynulost(19, true)), false);
  assert.equal(r.vterina(plynulost(19, true)), true, 'dvě vteřiny pod 20 už jsou opravdu pomalé');
  for (const fps of [5, 26, 30, 60, 120]) assert.equal(plynulost(fps, false), fps);
});
