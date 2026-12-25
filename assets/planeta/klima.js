import { omez } from './prostor.js?v=ee586d93';

// Průměrná teplota ledna a července a roční srážky po jednom stupni (University of
// Delaware V5.01, 1981–2010, NOAA PSL). Teploty jsou přepočtené na hladinu moře,
// nadmořskou výšku místa odečteme až tady. Proti měření ve 218 městech se nejchladnější
// měsíc liší typicky o 1,8 °C.
const NA_METR = .0058;
const cislo = radek => i => {
  const c = radek.charCodeAt(((i % 360) + 360) % 360);
  return c === 33 ? 92 : c;
};

function vzorek(radky, sever, lon, lat) {
  const x = ((lon % 360) + 360) % 360 - .5, y = omez(sever - lat - .5, 0, radky.length - 1.001);
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const u = cislo(radky[j]), v = cislo(radky[j + 1]);
  return (1 - b) * ((1 - a) * u(i) + a * u(i + 1)) + b * ((1 - a) * v(i) + a * v(i + 1));
}

export function klima(mrizka, [lon, lat], nadMorem = 0) {
  if (!mrizka?.leden) return null;
  const { sever } = mrizka, dolu = NA_METR * Math.max(0, nadMorem);
  const leden = vzorek(mrizka.leden, sever, lon, lat) - 85 - dolu;
  const cervenec = vzorek(mrizka.cervenec, sever, lon, lat) - 85 - dolu;
  const srazky = (1.6 * (vzorek(mrizka.srazky, sever, lon, lat) - 35)) ** 2;
  const zimni = mrizka.zimni ? ((vzorek(mrizka.zimni, sever, lon, lat) - 35) / 2.5) ** 2 : srazky / 12;
  return { leden, cervenec, zima: Math.min(leden, cervenec), leto: Math.max(leden, cervenec), srazky, zimni, vyska: Math.max(0, nadMorem) };
}

// Kolik z možného výparu pokryjí srážky. Výpar podle Holdridge (1967): 58,93 mm ročně na
// stupeň průměru, do kterého se mráz počítá jako nula. Pod čtvrtinou je poušť, do tří
// čtvrtin step a savana, od jedné výš louka zůstane zelená většinu roku.
export function vlaha(podnebi) {
  if (!podnebi) return 1;
  const t = (omez(podnebi.leden, 0, 30) + omez(podnebi.cervenec, 0, 30)) / 2;
  return podnebi.srazky / (58.93 * Math.max(3, t));
}

// Průměr mezi lednem a červencem podle toho, jak vysoko právě stojí slunce.
export const teplotaMesice = ({ leden, cervenec }, rok) => (leden + cervenec) / 2 + (cervenec - leden) / 2 * omez(rok.deklinace / .406, -1, 1);

// Od jaké nadmořské výšky leží v daném období sníh. Rozhoduje teplota měsíce, kolik
// toho v zimě napadne a jak vysoko svítí zimní slunce. Čísla vycházejí z výšky sněhu
// ve 53 městech mimo hory během pěti let mezi 2015 a 2023 (ERA5-Land). Odhad, jestli
// tam sníh spíš leží, nebo ne, souhlasil v devíti případech z deseti. Na jaře sníh z hor
// ustupuje pomaleji, než se otepluje.
export function caraSnehu(podnebi, rok, lat) {
  if (!podnebi || !rok) return Infinity;
  const { zima, zimni, vyska } = podnebi, teplota = teplotaMesice(podnebi, rok);
  const slunce = omez((55 - Math.abs(lat)) / 10, 0, 3);
  const zbytek = rok.jmeno === 'jaro' ? 450 * omez((2 - zima) / 8, 0, 1) : 0;
  return vyska + (teplota + 3.3 + 1.53 * slunce - 2.29 * Math.log(omez(zimni, .4, 100) / 10)) / .0058 - zbytek;
}

// Jaký díl listnáčů v zimě opadá. Kolem pěti stupňů v nejchladnějším měsíci jsou
// holé skoro všechny, v Lisabonu nebo New Orleansu jen menšina a v Los Angeles
// nebo Káhiře zůstává zeleno.
export const podilOpadu = zima => omez((13.5 - zima) / 8.5, 0, 1);

// Palmy v ulicích a zahradách dál od moře. Ztrácejí se tam, kde v nejchladnějším měsíci
// klesá průměr pod osm stupňů, a vysoko v horách. Podíly podle krajů jsou odhad.
const palmyKraju = { USA: .3, MEX: .22, CUB: .4, DOM: .4, PRI: .4, JAM: .4, HTI: .3, BRA: .2, COL: .16, VEN: .2, PER: .2, CHL: .1, ARG: .1, URY: .16,
  ESP: .14, PRT: .1, ITA: .08, GRC: .08, HRV: .06, TUR: .06, CYP: .16, MLT: .16, FRA: .06, AUS: .12, NZL: .04, ZAF: .1,
  CHN: .06, TWN: .16, JPN: .02, KOR: 0, IND: .12, BGD: .2, LKA: .3, NPL: .02, BTN: 0, THA: .22, VNM: .16, PHL: .3, IDN: .28, MYS: .26, SGP: .24, KHM: .3 };
export function palmyMesta(podnebi, stat, styl, nadMorem = 0) {
  if (!podnebi) return 0;
  const zaklad = palmyKraju[stat] ?? ({ suche: .3, tropy: .22, monzun: .2, atlantik: .2, kolonie: .18, vysocina: .06, stredomori: .1 }[styl] || .04);
  return zaklad * omez((podnebi.zima - 7.5) / 4.5, 0, 1) * omez((2300 - nadMorem) / 900, 0, 1);
}
