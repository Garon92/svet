// Z čeho mají stěny obyčejné domy, o kterých mapa mlčí: v Anglii z režných cihel, v Nové
// Anglii z prken, v Arménii z tufu. Podíly vycházejí ze značek building:material
// v OpenStreetMap (taginfo.geofabrik.de, ODbL) a jsou opravené tam, kde mapaři zapisují
// konstrukci schovanou pod omítkou. Hranice krajů i barvy jsou odhad.
import { generator, metry } from './prostor.js?v=d3991962';

// Procenta domů: režná cihla, prkna, kámen, případně kámen na činžácích, školách a úřadech. Zbytek má omítku.
const zeme = `
GBR 74 1 7;IRL 24 0 9;NLD 82 5 0;BEL 66 2 6;LUX 4 1 6;DNK 64 9 0;FRO 2 62 2;GRL 0 88 0;ISL 1 34 0;NOR 4 74 1;SWE 16 60 0;FIN 24 60 0;ALD 6 82 0
DEU 6 3 3;POL 10 5 1;CZE 3 3 2;SVK 5 5 2;HUN 4 1 2;AUT 1 8 3;CHE 1 14 5;LIE 0 12 3;SVN 2 4 3;HRV 5 1 5;SRB 13 1 1;ROU 9 6 1;MDA 9 0 30;BGR 13 1 5
UKR 36 5 0;BLR 28 24 0;RUS 32 42 0;LTU 20 28 1;LVA 18 36 1;EST 9 42 2;FRA 6 4 16;ESP 20 1 13;PRT 1 0 9;ITA 9 0 11;GRC 1 0 11;MLT 0 0 88 56;CYP 2 0 9
TUR 4 3 4;MKD 6 0 4;MNE 2 2 11;ALB 3 0 9;AND 0 3 58;ISR 0 0 10 5;PSX 0 0 60 50;JOR 0 0 60 62;LBN 0 0 24 14;SYR 2 0 22 18;IRQ 14 0 2;IRN 20 0 7;YEM 2 0 36;OMN 0 0 5
USA 30 46 3;CAN 34 42 4;AUS 60 19 2;NZL 28 48 1;ZAF 34 1 2;NAM 5 0 1;BWA 10 0 0;LSO 14 0 34;SWZ 12 0 5;ZWE 34 0 1;ZMB 6 0 0
COL 20 1 0;ARG 19 1 1;URY 18 1 1;CHL 14 26 0;BRA 6 3 0;PRY 10 2 0;GUY 2 60 0;SUR 4 56 0;BLZ 1 42 0;HND 3 9 0;CRI 0 15 0;NIC 2 14 0;PAN 0 8 0;CUB 1 11 0
DOM 0 13 0;HTI 0 10 1;JAM 2 16 1;TTO 10 8 0;BHS 0 22 0;BRB 0 32 6;PRI 0 4 0
KAZ 32 6 0;KGZ 13 2 0;MNG 11 20 0;UZB 9 0 0;TKM 9 0 0;TJK 5 0 2;GEO 12 6 7;ARM 0 0 54 64;AZE 3 0 38 40
JPN 0 17 0;KOR 30 1 0;THA 3 20 0;LAO 5 30 0;KHM 2 32 0;MMR 12 34 0;IDN 5 7 0;MYS 5 17 0;PHL 0 13 0;VNM 3 2 0;LKA 6 3 0;NPL 6 2 16;BTN 0 12 10
PNG 0 62 0;FJI 0 33 0;SLB 0 64 0;VUT 0 46 0;WSM 0 34 0;TON 0 38 0;KEN 5 1 30;ETH 0 1 10;TZA 4 0 3;CMR 6 15 0;GAB 2 40 0;COG 5 24 0;GNQ 0 28 0;COD 16 5 0;IND 5 1 5;MDG 4 26 0`;
const podily = {};
for (const q of zeme.trim().split(/[;\n]/)) { const [stat, ...p] = q.split(' '); podily[stat] = p.map(Number); }

// Kraje, které se od zbytku země liší. x je délka, y šířka, h metry nad mořem.
const okruh = (x, y, x0, y0, km) => Math.hypot((x - x0) * Math.cos(y0 * Math.PI / 180) * 111.32, (y - y0) * 110.57) < km;
const kraje = {
  GBR: (x, y) => y > 55.2 ? [13, 1, 28, 56, [0xa89f8e, 0x978e7e, 0xb7ac98, 0x8d867a, 0xb39c84]] : x < -5.4 && y > 54 ? [40, 0, 4] : okruh(x, y, -1.85, 51.85, 34) || okruh(x, y, -2.36, 51.38, 9) ? [6, 0, 80, 72, [0xdcc899, 0xd0bb8b, 0xe4d4ac, 0xc8b48a]] : okruh(x, y, -2.1, 54.1, 48) ? [12, 0, 66] :
    y < 51.2 && x < -3.4 ? [18, 0, 24] : x < -3.1 && y > 51.3 && y < 53.5 ? [30, 0, 20] : null,
  IRL: (x, y) => okruh(x, y, -6.27, 53.35, 16) ? [50, 0, 3] : null,
  BEL: (x, y) => y < 50.45 && x > 4.6 ? [26, 2, 40] : null,
  DEU: (x, y, h) => y > 53.4 || y > 52.35 && x < 10.9 || y > 51.5 && x < 7.9 ? [58, 1, 0] : y < 48 && h > 550 ? [0, 17, 1] : null,
  AUT: (x, y, h) => h > 650 ? [0, 24, 4] : null, CHE: (x, y, h) => h > 800 ? [0, 40, 8] : null, POL: (x, y, h) => h > 550 ? [2, 40, 2] : null, SVK: (x, y, h) => h > 600 ? [2, 26, 4] : null,
  ITA: (x, y, h) => y > 45.6 && h > 700 ? [0, 24, 26] : y > 44 && y < 45.2 && x > 8.8 && x < 12.4 ? [20, 0, 1] : y < 41.3 && x > 16 ? [0, 0, 26] : null,
  FRA: (x, y, h) => y > 49.85 && x > 1.4 ? [62, 0, 2] : x > .6 && x < 2.3 && y > 43 && y < 44.4 ? [36, 1, 6] : x < -1.4 && y > 47.2 ? [1, 3, 38] : x > 5.6 && y < 46.6 && h > 700 ? [0, 30, 20] : y < 46.3 && x > .4 && x < 4.6 ? [1, 2, 34] : null,
  ESP: (x, y) => x < -6.7 && y > 41.9 ? [3, 1, 42] : y < 38.2 ? [5, 0, 5] : null, PRT: (x, y) => y > 40.4 ? [1, 0, 28] : null,
  USA: (x, y) => x < -130 ? [1, 82, 1] : x < -116 && y > 41.4 ? [5, 82, 1] : x < -120 && y > 37 ? [3, 46, 1] : x < -114.5 ? [2, 0, 1] : x < -103 ? [17, 38, 4] : x < -93 && y < 37 ? [66, 15, 6] : y < 30.4 && x > -87.6 ? [5, 9, 0] :
    y < 37.2 ? [47, 37, 1] : x > -73.6 && y > 40.9 ? [9, 82, 2] : x > -80 ? [35, 48, 5] : [29, 60, 2],
  CAN: (x, y) => x > -67 ? [5, 88, 1] : x > -80 && y < 50 ? [44, 42, 6] : x > -90 ? [60, 27, 4] : x > -114.5 ? [10, 54, 2] : [3, 58, 3],
  AUS: (x, y) => y > -28.6 && x > 144 ? [32, 48, 0] : y < -39.5 ? [44, 42, 2] : null,
  CHL: (x, y) => y < -36.2 ? [4, 76, 0] : null, ARG: (x, y) => y < -40 ? [6, 40, 9] : null, BRA: (x, y) => y < -25 ? [12, 15, 0] : null,
  // V Jeruzalémě nařizuje kamenný obklad stavební předpis z dvacátých let.
  ISR: (x, y) => okruh(x, y, 35.215, 31.78, 9) ? [0, 0, 94, 92] : null, PSX: (x, y) => x < 34.6 ? [0, 0, 2] : okruh(x, y, 35.215, 31.78, 9) ? [0, 0, 94, 92] : null,
  SYR: (x, y) => okruh(x, y, 37.15, 36.2, 14) ? [0, 0, 72, 60] : null, HRV: (x, y, h) => y < 44.6 && h < 350 ? [0, 0, 38, 30] : null, MNE: (x, y) => y < 42.55 && x < 18.95 ? [0, 0, 46, 24] : null,
  IND: (x, y) => okruh(x, y, 70.92, 26.91, 9) ? [0, 0, 88, 80, [0xdcb778, 0xd0a866, 0xe4c48c]] : null, PER: (x, y) => okruh(x, y, -71.537, -16.398, 5) ? [1, 0, 34, 30, [0xeae6db, 0xe0dbce, 0xd6cfc2]] : null,
  NPL: (x, y, h) => h > 2300 ? [0, 5, 64, 60, [0xa89f92, 0x968e83, 0xb7afa2]] : null, ETH: (x, y) => y > 12.8 ? [0, 0, 40, 20] : null, MDG: (x, y, h) => h > 700 ? [30, 3, 0] : null,
  RUS: (x, y) => y > 59.2 || x > 60 ? [22, 44, 0] : null, TUR: (x, y) => y > 40.6 && x > 31 ? [3, 11, 3] : y < 38.4 && x > 36.6 ? [2, 0, 26, 14] : null,
};

// Barvy prken: w bílá, W lomená bílá, z žlutá, Z světle žlutá, f falunská červeň, F světlejší, s šedá, S tmavě šedá, b béžová,
// m modrošedá, M modrá, g šalvějová, G zelená, h hnědá, H tmavě hnědá, c dehtovaná černá, d D e holé dřevo, r cihlová.
const natery = { w: 0xeeede7, W: 0xe4e0d5, z: 0xddbd78, Z: 0xe9d7a6, f: 0x8a4236, F: 0x9d5140, s: 0xb9bab6, S: 0x878b89, b: 0xd6cdba, m: 0xa3b2b8, M: 0x7296ae,
  g: 0xa8b59d, G: 0x71917a, h: 0x7d5e47, H: 0x5c4839, c: 0x433e3a, d: 0x9b6f4c, D: 0x86644a, e: 0xa88059, r: 0xb7775c };
const prkna = {};
for (const [staty, barvy] of Object.entries({
  'SWE ALD': 'ffffFFzzZZwwwWsbbSmgH', FIN: 'ffFzzZZwwWbbbssSgmhH', NOR: 'wwwwwwWffFzZssSbmghHc', FRO: 'cccwwWsffgmz', GRL: 'fffFMMmzzgGw', ISL: 'wwwwWsssSffmMzgbbc',
  'RUS KAZ MNG KGZ': 'dDDeehhHGGMmZzwb', 'UKR BLR MDA': 'dDeehhzZZGgMmwWb', 'LTU LVA EST': 'zzZhhHdDDeGgwsfb', 'POL SVK CZE ROU SVN': 'dDDehhH', 'AUT CHE LIE DEU ITA FRA': 'dDDDehhHH',
  'USA CAN': 'wwwwWWbbbsssSSmmgZehf', 'AUS NZL': 'wwwWWbbbssmgZZhS', JPN: 'HHHhhcDSb', 'CHL ARG': 'zZwWfFgGmMrbsdD', 'BRA PRY': 'dDezZgMwb',
  'THA LAO KHM MMR IDN MYS': 'HhhDDDddeS', 'GUY SUR BLZ JAM TTO BHS BRB CUB DOM HTI HND NIC CRI PAN PRI': 'wwwWWZzmMgGrbdD', 'PNG FJI SLB VUT WSM TON PHL': 'dDDewWZgmMS',
})) for (const s of staty.split(' ')) prkna[s] = [...barvy].map(q => natery[q]);

// Lomový kámen a kvádry. Bez záznamu platí šedobéžový.
const kameny = { GBR: [0xb3a78f, 0xa59a86, 0xc0b498, 0x9b9486], ISR: [0xe6dabd, 0xdccfae, 0xeae0c8], MLT: [0xe0c894, 0xd8bd86, 0xe8d3a5], ARM: [0xc9a08c, 0xb58d80, 0xa58d84, 0xd2ab93, 0xb9a79a],
  FRA: [0xd2c4a3, 0xc6b793, 0xb9ac94, 0xdccfb0], PRT: [0xb3aea3, 0xa39e95, 0xbfb9ab], USA: [0xb3a691, 0xa39885, 0xc3b59b], YEM: [0xa58c6c, 0x93806a, 0xb89d78], AZE: [0xdccaa2, 0xd2bd90, 0xe4d5b3], LSO: [0xc09a6e, 0xae8b66, 0xcba97c],
  KEN: [0xb5a68c, 0xa69a86, 0xc2b294], ITA: [0xcdbd9d, 0xbcae94, 0xd8cab0], bez: [0xb9ac94, 0xaca08a, 0xc6baa0, 0xa1978a] };
for (const [s, vzor] of Object.entries({ IRL: 'PRT', PSX: 'ISR', JOR: 'ISR', LBN: 'ISR', SYR: 'ISR', CYP: 'MLT', MDA: 'AZE', ESP: 'PRT', AND: 'USA', HRV: 'ISR', MNE: 'ISR', GRC: 'ITA', TUR: 'ITA' })) kameny[s] = kameny[vzor];

// Domy, kterým obklad nezmění podobu oken. Školy a prodejny bývají z cihel, ne z prken.
const domky = ['omitka', 'vila', 'statek', 'prosty', 'novy', 'okenice', 'veranda', 'bungalov', 'mestsky'], verejne = ['skola', 'obchod'];
// Větší domy, které dostanou kámen jen tam, kde se jím obkládá všechno.
const velke = ['bytovy', 'letovisko', 'ustav', 'kancelare', 'pavlac', 'palac'];

// Město proslulé barvou nátěrů (kraje.js) má obkladů pětinu.
export function obkladKraje(stat, [lon, lat], nadMorem = 0, natrene = false) {
  const p = kraje[stat]?.(lon, lat, nadMorem) || podily[stat], k = natrene ? .002 : .01;
  return p && { cihla: p[0] * k, drevo: p[1] * k, kamen: p[2] * k, velke: (p[3] || 0) * k, prkna: prkna[stat], kameny: p[4] || kameny[stat] || kameny.bez };
}

// Barva odečtená z fotky nebo zapsaná v mapě, která vypadá jako cihla.
export function jakoCihla(c) {
  const r = c >> 16, g = c >> 8 & 255, b = c & 255;
  return r > 95 && r < 200 && r > g * 1.18 && r > b * 1.32 && g < b * 1.75;
}

// Domy jednoho bloku stavěl často tentýž stavitel. Blok má asi 90 metrů a jeho číslo
// nezáleží na tom, kde se přistálo.
function losBloku(profil, b, co) {
  const [lon, lat] = profil.bod || [0, 0], [x, z] = b.p[0], s = Math.cos(Math.round(lat) * Math.PI / 180);
  return generator([co, Math.floor((lon + x / metry(lat)) * s * 1228), Math.floor((lat - z / 110570) * 1228)])();
}

// Řadové domky jsou z režných cihel tam, kde se z nich staví i ostatní.
export const radovaCihla = (profil, b) => !profil.obklad || losBloku(profil, b, 'rada') < 1.2 * profil.obklad.cihla;

// Vrátí 'cihla', 'drevo', 'kamen' nebo nic. Známé stavivo, registr nebo sloh mají přednost.
export function obkladDomu(typ, profil, b, arch, c, v) {
  const o = profil.obklad, je = k => typ[k] === arch, verejny = verejne.some(je), velky = v > 12.5 || verejny || velke.some(je);
  if (!o || !verejny && !(o.velke && velky && velke.some(je)) && !domky.some(je) && !(arch === typ.posuvne && profil.stat === 'JPN')) return;
  if (b.material || b.zdivo || b.hrad || b.palac || b.pamatka || b.sloh || b.znama || b.rodic || b.greenhouse || b.typ === 'garage' || v > (o.velke ? 45 : 26)) return;
  const barva = b.omitka ?? b.barva;
  if (barva != null) return o.cihla >= .2 && jakoCihla(barva) ? 'cihla' : undefined;
  const los = generator(['obklad', b.id]), p = los() < .6 ? losBloku(profil, b, 'obklad') : los(), nizky = v <= 12.5, mlady = arch === typ.novy;
  if (velky && o.velke) return p < o.velke ? 'kamen' : undefined;
  const cihla = o.cihla * (nizky ? 1 : .6) * (mlady ? .7 : 1), kamen = verejny || profil.region === 'vysocina' ? 0 : o.kamen * (nizky ? 1 : .5) * (mlady ? .1 : c?.stred ? 1.25 : 1);
  // V sevřeném starém městě bránily dřevu předpisy proti požárům.
  const drevo = verejny || !nizky || arch === typ.mestsky ? 0 : o.drevo * (c?.stred ? .3 : 1) * (mlady ? .4 : 1);
  // Severské domky z prken mají vlastní typ, sem dojdou jen ty ostatní.
  const zbytek = profil.region === 'sever' && nizky ? Math.max(.2, 1 - o.drevo) : 1;
  if (p * zbytek < cihla) return 'cihla';
  if (p * zbytek < cihla + kamen) return 'kamen';
  if (zbytek === 1 && p < cihla + kamen + drevo) return 'drevo';
}
