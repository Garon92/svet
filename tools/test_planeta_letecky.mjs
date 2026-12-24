// node --test tools/test_planeta_letecky.mjs
// Skutečné snímky v Živé planetě: poloha na metr, soukromí, výpadky a paměť.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { doMapy } from '../assets/planeta/prostor.js';
import { dlazdice, umisteni, umisteniObrazu, ctverecDruzice, okno, poradi, vynechPrazdne, sladOdstin, oznacVodu, KRYTI_VODY, sitoDruzice, sitoDlazdice, porovnej, ladeniMista, jenOdstin, odstinVyrezu, barvaSouse, jasObrazu, expozice, dolniSnih, jasPovrchu, barvaUlic, kotvaUlic, SVETLA } from '../assets/planeta/letecky-mapa.js';
import { spolecnyNaklon, nakloneneStrechy } from '../assets/planeta/naklon-strech.js';
import * as kresba from '../assets/planeta/letecky-kresba.js';
import { letecky, prazdneSnimky } from '../assets/planeta/letecky.js';

const TELC = [15.4537, 49.1841], ULURU = [131.0369, -25.345], QUEENSTOWN = [168.6616, -45.0312];

test('Bod snímku leží na svém místě i na okraji výřezu a na obzoru', () => {
  // Chyba v metrech mezi shaderovým výpočtem a přesnou Mercatorovou projekcí.
  const chyba = (origin, z, n, dosah) => {
    const { zaklad, misto: [a, b, m, q] } = umisteni(origin, z, n);
    let nejvic = 0;
    for (const x of [-dosah, 0, dosah]) for (const y of [-dosah, -dosah / 3, 0, dosah]) {
      const [u, v] = dlazdice(doMapy(origin, x, y), z);
      nejvic = Math.max(nejvic, Math.hypot(zaklad[0] + a + x * m - u, zaklad[1] + b + y * m + y * y * q - v) / m);
    }
    return nejvic;
  };
  for (const origin of [TELC, ULURU, QUEENSTOWN, [25.7, 66.5]]) {
    assert.ok(chyba(origin, 15, 8, 1280) < .05, 'výřez');
    assert.ok(chyba(origin, 18, 6, 400) < .01, 'detail');
    assert.ok(chyba(origin, 11, 1, 6000) < .5, 'vnitřní družice');
    assert.ok(chyba(origin, 8, 1, 41000) < 60, 'vnější družice');
  }
  // Záměrně posunutá dlaždice se musí projevit o celou svou šířku.
  const { misto: [, , m] } = umisteni(TELC, 15, 8);
  assert.ok(Math.abs(1 / m - 799.6) < 1, 'dlaždice z15 v Telči měří ' + 1 / m);
});

test('Čtverec družice má správný střed, neprozradí místo a vynechá pól i datovou hranici', () => {
  const c = ctverecDruzice(ULURU, 12300), [x, y, m] = umisteniObrazu(ULURU, c);
  assert.ok(Math.abs(x - .5) < .03 && Math.abs(y - .5) < .03);
  // Šířka obrazu odpovídá metrům na zemi, ne na rovníku.
  assert.ok(Math.abs(1 / m / 12300 - 1) < .01);
  // Dvě přistání o sto metrů vedle sebe pošlou tentýž dotaz.
  const [a, b] = [[15.4521, 49.1841], [15.4534, 49.1846]].map(p => ctverecDruzice(p, 12300).box);
  assert.equal(a, b);
  assert.match(a, /^-?[\d.]+(,-?[\d.]+){3}$/);
  assert.equal(ctverecDruzice([179.98, -17], 12300), null);
  assert.equal(ctverecDruzice([-179.7, 66], 82000), null);
  assert.equal(ctverecDruzice([20, 86], 12300), null);
  assert.equal(ctverecDruzice([20, -75], 12300), null);
  assert.ok(ctverecDruzice([178.4, -18.1], 12300), 'Suva leží dost daleko od datové hranice');
});

test('Žádané dlaždice se při chůzi mění jen na hraně, ne podle přesné polohy', () => {
  // Obě úrovně se posouvají po hranách dlaždice úrovně 16.
  for (const [z, n, hrana, krokM] of [[17, 6, 2, 393], [18, 6, 4, 393]]) {
    const strana = 40075016.686 * Math.cos(TELC[1] * Math.PI / 180) / 2 ** z * hrana;
    assert.ok(Math.abs(strana - krokM) < 9, `posun po ${strana.toFixed(0)} m`);
    let stare = null, zmen = 0, nejmensi = Infinity;
    for (let x = 0; x <= 2000; x += 1.4) {
      const bod = dlazdice(doMapy(TELC, x, 0), z), nove = okno(bod, n, hrana, stare);
      // Roh leží vždy na násobku hrany. Z adresy jde vyčíst jen tento čtverec.
      for (const v of nove) assert.equal((v + (n / hrana - 1) / 2 * hrana) % hrana, 0);
      if (stare && nove.join() !== stare.join()) {
        zmen++;
        const u = (bod[0] - stare[0] - (n / hrana - 1) / 2 * hrana) / hrana;
        assert.ok(u > 1.05 && u < 1.08, 'posun nastal mimo hranu, u = ' + u);
      }
      stare = nove;
      nejmensi = Math.min(nejmensi, bod[0] - nove[0], nove[0] + n - bod[0]);
    }
    assert.ok(zmen >= 1 && zmen <= Math.ceil(2000 / strana) + 1, zmen + ' změn');
    // Kolem hráče zůstává vždy skoro celý okraj bloku.
    assert.ok(nejmensi > (n - hrana) / 2 - .07 * hrana, 'rezerva ' + nejmensi);
  }
  // Přecházení přes hranu tam a zpět nic nového nežádá.
  const od = okno([10.02, 5.5], 6, 2, null);
  assert.deepEqual(okno([9.95, 5.5], 6, 2, od), od);
  assert.deepEqual(okno([12.05, 5.5], 6, 2, od), od);
  assert.notDeepEqual(okno([12.2, 5.5], 6, 2, od), od);
  const p = poradi([0, 0], 6);
  assert.equal(p.length, 36);
  assert.deepEqual(p.slice(0, 4).map(String).sort(), ['2,2', '2,3', '3,2', '3,3']);
});

test('Shader má všechny proměnné i bez snímků a každý výřez své vlastní', () => {
  const kod = [kresba.snimky, kresba.druzice, kresba.cteniZeme, kresba.barvaVody, kresba.snimekKoruny.vrchol, kresba.snimekObzoru.vrchol].join('\n');
  const vse = [...kod.matchAll(/uniform \w+ ([^;]+);/g)].flatMap(m => m[1].split(',').map(j => j.trim()));
  const jmena = new Set(vse.map(j => j.replace(/\[\d+\]$/, '')));
  const u = prazdneSnimky(), v = prazdneSnimky();
  // Pole musí mít tolik položek, kolik jich čeká shader.
  const pole = vse.map(j => j.match(/^(\w+)\[(\d+)\]$/)).filter(Boolean);
  assert.ok(pole.length);
  for (const [, j, n] of pole) assert.equal(u[j]?.value.length, +n, j);
  assert.ok(jmena.size > 20 && jmena.has('snimekDetailu') && jmena.has('podSnehem'));
  assert.deepEqual([...jmena].filter(j => u[j]?.value == null), []);
  assert.deepEqual(Object.keys(u).filter(j => !jmena.has(j)), [], 'proměnná, kterou shader nečte');
  for (const j in u) assert.notEqual(u[j], v[j]);
  assert.equal(u.silaSnimku.value + u.silaDruzice.value.x + u.silaDruzice.value.y, 0);
});

test('Za hranicí se vynechá černá plocha, tmavé střechy a stíny zůstanou', () => {
  const n = 64, obraz = f => { const o = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) o.set(f(i % n, Math.floor(i / n)), i * 4); return o; };
  const cela = obraz(() => [0, 0, 0, 255]);
  assert.equal(vynechPrazdne(cela, n), 1);
  const stiny = obraz((x, y) => (x * 7 + y * 13) % 17 ? [90, 100, 80, 255] : [0, 1, 0, 255]);
  assert.equal(vynechPrazdne(stiny, n), 0);
  assert.ok(stiny.every((v, i) => i % 4 < 3 || v === 255));
  const pul = obraz((x) => x < 32 ? [90, 100, 80, 255] : [0, 0, 0, 255]);
  const podil = vynechPrazdne(pul, n);
  assert.ok(podil > .5 && podil < .56, 'podíl ' + podil);
  assert.equal(pul[(20 * n + 20) * 4 + 3], 255);
  // Lem u hranice zmizí i se smíšenými body, žádná černá nezbude.
  for (let i = 0; i < n * n; i++) assert.ok(pul[i * 4 + 3] === 0 || pul[i * 4] > 80);
  // Bílá je prázdné místo jen u služeb, které ji tak používají.
  const bila = () => obraz((x) => x < 32 ? [90, 100, 80, 255] : [255, 255, 255, 255]);
  assert.equal(vynechPrazdne(bila(), n), 0);
  assert.ok(vynechPrazdne(bila(), n, true) > .5);
});

test('Odstín cizího snímku se srovná násobky v lineárním prostoru', () => {
  const o = Uint8ClampedArray.of(100, 100, 100, 255, 240, 240, 240, 255, 0, 0, 0, 0);
  sladOdstin(o, [1, 1.5, .5]);
  const lin = v => ((v / 255 + .055) / 1.055) ** 2.4;
  assert.equal(o[0], 100);
  assert.ok(Math.abs(lin(o[1]) / lin(100) - 1.5) < .02 && Math.abs(lin(o[2]) / lin(100) - .5) < .02);
  assert.equal(o[5], 255, 'přesvětlené místo nepřeteče');
  assert.deepEqual([...o.slice(8)], [0, 0, 0, 0], 'průhledné místo zůstane prázdné');
});

const linearne = v => v / 255 < .04045 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4;
const zelenost = ([r, g, b]) => 2 * g / (r + b);
// Kříž dvou ulic na snímku 400 × 400 bodů, vedle nich střechy.
const mesto = (ulice, strecha = [150, 150, 150]) => {
  const n = 400, rgba = new Uint8ClampedArray(n * n * 4), o = { rgba, n, krok:1.5, dx:0, dz:0 };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rgba.set([...(Math.abs(i - 200) < 6 || Math.abs(j - 200) < 6 ? ulice : strecha), 255], 4 * (j * n + i));
  return o;
};
const cesty = (b = {}) => [-4, 0, 4].flatMap(d => [{ trida:'primary', p:[[-280, d], [280, d]], ...b }, { trida:'secondary', p:[[d, -280], [d, 280]], ...b }]);

test('Barva ulic se měří jen na zpevněných ulicích a z dostatku bodů', () => {
  const o = mesto([100, 112, 98]), c = barvaUlic(o, cesty());
  [100, 112, 98].forEach((v, i) => assert.ok(Math.abs(c[i] - linearne(v)) < 1e-4));
  for (const b of [{ most:true }, { tunel:true }, { vrstva:-1 }, { povrch:'unpaved' }, { trida:'track' }, { trida:'path' }]) assert.equal(barvaUlic(o, cesty(b)), null, JSON.stringify(b));
  assert.equal(barvaUlic(o, [{ trida:'primary', p:[[0, 0], [60, 0]] }]), null);
  assert.equal(barvaUlic(o, []), null); assert.equal(barvaUlic(o, undefined), null);
  // Vedlejší ulice pomohou, jen když hlavních není dost.
  const vedlejsi = { trida:'minor', p:[[-280, 90], [280, 90]] };
  assert.deepEqual(barvaUlic(o, [...cesty(), vedlejsi, vedlejsi]), c);
  assert.ok(barvaUlic(o, [cesty()[0], vedlejsi, { ...vedlejsi, p:[[-280, -90], [280, -90]] }]));
  // Koruny nad ulicí, stíny ani bílá auta barvu asfaltu neposunou.
  for (let i = 0; i < 400; i++) if (i % 10 < 7) for (let j = 194; j < 207; j++) { o.rgba.set(i % 10 ? [70, 100, 55, 255] : [20, 24, 22, 255], 4 * (j * 400 + i)); o.rgba.set([250, 250, 250, 255], 4 * (i * 400 + j)); }
  barvaUlic(o, cesty()).forEach((v, i) => assert.ok(Math.abs(v / c[i] - 1) < .01));
});

test('Asfalt vyjde po ukotvení šedý, hlína zůstane teplá a bílá střecha bílá', () => {
  const pouzij = (ulice, strecha, ladeni = [1, 1, 1]) => { const o = mesto(ulice, strecha), k = kotvaUlic(ladeni, barvaUlic(o, cesty())); sladOdstin(o.rgba, ladeni, k);
    const cti = (x, y) => [0, 1, 2].map(i => linearne(o.rgba[4 * (y * 400 + x) + i])); return { k, ulice:cti(200, 100), strecha:cti(20, 20) }; };
  const jas = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
  // Nádech, jaký mají snímky Esri v Káhiře: ulice o 14 % do zelena, bílé střechy skoro vůbec.
  const kahira = pouzij([104, 111, 102], [235, 237, 233]);
  assert.ok(Math.abs(zelenost(kahira.ulice) - 1) < .02, zelenost(kahira.ulice).toFixed(3));
  assert.ok(Math.abs(jas(kahira.ulice) / jas([104, 111, 102].map(linearne)) - 1) < .02, 'jas ulice zůstane');
  assert.ok(zelenost(kahira.strecha) > .995 && zelenost(kahira.strecha) < 1.035, 'bílá střecha nezrůžoví');
  // Hliněná ulice se jen zbaví zelené, do šeda ani do modra se neposune.
  const hlina = pouzij([150, 126, 92], [150, 150, 150]);
  assert.ok(hlina.ulice[0] / hlina.ulice[2] > 2.4 && hlina.ulice[0] / hlina.ulice[2] < 3);
  // Neutrální snímek zůstane bod po bodu stejný.
  const praha = pouzij([113, 113, 114], [160, 120, 100]);
  assert.deepEqual(praha.k, [1, 1, 1]); assert.deepEqual(kotvaUlic([1, 1, 1], null), [1, 1, 1]);
  // Modrý snímek se oteplí, ale nejvýš k šedé.
  const modra = pouzij([92, 104, 122], [150, 150, 150]), pred = linearne(92) / linearne(122), po = modra.ulice[0] / modra.ulice[2];
  assert.ok(po > pred * 1.3 && po < 1);
  // Nesmyslný vstup barvy nerozhodí.
  for (const u of [[.01, .3, .01], [.3, .01, .3], [.02, .05, .6]]) for (const v of kotvaUlic([1, 1, 1], u)) assert.ok(v >= .6 && v <= 1.6);
  // Materiál počítá totéž co příprava střech.
  assert.ok(kresba.snimky.includes(`c*=ladeniSnimku; return c*mix(kotvaSnimku,vec3(1.),min(${SVETLA.toFixed(2)}*c,1.));`));
  assert.ok(prazdneSnimky().kotvaSnimku.value.toArray().every(v => v === 1));
});

test('Tmavé místo dostane delší expozici, světlé zůstane podle snímku', () => {
  const plocha = (r, g, b, a = 255) => { const o = new Uint8ClampedArray(256 * 256 * 4); for (let i = 0; i < o.length; i += 4) o.set([r, g, b, a], i); return o; };
  assert.ok(Math.abs(jasObrazu(plocha(128, 128, 128)) - .2159) < .001);
  assert.ok(Math.abs(jasObrazu(plocha(0, 255, 0)) - .7152) < .001);
  assert.equal(jasObrazu(plocha(90, 90, 90, 0)), 0);
  assert.equal(expozice(0), 1);
  assert.equal(expozice(.3), 1);
  assert.equal(expozice(.01), 1.4);
  assert.ok(expozice(.1) > 1.2 && expozice(.1) < 1.35);
  // Barva souše pro opar nepočítá vodu, sníh ani místa bez dat.
  assert.deepEqual(barvaSouse(plocha(180, 110, 70)).map(v => Math.round(v * 255)), [180, 110, 70]);
  assert.equal(barvaSouse(plocha(20, 40, 90)), null);
  assert.equal(barvaSouse(plocha(240, 242, 245)), null);
  // Zašedlý sníh ve stínu se nepočítá, šedá skála a světlá poušť ano.
  assert.equal(barvaSouse(plocha(168, 172, 176)), null);
  assert.ok(barvaSouse(plocha(128, 126, 120)));
  assert.ok(barvaSouse(plocha(214, 190, 158)));
});

// Nejnižší sníh na ročním snímku a světlá země, která sníh není. Výšky
// jsou z měření 24 pohoří a výškopisu, rezerva dovoluje jen malý přesah.
test('Průměrný jas povrchu nepočítá vodu ani sníh', () => {
  const sit = body => ({ body: new Float32Array(body.flatMap(b => [0, b[0], 0])), barvy: new Float32Array(body.flatMap(b => b[1])) });
  const louka = [5, [.2, .3, .1]], voda = [-2, [.02, .1, .4]], snih = [9, [.9, .95, 1]];
  const jas = .2126 * .2 + .7152 * .3 + .0722 * .1;
  // Hra čte každý třináctý vrchol, druhy povrchu se proto střídají po třinácti.
  const smes = sit(Array.from({ length: 13 * 240 }, (_, i) => [louka, voda, snih][Math.floor(i / 13) % 3]));
  assert.ok(Math.abs(jasPovrchu(smes) - jas) < 1e-6);
  assert.equal(jasPovrchu(sit(Array.from({ length: 13 * 240 }, () => voda))), .3);
  assert.equal(jasPovrchu(), .3);
});

test('Zimní sníh se od solné pláně a světlých skal pozná podle šířky a výšky', () => {
  for (const [nazev, lat, vyska] of [['Zermatt', 46.02, 1680], ['Queenstown', -45.03, 1320], ['Pec pod Sněžkou', 50.69, 1270],
    ['Reykjavík', 64.15, 330], ['Tromsø', 69.65, 30], ['Špicberky', 78.22, 10], ['Kamčatka', 53.2, 650], ['Ushuaia', -54.8, 560], ['Sapporo', 43, 1050]])
    assert.ok(dolniSnih(lat) + 150 <= vyska, nazev + ': sníh od ' + vyska + ' m, maska od ' + Math.round(dolniSnih(lat)));
  for (const [nazev, lat, vyska] of [['Uyuni', -20.13, 3656], ['Kappadokie', 38.64, 1300], ['Tuz', 38.8, 905], ['Bonneville', 40.78, 1286],
    ['Bílá poušť', 27.3, 300], ['White Sands', 32.8, 1220], ['Atacama', -23.5, 2300], ['Namib', -24.7, 700]])
    assert.ok(dolniSnih(lat) >= vyska, nazev + ': světlá země v ' + vyska + ' m, maska od ' + Math.round(dolniSnih(lat)));
  for (let lat = -80; lat < 80; lat += .5) assert.ok(Math.abs(dolniSnih(lat) - dolniSnih(lat + .5)) < 230, 'skok u ' + lat);
});

// Umělá čtvrť: světlé střechy na tmavší zemi, na snímku posunuté o dané
// metry na metr výšky. Drobný šum napodobuje strukturu skutečné fotky.
function ctvrt(naklon, jednobarevna) {
  const n = 1024, krok = 2, rgba = new Uint8ClampedArray(n * n * 4).fill(255), domy = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const x0 = i * 46 + (j % 3) * 5 - 9, z0 = j * 43 + (i % 2) * 6 - 7, x1 = x0 + 18, z1 = z0 + 14, vyska = 12;
    domy.push({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], x0, x1, z0, z1, vyska });
  }
  // Bod obrazu na hraně střechy má barvu podle podílu plochy, jako na fotce.
  const podil = new Float32Array(n * n), prekryv = (a, od, po) => Math.max(0, Math.min(a + krok, po) - Math.max(a, od)) / krok;
  for (const d of domy) {
    const [dx, dz] = naklon.map(v => v * d.vyska), bod = v => Math.floor(v / krok + n / 2);
    for (let j = bod(d.z0 + dz); j <= bod(d.z1 + dz); j++) for (let i = bod(d.x0 + dx); i <= bod(d.x1 + dx); i++) {
      podil[i + j * n] += prekryv((i - n / 2) * krok, d.x0 + dx, d.x1 + dx) * prekryv((j - n / 2) * krok, d.z0 + dz, d.z1 + dz);
    }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = i + j * n, v = jednobarevna ? 120 : 95 + 75 * podil[k] + (i * 7 + j * 13) % 9;
    rgba.fill(v, 4 * k, 4 * k + 3);
  }
  return { domy, snimek: { rgba, n, krok, dx: 0, dz: 0 } };
}

test('Posun střechy na šikmém snímku se změří a jednobarevný snímek nic nevymyslí', () => {
  // Dům vysoký 12 m má střechu posunutou o 3 m, tedy čtvrt metru na metr výšky.
  for (const naklon of [[.25, 0], [0, -.25], [-.18, .17]]) {
    const { domy, snimek } = ctvrt(naklon), v = spolecnyNaklon(domy, snimek);
    assert.ok(v, 'posun se nenašel');
    const chyba = Math.hypot((v[0] - naklon[0]) * 12, (v[1] - naklon[1]) * 12);
    assert.ok(chyba < .5, `chyba ${chyba.toFixed(2)} m`);
    nakloneneStrechy(domy, snimek);
    for (const d of domy) assert.ok(Math.hypot(d.naklon[0] * 12 - naklon[0] * 12, d.naklon[1] * 12 - naklon[1] * 12) < .7);
  }
  const plocha = ctvrt([0, 0], true);
  assert.equal(spolecnyNaklon(plocha.domy, plocha.snimek), undefined);
  nakloneneStrechy(plocha.domy, plocha.snimek);
  assert.ok(plocha.domy.every(d => d.naklon[0] === 0 && d.naklon[1] === 0));
  // Půdorysy, které na snímku nejsou, nesmí posun předstírat.
  const { domy, snimek } = ctvrt([.2, .1]);
  const jine = domy.map(d => { const p = d.p.map(([x, z]) => [z * .91 + 23, -x * .97 + 31]); const xs = p.map(b => b[0]), zs = p.map(b => b[1]); return { ...d, p, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
  assert.equal(spolecnyNaklon(jine, snimek), undefined);
});

test('Voda z mapy pokryvu změní jen krytí, barva zůstane čitelná', () => {
  const s = 8, n = 4, rgba = new Uint8ClampedArray(s * s * 4), mapa = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < s * s; i++) rgba.set([100, 90, 70, i === 0 ? 0 : 255], i * 4);
  for (let i = 0; i < n * n; i++) mapa.set(i % n < 2 ? [0, 100, 200, 255] : [250, 0, 0, 255], i * 4);
  oznacVodu(rgba, s, mapa, n);
  assert.deepEqual([...rgba.subarray(0, 4)], [100, 90, 70, 0], 'prázdné místo zůstane prázdné');
  for (let x = 1; x < s; x++) {
    const [r, g, b, a] = rgba.subarray(x * 4, x * 4 + 4);
    assert.equal(a, x < 4 ? KRYTI_VODY : 255, 'bod ' + x);
    [100, 90, 70].forEach((v, c) => assert.ok(Math.abs([r, g, b][c] * 255 / a - v) < 1.2));
  }
});

test('Odstín snímku se srovná s družicí jen podle stejné souše', () => {
  // Čtyřkilometrový výřez se 25 dlaždicemi uprostřed dvanáctikilometrové družice.
  const c = ctverecDruzice(TELC, 12300), [x0, y0] = dlazdice(TELC, 15).map(v => Math.round(v - 2.5)), n = 256;
  const druzice = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) druzice.set(i % n < n / 2 ? [80, 90, 60, 255] : [20, 40, 90, 255], i * 4); // vpravo voda
  const barva = (rgb) => { const o = new Uint8ClampedArray(256 * 256 * 4); for (let i = 0; i < 65536; i++) o.set([...rgb, 255], i * 4); return sitoDlazdice(o); };
  const pole = (levo, pravo) => Array.from({ length: 25 }, (_, i) => { const x = x0 + i % 5, y = y0 + (i / 5 | 0); return { x, y, sito: barva(x / 2 ** 15 < c.roh[0] + c.sirka / 2 ? levo : pravo) }; });
  const modry = ladeniMista(porovnej(pole([70, 110, 130], [255, 0, 0]), c, sitoDruzice(druzice, n)));
  // Modrý nádech zmizí, červená nad vodou výsledek neovlivní.
  assert.ok(modry[0] > modry[1] && modry[1] > modry[2], modry.map(v => v.toFixed(2)).join());
  assert.ok(modry.every(v => v > .45 && v < 2.1));
  const odstin = jenOdstin(modry);
  assert.ok(Math.abs(.2126 * odstin[0] + .7152 * odstin[1] + .0722 * odstin[2] - 1) < 1e-9, 'jas střech se nemění');
  assert.equal(porovnej(pole([0, 0, 0], [0, 0, 0]).map(d => ({ ...d, sito: undefined })), c, sitoDruzice(druzice, n)), null);
});

test('Střechy dostanou odstín bez nádechu snímku a stejný jas', () => {
  const n = 1024, rgba = new Uint8ClampedArray(n * n * 4), rgb = new Uint32Array(321 * 321).fill(80 << 16 | 90 << 8 | 60);
  for (let i = 0; i < n * n; i++) rgba.set([70, 100, 125, 255], i * 4);
  const k = odstinVyrezu({ rgba, n, krok: 1.5, dx: 40, dz: -25 }, rgb);
  assert.ok(k[0] > 1.15 && k[2] < .85, k.map(v => v.toFixed(2)).join());
  assert.ok(Math.abs(.2126 * k[0] + .7152 * k[1] + .0722 * k[2] - 1) < 1e-9);
  // Nad vodou a bez družice není podle čeho srovnávat.
  assert.equal(odstinVyrezu({ rgba, n, krok: 1.5, dx: 0, dz: 0 }, new Uint32Array(321 * 321)), null);
  assert.equal(odstinVyrezu({ rgba, n, krok: 1.5, dx: 0, dz: 0 }, new Uint32Array(321 * 321).fill(20 << 16 | 40 << 8 | 90)), null);
});

// Místo vlákna a grafiky jen záznam, co po nich hra chtěla.
function zkouska({ internet = () => true, uspora = false, zima = () => false } = {}) {
  const zaznam = { vlaken: 0, dlazdice: [], druzice: [], ukonceno: 0, kopii: 0 };
  let vlakno;
  const s = letecky({ uspora, internet, zima, vlakno: () => {
    zaznam.vlaken++;
    return vlakno = { postMessage: z => { zaznam.dlazdice.push(...z.dlazdice || []); zaznam.druzice.push(...z.druzice || []); }, terminate: () => { zaznam.ukonceno++; } };
  } });
  const textury = new Set();
  const grafika = { initTexture: t => textury.add(t), copyTextureToTexture: (z, cil) => { assert.ok(textury.has(cil), 'mozaika nemá založené zmenšeniny'); zaznam.kopii++; } };
  const obraz = () => { const o = { width: 256, height: 256, zavreno: 0, close() { this.zavreno++; } }; (zaznam.obrazy ||= []).push(o); return o; };
  const doruc = (d, zmena = {}) => vlakno.onmessage({ data: { uroven: d.uroven, x: d.x, y: d.y, bajty: 20000, jas: .14, chyba: false, ...zmena, obraz: zmena.chyba || zmena.mimo ? undefined : obraz() } });
  const dorucDruzici = (d, zmena = {}) => vlakno.onmessage({ data: { uroven: d.uroven, klic: d.klic, bajty: 300000, stred: [.4, .4, .3], chyba: false, ...zmena, obraz: zmena.chyba || zmena.mimo ? undefined : obraz() } });
  const p = { x: 0, z: 0, rychlost: 0, vyska: 0 };
  return { s, zaznam, grafika, doruc, dorucDruzici, p, krok: (origin, dt = .016) => s.krok(grafika, origin, p, dt) };
}

test('Letecký snímek i družice se žádají po celém světě, za polárním kruhem na jihu jen družice', () => {
  const doma = zkouska();
  doma.s.pristan(TELC);
  assert.equal(doma.zaznam.dlazdice.filter(d => d.uroven === 'vyrez').length, 25);
  assert.equal(doma.zaznam.dlazdice.filter(d => d.uroven === 'okoli').length, 36);
  assert.equal(doma.zaznam.druzice.length, 2);
  // Čtyři dlaždice kolem místa přistání jdou na řadu první.
  const [x, y] = dlazdice(TELC, 15);
  for (const d of doma.zaznam.dlazdice.slice(0, 4)) assert.ok(Math.hypot(d.x + .5 - x, d.y + .5 - y) < 1.9);
  const venku = zkouska();
  venku.s.pristan(ULURU);
  assert.equal(venku.zaznam.dlazdice.length, 61);
  assert.deepEqual([...new Set(venku.zaznam.dlazdice.flatMap(d => d.zdroje))], ['esri']);
  assert.equal(venku.zaznam.druzice.length, 2);
  const led = zkouska();
  led.s.pristan([20, -75]);
  led.krok([20, -75]);
  assert.equal(led.zaznam.dlazdice.length, 0);
  const uspora = zkouska({ uspora: true });
  uspora.s.pristan(TELC);
  assert.deepEqual([...new Set(uspora.zaznam.dlazdice.map(d => d.uroven))], ['vyrez']);
  assert.equal(uspora.zaznam.druzice[0].bodu, 512);
  for (const z of [doma, venku, led, uspora]) z.s.zrus();
});

test('Barva místních ulic platí i za městem a při novém přistání se zapomene', () => {
  const z = zkouska(), kahira = [31.25, 30.06], vedle = [31.26, 30.06], teren = {};
  const kotva = () => z.s.stav.ladeni.slice(3), ulice = [.1384, .1589, .1329];
  z.s.pristan(kahira);
  const mesto = z.s.svet(kahira, { barvaUlic: ulice }, teren), pole = z.s.svet(vedle, { barvaUlic: null }, teren);
  for (const d of z.zaznam.dlazdice.slice()) z.doruc(d);
  for (let i = 0; i < 400; i++) z.krok(kahira, .05);
  const cil = kotvaUlic([1, 1, 1], ulice);
  kotva().forEach((v, i) => assert.ok(Math.abs(v - cil[i]) < .02, kotva() + ' / ' + cil));
  assert.ok(cil[1] < .97 && cil[0] > 1.08);
  assert.deepEqual(mesto.uniformy.kotvaSnimku.value.toArray().map(v => +v.toFixed(2)), kotva());
  for (let i = 0; i < 400; i++) z.krok(vedle, .05);
  kotva().forEach((v, i) => assert.ok(Math.abs(v - cil[i]) < .02, 'v polích ' + kotva()));
  assert.deepEqual(pole.uniformy.kotvaSnimku.value.toArray().map(v => +v.toFixed(2)), kotva());
  z.s.zrus();
  const jinde = zkouska();
  jinde.s.pristan(ULURU); jinde.s.svet(ULURU, {}, teren);
  for (const d of jinde.zaznam.dlazdice.slice()) jinde.doruc(d);
  for (let i = 0; i < 100; i++) jinde.krok(ULURU, .05);
  assert.deepEqual(jinde.s.stav.ladeni.slice(3), [1, 1, 1]);
  jinde.s.zrus();
});

test('Bez internetu, při zákazu a při úspoře dat neodejde žádný dotaz', () => {
  const zakaz = zkouska({ internet: () => false });
  zakaz.s.pristan(TELC);
  zakaz.krok(TELC);
  zakaz.s.chystej(TELC);
  assert.equal(zakaz.zaznam.vlaken, 0);
  const puvodni = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    for (const navigator of [{ onLine: false }, { onLine: true, connection: { saveData: true } }]) {
      Object.defineProperty(globalThis, 'navigator', { value: navigator, configurable: true });
      const z = zkouska();
      z.s.pristan(TELC);
      z.krok(TELC);
      assert.equal(z.zaznam.vlaken, 0);
    }
  } finally {
    if (puvodni) Object.defineProperty(globalThis, 'navigator', puvodni); else delete globalThis.navigator;
  }
  // Zákaz zapnutý až za letu zastaví další žádosti.
  let smi = true;
  const pozde = zkouska({ internet: () => smi });
  pozde.s.pristan(TELC);
  const pred = pozde.zaznam.dlazdice.length;
  smi = false;
  pozde.s.chystej([15.47, 49.1841]);
  assert.equal(pozde.zaznam.dlazdice.length, pred);
  // Ani dlaždice kolem hráče, který letí dál. Po návratu spojení se žádosti obnoví.
  const { uniformy } = pozde.s.svet(TELC), let_ = x => { pozde.p.x = x; for (let i = 0; i < 12; i++) pozde.krok(TELC, .5); };
  for (const d of pozde.zaznam.dlazdice) pozde.doruc(d);
  let_(0);
  assert.equal(uniformy.platnostOkoli.value.image.data.filter(v => v === 255).length, 36);
  let_(500);
  assert.equal(pozde.zaznam.dlazdice.length, pred);
  // Místo po dlaždicích za hráčem je prázdné, neukáže se v něm cizí kus země.
  assert.ok(uniformy.platnostOkoli.value.image.data.filter(v => !v).length >= 12);
  smi = true;
  let_(1100);
  assert.ok(pozde.zaznam.dlazdice.length > pred);
  pozde.s.zrus();
});

test('Výpadek nechá dnešní povrch jen v místě chybějící dlaždice', () => {
  const z = zkouska({ uspora: true });
  z.s.pristan(TELC);
  const { uniformy } = z.s.svet(TELC);
  z.zaznam.dlazdice.forEach((d, i) => z.doruc(d, i % 3 ? {} : { chyba: true }));
  z.krok(TELC);
  assert.equal(z.s.stav.chyb, 9);
  assert.equal(z.zaznam.kopii, 16);
  // Každá dlaždice má dvojici: jak silně je vidět a kolikrát je zvětšená.
  const sila = uniformy.platnostVyrezu.value.image.data.filter((_, i) => i % 2 === 0);
  assert.equal(sila.filter(v => v === 255).length, 16);
  assert.equal(sila.filter(v => v === 0).length, 48);
  assert.ok(z.zaznam.obrazy.every(o => o.zavreno === 1), 'dekódovaný obraz nesmí zůstat v paměti');
  // Selžou i oba družicové snímky. Hra se na ně znovu neptá v každém snímku.
  for (const d of [...z.zaznam.druzice]) z.dorucDruzici(d, { chyba: true });
  const dotazu = z.zaznam.druzice.length;
  for (let i = 0; i < 50; i++) z.krok(TELC);
  assert.equal(z.zaznam.druzice.length, dotazu);
  assert.deepEqual(uniformy.silaDruzice.value.toArray(), [0, 0]);
  assert.equal(z.s.stav.stav, 'hotovo');
  z.s.zrus();
});

test('Pozdní snímek se do rozběhnuté hry prolne a cizí odpověď se zahodí', () => {
  const z = zkouska({ uspora: true });
  z.s.pristan(TELC);
  const { uniformy } = z.s.svet(TELC);
  z.krok(TELC);
  assert.equal(uniformy.silaSnimku.value, 1);
  const [prvni] = z.zaznam.dlazdice;
  z.doruc(prvni);
  z.krok(TELC);
  // Těsně po příchodu je dlaždice ještě téměř průhledná.
  assert.ok(Math.max(...uniformy.platnostVyrezu.value.image.data) < 60);
  z.dorucDruzici(z.zaznam.druzice[0]);
  z.krok(TELC, .1);
  assert.ok(uniformy.silaDruzice.value.x > 0 && uniformy.silaDruzice.value.x < .5);
  for (let i = 0; i < 20; i++) z.krok(TELC, .1);
  assert.equal(uniformy.silaDruzice.value.x, 1);
  // Odpověď pro jiné místo skončí hned a její obraz se uvolní.
  z.doruc({ uroven: 'vyrez', x: prvni.x + 8, y: prvni.y });
  assert.equal(z.zaznam.obrazy.at(-1).zavreno, 1);
  z.dorucDruzici({ uroven: 'vnitrni', klic: '1,2,3,4' });
  assert.equal(z.zaznam.obrazy.at(-1).zavreno, 1);
  z.s.zrus();
});

test('Přechod do sousedního výřezu nesáhne na dlaždice pod hráčem', () => {
  const z = zkouska({ uspora: true });
  z.s.pristan(TELC);
  z.krok(TELC);
  const klic = d => d.x + ',' + d.y, doma = new Set(z.zaznam.dlazdice.map(klic));
  z.zaznam.dlazdice.splice(0).forEach(d => z.doruc(d));
  z.krok(TELC);
  const soused = doMapy(TELC, 1024, 0);
  z.s.chystej(soused);
  const nove = z.zaznam.dlazdice.splice(0);
  assert.ok(nove.length >= 5 && nove.length <= 10, 'pro sousedy přibyde ' + nove.length + ' dlaždic');
  assert.ok(nove.every(d => !doma.has(klic(d))));
  // V mozaice 8 × 8 nesmí nová dlaždice ležet na místě žádné z dlaždic pod hráčem.
  const misto = ([x, y]) => ((x % 8) + 8) % 8 + 8 * (((y % 8) + 8) % 8);
  const obsazeno = new Set([...doma].map(k => misto(k.split(',').map(Number))));
  assert.ok(nove.every(d => !obsazeno.has(misto([d.x, d.y]))));
  nove.forEach(d => z.doruc(d));
  z.krok(soused);
  // Zpátky se nic nestahuje znovu, dokud dlaždice v mozaice zůstaly.
  z.s.chystej(TELC);
  const znovu = z.zaznam.dlazdice.length;
  assert.ok(znovu <= 5, 'znovu se stahuje ' + znovu);
  z.s.zrus();
});

test('Meze sněhu jsou ve výškách hry a pod sněhem je barva okolní souše', () => {
  const z = zkouska();
  z.s.pristan(TELC);
  const { uniformy } = z.s.svet(TELC, { waterLevel: 500, oblast: { snih: 2600 } });
  assert.deepEqual(uniformy.mezeSnehu.value.toArray(), [dolniSnih(TELC[1]) - 500, 2100, -500]);
  assert.equal(uniformy.podSnehem.value.w, 0, 'bez snímku se nic nenahrazuje');
  z.zaznam.druzice.slice().forEach(d => z.dorucDruzici(d));
  assert.deepEqual(uniformy.podSnehem.value.toArray(), [.4, .4, .3, 1]);
  // Na souvislém ledu ani na moři žádná souš není, zůstane dnešní povrch.
  const led = zkouska();
  led.s.pristan(TELC);
  const { uniformy: u } = led.s.svet(TELC);
  led.zaznam.druzice.slice().forEach(d => led.dorucDruzici(d, { stred: null }));
  assert.equal(u.podSnehem.value.w, 0);
  z.s.zrus(); led.s.zrus();
});

test('Odstín pouště se opravuje jen v suchém podnebí', () => {
  const sila = podnebi => { const z = zkouska(); z.s.pristan(TELC); const v = z.s.svet(TELC, { oblast: { snih: 2600, podnebi } }).uniformy.suchaZem.value; z.s.zrus(); return v; };
  assert.equal(sila({ leden: 12, cervenec: 34, srazky: 20 }), 1);
  assert.equal(sila({ leden: -1, cervenec: 19, srazky: 530 }), 0);
  assert.equal(sila(undefined), 0);
  const polosucho = sila({ leden: 14, cervenec: 26, srazky: 560 });
  assert.ok(polosucho > 0 && polosucho < 1, polosucho);
});

test('Mimo suché kraje se kvůli odstínu pouště nečte žádný snímek navíc', () => {
  // Napodobí předzpracování: nechá větve podle toho, zda je SUCHY_KRAJ definovaný.
  const vetev = (kod, suchy) => {
    const plati = [true];
    return kod.split('\n').filter(r => {
      const m = r.trim().match(/^#(ifdef|ifndef|else|endif)\b\s*(\w*)/);
      if (!m) return plati.every(Boolean);
      if (m[1] === 'endif') plati.pop();
      else if (m[1] === 'else') plati.push(!plati.pop());
      else plati.push(m[2] === 'SUCHY_KRAJ' ? suchy === (m[1] === 'ifdef') : true);
      return false;
    }).join('\n');
  };
  const cteni = kod => kod.match(/textureLod\(/g).length;
  for (const kod of [kresba.cteniZeme + kresba.snimekZeme, kresba.cteniStaveb + kresba.snimekStaveb]) {
    const suchy = vetev(kod, true), vlhky = vetev(kod, false);
    for (const k of [suchy, vlhky]) assert.equal(k.match(/Snimek doKraje\(/g).length, 1);
    assert.ok(/suchaZem/.test(suchy) && !/suchaZem|stinPisku|hnedaZem/.test(vlhky));
    assert.ok(cteni(suchy) - cteni(vlhky) >= 3, `${cteni(suchy)} a ${cteni(vlhky)}`);
  }
});

test('Snímek se sněhem se při změně ročního období vymění a jiný zůstane', () => {
  let mraz = true;
  const z = zkouska({ zima: lat => { assert.equal(lat, QUEENSTOWN[1]); return mraz; } });
  z.s.pristan(QUEENSTOWN);
  const { uniformy: u } = z.s.svet(QUEENSTOWN), mez = dolniSnih(QUEENSTOWN[1]);
  const zimni = z.zaznam.druzice.splice(0);
  assert.deepEqual(zimni.map(d => d.leto), [false, false]);
  // Vnitřní snímek je bez sněhu, na vnějším zůstal.
  z.dorucDruzici(zimni[0], { leto: 0 });
  z.dorucDruzici(zimni[1], { leto: undefined });
  for (let i = 0; i < 20; i++) z.krok(QUEENSTOWN, .1);
  assert.equal(z.zaznam.druzice.length, 0, 'v zimě sníh do krajiny patří');
  assert.equal(u.mezeSnehu.value.x, mez);
  assert.deepEqual([z.s.vidim('druzice'), z.s.vidim('leto')], [true, false]);
  mraz = false;
  for (let i = 0; i < 20; i++) z.krok(QUEENSTOWN, .1);
  const letni = z.zaznam.druzice.splice(0);
  assert.deepEqual(letni.map(d => [d.uroven, d.leto]), [['vnejsi', true]]);
  assert.equal(letni[0].box, zimni[1].box);
  // Opožděná odpověď na zimní dotaz se už nepoužije.
  z.dorucDruzici(zimni[1]);
  assert.equal(z.zaznam.obrazy.at(-1).zavreno, 1);
  z.dorucDruzici(letni[0], { leto: .3 });
  z.krok(QUEENSTOWN, .1);
  assert.ok(u.mezeSnehu.value.x > 9000, 'na letním snímku je bílé jen to, co je bílé celý rok');
  assert.deepEqual([z.s.vidim('druzice'), z.s.vidim('leto')], [true, true]);
  for (let i = 0; i < 20; i++) z.krok(QUEENSTOWN, .1);
  assert.equal(z.zaznam.druzice.length, 0);
  // Zpátky v zimě se sníh na hory vrátí.
  mraz = true;
  for (let i = 0; i < 20; i++) z.krok(QUEENSTOWN, .1);
  const zpet = z.zaznam.druzice.splice(0);
  assert.deepEqual(zpet.map(d => [d.uroven, d.leto]), [['vnejsi', false]]);
  z.dorucDruzici(zpet[0], { leto: undefined });
  for (let i = 0; i < 20; i++) z.krok(QUEENSTOWN, .1);
  assert.equal(z.zaznam.druzice.length, 0);
  assert.equal(u.mezeSnehu.value.x, mez);
  z.s.zrus();
  // Když výměna selže, zůstane zimní snímek i dosavadní náhrada a hra se už neptá.
  mraz = true;
  const v = zkouska({ zima: () => mraz });
  v.s.pristan(QUEENSTOWN);
  const { uniformy: w } = v.s.svet(QUEENSTOWN);
  v.zaznam.druzice.splice(0).forEach(d => v.dorucDruzici(d));
  v.krok(QUEENSTOWN);
  mraz = false;
  v.krok(QUEENSTOWN);
  v.zaznam.druzice.splice(0).forEach(d => v.dorucDruzici(d, { chyba: true }));
  for (let i = 0; i < 20; i++) v.krok(QUEENSTOWN, .1);
  assert.equal(v.zaznam.druzice.length, 0);
  assert.equal(w.mezeSnehu.value.x, mez);
  assert.equal(w.silaDruzice.value.x, 1);
  v.s.zrus();
  // V poušti ani v tropech zimní sníh není, bílá je písek, sůl nebo laguna.
  mraz = true;
  const p = zkouska({ zima: () => mraz });
  p.s.pristan(ULURU);
  p.s.svet(ULURU);
  const poust = p.zaznam.druzice.splice(0);
  assert.deepEqual(poust.map(d => d.leto), [false, false]);
  poust.forEach(d => p.dorucDruzici(d));
  p.krok(ULURU);
  mraz = false;
  for (let i = 0; i < 20; i++) p.krok(ULURU, .1);
  assert.equal(p.zaznam.druzice.length, 0);
  p.s.zrus();
});

test('Při výpadku hra uvádí jen službu, ze které snímek opravdu je', () => {
  const z = zkouska();
  z.s.pristan(ULURU);
  z.s.svet(ULURU);
  z.zaznam.druzice.splice(0).forEach(d => z.dorucDruzici(d, { leto: 1 }));
  z.krok(ULURU);
  assert.deepEqual([z.s.vidim('druzice'), z.s.vidim('leto'), z.s.vidim('ortofoto')], [false, true, false]);
  z.s.zrus();
  // Díry ve velehorách doplnila druhá mozaika. Uvedou se obě, i v zimě.
  const h = zkouska({ zima: () => true });
  h.s.pristan(QUEENSTOWN);
  h.s.svet(QUEENSTOWN);
  const dotazy = h.zaznam.druzice.splice(0);
  assert.deepEqual(dotazy.map(d => [d.leto, d.zima]), [[false, true], [false, true]]);
  dotazy.forEach(d => h.dorucDruzici(d, { leto: undefined, diry: .2 }));
  h.krok(QUEENSTOWN);
  assert.deepEqual([h.s.vidim('druzice'), h.s.vidim('leto')], [true, true]);
  h.s.zrus();
});

test('Ukončení hry uvolní mozaiky, družici i vlákno', () => {
  const z = zkouska();
  z.s.pristan(TELC);
  const { uniformy, zrus } = z.s.svet(TELC);
  z.zaznam.dlazdice.slice().forEach(d => z.doruc(d));
  z.zaznam.druzice.slice().forEach(d => z.dorucDruzici(d));
  z.krok(TELC);
  const textury = new Set([uniformy.snimekVyrezu, uniformy.platnostVyrezu, uniformy.snimekOkoli, uniformy.platnostOkoli, uniformy.snimekDetailu, uniformy.platnostDetailu, uniformy.snimekVnitrni, uniformy.snimekVnejsi].map(u => u.value));
  assert.equal(textury.size, 8);
  let uvolneno = 0;
  for (const t of textury) { assert.ok(t instanceof T.Texture); t.addEventListener('dispose', () => uvolneno++); }
  zrus();
  z.s.zrus();
  assert.equal(uvolneno, 8);
  assert.equal(z.zaznam.ukonceno, 1);
  // Odpověď po ukončení už nemá kam přijít, její obraz se jen zavře.
  z.doruc({ uroven: 'vyrez', x: 1, y: 1 });
  assert.equal(z.zaznam.obrazy.at(-1).zavreno, 1);
});

test('Čistá zem ani barva ulic z jiného zdroje se k fotce na zemi nepřidá', () => {
  const cista = { body: new Uint8Array(4 * 64 * 64).fill(120), n: 64, krok: 24, dx: 0, dz: 0 }, ulice = [.1384, .1589, .1329], teren = {};
  // Telč má snímky od ČÚZK. První hodnota říká, od koho je výřez, podle kterého se svět připravil, druhá dlaždice na zemi.
  const zkus = (vyrezOd, dlazdiceOd = () => 'cz') => {
    const z = zkouska(); z.s.pristan(TELC);
    const s = z.s.svet(TELC, { barvaUlic: ulice, meta: { zdrojOrtofota: vyrezOd } }, teren, cista);
    const pred = s.uniformy.mistoCiste.value.z;
    z.zaznam.dlazdice.slice().forEach((d, i) => z.doruc(d, { zdroje: [dlazdiceOd(i)] }));
    for (let i = 0; i < 400; i++) z.krok(TELC, .05);
    const ven = { pred, sila: s.uniformy.mistoCiste.value.z, ulice: z.s.stav.ladeni.slice(3).some(v => v !== 1) };
    z.s.zrus();
    return ven;
  }, plna = 1 / (64 * 24);
  assert.deepEqual(zkus('cz'), { pred: plna, sila: plna, ulice: true }, 'Stejný zdroj');
  assert.deepEqual(zkus('esri'), { pred: plna, sila: 0, ulice: false }, 'Úřad nestihl poslat výřez');
  assert.deepEqual(zkus('esri', () => 'esri'), { pred: plna, sila: plna, ulice: true }, 'Úřad mlčí celý');
  assert.deepEqual(zkus('cz', i => i % 5 ? 'cz' : 'esri'), { pred: plna, sila: plna, ulice: true }, 'Pár dlaždic odjinud nevadí');
  assert.deepEqual(zkus('cz', i => i % 5 ? 'esri' : 'cz'), { pred: plna, sila: 0, ulice: false }, 'Skoro všechny dlaždice odjinud');
  assert.deepEqual(zkus(undefined), { pred: plna, sila: plna, ulice: true }, 'Zdroj výřezu neznáme');
});

test('Čistá zem platí jen v dílech krajiny, kde už stojí domy', () => {
  const z = zkouska(), teren = {}; z.s.pristan(TELC);
  const cista = () => ({ body: new Uint8Array(4 * 64 * 64).fill(120), n: 64, krok: 24, dx: 3, dz: -2 });
  const a = z.s.svet(TELC, {}, teren, cista()), b = z.s.svet(TELC, {}, teren, cista()), u = a.uniformy, bez = z.s.svet(TELC, {}, teren).uniformy;
  assert.deepEqual(u.mistoCiste.value.toArray(), [3, -2, 1 / (64 * 24), 24]);
  assert.equal(u.cistaZem.value.colorSpace, T.SRGBColorSpace);
  assert.ok(u.cistaZem.value.generateMipmaps && u.cistaZem.value.minFilter === T.LinearMipmapLinearFilter, 'Průměr okolí se čte z hrubších úrovní.');
  assert.equal(bez.mistoCiste.value.z, 0, 'Bez výřezu se nic nečistí.');
  // Stejný výpočet jako stojiDomy() v shaderu.
  const stoji = (uniformy, x, z) => { const [p, q] = [x, z].map(v => Math.floor(v / 256) + 5), i = p * 10 + q; return Math.min(p, q) < 0 || Math.max(p, q) > 9 ? 0 : uniformy.hotoveDily.value[i >> 2].getComponent(i & 3); };
  const zapnute = uniformy => { const ven = []; for (let x = -5; x < 5; x++) for (let k = -5; k < 5; k++) if (stoji(uniformy, x * 256 + 90, k * 256 + 200)) ven.push(x + ',' + k); return ven; };
  assert.deepEqual(zapnute(u), [], 'Na začátku žádný dům nestojí.');
  for (const klic of ['0,0', '-5,4', '4,-5', '-1,-2', '4,4']) a.dil(klic, true);
  assert.deepEqual(zapnute(u), ['-5,4', '-1,-2', '0,0', '4,-5', '4,4']);
  a.dil('4,4', false); a.dil('0,0', false);
  assert.deepEqual(zapnute(u), ['-5,4', '-1,-2', '4,-5']);
  assert.deepEqual(zapnute(b.uniformy), [], 'Druhý svět má vlastní díly.');
  let uvolneno = 0; u.cistaZem.value.addEventListener('dispose', () => uvolneno++);
  a.zrus(); assert.equal(uvolneno, 1);
});
