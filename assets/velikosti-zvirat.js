// Co zvíře jí (G047) a jak velké je ve srovnání s dítětem (G046): typická velikost dospělého zvířete a řádek dětí 🧒 (dítě asi 1,2 m).
// [jak se měří, metrů] – výška (ve stoje / v kohoutku), délka (i s ocasem), rozpětí křídel.
import { h } from './dom.js?v=8aad35f8';

export const VELIKOSTI = {
  Lev: ['výška v kohoutku', 1.2], 'Slon africký': ['výška', 3.3], Žirafa: ['výška', 5.5], Zebra: ['výška v kohoutku', 1.4],
  'Hroch obojživelný': ['délka', 4], Gorila: ['výška vestoje', 1.7], 'Šimpanz učenlivý': ['výška vestoje', 1.2], 'Nosorožec tuponosý': ['délka', 4],
  'Gepard štíhlý': ['délka i s ocasem', 2], Plameňák: ['výška', 1.4], 'Krokodýl nilský': ['délka', 5], 'Velbloud jednohrbý': ['výška', 2],
  'Lemur kata': ['délka i s ocasem', 1], 'Panda velká': ['délka', 1.6], Tygr: ['délka i s ocasem', 3], 'Slon indický': ['výška', 3],
  Orangutan: ['výška vestoje', 1.4], 'Irbis horský': ['délka i s ocasem', 2.2], 'Jak divoký': ['výška v kohoutku', 2], 'Varan komodský': ['délka', 3],
  'Velbloud dvouhrbý': ['výška', 2.2], 'Kobra královská': ['délka', 4], 'Medvěd hnědý': ['výška na zadních', 2.5], 'Vlk obecný': ['výška v kohoutku', 0.8],
  'Los evropský': ['výška v kohoutku', 2], 'Sob polární': ['výška v kohoutku', 1.2], 'Rys ostrovid': ['výška v kohoutku', 0.7], 'Bobr evropský': ['délka i s ocasem', 1.2],
  'Čáp bílý': ['výška', 1], 'Delfín skákavý': ['délka', 3], 'Medvěd lední': ['výška na zadních', 3], 'Tučňák císařský': ['výška', 1.2],
  'Mrož lední': ['délka', 3.5], Keporkak: ['délka', 15], 'Bizon americký': ['výška v kohoutku', 1.9], 'Orel bělohlavý': ['rozpětí křídel', 2],
  'Mýval severní': ['délka i s ocasem', 0.9], 'Aligátor severoamerický': ['délka', 4], 'Jaguár americký': ['délka i s ocasem', 2.3],
  'Lenochod tříprstý': ['délka', 0.6], 'Lama krotká': ['výška k hlavě', 1.8], 'Ara arakanga': ['délka i s ocasem', 0.9], 'Anakonda velká': ['délka', 6],
  'Želva sloní': ['délka krunýře', 1.3], 'Klokan rudý': ['výška vestoje', 1.6], 'Koala medvídkovitý': ['výška', 0.7], Kivi: ['výška', 0.4],
  'Žralok bílý': ['délka', 5], 'Kareta obecná': ['délka krunýře', 0.9],
};
// Co zvíře jí (G047) – stručně, pro děti.
export const POTRAVA = {
  Lev: 'maso – loví zebry, antilopy a buvoly, většinou lvice', 'Slon africký': 'trávu, listí, větve i kůru – denně i přes 150 kg',
  Žirafa: 'listí z vysokých akácií – dosáhne tam dlouhým jazykem', Zebra: 'trávu', 'Hroch obojživelný': 'trávu – na pastvu chodí v noci',
  Gorila: 'listí, stonky a ovoce', 'Šimpanz učenlivý': 'ovoce, listí a hmyz – termity loví klacíkem', 'Nosorožec tuponosý': 'trávu',
  'Gepard štíhlý': 'maso – hlavně gazely, které dohoní nejrychlejším během', Plameňák: 'drobné korýše a řasy – po nich je růžový',
  'Krokodýl nilský': 'ryby a zvířata, která přijdou k vodě pít', 'Velbloud jednohrbý': 'trávu a keře, i trnité rostliny v poušti',
  'Lemur kata': 'ovoce a listy', 'Panda velká': 'bambus – skoro nic jiného', Tygr: 'maso – jeleny a divoká prasata',
  'Slon indický': 'trávu, listí, větve a ovoce', Orangutan: 'ovoce – nejraději fíky – a listí', 'Irbis horský': 'maso – horské kozy a ovce',
  'Jak divoký': 'trávu, mech a lišejníky', 'Varan komodský': 'maso – jeleny, divoká prasata i mršiny', 'Velbloud dvouhrbý': 'trávu a keře',
  'Kobra královská': 'hlavně jiné hady', 'Medvěd hnědý': 'skoro všechno – bobule, kořínky, ryby i maso', 'Vlk obecný': 'maso – jeleny, srnce a divočáky',
  'Los evropský': 'listí, větvičky a vodní rostliny', 'Sob polární': 'lišejníky, kterým se říká sobí mech, a trávu', 'Rys ostrovid': 'maso – srnce a zajíce',
  'Bobr evropský': 'kůru a větvičky stromů', 'Čáp bílý': 'žáby, myši a velký hmyz', 'Delfín skákavý': 'ryby a chobotnice',
  'Medvěd lední': 'tuleně – loví je na ledu', 'Tučňák císařský': 'ryby, krill a olihně', 'Mrož lední': 'mlže (škeble) ze dna moře',
  Keporkak: 'krill a drobné rybky – cedí je kosticemi', 'Bizon americký': 'trávu', 'Orel bělohlavý': 'hlavně ryby',
  'Mýval severní': 'skoro všechno – ovoce, ořechy, raky i odpadky', 'Aligátor severoamerický': 'ryby, želvy a ptáky',
  'Jaguár americký': 'maso – kapybary, pekari i kajmany', 'Lenochod tříprstý': 'listí stromů', 'Lama krotká': 'trávu',
  'Ara arakanga': 'semena, ořechy a ovoce – zobák rozlouskne i tvrdou skořápku', 'Anakonda velká': 'kapybary, ptáky a ryby – škrtí je',
  'Želva sloní': 'trávu, listí i kaktusy', 'Klokan rudý': 'trávu', 'Koala medvídkovitý': 'listy eukalyptu', Kivi: 'žížaly a hmyz – hledá je zobákem v zemi',
  'Žralok bílý': 'tuleně a ryby', 'Kareta obecná': 'medúzy, kraby a mlže',
};
const DITE = 1.2;
const metru = (m) => `${String(m).replace('.', ',')} m`;

/** Text srovnání s dítětem (asi 1,2 m). */
export function srovnaniSDitetem(jak, m) {
  const r = m / DITE;
  const lezi = /délka|rozpětí/.test(jak);
  if (r < 0.5) return 'Je menší než polovina dítěte.';
  if (r < 0.9) return 'Je menší než ty.';
  if (r <= 1.15) return 'Je velké asi jako ty!';
  if (r < 1.6) return 'Je o kus větší než ty.';
  const n = Math.round(r);
  return `Je to jako ${n} ${n <= 4 ? 'děti' : 'dětí'} ${lezi ? 'vleže za sebou' : 'na sobě'}.`;
}

/** Řádek do karty zvířete: velikost, srovnání a děti 🧒 vedle zvířete (nejvýš 15). */
export function radekVelikosti(nazev, ikona) {
  const v = VELIKOSTI[nazev];
  if (!v) return null;
  const [jak, m] = v;
  const deti = Math.min(15, Math.max(1, Math.round(m / DITE)));
  return h('div', { class: 'zvire-velikost' },
    POTRAVA[nazev] ? h('p', { class: 'zvire-potrava' }, h('strong', {}, '🍽️ Co jí: '), POTRAVA[nazev], '.') : null,
    h('p', {}, h('strong', {}, `📏 ${jak[0].toUpperCase()}${jak.slice(1)}: asi ${metru(m)}. `), srovnaniSDitetem(jak, m)),
    h('p', { class: 'zvire-velikost-obrazek', 'aria-hidden': 'true' }, h('span', { class: 'zvire-velikost-zvire' }, ikona), ' ', '🧒'.repeat(deti)),
    h('p', { class: 'poznamka' }, 'Dítě na obrázku měří asi 1,2 metru – velikosti zvířat jsou přibližné, pro dospělé zvíře.'));
}
