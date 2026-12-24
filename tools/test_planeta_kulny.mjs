// Kůlny a garáže u domů: kdy je drobná stavba přístavkem, z čeho je a jaké má dveře.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { jeKulna, vzhledKulny } from '../assets/planeta/kulny.js';
import { dvereDomu, PRKENNE, PLECHOVE } from '../assets/planeta/dvere.js';
import { atlas, oblast } from '../assets/planeta/oblasti.js';
import { zed } from '../assets/planeta/ucel.js';
import { modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { bezOtvoru } from '../assets/planeta/zdivo.js';

const puvodni = globalThis.fetch;
globalThis.fetch = async u => new Response(await readFile(u));
const mapy = await atlas();
globalThis.fetch = puvodni;
const ctverec = (x, z, a, b) => [[x, z], [x + a, z], [x + a, z + b], [x, z + b]];

test('Kůlnou je jen drobná samostatná stavba bez údajů, a to v bohatší zemi', () => {
  const b = { id: 1 }, o = { m2: 14, v: 5, pocet: 40, stat: 'DNK' };
  assert.equal(jeKulna(b, o), true);
  for (const [zmena, okoli] of [[{}, { m2: 60 }], [{}, { m2: 2 }], [{}, { stat: 'UGA' }], [{}, { stat: 'IND' }], [{}, { pocet: 2 }], [{}, { primo: true }], [{}, { celek: {} }], [{}, { podlaha: 3 }],
    [{ typ: 'house' }, {}], [{ levels: 1 }, {}], [{ dotyk: .4 }, {}], [{ rodic: 'x' }, {}], [{ hrad: 'vez' }, {}], [{ zdivo: 'panel' }, {}], [{ pruceli: {} }, {}], [{ obchody: [1] }, {}]])
    assert.equal(jeKulna({ ...b, ...zmena }, { ...o, ...okoli }), false, JSON.stringify([zmena, okoli]));
  // Co mapa sama označí za kůlnu nebo garáž, platí všude.
  for (const typ of ['shed', 'hut', 'garage', 'garages']) assert.equal(jeKulna({ id: 2, typ }, { ...o, stat: 'UGA', pocet: 1, m2: 24 }), true, typ);
  assert.equal(jeKulna({ id: 3, typ: 'garages' }, { ...o, m2: 300 }), false);
});

test('Stavivo kůlen odpovídá zemi a údaj z mapy má přednost', () => {
  const podil = (stat, druh, dalsi = {}) => { let n = 0; for (let i = 0; i < 400; i++) if (vzhledKulny({ id: 'k' + i }, { m2: 9, delka: 3.6, sirka: 2.5, stat, ...dalsi }).material === druh) n++; return n / 400; };
  assert.ok(podil('NOR', 'wood') > .8 && podil('DNK', 'wood') > .6 && podil('JPN', 'metal') > .6 && podil('AUS', 'metal') > .5);
  assert.ok(podil('ESP', 'wood') < .2 && podil('ITA', 'plaster') > .55);
  assert.ok(podil('NLD', 'brick', { cihla: .7 }) > .25 && podil('NLD', 'brick') === 0);
  assert.ok(podil('DEU', 'wood', { stred: true }) < podil('DEU', 'wood') - .15, 've vnitrobloku je víc zděných');
  const znama = vzhledKulny({ id: 5, typ: 'garage', material: 'brick', tvar: 'flat', omitka: 0x123456 }, { m2: 18, delka: 6, sirka: 3, stat: 'NOR' });
  assert.equal(znama.typ, 'garage');
  assert.ok(!('material' in znama) && !('tvar' in znama) && !('omitka' in znama));
  assert.deepEqual(vzhledKulny({ id: 'x' }, { m2: 9, delka: 3, sirka: 3, stat: 'DNK' }), vzhledKulny({ id: 'x' }, { m2: 9, delka: 3, sirka: 3, stat: 'DNK' }));
});

test('Model domu udělá z drobné stavby kůlnu bez oken, větší domy nechá být', () => {
  const [lon, lat] = [12.49, 55.7], profil = oblast([lon, lat], 'online', mapy, 15), data = { step: 8, origin: [lon, lat], meta: {} };
  const buildings = [];
  for (let i = 0; i < 40; i++) buildings.push({ id: 'd' + i, p: ctverec((i % 8) * 34 - 130, Math.floor(i / 8) * 40 - 90, 11, 9), h: 5 }, { id: 'k' + i, p: ctverec((i % 8) * 34 - 112, Math.floor(i / 8) * 40 - 84, 3.4, 4), h: 5 });
  const okoli = okoliDomu(buildings), druhy = new Set();
  for (const b of buildings) {
    const d = modelDomu(b, data, profil, () => 4, okoli);
    if (b.id[0] === 'd') { assert.equal(d.kulna, undefined); assert.ok(!d.hospodarska); continue; }
    assert.ok(d.kulna && d.hospodarska, b.id);
    assert.ok(d.vyska < 3.4 && !d.zed && !d.obklad, b.id);
    druhy.add(d.material);
    const ocekavane = { wood: zed.drevo, metal: zed.plech, brick: zed.cihla, plaster: zed.omitka }[d.material];
    assert.equal(bezOtvoru(d), ocekavane);
    if (d.kulna === 'kulna') { const v = dvereDomu(d, profil); assert.equal(v.druh, d.material === 'wood' ? PRKENNE : PLECHOVE); assert.ok(v.pul < .5 && v.vyska < 2.1); }
    else assert.equal(dvereDomu(d, profil), null);
  }
  assert.ok(druhy.has('wood') && druhy.size >= 2);
  // Údaje v mapě se nepřepisují, kůlna je jen v modelu.
  assert.ok(buildings.every(b => b.typ === undefined && b.kulna === undefined));
});

test('Kůlna nemá zvonek ani domovní světlo', async () => {
  const t = await readFile(new URL('../assets/planeta/parter.js', import.meta.url), 'utf8');
  const konec = t.indexOf('if (plech || d.hospodarska) return;');
  assert.ok(konec > 0 && konec < t.indexOf('zvonkový panel'));
});
