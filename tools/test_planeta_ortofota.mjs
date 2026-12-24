import assert from './tvrzeni.mjs';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { ORTOFOTA, adresa, mapovy, nejvic, stredDlazdice, zdrojeMista } from '../assets/planeta/ortofota.js';
import { UZEMI } from '../assets/planeta/ortofota-uzemi.js';
import { dlazdice, pripravSnimek, zjemniStiny } from '../assets/planeta/letecky-mapa.js';
import { slozVyrez } from '../assets/planeta/puda.js';

const seznam = JSON.parse(await readFile(new URL('./planeta-ortofota.json', import.meta.url), 'utf8'));

test('Každý zdroj má území, uvedení zdroje, licenci a odkaz', () => {
  // Celosvětový zdroj území nemá, platí všude a řadí se až za úřady.
  const svet = Object.keys(ORTOFOTA).filter(id => ORTOFOTA[id].svet);
  assert.deepEqual(svet, ['esri']);
  assert.deepEqual(Object.keys(ORTOFOTA).filter(id => !svet.includes(id)), Object.keys(UZEMI));
  assert.deepEqual(Object.keys(ORTOFOTA), Object.keys(seznam));
  for (const [id, z] of Object.entries(ORTOFOTA)) {
    // Na zkušebním místě se úřad jednou týdně kontroluje, tools/kontrola_ortofot.mjs.
    assert.ok(zdrojeMista(seznam[id].vzorek).zdroje.includes(id), id + ': zkušební místo');
    for (const klic of ['kredit', 'nazev', 'licence', 'odkaz', 'url']) assert.ok(z[klic]?.length > 2, `${id}: ${klic}`);
    for (const u of [z.odkaz, z.url, z.vyrez].filter(Boolean)) assert.equal(new URL(u.replace(/[{}]/g, '')).protocol, 'https:', id);
    if (!z.svet) assert.ok(UZEMI[id].every(b => b.length >= 6 && b.length % 2 === 0 && b.every(Number.isFinite)), id + ': obrys');
  }
});

test('Dokumentace uvádí každý zdroj s licencí', async () => {
  const text = await readFile(new URL('../docs/planeta-ortofota.md', import.meta.url), 'utf8');
  for (const [id, z] of Object.entries(ORTOFOTA)) assert.ok(text.includes(`[${z.nazev}](${z.odkaz}) | ${z.kredit} | ${z.licence} |`), id);
  assert.ok(text.includes(`Obsahuje ${Object.keys(ORTOFOTA).length} služeb.`));
});

test('Místo najde svůj úřad a mimo pokrytá území celosvětový zdroj', () => {
  const kde = {
    cz: [15.4537, 49.1841], sk: [17.1067, 48.1486], pl: [19.9373, 50.0619], at: [13.0432, 47.8007], ch: [7.7491, 46.0207],
    'de-sn': [13.7384, 51.0519], 'de-by': [10.7498, 47.5576], 'de-be': [13.3777, 52.5163], 'de-hb': [8.8072, 53.0758],
    fr: [2.2945, 48.8584], nl: [4.8922, 52.3731], 'be-vl': [3.2247, 51.2089], 'be-wa': [4.8671, 50.4611],
    es: [-3.7038, 40.4168], pt: [-9.1393, 38.7077], it22: [11.2558, 43.7731], it23: [12.4922, 41.8902], it24: [12.3388, 45.4341],
    si: [14.0938, 46.3625], 'us-nyc': [-73.9857, 40.7484], jp: [135.7681, 35.0116],
    'au-act': [149.1245, -35.3082], 'au-nsw': [151.2153, -33.8568], 'br-rio': [-43.2104, -22.9519],
  };
  for (const [id, bod] of Object.entries(kde)) assert.equal(zdrojeMista(bod).zdroje[0], id, id);
  // Ostrovy a zámoří patří ke svému státu, enklávy mají snímek země kolem.
  assert.equal(zdrojeMista([55.7089, -21.2434]).zdroje[0], 'fr', 'Réunion');
  assert.equal(zdrojeMista([-16.6424, 28.2724]).zdroje[0], 'es', 'Teide');
  // Metrové snímky USA jsou hrubší než celosvětové, tchajwanské mají vodoznak a argentinské bývají skoro černé. Zůstávají jako záloha.
  assert.deepEqual(zdrojeMista([-58.4, -34.61]).zdroje, ['esri', 'ar'], 'Buenos Aires');
  assert.deepEqual(zdrojeMista([121.5, 25.037]).zdroje, ['esri', 'tw'], 'Tchaj-pej');
  assert.deepEqual(zdrojeMista([-155.2872, 19.4215]).zdroje, ['esri', 'us'], 'Havaj');
  assert.deepEqual(zdrojeMista([-112.1129, 36.1069]).zdroje, ['esri', 'us'], 'Grand Canyon');
  assert.equal(zdrojeMista([12.4534, 41.9022]).zdroje[0], 'it23', 'Vatikán');
  for (const [jmeno, bod] of Object.entries({ Londýn: [-.1246, 51.5007], Káhira: [31.1342, 29.9792], Marrákeš: [-7.989, 31.6258],
    Aljaška: [-149.9, 61.2], Fidži: [-179.7, -17] })) {
    assert.deepEqual(zdrojeMista(bod).zdroje, ['esri'], jmeno);
  }
  for (const [jmeno, bod] of Object.entries({ pól: [70, 90], Antarktida: [20, -75] })) assert.deepEqual(zdrojeMista(bod).zdroje, [], jmeno);
});

test('Kus snímku pod mraky se vynechá a okolí zůstane', () => {
  assert.ok(zdrojeMista([-155.2872, 19.4215]).zdroje.includes('us'));
  assert.deepEqual(zdrojeMista([-155.2872, 19.45]).zdroje, ['esri']);
  for (const [id, { mimo = [] }] of Object.entries(ORTOFOTA)) for (const [z, j, v, s] of mimo) {
    assert.ok(z < v && j < s && v - z < 1 && s - j < 1, id + ' má vynechat jen malý kus');
    assert.ok(!zdrojeMista([(z + v) / 2, (j + s) / 2]).zdroje.includes(id), id);
  }
});

test('U hranice se nabídne i soused, uprostřed země ne', () => {
  const snezka = zdrojeMista([15.74, 50.7361]);
  assert.ok(snezka.okraj && snezka.zdroje.includes('cz') && snezka.zdroje.includes('pl'), JSON.stringify(snezka));
  const hrensko = zdrojeMista([14.2425, 50.8739]);
  assert.ok(hrensko.okraj && hrensko.zdroje.includes('cz') && hrensko.zdroje.includes('de-sn'), JSON.stringify(hrensko));
  assert.deepEqual(zdrojeMista([15.4537, 49.1841]), { zdroje: ['cz', 'esri'], okraj: false });
  // Hledání běží pro každou dlaždici, musí být hned.
  // Na vytíženém počítači rozhoduje nejrychlejší ze tří pokusů.
  const casy = [0, 1, 2].map(() => {
    const od = performance.now();
    for (let i = 0; i < 2000; i++) zdrojeMista([-180 + i * .18, 60 - i * .06]);
    return performance.now() - od;
  });
  assert.ok(Math.min(...casy) < 700, `${casy.map(c => c.toFixed(0)).join(', ')} ms na 2000 míst`);
});

test('Adresa dlaždice sedí s mřížkou mapy u všech druhů služeb', () => {
  const [x, y] = dlazdice([15.4537, 49.1841], 15).map(Math.floor);
  for (const [id, z] of Object.entries(ORTOFOTA)) {
    const u = adresa(z, 15, x, y, mapovy(z) ? 2 : 1);
    assert.ok(!/[{}]/.test(u), `${id}: nevyplněné místo v ${u}`);
    assert.ok(nejvic(id) >= 15 && nejvic(id) <= 19, id);
    if (!mapovy(z)) continue;
    const [x0, y0, x1, y1] = new URL(u).searchParams.get(/BBOX=/.test(u) ? 'BBOX' : 'bbox').split(',').map(Number);
    const strana = 40075016.6856 / 2 ** 15;
    assert.ok(Math.abs(x1 - x0 - 2 * strana) < .05 && Math.abs(y1 - y0 - 2 * strana) < .05, id + ': rozměr');
    assert.ok(Math.abs((x0 + 20037508.3428) / strana - x) < 1e-4 && Math.abs((20037508.3428 - y1) / strana - y) < 1e-4, id + ': poloha');
    assert.match(u, /512/, id + ': velikost obrázku');
  }
  // Estonské dlaždice číslují řady od jihu.
  assert.ok(adresa(ORTOFOTA.ee, 15, x, y).endsWith(`/15/${x}/${2 ** 15 - 1 - y}.png`));
  const [lon, lat] = stredDlazdice(15, x, y), [px, py] = dlazdice([lon, lat], 15);
  assert.ok(Math.abs(px - x - .5) < 1e-6 && Math.abs(py - y - .5) < 1e-6);
});

// Skutečné vlákno bez prohlížeče: obrázek je jen barva v prvních bajtech.
const puvodni = { fetch: globalThis.fetch, createImageBitmap: globalThis.createImageBitmap, OffscreenCanvas: globalThis.OffscreenCanvas };
after(() => { Object.assign(globalThis, puvodni); delete globalThis.self; delete globalThis.postMessage; });
const vysledky = [], dotazy = [];
let sluzba;
globalThis.self = globalThis;
globalThis.postMessage = d => vysledky.push(d);
globalThis.fetch = async url => { dotazy.push(url); return sluzba(url); };
const obrazek = (barvy, typ = 'image/jpeg') => {
  const d = new Uint8Array(3000); d.set([0xff, 0xd8, 0xff, barvy.jeden ? 1 : 2]); barvy.forEach((b, i) => d.set(b, 8 + i * 4));
  return new Response(d, { headers: { 'content-type': typ } });
};
globalThis.createImageBitmap = async co => {
  if (co.data) return { platno: co.data, width: co.width, height: co.height, close() {} };
  const d = new Uint8Array(await co.arrayBuffer()), c = i => [...d.subarray(8 + i * 4, 12 + i * 4)];
  return { ctvrtky: [c(0), c(1), c(2), c(3)], width: 256 * d[3], height: 256 * d[3], close() {} };
};
// Plátno si pamatuje jen barvu každé čtvrtiny, na zkoušku skládání to stačí.
globalThis.OffscreenCanvas = class {
  constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
  getContext() { return this; }
  clearRect() { this.data.fill(0); }
  putImageData(o) { this.data.set(o.data); }
  getImageData() { return { data: this.data.slice(), width: this.width, height: this.height }; }
  drawImage(o, ...a) {
    const [sx, sy, sw, sh, dx, dy, dw, dh] = a.length === 8 ? a : [0, 0, o.width, o.height, a[0], a[1], a[2] ?? o.width, a[3] ?? o.height];
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      const X = Math.round(dx + x), Y = Math.round(dy + y);
      if (X < 0 || Y < 0 || X >= this.width || Y >= this.height) continue;
      const u = Math.floor(sx + (x + .5) * sw / dw), v = Math.floor(sy + (y + .5) * sh / dh);
      const b = o.platno ? o.platno.subarray((u + v * o.width) * 4, (u + v * o.width) * 4 + 4) : o.ctvrtky[(u >= o.width / 2 ? 1 : 0) + (v >= o.height / 2 ? 2 : 0)];
      if (b[3]) this.data.set(b, (X + Y * this.width) * 4);
    }
  }
};
await import('../assets/planeta/letecky-prace.js');
const pocka = async kolik => { for (let i = 0; i < 400 && vysledky.length < kolik; i++) await new Promise(r => setTimeout(r, 5)); };
async function posli(dlazdice, jak) {
  vysledky.length = dotazy.length = 0;
  sluzba = jak;
  globalThis.onmessage({ data: { dlazdice } });
  await pocka(dlazdice.length);
  return vysledky;
}
const stred = o => { const i = (128 + 128 * 256) * 4; return [...o.platno.subarray(i, i + 3)]; };

test('Mapový server dostane jeden dotaz na čtyři dlaždice a každá má svou čtvrtinu', async () => {
  const barvy = [[90, 60, 60, 255], [60, 90, 60, 255], [60, 60, 90, 255], [90, 90, 60, 255]];
  const ven = await posli([0, 1, 2, 3].map(i => ({ uroven: 'vyrez', z: 15, x: 100 + i % 2, y: 200 + (i >> 1), zdroje: ['sk'], okraj: false, blok: [100, 200] })), () => obrazek(barvy));
  assert.equal(dotazy.length, 1);
  assert.equal(ven.length, 4);
  for (const d of ven) {
    const cekam = barvy[d.x - 100 + 2 * (d.y - 200)];
    assert.ok(stred(d.obraz).every((v, i) => Math.abs(v - cekam[i]) < 30), `${d.x},${d.y}: ${stred(d.obraz)}`);
    assert.deepEqual([d.chyba, d.zdroje, d.zvetseni], [false, ['sk'], 1]);
  }
});

test('Místo bez snímku doplní soused, druhý pokus zachrání jednu chybu', async () => {
  const cerna = [0, 0, 0, 255], zem = [110, 100, 80, 255];
  let ven = await posli([{ uroven: 'vyrez', z: 15, x: 300, y: 400, zdroje: ['de-sn', 'cz'], okraj: true, blok: [300, 400] }],
    u => obrazek(u.includes('sachsen') ? [cerna, cerna, cerna, cerna] : [zem, zem, zem, zem]));
  assert.equal(dotazy.length, 2);
  assert.deepEqual(ven[0].zdroje, ['cz']);
  assert.equal(ven[0].chyba, false);
  // Jeden zdroj, který napoprvé selže.
  let n = 0;
  ven = await posli([{ uroven: 'vyrez', z: 15, x: 301, y: 401, zdroje: ['ch'], okraj: false, blok: [300, 400] }],
    () => n++ ? obrazek([zem, zem, zem, zem]) : new Response('', { status: 503 }));
  assert.equal(ven[0].chyba, false, 'druhý pokus');
  assert.ok(ven[0].obraz);
});

test('Hrubší snímek se pro okolí hráče zvětší a obecný typ souboru projde jen u svého zdroje', async () => {
  const b = Object.assign([[200, 90, 90, 255], [90, 200, 90, 255], [90, 90, 200, 255], [200, 200, 90, 255]], { jeden: true });
  const [d] = await posli([{ uroven: 'okoli', z: 17, x: 2 * 500 + 1, y: 2 * 600, zdroje: ['us'], okraj: false, blok: [1000, 1200] }], () => obrazek(b));
  assert.match(dotazy[0], /\/16\/600\/500$/);
  assert.equal(d.zvetseni, 2);
  assert.ok(Math.abs(stred(d.obraz)[1] - 200) < 40 && stred(d.obraz)[0] < 140, 'pravý horní roh rodiče');
  const nyc = await posli([{ uroven: 'okoli', z: 17, x: 7, y: 7, zdroje: ['us-nyc'], okraj: false, blok: [6, 6] }], () => obrazek(b, 'application/octet-stream'));
  assert.equal(nyc[0].chyba, false);
  const jinde = await posli([{ uroven: 'okoli', z: 17, x: 8, y: 8, zdroje: ['fr'], okraj: false, blok: [6, 6] }], () => obrazek(b, 'application/octet-stream'));
  assert.equal(jinde[0].chyba, true);
});

test('Chybějící dlaždice není chyba a neptá se dvakrát', async () => {
  for (const kod of [400, 404]) {
    const [d] = await posli([{ uroven: 'detail', z: 18, x: 40 + kod, y: 50, zdroje: ['it22'], okraj: false, blok: [40, 50] }], () => new Response('', { status: kod }));
    assert.deepEqual([d.chyba, !!d.obraz, dotazy.length], [false, false, 1], 'HTTP ' + kod);
  }
});

test('Celosvětový zdroj pozná místo bez snímku a okolí hráče vezme z hrubší úrovně', async () => {
  const zem = [110, 100, 80, 255], cela = () => obrazek(Object.assign([zem, zem, zem, zem], { jeden: true }));
  const prazdna = () => new Response(new Uint8Array(ORTOFOTA.esri.prazdna), { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
  const uroven = u => +u.match(/tile\/(\d+)\//)[1];
  // Nápis „Map data not yet available“ se do hry nedostane.
  let [d] = await posli([{ uroven: 'detail', z: 18, x: 900, y: 901, zdroje: ['esri'], okraj: false, blok: [900, 900] }], prazdna);
  assert.deepEqual([d.chyba, !!d.obraz, dotazy.length], [false, false, 1]);
  // Okolí se smí jednou zvětšit, čtyři sousedé vystačí s jedním rodičem.
  const okoli = [0, 1, 2, 3].map(i => ({ uroven: 'okoli', z: 17, x: 700 + i % 2, y: 800 + (i >> 1), zdroje: ['esri'], okraj: false, blok: [700, 800] }));
  const ven = await posli(okoli, u => uroven(u) > 16 ? prazdna() : cela());
  assert.deepEqual(ven.map(v => [v.chyba, !!v.obraz, v.zvetseni, v.zdroje.join()]), Array(4).fill([false, true, 2, 'esri']));
  assert.equal(dotazy.filter(u => uroven(u) === 16).length, 1);
  // Kde není ani ta, zůstane místo družici a nic se neopakuje.
  [d] = await posli([{ uroven: 'okoli', z: 17, x: 710, y: 811, zdroje: ['esri'], okraj: false, blok: [710, 810] }], prazdna);
  assert.deepEqual([d.chyba, !!d.obraz, dotazy.length], [false, false, 2]);
});

test('Úpravu snímku si říká zdroj sám', () => {
  const po = (id, ...c) => { const d = Uint8ClampedArray.from([...c, 255]); pripravSnimek(d, ORTOFOTA[id]); return [...d]; };
  assert.deepEqual(po('cz', 21, 39, 66), [21, 39, 66, 255]);
  // Ulice mezi mrakodrapy není černomodrá.
  for (const id of ['us-nyc', 'br-sp', 'au-nsw', 'au-qld', 'de-he', 'esri']) { const [r, g, b] = po(id, 21, 39, 66); assert.ok(g > 55 && b - r < 30, id + ' ' + [r, g, b]); }
  // Faerská louka má na snímku křiklavou barvu. Jas zůstane, zelená taky.
  const louka = po('fo', 150, 190, 20);
  assert.ok(louka[1] - louka[2] > 80 && louka[1] - louka[2] < 110 && Math.abs(.3 * louka[0] + .59 * louka[1] + .11 * louka[2] - 159) < 1.5, 'louka ' + louka);
});

test('Stíny z družice zesvětlají bez nádechu, listí a bazén si barvu nechají', () => {
  const bod = (...c) => { const d = Uint8ClampedArray.from([...c, 255]); zjemniStiny(d); return [...d.slice(0, 3)]; };
  const rozpeti = c => Math.max(...c) - Math.min(...c);
  const asfalt = bod(38, 52, 58);
  assert.ok(asfalt[1] > 70 && asfalt[1] < 100 && rozpeti(asfalt) < 9, 'asfalt ' + asfalt);
  // Stíny mezi mrakodrapy ve Frankfurtu a v New Yorku.
  for (const c of [[8, 28, 58], [21, 44, 67], [26, 41, 68]]) { const stin = bod(...c); assert.ok(stin[1] > 45 && rozpeti(stin) < 9, 'hluboký stín ' + stin); }
  const plech = bod(40, 80, 150);
  assert.ok(plech[2] - plech[0] > 75, 'modrá střecha ' + plech);
  const dlazba = bod(140, 158, 156);
  assert.ok(rozpeti(dlazba) < 9 && Math.abs(dlazba[1] - 152) < 9, 'dlažba ' + dlazba);
  const listi = bod(48, 74, 40);
  assert.ok(listi[1] - Math.max(listi[0], listi[2]) > 18, 'listí ' + listi);
  const bazen = bod(60, 175, 200);
  assert.ok(bazen[2] - bazen[0] > 120, 'bazén ' + bazen);
  const strecha = bod(178, 92, 66);
  assert.ok(strecha[0] - strecha[2] > 90, 'taška ' + strecha);
  assert.ok(bod(255, 255, 255)[0] < 240 && bod(0, 0, 0)[0] < 15);
});

test('Výřez pro domy a trávníky doplní další zdroj, když úřad kus nemá nebo mlčí', async () => {
  const n = 128, plny = c => { const a = new Uint8ClampedArray(4 * n * n); for (let i = 0; i < a.length; i += 4) a.set([...c, 255], i); return a; };
  const pulka = () => { const a = plny([255, 255, 255]); for (let j = 0; j < n; j++) for (let i = 0; i < n / 2; i++) a.set([90 + i % 7, 110, 70, 255], 4 * (j * n + i)); return a; };
  const ptano = [], zkus = o => slozVyrez(['br-sp', 'esri', 'us'], async id => { ptano.push(id); if (!o[id]) throw new Error('Služba mlčí.'); return o[id]; });
  const barva = (v, i, j) => [...v.rgba.subarray(4 * (j * n + i), 4 * (j * n + i) + 3)];
  // Guarulhos leží za hranicí obce São Paulo, její snímek je tam celý bílý.
  let v = await zkus({ 'br-sp': plny([255, 255, 255]), esri: plny([100, 120, 90]) });
  assert.equal(v.hlavni, 'esri');
  assert.ok(Math.abs(barva(v, 5, 5)[1] - 120) < 25);
  // Půlka chybí: levá zůstane úřadu, pravou doplní celosvětový snímek.
  v = await zkus({ 'br-sp': pulka(), esri: plny([200, 60, 60]) });
  assert.equal(v.hlavni, 'br-sp');
  assert.ok(barva(v, 10, 60)[1] > barva(v, 10, 60)[2] && barva(v, 120, 60)[0] > 150, 'každá půlka má svůj zdroj');
  // Služba neodpoví.
  v = await zkus({ esri: plny([100, 120, 90]) });
  assert.equal(v.hlavni, 'esri');
  // Úplný snímek žádný další dotaz nestojí a bez obou zdrojů snímek není.
  ptano.length = 0;
  await zkus({ 'br-sp': plny([100, 120, 90]), esri: plny([1, 200, 1]) });
  assert.deepEqual(ptano, ['br-sp']);
  assert.equal((await zkus({})).rgba, undefined);
});
