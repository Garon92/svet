// Hry dětí ve světě (G069): tradiční hry z různých zemí s krátkými pravidly – a kde ta země leží na glóbu.
import { h } from './dom.js?v=5d272fe3';
import { tlacitkoCti } from './hlas.js?v=5d272fe3';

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

let dialog = null;
/** api: { info: stav.info, ukazStat(id) } */
export function otevriHrySveta(api) {
  if (!dialog) {
    dialog = h('dialog', { id: 'hry-sveta', class: 'dialog dialog-nastroj', 'aria-labelledby': 'hry-sveta-nadpis' });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }
  const info = api.info || {};
  const polozky = HRY_SVETA.filter(([id]) => info[id]).map(([id, nazev, ikona, text]) => {
    const s = info[id];
    const pravidla = h('p', { class: 'hry-sveta-text' }, text);
    return h('article', { class: 'hry-sveta-hra', 'data-stat': id },
      h('div', { class: 'hry-sveta-hlava' },
        s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: '', loading: 'lazy' }) : null,
        h('strong', {}, `${ikona} ${nazev}`), h('small', {}, ` · ${s.name}`)),
      pravidla,
      h('div', { class: 'kviz-tlacitka' }, tlacitkoCti(pravidla, `Přečíst pravidla: ${nazev}`, { napis: '🔊 Přečíst', uvod: `${nazev}, ${s.name}.` }),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { dialog.close(); api.ukazStat?.(id); } }, '🌍 Ukaž na glóbu')));
  });
  dialog.replaceChildren(h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', { id: 'hry-sveta-nadpis' }, '🪁 Hry dětí ve světě'), h('p', {}, 'Na co si hrají děti v jiných zemích? Vyzkoušej to taky – venku nebo doma.')),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
  h('div', { class: 'nastroj-obsah hry-sveta' }, ...polozky));
  if (!dialog.open) dialog.showModal();
  return polozky.length;
}
