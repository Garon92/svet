// Holé koruny: souvislé větvení od kmene ke špičkám, tenčí směrem ven a bez děr ve tvaru.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { holaKoruna, silaVetve, vzorVetvicek } from '../assets/planeta/hole-koruny.js';
import { strom } from '../assets/planeta/vegetace.js';
import { silaKmene } from '../assets/planeta/skladba.js';
import { presnaHloubka } from '../assets/planeta/presna-hloubka.js';

const oblast = { pas: 'mirne', stromy: ['listnac', 'briza'], strom: 'listnac', dalsiStromy: { 5: 'ker' } };

test('Holou korunu dostane každý opadavý druh, stálezelený ne', () => {
  for (const [typ, druh, nejvic] of [[0, 'listnac', 3200], [1, 'briza', 3200], [3, 'ovocny', 2200], [5, 'ker', 1400]]) {
    const vzor = strom(typ, true, oblast), g = holaKoruna(vzor, druh, typ), p = g.attributes.position.array;
    assert.ok(p.every(Number.isFinite), druh);
    assert.ok(g.index.count / 3 > 300 && g.index.count / 3 < nejvic, `${druh}: ${g.index.count / 3} trojúhelníků`);
    assert.equal(g.attributes.uv.count, g.attributes.position.count);
    g.computeBoundingBox(); vzor.computeBoundingBox();
    const { min, max } = g.boundingBox, listi = vzor.boundingBox;
    // Pod korunou se dá projít a nic netrčí daleko za obrys listí.
    if (druh !== 'ker') assert.ok(min.y > .9, `${druh} sahá až k zemi: ${min.y}`);
    assert.ok(max.y < listi.max.y + .7 && max.x < listi.max.x + .35 && min.z > listi.min.z - .35, `${druh}: ${JSON.stringify([min, max, listi])}`);
  }
  assert.equal(holaKoruna(strom(1, true, { ...oblast, stromy: ['listnac', 'smrk'] }), 'smrk', 1), null);
});

test('Stejný strom má pokaždé stejné větve, jiný druh jiné', () => {
  const g = (typ, druh) => holaKoruna(strom(typ, true, oblast), druh, typ).attributes.position.array;
  assert.deepEqual([...g(0, 'listnac').slice(0, 60)], [...g(0, 'listnac').slice(0, 60)]);
  assert.notDeepEqual([...g(0, 'listnac').slice(-60)], [...g(1, 'briza').slice(-60)]);
});

test('Větev sílí s počtem větví, které nese, a vzor větviček zůstane na plošce', () => {
  assert.ok(silaVetve(0) < .005 && silaVetve(100) > .04 && silaVetve(100) < .06);
  for (const v of [0, 1]) {
    const useky = vzorVetvicek(v);
    assert.ok(useky.length > 100);
    for (const [x, y, a, b, sila] of useky) assert.ok([x, a].every(q => q >= 0 && q <= 1) && y >= 0 && b <= 1 && sila > 0 && sila < .02);
    // Větvičky navazují: každý úsek začíná u paty nebo tam, kde jiný končí.
    const konce = new Set(useky.map(([, , a, b]) => a.toFixed(6) + b.toFixed(6)));
    assert.ok(useky.every(([x, y]) => y === 0 || konce.has(x.toFixed(6) + y.toFixed(6))));
  }
});

test('Kmen odpovídá velikosti stromu a baobab zůstane tlustý', () => {
  for (const druh of ['listnac', 'smrk', 'borovice', 'briza']) assert.ok(silaKmene(druh) > .05 && silaKmene(druh) < .3, `${druh}: ${silaKmene(druh)}`);
  assert.ok(silaKmene('baobab') > 1);
});

test('Pozadí stránky nemůže prosvítat korunami, plátno je neprůhledné', () => {
  const zadano = [], platno = { getContext: (druh, volby) => { zadano.push([druh, volby]); return null; } };
  try { presnaHloubka(platno, true); } catch { /* bez grafické karty stačí, o co si řekla */ }
  assert.equal(zadano[0][0], 'webgl2');
  assert.equal(zadano[0][1].alpha, false);
  assert.equal(zadano[0][1].antialias, true);
});
