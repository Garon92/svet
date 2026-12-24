// Kůlny, garáže a jiné drobné stavby u domů. Mapa je často zakreslí bez druhu, takže
// vycházely jako omítnuté kostky v barvě domu bez dveří a bez střechy. Stavivo, střecha
// i barva jsou odhad podle země, údaj z mapy nebo registru má přednost.
import { generator } from './prostor.js?v=32f0e40e';
import { svepomoc } from './slepa-pole.js?v=32f0e40e';

const drobne = new Set(['shed', 'hut', 'garage', 'garages']);

// Váhy dřeva, zdiva a plechu.
const vahy = {
  SWE: [88, 7, 5], NOR: [90, 5, 5], FIN: [90, 6, 4], ISL: [30, 20, 50], DNK: [74, 20, 6], EST: [78, 16, 6], LVA: [74, 18, 8], LTU: [66, 26, 8],
  GBR: [56, 34, 10], IRL: [44, 42, 14], NLD: [42, 54, 4], BEL: [36, 58, 6], LUX: [38, 56, 6], FRA: [32, 58, 10], DEU: [44, 48, 8], AUT: [54, 38, 8],
  CHE: [54, 38, 8], CZE: [42, 46, 12], SVK: [38, 48, 14], POL: [40, 44, 16], HUN: [32, 54, 14], SVN: [46, 44, 10], HRV: [24, 64, 12],
  USA: [72, 10, 18], CAN: [78, 8, 14], AUS: [22, 18, 60], NZL: [40, 18, 42], JPN: [14, 16, 70], KOR: [10, 38, 52], TWN: [8, 32, 60],
  ITA: [16, 72, 12], ESP: [12, 76, 12], PRT: [10, 78, 12], GRC: [12, 72, 16], MLT: [4, 90, 6], CYP: [8, 76, 16], ISR: [18, 58, 24],
  RUS: [56, 26, 18], BLR: [54, 34, 12], UKR: [38, 48, 14], KAZ: [34, 40, 26], TUR: [18, 60, 22], CHL: [60, 20, 20], ARG: [18, 56, 26], URY: [20, 56, 24],
}, obvykle = [28, 50, 22];

const drevene = {
  USA: [0xe6e2d8, 0xa8a294, 0x8a6d52, 0x7a3b30, 0x9b8d78, 0xc7c0ae], CAN: [0xd8d4c9, 0x9a9486, 0x86694e, 0x74392f, 0x8f826e],
  SWE: [0x7d3a2d, 0x86402f, 0x7d3a2d, 0x6f5a45, 0x8d8a80, 0x3d3a36], NOR: [0x7a3a2d, 0x86402f, 0x5f5a50, 0xd6d1c4, 0x6b543f], FIN: [0x7d3a2d, 0x86402f, 0x8b7a5e, 0x6f5a45],
  DNK: [0x34312e, 0x3f3a35, 0x6b5440, 0x8a7357, 0x7a3b2e, 0x8f8a7f], GBR: [0x76583f, 0x8a6a49, 0x66503b, 0x5d6650, 0x8f8371], IRL: [0x76583f, 0x8a6a49, 0x66503b, 0x5f6853],
}, drevo = [0x7a5f46, 0x6a513b, 0x8a7156, 0x5c4837, 0x958772, 0x857b6c];
const omitky = [0xd8d3c7, 0xc9c5bb, 0xe3ddd0, 0xbab6ac, 0xd2c9b4, 0xaeaba3], plechy = [0x9aa3a4, 0xb6b8b1, 0x8b9693, 0xa8a08e, 0x6d7d72, 0x7f8790];

// Je b drobná stavba u domu? pocet = kolik staveb je v okolí, samotu v horách kůlnou neděláme.
// Výška pět metrů bez měření znamená v dlaždici „nevíme“.
export function jeKulna(b, { m2, v, primo, podlaha, celek, pocet = 0, stat }) {
  if (celek || podlaha > 0 || b.rodic || b.rodicTyp || b.naTele || b.kamen || b.hrad || b.greenhouse || b.diry?.length || b.pruceli || b.obchody?.length || m2 > 60 || v > 4.6 && (primo || v !== 5)) return false;
  if (drobne.has(b.typ)) return true;
  // V chudší zemi bývá malý domek celé bydlení, ne přístavek.
  return (!b.typ || b.typ === 'yes') && !b.jmeno && !b.name && !b.levels && !primo && !b.zdivo && !b.rozsahPater && m2 >= 3.4 && m2 < 38 &&
    pocet >= 6 && !(b.dotyk > .25) && svepomoc(stat) === 0;
}

export function vzhledKulny(b, { m2, delka, sirka, stat, cihla = 0, stred = false }) {
  const los = generator(['kulna', b.id]), [a, c, e, f] = [los(), los(), los(), los()];
  let [d, z, p] = vahy[stat] || obvykle;
  const garaz = b.typ ? b.typ.startsWith('garage') : m2 >= 13 && sirka >= 2.4 && sirka < 7.2 && delka / sirka > 1.25 && delka / sirka < 2.9 && a < .5;
  // Mezi činžáky ve vnitrobloku stojí spíš zděná garáž než zahradní kůlna.
  if (garaz) { z += .5 * d; d *= .5; }
  if (stred) { z += .7 * d; d *= .3; }
  const q = c * (d + z + p), stena = b.material ? undefined : q < d ? 'wood' : q < d + z ? (e < cihla ? 'brick' : 'plaster') : 'metal';
  const paleta = { wood: drevene[stat] || drevo, plaster: omitky, metal: plechy }[stena];
  return {
    typ: b.typ && b.typ !== 'yes' ? b.typ : garaz ? 'garage' : 'shed',
    ...(stena && { material: stena }),
    ...(paleta && b.omitka == null && b.barva == null && { omitka: paleta[Math.floor(e * paleta.length)] }),
    ...(!b.tvar && { tvar: f < (garaz ? .42 : stena === 'wood' ? .58 : .3) ? 'gabled' : f < (garaz ? .55 : .8) ? 'skillion' : 'flat' }),
    kulna: garaz ? 'garaz' : 'kulna',
  };
}
