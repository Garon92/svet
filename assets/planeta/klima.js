import { omez } from './prostor.js?v=4abd8395';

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
  return { leden, cervenec, zima: Math.min(leden, cervenec), leto: Math.max(leden, cervenec), srazky, vyska: Math.max(0, nadMorem) };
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
