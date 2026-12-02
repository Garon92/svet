// Hry dětí ve světě (G069): tradiční hry z různých zemí s krátkými pravidly – a kde ta země leží na glóbu.
// A jak se slaví narozeniny ve světě (E066) – obojí ve stejném okně s kartami.
import { h } from './dom.js?v=475e4784';
import { tlacitkoCti } from './hlas.js?v=475e4784';

// [stát, název hry, ikona, pravidla krátce]
export const HRY_SVETA = [
  ['CZE', 'Cukr, káva, limonáda', '🧍', 'Jeden hráč stojí čelem ke zdi a říká „cukr, káva, limonáda, čaj, rum, bum“. Ostatní se k němu zatím plíží – na „bum“ se otočí a kdo se ještě hýbe, jde zpátky na start.'],
  ['CZE', 'Skákací panák', '🦶', 'Na zem se nakreslí panák z políček. Hodíš kamínek do políčka a skáčeš po jedné noze tak, abys políčko s kamínkem přeskočil.'],
  ['JPN', 'Daruma-san ga koronda', '🎎', 'Japonská obdoba hry Cukr, káva, limonáda. Místo říkanky se volá „Darumasan ga koronda“ – „panáček daruma upadl“.'],
  ['JPN', 'Kendama', '🪀', 'Dřevěná hračka – kulička na provázku, kterou chytáš do misek nebo na špičku. Chce to hodně trpělivosti.'],
  ['CHN', 'Ťien-c’', '🪶', 'Velký košíček s peříčky, který se kope nohama do vzduchu. Kdo ho udrží nejdéle, aniž spadne na zem?'],
  ['CHN', 'Tangram', '🔷', 'Skládačka ze sedmi dílků – pěti trojúhelníků, čtverce a kosodélníku. Poskládáš z nich zvířátka, lidi i lodě.'],
  ['KOR', 'Jut-nori', '🪵', 'Rodinná hra o Novém roce. Místo kostky se házejí čtyři dřívka a podle toho, jak dopadnou, se jde figurkou dopředu.'],
  ['KOR', 'Kongi', '🪨', 'Hra s pěti kamínky: vyhodíš jeden do vzduchu, sebereš ze země další a chytíš ten letící – a pořád dokola.'],
  ['IND', 'Kabaddi', '🤼', 'Útočník vběhne na polovinu soupeřů a na jeden nádech opakuje „kabaddi, kabaddi“. Snaží se někoho dotknout a vrátit zpátky – soupeři ho chtějí zastavit.'],
  ['IND', 'Kho-kho', '🏃', 'Honič smí běhat jen jedním směrem. Když potřebuje jinam, plácne sedícího spoluhráče, zavolá „kho!“ a ten honí místo něj.'],
  ['AFG', 'Souboj draků', '🪁', 'Na jaře se nad městy pouštějí papíroví draci. Jejich lanka se kříží a vyhrává ten, kdo lanko soupeře přetře.'],
  ['TUR', 'Čelik čomak', '🏏', 'Dlouhou holí se nadhodí a odpálí krátký kolík co nejdál. Podobnou hru hrají i děti v Indii – říkají jí gilli-danda.'],
  ['RUS', 'Gorodki', '🪵', 'Z dřevěných válečků se postaví obrazec a hráči ho z dálky rozbíjejí házením dlouhé hole.'],
  ['FIN', 'Mölkky', '🎳', 'Hází se dřevěnou kuželkou na dvanáct očíslovaných kolíků. Vyhraje, kdo má přesně 50 bodů – kdo přetáhne, padá zpátky na 25.'],
  ['SWE', 'Kubb', '👑', 'Říká se jí vikingské šachy. Házením dřevěných kolíků se shazují soupeřovy špalíky a nakonec král uprostřed.'],
  ['NLD', 'Sjoelen', '🥌', 'Na dlouhém dřevěném stole se posílají dřevěné kotouče do čtyř branek – každá branka má jiný počet bodů.'],
  ['GBR', 'Conkers', '🌰', 'Na podzim se hraje s kaštany na provázku. Hráči do sebe kaštany střídavě tlučou, dokud jeden nepraskne.'],
  ['ITA', 'Bocce', '⚪', 'Koule se hází co nejblíž k malé kuličce. Podobná hra ve Francii se jmenuje pétanque.'],
  ['EGY', 'Senet', '🏺', 'Jedna z nejstarších deskových her světa. Hráli ji už staří Egypťané před 5 000 lety – desky se našly i v hrobkách faraonů.'],
  ['GHA', 'Oware', '🫘', 'Desková hra s dvanácti jamkami a semínky. Hráči rozdělují semínka po jamkách dokola a sbírají je – vyhraje, kdo jich má víc.'],
  ['TZA', 'Bao', '🪨', 'Hra se semínky ze Zanzibaru a Tanzanie. Deska má čtyři řady jamek – patří k nejtěžším hrám s kamínky na světě.'],
  ['ZAF', 'Morabaraba', '⚫', 'Hráči tvoří řady po třech kamenech („mlýn“) a za každý mlýn seberou soupeři jeden kámen. U nás se podobné hře říká mlýn.'],
  ['MEX', 'Piňata', '🪅', 'Papírová figurka plná sladkostí visí na provázku. Děti se zavázanýma očima do ní tlučou holí, dokud nepraskne.'],
  ['MEX', 'Lotería', '🃏', 'Mexické obrázkové bingo – místo čísel se vyvolávají obrázky jako „el gallo“ (kohout) nebo „la luna“ (měsíc).'],
  ['USA', 'Kickball', '⚽', 'Něco jako baseball, ale místo pálky se kope do velkého gumového míče a pak se běží po metách.'],
  ['BRA', 'Peteca', '🏸', 'Míček s peříčky, který se odráží dlaní – nesmí spadnout na zem. Je to něco jako badminton bez rakety.'],
  ['CHL', 'Trompo', '🌀', 'Dřevěná káča, kterou roztočíš omotaným provázkem. Šikulové ji chytí do dlaně, i když se pořád točí.'],
];

// Jak se slaví narozeniny ve světě (E066) – v den narozenin se nabídne jako narozeninová výprava.
// [stát, zvyk, ikona, popis]
export const NAROZENINY_SVETA = [
  ['CZE', 'Hodně štěstí, zdraví', '🎉', 'U nás se zpívá „Hodně štěstí, zdraví“ a sfoukávají se svíčky na dortu. Kdo je sfoukne všechny naráz, tomu se prý splní přání.'],
  ['MEX', 'Piňata', '🪅', 'Na oslavě visí piňata – papírová figurka plná bonbonů. Děti do ní se zavázanýma očima tlučou holí, dokud nepraskne a bonbony se nevysypou.'],
  ['DNK', 'Vlajka v okně', '🚩', 'Když má někdo narozeniny, vyvěsí rodina za okno dánskou vlajku – celá ulice pak ví, kdo slaví.'],
  ['CAN', 'Namazaný nos', '🧈', 'V kanadském Novém Skotsku namažou oslavenci nos máslem. Namazaný nos je kluzký, takže po něm smůla sklouzne.'],
  ['CHN', 'Nudle dlouhého života', '🍜', 'K narozeninám se jedí dlouhé nudle. Nesmějí se přetrhnout ani překousnout – čím delší nudle, tím delší život.'],
  ['KOR', 'Polévka z mořských řas', '🥣', 'V Koreji se k narozeninám jí polévka z mořských řas. Stejnou polévku jedí maminky po porodu – připomíná den, kdy se dítě narodilo.'],
  ['VNM', 'Všichni naráz', '🧧', 'Ve Vietnamu se dřív o rok starším stával každý najednou – o svátku Tết, na začátku roku podle Měsíce. Děti dostávají červené obálky s penězi pro štěstí.'],
  ['NLD', 'Korunní narozeniny', '👑', 'Pět, deset, patnáct… Kulatým narozeninám se v Nizozemsku říká korunní a oslavenec dostane větší dárek. Gratuluje se i rodičům a sourozencům.'],
  ['GHA', 'Snídaně oto', '🍠', 'V Ghaně dostane oslavenec k snídani oto – placky z rozmačkaných jamů (sladkých hlíz) a vajec, smažené na palmovém oleji.'],
  ['BRA', 'Tahání za ouško', '👂', 'V Brazílii oslavence jemně zatahají za ušní lalůček – jednou za každý rok. K oslavě patří čokoládové kuličky brigadeiro.'],
  ['IRL', 'Ťuknutí pro štěstí', '🙌', 'V Irsku oslavence zvednou za ruce a nohy a jemně ho ťuknou o zem – jednou za každý rok a ještě jednou pro štěstí.'],
  ['JAM', 'Mouka na hlavu', '🌾', 'Na Jamajce kamarádi oslavence pro legraci posypou moukou. Kdo má narozeniny, musí počítat s bílými vlasy!'],
  ['IND', 'Barevné oblečení', '🍬', 'V Indii jde dítě v den narozenin do školy v novém barevném oblečení místo uniformy a rozdá spolužákům bonbony.'],
  ['AUS', 'Pohádkový chléb', '🍞', 'Na dětských oslavách v Austrálii se jí „fairy bread“ – chléb s máslem posypaný barevným cukrovým posypem.'],
  ['DEU', 'Svíčka života', '🕯️', 'V Německu se blahopřeje až v den narozenin – dřív to prý nosí smůlu. Na stole hoří svíčka života s čísly let.'],
  ['SWE', 'Snídaně do postele', '🎶', 'Ve Švédsku rodina ráno přinese oslavenci snídani do postele a zazpívá mu píseň, aby žil sto let.'],
  ['JPN', 'Šiči-go-san', '👘', 'Japonské děti ve věku 3, 5 a 7 let slaví v listopadu svátek Šiči-go-san. Oblečou si kimono a dostanou dlouhé bonbony pro dlouhý život.'],
  ['USA', 'Happy Birthday', '🎂', 'Nejznámější narozeninovou píseň na světě vymyslely dvě sestry učitelky z USA – původně jako ranní pozdrav ve školce.'],
  ['RUS', 'Narozeninový koláč', '🥧', 'V Rusku se místo dortu někdy peče koláč, do jehož kůrky se vyryje přání k narozeninám.'],
  ['NGA', 'Velké kulaté oslavy', '🥁', 'V Nigérii se nejvíc slaví 1., 5., 10., 15. a další kulaté narozeniny – s hudbou, tancem a jídlem pro spoustu hostů.'],
  ['ISR', 'Židle do výšky', '🪑', 'V Izraeli posadí oslavence na židli a zvednou ho do vzduchu – tolikrát, kolik mu je let, a ještě jednou navíc.'],
  ['GBR', 'Mince v dortu', '🪙', 'V Británii se dřív do narozeninového dortu zapékaly drobnosti. Kdo našel minci, toho prý čekalo bohatství.'],
];

// Okno s kartami ze světa (hry, narozeniny): polozky = [stát, název, ikona, text]; 🌍 přeletí na stát a okno zavře.
const dialogy = new Map();
function otevriKartyStatu({ id, nadpis, popis, polozky, api, precist }) {
  let dialog = dialogy.get(id);
  if (!dialog) {
    dialog = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialogy.set(id, dialog);
  }
  const info = api.info || {};
  const karty = polozky.filter(([st]) => info[st]).map(([st, nazev, ikona, text]) => {
    const s = info[st];
    const odstavec = h('p', { class: 'hry-sveta-text' }, text);
    return h('article', { class: 'hry-sveta-hra', 'data-stat': st },
      h('div', { class: 'hry-sveta-hlava' },
        s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '', loading: 'lazy' }) : null,
        h('strong', {}, `${ikona} ${nazev}`), h('small', {}, ` · ${s.name}`)),
      odstavec,
      h('div', { class: 'kviz-tlacitka' }, tlacitkoCti(odstavec, `${precist}: ${nazev}`, { napis: '🔊 Přečíst', uvod: `${nazev}, ${s.name}.` }),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { dialog.close(); api.ukazStat?.(st); } }, '🌍 Ukaž na glóbu')));
  });
  dialog.replaceChildren(h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), h('p', {}, popis)),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
  h('div', { class: 'nastroj-obsah hry-sveta' }, ...karty));
  if (!dialog.open) dialog.showModal();
  return karty.length;
}
/** api: { info: stav.info, ukazStat(id) } */
export function otevriHrySveta(api) {
  return otevriKartyStatu({ id: 'hry-sveta', nadpis: '🪁 Hry dětí ve světě', popis: 'Na co si hrají děti v jiných zemích? Vyzkoušej to taky – venku nebo doma.', polozky: HRY_SVETA, api, precist: 'Přečíst pravidla' });
}
export function otevriNarozeninySveta(api) {
  return otevriKartyStatu({ id: 'narozeniny-sveta', nadpis: '🎂 Narozeniny ve světě', popis: 'Jak se slaví narozeniny jinde? Vyber si, kam se vydáš na narozeninovou výpravu.', polozky: NAROZENINY_SVETA, api, precist: 'Přečíst' });
}
