// node --test tools/test_planeta_geoid.mjs – vymyšlená pobřeží se známou správnou výškou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geoid, usadMore } from '../assets/planeta/geoid.js';

const N = 321, S = 160, HELSINKY = [24.95, 60.17], NUUK = [-51.72, 64.17], IGLOOLIK = [-81.8, 69.38];
const pole = (n, krok, f) => Float32Array.from({ length: n * n }, (_, k) => f((k % n - (n - 1) / 2) * krok, (Math.floor(k / n) - (n - 1) / 2) * krok));
// Moře na západě, mírný břeh a na východě kopce
const breh = z => -200 + 90 * Math.sin(z / 300);
const sous = (x, z) => 1 + .03 * (x - breh(z)) + 6 * Math.sin(x / 210) ** 2 * Math.min(1, (x - breh(z)) / 400) + 4 * Math.sin(z / 260) ** 2;
const vMori = (x, z) => x < breh(z);
const skutecna = (x, z) => vMori(x, z) ? 0 : sous(x, z);
// Okolí mapy má stejný tvar, jen se nepřevýší do výšin nad celým světem.
const daleko = (x, z) => vMori(x, z) ? 0 : Math.min(140, sous(x, z));
const utes = (x, z) => vMori(x, z) ? 0 : sous(x, z) + 34 + 30 * Math.sin(z / 170);
// Šum měření nad mořem: větší shluk a osamělá jehla
const sum = (x, z) => Math.hypot(x + 2600, z + 2900) < 150 || Math.hypot(x + 4400, z + 1500) < 40 ? 260 : 0;

function misto(origin, { vyrez = skutecna, blizko, predhuri = daleko, pohori = daleko, kryt = (x, z) => vMori(x, z) ? 81 : 30 } = {}) {
  return {
    origin, size: N, step: 8, meta: {},
    heights: pole(N, 8, vyrez),
    cover: Uint8Array.from(pole(N, 8, kryt)),
    ...blizko && { dalka: pole(161, 64, blizko) },
    ...predhuri && { predhuri: { n: 193, krok: 64, pole: pole(193, 64, predhuri) } },
    ...pohori && { pohori: { n: 257, krok: 320, pole: pole(257, 320, pohori) } },
  };
}
// Největší odchylka souše od skutečnosti. Podél x = sev se výšky smějí rozmazat.
function odchylka(data, sev = Infinity, vzor = skutecna) {
  let nej = 0;
  for (let k = 0; k < N * N; k++) {
    const x = (k % N - S) * 8, z = (Math.floor(k / N) - S) * 8;
    if (data.cover[k] !== 81 && Math.abs(x - sev) > 40) nej = Math.max(nej, Math.abs(data.heights[k] - vzor(x, z)));
  }
  return nej;
}
// Výpis rozdílu dvou velkých polí by trval minuty, stačí počet změněných políček.
const zmeneno = (a, b) => a || b ? [...a].reduce((n, h, k) => n + (h !== b[k]), 0) : 0;
const v = ({ pole: p, n, krok }, x, z) => p[Math.round(x / krok) + (n - 1) / 2 + (Math.round(z / krok) + (n - 1) / 2) * n];

test('Výška geoidu odpovídá EGM96 a navazuje přes datovou hranici', () => {
  // Hodnoty z původní mřížky po čtvrt stupni
  for (const [jmeno, lon, lat, m] of [['Helsinky', 24.95, 60.17, 17.8], ['Reykjavík', -21.94, 64.15, 66.4], ['Nuuk', -51.72, 64.17, 28.2],
    ['Longyearbyen', 15.65, 78.22, 32.2], ['Igloolik', -81.8, 69.38, -21.9], ['Cambridge Bay', -105.06, 69.117, -31.3], ['Petropavlovsk', 158.65, 53.02, 21.7],
    ['Akureyri', -18.09, 65.68, 66.5], ['Tórshavn', -6.77, 62.01, 57.1], ['Tasiilaq', -37.64, 65.61, 49.1], ['Bergen', 5.32, 60.39, 45.2], ['Tromsø', 18.96, 69.65, 31.1]])
    assert.ok(Math.abs(geoid(lon, lat) - m) < 1.1, `${jmeno}: ${geoid(lon, lat).toFixed(1)} místo ${m}`);
  for (const lat of [55, 65.5, 72, 83.9]) assert.ok(Math.abs(geoid(179.999, lat) - geoid(-179.999, lat)) < .1);
  assert.deepEqual([geoid(20, 51.9), geoid(20, 84.1), geoid(-60, -62)], [0, 0, 0]);
});

test('Výškopis měřený od elipsoidu sestoupí i s okolím k hladině moře', () => {
  for (const origin of [HELSINKY, NUUK]) {
    const g = geoid(...origin), nahoru = f => (x, z) => f(x, z) + g;
    const data = misto(origin, { vyrez: nahoru(skutecna) });
    usadMore(data);
    assert.ok(odchylka(data) < 1, `${origin}: ${odchylka(data).toFixed(1)} m`);
    assert.ok(Math.abs(data.meta.posunMore - g) < 1);
    // Přehledová mapa z jiného podkladu byla správně.
    assert.equal(v(data.predhuri, 3200, 640), Math.fround(daleko(3200, 640)));
    // Pod útesy bez nízkého břehu ukáže posun jen hladina.
    const strme = misto(origin, { vyrez: nahoru(utes), predhuri: null, pohori: null });
    usadMore(strme);
    assert.ok(odchylka(strme, Infinity, utes) < 1, `${origin}, útesy: ${odchylka(strme, Infinity, utes).toFixed(1)} m`);
  }
});

test('Útesy v Grónsku a na Špicberkách klesnou i vedle srovnaného moře', () => {
  // Jiný výškopis tam není, hladinu ale někdy zdroj sám srovná na nulu.
  for (const origin of [NUUK, [15.65, 78.22]]) {
    const g = geoid(...origin), data = misto(origin, { vyrez: (x, z) => vMori(x, z) ? 0 : utes(x, z) + g, predhuri: null, pohori: null });
    usadMore(data);
    assert.ok(odchylka(data, Infinity, utes) < 1, `${origin}: ${odchylka(data, Infinity, utes).toFixed(1)} m`);
  }
});

test('Správné pobřeží, jižnější místa a zásobní reliéf se nemění', () => {
  const g = geoid(...HELSINKY);
  const pripady = {
    'moře v nule': misto(HELSINKY, { blizko: daleko }),
    'mořské dno z jiného podkladu': misto(HELSINKY, { vyrez: (x, z) => vMori(x, z) ? -9 - 7 * Math.sin(x / 90) ** 2 : sous(x, z) }),
    'členitý útes': misto(HELSINKY, { vyrez: utes, predhuri: utes }),
    // Větší část břehu leží u moře, menší na terase ve výšce geoidu.
    'terasa': misto(HELSINKY, { vyrez: (x, z) => vMori(x, z) ? -9 : (Math.sin(z / 90) > .15 ? g : 2) + .02 * (x - breh(z)), predhuri: null, pohori: null }),
    // Protější okraj výřezu ve výšce geoidu není břeh.
    'plošina na východě': misto(HELSINKY, { vyrez: (x, z) => vMori(x, z) ? -9 : x > 1200 ? g + 1 : 2 + 6 * (Math.sin(z / 90) > 0), predhuri: null, pohori: null }),
    'Nome, malý rozdíl': misto([-165.41, 64.498], { vyrez: (x, z) => vMori(x, z) ? -9 : 7 + .02 * (x - breh(z)), predhuri: null, pohori: null }),
    'jezero ve výšce geoidu': misto(HELSINKY, { vyrez: (x, z) => skutecna(x, z) + g, predhuri: (x, z) => daleko(x, z) + g, kryt: (x, z) => vMori(x, z) ? 82 : 30 }),
    'Kodaň, na jih od podkladu': misto([12.57, 55.68], { vyrez: (x, z) => skutecna(x, z) + geoid(12.57, 55.68) }),
    'zásobní reliéf': Object.assign(misto(HELSINKY, { vyrez: (x, z) => skutecna(x, z) + g }), { meta: { zaloha: true } }),
  };
  for (const [jmeno, data] of Object.entries(pripady)) {
    const { heights, dalka, predhuri } = structuredClone(data);
    usadMore(data);
    assert.deepEqual([zmeneno(data.heights, heights), zmeneno(data.dalka, dalka), zmeneno(data.predhuri?.pole, predhuri?.pole)], [0, 0, 0], jmeno);
    assert.equal(data.meta.posunMore, undefined, jmeno);
  }
});

test('Dva podklady v jednom výřezu se srovnají podél švu', () => {
  const sev = 330, plocha = (x, z) => vMori(x, z) ? 0 : 1 + .4 * (sous(x, z) - 1);
  for (const [origin, vychod] of [[NUUK, true], [NUUK, false], [IGLOOLIK, true], [IGLOOLIK, false]]) {
    const g = geoid(...origin);
    // V záporném případě je moře správně jen tam, kde je správně i souš.
    // Zmenšení dlaždice hranu mezi podklady rozmaže přes několik políček.
    const podil = x => Math.min(1, Math.max(0, .5 + (vychod ? x - sev : sev - x) / 32));
    const data = misto(origin, { vyrez: (x, z) => plocha(x, z) + g * podil(x), predhuri: plocha, pohori: plocha });
    usadMore(data);
    const o = odchylka(data, sev, plocha), h = data.heights;
    if (g > 0) for (let z = 0; z < N; z++) for (let x = S + 34; x < S + 48; x++)
      assert.ok(Math.abs(h[z * N + x + 1] - h[z * N + x]) < 5, `schod ve švu ${h[z * N + x]} a ${h[z * N + x + 1]}`);
    if (g > 0 || !vychod) assert.ok(o < 3, `${origin} ${vychod ? 'východ' : 'západ'}: ${o.toFixed(1)} m`);
  }
});

test('Šev dvou podkladů za výřezem nezůstane jako hráz', () => {
  // Posunutý podklad končí 2,6 kilometru na východ, dlaždice hranu rozmazala.
  // Dál na východě je správně změřený záliv.
  const zaliv = (x, z) => daleko(x, z) * Math.min(1, Math.max(0, (4300 - x) / 900));
  const g = geoid(...NUUK), podil = x => Math.min(1, Math.max(0, .5 + (2600 - x) / 150));
  const data = misto(NUUK, { vyrez: (x, z) => skutecna(x, z) + g, predhuri: (x, z) => zaliv(x, z) + g * podil(x), pohori: zaliv });
  usadMore(data);
  for (let z = -3200; z <= 3200; z += 64) for (let x = 1920; x < 3840; x += 64) {
    const chyba = v(data.predhuri, x, z) - zaliv(x, z), dalsi = v(data.predhuri, x + 64, z) - zaliv(x + 64, z);
    assert.ok(Math.abs(dalsi - chyba) < 5, `schod ${x},${z}: ${(dalsi - chyba).toFixed(1)} m`);
    if (Math.abs(x - 2600) > 300) assert.ok(Math.abs(chyba) < .5, `${x},${z}: ${chyba.toFixed(1)} m`);
  }
});

test('Ve vnitrozemí klesne celá krajina, nejvýš k hladině moře', () => {
  const origin = NUUK, g = geoid(...origin), kryt = () => 30;
  // Poslední zdroj je proti geoidu o šest metrů níž, údolí by kleslo pod moře.
  for (const [dno, sklon, posun] of [[80, .02, g], [9, .02, g], [.6, .004, g - 6]]) {
    const rovina = (x, z) => dno + sklon * (x + 1280) + 5 * Math.sin(z / 200) ** 2;
    const data = misto(origin, { vyrez: (x, z) => rovina(x, z) + posun, predhuri: rovina, pohori: rovina, kryt });
    usadMore(data);
    const h = data.heights;
    assert.ok(Math.abs(h[S * N + S] - rovina(0, 0)) < 1.5, `${dno}: ${h[S * N + S]}`);
    // Výšky těsně pod nulou srovná voda() v online.js.
    assert.ok(h.every(q => q > -.5), `${dno}: údolí pod mořem`);
  }
});

test('Posunuté okolí klesne také, moře zůstane rovné a ostrov nezmizí', () => {
  const origin = NUUK, g = geoid(...origin), nahoru = f => (x, z) => f(x, z) + g;
  const ostrov = (x, z) => Math.max(daleko(x, z), 90 - .12 * Math.hypot(x + 3800, z - 900));
  const data = misto(origin, { vyrez: nahoru(skutecna), blizko: nahoru(ostrov), predhuri: (x, z) => ostrov(x, z) + g + sum(x, z), pohori: ostrov });
  usadMore(data);
  const p = data.predhuri;
  assert.ok(v(p, -2600, -2900) < 3 && v(p, -4400, -1500) < 3, `šum ${v(p, -2600, -2900)} a ${v(p, -4400, -1500)}`);
  for (const [x, z] of [[-2500, -2000], [-5000, -3000], [-1800, 0]]) assert.ok(Math.abs(v(p, x, z)) < .6, `moře ${x},${z}: ${v(p, x, z)}`);
  for (const [x, z] of [[2560, 0], [5000, -2560], [1920, 3200]]) assert.ok(Math.abs(v(p, x, z) - daleko(x, z)) < 1, `souš ${x},${z}: ${v(p, x, z)}`);
  assert.ok(Math.abs(v(p, -3840, 896) - 90) < 9, `ostrov ${v(p, -3840, 896)}`);
});

test('Posunutý přehled ze zálohy nepohne správnými výškami ve výřezu', () => {
  const origin = NUUK, g = geoid(...origin);
  const data = misto(origin, { blizko: daleko, predhuri: (x, z) => daleko(x, z) + g }), h = data.heights.slice(), d = data.dalka.slice();
  usadMore(data, false);
  assert.equal(zmeneno(h, data.heights), 0);
  assert.equal(zmeneno(d, data.dalka), 0);
  assert.equal(data.meta.posunMore, undefined);
  for (const [x, z] of [[-2560, 0], [3200, 640]]) assert.ok(Math.abs(v(data.predhuri, x, z) - daleko(x, z)) < 1, `${x},${z}: ${v(data.predhuri, x, z)}`);
});

test('Šum nad mořem nevytvoří skály, skutečný ostrov ho přežije', () => {
  const origin = NUUK, g = geoid(...origin);
  const skalka = (x, z) => Math.hypot(x + 3200, z - 3200) < 180 ? 40 : 0;
  const ostrov = (x, z) => Math.max(daleko(x, z), skalka(x, z), 90 - .12 * Math.hypot(x + 3800, z - 900));
  // Výřez a okolí mají stejný podklad, přehled zná jen skutečný ostrov.
  const data = misto(origin, { vyrez: (x, z) => skutecna(x, z) + g, blizko: (x, z) => ostrov(x, z) + g + sum(x, z), predhuri: (x, z) => ostrov(x, z) + g * .5, pohori: ostrov });
  usadMore(data);
  const d = data.dalka && { pole: data.dalka, n: 161, krok: 64 };
  assert.ok(d, 'Podrobné okolí tady zůstává.');
  assert.ok(v(d, -2600, -2900) < 3 && v(d, -4400, -1500) < 3, `skály ${v(d, -2600, -2900)} a ${v(d, -4400, -1500)}`);
  assert.ok(v(d, -3840, 896) > 60 && v(d, -3200, 3200) > 30, `ostrovy ${v(d, -3840, 896)} a ${v(d, -3200, 3200)}`);
});

test('Podrobné okolí plné šumu nahradí přehledová mapa', () => {
  const origin = HELSINKY;
  let zarodek = 7;
  const nahoda = () => (zarodek = zarodek * 16807 % 2147483647) / 2147483647;
  const data = misto(origin, { blizko: (x, z) => vMori(x, z) ? 400 * nahoda() ** 3 : daleko(x, z) });
  usadMore(data);
  assert.equal(data.dalka, undefined);
  const ciste = misto(origin, { blizko: daleko });
  usadMore(ciste);
  assert.ok(ciste.dalka);
});
