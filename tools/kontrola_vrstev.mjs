#!/usr/bin/env node
// Kontrola bodových vrstev (dávka 541): platné souřadnice (K291), dvě ikony na stejném místě (K266), stát z podtitulku
// karty (K267), délka textů karet pro čtení dětmi (K268), časté překlepy (K269), ke každé vrstvě dlaždice v Objevuj,
// legenda a ikona v seznamu vrstev (K272) a jedna věc = jedna ikonka (dávka 550). Jen čte soubory, nic nestahuje.
// Spuštění z kořene repozitáře: node tools/kontrola_vrstev.mjs   (chyby → návratový kód 1)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nactiVrstvy } from './nacti_vrstvy.mjs';

const KOREN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cti = (soubor) => fs.readFileSync(path.join(KOREN, soubor), 'utf8');
const { SADY, SADY2, OBJEVUJ, NA_GLOBU, STARE_POLOZKY, VZHLED } = await nactiVrstvy();
const VSECHNY = { ...SADY, ...SADY2 };

const chyby = [];
const varovani = [];
const chyba = (t) => chyby.push(t);

// ---------------------------------------------------------------- souřadnice a body na sobě (K291, K266)
for (const [sada, d] of Object.entries(VSECHNY)) {
  const mista = new Map();
  for (const b of d.body || []) {
    const [nazev, bod] = b;
    const [lng, lat] = Array.isArray(bod) ? bod : [];
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90 || (lng === 0 && lat === 0)) {
      chyba(`${sada}: ${nazev} – neplatné souřadnice ${JSON.stringify(bod)}`);
      continue;
    }
    const klic = `${lng.toFixed(4)},${lat.toFixed(4)}`; // do ~10 m – ikony by se úplně překryly
    if (mista.has(klic)) chyba(`${sada}: ${nazev} a ${mista.get(klic)} leží na stejném místě (${klic})`);
    else mista.set(klic, nazev);
  }
}

// ---------------------------------------------------------------- stát z podtitulku (K267)
// Podtitulek karty „Peru · …“: bod musí ležet v tom státě nebo jeho zámořském území (hrubé hranice – u pobřeží
// a ostrovů tolerance 120 km). Moře a oceány mají v podtitulku světadíl, ne stát; malé ostrovy v hrubých hranicích chybí.
const info = JSON.parse(cti('data/staty_info.json'));
const hranice = JSON.parse(cti('data/staty_hruby.json'));
const podleJmena = new Map(Object.entries(info).map(([id, s]) => [s.name, id]));
for (const [jmeno, id] of [['USA', 'USA'], ['Velká Británie', 'GBR'], ['Anglie', 'GBR'], ['Skotsko', 'GBR'], ['Wales', 'GBR'], ['Severní Irsko', 'GBR'],
  ['Spojené státy', 'USA'], ['Jižní Korea', 'KOR'], ['Severní Korea', 'PRK'], ['Kongo (DR)', 'COD'], ['DR Kongo', 'COD']]) if (!podleJmena.has(jmeno)) podleJmena.set(jmeno, id);
const BEZ_STATU = new Set(['moreOceany']);
const MALE_OSTROVY = new Set(['Vánoční ostrov']);
const tvary = new Map();
for (const f of hranice.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
  // Zámořská území (Grónsko, Guam…) se počítají i ke státu, kterému patří.
  for (const id of [f.properties.id, podleJmena.get(info[f.properties.id]?.sov)].filter(Boolean)) tvary.set(id, [...(tvary.get(id) || []), ...polys]);
}
function vPolygonu([x, y], poly) {
  let uvnitr = false;
  for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) uvnitr = !uvnitr;
    }
  }
  return uvnitr;
}
function vzdalenostKm([x, y], polys) {
  const k = Math.cos((y * Math.PI) / 180);
  let min = Infinity;
  for (const poly of polys) for (const ring of poly) for (let i = 1; i < ring.length; i += 1) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    const dx = (bx - ax) * k;
    const dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1, (((x - ax) * k) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
    min = Math.min(min, Math.hypot((x - ax) * k - t * dx, y - ay - t * dy));
  }
  return min * 111;
}
let staty = 0;
for (const [sada, d] of Object.entries(VSECHNY)) {
  if (BEZ_STATU.has(sada)) continue;
  for (const b of d.body || []) {
    if (MALE_OSTROVY.has(b[0])) continue;
    const stat = String(b[5] || '').split(' · ')[0].trim();
    const id = podleJmena.get(stat);
    if (!id || !tvary.has(id) || !Array.isArray(b[1])) continue;
    staty += 1;
    const polys = tvary.get(id);
    if (polys.some((p) => vPolygonu(b[1], p))) continue;
    const km = vzdalenostKm(b[1], polys);
    if (km > 120) chyba(`${sada}: ${b[0]} – podle podtitulku leží ve státě ${stat}, ale bod je ${Math.round(km)} km za jeho hranicí`);
  }
}

// ---------------------------------------------------------------- texty karet: délka a překlepy (K268, K269)
const NEJVIC_ZNAKU = 400;
const PREKLEPY = [
  [/\bvyjímk/i, 'výjimka'], [/\bvýjímk/i, 'výjimka'], [/\bzdřejm/i, 'zřejmě'], [/\babysme\b/i, 'abychom'], [/\bbysme\b/i, 'bychom'],
  [/\bmněst/i, 'měst…'], [/\bmněl/i, 'měl'], [/\bdýky\b/i, 'díky'], [/\bjesli\b/i, 'jestli'], [/\bkdyš\b/i, 'když'], [/\bnejní\b/i, 'není'],
  [/\bvemi\b/i, 'velmi'], [/\bpoužítí/i, 'použití'], [/\bnejvětčí/i, 'největší'], [/\bkterej\b/i, 'který'], [/\bprotožeže\b/i, 'protože'],
  [/ {2,}/, 'dvě mezery za sebou'], [/ [,.;:!?](?!\d)/, 'mezera před interpunkcí'], [/\.\.(?!\.)/, 'dvě tečky'], [/,,/, 'dvě čárky'],
  [/\b(a|se|je|na|v|to|ve|z|že)\s+\1\b/i, 'zdvojené slovo'],
];
const texty = [];
for (const [sada, d] of Object.entries(VSECHNY)) for (const b of d.body || []) if (typeof b[3] === 'string') texty.push([`${sada}: ${b[0]}`, b[3]]);
for (const [kde, t] of texty) {
  if (t.length > NEJVIC_ZNAKU) chyba(`${kde} – text karty má ${t.length} znaků (nejvýš ${NEJVIC_ZNAKU}, ať ho dítě dočte)`);
  for (const [re, oprava] of PREKLEPY) if (re.test(t)) chyba(`${kde} – překlep? „${t.match(re)[0]}“ (${oprava})`);
}

// ---------------------------------------------------------------- dlaždice, legenda a ikona (K272)
const app = cti('assets/app.js');
const blok = (zacatek, konec) => { const i = app.indexOf(zacatek); return i < 0 ? '' : app.slice(i, app.indexOf(konec, i)); };
const vrstvy = blok('const VRSTVY = [', '\n];');
const legendy = blok('const LEGENDY = {', '\n};');
const ikony = blok('const IKONY_VRSTEV = {', '};');
// Vrstva má v nabídce dlaždici, nebo (od dávky 549) přepínač v Objevuj → Na glóbu.
const dlazdice = new Set([...OBJEVUJ.flatMap((s) => s.polozky.map((p) => p[3])), ...NA_GLOBU.flatMap((g) => g.vrstvy)]);
for (const sada of Object.keys(VSECHNY)) {
  const chybi = [];
  // Vrstva v seznamu může mít jiné id než sada bodů (jezeraSveta → modul jezera).
  const id = new RegExp(`id: '(\\w+)'[^}]*modul: '${sada}'`).exec(vrstvy)?.[1] || sada;
  if (!new RegExp(`id: '${id}'`).test(vrstvy)) chybi.push('v seznamu vrstev');
  if (!new RegExp(`\\n  ${id}: \\['`).test(legendy)) chybi.push('legenda');
  if (!new RegExp(`\\b${id}: '`).test(ikony)) chybi.push('ikona');
  if (!dlazdice.has(sada) && !dlazdice.has(id)) chybi.push('dlaždice nebo přepínač Na glóbu');
  if (chybi.length) chyba(`vrstva ${sada}: chybí ${chybi.join(', ')}`);
}

// ---------------------------------------------------------------- jedna věc = jedna ikonka (dávka 550)
// Na stránce Na glóbu (i ve Vzhledu mapy) se žádná ikonka neopakuje a dlaždice, která zapíná vrstvu (i stará z doby
// před Listem v Oblíbených), má stejnou ikonku jako přepínač – legenda a štítek ji berou z IKONY_VRSTEV taky.
const IKONY = Function(`return (${ikony.slice(ikony.indexOf('{'))}})`)();
const AKTIVNI = Function(`return (${/const AKTIVNI_VRSTVA = (\{[^}]*\})/.exec(app)[1]})`)();
for (const g of [...NA_GLOBU, { nazev: 'Vzhled mapy', vrstvy: VZHLED }]) {
  const ik = g.vrstvy.map((id) => IKONY[id]).filter(Boolean);
  const dvakrat = [...new Set(ik.filter((x, i) => ik.indexOf(x) !== i))];
  if (dvakrat.length) chyba(`Na glóbu → ${g.nazev}: ikonka ${dvakrat.join(' ')} je na stránce víckrát`);
}
for (const [ikona, nazev, , klic] of [...OBJEVUJ.flatMap((s) => s.polozky), ...STARE_POLOZKY]) {
  const id = AKTIVNI[klic] || klic;
  if (IKONY[id] && IKONY[id] !== ikona) chyba(`dlaždice ${nazev}: ikonka ${ikona}, vrstva ${id} má v přepínači a legendě ${IKONY[id]}`);
}
for (const [, id, ikona] of blok('const VRSTVA_REKORDU = {', '\n};').matchAll(/['"\w-]+: \[['"](\w+)['"], ['"](\S+) /g)) {
  if (IKONY[id] && IKONY[id] !== ikona) chyba(`VRSTVA_REKORDU: tlačítko vrstvy ${id} má ${ikona}, přepínač ${IKONY[id]}`);
}

const bodu = Object.values(VSECHNY).reduce((a, d) => a + (d.body || []).length, 0);
console.log(`Vrstev ${Object.keys(VSECHNY).length}, bodů ${bodu}, textů karet ${texty.length}, bodů se státem v podtitulku ${staty}.`);
for (const v of varovani) console.log(`  ⚠️ ${v}`);
for (const c of chyby) console.log(`  ✗ ${c}`);
if (chyby.length) {
  console.log(`Chyb: ${chyby.length}`);
  process.exit(1);
}
console.log('Vrstvy v pořádku ✔');
