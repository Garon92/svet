// Balkony kreslené materiálem stěny: které domy je mají, jak se dělí mezi byty a co nese kód zdi.
import { test } from 'node:test';
import fs from 'node:fs';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { miraSten, miraVrcholu } from '../assets/planeta/mira-sten.js';
import { fasada } from '../assets/planeta/fasada.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { kodBalkonu, zacatekBalkonu, otvorBalkonu, predekBalkonu, dalkaBalkonu, HLOUBKA, DESKA, PARAPET } from '../assets/planeta/balkony.js';
import { ZEME, KRAJE, balkonyDomu, balkonySteny, plnyParapet } from '../assets/planeta/balkony-zeme.js';

const dum = (b = {}) => ({ arch:typ.bytovy, id:1, styl:.4, vyska:18, ...b });
const podil = (stat, b = {}, patra = 6, region = 'stredomori') => { let n = 0; for (let i = 0; i < 400; i++) if (balkonyDomu(dum({ id:i, styl:i / 400, ...b }), { stat, region }, patra)) n++; return n / 400; };

test('Kód balkonu se vejde do bajtu a každá vlastnost v něm má své místo', () => {
  const videne = new Set();
  for (let druh = 0; druh < 4; druh++) for (let poli = 2; poli <= 5; poli++) for (const vcelku of [false, true]) for (const plny of [false, true]) for (const posun of [false, true]) {
    const k = kodBalkonu({ druh, poli, vcelku, plny, posun });
    assert.ok(k > 0 && k < 256 && Number.isInteger(k)); videne.add(k);
    // Stejné rozložení čte materiál.
    assert.equal((k & 7) - 1, druh); assert.equal(2 + (k >> 3 & 3), poli); assert.equal(!!(k & 32), vcelku); assert.equal(!!(k & 64), plny); assert.equal(!!(k & 128), posun);
  }
  assert.equal(videne.size, 128);
  assert.equal(kodBalkonu(null), 0); assert.equal(kodBalkonu(undefined), 0);
  for (const cast of ['(kodBalkonu&7)-1', '2+((kodBalkonu>>3)&3)', '(kodBalkonu&32)!=0', '(kodBalkonu&64)!=0', '(kodBalkonu&128)!=0']) assert.ok(otvorBalkonu.includes(cast), cast);
});

test('Průběžný balkon se rozdělí mezi byty beze zbytku', () => {
  for (let poli = 1; poli <= 60; poli++) for (const byt of [7, 9, 11]) {
    const q = balkonySteny({ vcelku:true, druh:0, byt, plny:false }, { poli, delka:poli * 3.1, ulicni:true });
    if (poli * 3.1 < 3.2) { assert.equal(q, null); continue; }
    assert.ok(q.poli >= 2 && q.poli <= 5, `${poli} polí po ${q.poli}`);
    assert.equal((poli + (q.posun ? 1 : 0)) % q.poli, 0, `${poli} polí po ${q.poli}`);
    for (let nahoda = 0; nahoda < 193; nahoda++) {
      const od = zacatekBalkonu(q, nahoda);
      // Zeď začíná i končí na hranici bytu. Užší první byt pozná materiál podle násobku osmi.
      assert.ok(od >= 0 && od <= 193 && Number.isInteger(od));
      assert.equal((od + poli) % q.poli, 0);
      const byt = Math.floor(od / q.poli);
      if (q.posun) { assert.equal(od % q.poli, 1 % q.poli); assert.equal(byt % 8, 0); } else assert.equal(od % q.poli, 0);
    }
  }
  // Různé domy nezačínají všechny stejným oknem.
  const q = { vcelku:true, poli:5, posun:true };
  assert.ok(new Set(Array.from({ length:193 }, (_, i) => zacatekBalkonu(q, i))).size >= 4);
  // Samostatné balkony pořadí polí nemění, okna zůstanou, kde byla.
  assert.equal(zacatekBalkonu({ vcelku:false, poli:3 }, 77), 77);
});

test('Balkony míří do ulice a na opačnou stranu, ne na boky, do světlíku ani na úzký sloupek zdi', () => {
  const b = { vcelku:true, druh:0, byt:8, plny:false }, zed = { poli:6, delka:18, ulicni:false, podelCela:false, dvur:false };
  assert.equal(balkonySteny(b, zed), null);
  assert.ok(balkonySteny(b, { ...zed, ulicni:true })); assert.ok(balkonySteny(b, { ...zed, podelCela:true }));
  assert.equal(balkonySteny(b, { ...zed, dvur:true, poli:2, delka:6 }), null);
  assert.ok(balkonySteny(b, { ...zed, dvur:true }));
  assert.equal(balkonySteny({ ...b, vcelku:false }, { ...zed, dvur:true }), null);
  assert.equal(balkonySteny(b, { ...zed, ulicni:true, poli:1, delka:2.4 }), null);
  assert.equal(balkonySteny({ ...b, vcelku:false }, { ...zed, ulicni:true, poli:1, delka:3.4 }), null);
  assert.equal(balkonySteny(null, { ...zed, ulicni:true }), null);
});

test('Podíl domů s balkony odpovídá zemi a stejný dům dostane vždycky totéž', () => {
  assert.ok(podil('GRC') > .84 && podil('GRC', { arch:typ.okenice }) > .84, 'Atény');
  assert.ok(podil('USA') < .34 && podil('USA', { arch:typ.cihla }) < .08, 'New York');
  assert.ok(podil('ITA', { arch:typ.okenice }) < .35 && podil('ITA', { arch:typ.letovisko }) > .75, 'staré domy v Římě a činžáky na předměstí');
  assert.ok(podil('KOR', {}, 12, 'vychod') > .8);
  assert.ok(podil('KOR', { prodejna:true }, 5, 'vychod') < .55, 'dům s obchody v Soulu');
  let skel = 0, pruchozich = 0, n = 0;
  for (let i = 0; i < 400; i++) { const b = balkonyDomu(dum({ id:i }), { stat:'KOR', region:'vychod' }, 12); if (!b) continue; n++; skel += b.druh === 1; pruchozich += b.vcelku; }
  assert.ok(skel / n > .85 && pruchozich / n > .82, 'v Koreji zasklené a průběžné');
  for (let i = 0; i < 40; i++) assert.deepEqual(balkonyDomu(dum({ id:i }), { stat:'EGY', region:'suche' }, 7), balkonyDomu(dum({ id:i }), { stat:'EGY', region:'suche' }, 7));
  // Vyrovnané sekce jednoho paneláku mají balkony stejné.
  assert.deepEqual(balkonyDomu(dum({ id:1, stylSekce:.31 }), { stat:'RUS', region:'stred' }, 9), balkonyDomu(dum({ id:2, stylSekce:.31 }), { stat:'RUS', region:'stred' }, 9));
});

test('Rodinný dům, chrám, škola, památka ani stavba se známou zdí kreslené balkony nemají', () => {
  const kde = { stat:'GRC', region:'stredomori' };
  for (let i = 0; i < 200; i++) {
    assert.equal(balkonyDomu(dum({ id:i }), kde, 2), null);
    for (const arch of [typ.chram, typ.skola, typ.hala, typ.sklo, typ.kancelare, typ.ustav, typ.palac, typ.hlineny, typ.statek, typ.vila]) assert.equal(balkonyDomu(dum({ id:i, arch }), kde, 6), null);
    for (const v of [{ pamatka:true }, { zed:42 }, { clanek:true }, { hrazdeni:true }, { hrad:true }, { obchodniDum:true }]) assert.equal(balkonyDomu(dum({ id:i, ...v }), kde, 6), null);
  }
});

test('Tabulka zemí má platné kódy a smysluplné podíly', () => {
  const staty = new Set(JSON.parse(fs.readFileSync(new URL('../data/staty_hruby.json', import.meta.url), 'utf8')).features.map(f => f.properties.id));
  const jine = { PSE:'PSX' };
  for (const [stat, p] of [...Object.entries(ZEME), ...Object.entries(KRAJE)]) {
    if (stat === stat.toUpperCase()) assert.ok(staty.has(stat) || staty.has(jine[stat]) || ['HKG', 'MAC', 'SGP', 'MLT', 'BHR', 'LIE'].includes(stat), 'neznámá země ' + stat);
    assert.equal(p.length, 5); assert.ok(p.every(v => Number.isInteger(v) && v >= 0 && v <= 100), stat); assert.ok(p[2] + p[3] + p[4] <= 100, stat);
  }
  // Atlas zná Palestinu pod jiným kódem.
  assert.deepEqual(ZEME.PSX, ZEME.PSE);
  for (const [stat, p] of Object.entries(plnyParapet)) assert.ok(/^[A-Z]{3}$/.test(stat) && p > 0 && p < 1);
});

const rovina = () => 6, data = { origin:[23.73, 37.99], meta:{} }, recko = { ...oblast([23.73, 37.99], 'online'), stat:'GRC' };
const obrys = (x, z, l, w) => [[x, z], [x + l, z], [x + l, z + w], [x, z + w]];
const mesto = okoliDomu(Array.from({ length:196 }, (_, i) => ({ p:obrys(i % 14 * 24 - 115, Math.floor(i / 14) * 22 - 114, 20, 16), levels:6 })));
const postav = (d, detail) => {
  const body = [], useky = [], pole = []; let kod = 0;
  postavDomy([d], [{ x:-3, z:-8, dx:25, dz:0, len:25, w:5 }], recko, detail, (x, y, z, c, u = -1, v = 0) => body.push({ x, y, z, u, v, kod, c:c.getHex() }), hex => new Color(hex), rovina,
    { strecha:() => -Infinity, uCesty:(x, z) => z < 0, typ:() => 50, balkon:k => { if (k) { assert.equal(kod, 0); useky.push(k); } else assert.ok(kod > 0); kod = k; }, pole:k => pole.push(k) });
  assert.equal(kod, 0, 'otevřený úsek');
  return { body, useky, pole };
};
const domy = Array.from({ length:60 }, (_, i) => modelDomu({ p:obrys(0, 0, 18, 12), id:'d' + i, h:19, typ:'apartments' }, data, recko, rovina, mesto));

test('Zblízka i z dálky mají balkony tytéž stěny a zeď mezi nimi začíná na hranici bytu', () => {
  let s = 0;
  for (const d of domy) {
    const blizko = postav(d, true), daleko = postav(d, false);
    assert.deepEqual(blizko.useky, daleko.useky);
    if (!daleko.useky.length) continue; s++;
    // Uliční průčelí a zadní strana, boky ne. Okna v přízemí jsou zblízka o kousek zapuštěná.
    assert.equal(daleko.useky.length, 2);
    for (const { body } of [blizko, daleko]) {
      const zdi = body.filter(b => b.kod && b.u >= 0), u = zdi.map(b => b.u % 512), kod = zdi[0].kod;
      assert.ok([['z', 12], ['x', 18]].some(([o, l]) => zdi.every(b => Math.min(Math.abs(b[o]), Math.abs(b[o] - l)) < .2)), 'balkony na dvou sousedních zdech');
      if (!(kod & 32)) continue;
      const poli = 2 + (kod >> 3 & 3); let od = Infinity, do_ = -Infinity; for (const v of u) if (v < 468) { od = Math.min(od, v); do_ = Math.max(do_, v); }
      assert.ok(Math.abs(do_ / poli - Math.round(do_ / poli)) < 1e-6, `konec ${do_} po ${poli}`);
      assert.equal(Math.round(od) % poli, kod & 128 ? 1 : 0);
    }
  }
  assert.ok(s > 45, 'domů s balkony ' + s);
});

test('Nad přízemím nevisí před balkony ostění, parapety ani druhý balkon', () => {
  let s = 0;
  for (const d of domy) {
    const { body, useky } = postav(d, true); if (!useky.length) continue; s++;
    const krok = (d.y - 6) / 6;
    // Doplňky mají u pod nulou. Před průčelím nad prvním patrem smí zůstat jen svod a římsa pod střechou.
    const pred = body.filter(b => b.u < 0 && b.u > -100 && b.z < -.25 && b.y > 6 + krok * 1.35 && b.y < d.y - .5);
    assert.equal(pred.length, 0, `dům ${d.id}: ${pred.length} bodů před balkony, první ve výšce ${pred[0]?.y}`);
    const osteni = body.filter(b => b.kod && b.u >= 0 && b.z > .02 && b.z < .4 && b.y > 6 + krok * 1.2);
    assert.equal(osteni.length, 0, 'zapuštěné okno v rovině průčelí');
  }
  assert.ok(s > 45);
});

test('Společná barva domů zůstane nedotčená, i když je činžák bledší', () => {
  const barvy = new Map(), barva = hex => { if (!barvy.has(hex)) barvy.set(hex, new Color(hex)); return barvy.get(hex); };
  postavDomy(domy.slice(0, 20), [], recko, false, () => {}, barva, rovina, { strecha:() => -Infinity });
  for (const [hex, c] of barvy) assert.equal(c.getHex(), new Color(hex).getHex(), 'změněná sdílená barva ' + hex.toString(16));

  // Tentýž dům v kraji bez balkonů má omítku sytější, s balkony je blíž ke krémové.
  const krem = new Color(0xe9e5da), sytost = stat => { const odstiny = []; postavDomy(domy.slice(0, 20).map(d => ({ ...d })), [], { ...recko, stat }, false, (x, y, z, c, u = -1) => { if (u >= 0) odstiny.push(c); }, hex => new Color(hex), rovina, { strecha:() => -Infinity });
    return odstiny.reduce((s, c) => s + Math.abs(c.r - krem.r) + Math.abs(c.g - krem.g) + Math.abs(c.b - krem.b), 0) / odstiny.length; };
  const [s_balkony, bez] = [sytost('GRC'), sytost('YEM')];
  assert.ok(s_balkony < bez - .03, `${s_balkony.toFixed(3)} proti ${bez.toFixed(3)}`);
});

test('Kód zdi projde do sítě a ostatní trojúhelníky zůstanou bez balkonů', () => {
  const zed = [[0, 0, 0], [6, 0, 0], [6, 3, 0]], uv = [[0, 0], [2, 0], [2, 1]];
  const m = miraSten(Float32Array.from([zed, zed, zed].flat(2)), Float32Array.from([uv, uv, uv].flat(2)), new Uint8Array(9), [[3, 6, 201]]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => m[4 * i + 3]), [0, 0, 0, 201, 201, 201, 0, 0, 0]);
  assert.match(miraVrcholu, /miraZdi=vec3\(.*,poradi\.w\);/);
});

test('Materiál hledá zásah paprsku před okny a předek balkonu kreslí až po nich', () => {
  const i = [otvorBalkonu, 'vec2 modul=vec2(poleX,cisloPatra);', dalkaBalkonu, 'zarPredB=totalEmissiveRadiance', 'if (sOknem && !roleta && pred.a>.004)', 'zed=zed*pred.a+pred.rgb;', predekBalkonu].map(s => fasada.indexOf(s));
  assert.ok(i.every((v, k) => v > 0 && (!k || v > i[k - 1])), i.join());
  // Derivace posunutých souřadnic by na hranách balkonu skákaly.
  const po = fasada.slice(i[1]);
  assert.ok(!/dFd[xy]\((poleX|cisloPatra|modul|klic|uvOkna)\)|fwidth\((poleX|cisloPatra|modul)\)/.test(po.slice(0, po.indexOf('patro.x < -100.'))));
  for (const v of [HLOUBKA, DESKA, PARAPET]) assert.ok((otvorBalkonu + predekBalkonu).includes(v.toFixed(3)));
  assert.ok(HLOUBKA > .8 && HLOUBKA < 1.6 && PARAPET > .9 && PARAPET < 1.2);
});
