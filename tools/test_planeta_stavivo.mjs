// Barvy z mapy, omítky zemí a obklad obyčejných domů: cihla, prkna, kámen.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { barvaZMapy } from '../assets/planeta/barvy-mapy.js';
import { omitkyZeme } from '../assets/planeta/omitky-zeme.js';
import { obkladDomu, obkladKraje, jakoCihla, radovaCihla } from '../assets/planeta/stavivo-kraje.js';
import { architektura, osazeni, typ } from '../assets/planeta/ctvrt.js';
import { fasada } from '../assets/planeta/fasada.js';
import { atlas, oblast } from '../assets/planeta/oblasti.js';
import { generator } from '../assets/planeta/prostor.js';
import { OBKLADY, znak, znakyPruceli } from '../assets/planeta/sloh.js';
import { kodSteny } from '../assets/planeta/slepa-pole.js';
import { sladTela } from '../assets/planeta/tela.js';
import { zed } from '../assets/planeta/ucel.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { bezOtvoru, jePodel, rozvrzeniSteny, smerHrany } from '../assets/planeta/zdivo.js';

const puvodni = globalThis.fetch;
globalThis.fetch = async u => new Response(await readFile(u));
const mapy = await atlas();
globalThis.fetch = puvodni;

const rgb = c => [c >> 16, c >> 8 & 255, c & 255];
const rozpeti = c => Math.max(...rgb(c)) - Math.min(...rgb(c));
const jas = c => (.2126 * rgb(c)[0] + .7152 * rgb(c)[1] + .0722 * rgb(c)[2]) / 255;
const obdelnik = (x, z, w = 11, l = 12) => [[x, z], [x + w, z], [x + w, z + l], [x, z + l]];

test('Barvu z mapy přečteme v každém zápisu, který mapaři používají', () => {
  const bila = barvaZMapy('white');
  assert.ok(jas(bila) > .9);
  for (const k of ['White', ' white ', 'white;brown', 'blanco', 'weiß', 'off-white', 'off white']) assert.ok(jas(barvaZMapy(k)) > .85, k);
  assert.equal(barvaZMapy('#AABBCC'), 0xaabbcc);
  assert.equal(barvaZMapy('aabbcc'), 0xaabbcc);
  assert.equal(barvaZMapy('#abc'), 0xaabbcc);
  assert.equal(barvaZMapy('#aabbccff'), 0xaabbcc);
  assert.equal(barvaZMapy('light_brown'), barvaZMapy('light brown'));
  assert.equal(barvaZMapy('dark grey'), barvaZMapy('darkgray'));
  assert.ok(jas(barvaZMapy('light brown')) > jas(barvaZMapy('brown')) && jas(barvaZMapy('dark brown')) < jas(barvaZMapy('brown')));
  for (const k of [undefined, null, '', 'yes', 'rainbow', 'constructor', 'toString', '#12', '#12345', 'red'.repeat(30)]) assert.equal(barvaZMapy(k), undefined, String(k));
});

test('Název barvy znamená nátěr domu, ne svítící vzorník z obrazovky', () => {
  for (const k of ['red', 'green', 'blue', 'lime', 'aqua', 'magenta', 'yellow', 'orange', 'purple', 'pink', 'teal', 'crimson', 'gold', 'navy'])
    for (const strecha of [false, true]) assert.ok(rozpeti(barvaZMapy(k, strecha)) < 135, k + ' ' + rozpeti(barvaZMapy(k, strecha)));
  // Čistý kód z obrazovky je totéž co název. Odečtený odstín zůstane, jaký je.
  assert.equal(barvaZMapy('#0000ff'), barvaZMapy('blue'));
  assert.equal(barvaZMapy('#ff0000'), barvaZMapy('red'));
  assert.equal(barvaZMapy('#0101fe'), 0x0101fe);
  // Červená střecha je z pálené tašky, šedá z břidlice nebo betonu.
  const [r, g, b] = rgb(barvaZMapy('red', true));
  assert.ok(r > g * 1.3 && g > b * .85 && barvaZMapy('red', true) !== barvaZMapy('red'));
  assert.ok(jas(barvaZMapy('grey', true)) < jas(barvaZMapy('grey')));
});

test('Každá země má omítky a převažují v nich světlé tlumené barvy', () => {
  const staty = new Set();
  for (const f of mapy.staty.features) staty.add(f.properties.stat ?? f.properties.id ?? f.id);
  let nalezeno = 0;
  for (const s of staty) {
    const p = omitkyZeme(s);
    if (!p) continue;
    nalezeno++;
    assert.equal(p.length, 24, s);
    assert.ok(p.every(Number.isInteger), s);
    assert.ok(p.filter(c => jas(c) > .6).length >= 15, s + ': málo světlých');
    assert.ok(p.filter(c => jas(c) < .4).length <= 2, s + ': moc tmavých');
    assert.ok(p.filter(c => rozpeti(c) > 75).length <= 8, s + ': moc pestrých');
  }
  assert.ok(nalezeno > 150, 'zemí s omítkou ' + nalezeno);
  for (const [bod, s] of [[[-99.2, 19.5], 'MEX'], [[32.6, .33], 'UGA'], [[2.1, 41.4], 'ESP']]) assert.deepEqual(oblast(bod, 'online', mapy, 100).fasady, omitkyZeme(s), s);
  // Praha má odstíny naměřené z fotek, ty značky z mapy nenahrazují.
  assert.equal(omitkyZeme('CZE'), undefined);
  const pestre = s => omitkyZeme(s).filter(c => rozpeti(c) > 48).length;
  assert.ok(pestre('CUB') > pestre('ISL') && pestre('MEX') > pestre('FIN'), 'tropy jsou pestřejší než sever');
});

const domy = 500;
function podily([lon, lat], { v = 6, w = 11, l = 12, c = { male: true }, nadMorem = 80, uprav = {} } = {}) {
  const p = oblast([lon, lat], 'online', mapy, nadMorem), s = { cihla: 0, drevo: 0, kamen: 0, omitka: 0 };
  for (let i = 0; i < domy; i++) {
    const b = { id: 'dum' + i, p: obdelnik((i % 25) * 37 - 460, Math.floor(i / 25) * 41 - 410, w, l), h: v, ...uprav };
    const a = architektura(b, p, c, w * l, v, w, undefined), o = obkladDomu(typ, p, b, a, c, v);
    s[o || (a === typ.radovy || a === typ.cihla ? 'cihla' : a === typ.drevo ? 'drevo' : a === typ.zdeny ? 'kamen' : 'omitka')]++;
  }
  for (const k in s) s[k] *= 100 / domy;
  return s;
}

test('Obyčejný dům má stěny z toho, z čeho se v kraji staví', () => {
  for (const [misto, bod, druh, min, max] of [
    ['Londýn', [-.3, 51.6], 'cihla', 60, 100], ['Amsterdam', [4.95, 52.3], 'cihla', 70, 100], ['Kodaň', [12.49, 55.7], 'cihla', 45, 85], ['Hamburk', [10.2, 53.65], 'cihla', 35, 75],
    ['Dallas', [-96.9, 32.9], 'cihla', 45, 85], ['Melbourne', [145.1, -37.85], 'cihla', 40, 80],
    ['Boston', [-71.2, 42.45], 'drevo', 60, 95], ['Seattle', [-122.3, 47.65], 'drevo', 60, 95], ['Bergen', [5.35, 60.38], 'drevo', 55, 95], ['Puerto Montt', [-72.93, -41.47], 'drevo', 55, 95], ['Tórshavn', [-6.78, 62.01], 'drevo', 40, 80],
    ['Bath', [-2.36, 51.38], 'kamen', 55, 95], ['Jerevan', [44.55, 40.2], 'kamen', 40, 80], ['Jeruzalém', [35.2, 31.78], 'kamen', 80, 100], ['Valletta', [14.5, 35.9], 'kamen', 60, 95], ['Santiago de Compostela', [-8.54, 42.88], 'kamen', 25, 60],
    ['Praha', [14.5, 50.05], 'omitka', 80, 100], ['Mnichov', [11.6, 48.2], 'omitka', 75, 100], ['Mexiko', [-99.2, 19.5], 'omitka', 95, 100], ['Miami', [-80.25, 25.8], 'omitka', 75, 95], ['Los Angeles', [-118.3, 34], 'omitka', 55, 100], ['Tel Aviv', [34.8, 32.08], 'omitka', 80, 100],
  ]) {
    const s = podily(bod);
    assert.ok(s[druh] >= min && s[druh] <= max, `${misto}: ${druh} ${s[druh].toFixed(0)} % místo ${min} až ${max}`);
  }
});

test('Stejná země má víc tváří: Skotsko není Anglie a Nová Anglie není Texas', () => {
  const [anglie, skotsko] = [podily([-1.5, 52.6]), podily([-3.3, 55.9])];
  assert.ok(anglie.cihla > skotsko.cihla + 25 && skotsko.kamen > anglie.kamen + 10);
  assert.ok(podily([-71.2, 42.45]).drevo > podily([-96.9, 32.9]).drevo + 40);
  assert.ok(podily([3.06, 50.63]).cihla > podily([-1.68, 48.11]).cihla + 25, 'Lille je cihlové, Rennes kamenné');
  assert.ok(podily([-1.68, 48.11]).kamen > podily([3.06, 50.63]).kamen + 20);
  // Činžáky a školy jsou obložené jen tam, kde se kamenem obkládá všechno.
  assert.ok(podily([44.55, 40.2], { v: 17, w: 14, l: 40, c: { bloky: true } }).kamen > 45, 'Jerevan');
  assert.ok(podily([14.5, 50.05], { v: 17, w: 14, l: 40, c: { bloky: true } }).kamen < 3, 'Praha');
});

test('Město proslulé barevnými domy si nátěry nechá', () => {
  const burano = podily([12.417, 45.485]), vedle = podily([12.25, 45.48]);
  assert.ok(burano.omitka > 90 && burano.omitka > vedle.omitka + 5, JSON.stringify([burano, vedle]));
});

test('Známé stavivo, registr nebo barva mají před odhadem přednost', () => {
  const londyn = oblast([-.3, 51.6], 'online', mapy, 40), mexiko = oblast([-99.2, 19.5], 'online', mapy, 2240), c = { male: true };
  const kolik = (profil, uprav) => { let n = 0; for (let i = 0; i < 200; i++) if (obkladDomu(typ, profil, { id: 'z' + i, p: obdelnik(i * 31, 0), ...uprav }, typ.vila, c, 6)) n++; return n; };
  assert.ok(kolik(londyn, {}) > 120);
  for (const uprav of [{ material: 'plaster' }, { zdivo: 'panel' }, { pamatka: true }, { sloh: 'moderni' }, { hrad: 'hrad' }, { rodic: 'x' }, { omitka: 0xf2eee6 }, { omitka: 0x6682a3 }, { barva: 0xe3d2b0 }])
    assert.equal(kolik(londyn, uprav), 0, JSON.stringify(uprav));
  // Cihlově červený nátěr v mapě znamená v Anglii cihlu, v Mexiku jen barvu.
  assert.equal(kolik(londyn, { omitka: 0x97543f }), 200);
  assert.equal(kolik(mexiko, { omitka: 0x97543f }), 0);
  assert.ok(jakoCihla(0x97543f) && jakoCihla(0xa86c50) && !jakoCihla(0xeae0cc) && !jakoCihla(0x6682a3) && !jakoCihla(0x3a2a24) && !jakoCihla(0x7f8a50));
});

test('Dům má stejné stěny, ať se přistane kdekoli kolem něj', () => {
  const [lon, lat] = [-71.2, 42.45], posun = [900, -1300], a = oblast([lon, lat], 'online', mapy, 40);
  const bod2 = [lon + posun[0] / (111320 * Math.cos(lat * Math.PI / 180)), lat - posun[1] / 110570], b = oblast(bod2, 'online', mapy, 40);
  let stejne = 0;
  for (let i = 0; i < 400; i++) {
    const x = (i % 20) * 41, z = Math.floor(i / 20) * 43, id = 'n' + i;
    if (obkladDomu(typ, a, { id, p: obdelnik(x, z) }, typ.vila, {}, 6) === obkladDomu(typ, b, { id, p: obdelnik(x - posun[0], z - posun[1]) }, typ.vila, {}, 6)) stejne++;
  }
  assert.ok(stejne >= 385, 'shodných ' + stejne);
  // Sousedé bývají ze stejného staviva častěji, než by vyšlo náhodou.
  const druhy = Array.from({ length: 300 }, (_, i) => obkladDomu(typ, a, { id: 's' + i, p: obdelnik((i % 60) * 14, Math.floor(i / 60) * 400) }, typ.vila, {}, 6) || 'omitka');
  const podil = Object.values(Object.groupBy(druhy, q => q)).reduce((s, q) => s + (q.length / 300) ** 2, 0);
  const shodni = druhy.filter((q, i) => i % 60 && q === druhy[i - 1]).length / 295;
  assert.ok(shodni > podil + .04, `${shodni.toFixed(2)} proti ${podil.toFixed(2)}`);
});

test('Obklad dojde až do materiálu a na slepou zeď', () => {
  const profil = oblast([-71.2, 42.45], 'online', mapy, 40);
  assert.ok(fasada.includes('float obklad=kostra ? mod(floor(znaky*.25),4.) : 0.;') && fasada.includes('druh=obklad<1.5 ? 2. : obklad<2.5 ? 3. : 17.;'));
  for (const [druh, cislo] of Object.entries(OBKLADY)) for (let i = 0; i < 60; i++) {
    const z = znakyPruceli(typ, { arch: typ.vila, obklad: druh }, { id: 'q' + i }, profil);
    assert.ok(z >= znak.kostra && z < 128);
    assert.equal(Math.floor(z / 4) % 4, cislo, druh);
    assert.equal(z & znak.pruhy, 0);
  }
  // Dům s kostrou z holých cihel má nejvyšší příznak samotný.
  assert.equal(znakyPruceli(typ, { arch: typ.prosty, kostra: 'c' }, { id: 'k' }, profil), znak.kostra);
  for (const k of ['cihla', 'drevo', 'kamen']) assert.equal(bezOtvoru({ arch: typ.vila, obklad: k }), zed[k]);
  assert.equal(bezOtvoru({ arch: typ.vila, obklad: 'drevo', material: 'brick' }), zed.cihla);
});

test('Model domu obklad nese a díly jedné stavby ho mají stejný', () => {
  const profil = oblast([-71.2, 42.45], 'online', mapy, 40), data = { step: 8, origin: [-71.2, 42.45], meta: {} };
  let sObkladem = 0;
  for (let i = 0; i < 60; i++) {
    const d = modelDomu({ id: 'm' + i, p: obdelnik(i * 33, 0), h: 6 }, data, profil, () => 5);
    if (d.obklad) { sObkladem++; assert.ok(d.znaky >= znak.kostra && !d.kostra); }
  }
  assert.ok(sObkladem > 35, String(sObkladem));
  const a = { arch: typ.vila, obklad: 'drevo', znaky: 72, telo: 1, styl: .3 }, b = { arch: typ.vila, znaky: 0, naTele: 1, styl: .3 };
  const [t, v] = [{ ...a, telo: 'x', p: obdelnik(0, 0) }, { ...b, naTele: 'x', p: obdelnik(2, 2, 5, 5) }];
  sladTela([t, v]);
  assert.equal(v.obklad, t.obklad);
});

test('Řada domů je cihlová jen tam, kde se z cihel staví', () => {
  const podil = bod => { const p = oblast(bod, 'online', mapy, 40); let n = 0; for (let i = 0; i < 300; i++) if (radovaCihla(p, { id: i, p: obdelnik(i * 97, 0) })) n++; return n / 300; };
  assert.ok(podil([-.3, 51.6]) > .75 && podil([4.95, 52.3]) > .85 && podil([-3.3, 55.9]) < .35 && podil([-2.36, 51.38]) < .25);
});

test('Úzký řadový dům má okna vpředu i vzadu, slepé jsou jen boky', () => {
  // Dům 3,7 × 11 metrů má zadní stěnu kratší než boky, přesto není slepá. U domu 11 × 7 metrů
  // s průčelím na delší straně zůstávají některé štíty bez oken.
  let slepe = 0, boky = 0;
  for (const p of [obdelnik(0, 0, 3.7, 11), obdelnik(0, 0, 11, 7)]) for (let k = 0; k < 40; k++) for (const sedlo of [0, 1]) for (const arch of [typ.radovy, typ.mestsky, typ.vila, typ.omitka]) {
    const d = { p, arch, styl: (k + .5) / 40, sedlo, min: 0, y: 9.6, vyska: 9.6, patra: 3 }, o = osazeni(d), smer = smerHrany(p, 0), nej = 11;
    for (const i of [1, 2, 3]) {
      const [x, z] = p[i], [xx, zz] = p[(i + 1) % 4], delka = Math.hypot(xx - x, zz - z), ux = (xx - x) / delka, uz = (zz - z) / delka;
      const f = { p, i, x, z, xx, zz, delka, ux, uz, nx: uz, nz: -ux, nej, clenity: false, hlavni: false, dvur: false, podelCela: jePodel(smer, ux, uz) };
      rozvrzeniSteny(d, f, o, () => 0);
      if (i === 2) slepe += Number(!!f.kod); else boky += Number(!!f.kod);
    }
  }
  assert.equal(slepe, 0, 'zadní stěna');
  assert.ok(boky > 60, 'boky ' + boky);
  // Totéž platí pro prázdné sloupce oken.
  const k = podelCela => kodSteny({ arch: typ.mestsky, vyska: 9, styl: .4 }, { delka: 3.7, nej: 11, dvur: false, ulicni: false, poli: 2, podelCela }, 'GBR') & 15;
  assert.ok(k(true) === 0 && k(false) >= 3);
  assert.ok(jePodel([1, 0], -1, 0) && !jePodel([1, 0], 0, 1) && !jePodel(undefined, 1, 0));
});
