// node --test tools/test_planeta_letni.mjs
// Letní mozaika: zastoupí družicový snímek při výpadku a nahradí zimní sníh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sZalohou, slad, podilSnehu, doplnLeto, podilDer, doplnDiry, STUPNE, MERCATOR } from '../assets/planeta/letni-mozaika.js';

const S = 64, BILA = [246, 248, 250], ZEM = [120, 96, 70], LOUKA = [70, 96, 52], MORE = [30, 40, 58];
// Čtvercový snímek, barvu bodu určí funkce. Bez barvy je v něm díra.
const obraz = barva => {
  const o = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < S * S; i++) { const b = barva(i % S, Math.floor(i / S)); if (b) o.set([...b, 255], 4 * i); }
  return o;
};
const bod = (o, x, y) => [...o.subarray(4 * (y * S + x), 4 * (y * S + x) + 4)];
// Země s pruhy polí, na obou snímcích stejná.
const pole = y => y >> 3 & 1 ? ZEM : [150, 126, 90];
const kruh = (r, uvnitr) => obraz((x, y) => Math.hypot(x - 32, y - 32) < r ? uvnitr : pole(y));
const blizko = (a, b, d = 3) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= d);

test('Záložní služba se ptá jen při chybě nebo dlouhém tichu, a to jednou', async () => {
  const ceka = (ms, v) => new Promise((ano, ne) => setTimeout(() => v instanceof Error ? ne(v) : ano(v), ms));
  let dotazu = 0;
  const zaloha = (ms, v) => () => { dotazu++; return ceka(ms, v); };
  assert.equal(await sZalohou(ceka(5, 'hlavní'), zaloha(1, 'záložní'), 60, 90), 'hlavní');
  await ceka(80);
  assert.equal(dotazu, 0, 'rychlá odpověď zálohu nepotřebuje');
  const od = performance.now();
  assert.equal(await sZalohou(ceka(1, new Error('503')), zaloha(1, 'záložní'), 5000, 9000), 'záložní');
  assert.ok(performance.now() - od < 500, 'po chybě se na lhůtu nečeká');
  assert.equal(await sZalohou(new Promise(() => {}), zaloha(1, 'záložní'), 20, 40), 'záložní');
  // Ostřejší snímek má přednost do konce lhůty, i když už záložní čeká.
  assert.equal(await sZalohou(ceka(60, 'hlavní'), zaloha(1, 'záložní'), 10, 400), 'hlavní');
  assert.equal(await sZalohou(ceka(300, 'hlavní'), zaloha(1, 'záložní'), 10, 60), 'záložní');
  // Po lhůtě platí, co dorazí dřív.
  assert.equal(await sZalohou(ceka(60, 'hlavní'), zaloha(400, 'záložní'), 10, 30), 'hlavní');
  dotazu = 0;
  await assert.rejects(sZalohou(ceka(30, new Error('503')), zaloha(40, new Error('429')), 10, 50));
  assert.equal(dotazu, 1, 'chyba po lhůtě nepošle druhý dotaz');
});

test('Obě služby dostanou tentýž čtverec ve stejné soustavě', () => {
  const [m, s] = [MERCATOR, STUPNE].map(u => new URL(u));
  assert.deepEqual([m, s].map(u => u.searchParams.get('crs')), ['EPSG:3857', 'EPSG:4326']);
  // Novější ročníky mají licenci jen pro nekomerční užití, tento CC BY 4.0.
  assert.deepEqual([m, s].map(u => u.searchParams.get('layers')), ['s2cloudless_3857', 's2cloudless']);
  assert.ok([m, s].every(u => u.protocol === 'https:' && u.searchParams.get('version') === '1.3.0'));
});

test('Sladění sundá modrý závoj z tmavých míst a bílou nechá', () => {
  const o = obraz(x => x < 20 ? [36, 46, 45] : x < 40 ? [250, 250, 248] : x < 60 ? [185, 145, 106] : null);
  slad(o);
  assert.ok(blizko(bod(o, 4, 4), [45, 49, 37], 1), 'tmavý les ' + bod(o, 4, 4));
  assert.deepEqual(bod(o, 30, 4), [250, 250, 248, 255]);
  // Teplá zem zůstane teplá.
  const [r, , b] = bod(o, 50, 4);
  assert.ok(r - b > 70);
  assert.deepEqual(bod(o, 62, 4), [0, 0, 0, 0], 'díra se nevybarví');
});

test('Sníh se počítá i ve stínu, díra v moři, střechy a písek ne', () => {
  assert.equal(podilSnehu(obraz((x, y) => y < 16 ? BILA : y < 32 ? [109, 128, 165] : ZEM), S), .5);
  assert.equal(podilSnehu(obraz((x, y) => y < 32 ? null : MORE), S), 0);
  assert.equal(podilSnehu(obraz((x, y) => y < 32 ? [168, 96, 72] : [236, 214, 176]), S), 0);
});

test('Skvrnu sněhu nahradí letní barva s plynulým okrajem', () => {
  const zima = kruh(8, BILA);
  const podil = doplnLeto(zima, kruh(12, LOUKA), S);
  assert.ok(podil > .02 && podil < .1, 'podíl ' + podil);
  assert.ok(blizko(bod(zima, 32, 32), LOUKA), 'střed ' + bod(zima, 32, 32));
  assert.deepEqual(bod(zima, 4, 4), [...pole(4), 255], 'mimo sníh se snímek nemění');
  assert.equal(podilSnehu(zima, S), 0);
  // Od středu k okraji žádný skok. Ostrý okraj by na hoře udělal obrys.
  const siroka = kruh(8, BILA);
  doplnLeto(siroka, kruh(26, LOUKA), S);
  const rada = [...Array(S)].map((_, x) => bod(siroka, x, 34)[0]), rozdil = rada[4] - rada[32];
  const skok = Math.max(...rada.slice(1).map((v, x) => Math.abs(v - rada[x])));
  assert.ok(rozdil > 30 && skok < .16 * rozdil, `největší skok ${skok} z ${rozdil}`);
  // Ani jediné políčko nezůstane světlejší.
  const policka = b => obraz((x, y) => ['7,7', '2,12', '12,3'].includes((x >> 2) + ',' + (y >> 2)) ? b : pole(y)), male = policka(BILA);
  assert.ok(doplnLeto(male, policka(LOUKA), S) > 0);
  for (const [x, y] of [[30, 30], [10, 50], [50, 14]]) assert.ok(blizko(bod(male, x, y), LOUKA, 6), 'malá skvrna ' + bod(male, x, y));
});

test('Bílé střechy města nejsou sníh a snímek kvůli nim nezměkne', () => {
  const strechy = b => obraz((x, y) => (x >> 2) % 4 === 1 && (y >> 2) % 4 === 1 ? b : pole(y));
  const mesto = strechy([214, 212, 206]), puvodni = mesto.slice();
  assert.ok(podilSnehu(mesto, S) > .05);
  // Měkčí letní snímek má střechy o čtvrtinu tmavší.
  assert.equal(doplnLeto(mesto, strechy([156, 153, 146]), S), 0);
  assert.deepEqual(mesto, puvodni);
  // Pár tmavších míst je stavba nebo parkoviště, ne roztátý sníh.
  const jedna = obraz((x, y) => x >> 2 === 5 && y >> 2 === 5 ? BILA : pole(y)), pred = jedna.slice();
  assert.equal(doplnLeto(jedna, obraz((x, y) => pole(y)), S), undefined);
  assert.deepEqual(jedna, pred);
});

test('Doplněné místo má odstín okolí, i když je letní snímek v oparu', () => {
  const opar = o => o.map((v, i) => i % 4 === 3 ? v : v * [.8, .9, .7][i % 4] + [20, 25, 50][i % 4]);
  const zima = kruh(8, BILA);
  assert.ok(doplnLeto(zima, opar(kruh(12, LOUKA)), S) > 0);
  assert.ok(blizko(bod(zima, 32, 32), LOUKA), 'střed ' + bod(zima, 32, 32));
  // Ledovec na letním snímku zůstane bílý i s posunutým odstínem.
  const hory = obraz((x, y) => y < 8 ? BILA : pole(y)), led = opar(obraz((x, y) => y < 8 ? x < 48 ? LOUKA : BILA : pole(y)));
  for (let i = 0; i < led.length; i += 4) if (led[i] > 210) led.set(BILA, i);
  doplnLeto(hory, led, S);
  assert.ok(Math.min(...bod(hory, 60, 2)) > 230, 'ledovec ' + bod(hory, 60, 2));
  // Moře ani mrak na letním snímku odstín neurčují.
  const ostrov = b => obraz((x, y) => x < 32 ? MORE : Math.hypot(x - 48, y - 32) < 7 ? b : pole(y)), more = ostrov(BILA);
  const leto = opar(ostrov(LOUKA));
  for (let y = 0; y < S; y++) for (let x = 0; x < 32; x++) leto.set([20, 90, 110], 4 * (y * S + x));
  for (let y = 0; y < 12; y++) for (let x = 40; x < S; x++) leto.set(BILA, 4 * (y * S + x));
  doplnLeto(more, leto, S);
  assert.ok(blizko(bod(more, 48, 32), LOUKA, 5), 'ostrov ' + bod(more, 48, 32));
});

test('Ledovec a solná pláň zůstanou bílé, letní snímek je potvrdí', () => {
  const hory = obraz((x, y) => y < 6 ? BILA : ZEM), led = obraz((x, y) => y < 6 ? [250, 246, 228] : LOUKA);
  assert.equal(doplnLeto(hory, led, S), 0);
  assert.deepEqual(bod(hory, 30, 2), [...BILA, 255]);
  // Hora s ledovcem uprostřed: letní sníh kolem zmizí, ledovec ne.
  const h = obraz((x, y) => y < 8 && x < 40 ? BILA : pole(y));
  assert.ok(doplnLeto(h, obraz((x, y) => y < 8 && x < 44 ? x < 16 ? [250, 246, 228] : LOUKA : pole(y)), S) > 0);
  assert.ok(Math.min(...bod(h, 4, 2)) > 220 && blizko(bod(h, 30, 2), LOUKA, 12));
});

test('Zasněženou krajinu převezme celou, aby nezůstal sníh pod stromy', () => {
  const zima = obraz((x, y) => y < 24 ? BILA : [96, 112, 120]), leto = obraz(() => LOUKA);
  assert.equal(doplnLeto(zima, leto, S), 1);
  assert.deepEqual(zima, leto);
  // Mrak nad údolím na letním snímku nahradí původní zem, ledovec na hoře ne.
  const hory = obraz((x, y) => y < 24 ? BILA : ZEM);
  assert.equal(doplnLeto(hory, obraz((x, y) => (y < 8 || Math.hypot(x - 32, y - 48) < 6) ? BILA : LOUKA), S), 1);
  assert.ok(blizko(bod(hory, 32, 48), ZEM, 1), 'mrak ' + bod(hory, 32, 48));
  assert.ok(blizko(bod(hory, 32, 2), BILA, 1) && blizko(bod(hory, 4, 60), LOUKA, 1));
  // Stín ve sněhu nebo okraj díry na původním snímku do ledovce nepatří.
  const stin = obraz((x, y) => y > 30 ? ZEM : x > 28 && x < 36 && y > 8 && y < 20 ? [14, 15, 17] : BILA);
  assert.equal(doplnLeto(stin, obraz((x, y) => y < 24 ? BILA : LOUKA), S), 1);
  assert.ok(blizko(bod(stin, 32, 14), BILA, 1), 'stín v ledovci ' + bod(stin, 32, 14));
});

test('Závoj nad souší zmizí i z celého letního snímku, moře zůstane modré', () => {
  const FJORD = [30, 60, 79], kraj = (x, y) => y < 24 ? BILA : x < 20 ? MORE : pole(y);
  // Letní svahy mají na severu v oparu stejně modré jako červené.
  const opar = o => o.map((v, i) => i % 4 === 3 ? v : v * .7 + [16, 26, 44][i % 4]);
  const zima = obraz(kraj), leto = opar(obraz((x, y) => x < 20 ? MORE : pole(y)));
  for (let y = 0; y < S; y++) for (let x = 0; x < 20; x++) leto.set(FJORD, 4 * (y * S + x));
  assert.equal(doplnLeto(zima, leto, S), 1);
  for (const y of [4, 12, 40]) assert.ok(blizko(bod(zima, 50, y), pole(y), 4), 'svah ' + bod(zima, 50, y));
  assert.ok(blizko(bod(zima, 6, 40), FJORD, 1), 'fjord ' + bod(zima, 6, 40));
  // Zelené léto místo hnědého podzimu závoj není.
  const hory = obraz((x, y) => y < 24 ? BILA : pole(y));
  assert.equal(doplnLeto(hory, obraz(() => LOUKA), S), 1);
  assert.deepEqual(bod(hory, 30, 50), [...LOUKA, 255]);
});

test('Díru na souši doplní, moře bez snímku nechá být', () => {
  const zima = obraz((x, y) => x < 12 ? null : pole(y));
  assert.ok(doplnLeto(zima, obraz((x, y) => x < 14 ? LOUKA : pole(y)), S) > .1);
  assert.ok(blizko(bod(zima, 3, 30), LOUKA) && bod(zima, 3, 30)[3] === 255);
  const pobrezi = obraz(x => x < 32 ? null : ZEM);
  assert.equal(doplnLeto(pobrezi, obraz(x => x < 32 ? [52, 60, 78] : LOUKA), S), 0);
  assert.equal(bod(pobrezi, 10, 30)[3], 0);
  // Díra i sníh zmizí naráz.
  const hory = obraz((x, y) => x < 12 ? null : Math.hypot(x - 40, y - 32) < 6 ? BILA : pole(y));
  assert.ok(doplnLeto(hory, obraz((x, y) => x < 14 || Math.hypot(x - 40, y - 32) < 10 ? LOUKA : pole(y)), S) > .1);
  for (const [x, y] of [[40, 32], [3, 30]]) assert.ok(blizko(bod(hory, x, y), LOUKA, 6), x + ' ' + bod(hory, x, y));
  // Bílou střechu vedle díry nechá, i když díru doplní.
  const vesnice = obraz((x, y) => x < 12 ? null : x >> 2 === 12 && y >> 2 === 5 ? BILA : pole(y));
  assert.ok(doplnLeto(vesnice, obraz((x, y) => x < 14 ? LOUKA : pole(y)), S) > .1);
  assert.deepEqual([bod(vesnice, 3, 30)[3], bod(vesnice, 50, 22)], [255, [...BILA, 255]]);
});

// Skutečný kód vlákna a čtení barev, jen síť a kreslení zastupují pole bodů.
// První bajt odpovědi říká, který obrázek přišel.
function sit(t, snimky) {
  const dotazy = [], puvodni = Object.fromEntries(['self', 'postMessage', 'createImageBitmap', 'OffscreenCanvas', 'fetch', 'setTimeout'].map(k => [k, globalThis[k]]));
  t.after(() => { for (const [k, v] of Object.entries(puvodni)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; });
  const zpravy = [], mapy = [];
  Object.assign(globalThis, {
    self: {},
    // Dlouhá čekání zkrátíme stokrát, pořadí událostí zůstane.
    setTimeout: (f, ms, ...a) => puvodni.setTimeout(f, ms > 3000 ? ms / 100 : ms, ...a),
    postMessage: z => zpravy.push(z),
    createImageBitmap: async z => {
      const data = z.data || Object.values(snimky)[new Uint8Array(await z.slice(0, 1).arrayBuffer())[0]];
      return { width: Math.sqrt(data.length / 4), height: Math.sqrt(data.length / 4), data, close() {} };
    },
    OffscreenCanvas: class { getContext() { let o; return { drawImage: z => { o = z; }, clearRect() {}, getImageData: () => ({ data: new Uint8ClampedArray(o.data) }) }; } },
    fetch: async url => {
      const u = new URL(url), pokryv = u.searchParams.get('layers')?.includes('-map-');
      const sluzba = pokryv ? 'pokryv' : u.hostname.includes('eox') ? 'eox' : 'terrascope';
      if (pokryv) await snimky.zdrzeni;
      if (sluzba === 'terrascope') await snimky.pomalu;
      (pokryv ? mapy : dotazy).push(sluzba + ' ' + u.searchParams.get('bbox') + ' ' + u.searchParams.get('width'));
      if (!snimky[sluzba]) return new Response('', { status: 503 });
      const telo = new Uint8Array(4000).fill(Object.keys(snimky).indexOf(sluzba));
      return new Response(telo, { headers: { 'content-type': u.searchParams.get('format') } });
    },
  });
  return { dotazy, zpravy, mapy };
}
const pockej = async podminka => { for (let i = 0; i < 700 && !podminka(); i++) await new Promise(r => setTimeout(r, 5)); };
const zaslech = async zpravy => { for (let i = 0; i < 700 && !zpravy.length; i++) await new Promise(r => setTimeout(r, 5)); return zpravy.shift(); };

test('Vlákno při výpadku vezme zálohu a sníh vymění jen mimo zimu', async t => {
  const snezny = () => kruh(8, BILA);
  const snimky = { terrascope: undefined, eox: obraz(() => LOUKA) }, { dotazy, zpravy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?letni');
  const zadej = leto => globalThis.self.onmessage({ data: { druzice: [{ uroven: 'vnitrni', klic: 'k', box: '1,2,3,4', bodu: S, leto }] } });
  // Služba hlásí chybu. Záloha dostane tentýž čtverec a platí i v zimě.
  zadej(false);
  let z = await zaslech(zpravy);
  assert.deepEqual(dotazy.splice(0), ['terrascope 1,2,3,4 64', 'eox 1,2,3,4 64']);
  assert.ok(z.obraz && !z.chyba && z.leto === 1 && z.klic === 'k' && z.stred.length === 3);
  // Celý záložní snímek dostane barvy hlavní služby.
  const sladena = new Uint8ClampedArray([...LOUKA, 255]);
  slad(sladena);
  assert.ok(!blizko(LOUKA, sladena, 5) && blizko(bod(z.obraz.data, 32, 32), sladena, 0));
  // Bez sněhu stačí hlavní služba.
  snimky.terrascope = obraz(() => ZEM);
  zadej(true);
  z = await zaslech(zpravy);
  assert.deepEqual([dotazy.splice(0).length, z.leto], [1, 0]);
  // V zimě sníh zůstane a hra to ví.
  snimky.terrascope = snezny();
  zadej(false);
  z = await zaslech(zpravy);
  assert.deepEqual([dotazy.splice(0).length, z.leto], [1, undefined]);
  assert.ok(blizko(bod(z.obraz.data, 32, 32), BILA));
  // Mimo zimu ho nahradí letní louka, okolí se nezmění.
  snimky.eox = kruh(12, LOUKA);
  zadej(true);
  z = await zaslech(zpravy);
  assert.equal(dotazy.splice(0).length, 2);
  assert.ok(z.leto > 0 && z.leto < .1 && z.bajty === 8000);
  assert.ok(blizko(bod(z.obraz.data, 32, 32), LOUKA, 5) && blizko(bod(z.obraz.data, 3, 3), pole(3), 0));
  // Když nejde ani záloha, snímek se použije a sníh zakryje shader.
  snimky.eox = undefined;
  zadej(true);
  z = await zaslech(zpravy);
  assert.deepEqual([!!z.obraz, z.leto, z.chyba], [true, undefined, false]);
});

// Mapa pokryvu: vlevo moře, vpravo sníh, dole les.
const mapaHor = () => {
  const body = new Uint8ClampedArray(512 * 512 * 4);
  for (let i = 0; i < 512 * 512; i++) body.set(i % 512 < 128 ? [0, 100, 200, 255] : i < 512 * 448 ? [240, 240, 240, 255] : [0, 100, 0, 255], i * 4);
  return body;
};
test('Díry ve velehorách vyplní druhá mozaika, moře bez snímku ne', () => {
  const mapa = { body: mapaHor(), n: 512 }, SKALA = [150, 132, 112], KRAJ = [84, 40, 12];
  // Díra má falešně hnědý okraj, jaký po ní nechává JPEG.
  const hory = () => obraz((x, y) => x < 12 && y < 40 || x >= 28 && x < 52 && y >= 12 && y < 44 ? null : x >= 26 && x < 54 && y >= 10 && y < 46 ? KRAJ : pole(y));
  assert.ok(Math.abs(podilDer(hory(), S, mapa) - 24 * 32 / S / S) < .02, 'jen díra na souši ' + podilDer(hory(), S, mapa));
  assert.equal(podilDer(obraz((x, y) => x < 16 ? null : pole(y)), S, mapa), 0, 'moře');
  assert.equal(podilDer(obraz((x, y) => pole(y)), S, mapa), 0);
  // Okolí mají oba snímky stejné, liší se jen v díře.
  const druhy = vlevo => obraz((x, y) => x < 24 || x >= 56 || y < 8 || y >= 48 ? pole(y) : x < 40 ? vlevo : SKALA);
  const o = hory(), podil = doplnDiry(o, druhy(BILA), S, mapa, false);
  assert.ok(podil > .15 && podil < .22, 'podíl ' + podil);
  assert.ok(blizko(bod(o, 32, 28), BILA, 6) && bod(o, 32, 28)[3] === 255, 'sníh ' + bod(o, 32, 28));
  assert.ok(blizko(bod(o, 48, 28), SKALA, 8), 'skála ' + bod(o, 48, 28));
  assert.deepEqual(bod(o, 4, 10), [0, 0, 0, 0], 'moře zůstane prázdné');
  for (const [x, y] of [[27, 28], [40, 11], [52, 28]]) assert.ok(!blizko(bod(o, x, y), KRAJ, 25), 'hnědý okraj ' + bod(o, x, y));
  assert.deepEqual(bod(o, 20, 60), [...pole(60), 255], 'dál od díry se nic nemění');
  // V zimě se letní louka na zasněženou horu nedostane, led a skála ano.
  const z = hory(), l = hory();
  doplnDiry(z, druhy(LOUKA), S, mapa, true);
  doplnDiry(l, druhy(LOUKA), S, mapa, false);
  assert.equal(bod(z, 33, 28)[3], 0);
  assert.equal(bod(l, 33, 28)[3], 255);
  assert.equal(bod(z, 48, 28)[3], 255);
  assert.equal(doplnDiry(obraz((x, y) => pole(y)), druhy(BILA), S, mapa, false), 0);
  // Nad lesem je bílá v druhé mozaice mrak, zelená platí.
  const les = { body: new Uint8ClampedArray(512 * 512 * 4).map((_, i) => [0, 100, 0, 255][i % 4]), n: 512 }, m = hory();
  doplnDiry(m, druhy(BILA), S, les, false);
  assert.deepEqual([bod(m, 30, 28)[3], bod(m, 48, 28)[3]], [0, 255]);
});

test('Vlákno se na díry v horách zeptá druhé služby v každém období', async t => {
  const dira = () => obraz((x, y) => x >= 28 && x < 52 && y >= 12 && y < 44 ? null : pole(y));
  const snimky = { terrascope: dira(), eox: obraz(() => BILA), pokryv: mapaHor() }, { dotazy, zpravy, mapy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?diry');
  const zadej = zima => globalThis.self.onmessage({ data: { druzice: [{ uroven: 'vnitrni', klic: 'k', box: '1,2,3,4', bodu: S, leto: false, zima }] } });
  for (const zima of [true, false]) {
    zadej(zima);
    const z = await zaslech(zpravy);
    assert.deepEqual(dotazy.splice(0), ['terrascope 1,2,3,4 64', 'eox 1,2,3,4 64']);
    assert.ok(z.diry > .15 && blizko(bod(z.obraz.data, 40, 28), BILA, 6), 'díra ' + bod(z.obraz.data, 40, 28));
  }
  // Bez mapy pokryvu se nepozná moře od hor. Hra se na ni zeptá ještě jednou.
  snimky.pokryv = undefined;
  mapy.length = 0;
  zadej(false);
  const z = await zaslech(zpravy);
  assert.deepEqual([dotazy.splice(0).length, z.diry, !!z.obraz], [1, undefined, true]);
  await pockej(() => mapy.length === 2);
  await new Promise(r => setTimeout(r, 60));
  assert.deepEqual([zpravy.length, dotazy.length, mapy.length], [0, 0, 2]);
});

test('Ledovcové jezero si v letní krajině nechá tyrkys, led ani stín ne', async t => {
  // Zasněžené hory převezme hra z letního snímku celé. Vlevo je jezero: nahoře
  // ještě zamrzlé, uprostřed tyrkysové a dole ve stínu hory.
  const TYRKYS = [57, 102, 140], MDLA = [28, 53, 57], STIN = [4, 14, 22];
  const snimky = { terrascope: obraz((x, y) => x >= 16 ? BILA : y < 16 ? BILA : y < 48 ? TYRKYS : STIN), eox: obraz(x => x < 16 ? MDLA : LOUKA), pokryv: mapaHor() };
  const { zpravy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?jezero');
  const zadej = klic => globalThis.self.onmessage({ data: { druzice: [{ uroven: 'vnitrni', klic, box: '1,2,3,4', bodu: S, leto: true }] } });
  const barva = (z, x, y) => { const [r, g, b, a] = bod(z.obraz.data, x, y); return [r, g, b].map(v => v * 255 / a); };
  const zkontroluj = z => {
    assert.equal(z.leto, 1);
    assert.ok(blizko(barva(z, 6, 32), TYRKYS, 2), 'jezero ' + barva(z, 6, 32));
    // Letní snímek se ladí podle okolí, jezero v něm zůstane tmavé.
    for (const y of [5, 58]) { const m = Math.max(...barva(z, 6, y)); assert.ok(m > 35 && m < 75, 'led a stín ' + barva(z, 6, y)); }
    assert.ok(barva(z, 40, 32)[1] > barva(z, 40, 32)[2] + 20, 'louka ' + barva(z, 40, 32));
  };
  zadej('hned');
  zkontroluj(await zaslech(zpravy));
  // S pozdní mapou se nejdřív ukáže letní jezero a tyrkys přijde s vodou.
  let pust;
  snimky.zdrzeni = new Promise(r => { pust = r; });
  zadej('pozde');
  let z = await zaslech(zpravy);
  assert.ok(!z.znovu && Math.max(...barva(z, 6, 32)) < 75, 'bez mapy ' + barva(z, 6, 32));
  pust();
  z = await zaslech(zpravy);
  assert.ok(z.znovu);
  zkontroluj(z);
});

test('Pozdní mapa pokryvu doplní díru dodatečně, i když napoprvé selže', async t => {
  const dira = () => obraz((x, y) => x >= 28 && x < 52 && y >= 12 && y < 44 ? null : pole(y));
  const snimky = { terrascope: dira(), eox: obraz(() => BILA), pokryv: mapaHor() }, { dotazy, zpravy, mapy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?pozdni');
  const zadej = klic => globalThis.self.onmessage({ data: { druzice: [{ uroven: 'vnitrni', klic, box: '1,2,3,4', bodu: S, leto: true }] } });
  let pust;
  snimky.zdrzeni = new Promise(r => { pust = r; });
  zadej('pomala');
  let z = await zaslech(zpravy);
  assert.deepEqual([z.znovu, z.diry, z.leto, z.bajty, dotazy.splice(0).length], [undefined, undefined, 0, 4000, 1]);
  // Zatím v díře zůstane kreslená hora, ne průměrná barva okolních polí.
  assert.equal(bod(z.obraz.data, 40, 28)[3], 0);
  pust();
  z = await zaslech(zpravy);
  assert.ok(z.znovu && z.klic === 'pomala' && z.diry > .15 && z.leto === 0 && z.stred && z.sito);
  assert.ok(blizko(bod(z.obraz.data, 40, 28), BILA, 6), 'díra ' + bod(z.obraz.data, 40, 28));
  assert.deepEqual([bod(z.obraz.data, 5, 30)[3], bod(z.obraz.data, 20, 30)[3]], [214, 255], 'voda i souš');
  // Podruhé se počítá jen to, co přibylo: letní snímek a mapa.
  assert.deepEqual([z.bajty, dotazy.splice(0)], [8000, ['eox 1,2,3,4 64']]);
  // Mapa napoprvé selže, druhý dotaz už díru doplní.
  const mapa = snimky.pokryv;
  snimky.pokryv = undefined;
  mapy.length = 0;
  zadej('vypadla');
  z = await zaslech(zpravy);
  assert.deepEqual([z.znovu, z.diry, z.chyba], [undefined, undefined, false]);
  snimky.pokryv = mapa;
  z = await zaslech(zpravy);
  assert.ok(z.znovu && z.klic === 'vypadla' && z.diry > .15);
  assert.equal(mapy.length, 2);
  // Zimní sníh vedle díry se podruhé vymění znovu, z původních bodů.
  snimky.terrascope = obraz((x, y) => x >= 28 && x < 52 && y >= 12 && y < 44 ? null : y >= 48 ? BILA : pole(y));
  snimky.eox = obraz((x, y) => y >= 48 ? LOUKA : BILA);
  snimky.zdrzeni = new Promise(r => { pust = r; });
  zadej('sneh');
  z = await zaslech(zpravy);
  assert.ok(!z.znovu && z.leto > .2 && z.diry === undefined);
  const louka = bod(z.obraz.data, 30, 60);
  assert.ok(!blizko(louka, BILA, 60));
  pust();
  z = await zaslech(zpravy);
  assert.ok(z.znovu && z.leto > .2 && bod(z.obraz.data, 40, 28)[3] === 255);
  assert.ok(blizko(bod(z.obraz.data, 30, 60), louka, 12), 'louka ' + bod(z.obraz.data, 30, 60) + ' / ' + louka);
});

test('Záložní snímek vystřídá ostřejší, jakmile se hlavní služba ozve', async t => {
  const velky = (barva, n = 1024) => { const o = new Uint32Array(n * n).fill(255 << 24 | barva[2] << 16 | barva[1] << 8 | barva[0]); return new Uint8ClampedArray(o.buffer); };
  const snimky = { terrascope: undefined, eox: velky(LOUKA), pokryv: undefined }, { dotazy, zpravy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?vymena');
  const zadej = (klic, bodu = 1024, uroven = 'vnejsi') => globalThis.self.onmessage({ data: { druzice: [{ uroven, klic, box: '1,2,3,4', bodu, leto: true }] } });
  const jeHlavni = z => blizko(bod(z.obraz.data, 32, 32), ZEM, 0);
  // Služba nejdřív neodpovídá. Druhý dotaz po chvíli uspěje, bez mapy pokryvu
  // by ale ve velehorách nešly doplnit díry. Výměna na ni počká a snímek už
  // znovu nestahuje.
  zadej('a');
  let z = await zaslech(zpravy);
  assert.deepEqual([z.klic, z.znovu, z.leto, jeHlavni(z)], ['a', undefined, 1, false]);
  snimky.terrascope = velky(ZEM);
  await pockej(() => dotazy.length === 3);
  await new Promise(r => setTimeout(r, 80));
  assert.equal(zpravy.length, 0, 'bez mapy zůstane úplný záložní snímek');
  snimky.pokryv = velky([0, 100, 0], 768);
  z = await zaslech(zpravy);
  assert.deepEqual([z.klic, z.znovu, z.leto, z.chyba, z.bajty, jeHlavni(z)], ['a', true, 0, false, 8000, true]);
  assert.deepEqual(dotazy.splice(0).map(d => d.split(' ')[0]), ['terrascope', 'eox', 'terrascope']);
  await new Promise(r => setTimeout(r, 450));
  assert.deepEqual([zpravy.length, dotazy.length], [0, 0], 'po výměně je klid');
  // Pomalá služba stačí dopovědět, nový dotaz není potřeba.
  let pust;
  snimky.pomalu = new Promise(r => { pust = r; });
  zadej('b');
  z = await zaslech(zpravy);
  assert.deepEqual([z.klic, z.znovu, z.leto], ['b', undefined, 1]);
  pust();
  z = await zaslech(zpravy);
  assert.deepEqual([z.klic, z.znovu, jeHlavni(z), dotazy.splice(0).length], ['b', true, true, 2]);
  // Kdo mezitím odletí jinam, starý čtverec už nestahuje. Druhá úroveň nevadí.
  snimky.terrascope = snimky.pomalu = undefined;
  zadej('c');
  assert.equal((await zaslech(zpravy)).klic, 'c');
  zadej('vedle', 1024, 'vnitrni');
  assert.equal((await zaslech(zpravy)).klic, 'vedle');
  zadej('d');
  assert.equal((await zaslech(zpravy)).klic, 'd');
  snimky.terrascope = velky(ZEM);
  const dalsi = [await zaslech(zpravy), await zaslech(zpravy)];
  assert.deepEqual(dalsi.map(v => v.klic + v.znovu).sort(), ['dtrue', 'vedletrue']);
  await new Promise(r => setTimeout(r, 450));
  assert.deepEqual([zpravy.length, dotazy.length], [0, 8], 'tři místa po dvou dotazech, dvě výměny');
  // Úsporný režim zůstane u prvního snímku. Mrtvé služby se hra zeptá třikrát.
  dotazy.length = 0;
  snimky.terrascope = undefined;
  snimky.eox = velky(LOUKA, 512);
  zadej('uspora', 512);
  assert.equal((await zaslech(zpravy)).leto, 1);
  snimky.eox = velky(LOUKA);
  zadej('mrtva');
  assert.equal((await zaslech(zpravy)).klic, 'mrtva');
  await new Promise(r => setTimeout(r, 700));
  assert.equal(zpravy.length, 0);
  assert.deepEqual(dotazy.map(d => d.replace(' 1,2,3,4 ', ' ')), ['terrascope 512', 'eox 512', 'terrascope 1024', 'eox 1024', 'terrascope 1024', 'terrascope 1024']);
});

test('Voda z mapy pokryvu přijde hned se snímkem, nebo ho později vymění', async t => {
  // Mapa má 512 bodů, levá polovina je voda. Družice ukazuje samé pole.
  const mapa = new Uint8ClampedArray(512 * 512 * 4);
  for (let i = 0; i < 512 * 512; i++) mapa.set(i % 512 < 256 ? [0, 100, 200, 255] : [240, 150, 255, 255], i * 4);
  const snimky = { terrascope: obraz(() => ZEM), eox: undefined, pokryv: mapa }, { zpravy, mapy } = sit(t, snimky);
  await import('../assets/planeta/letecky-prace.js?voda');
  const zadej = klic => globalThis.self.onmessage({ data: { druzice: [{ uroven: 'vnitrni', klic, box: '1,2,3,4', bodu: S, leto: false }] } });
  const jeVoda = z => { const [v, p] = [bod(z.obraz.data, 5, 30), bod(z.obraz.data, 60, 30)]; assert.deepEqual(p, [...ZEM, 255]); return v[3] === 214 && ZEM.every((c, i) => Math.abs(v[i] * 255 / 214 - c) < 1.3); };
  zadej('brzy');
  let z = await zaslech(zpravy);
  assert.deepEqual(mapy.splice(0), ['pokryv 1,2,3,4 512']);
  assert.ok(jeVoda(z) && !z.znovu && z.stred && z.sito);
  await new Promise(r => setTimeout(r, 30));
  assert.equal(zpravy.length, 0, 'snímek se neposílá dvakrát');
  // Pomalá mapa snímek nezdrží. Až dorazí, pošle se jen oprava téhož čtverce.
  let pust;
  snimky.zdrzeni = new Promise(r => { pust = r; });
  zadej('pozde');
  z = await zaslech(zpravy);
  assert.ok(z.obraz && !jeVoda(z) && !z.znovu);
  pust();
  z = await zaslech(zpravy);
  assert.ok(jeVoda(z) && z.znovu && z.klic === 'pozde');
  // Bez mapy zůstane jen snímek.
  snimky.pokryv = snimky.zdrzeni = undefined;
  zadej('bez');
  z = await zaslech(zpravy);
  assert.ok(z.obraz && !z.chyba && !jeVoda(z));
});

test('Barvy střech dodá při výpadku záloha pro stejný výřez', async t => {
  const velky = b => { const o = new Uint8ClampedArray(384 * 384 * 4); for (let i = 0; i < o.length; i += 4) o.set([...b, 255], i); return o; };
  const snimky = { terrascope: undefined, eox: velky([150, 110, 90]) }, { dotazy } = sit(t, snimky);
  const { druzice, ramec } = await import('../assets/planeta/snimky.js');
  const r = ramec([12.336, 45.436]);
  let v = await druzice(r);
  assert.deepEqual(dotazy.splice(0), ['terrascope ' + r.snimek + ' 384', 'eox ' + r.snimek + ' 384']);
  assert.ok(v.leto && v.rgb.length === 321 * 321 && v.rgb.every(c => c >> 16 > (c & 255)));
  snimky.terrascope = velky([160, 100, 80]);
  v = await druzice(r);
  assert.deepEqual([dotazy.splice(0).length, v.leto, v.rgb[500]], [1, false, 160 << 16 | 100 << 8 | 80]);
  snimky.terrascope = snimky.eox = undefined;
  assert.equal(await druzice(r), undefined);
  assert.equal(await druzice(null), undefined);
});
