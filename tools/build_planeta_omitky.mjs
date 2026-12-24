#!/usr/bin/env node
// Jakou barvu mívají stěny domů v jednotlivých zemích (assets/planeta/omitky-zeme.js).
//
// Použití: node tools/build_planeta_omitky.mjs <složka na stažené statistiky> [--jen-vypis]
//
// Zdroj: taginfo.geofabrik.de, četnost hodnot building:colour a building:material v OpenStreetMap
// (© přispěvatelé OpenStreetMap, ODbL). Stažené soubory zůstávají mimo repozitář, další spuštění
// je použije znovu. Barvu mapaři zapisují jen u malé části domů, často u těch nápadnějších.
// Výsledek je proto odhad, i když vychází ze skutečných záznamů.
import fs from 'node:fs';
import path from 'node:path';
import { barvaZMapy } from '../assets/planeta/barvy-mapy.js';

const HLAVICKA = { 'User-Agent': 'AtlasSvetaGlobus/1.0 (static educational website)' };
const MIST = 24, VZORNIK = 50;
const koren = path.dirname(path.dirname(new URL(import.meta.url).pathname));

export function naLab(rgb) {
  const [r, g, b] = [16, 8, 0].map(k => { const v = (rgb >> k & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
export function zLab([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .reduce((v, c) => { const k = Math.max(0, Math.min(1, c)); return v * 256 + Math.round(255 * (k <= .0031308 ? 12.92 * k : 1.055 * k ** (1 / 2.4) - .055)); }, 0);
}

// Značky v Česku jsou skoro dvakrát sytější a tmavší než omítky změřené na fotkách Prahy.
// Nápadný dům si o zápis řekne spíš než béžový. Sytost se proto násobí a tmavé tóny zesvětlí.
export function nater([L, a, b], sila = 1) {
  a *= sila; b *= sila;
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  // Světle žlutá má na obrazovce nádech do zelena, nátěr ne.
  if (h > 98 && h < 128 && L > .8) { h = 98 + (h - 98) * .25; a = C * Math.cos(h * Math.PI / 180); b = C * Math.sin(h * Math.PI / 180); }
  const mez = h < 55 ? .11 : h < 105 ? .105 : h < 170 ? .07 : h < 290 ? .066 : .062, k = .68;
  const D = C <= k * mez ? C : mez * (k + (1 - k) * Math.tanh((C / mez - k) / (1 - k)));
  if (L < .74) L = .74 - (.74 - L) * .7;
  // Bílá omítka odráží asi čtyři pětiny světla a bývá teplejší než bílá na obrazovce.
  const teplo = C < .02 && L > .85 ? .004 : 0;
  return [Math.min(.957, L), C ? a * D / C : 0, (C ? b * D / C : 0) + teplo];
}

async function stahni(slozka) {
  fs.mkdirSync(slozka, { recursive: true });
  const kraje = (await (await fetch('https://download.geofabrik.de/index-v1-nogeom.json', { headers: HLAVICKA })).json()).features.map(f => f.properties)
    .filter(p => p['iso3166-1:alpha2']).map(p => [p['iso3166-1:alpha2'], (p.parent ? p.parent + ':' : '') + p.id]);
  const ukoly = ['building:colour', 'building:material'].flatMap(klic => kraje.map(([iso, kraj]) => ({ klic, iso, kraj })));
  const jedna = async () => {
    for (let u; (u = ukoly.pop());) {
      const soubor = path.join(slozka, u.klic.replace(':', '_') + '--' + u.iso.join('-').slice(0, 60) + '.json');
      if (fs.existsSync(soubor)) continue;
      const odpoved = await fetch(`https://taginfo.geofabrik.de/${u.kraj}/api/4/key/values?key=${encodeURIComponent(u.klic)}&filter=all&sortname=count&sortorder=desc&rp=999&page=1&format=json`, { headers: HLAVICKA }).catch(() => null);
      if (!odpoved?.ok) { console.log('nestaženo', u.kraj, u.klic); continue; }
      const d = await odpoved.json();
      fs.writeFileSync(soubor, JSON.stringify({ iso: u.iso, kraj: u.kraj, celkem: d.total, v: d.data.map(q => [q.value, q.count]) }));
    }
  };
  await Promise.all([jedna(), jedna(), jedna()]);
}

const cti = (slozka, klic) => fs.readdirSync(slozka).filter(f => f.startsWith(klic + '--')).sort().map(f => JSON.parse(fs.readFileSync(path.join(slozka, f))));
// Odstín režné cihly. Kde se z ní staví, patří tyto barvy cihlovým domům, ne omítce.
const cihlova = ([L, a, b]) => { const C = Math.hypot(a, b), h = Math.atan2(b, a) * 180 / Math.PI; return h > 18 && h < 68 && C > .04 && L > .34 && L < .68; };

// „white“ napíše mapař i ke krémovému domu. Kód barvy bývá odečtený z fotky, má proto větší váhu.
const presna = t => /^#?[0-9a-f]{6}$/i.test(t.trim()) && !/^#?(ffffff|000000|808080|c0c0c0|d3d3d3|a9a9a9|ff0000|a52a2a|ffff00|f5f5dc)$/i.test(t.trim());

// Barvy jedné země: sloučené názvy a kódy, bez cihel.
function rozdeleni(hodnoty, podilCihel, sila) {
  const v = new Map();
  let celkem = 0;
  for (const [text, n] of hodnoty) { const c = barvaZMapy(text); if (c === undefined) continue; celkem += n; const q = v.get(c) || [0, 0]; q[presna(text) ? 0 : 1] += n; v.set(c, q); }
  // Jeden mapař umí jednou barvou označit celé sídliště. Odmocnina jeho hlas zeslabí.
  // Skoro černá stěna je většinou omyl nebo střecha.
  const r = [...v].map(([c, [kod, jmeno]]) => ({ lab: naLab(c), w: kod ** .75 + .35 * jmeno ** .75 })).filter(q => q.lab[0] > .42);
  const suma = f => r.reduce((s, q) => s + (f(q) ? q.w : 0), 0), vse = suma(() => true);
  const cihly = suma(q => cihlova(q.lab)), ubrat = cihly ? 1 - Math.min(.9, podilCihel * vse / cihly) : 1;
  for (const q of r) if (cihlova(q.lab)) q.w *= ubrat;
  const soucet = suma(() => true) || 1;
  return { n: celkem, nej: Math.max(0, ...[...v.values()].map(q => q[0] + q[1])) / (celkem || 1), r: r.map(q => ({ lab: nater(q.lab, sila), w: q.w / soucet })) };
}

// Vážené shluky. Začínají u nejčastější barvy a pak vždy u té, která je od dosavadních nejdál.
function shluky(r, k) {
  const vzd = (a, b) => (a[0] - b[0]) ** 2 + 2.6 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  const stredy = [[...r].sort((a, b) => b.w - a.w)[0].lab];
  while (stredy.length < Math.min(k, r.length)) stredy.push(r.reduce((m, q) => { const s = q.w * Math.min(...stredy.map(c => vzd(c, q.lab))); return s > m.s ? { s, lab: q.lab } : m; }, { s: -1 }).lab);
  let skupiny;
  for (let i = 0; i < 40; i++) {
    skupiny = stredy.map(() => [0, 0, 0, 0]);
    for (const { lab, w } of r) { let j = 0, m = Infinity; stredy.forEach((c, i) => { const d = vzd(c, lab); if (d < m) { m = d; j = i; } }); const s = skupiny[j]; s[0] += w; for (let i = 0; i < 3; i++) s[i + 1] += w * lab[i]; }
    skupiny.forEach((s, j) => { if (s[0]) stredy[j] = [s[1] / s[0], s[2] / s[0], s[3] / s[0]]; });
  }
  return stredy.map((lab, j) => ({ lab, w: skupiny[j][0] })).filter(q => q.w > 0).sort((a, b) => b.w - a.w);
}
// Rozdělí místa v paletě podle vah, zbytek dostanou největší zlomky.
function mista(s, n) {
  const soucet = s.reduce((v, q) => v + q.w, 0), m = s.map(q => ({ ...q, k: Math.floor(q.w / soucet * n), z: q.w / soucet * n % 1 }));
  let zbyva = n - m.reduce((v, q) => v + q.k, 0);
  for (const q of [...m].sort((a, b) => b.z - a.z)) if (zbyva-- > 0) q.k++;
  return m.filter(q => q.k);
}

// Země, kde se staví podobně: seznam, násobek sytosti a nejvyšší podíl pestrých domů.
// Kde je záznamů málo nebo jsou z jednoho importu, napoví ostatní země kraje.
const kraje = [
  ['MEX CUB DOM PRI PAN VEN NIC HND SLV CRI GTM COL ECU PER BOL PRY ARG URY CHL BRA BLZ GUY SUR HTI JAM BHS TTO BRB LCA VCT GRD DMA ATG KNA CUW ABW BMU TCA CYM VGB VIR AIA MSR BLM MAF SXM', .92, .27],
  ['IND BGD LKA PAK NPL MDV BTN', .88, .2], ['IDN MYS THA VNM PHL KHM LAO MMR BRN TLS SGP', .8, .16], ['JPN KOR TWN PRK CHN MNG HKG MAC', .68, .07],
  ['DZA EGY IRQ IRN AFG LBY TUN SAU OMN ARE QAT BHR KWT JOR PSX ISR SYR MAR YEM MRT SAH', .8, .07], ['KAZ KAB KGZ UZB TKM TJK AZE ARM GEO', .75, .1],
  ['TUR CYP CYN LBN ITA ESP PRT GRC HRV SMR VAT MLT ALB MNE MCO AND GIB', .8, .13], ['CZE SVK POL AUT DEU CHE HUN SVN ROU UKR BLR LTU LVA EST MDA RUS SRB BIH MKD BGR KOS LUX LIE', .6, .08],
  ['ISL NOR SWE FIN ALD DNK FRO GRL', .7, .12], ['GBR IRL NLD BEL FRA IMN JEY GGY', .62, .07], ['USA CAN AUS NZL', .62, .05],
  ['KEN UGA TZA RWA ETH BDI SDS ERI DJI SOM SOL SDN MLI NER TCD BFA SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA CMR CAF COD COG GAB GNQ AGO ZMB ZWE MWI MOZ BWA NAM ZAF LSO SWZ MDG COM MUS SYC CPV STP', .85, .16],
  ['PNG FJI SLB VUT WSM TON KIR TUV NRU PLW FSM MHL NCL PYF COK NIU WLF ASM GUM MNP', .88, .18],
].map(([staty, ...q]) => [staty.split(' '), ...q]);
// Ruční odhad, který dorovná chybějící záznamy: vápno, pouštní kámen, prach Sahelu, pestrý Karibik.
const rucne = [
  ['LBY TUN SAU OMN ARE QAT BHR KWT BTN GRC', [0xf8f4e9, 0xf1e9d8, 0xfbf8f0, 0xe9dcc3, 0xf4eddd]],
  ['JOR PSX ISR SYR MLT MAR LBN', [0xe9dcc0, 0xdfcda8, 0xf1e8d4, 0xd8c297, 0xe6d6b5]],
  ['MEX CUB DOM PRI PAN VEN NIC HND SLV CRI BLZ GUY SUR HTI JAM TTO BRB LCA VCT GRD DMA ATG KNA CUW ABW CPV', [0xf0c06a, 0xd98568, 0xf6e7cb, 0xc97560, 0x9cc3bb, 0xefcf9c, 0xf4efe2, 0xe9dcc3]],
  ['GTM COL ECU PER BOL PRY', [0xf7f1e3, 0xf2e6cd, 0xe8cfa6, 0xf5ead6, 0xdcb68a]],
  ['MLI NER TCD BFA MRT SDN SEN GMB ERI SDS', [0xd9c6a5, 0xcdb895, 0xe5d9c1, 0xc8a47e, 0xbdb6a8, 0xd8bd93, 0xe8dfcd, 0xb7b1a3]],
  ['EGY IRQ IRN AFG PAK YEM DJI SOM SOL SAH DZA', [0xd8b18a, 0xf1d6ad, 0xe6bf94, 0xecdec5, 0xe4d6bb]],
  ['FRA', [0xe8dcc0, 0xe2d3b3, 0xeee3cb, 0xd8c9a8, 0xe9dfca]],
  ['NPL', [0xb5694a, 0xc98a63, 0xe9dcc3, 0xd9a878, 0xc27a58]],
];
const PODIL_RUCNE = .5;

const vzd = (a, b) => (a[0] - b[0]) ** 2 + 2.6 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
const soucet = v => v.reduce((s, x) => s + x, 0), naJedna = v => { const s = soucet(v) || 1; return v.map(x => x / s); };

export async function palety(slozka) {
  if (!fs.existsSync(slozka) || fs.readdirSync(slozka).length < 150) await stahni(slozka);
  const info = JSON.parse(fs.readFileSync(path.join(koren, 'data', 'staty_info.json'))), iso3 = {}, kam = {};
  for (const [kod, s] of Object.entries(info)) if (s.iso2) (iso3[s.iso2.toUpperCase()] ??= []).push(kod);
  for (const kraj of kraje) for (const kod of kraj[0]) kam[kod] = kraj;
  const cihly = {}, zeme = {};
  for (const q of cti(slozka, 'building_material')) { const vse = q.v.reduce((s, [, n]) => s + n, 0); cihly[q.kraj] = vse > 300 ? q.v.reduce((s, [t, n]) => s + (/brick|masonry/.test(t) ? n : 0), 0) / vse : .1; }
  for (const q of cti(slozka, 'building_colour')) {
    // Výpis zemí Zálivu obsahuje i Saúdskou Arábii, v seznamu kódů ale chybí.
    const kody = q.iso.concat(q.iso.includes('QA') ? ['SA'] : []).flatMap(iso => iso3[iso] || []).filter(k => kam[k]);
    if (!kody.length) continue;
    const r = rozdeleni(q.v, cihly[q.kraj] ?? .1, kam[kody[0]][1]);
    if (r.n >= 20) for (const kod of kody) zeme[kod] ??= r;
  }
  const odhady = rucne.map(([staty, barvy]) => ({ staty: staty.split(' '), r: barvy.map(c => ({ lab: nater(naLab(c), .9), w: 1 / barvy.length })) }));

  // Společný vzorník: shluky přes všechny země, každá má nejvýš stejný hlas.
  const vsechny = new Map();
  for (const z of new Set([...Object.values(zeme), ...odhady])) { const vaha = Math.min(1, (z.n ?? 200) / 1500) ** .5; for (const q of z.r) { const k = q.lab.map(v => Math.round(v * 200) / 200).join(), s = vsechny.get(k); if (s) s.w += q.w * vaha; else vsechny.set(k, { lab: q.lab, w: q.w * vaha }); } }
  const vzornik = shluky([...vsechny.values()], VZORNIK).map(q => q.lab).sort((a, b) => b[0] - a[0]);
  const vektor = r => { const v = vzornik.map(() => 0); for (const q of r) { let j = 0, m = Infinity; vzornik.forEach((c, i) => { const d = vzd(c, q.lab); if (d < m) { m = d; j = i; } }); v[j] += q.w; } return v; };
  const tmava = vzornik.map(([L]) => L < .62), pestra = vzornik.map(([, a, b], j) => { const C = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360; return !tmava[j] && C > (h > 62 && h < 105 ? .085 : h > 40 && h <= 62 ? .066 : .04); });
  // Jedna barva nejvýš na pětině domů, tmavé a pestré jen do stropu kraje.
  const zkrot = (v, stropPestrych) => {
    let r = naJedna(v);
    const omez = (co, mez) => { const s = soucet(r.filter((_, j) => co[j])); if (s > mez) r = r.map((x, j) => co[j] ? x * mez / s : x * (1 - mez) / (1 - s)); };
    for (let i = 0; i < 8; i++) { r = naJedna(r.map((x, j) => Math.min(x, tmava[j] ? .035 : pestra[j] ? Math.max(.03, stropPestrych / 4) : .2))); omez(tmava, .06); omez(pestra, stropPestrych); }
    return r;
  };
  const ven = {};
  for (const [staty, , strop] of kraje) {
    const vlastni = Object.fromEntries(staty.filter(k => zeme[k]).map(k => [k, zkrot(vektor(zeme[k].r), strop)]));
    const obvykle = vzornik.map(() => 0), hotove = new Set();
    for (const k of Object.keys(vlastni)) if (!hotove.has(zeme[k])) { hotove.add(zeme[k]); const vaha = Math.min(1, zeme[k].n / 1200) ** .5 * (zeme[k].nej > .6 ? .3 : 1); vlastni[k].forEach((x, j) => { obvykle[j] += x * vaha; }); }
    const prumer = naJedna(obvykle);
    for (const k of staty) {
      // Česko má omítky změřené na fotkách pražských ulic (oblasti.js).
      if (!info[k] || k === 'CZE') continue;
      const z = zeme[k], sam = z ? Math.max(.1, .92 * z.n / (z.n + 250) - 1.1 * Math.max(0, z.nej - .45)) : 0;
      const o = odhady.find(q => q.staty.includes(k)), odhad = o && vektor(o.r);
      const v = zkrot(prumer.map((x, j) => (1 - sam) * (odhad ? x * (1 - PODIL_RUCNE) + odhad[j] * PODIL_RUCNE : x) + (z ? sam * vlastni[k][j] : 0)), strop);
      ven[k] = { n: z?.n || 0, sam, paleta: mista(v.map((w, j) => ({ j, w })), MIST).map(q => [q.j, q.k]) };
    }
  }
  return { vzornik: vzornik.map(zLab), zeme: ven };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const { vzornik, zeme } = await palety(process.argv[2]), hex = c => c.toString(16).padStart(6, '0');
  if (process.argv.includes('--jen-vypis')) console.log(JSON.stringify(Object.fromEntries(Object.entries(zeme).map(([k, q]) => [k, { n: q.n, sam: q.sam, p: q.paleta.map(([j, m]) => [hex(vzornik[j]), m]) }]))));
  else {
    const znak = j => String.fromCharCode(j < 26 ? 97 + j : 65 + j - 26), radky = new Map();
    // Země se stejnými barvami sdílejí jeden řádek.
    for (const kod of Object.keys(zeme).sort()) { const z = zeme[kod].paleta.map(([j, m]) => znak(j).repeat(m)).join(''); radky.set(z, [...(radky.get(z) || []), kod]); }
    fs.writeFileSync(path.join(koren, 'assets', 'planeta', 'omitky-zeme.js'), `// Vytvořil tools/build_planeta_omitky.mjs, neupravovat ručně. © přispěvatelé OpenStreetMap, ODbL.
// Barvy omítek podle záznamů building:colour. Písmeno je místo ve vzorníku, každá země má ${MIST} písmen:
// čím častější barva, tím víckrát se opakuje.
const vzornik = [${vzornik.map(c => '0x' + hex(c)).join(', ')}];
const zeme = {};
for (const radek of '${[...radky].map(([z, k]) => k.join(' ') + ':' + z).join(';')}'.split(';')) {
  const [staty, barvy] = radek.split(':'), paleta = [...barvy].map(z => { const k = z.charCodeAt(0); return vzornik[k > 96 ? k - 97 : k - 39]; });
  for (const s of staty.split(' ')) zeme[s] = paleta;
}
export const omitkyZeme = stat => zeme[stat];
`);
    console.log(Object.keys(zeme).length, 'zemí,', radky.size, 'palet,', vzornik.length, 'barev');
  }
}
