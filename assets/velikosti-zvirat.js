// Co zvíře jí (G047) a jak velké je ve srovnání s dítětem (G046): typická velikost dospělého zvířete a řádek dětí 🧒 (dítě asi 1,2 m).
// [jak se měří, metrů] – výška (ve stoje / v kohoutku), délka (i s ocasem), rozpětí křídel.
import { h } from './dom.js?v=d7fbebec';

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
  // Další zvířata (G044)
  'Liška obecná': ['délka i s ocasem', 1.1],
  'Ježek západní': ['délka', 0.25],
  'Orel skalní': ['rozpětí křídel', 2.1],
  'Páv korunkatý': ['délka i s ocasními pery', 2.1],
  'Pakůň žíhaný': ['výška v kohoutku', 1.4],
  'Hyena skvrnitá': ['výška v kohoutku', 0.8],
  'Pštros dvouprstý': ['výška', 2.5],
  Kapybara: ['délka', 1.2],
  'Puma americká': ['délka i s ocasem', 2.1],
  'Ptakopysk podivný': ['délka i s ocasem', 0.5],
  'Ďábel medvědovitý': ['délka i s ocasem', 0.9],
  Okapi: ['výška v kohoutku', 1.6],
  'Pelikán bílý': ['rozpětí křídel', 3],
  'Sovice sněžní': ['rozpětí křídel', 1.4],
  Narval: ['délka bez klu', 4.5],
  'Vydra mořská': ['délka i s ocasem', 1.3],
  'Panda červená': ['délka i s ocasem', 1],
  Mandril: ['délka těla', 0.8],
  Surikata: ['výška vestoje', 0.3],
  'Pásovec devítipásý': ['délka i s ocasem', 0.8],
  'Tukan obrovský': ['délka i se zobákem', 0.6],
  'Chobotnice pobřežní': ['délka i s rameny', 1],
  'Klaun očkatý': ['délka', 0.1],
  'Kosatka dravá': ['délka', 7],
  'Zubr evropský': ['výška v kohoutku', 1.9],
  'Kamzík horský': ['výška v kohoutku', 0.8],
  'Svišť horský': ['délka i s ocasem', 0.7],
  'Tapír jihoamerický': ['délka', 2],
  'Kondor andský': ['rozpětí křídel', 3],
  'Ledňáček říční': ['délka', 0.17],
  'Kůň Převalského': ['výška v kohoutku', 1.3],
};
// Co zvíře jí (G047) – stručně, pro děti.
export const POTRAVA = {
  Lev: 'maso – loví zebry, antilopy a buvoly, většinou lvice', 'Slon africký': 'trávu, listí, větve i kůru – denně i přes 150 kg',
  Žirafa: 'listí z vysokých akácií – dosáhne tam dlouhým jazykem', Zebra: 'trávu', 'Hroch obojživelný': 'trávu – na pastvu chodí v noci',
  Gorila: 'listí, stonky a ovoce', 'Šimpanz učenlivý': 'ovoce, listí a hmyz – termity loví klacíkem', 'Nosorožec tuponosý': 'trávu',
  'Gepard štíhlý': 'maso – hlavně gazely, které dohoní nejrychlejším během', Plameňák: 'drobné korýše a řasy – po nich je růžový',
  'Krokodýl nilský': 'ryby a zvířata, která přijdou k vodě pít', 'Velbloud jednohrbý': 'trávu a keře, i trnité rostliny v poušti',
  'Lemur kata': 'ovoce a listy', 'Panda velká': 'bambus – skoro nic jiného', Tygr: 'maso – jeleny a divoká prasata',
  'Slon indický': 'trávu, listí, větve a ovoce', Orangutan: 'ovoce – nejraději fíky –, listí a občas hmyz nebo ptačí vejce', 'Irbis horský': 'maso – horské kozy a ovce',
  'Jak divoký': 'trávu, mech a lišejníky', 'Varan komodský': 'maso – jeleny, divoká prasata i mršiny', 'Velbloud dvouhrbý': 'trávu a keře',
  'Kobra královská': 'hlavně jiné hady', 'Medvěd hnědý': 'skoro všechno – bobule, kořínky, ryby i maso', 'Vlk obecný': 'maso – jeleny, srnce a divočáky',
  'Los evropský': 'listí, větvičky a vodní rostliny', 'Sob polární': 'lišejníky, kterým se říká sobí mech, a trávu', 'Rys ostrovid': 'maso – srnce a zajíce',
  'Bobr evropský': 'kůru a větvičky stromů', 'Čáp bílý': 'žáby, myši a velký hmyz', 'Delfín skákavý': 'ryby a chobotnice',
  'Medvěd lední': 'tuleně – loví je na ledu', 'Tučňák císařský': 'ryby, kril a olihně', 'Mrož lední': 'mlže (škeble) ze dna moře',
  Keporkak: 'kril a drobné rybky – cedí je kosticemi', 'Bizon americký': 'trávu', 'Orel bělohlavý': 'hlavně ryby',
  'Mýval severní': 'skoro všechno – ovoce, ořechy, raky i odpadky', 'Aligátor severoamerický': 'ryby, želvy a ptáky',
  'Jaguár americký': 'maso – kapybary, pekari i kajmany', 'Lenochod tříprstý': 'listí stromů', 'Lama krotká': 'trávu',
  'Ara arakanga': 'semena, ořechy a ovoce – zobák rozlouskne i tvrdou skořápku', 'Anakonda velká': 'kapybary, ptáky a ryby – škrtí je',
  'Želva sloní': 'trávu, listí i kaktusy', 'Klokan rudý': 'trávu', 'Koala medvídkovitý': 'listy eukalyptu', Kivi: 'žížaly a hmyz – hledá je zobákem v zemi',
  'Žralok bílý': 'tuleně a ryby', 'Kareta obecná': 'medúzy, kraby a mlže',
  // Další zvířata (G044)
  'Liška obecná': 'hlavně myši – ale i ptáky, žáby, brouky a bobule',
  'Ježek západní': 'brouky, žížaly, housenky a slimáky',
  'Orel skalní': 'maso – zajíce, sviště a ptáky',
  'Páv korunkatý': 'semena, hmyz a malé ještěrky – zvládne i malého hada',
  'Pakůň žíhaný': 'trávu – za čerstvou trávou putuje se stádem stovky kilometrů',
  'Hyena skvrnitá': 'maso – sama loví pakoně a zebry, ale sežere i zbytky po lvech',
  'Pštros dvouprstý': 'rostliny, semena a hmyz – polyká i kamínky, které mu v žaludku drtí potravu',
  Kapybara: 'trávu a vodní rostliny',
  'Puma americká': 'maso – hlavně jeleny',
  'Ptakopysk podivný': 'larvy hmyzu, krevetky a červy ze dna řek – loví se zavřenýma očima',
  'Ďábel medvědovitý': 'maso – hlavně uhynulá zvířata, sežere je i s kostmi',
  Okapi: 'listí a výhonky – trhá je tak dlouhým jazykem, že si jím olízne i uši',
  'Pelikán bílý': 'ryby – nabírá je do vaku pod zobákem',
  'Sovice sněžní': 'lumíky a jiné malé hlodavce',
  Narval: 'ryby, krevety a olihně – polyká je vcelku',
  'Vydra mořská': 'ježovky, mušle a kraby – rozbíjí je kamenem, který si položí na břicho',
  'Panda červená': 'hlavně listy bambusu, ale i ovoce a žaludy',
  Mandril: 'ovoce, semena, hmyz a malá zvířata – jídlo si schovává do lícních tašek',
  Surikata: 'brouky, štíry i ještěrky – jed štírů jí moc neublíží',
  'Pásovec devítipásý': 'mravence, termity a brouky – vyhrabává je silnými drápy',
  'Tukan obrovský': 'hlavně ovoce – velkým zobákem dosáhne i na konec tenké větve –, ale i hmyz a ptačí vejce',
  'Chobotnice pobřežní': 'kraby, krevety a mušle – umí je otevřít',
  'Klaun očkatý': 'drobný plankton a řasy',
  'Kosatka dravá': 'ryby, tuleně i velryby – loví ve skupinách',
  'Zubr evropský': 'trávu, listí, kůru a žaludy',
  'Kamzík horský': 'trávu a byliny, v zimě i lišejníky a výhonky',
  'Svišť horský': 'trávu a byliny – na zimu si vytloustne a půl roku prospí',
  'Tapír jihoamerický': 'listí, ovoce a vodní rostliny – trhá je chobůtkem',
  'Kondor andský': 'mršiny – hledá je, když krouží vysoko nad horami',
  'Ledňáček říční': 'malé rybky – střemhlav pro ně skočí do vody',
  'Kůň Převalského': 'trávu a byliny ve stepi',
};
// Býložravec, masožravec, všežravec nebo hmyzožravec (K184) – podle toho, co zvíře jí (POTRAVA výš); slova vedou do slovníčku.
const PODLE_POTRAVY = {
  býložravec: ['Slon africký', 'Žirafa', 'Zebra', 'Hroch obojživelný', 'Gorila', 'Nosorožec tuponosý', 'Velbloud jednohrbý', 'Lemur kata', 'Panda velká',
    'Slon indický', 'Jak divoký', 'Velbloud dvouhrbý', 'Los evropský', 'Sob polární', 'Bobr evropský', 'Bizon americký', 'Lenochod tříprstý',
    'Lama krotká', 'Ara arakanga', 'Želva sloní', 'Klokan rudý', 'Koala medvídkovitý', 'Pakůň žíhaný', 'Kapybara', 'Okapi', 'Panda červená',
    'Zubr evropský', 'Kamzík horský', 'Svišť horský', 'Tapír jihoamerický', 'Kůň Převalského'],
  masožravec: ['Lev', 'Gepard štíhlý', 'Krokodýl nilský', 'Tygr', 'Irbis horský', 'Varan komodský', 'Kobra královská', 'Vlk obecný', 'Rys ostrovid', 'Čáp bílý',
    'Delfín skákavý', 'Medvěd lední', 'Tučňák císařský', 'Mrož lední', 'Keporkak', 'Orel bělohlavý', 'Aligátor severoamerický', 'Jaguár americký',
    'Anakonda velká', 'Žralok bílý', 'Kareta obecná', 'Orel skalní', 'Hyena skvrnitá', 'Puma americká', 'Ďábel medvědovitý', 'Pelikán bílý', 'Sovice sněžní',
    'Narval', 'Vydra mořská', 'Chobotnice pobřežní', 'Kosatka dravá', 'Kondor andský', 'Ledňáček říční'],
  všežravec: ['Šimpanz učenlivý', 'Plameňák', 'Medvěd hnědý', 'Mýval severní', 'Liška obecná', 'Páv korunkatý', 'Pštros dvouprstý', 'Mandril', 'Klaun očkatý', 'Orangutan', 'Tukan obrovský'],
  hmyzožravec: ['Kivi', 'Ježek západní', 'Ptakopysk podivný', 'Surikata', 'Pásovec devítipásý'],
};
export const DRUH_POTRAVY = Object.fromEntries(Object.entries(PODLE_POTRAVY).flatMap(([druh, zvirata]) => zvirata.map((z) => [z, druh])));
// Endemité (K184): zvířata, která žijí jen na jednom místě světa.
export const ENDEMITY = {
  'Lemur kata': 'na Madagaskaru', Kivi: 'na Novém Zélandu', 'Varan komodský': 'na pár ostrovech Indonésie', 'Želva sloní': 'na Galapágách',
  'Ďábel medvědovitý': 'na Tasmánii', 'Koala medvídkovitý': 'v Austrálii', 'Klokan rudý': 'v Austrálii', 'Ptakopysk podivný': 'v Austrálii',
  Okapi: 'v pralesích Konga', 'Panda velká': 'v horách Číny',
};
// Hmotnost dospělého zvířete v kg (K017) – typická (u velkých šelem a kopytníků samec), zaokrouhleně. Kontrola proti
// Wikidatům: tools/build_zvirata_iucn.py.
export const HMOTNOST = {
  Lev: 190, 'Slon africký': 6000, Žirafa: 1200, Zebra: 300, 'Hroch obojživelný': 1500, Gorila: 160, 'Šimpanz učenlivý': 50,
  'Nosorožec tuponosý': 2300, 'Gepard štíhlý': 50, Plameňák: 3, 'Krokodýl nilský': 400, 'Velbloud jednohrbý': 500, 'Lemur kata': 2.2,
  'Panda velká': 100, Tygr: 220, 'Slon indický': 4000, Orangutan: 80, 'Irbis horský': 45, 'Jak divoký': 1000, 'Varan komodský': 70,
  'Velbloud dvouhrbý': 600, 'Kobra královská': 6, 'Medvěd hnědý': 300, 'Vlk obecný': 40, 'Los evropský': 500, 'Sob polární': 150,
  'Rys ostrovid': 22, 'Bobr evropský': 20, 'Čáp bílý': 3.5, 'Delfín skákavý': 300, 'Medvěd lední': 450, 'Tučňák císařský': 30,
  'Mrož lední': 1200, Keporkak: 30000, 'Bizon americký': 800, 'Orel bělohlavý': 5, 'Mýval severní': 7, 'Aligátor severoamerický': 360,
  'Jaguár americký': 90, 'Lenochod tříprstý': 4, 'Lama krotká': 150, 'Ara arakanga': 1, 'Anakonda velká': 70, 'Želva sloní': 250,
  'Klokan rudý': 85, 'Koala medvídkovitý': 10, Kivi: 2.5, 'Žralok bílý': 1000, 'Kareta obecná': 135, 'Liška obecná': 6, 'Ježek západní': 1,
  'Orel skalní': 5, 'Páv korunkatý': 5, 'Pakůň žíhaný': 250, 'Hyena skvrnitá': 55, 'Pštros dvouprstý': 115, Kapybara: 50, 'Puma americká': 65,
  'Ptakopysk podivný': 1.5, 'Ďábel medvědovitý': 8, Okapi: 250, 'Pelikán bílý': 10, 'Sovice sněžní': 2, Narval: 1500, 'Vydra mořská': 30,
  'Panda červená': 5, Mandril: 30, Surikata: 0.7, 'Pásovec devítipásý': 5, 'Tukan obrovský': 0.6, 'Chobotnice pobřežní': 3,
  'Kosatka dravá': 5000, 'Zubr evropský': 700, 'Kamzík horský': 40, 'Svišť horský': 5, 'Tapír jihoamerický': 225, 'Kondor andský': 12,
  'Ledňáček říční': 0.04, 'Kůň Převalského': 300,
};
// Kolik let se zvíře v přírodě obvykle dožívá (K018) – v zoo bývá i víc.
export const ZIVOT = {
  Lev: 14, 'Slon africký': 65, Žirafa: 25, Zebra: 25, 'Hroch obojživelný': 40, Gorila: 40, 'Šimpanz učenlivý': 40, 'Nosorožec tuponosý': 45,
  'Gepard štíhlý': 12, Plameňák: 30, 'Krokodýl nilský': 50, 'Velbloud jednohrbý': 40, 'Lemur kata': 18, 'Panda velká': 20, Tygr: 15,
  'Slon indický': 60, Orangutan: 45, 'Irbis horský': 15, 'Jak divoký': 20, 'Varan komodský': 30, 'Velbloud dvouhrbý': 40, 'Kobra královská': 20,
  'Medvěd hnědý': 25, 'Vlk obecný': 10, 'Los evropský': 20, 'Sob polární': 15, 'Rys ostrovid': 15, 'Bobr evropský': 15, 'Čáp bílý': 25,
  'Delfín skákavý': 40, 'Medvěd lední': 25, 'Tučňák císařský': 20, 'Mrož lední': 40, Keporkak: 50, 'Bizon americký': 20, 'Orel bělohlavý': 20,
  'Mýval severní': 3, 'Aligátor severoamerický': 50, 'Jaguár americký': 15, 'Lenochod tříprstý': 30, 'Lama krotká': 20, 'Ara arakanga': 50,
  'Anakonda velká': 10, 'Želva sloní': 100, 'Klokan rudý': 15, 'Koala medvídkovitý': 15, Kivi: 30, 'Žralok bílý': 70, 'Kareta obecná': 60,
  'Liška obecná': 4, 'Ježek západní': 3, 'Orel skalní': 25, 'Páv korunkatý': 20, 'Pakůň žíhaný': 20, 'Hyena skvrnitá': 20,
  'Pštros dvouprstý': 40, Kapybara: 8, 'Puma americká': 12, 'Ďábel medvědovitý': 5, Okapi: 25, 'Pelikán bílý': 25, 'Sovice sněžní': 10,
  Narval: 50, 'Vydra mořská': 15, 'Panda červená': 10, Mandril: 20, Surikata: 6, 'Pásovec devítipásý': 12, 'Tukan obrovský': 20,
  'Chobotnice pobřežní': 1.5, 'Klaun očkatý': 8, 'Kosatka dravá': 50, 'Zubr evropský': 25, 'Kamzík horský': 20, 'Svišť horský': 15,
  'Tapír jihoamerický': 25, 'Kondor andský': 50, 'Ledňáček říční': 2, 'Kůň Převalského': 20,
};
// Nejvyšší rychlost (K019): [km/h, jak] – jen zvířata, u kterých se rychlost opravdu měřila (krátký sprint, ne celý den).
export const RYCHLOST = {
  'Gepard štíhlý': [110, 'běží'], Lev: [80, 'běží'], 'Pakůň žíhaný': [80, 'běží'], 'Sob polární': [80, 'běží'], 'Pštros dvouprstý': [70, 'běží'],
  'Klokan rudý': [70, 'skáče'], 'Puma americká': [70, 'běží'], Zebra: [65, 'běží'], Tygr: [65, 'běží'], 'Velbloud jednohrbý': [65, 'běží'],
  Žirafa: [60, 'běží'], 'Hyena skvrnitá': [60, 'běží'], 'Vlk obecný': [60, 'běží'], 'Los evropský': [55, 'běží'], 'Bizon americký': [55, 'běží'],
  'Medvěd hnědý': [50, 'běží'], 'Nosorožec tuponosý': [50, 'běží'], 'Kamzík horský': [50, 'běží'], 'Liška obecná': [50, 'běží'],
  'Slon africký': [40, 'běží'], 'Medvěd lední': [40, 'běží'], Gorila: [40, 'běží'], 'Šimpanz učenlivý': [40, 'běží'], Kapybara: [35, 'běží'],
  'Panda velká': [30, 'běží'], 'Hroch obojživelný': [30, 'běží'], Surikata: [30, 'běží'], 'Varan komodský': [20, 'běží'],
  'Želva sloní': [0.3, 'leze'], 'Lenochod tříprstý': [0.24, 'leze'],
  'Orel skalní': [240, 'střemhlav letí'], 'Sovice sněžní': [80, 'letí'], Plameňák: [55, 'letí'], 'Ara arakanga': [55, 'letí'], 'Čáp bílý': [45, 'letí'],
  'Kosatka dravá': [55, 'plave'], 'Žralok bílý': [40, 'plave'], 'Delfín skákavý': [35, 'plave'], 'Krokodýl nilský': [30, 'plave'], Keporkak: [25, 'plave'],
};
// IUCN – vygenerováno (tools/build_zvirata_iucn.py, Wikidata P141): LC málo dotčený … CR kriticky ohrožený, DOM domácí zvíře.
export const IUCN = {
  Lev: 'VU', 'Slon africký': 'EN', Žirafa: 'VU', Zebra: 'NT', 'Hroch obojživelný': 'VU', Gorila: 'CR', 'Šimpanz učenlivý': 'EN',
  'Nosorožec tuponosý': 'NT', 'Gepard štíhlý': 'VU', Plameňák: 'LC', 'Krokodýl nilský': 'LC', 'Velbloud jednohrbý': 'DOM', 'Lemur kata': 'EN',
  'Panda velká': 'VU', Tygr: 'EN', 'Slon indický': 'EN', Orangutan: 'CR', 'Irbis horský': 'VU', 'Jak divoký': 'VU', 'Varan komodský': 'EN',
  'Velbloud dvouhrbý': 'DOM', 'Kobra královská': 'VU', 'Medvěd hnědý': 'LC', 'Vlk obecný': 'LC', 'Los evropský': 'LC', 'Sob polární': 'VU',
  'Rys ostrovid': 'LC', 'Bobr evropský': 'LC', 'Čáp bílý': 'LC', 'Delfín skákavý': 'LC', 'Medvěd lední': 'VU', 'Tučňák císařský': 'EN',
  'Mrož lední': 'VU', Keporkak: 'LC', 'Bizon americký': 'NT', 'Orel bělohlavý': 'LC', 'Mýval severní': 'LC', 'Aligátor severoamerický': 'LC',
  'Jaguár americký': 'NT', 'Lenochod tříprstý': 'LC', 'Lama krotká': 'DOM', 'Ara arakanga': 'LC', 'Anakonda velká': 'LC', 'Želva sloní': 'VU',
  'Klokan rudý': 'LC', 'Koala medvídkovitý': 'VU', Kivi: 'VU', 'Žralok bílý': 'VU', 'Kareta obecná': 'VU', 'Liška obecná': 'LC', 'Ježek západní': 'NT',
  'Orel skalní': 'LC', 'Páv korunkatý': 'LC', 'Pakůň žíhaný': 'LC', 'Hyena skvrnitá': 'LC', 'Pštros dvouprstý': 'LC', Kapybara: 'LC',
  'Puma americká': 'LC', 'Ptakopysk podivný': 'NT', 'Ďábel medvědovitý': 'EN', Okapi: 'EN', 'Pelikán bílý': 'LC', 'Sovice sněžní': 'VU', Narval: 'LC',
  'Vydra mořská': 'EN', 'Panda červená': 'EN', Mandril: 'VU', Surikata: 'LC', 'Pásovec devítipásý': 'LC', 'Tukan obrovský': 'LC',
  'Chobotnice pobřežní': 'LC', 'Klaun očkatý': 'LC', 'Kosatka dravá': 'DD', 'Zubr evropský': 'NT', 'Kamzík horský': 'LC', 'Svišť horský': 'LC',
  'Tapír jihoamerický': 'VU', 'Kondor andský': 'VU', 'Ledňáček říční': 'LC', 'Kůň Převalského': 'EN',
};
// IUCN – konec
// Zvířata Česka (K147): údaje pro vrstvu Zvířata Česka – jména jako v té vrstvě. Vlk a zubr mají údaje u zvířat světa
// pod celým jménem (ALIASY), rys, medvěd, bobr, čáp, kamzík, los a ledňáček se jmenují stejně.
export const ALIASY = { Vlk: 'Vlk obecný', 'Zubr a divocí koně': 'Zubr evropský' };
Object.assign(VELIKOSTI, {
  'Vydra říční': ['délka i s ocasem', 1.1], Jelen: ['výška v kohoutku', 1.3], Losos: ['délka', 1], 'Perlorodka říční': ['délka lastury', 0.12],
  'Mlok skvrnitý': ['délka', 0.2], 'Sysel obecný': ['délka i s ocasem', 0.25], 'Orel mořský': ['rozpětí křídel', 2.2], 'Tetřev hlušec': ['délka', 0.9],
  Netopýři: ['rozpětí křídel', 0.3], 'Vlha pestrá': ['délka', 0.28], 'Zmije obecná': ['délka', 0.65],
});
Object.assign(POTRAVA, {
  'Vydra říční': 'ryby, raky a žáby – loví je pod vodou', Jelen: 'trávu, byliny, listí a výhonky, v zimě i kůru stromů',
  Losos: 'v moři menší ryby a korýše, mladí lososi v řece hmyz', 'Perlorodka říční': 'drobné kousky potravy – cedí je z vody, kterou nasává',
  'Mlok skvrnitý': 'žížaly, slimáky, pavouky a hmyz', 'Sysel obecný': 'semínka, trávu a byliny – a pak celou zimu prospí v noře',
  'Orel mořský': 'ryby a vodní ptáky, v zimě i mršiny', 'Tetřev hlušec': 'jehličí, pupeny a borůvky – v zimě skoro jen jehličí',
  Netopýři: 'hmyz – v noci ho loví podle ozvěny svého pískání', 'Vlha pestrá': 'létající hmyz – včely, vosy a vážky chytá v letu',
  'Zmije obecná': 'myši, hraboše, ještěrky a žáby',
});
Object.assign(DRUH_POTRAVY, {
  'Vydra říční': 'masožravec', Losos: 'masožravec', 'Mlok skvrnitý': 'masožravec', 'Orel mořský': 'masožravec', 'Zmije obecná': 'masožravec',
  Jelen: 'býložravec', 'Sysel obecný': 'býložravec', 'Tetřev hlušec': 'býložravec', Netopýři: 'hmyzožravec', 'Vlha pestrá': 'hmyzožravec',
});
Object.assign(HMOTNOST, {
  'Vydra říční': 8, Jelen: 200, Losos: 5, 'Mlok skvrnitý': 0.04, 'Sysel obecný': 0.3, 'Orel mořský': 5, 'Tetřev hlušec': 4, Netopýři: 0.02,
  'Vlha pestrá': 0.055, 'Zmije obecná': 0.15,
});
Object.assign(ZIVOT, { 'Vydra říční': 10, Jelen: 15, 'Perlorodka říční': 100, 'Mlok skvrnitý': 20, 'Orel mořský': 20, 'Zmije obecná': 15 });
// Stav ohrožení (Červený seznam IUCN, K016): [text, barva pozadí, barva písma, vysvětlení pro děti].
export const STAV_IUCN = {
  LC: ['málo dotčený druh', '#2e7d32', '#fff', 'v přírodě ho je zatím dost'],
  NT: ['téměř ohrožený druh', '#558b2f', '#fff', 'zatím ho je dost, ale ubývá ho'],
  VU: ['zranitelný druh', '#f9a825', '#1a1a1a', 'ubývá ho – je potřeba ho chránit'],
  EN: ['ohrožený druh', '#ef6c00', '#fff', 'v přírodě ho zbývá málo'],
  CR: ['kriticky ohrožený druh', '#c62828', '#fff', 'hrozí, že úplně vyhyne'],
  DD: ['chybí údaje', '#78909c', '#fff', 'vědci zatím nevědí, kolik jich v moři žije'],
  DOM: ['domácí zvíře', '#5c6bc0', '#fff', 'chovají ho lidé'],
};
const POZNAMKA_IUCN = { 'Velbloud dvouhrbý': 'jeho divoký příbuzný v poušti Gobi je ale kriticky ohrožený' };
const DITE_KG = 25;
const desetinne = (x) => String(x).replace('.', ',');
const cislo = (x) => (x >= 1000 ? String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : desetinne(x));
/** Hmotnost a porovnání s dítětem (asi 25 kg): „asi 6 tun – jako 240 dětí“, „asi 40 g – 625× lehčí než ty“. */
export function textHmotnosti(kg) {
  let kolik;
  if (kg >= 1000) {
    const t = Math.round(kg / 100) / 10;
    kolik = `asi ${desetinne(t)} ${t === 1 ? 'tunu' : !Number.isInteger(t) || t < 5 ? 'tuny' : 'tun'}`;
  } else kolik = kg < 1 ? `asi ${Math.round(kg * 1000)} g` : `asi ${cislo(kg)} kg`;
  const n = Math.round(kg / DITE_KG);
  const srovnani = kg >= 37 ? `váží jako ${cislo(n)} ${n <= 4 ? 'děti' : 'dětí'}` : kg >= 13 ? 'váží asi jako ty' : `je asi ${cislo(Math.round(DITE_KG / kg))}× lehčí než ty`;
  return `${kolik} – ${srovnani}`;
}
/** Kolik let se zvíře dožívá: „asi 3 roky“, „asi 1,5 roku“, „asi 25 let“. */
export const textZivota = (r) => `asi ${desetinne(r)} ${!Number.isInteger(r) ? 'roku' : r === 1 ? 'rok' : r < 5 ? 'roky' : 'let'}`;
/** Rychlost a porovnání s autem, kolem nebo s tebou. */
export function textRychlosti([v, jak]) {
  const s = v >= 130 ? 'rychleji než auto na dálnici' : v > 55 ? 'rychleji než auto ve městě' : v >= 45 ? 'asi jako auto ve městě'
    : v > 22 ? 'rychleji, než jedeš na kole' : v >= 12 ? 'asi jako ty, když běžíš' : v >= 3 ? 'pomaleji, než běžíš ty' : 'mnohem pomaleji, než chodíš pěšky';
  return `${jak} až ${desetinne(v)} km/h – ${s}`;
}
/** Slova ze slovníčku ke zvířeti (býložravec, endemit…) – z nich se v kartě udělá řádek „📖 Slova z textu“. */
export const pojmyZvirete = (nazev) => { const n = ALIASY[nazev] || nazev; return [DRUH_POTRAVY[n], ENDEMITY[n] ? 'endemit' : ''].filter(Boolean).join(' '); };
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
  nazev = ALIASY[nazev] || nazev;
  const v = VELIKOSTI[nazev];
  if (!v) return null;
  const [jak, m] = v;
  const deti = Math.min(15, Math.max(1, Math.round(m / DITE)));
  return h('div', { class: 'zvire-velikost' },
    POTRAVA[nazev] ? h('p', { class: 'zvire-potrava' }, h('strong', {}, '🍽️ Co jí: '), POTRAVA[nazev], '.', DRUH_POTRAVY[nazev] ? ` Je to ${DRUH_POTRAVY[nazev]}.` : '') : null,
    ENDEMITY[nazev] ? h('p', { class: 'zvire-endemit' }, h('strong', {}, '🏝️ Endemit: '), `žije jen ${ENDEMITY[nazev]} a nikde jinde na světě.`) : null,
    // Hmotnost, délka života, rychlost a ohrožení (K016–K019).
    HMOTNOST[nazev] ? h('p', { class: 'zvire-hmotnost' }, h('strong', {}, '⚖️ Váha: '), `${textHmotnosti(HMOTNOST[nazev])}.`) : null,
    ZIVOT[nazev] ? h('p', { class: 'zvire-zivot' }, h('strong', {}, '⏳ Dožívá se: '), `${textZivota(ZIVOT[nazev])} (v přírodě).`) : null,
    RYCHLOST[nazev] ? h('p', { class: 'zvire-rychlost' }, h('strong', {}, '💨 Rychlost: '), `${textRychlosti(RYCHLOST[nazev])}.`) : null,
    STAV_IUCN[IUCN[nazev]] ? h('p', { class: 'zvire-iucn' }, h('strong', {}, '🛡️ Ohrožení: '),
      h('span', { class: 'iucn-stav', style: `background:${STAV_IUCN[IUCN[nazev]][1]};color:${STAV_IUCN[IUCN[nazev]][2]}` }, STAV_IUCN[IUCN[nazev]][0]),
      ` – ${STAV_IUCN[IUCN[nazev]][3]}${POZNAMKA_IUCN[nazev] ? `; ${POZNAMKA_IUCN[nazev]}` : ''}.`) : null,
    h('p', { class: 'zvire-delka' }, h('strong', {}, `📏 ${jak[0].toUpperCase()}${jak.slice(1)}: asi ${metru(m)}. `), srovnaniSDitetem(jak, m)),
    h('p', { class: 'zvire-velikost-obrazek', 'aria-hidden': 'true' }, h('span', { class: 'zvire-velikost-zvire' }, ikona), ' ', '🧒'.repeat(deti)),
    h('p', { class: 'poznamka' }, 'Dítě na obrázku měří asi 1,2 metru – velikosti zvířat jsou přibližné, pro dospělé zvíře.'));
}
