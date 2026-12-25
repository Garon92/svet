import test from 'node:test';
import assert from './tvrzeni.mjs';
import { doplnPovrchyUlic, podilChodniku, podilNezpevnenych, podilyUlic, motorizace, hlinenaCtvrt } from '../assets/planeta/ulice-kraje.js';
import { ULICE_ZEMI } from '../assets/planeta/ulice-zeme.js';
import { znaceniVozovky, obrubnik, vodiciPas, ZLUTA, BILA } from '../assets/planeta/znaceni.js';
import { druhDvora, mapaDlazby, HLINA } from '../assets/planeta/dlazba.js';
import { barvaUlice, jeSypky } from '../assets/planeta/ulice-data.js';

// Pravidelná síť ulic po osmdesáti metrech kolem zadaného místa.
function mesto(lon, lat, { posun = [0, 0], polomer = 640, uprav = () => {}, domy = 0, okraj = 1e9 } = {}) {
  const roads = [], buildings = [], naLon = 111320 * Math.cos(lat * Math.PI / 180);
  const mapa = (x, z) => [((lon + x / naLon) / 360 + .5) * 16384, (.5 - Math.asinh(Math.tan((lat - z / 111320) * Math.PI / 180)) / (2 * Math.PI)) * 16384];
  for (let i = -polomer; i <= polomer; i += 80) for (let j = -polomer; j < polomer; j += 80) for (const svisle of [0, 1]) {
    const a = svisle ? [i, j] : [j, i], b = svisle ? [i, j + 80] : [j + 80, i];
    const p = [a, b].map(([x, z]) => [x - posun[0], z - posun[1]]);
    if (p.some(q => Math.max(Math.abs(q[0]), Math.abs(q[1])) > okraj)) continue;
    const t = { id: `${i}/${j}/${svisle}`, trida: 'minor', w: 5.5, p, kotva: mapa(...a) };
    uprav(t, i, j); roads.push(t);
    if (domy) for (const s of [20, 50]) { const [x, z] = [a[0] + s - posun[0], a[1] + s - posun[1]]; buildings.push({ p: [[x, z], [x + 20, z], [x + 20, z + 20], [x, z + 20]], h: 5, levels: domy }); }
  }
  return { origin: [lon + posun[0] / naLon, lat - posun[1] / 111320], roads, buildings, meta: {} };
}
const podil = (d, k = t => t.povrch === 'unpaved') => d.roads.filter(k).length / d.roads.length;

test('Tabulka zemí je úplná a odpovídá známým rozdílům', () => {
  const radky = ULICE_ZEMI.split(';');
  assert.ok(radky.length > 190);
  for (const r of radky) {
    const cisla = r.slice(3).split(',').map(Number);
    assert.match(r, /^[A-Z]{3}\d/);
    assert.equal(cisla.length, 7, r);
    assert.ok(cisla.every((v, i) => v >= 0 && v <= (i < 6 ? 100 : 200)), r);
  }
  const [nezp, , beton, dlazba, kostky, chodnik, hdp] = [0, 1, 2, 3, 4, 5, 6].map(i => s => podilyUlic(s)[i]);
  assert.ok(nezp('MLI') > .9 && nezp('UGA') > .9 && nezp('CZE') < .1 && nezp('JPN') < .1);
  assert.ok(beton('PHL') > .6 && dlazba('NLD') > .5 && kostky('PRT') > .1);
  assert.ok(chodnik('JPN') < .3 && chodnik('IND') < .2 && chodnik('GBR') > .7);
  assert.ok(hdp('USA') > .7 && hdp('CZE') > .4 && hdp('IND') < .2 && hdp('MLI') < .06);
});

test('Podíl hliněných ulic klesá s hustotou zástavby a na hlavních silnicích', () => {
  for (const zeme of [.05, .4, .97]) {
    let minule = 1;
    for (const h of [0, .4, 1, 2, 5, 12]) { const p = podilNezpevnenych(zeme, h, false); assert.ok(p < minule); assert.ok(podilNezpevnenych(zeme, h, true) < p); minule = p; }
  }
  assert.ok(podilNezpevnenych(.97, .3, false) > .9);
  assert.ok(podilNezpevnenych(.97, 8, false) < .2);
  assert.ok(podilNezpevnenych(.03, .3, false) < .05);
});

test('V Mali jsou ulice hliněné, v Česku asfaltové a v centru Kampaly jich je hliněných méně než na okraji', () => {
  const mali = mesto(-3.007, 16.774), cesko = mesto(14.42, 50.08), okraj = mesto(32.63, .29), centrum = mesto(32.58, .31, { domy: 6 });
  doplnPovrchyUlic(mali, { stat: 'MLI', pas: 'sucho' }); doplnPovrchyUlic(cesko, { stat: 'CZE', pas: 'mirne' });
  doplnPovrchyUlic(okraj, { odhadJizdy: 'UGA', pas: 'tropy' }); doplnPovrchyUlic(centrum, { stat: 'UGA', pas: 'tropy' });
  assert.ok(podil(mali) > .9, podil(mali)); assert.ok(podil(cesko) < .1, podil(cesko));
  assert.ok(podil(okraj) > .85, podil(okraj)); assert.ok(podil(centrum) < .55 * podil(okraj), podil(centrum));
  assert.ok(mali.roads.every(t => t.povrch !== 'unpaved' || t.dlazdeni === 'sand' || t.dlazdeni === 'compacted'));
  assert.ok(okraj.roads.some(t => t.dlazdeni === 'dirt'));
  assert.equal(mali.meta.odhadPovrchu.neznamych, mali.roads.length);
});

test('Sousední ulice se známým povrchem mají přednost před průměrem země a známý povrch se nemění', () => {
  for (const [povrch, mez] of [['paved', p => p < .3], ['unpaved', p => p > .7]]) {
    const d = mesto(36.89, -1.245, { domy: 1, uprav: (t, i, j) => { if ((i / 80 + j / 80) % 2 === 0) { if (povrch === 'paved') t.zpevneno = true; else t.povrch = 'unpaved'; t.znamy = true; } } });
    doplnPovrchyUlic(d, { stat: 'KEN', pas: 'savana' });
    const nezname = d.roads.filter(t => !t.znamy), p = nezname.filter(t => t.povrch === 'unpaved').length / nezname.length;
    assert.ok(mez(p), `${povrch} ${p}`);
    for (const t of d.roads.filter(t => t.znamy)) assert.equal(t.povrch === 'unpaved', povrch === 'unpaved');
  }
});

test('Most ani kolej se nemění', () => {
  const d = mesto(-3.007, 16.774);
  d.roads.push({ trida: 'minor', most: true, w: 5, p: [[0, 5], [40, 5]] }, { trida: 'rail', koleje: 1, w: 3, p: [[0, 9], [40, 9]] });
  doplnPovrchyUlic(d, { stat: 'MLI', pas: 'sucho' });
  for (const t of d.roads.slice(-2)) assert.equal(t.povrch, undefined);
});

test('Asfaltová hlavní silnice nic neříká o obytných ulicích kolem', () => {
  const d = mesto(32.63, .29, { uprav: (t, i, j) => { if (j % 160 === 0) { t.trida = 'primary'; t.zpevneno = true; } } });
  doplnPovrchyUlic(d, { stat: 'UGA', pas: 'tropy' });
  const obytne = d.roads.filter(t => t.trida === 'minor');
  assert.ok(obytne.length > 100 && obytne.filter(t => t.povrch === 'unpaved').length > .85 * obytne.length);
});

test('Ulice má v sousedním výřezu stejný povrch, i když ji okraj uřízne', () => {
  const a = mesto(32.63, .29, { domy: 1, polomer: 960, okraj: 800 }), b = mesto(32.63, .29, { domy: 1, polomer: 960, posun: [320, 0], okraj: 800 });
  for (const t of b.roads) t.p[0] = t.p[0].map((v, i) => v + .1 * (t.p[1][i] - v));
  for (const d of [a, b]) doplnPovrchyUlic(d, { stat: 'UGA', pas: 'tropy' });
  const druhe = new Map(b.roads.map(t => [t.id, t]));
  let spolu = 0, ruzne = 0;
  for (const t of a.roads) { const u = druhe.get(t.id); if (!u || Math.abs(t.p[0][0]) > 480) continue; spolu++; if (t.povrch !== u.povrch || t.dlazdeni !== u.dlazdeni) ruzne++; }
  assert.ok(spolu > 200); assert.ok(ruzne <= spolu * .02, `${ruzne} z ${spolu}`);
});

test('Polní cesta je hliněná, zpevněná zůstane a pěšina ve městě se nemění', () => {
  const cesta = (o, x = 0) => ({ w: 3, p: [[x, 0], [x, 90]], ...o });
  const d = { origin: [14.4, 49.2], meta: {}, buildings: [], roads: [cesta({ trida: 'track' }), cesta({ trida: 'track', zpevneno: true }, 50),
    cesta({ trida: 'track', povrch: 'unpaved', dlazdeni: 'gravel' }, 100), cesta({ trida: 'path', podtrida: 'path' }, 150), cesta({ trida: 'path', podtrida: 'footway' }, 200), cesta({ trida: 'minor', zpevneno: true }, 210), cesta({ trida: 'minor', povrch: 'unpaved' }, 900)] };
  doplnPovrchyUlic(d, { stat: 'CZE', pas: 'mirne' });
  const [pole, zpevnena, sterk, pesina, chodnik, , bezUdaje] = d.roads;
  assert.equal(pole.povrch, 'unpaved'); assert.ok(jeSypky(pole.dlazdeni));
  assert.equal(zpevnena.povrch, 'paved'); assert.equal(zpevnena.dlazdeni, undefined);
  assert.equal(sterk.dlazdeni, 'gravel'); assert.equal(sterk.odhadPovrchu, undefined);
  assert.equal(pesina.povrch, 'unpaved'); assert.equal(chodnik.povrch, undefined);
  // Údaj „nezpevněná“ bez druhu by jinak dostal kresbu asfaltu s prasklinami.
  assert.ok(barvaUlice(bezUdaje.dlazdeni, 0, -3)[0] <= -79);
  const mestska = mesto(14.42, 50.08, { domy: 5 }); mestska.roads.push(cesta({ trida: 'path', podtrida: 'path' }));
  doplnPovrchyUlic(mestska, { stat: 'CZE', pas: 'mirne' });
  assert.equal(mestska.roads.at(-1).povrch, undefined);
});

test('Chodník chybí podle země jen tam, kde o něm mapa mlčí', () => {
  const bez = (stat, lon, lat, volby) => { const d = mesto(lon, lat, volby); doplnPovrchyUlic(d, { stat, pas: 'mirne' }); return podil(d, t => t.chodnikZMapy?.[0] === -1 && t.povrch !== 'unpaved'); };
  assert.ok(bez('JPN', 139.65, 35.65) > .7); assert.ok(bez('GBR', -.12, 51.51, { domy: 2 }) < .25);
  // Hustší zástavba chodníků přidá, v Tokiu ale zůstanou vzácné a ve Vídni skoro všude.
  assert.ok(bez('JPN', 139.65, 35.65, { domy: 9 }) < bez('JPN', 139.65, 35.65));
  assert.ok(podilChodniku(.14, 3) < .3 && podilChodniku(.6, 6) > .8 && podilChodniku(.6, .2) < .45);
  const d = mesto(139.65, 35.65, { uprav: t => { t.chodnikZMapy = [1, 1]; } });
  doplnPovrchyUlic(d, { stat: 'JPN', pas: 'mirne' });
  assert.ok(d.roads.every(t => t.chodnikZMapy[0] === 1));
});

test('Parkoviště u hliněné ulice je hliněné, známý povrch zůstane', () => {
  const parkoviste = () => [{ p: [[10, 10], [30, 10], [30, 30], [10, 30]] }, { p: [[90, 10], [110, 10], [110, 30], [90, 30]], povrch: 'asphalt' }];
  const mali = Object.assign(mesto(-3.007, 16.774), { parkoviste: parkoviste() }), cesko = Object.assign(mesto(14.42, 50.08), { parkoviste: parkoviste() });
  doplnPovrchyUlic(mali, { stat: 'MLI', pas: 'sucho' }); doplnPovrchyUlic(cesko, { stat: 'CZE', pas: 'mirne' });
  assert.ok(jeSypky(mali.parkoviste[0].povrch)); assert.equal(mali.parkoviste[1].povrch, 'asphalt');
  assert.equal(cesko.parkoviste[0].povrch, undefined);
});

test('Protisměry dělí v Americe žlutá, v Evropě bílá, v obytné ulici žádná čára', () => {
  const stredove = (u, w, stat) => znaceniVozovky(u, w, stat, [1, 1]).filter(([a, b]) => Math.abs(a + b) < .3);
  const usa = stredove({ trida: 'primary', pruhy: 2 }, 7, 'USA');
  assert.equal(usa.length, 2); assert.ok(usa.every(c => c[2] === ZLUTA && c[3] === -1));
  assert.deepEqual(stredove({ trida: 'primary', pruhy: 2 }, 7, 'CZE').map(c => c.slice(2)), [[BILA, -5]]);
  assert.deepEqual(stredove({ trida: 'tertiary', pruhy: 2 }, 7, 'USA').map(c => c.slice(2)), [[ZLUTA, -5]]);
  assert.deepEqual(stredove({ trida: 'secondary', pruhy: 2 }, 7, 'NOR').map(c => c.slice(2)), [[ZLUTA, -5]]);
  assert.ok(stredove({ trida: 'primary', pruhy: 2, jednosmerka: 1 }, 7, 'USA').every(c => c[2] === BILA));
  assert.equal(stredove({ trida: 'primary', pruhy: 4 }, 14, 'CZE').length, 2);
  for (const stat of ['USA', 'CZE', 'IND']) assert.deepEqual(znaceniVozovky({ trida: 'minor' }, 6.5, stat, [1, 1]), []);
  assert.deepEqual(znaceniVozovky({ trida: 'minor', dlazdeni: 'sett', pruhy: 3 }, 10, 'CZE', [1, 1]), []);
});

test('Pěšina mezi hliněnými ulicemi je hliněná, schody a pěšina ve vydlážděné čtvrti ne', () => {
  const pesiny = () => [{ trida: 'path', podtrida: 'footway', w: 1.6, p: [[10, 10], [12, 60]] }, { trida: 'path', podtrida: 'steps', w: 1.6, p: [[30, 10], [32, 60]] }];
  const mali = mesto(-3.007, 16.774), cesko = mesto(14.42, 50.08);
  mali.roads.push(...pesiny()); cesko.roads.push(...pesiny());
  doplnPovrchyUlic(mali, { stat: 'MLI', pas: 'sucho' }); doplnPovrchyUlic(cesko, { stat: 'CZE', pas: 'mirne' });
  assert.equal(mali.roads.at(-2).povrch, 'unpaved'); assert.ok(jeSypky(mali.roads.at(-2).dlazdeni));
  assert.equal(mali.roads.at(-1).povrch, undefined); assert.equal(cesko.roads.at(-2).povrch, undefined);
});

test('Pěšina v parku bez údaje má povrch jako známé pěšiny kolem, městský chodník zůstane', () => {
  const size = 321, step = 8, park = (znamy, stat = 'CZE', kod = 30) => {
    const d = { origin: [14.4, 50.1], meta: {}, buildings: [], size, step, cover: new Uint8Array(size * size).fill(kod), roads: [] };
    for (let i = 0; i < 24; i++) d.roads.push({ trida: 'path', podtrida: 'footway', w: 1.65, p: [[-300 + 25 * i, 0], [-300 + 25 * i, 40], [-300 + 25 * i, 80]], ...(i % 2 && znamy ? { dlazdeni: znamy } : {}) });
    doplnPovrchyUlic(d, { stat, pas: 'mirne' });
    return d.roads.filter((_, i) => !(i % 2 && znamy));
  };
  const jako = (d, druhy) => d.filter(t => druhy.includes(t.dlazdeni)).length / d.length;
  assert.ok(jako(park('sett'), ['sett']) > .7); assert.ok(jako(park('fine_gravel'), ['compacted']) > .7);
  assert.ok(park('asphalt').filter(t => t.dlazdeni === 'asphalt').every(t => t.povrch === 'paved' && !t.odhadPovrchu));
  // Bez známých pěšin asfalt nebo mlat, v Mali hlína. V zástavbě povrch určí chodník.
  assert.equal(jako(park(), ['asphalt', 'compacted']), 1);
  assert.ok(jako(park(undefined, 'MLI'), ['dirt', 'compacted']) > .7);
  assert.ok(park(undefined, 'CZE', 50).every(t => t.dlazdeni === undefined));
});

test('Čáry leží na vozovce, krajní chybí u chodníku a úzkou japonskou ulici lemují', () => {
  for (const trida of ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service']) for (const stat of ['USA', 'CZE', 'JPN', 'ZAF']) for (const w of [3.5, 4.4, 5.6, 7, 9.7, 14]) for (const pruhy of [undefined, 1, 2, 3, 4])
    for (const [a, b] of znaceniVozovky({ trida, pruhy }, w, stat, [0, 0])) assert.ok(a < b && a >= -w / 2 && b <= w / 2, `${trida} ${stat} ${w}`);
  const krajni = strany => znaceniVozovky({ trida: 'primary' }, 7, 'CZE', strany).filter(([a]) => Math.abs(a) > 3).length;
  assert.equal(krajni([0, 0]), 2); assert.equal(krajni([1.5, 0]), 1); assert.equal(krajni([1.5, 1.5]), 0);
  assert.deepEqual([3, 4.2, 5.5, 8].map(w => znaceniVozovky({ trida: 'minor' }, w, 'JPN').length), [0, 2, 2, 0]);
  assert.equal(znaceniVozovky({ trida: 'minor' }, 5.5, 'JPN', [1.5, 0]).length, 1); assert.equal(znaceniVozovky({ trida: 'minor' }, 4.2, 'CZE').length, 0);
});

test('Nátěr obrubníku a vodicí pás patří jen na hlavní ulice zemí, kde bývají', () => {
  assert.equal(obrubnik('IND', 'primary', .1)[1], -2); assert.equal(obrubnik('IND', 'minor', .1)[1], -1);
  assert.equal(obrubnik('CZE', 'primary', .1)[1], -1); assert.equal(obrubnik('IND', 'primary', .9)[1], -1);
  assert.notDeepEqual(obrubnik('PAK', 'primary', .1), obrubnik('IND', 'primary', .1));
  assert.ok(vodiciPas('JPN', 'primary', 1.53) > .16 && vodiciPas('JPN', 'primary', 1.53) < 1.53);
  assert.equal(vodiciPas('JPN', 'minor', 1.53), 0); assert.equal(vodiciPas('CZE', 'primary', 1.53), 0);
});

test('Aut je méně tam, kde je málokdo má, a neznámá země zůstane beze změny', () => {
  assert.equal(motorizace('USA'), 1); assert.equal(motorizace(undefined), 1); assert.equal(motorizace('XXX'), 1);
  assert.equal(motorizace('CZE'), 1);
  assert.ok(motorizace('MLI') < .45 && motorizace('IND') < .75 && motorizace('IND') > motorizace('UGA') && motorizace('UGA') >= .2);
});

test('Dvůr u hliněné ulice je hliněný, u asfaltové podle zvyku kraje', () => {
  const roads = [{ trida: 'minor', povrch: 'unpaved', p: [[-400, 0], [-100, 0]] }, { trida: 'minor', p: [[100, 0], [500, 0]] }], hlina = hlinenaCtvrt(roads);
  assert.ok(hlina(-250, 10) > .99); assert.equal(hlina(300, 10), 0); assert.ok(Math.abs(hlina.celkem - 300 / 700) < 1e-9);
  const zpevneni = { dvory: [0, 1, 0, 0, 0, 0, 0, 0], volno: 1, namesti: 1 };
  const druhy = Array.from({ length: 200 }, (_, i) => druhDvora({ arch: 6, styl: i / 200, x0: 0, x1: 9, z0: 0, z1: 9 }, zpevneni, 1));
  assert.ok(druhy.filter(d => d === HLINA).length > 150);
  assert.equal(druhDvora({ arch: 6, styl: .3, x0: 0, x1: 9, z0: 0, z1: 9 }, zpevneni, .2), 1);
  assert.equal(mapaDlazby([], zpevneni, null, { celkem: .8 })[0], HLINA); assert.equal(mapaDlazby([], zpevneni, null, { celkem: .2 })[0], 1);
});
