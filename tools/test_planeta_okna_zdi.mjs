import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../assets/vendor/three-187/three.module.js';
import { sum } from '../assets/planeta/povrchy.js';
import { fasada } from '../assets/planeta/fasada.js';
import { okno } from '../assets/planeta/okna.js';
import { doplnkyZdi, metryZdi } from '../assets/planeta/mistni-raz.js';
import { hladkyStin, okrajStinu } from '../assets/planeta/opar.js';
import { kodMiry, miraSten, miraVrcholu, miraZKodu } from '../assets/planeta/mira-sten.js';

const omez = (x, a, b) => Math.min(b, Math.max(a, x)), blizko = (a, b, e, zprava) => assert.ok(Math.abs(a - b) <= e, `${zprava || ''} ${a} není ${b} ± ${e}`);

// Pomocné funkce shaderu mají jen čísla a dvojice, proto je jde spočítat i tady.
const zdroj = (jmeno) => { const m = sum.match(new RegExp(`float ${jmeno}\\(([^)]*)\\)\\{([\\s\\S]*?)\\n?\\}\\n`)); assert.ok(m, 'chybí funkce ' + jmeno); return m; };
const skalar = jmeno => {
  const [, vstup, telo] = zdroj(jmeno);
  return new Function(...vstup.split(',').map(s => s.trim().split(' ')[1]), 'pas', telo.replace(/\bclamp\(/g, 'omez(').replace(/\b(min|max|sqrt)\(/g, 'Math.$1(').replace(/^/, `const omez=(x,a,b)=>Math.min(b,Math.max(a,x));
    const smoothstep=(a,b,x)=>{const t=omez((x-a)/(b-a),0,1);return t*t*(3-2*t);};`));
};
const pas = skalar('pas'), nad = skalar('nad'), ostre = skalar('ostre'), klenuti = skalar('klenuti');
const stinPasu = (od, do_, v, s, p) => skalar('stinPasu')(od, do_, v, s, p, pas);
// Dvojice v pulsy() počítá obě krajní meze pixelu zvlášť.
const pulsy = (mez, x, p) => { const f = k => Math.floor(k) * (1 - mez) + Math.max(k - Math.floor(k) - mez, 0); return omez((f(x + .5 * p) - f(x - .5 * p)) / p, 0, 1); };

test('Vyhlazený pás kryje přesně svou část pixelu a z dálky si zachová průměr', () => {
  blizko(pas(.2, .4, .3, .001), 1, 1e-9);
  blizko(pas(.2, .4, .1, .001), 0, 1e-9);
  blizko(pas(.2, .4, .2, .01), .5, 1e-9, 'hrana uprostřed pixelu');
  blizko(nad(.5, .7, .01), 1, 1e-9); blizko(nad(.5, .3, .01), 0, 1e-9); blizko(nad(.5, .5, .01), .5, 1e-9);
  for (const p of [.01, .13, .6]) { let s = 0; for (let i = 0; i < 4000; i++) s += pas(.35, .47, -1 + i / 1000 * .75, p) * .75 / 1000; blizko(s, .12, .002, 'plocha pásu při pixelu ' + p); }
  // Opakované proužky: průměr je stejný pro každou velikost pixelu a ostrý vzorek odpovídá step().
  const [, , telo] = zdroj('pulsy');
  assert.match(telo, /floor\(k\)\*\(1\.-mez\)\+max\(fract\(k\)-mez,0\.\)/);
  for (const mez of [.36, .7, .86]) for (const p of [.001, .2, .9, 3.3]) { let s = 0; for (let i = 0; i < 2000; i++) s += pulsy(mez, 5 + i / 2000, p) / 2000; blizko(s, 1 - mez, .003, `proužky ${mez} při pixelu ${p}`); }
  blizko(pulsy(.7, 3.9, 1e-4), 1, 1e-9); blizko(pulsy(.7, 3.4, 1e-4), 0, 1e-9);
  blizko(ostre(.1), 1, 1e-9); blizko(ostre(1), 0, 1e-9);
});

test('Stín římsy leží na straně odvrácené od slunce a končí podle jeho výšky', () => {
  // Slunce nad zdí: stín pod pásem, dlouhý podle posunu. Světlo zdola ho hodí nahoru.
  blizko(stinPasu(.5, .6, .45, .1, .001), 1, 1e-9); blizko(stinPasu(.5, .6, .35, .1, .001), 0, 1e-9); blizko(stinPasu(.5, .6, .65, .1, .001), 0, 1e-9);
  blizko(stinPasu(.5, .6, .65, -.1, .001), 1, 1e-9); blizko(stinPasu(.5, .6, .45, -.1, .001), 0, 1e-9);
  // Oblouk okna: uprostřed nejvýš, u kraje klesne o celou výšku klenby, rovné okno nemá žádný.
  blizko(klenuti(0, .2, .1), 0, 1e-9); blizko(klenuti(.2, .2, .1), .1, 1e-9); blizko(klenuti(.12, .2, .1), .02, 1e-9); blizko(klenuti(.2, .2, 0), 0, 1e-9);
});

test('Rozměr pole a patra vyjde z trojúhelníku zdi přesně, ať stojí kterýmkoli směrem', () => {
  for (const kod of [1, 40, 128, 255]) assert.equal(kodMiry(miraZKodu(kod)), kod);
  assert.equal(kodMiry(0), 0); assert.equal(kodMiry(Infinity), 0); assert.equal(kodMiry(NaN), 0); assert.equal(kodMiry(.1), 1); assert.equal(kodMiry(80), 255);
  for (const uhel of [0, .4, 1.57, 2.9, 4.4]) for (const [pole, patro] of [[3.1, 3.4], [1.25, 2.7], [7.6, 4.8]]) for (const smer of [1, -1]) {
    // Zeď o pěti polích a třech patrech daleko od středu výřezu.
    const L = 5 * pole, V = 3 * patro, dx = Math.cos(uhel), dz = Math.sin(uhel), rohy = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], pozice = [], uv = [];
    for (const [a, b] of rohy) { pozice.push(731 + a * L * dx, 212 + b * V, -640 + a * L * dz); uv.push(512 * 12 + (smer > 0 ? 5 * a : 5 - 5 * a), 520 + 3 * b); }
    const m = miraSten(Float32Array.from(pozice), Float32Array.from(uv), new Uint8Array(6).fill(12));
    for (let k = 0; k < 6; k++) { assert.equal(m[4 * k], 12); blizko(miraZKodu(m[4 * k + 1]) / pole, 1, .008, 'pole'); blizko(miraZKodu(m[4 * k + 2]) / patro, 1, .008, 'patro'); assert.equal(m[4 * k + 3], 0); }
  }
});

test('Střecha, chodník, vodorovná plocha ani bod bez plochy rozměr zdi nedostanou', () => {
  const zed = [[0, 0, 0], [6, 0, 0], [6, 3, 0]], strecha = [[0, 3, 0], [6, 3, 0], [6, 5, 4]], deska = [[0, 0, 0], [6, 0, 0], [6, 0, 5]], nic = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];
  const uv = [[0, 0], [2, 0], [2, 1]], sikma = [[-101, 0], [-103, 1], [-102, 5]];
  const m = miraSten(Float32Array.from([zed, strecha, deska, nic].flat(2)), Float32Array.from([uv, sikma, uv, uv].flat(2)), Uint8Array.from({ length: 12 }, (_, i) => i));
  assert.ok(m[1] > 0 && m[2] > 0);
  for (let k = 3; k < 12; k++) assert.deepEqual([...m.slice(4 * k, 4 * k + 4)], [k, 0, 0, 0]);
  // Kód nula znamená běžný rozměr, ne nulovou šířku pole.
  assert.match(miraVrcholu, /mix\(vec2\(3\.2\),.*step\(vec2\(\.5\),poradi\.yz\)\)/);
  // Zblízka by rozdíl sousedních pixelů roztřásl hrany oken.
  assert.match(metryZdi, /float metrPole=clamp\(miraZdi\.x,\.9,9\.\), metrPatra=clamp\(miraZdi\.y,2\.,9\.\);/);
  assert.ok(!/metr(Pole|Patra)=(?!clamp\(miraZdi)/.test(fasada));
});

test('Věci před zdí se počítají před okny a okno nesahá na barvu zdi', () => {
  // Mezivýsledky klimatizací a cedulí by jinak zdržovaly výpočet skla i na domech, kde žádné nejsou.
  const veci = fasada.indexOf('vec4 pred=vec4(0.,0.,0.,1.);'), okna = fasada.indexOf('if (sOknem && !roleta && pred.a>.004)'), slozeni = fasada.indexOf('zed=zed*pred.a+pred.rgb;');
  assert.ok(veci > 0 && veci < okna && okna < slozeni, [veci, okna, slozeni].join());
  assert.ok(!/\bzed\b|mapaLesku/.test(doplnkyZdi), 'věci před zdí skládají jen vlastní barvu a krytí');
  assert.ok(!/totalEmissiveRadiance/.test(okno), 'okno vrací své světlo zvlášť');
  for (const [text, jmeno] of [[fasada, 'zeď'], [okno, 'okno'], [doplnkyZdi, 'doplňky']]) for (const [a, b] of ['()', '{}', '[]']) assert.equal(text.split(a).length, text.split(b).length, jmeno + ' ' + a + b);
  assert.equal(fasada.split('Místní lomový kámen').length, 2, 'kámen se na zeď klade jednou');
});

test('Okraj stínu je hladký, bez náhodného zrna, a váhy dají plný stín i plné světlo', () => {
  const kusy = { ShaderChunk: { shadowmap_pars_fragment: T.ShaderChunk.shadowmap_pars_fragment } };
  okrajStinu(kusy);
  const kod = kusy.ShaderChunk.shadowmap_pars_fragment, od = kod.indexOf('float getShadow( sampler2DShadow'), pcf = kod.slice(od, kod.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', od));
  assert.ok(pcf.includes(hladkyStin), 'nová verze knihovny má jiný zápis, náhrada se nepovedla');
  assert.ok(!/interleavedGradientNoise|vogelDiskSample/.test(pcf));
  // Stejný výpočet v jedné ose: hrana stínu přechází plynule a šířka přechodu je pět vzorků.
  const os = x => { const m = x + .5, b = Math.floor(m), s = m - b, w = [4 - 3 * s, 7, 1 + 3 * s], k = [(3 - 2 * s) / w[0] - 2, (3 + s) / w[1], s / w[2] + 2]; return k.map((o, i) => [w[i] / 12, b - .5 + o]); };
  const vzorek = x => { const m = x - .5, i = Math.floor(m), f = m - i, h = j => j >= 0 ? 1 : 0; return h(i) * (1 - f) + h(i + 1) * f; };
  const stin = x => os(x).reduce((q, [w, u]) => q + w * vzorek(u), 0);
  let minule = 0;
  for (let x = -4; x <= 4; x += .01) { blizko(os(x).reduce((q, [w]) => q + w, 0), 1, 1e-9, 'součet vah'); const s = stin(x); assert.ok(s >= minule - 1e-9 && s - minule < .006, `skok ${s - minule} v ${x}`); minule = s; }
  assert.equal(stin(-3.01), 0); blizko(stin(3.01), 1, 1e-9); blizko(stin(0), .5, .02);
  const zapis = hladkyStin.replace(/\s+/g, '');
  for (const kus of ['roh=floor(mista),s=mista-roh;', 'roh=(roh-.5)*texelSize;', 'vahaX=vec3(4.-3.*s.x,7.,1.+3.*s.x),vahaY=vec3(4.-3.*s.y,7.,1.+3.*s.y);',
    'kdeX=(vec3(3.-2.*s.x,3.+s.x,s.x)/vahaX+vec3(-2.,0.,2.))*texelSize.x+roh.x;', 'kdeY=(vec3(3.-2.*s.y,3.+s.y,s.y)/vahaY+vec3(-2.,0.,2.))*texelSize.y+roh.y;',
    ...['x', 'y', 'z'].map(o => `vahaX.${o}*texture(shadowMap,vec3(kdeX.${o},kdeY[j],shadowCoord.z))`), 'shadow/=144.;']) assert.ok(zapis.includes(kus), kus);
});
