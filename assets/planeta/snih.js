import { omez } from './prostor.js?v=0e2b0245';
import { caraSnehu, teplotaMesice } from './klima.js?v=0e2b0245';

// Ležící sníh popisují dvě čísla: výška nad místní hladinou, od které leží, a jak
// souvislá vrstva je. V údolí tak může být zeleno a na kopci nad ním bílo.
export const PRECHOD = 130;

// Kdy se vyplatí zeptat na skutečnou výšku sněhu. V teplých krajích a v létě ne.
export const muzeSnezit = (lat, obdobi) => Math.abs(lat) > 27 && obdobi !== 'leto' && obdobi !== undefined;

export function pokryvka(data, rok, volba, mereni) {
  const hladina = data?.waterLevel || 0, podnebi = data?.oblast?.podnebi;
  let cara = caraSnehu(podnebi, rok, data?.origin?.[1] ?? 0) - hladina, mira = 1;
  // Kdo si vybere zimu, čeká zasněžený den, ne průměrný.
  if (volba === 'zima') cara -= 250;
  if (volba === 'ted' && Number.isFinite(mereni?.sneh)) {
    const zem = (mereni.vyska ?? 0) - hladina;
    if (mereni.sneh >= .015) {
      mira = omez(.52 + mereni.sneh * 6, 0, 1);
      cara = Math.min(cara, zem - 2 * PRECHOD);
    } else cara = Math.max(cara, zem + 2 * PRECHOD);
  }
  return { cara: Number.isFinite(cara) ? cara : 99999, mira };
}

export function lezi({ cara, mira } = {}, y = 0) {
  if (!mira) return 0;
  const k = omez((y - cara + PRECHOD) / (2 * PRECHOD), 0, 1);
  return mira * k * k * (3 - 2 * k);
}

// Kdy voda zamrzne. Rybník nebo jezero zarůstá od břehu, jakmile je měsíční průměr pár
// stupňů pod nulou, tekoucí řeka mnohem později a slané moře až v arktickém mrazu, jen
// v málo slaném severním Baltu dřív. Led přibývá pomalu, v prosinci je proto slabší než
// v únoru, a na jaře taje později, než se oteplí. Prahy jsou odhad hry.
const zpozdeni = [.3, -1.2, -4, -4, -3, 0, 0, 0, 0, 0, 1.5, .6];
const mesicObdobi = { zima: 1, jaro: 3, leto: 6, podzim: 9 };
export function zamrzlo(data, rok, volba, mesic = 0) {
  const podnebi = data?.oblast?.podnebi;
  if (!podnebi || !rok) return { jezera: 0, more: 0, mraz: 0 };
  const [lon, lat] = data.origin || [0, 0], reka = data.meta?.reka ?? 0;
  const teplota = teplotaMesice(podnebi, rok);
  const t = teplota + zpozdeni[mesicObdobi[volba] ?? (mesic + (lat < 0 ? 6 : 0)) % 12];
  const balt = lon > 14 && lon < 31 && lat > 59 && lat < 66.2;
  const led = (od, plny) => omez((od - t) / (od - plny), 0, 1);
  return { jezera: led(-1.5 - 2.5 * reka, -5 - 4 * reka), more: balt ? led(-5, -9) : led(-11, -17), mraz: omez((-7 - teplota) / 8, 0, 1) };
}

// Zasahuje do výřezu moře? Bez něj patří i hladina s výškou nula jezeru nebo řece.
// Připravené výpravy u moře nemají meta, poznáme je podle nulové hladiny.
export const uMore = ({ meta, waterLevel }) => meta ? !!meta.more : waterLevel === 0;

// Totéž pro grafickou kartu. Vektor nese déšť, čerstvý sníh, čáru a souvislost vrstvy.
export const barvaSnehu = 'vec3 barvaSnehu(float r){ return vec3(.85,.89,.95)*(.84+.24*r); }\n';
export const lezici = pole => `
float leziSneh(float y){ return ${pole}.w*smoothstep(${pole}.z-${PRECHOD}.,${pole}.z+${PRECHOD}.,y); }
${barvaSnehu}`;
