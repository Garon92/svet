import test from 'node:test';
import assert from './tvrzeni.mjs';
import { plynulost, rozliseni, JEMNE } from '../assets/planeta/rozliseni.js';

test('Bez jemného obrazu se rozlišení řídí stejně jako dřív', () => {
  const r = rozliseni();
  let stare = 1;
  // Pevná řada plynulosti: propad, zotavení, kolísání kolem hranic.
  const rada = [60, 60, 25, 24, 20, 12, 26, 40, 53, 54, 60, 60, 60, 25, 54, 54, 54, 54, 60, 120, 3, 3, 3, 3, 3, ...Array(20).fill(58)];
  for (const fps of rada) {
    stare = Math.min(1, Math.max(.58, stare + (fps < 26 ? -.12 : fps > 53 ? .04 : 0)));
    r.vterina(fps);
    assert.ok(Math.abs(r.meritko - stare) < 1e-9, `${fps}: ${r.meritko} místo ${stare}`);
  }
});

test('Jemný obraz přijde až po klidných vteřinách a strop nepřekročí', () => {
  const r = rozliseni(JEMNE), zmeny = [];
  for (let s = 1; s <= 30; s++) if (r.vterina(60)) zmeny.push(s);
  assert.deepEqual(zmeny, [3, 6, 9, 12]);
  assert.equal(r.meritko, JEMNE);
  assert.ok(JEMNE ** 2 * 2.25 <= 4.61);
});

test('Při poklesu se vrátí o krok a hned to znovu nezkouší', () => {
  const r = rozliseni(JEMNE);
  for (let s = 0; s < 6; s++) r.vterina(60);
  const pred = r.meritko;
  assert.equal(r.vterina(50), false, 'Jediná pomalá vteřina obraz nemění');
  assert.equal(r.vterina(50), true);
  assert.ok(r.meritko < pred && r.meritko >= 1);
  let ceka = 0;
  while (!r.vterina(60)) ceka++;
  assert.ok(ceka >= 24, 'Čekal ' + ceka);
  // Střídání 60 a 50 snímků nesmí obraz přepínat pořád dokola.
  let zmen = 0;
  for (let s = 0; s < 120; s++) if (r.vterina(s % 4 < 2 ? 60 : 50)) zmen++;
  assert.ok(zmen <= 3, 'Přepnutí ' + zmen);
});

test('Zásek vrátí jemný obraz rovnou pod základ', () => {
  const r = rozliseni(JEMNE);
  for (let s = 0; s < 12; s++) r.vterina(60);
  r.vterina(20);
  assert.ok(Math.abs(r.meritko - .88) < 1e-9);
});

test('Úsporný režim se stropem 30 snímků za vteřinu nemá rychlý počítač za pomalý', () => {
  const r = rozliseni();
  // Tři pomalejší vteřiny po přistání obraz zmenší, dalších třicet se ale vrací na plnou velikost.
  for (const fps of [12, 15, 18]) r.vterina(plynulost(fps, true));
  assert.ok(r.meritko < .7);
  for (let s = 0; s < 30; s++) r.vterina(plynulost(27 + s % 4, true));
  assert.equal(r.meritko, 1);
  for (const fps of [20, 23, 26]) assert.equal(r.vterina(plynulost(fps, true)), false, 'mezi 20 a 27 se nic nemění');
  assert.equal(r.vterina(plynulost(19, true)), true, 'pod 20 je to opravdu pomalé');
  for (const fps of [5, 26, 30, 60, 120]) assert.equal(plynulost(fps, false), fps);
});
