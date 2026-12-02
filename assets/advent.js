// Adventní kalendář na glóbu (E070): 24 okének – každý prosincový den jedno otevře vánoční zvyk jedné země
// a tlačítkem glóbus přiletí. Okénko jde otevřít až v jeho den (po Vánocích do Tří králů všechna).
import { h } from './dom.js?v=596b2117';
import { tlacitkoCti } from './hlas.js?v=596b2117';
import { oslava, zvuk } from './efekty.js?v=596b2117';

// [den, id státu, místo, ikona, zvyk]
export const ADVENT = [
  [1, 'CZE', 'Česko', '🐟', 'U nás nosí dárky Ježíšek. Na Štědrý večer se jí kapr s bramborovým salátem, rozkrojí se jablko – hvězdička uvnitř znamená štěstí – a po vodě se pouštějí lodičky ze skořápek ořechů.'],
  [2, 'SVK', 'Slovensko', '🍯', 'Štědrovečerní večeře začíná oplatkou s medem a česnekem, pak přijde kapustnica – hustá polévka z kysaného zelí.'],
  [3, 'POL', 'Polsko', '🍽️', 'Na Wigilii se dává na stůl dvanáct jídel a jedno místo zůstane volné – pro pocestného, který by mohl zaklepat.'],
  [4, 'DEU', 'Německo', '🕯️', 'Adventní věnec se čtyřmi svíčkami vymyslel v roce 1839 v Hamburku Johann Hinrich Wichern. Z Německa jsou i vánoční trhy a štola.'],
  [5, 'AUT', 'Rakousko', '🎶', 'Koleda Tichá noc zazněla poprvé na Štědrý den 1818 v kostele v Oberndorfu u Salcburku. Dnes se zpívá ve stovkách jazyků.'],
  [6, 'NLD', 'Nizozemsko', '⛵', 'Sinterklaas připlouvá lodí a dárky nosí večer 5. prosince. Děti mu do bot nechávají mrkev pro jeho koně.'],
  [7, 'ITA', 'Itálie', '🧹', 'Svatý František z Assisi postavil v roce 1223 v Grecciu první živý betlém. A 6. ledna nosí hodným dětem sladkosti čarodějnice Befana.'],
  [8, 'ESP', 'Španělsko', '🍇', 'Dárky přinášejí Tři králové v noci na 6. ledna. A na Silvestra o půlnoci se k dvanácti úderům hodin sní dvanáct kuliček hroznového vína.'],
  [9, 'FRA', 'Francie', '🪵', 'Ke Štědrému večeru patří bûche de Noël – dort ve tvaru polena. Dárky nosí Père Noël.'],
  [10, 'GBR', 'Spojené království', '🎉', 'Na sváteční tabuli nechybějí crackers – papírové válečky, které při roztržení bouchnou a vypadne z nich papírová koruna a vtip.'],
  [11, 'SWE', 'Švédsko', '👑', 'Na svátek svaté Lucie 13. prosince chodí dívky v bílých šatech s věncem svíček na hlavě a zpívají.'],
  [12, 'FIN', 'Finsko', '🧖', 'Joulupukki, finský Santa, bydlí v Laponsku. Na Štědrý den chodí Finové do sauny.'],
  [13, 'NOR', 'Norsko', '🧹', 'Na Štědrý večer se schovávají košťata, aby si na nich čarodějnice a zlí duchové nemohli zalétat.'],
  [14, 'ISL', 'Island', '🎅', 'Na Islandu je třináct vánočních skřítků. Od 12. prosince přichází každou noc jeden a dává dětem do bot dárky – zlobivým brambory.'],
  [15, 'RUS', 'Rusko', '❄️', 'Dárky nosí Děda Mráz se Sněhurkou, a to na Nový rok. Pravoslavné Vánoce se slaví až 7. ledna.'],
  [16, 'UKR', 'Ukrajina', '🕷️', 'Na stromeček se věší ozdobný pavouček – podle pověsti pavouk opředl stromek chudé rodiny a pavučiny se ráno proměnily ve stříbro.'],
  [17, 'GRC', 'Řecko', '⛵', 'Místo stromečku se často zdobí lodička. Dárky nosí Agios Vasilis – svatý Basil – až 1. ledna.'],
  [18, 'MEX', 'Mexiko', '🪅', 'Od 16. do 24. prosince se slaví Las Posadas: průvody s koledami a rozbíjení piňaty plné sladkostí.'],
  [19, 'USA', 'Spojené státy americké', '🦌', 'Santa Claus létá na saních se soby. Děti mu nechávají sklenici mléka a sušenky a sobům mrkev.'],
  [20, 'AUS', 'Austrálie', '🏖️', 'Vánoce jsou tu v létě – lidé obědvají venku nebo na pláži a Santa prý přijíždí na surfu.'],
  [21, 'PHL', 'Filipíny', '⭐', 'Na Filipínách se Vánoce slaví nejdéle na světě – koledy hrají už od září. Domy zdobí svítící hvězdy parol.'],
  [22, 'JPN', 'Japonsko', '🍓', 'Vánoce tu nejsou svátek, ale na Štědrý večer si mnoho rodin dá smažené kuře a vánoční dort s jahodami.'],
  [23, 'ETH', 'Etiopie', '🤍', 'Vánoce – Genna – se slaví 7. ledna. Lidé se oblékají do bílého a jdou brzy ráno do kostela.'],
  [24, 'PSX', 'Betlém', '✨', 'Podle Bible se v Betlémě narodil Ježíš. Nad místem stojí Bazilika Narození Páně – jeden z nejstarších kostelů na světě.'],
];

const KLIC = 'globus-advent';
const otevrena = () => { try { return JSON.parse(localStorage.getItem(KLIC) || '[]'); } catch { return []; } };
const zapisOtevrena = (x) => { try { localStorage.setItem(KLIC, JSON.stringify(x)); } catch { /* soukromé okno */ } };
// Okénko jde otevřít v prosinci od jeho dne; po Vánocích do Tří králů všechna.
export function smiOtevrit(den, d = new Date()) {
  if (d.getMonth() === 11) return d.getDate() >= den;
  return d.getMonth() === 0 && d.getDate() <= 6;
}
// Pořadí okének v mřížce je zamíchané (jako u papírového kalendáře), ale pořád stejné.
const PORADI = [7, 15, 2, 21, 10, 18, 4, 13, 24, 1, 19, 9, 16, 6, 22, 12, 3, 20, 14, 8, 23, 5, 17, 11];

/** @param {object} api – ukazStat(id) */
export function otevriAdvent(api = {}, { datum = new Date() } = {}) {
  let d = document.getElementById('advent');
  if (!d) {
    d = h('dialog', { id: 'advent', class: 'dialog dialog-nastroj', 'aria-labelledby': 'advent-nadpis' });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
  }
  const detail = h('div', { class: 'advent-detail', 'aria-live': 'polite' });
  const mrizka = h('div', { class: 'advent-mrizka' });
  const vykresli = () => {
    const hotova = new Set(otevrena());
    mrizka.replaceChildren(...PORADI.map((den) => {
      const [, , , ikona] = ADVENT[den - 1];
      const smi = smiOtevrit(den, datum);
      return h('button', {
        type: 'button', class: `advent-okenko${hotova.has(den) ? ' otevrene' : ''}`, 'data-den': den, 'aria-disabled': smi ? null : 'true',
        'aria-label': hotova.has(den) ? `${den}. prosinec – otevřené` : smi ? `Otevřít okénko ${den}` : `Okénko ${den} – otevře se ${den}. prosince`,
        onclick: () => otevri(den),
      }, hotova.has(den) ? h('span', { 'aria-hidden': 'true' }, ikona) : null, h('strong', {}, String(den)));
    }));
  };
  const otevri = (den) => {
    if (!smiOtevrit(den, datum)) {
      zvuk('chyba');
      detail.replaceChildren(h('p', { class: 'poznamka' }, `🔒 Okénko ${den} se otevře ${den}. prosince – ještě chvilku vydrž!`));
      return;
    }
    const [, id, misto, ikona, text] = ADVENT[den - 1];
    const hotova = otevrena();
    if (!hotova.includes(den)) {
      hotova.push(den);
      zapisOtevrena(hotova);
      zvuk('odznak');
      if (hotova.length === 24) oslava();
    }
    const p = h('p', {}, text);
    detail.replaceChildren(
      h('h3', {}, `${ikona} ${den}. prosince – ${misto}`, tlacitkoCti(() => p, 'Přečíst', { uvod: misto })), p,
      api.ukazStat ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { d.close(); api.ukazStat(id); } }, '🌍 Ukázat na glóbu') : null,
      hotova.length === 24 ? h('p', { class: 'kviz-ok' }, '🎉 Otevřel/a jsi všech 24 okének – krásné Vánoce!') : null);
    vykresli();
  };
  vykresli();
  d.replaceChildren(
    h('div', { class: 'dialog-hlava' },
      h('div', {}, h('h2', { id: 'advent-nadpis' }, '🎄 Adventní kalendář'), h('p', {}, 'Každý den v prosinci jedno okénko – vánoční zvyk jedné země světa.')),
      h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
    h('div', { class: 'nastroj-obsah' }, mrizka, detail));
  if (!d.open) d.showModal();
  return d;
}
