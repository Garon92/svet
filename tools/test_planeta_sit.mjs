// Lhůty mapových vrstev s umělými hodinami. Skutečná síť ani čekání tu nejsou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lhuta, prislo } from '../assets/planeta/sit.js';
import { porost, predemPokryv } from '../assets/planeta/porost.js';
import { upravPokryv, PARK, LES } from '../assets/planeta/puda.js';

function hodiny(t, zacatek = 1e6) {
  let ted = zacatek, id = 0;
  const plan = new Map();
  t.mock.method(performance, 'now', () => ted);
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => { plan.set(++id, { fn, kdy: ted + ms }); return id; });
  t.mock.method(globalThis, 'clearTimeout', i => plan.delete(i));
  return { plan, posun(ms, kazdych, pri) {
    const konec = ted + ms;
    let dalsi = kazdych ? ted + kazdych : Infinity;
    for (;;) {
      const [i, u] = [...plan].sort((a, b) => a[1].kdy - b[1].kdy)[0] || [0, { kdy: Infinity }];
      if (Math.min(u.kdy, dalsi) > konec) { ted = konec; return; }
      if (dalsi <= u.kdy) { ted = dalsi; dalsi += kazdych; pri(); }
      else { ted = u.kdy; plan.delete(i); u.fn(); }
    }
  } };
}

test('Služba, která mlčí, skončí po své lhůtě', t => {
  const cas = hodiny(t), l = lhuta(3000);
  cas.posun(2999);
  assert.ok(!l.signal.aborted);
  cas.posun(60);
  assert.ok(l.signal.aborted);
  assert.equal(cas.plan.size, 0);
});

test('Dokud do vlákna přitékají data, lhůta se prodlužuje, a má konec', t => {
  const cas = hodiny(t, 2e6), l = lhuta(3000), kratka = lhuta(1000);
  cas.posun(9000, 300, prislo);
  assert.ok(!l.signal.aborted && !kratka.signal.aborted, 'pomalá síť není výpadek');
  cas.posun(600);
  assert.ok(!l.signal.aborted, 'krátká pauza nevadí');
  cas.posun(200);
  assert.ok(l.signal.aborted && kratka.signal.aborted, 'po odmlce všech služeb čekání skončí');
  const dlouha = lhuta(3000);
  cas.posun(15900, 100, prislo);
  assert.ok(!dlouha.signal.aborted);
  cas.posun(900, 100, prislo);
  assert.ok(dlouha.signal.aborted, 'ani nekonečný proud nezdrží přistání bez omezení');
});

test('Po dlouhém výpočtu dostanou čekající data ještě šanci', t => {
  const cas = hodiny(t, 3e6), l = lhuta(3000);
  prislo();
  // Časovač po zaseknutém vlákně předběhne data o chvíli.
  cas.posun(3020);
  assert.ok(!l.signal.aborted);
  prislo();
  cas.posun(600);
  assert.ok(!l.signal.aborted);
  l.konec();
  assert.ok(l.signal.aborted);
  assert.equal(cas.plan.size, 0);
});

const svet = () => ({ origin: [14.42, 50.08], size: 321, step: 8, heights: new Float32Array(321 * 321).fill(9), cover: new Uint8Array(321 * 321), meta: { plnaCHM: true } });

test('Mapa pokryvu se žádá předem a při rychlém selhání podruhé', async t => {
  const dotazy = [];
  t.mock.method(globalThis, 'fetch', async url => { dotazy.push(String(url)); return new Response('výpadek', { status: 503 }); });
  const predem = predemPokryv([14.42, 50.08]);
  assert.equal(dotazy.filter(u => u.includes('esa-worldcover-map')).length, 1);
  // Pro zem dotaz nese jen zaokrouhlený výřez, ne přesný bod.
  assert.ok(!dotazy[0].includes('50.08&') && !dotazy[0].includes('14.42&'));
  await predem.mapa.catch(() => {});
  await porost(svet(), true, predem);
  assert.equal(dotazy.filter(u => u.includes('esa-worldcover-map')).length, 2);
  // Jiné místo si dřívější odpověď nevezme.
  dotazy.length = 0;
  await porost({ ...svet(), origin: [2.35, 48.86] }, true, predem);
  assert.equal(dotazy.filter(u => u.includes('esa-worldcover-map')).length, 1);
  predem.zrus();
});

test('Park bez výšek korun má stromy tam, kde je na mapě souvislá zeleň', () => {
  const n = 9, kod = new Uint8Array(n * n).fill(30), uziti = new Uint8Array(n * n).fill(PARK);
  for (let j = 2; j < 7; j++) for (let i = 2; i < 7; i++) kod[j * n + i] = 10;
  kod[8] = 10;
  const data = () => ({ size: n, step: 8, heights: new Float32Array(n * n).fill(5), uziti });
  const stromy = k => k.filter(t => t === 10).length;
  const bez = kod.slice();
  upravPokryv(data(), bez, () => 0, { pas: 'mirny' });
  assert.equal(stromy(bez), 9, 'okraj a osamělé políčko jsou trávník');
  assert.ok(bez[4 * n + 4] === 10 && bez[2 * n + 2] === 30 && bez[8] === 30);
  // Změřené nulové výšky mají přednost před mapou pokryvu.
  const mereny = kod.slice();
  upravPokryv({ ...data(), koruna: () => 0 }, mereny, () => 0, { pas: 'mirny' });
  assert.equal(stromy(mereny), 0);
  const les = kod.slice();
  upravPokryv({ ...data(), uziti: new Uint8Array(n * n).fill(LES) }, les, () => 0, { pas: 'mirny' });
  assert.equal(stromy(les), 26, 'les mimo park se nemění');
});
