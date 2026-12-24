// Test bez externích balíčků. Vykreslení shaderů ověřuje tools/test_planeta_web.cjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Color, ShaderLib } from '../assets/vendor/three-187/three.module.js';
import { atlas, jeKrida, lesVTundre, najdi, oblast, vyskovaPasma } from '../assets/planeta/oblasti.js';
import { omitkyZeme } from '../assets/planeta/omitky-zeme.js';
import { strom, materialPovrchu } from '../assets/planeta/povrchy.js';
import { postavDomy } from '../assets/planeta/domy.js';

const puvodni = globalThis.fetch;
let mapy;
try {
  globalThis.fetch = async (url) => new Response(await readFile(url));
  mapy = await atlas();
  assert.equal(await atlas(), mapy);
} finally { globalThis.fetch = puvodni; }

test('Omítky ve střední Evropě jsou hlavně bílé a šedé, syté okry jen občas', () => {
  const rozdil = c => { const v = [c>>16, c>>8&255, c&255]; return Math.max(...v) - Math.min(...v); };
  for (const bod of [[14.42, 50.08], [19.066, 47.504], [21.0, 52.23]]) {
    const { fasady, region } = oblast(bod, 'online', mapy, 200);
    assert.equal(region, 'stred');
    assert.ok(fasady.filter(c => rozdil(c) < 24).length >= .5 * fasady.length);
    assert.ok(fasady.filter(c => rozdil(c) > 60).length <= .15 * fasady.length);
  }
});

test('Výřezy atlasu, směr jízdy a rozdíly uvnitř zemí', () => {
  for (const [bod, stat, biom, pas, region, vlevo] of [
    [[14.4, 50.09], 'CZE', 4, 'mirne', 'stred', false],
    [[139.76, 35.6], 'JPN', 4, 'mirne', 'vychod', true],
    [[7, 23], 'DZA', 13, 'sucho', 'suche', false],
    [[-60, -3], 'BRA', 1, 'tropy', 'tropy', false],
    [[-43.17, -22.95], 'BRA', 1, 'tropy', 'atlantik', false],
    [[76.25, 9.97], 'IND', 1, 'tropy', 'monzun', true],
    [[36.417, -.77], 'KEN', 7, 'savana', 'vysocina', true],
    [[20, 68], 'SWE', 11, 'tundra', 'sever', false],
  ]) {
    const o = oblast(bod, 'online', mapy);
    assert.deepEqual([o.stat, o.biom, o.pas, o.region, o.vlevo], [stat, biom, pas, region, vlevo]);
    assert.ok(o.nazev);
  }
  const bezDat = oblast([100, 74], 'online');
  assert.equal(bezDat.vlevo, null);
  assert.equal(bezDat.biom, null);
  assert.equal(bezDat.pas, 'tundra');
});

test('Ostrovy a přístavy mimo hrubou mapu krajin mají správný porost i domy', () => {
  for (const [nazev, bod, pas, region] of [
    ['Capri', [14.24, 40.55], 'more', 'stredomori'], ['Santorini', [25.3753, 36.4618], 'more', 'stredomori'],
    ['Mallorca', [2.65, 39.57], 'more', 'stredomori'], ['Tenerife', [-16.25, 28.46], 'more', 'stredomori'],
    ['San Francisco', [-122.45, 37.8], 'more', 'zapad'], ['Alexandrie', [29.92, 31.2], 'sucho', 'suche'],
    ['Ilulissat', [-51.1, 69.22], 'tundra', 'sever'], ['Tromsø', [18.95, 69.65], 'tundra', 'sever'],
    ['Bergen', [5.32, 60.39], 'sever', 'sever'], ['Istanbul', [28.98, 41.01], 'mirne', 'stredomori'],
    ['Kodaň', [12.59, 55.68], 'mirne', 'zapad'], ['Bora Bora', [-151.745, -16.505], 'tropy', 'tropy'],
    ['Fidži u datové hranice', [179.99, -16.7], 'tropy', 'tropy'],
    ['Ketchikan', [-131.65, 55.34], 'sever', 'sever'], ['Haida Gwaii', [-132.07, 53.25], 'sever', 'sever'],
  ]) {
    const o = oblast(bod, 'online', mapy, 5);
    // Odhad určuje jen vzhled. Popis místa a výběr zvířat zůstávají bez krajiny.
    assert.deepEqual([o.biom, o.nazev, o.pas, o.region], [null, null, pas, region], nazev);
  }
  for (const bod of [[166.67, -77.85], [0, -72], [-62, -64.8]]) {
    const o = oblast(bod, 'online', mapy, 50);
    assert.deepEqual([o.biom, o.nazev, o.pas], [15, 'Led a skály', 'led'], 'Antarktida ' + bod);
  }
});

test('Věčný sníh leží jen tam, kde opravdu je, a horská města mají stromy', () => {
  // Himálajské vesnice, Tibet i vysoké Andy bývaly celý rok pod sněhem.
  for (const [nazev, lon, lat, vyska] of [
    ['Lhasa', 91.11, 29.65, 3650], ['Leh', 77.58, 34.15, 3500], ['Tengboche', 86.764, 27.836, 3867], ['Potosí', -65.75, -19.58, 4067],
    ['El Alto', -68.19, -16.5, 4061], ['Puno', -70.02, -15.84, 3830], ['Leadville', -106.29, 39.25, 3096], ['Zermatt', 7.75, 46.02, 1608],
    ['Moraine Lake', -116.18, 51.32, 1884], ['Popradské pleso', 20.08, 49.15, 1494], ['Obergurgl', 11.03, 46.87, 1907], ['Abisko', 18.8, 68.35, 385],
    ['Mandara na Kilimandžáru', 37.51, -3.18, 2720], ['Kawaguči pod Fudži', 138.76, 35.5, 850], ['Teide, El Portillo', -16.57, 28.3, 2050], ['Ojmjakon', 142.8, 63.46, 745], ['Mount Cook Village', 170.1, -43.74, 760], ['Ušuaia', -68.3, -54.8, 30],
  ]) assert.ok(vyska < vyskovaPasma([lon, lat]).hranice, nazev + ' leží pod hranicí lesa');
  for (const [nazev, lon, lat, vyska] of [
    ['Základní tábor Everestu', 86.85, 28, 5364], ['Laguna Colorada', -67.78, -22.2, 4278], ['La Rinconada', -69.45, -14.63, 5100],
    ['Pikes Peak', -105.04, 38.84, 4302], ['Fudži', 138.73, 35.36, 3776], ['Toubkal', -7.92, 31.06, 4167], ['Teide', -16.64, 28.27, 3715],
    ['Etna', 15, 37.75, 3357], ['Mauna Kea', -155.47, 19.82, 4207], ['Licancabur', -67.88, -22.83, 5916], ['Lomnický štít', 20.21, 49.2, 2634],
    ['Labská bouda', 15.54, 50.77, 1340], ['Ben Nevis', -5, 56.8, 1345], ['Mount Washington', -71.3, 44.27, 1916], ['Pico na Azorech', -28.4, 38.47, 2351],
    ['Kibo Hut', 37.39, -3.08, 4720], ['Jeskyně Hanse Meyera', 37.376, -3.078, 5151], ['Kinabalu', 116.56, 6.07, 4095],
  ]) {
    const o = oblast([lon, lat], 'online', {}, vyska);
    assert.ok(vyska < o.snih, nazev + ' není celý rok pod sněhem');
    assert.ok(vyska >= o.hranice, nazev + ' leží nad hranicí lesa');
    assert.deepEqual([o.vyskovyPas, o.biom, o.pas], [true, 10, 'hory'], nazev);
  }
  // Chladná poušť Pamíru leží níž než nejvyšší lesy, ale sníh tam celý rok také není.
  assert.notEqual(oblast([73.97, 38.17], 'online', {}, 3650).pas, 'led', 'Murghab');
  for (const [nazev, lon, lat, vyska] of [
    ['Everest', 86.925, 27.988, 8849], ['K2', 76.51, 35.88, 8611], ['Kailáš', 81.31, 31.07, 6638], ['Kilimandžáro', 37.355, -3.07, 5895],
    ['Cotopaxi', -78.44, -.68, 5897], ['Huascarán', -77.6, -9.12, 6768], ['Ojos del Salado', -68.54, -27.11, 6893], ['Jungfraujoch', 7.98, 46.55, 3463],
    ['Mont Blanc', 6.865, 45.833, 4806], ['Rainier', -121.76, 46.85, 4392], ['Galdhøpiggen', 8.31, 61.64, 2469], ['Aoraki', 170.14, -43.6, 3724],
    ['Fitz Roy', -73.04, -49.27, 3405], ['Denali', -151, 63.07, 6190],
  ]) {
    const o = oblast([lon, lat], 'online', {}, vyska);
    assert.ok(vyska > o.snih, nazev + ' má věčný sníh');
    assert.equal(o.pas, 'led', nazev);
  }
  // Uvnitř jedné oblasti nesmí vzniknout skok a les nikde nesahá až do věčného sněhu.
  for (const [lon, od, po] of [[90, -60, 89], [-70, -60, 33], [15, 27.5, 89], [139, 30, 46], [37, -19, 19]]) for (let s = od; s <= po; s += .5) {
    const zde = vyskovaPasma([lon, s]), vedle = vyskovaPasma([lon, s + .49]);
    assert.ok(zde.hranice > 0 && zde.snih - zde.hranice > 250, `${lon} ${s}° ${JSON.stringify(zde)}`);
    for (const k of ['hranice', 'snih']) assert.ok(Math.abs(zde[k] - vedle[k]) < 250, `${k} ${lon} ${s}° ${zde[k]} ${vedle[k]}`);
  }
});

test('Domy odpovídají kraji, nejen podnebí', () => {
  // Podnebí samo stavělo v Marrákeši domy s okenicemi a taškou, v Utahu hliněné a v Cuscu cihlové.
  // V Kanu je z hlíny jen staré město, dnešní domy z tvárnic kryje plechová valba.
  for (const [nazev, lon, lat, vyska, region, sikme] of [
    ['Fes', -4.978, 34.064, 326, 'suche', 0], ['Tunis', 10.171, 36.798, 25, 'suche', 0], ['Timbuktu', -3.003, 16.767, 260, 'suche', 0],
    ['Isfahán', 51.678, 32.658, 1580, 'suche', 0], ['Samarkand', 66.975, 39.655, 713, 'suche', 0], ['Vádí Músá', 35.479, 30.322, 1050, 'suche', 0],
    ['Lhasa', 91.132, 29.653, 3650, 'suche', 0], ['Leh', 77.585, 34.165, 3500, 'suche', 0], ['Kano', 8.52, 12, 480, 'suche', 1],
    ['Santa Fe', -105.938, 35.687, 2190, 'suche', 0], ['Phoenix', -112.07, 33.45, 331, 'suche', 0],
    ['Moab', -109.55, 38.573, 1230, 'zapad', 1], ['Alice Springs', 133.88, -23.698, 545, 'zapad', 1], ['Windhoek', 17.083, -22.57, 1650, 'zapad', 1],
    ['Cusco', -71.979, -13.517, 3400, 'kolonie', 1], ['Quito', -78.512, -.22, 2820, 'kolonie', 1], ['Mexiko', -99.133, 19.433, 2230, 'kolonie', 0],
    ['Lima', -77.03, -12.05, 150, 'kolonie', 0], ['Manaus', -60.02, -3.12, 50, 'tropy', 1], ['Punta Arenas', -70.91, -53.16, 20, 'sever', 1],
    ['Namche Bazar', 86.714, 27.805, 3440, 'vysocina', 1], ['Dillí', 77.21, 28.61, 215, 'monzun', 0], ['Kóčin', 76.27, 9.98, 5, 'monzun', 1],
    ['Peking', 116.39, 39.92, 45, 'vychod', 1], ['Kyjev', 30.52, 50.45, 170, 'stred', 1], ['Ankara', 32.86, 39.93, 890, 'stredomori', 1],
  ]) {
    const o = oblast([lon, lat], 'online', mapy, vyska);
    assert.equal(o.region, region, nazev);
    assert.equal(Number(o.valba > .25), sikme, nazev + ': podíl šikmých střech ' + o.valba);
    assert.ok(o.fasady.length >= 3 && o.strechy.length >= 3, nazev);
  }
  // Připravené výpravy drží podíl šikmých střech, omítky mají podle své země.
  for (const [nazev, bod, valba, stat] of [['rio', [-43.16425, -22.955], .24, 'BRA'], ['kochi', [76.242, 9.9655], .75, 'IND'], ['naivasha', [36.4185, -.772], .45, 'KEN']]) {
    const o = oblast(bod, nazev, mapy, nazev === 'naivasha' ? 1885 : 5);
    assert.deepEqual([o.valba, o.fasady], [valba, omitkyZeme(stat)], nazev);
  }
});

test('Města slavná barvou mají svou barvu, okolí už ne', () => {
  const rgb = c => [c >> 16, c >> 8 & 255, c & 255];
  const modre = oblast([73.0225, 26.2985], 'online', mapy, 230), vedle = oblast([73.0225, 26.35], 'online', mapy, 230);
  assert.ok(modre.fasady.every(c => rgb(c)[2] > rgb(c)[0]), 'Džódhpur je modrý');
  assert.ok(vedle.fasady.every(c => rgb(c)[2] < rgb(c)[0]), 'šest kilometrů vedle už ne');
  assert.ok(oblast([75.825, 26.923], 'online', mapy, 430).fasady.every(c => rgb(c)[0] > rgb(c)[2] + 50), 'Džajpur je růžový');
  for (const bod of [[25.3753, 36.4618], [25.3287, 37.4467]]) {
    const o = oblast(bod, 'online', mapy, 60);
    assert.ok(o.region === 'stredomori' && o.valba < .1 && o.fasady.every(c => Math.min(...rgb(c)) > 220), 'Kyklady jsou bílé a ploché');
  }
});

test('Palma, smrk ani akácie nerostou tam, kam nepatří', () => {
  const stromy = (lon, lat, vyska) => oblast([lon, lat], 'online', mapy, vyska).stromy;
  for (const [nazev, ...kde] of [
    ['Bryce Canyon', -112.166, 37.625, 2430], ['Grand Canyon', -112.112, 36.058, 2150], ['Salt Lake City', -111.89, 40.77, 1300], ['Mexiko', -99.133, 19.433, 2230],
    ['Uluru', 131.036, -25.345, 520], ['Windhoek', 17.083, -22.57, 1650], ['Kábul', 69.178, 34.517, 1790], ['Kašgar', 75.988, 39.47, 1290],
    ['Gobi', 103.5, 43.5, 1500], ['Saná', 44.215, 15.355, 2250], ['Arequipa', -71.537, -16.399, 2335],
  ]) assert.ok(!stromy(...kde).includes('palma'), nazev + ' nemá palmy');
  for (const [nazev, ...kde] of [
    ['Phoenix', -112.07, 33.45, 331], ['Síwa', 25.52, 29.2, -15], ['Rijád', 46.72, 24.69, 610], ['Luxor', 32.64, 25.7, 80], ['Marrákeš', -7.989, 31.626, 460],
  ]) assert.equal(stromy(...kde)[1], 'palma', nazev + ' má datlovníky');
  for (const [nazev, ...kde] of [
    ['Cusco', -71.979, -13.517, 3400], ['La Paz', -68.134, -16.496, 3640], ['Addis Abeba', 38.764, 9.03, 2355], ['Lhasa', 91.132, 29.653, 3650],
    ['San Pedro de Atacama', -68.2, -22.91, 2400], ['Queenstown', 168.66, -45.03, 330], ['Isfahán', 51.678, 32.658, 1580], ['Káthmándú', 85.307, 27.705, 1300],
  ]) assert.ok(!stromy(...kde).includes('smrk'), nazev + ' nemá smrky');
  assert.equal(stromy(86.714, 27.805, 3440)[0], 'smrk', 'pod Everestem jehličnany jsou');
  assert.equal(stromy(36.4185, -.772, 1885)[0], 'akacie', 'východoafrická savana má akácie');
  for (const [nazev, ...kde] of [['Brasília', -47.88, -15.79, 1100], ['Dillí', 77.21, 28.61, 215], ['Darwin', 130.84, -12.46, 20]])
    assert.equal(stromy(...kde)[0], 'listnac', nazev + ' nemá africké akácie');
  // V Dillí není deštný prales s liánami, v Amazonii ano.
  assert.equal(oblast([77.21, 28.61], 'online', mapy, 215).prales, false);
  assert.equal(oblast([-60, -3], 'online', mapy, 50).prales, true);
});

test('Baobaby stojí na Madagaskaru, v africké savaně a na severozápadě Austrálie', () => {
  const podil = (lon, lat, vyska) => oblast([lon, lat], 'online', mapy, vyska).baobaby;
  assert.ok(podil(44.4187, -20.2509, 40) > .5, 'Alej baobabů');
  assert.ok(podil(31, -23, 350) > 0 && podil(31, -23, 350) < .2, 'Krugerův park');
  for (const [nazev, ...kde] of [['Praha', 14.42, 50.09, 200], ['Naivasha', 36.4185, -.772, 1885], ['Antananarivo', 47.52, -18.91, 1300], ['Brasília', -47.88, -15.79, 1100]])
    assert.equal(podil(...kde), 0, nazev);
});

test('Zalesněné pobřeží v tundře má stromy severu, holá tundra zůstane', () => {
  // Desetina souše, voda se nepočítá.
  const kod = les => Uint8Array.from({ length: 1000 }, (_, i) => i < 400 ? 80 : i < 400 + les ? 10 : 100);
  const tajga = oblast([-152.4, 57.79], 'online', mapy, 5);
  for (const [nazev, bod, stromy] of [['Juneau', [-134.41, 58.3], ['smrk', 'briza']], ['Tromsø', [18.95, 69.65], ['briza', 'smrk']]]) {
    const o = oblast(bod, 'online', mapy, 5), biom = o.biom;
    lesVTundre(o, kod(59), bod[0]);
    assert.deepEqual([o.pas, o.stromy], ['tundra', ['ker', 'briza']], nazev);
    lesVTundre(o, kod(60), bod[0]);
    assert.deepEqual([o.pas, o.stromy, o.nazev, o.biom], ['sever', stromy, null, biom], nazev);
    assert.deepEqual([o.louka, o.les, o.skala, o.hlina], [tajga.louka, tajga.les, tajga.skala, tajga.hlina], nazev);
  }
  // Seznam stromů severu je společný, obrácené pořadí ho nesmí změnit.
  assert.deepEqual(oblast([-152.4, 57.79], 'online', mapy, 5).stromy, ['smrk', 'briza']);
  const jinde = oblast([14.4, 50.09], 'online', mapy, 200), pred = { ...jinde };
  lesVTundre(jinde, kod(600), 14.4);
  assert.deepEqual(jinde, pred);
  const bezSouse = oblast([-134.41, 58.3], 'online', mapy, 5);
  lesVTundre(bezSouse, new Uint8Array(9).fill(80), -134.41);
  assert.equal(bezSouse.pas, 'tundra');
});

test('Vnitřní prstenec polygonu nesmí získat biom okolí', () => {
  const box = (r) => [[-r,-r], [r,-r], [r,r], [-r,r], [-r,-r]];
  const vrstva = { features: [{ properties: { bid: 6 }, geometry: { type: 'Polygon', coordinates: [box(4), box(2)] } }] };
  assert.equal(najdi(vrstva, [3,0]).bid, 6);
  assert.equal(najdi(vrstva, [0,0]), null);
});

test('Každý biom má dvě varianty instancí, úsporný model a platné barvy', () => {
  const druhy = new Set();
  for (const { properties } of mapy.biomy.features) {
    const vrstvy = { biomy: { features: [{ properties, geometry: {
      type: 'Polygon', coordinates: [[[0,0], [1,0], [1,1], [0,1], [0,0]]],
    } }] } };
    const o = oblast([.5,.5], 'online', vrstvy);
    for (const n of [0, 1]) {
      druhy.add(o.stromy[n]);
      const jednoduchy = strom(n, false, o), blizky = strom(n, true, o);
      assert.ok(jednoduchy.attributes.position.count < blizky.attributes.position.count);
      assert.ok(blizky.attributes.position.count <= 160 * 3);
      for (const sit of [jednoduchy, blizky]) {
        for (const a of ['position', 'normal', 'color']) {
          assert.ok(sit.attributes[a].array.every(Number.isFinite));
          assert.equal(sit.attributes[a].count, sit.attributes.position.count);
        }
        sit.dispose();
      }
    }
  }
  assert.ok(druhy.size >= 9);
});

test('Výzdoba patří jen do blízké sítě. Výšky střech se shodují v obou detailech', () => {
  const profil = oblast([76.242, 9.9655], 'kochi');
  const dum = { min: -.5, y: 9, x0: 0, x1: 10, z0: 0, z1: 12, styl: .39, stit: true,
    p: [[0,0],[10,0],[10,12],[0,12]] };
  function vytvor(detail) {
    const pole = [];
    postavDomy([dum], [], profil, detail, (...bod) => pole.push(bod), (rgb) => new Color(rgb), () => 1);
    assert.equal(pole.length % 3, 0);
    assert.equal(Math.max(...pole.map((v) => v[1])), 10.4);
    return pole;
  }
  const blizko = vytvor(true);
  assert.ok(blizko.length > vytvor(false).length);
  assert.deepEqual(blizko, vytvor(true));
});

test('Společný materiál mění noční osvětlení bez nového programu pro každý dům', () => {
  const noc = { value: 0 };
  const shader = { ...ShaderLib.lambert, uniforms: {} };
  const mat = materialPovrchu(true, oblast([-43.16425, -22.955], 'rio'), noc);
  mat.onBeforeCompile(shader);
  noc.value = 1;
  assert.equal(shader.uniforms.noc.value, 1);
  assert.equal(shader.uniforms.okenice.value, true);
  assert.match(shader.fragmentShader, /totalEmissiveRadiance \+=/);
  mat.dispose();
});

test('Bílé křídové útesy mají jen skutečná křídová pobřeží', () => {
  for (const bod of [[1.37,51.13],[.156,50.754],[.195,49.707],[-1.59,50.662],[13.66,54.573],[12.553,54.968],[-.08,54.116]])
    assert.ok(jeKrida(bod),String(bod));
  for (const bod of [[-9.431,52.966],[25.4,36.4],[-.1276,51.507],[2.35,48.86],[14.42,50.09],[-9.5,38.78]])
    assert.ok(!jeKrida(bod),String(bod));
});
