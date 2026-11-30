// Nápověda „Co tu můžu dělat?“ a novinky po aktualizaci (ty se ukážou jednou – jen tomu, kdo už web dřív používal).
import { h } from './dom.js?v=cebbab8e';
import { RYCHLOSTI_CTENI, ctiNahlas, mluv, nastavCteni, nastavRychlost, rychlostCteni, tlacitkoHlas, umiCesky } from './hlas.js?v=cebbab8e';
import { nastavPanely, nastavPismo, nastavZvuky, vetsiPismo, vyraznePanely, zvukyZapnute } from './efekty.js?v=cebbab8e';
import { OBJEVUJ } from './objevuj.js?v=cebbab8e';

// Při každé větší novince změnit – vracejícím se uživatelům se pak novinky jednou ukážou.
export const NOVINKY_ID = '2026-12-01h';

// [ikona, název, popis, akce] – akce = klíč do mapy funkcí z app.js (tlačítko „Vyzkoušet“).
// Skupiny jsou stejné jako v rozcestníku 🚀 Objevuj – nápověda k nim jen přidá ovládání a tipy.
const JAK_NA_TO = {
  nazev: '👆 Jak na to', polozky: [
    ['👆', 'Ovládání glóbu', 'Otáčej prstem, přibližuj dvěma prsty nebo kolečkem myši. Klepni na stát, město, řeku nebo horu a ukáže se karta.', null],
    ['⬆️', 'Pohled shora', 'Když se mapa naklopí nebo pootočí, tlačítko „⬆️ Pohled shora“ ji srovná. Naklápět jde jen ve 3D horách.', null],
    ['🗣️', 'Čti mi nahlas', 'Tlačítko 🔈 nahoře: karty, otázky, vysvětlení i výpravy se přečtou samy. 🔊 u textu přečte jen ten text, druhé klepnutí zastaví. Rychlost čtení je v Nastavení dole.', 'cteni'],
    ['🔍', 'Hledání', 'Stát, město, každá obec i vesnice v Česku, řeka, hora, hrad, jídlo – ale i planeta, dinosaurus nebo rok v dějinách. Poradí si s překlepem i s nadiktovaným „v Čelákovicích“; co nenajde, zkusí na internetu.', 'hledani'],
    ['🗺️', 'Karta státu', 'Vlajka, hymna, pozdrav, jídlo, svátek, počasí, porovnání s Českem – a jak tu vypadal svět v minulosti.', null],
    ['🧩', 'Vrstvy', 'Co je na mapě vidět: zvířata, UNESCO, rekordy, hrady, časová pásma, podklad satelit nebo 3D hory.', 'vrstvy'],
    ['🌍', 'Zpět na Zemi', 'Z Měsíce, pravěku nebo minulosti vede zpátky vždy tlačítko „🌍 Zpět“ v horním panelu (nebo klávesa Esc).', null],
  ],
};
const PRO_RODICE = {
  nazev: '👪 Pro rodiče', polozky: [
    ['👪', 'Přehled a vlastní kvíz', 'Jak se dítěti daří, co se plete, a kvíz na míru (třeba státy EU na test).', 'rodice'],
    ['📅', 'Kalendář svátků', 'Co se kde slaví – Vánoce na pláži, svátek barev, svátek světel…', 'kalendar'],
    ['📥', 'Bez internetu', 'V panelu Vrstvy jde glóbus uložit do zařízení – pak funguje i offline.', 'vrstvy'],
  ],
};
const SKUPINY = [JAK_NA_TO, ...OBJEVUJ.map((s) => ({ ...s, polozky: s.polozky.filter(([, , , klic]) => klic !== 'napoveda') })), PRO_RODICE];

const NOVE = [
  ['🗣️', 'Čti mi nahlas', 'Tlačítko 🔈 nahoře zapne předčítání: glóbus sám přečte kartu, otázku, vysvětlení po odpovědi, krok výpravy i oznámení. U textů je 🔊 – čtená věta svítí a druhé klepnutí čtení zastaví.', 'cteni'],
  ['🔍', 'Hledání najde každou obec', 'Všech 6 259 obcí a 9 000 vesnic a čtvrtí Česka i okresy. Rozumí diktování („Najdi Čelákovice“, „v Čelákovicích“), zkratkám a souřadnicím, místo ukáže značkou a co nenajde, zkusí na internetu.', 'hledani'],
  ['⚔️', 'Souboj o mapu – ještě lepší', 'Rychlý start jedním klepnutím, přehledné nastavení hráčů, deník tahů soupeřů, předání zařízení ve dvou, otázky na mapě se špendlíkem a tlačítko Dál vždy po ruce. Hra o území proti počítači nebo ve 2–4 hráčích.', 'souboj'],
  ['🚀', 'Objevuj', 'Všechno, co glóbus umí, na jednom místě – velké tlačítko vlevo dole. A na konci výprav, lekcí a kvízů „Co dál?“.', 'objevuj'],
  ['⏳', 'Výprava Cesta časem po Česku', 'Od Římanů a Velké Moravy přes Karla IV. a Napoleona až k Československu – na mapách minulosti.', 'vypravaCas'],
  ['🚀', 'Výprava Na Měsíc a na Mars', 'Apollo 11, kráter Tycho, Olympus Mons a Perseverance – Měsíc a Mars teď mají ostré snímky NASA.', 'vypravaVesmir'],
  ['🕰️', 'Stát v minulosti', 'V kartě státu „V minulosti“: komu tu patřila země. V mapách minulosti zase „Dnes je tu…“ a dnešní hranice.', null],
  ['🎯', 'Kvízy Mapy minulosti a Planety', 'Která říše svítí žlutě v roce 1914? Poznáš planetu podle povrchu?', 'kvizDejiny'],
  ['🏞️', 'Rekordy podle skutečného tvaru', 'Nil, Amazonka nebo Vltava se počítají kdekoli na toku a po odpovědi se celé rozsvítí.', 'kvizRekordy'],
  ['🏫', 'Dvě nové lekce', 'Jak se měnila mapa Evropy a Sluneční soustava.', 'skola'],
  ['🔍', 'Čitelnější mapa zblízka', 'Barvy se zblízka ztlumí, přibude satelit, silnice a obce. Nakloněnou mapu srovná ⬆️ Pohled shora.', null],
  ['🦕', 'Česko v pravěku', 'Značka ukáže, kde leželo dnešní Česko před miliony let – z dinosaurů v kvízu se jde rovnou do pravěku.', 'pravek'],
  ['🧑‍🚀', 'Nové odznaky a razítka', 'Astronaut, Cestovatel časem, Historik a Hvězdář – a razítka z vesmíru a z minulosti v pasu.', 'pas'],
  ['▾', 'Panely jdou schovat', 'Minulost, pravěk, planety i stroj času: „▾ Schovat“ nechá jen jeden řádek se šipkami a je vidět celá mapa.', 'pravek'],
];
const NEDAVNO = [
  ['🛰️', 'Satelitní hádanka', 'Kvíz.', 'kvizSatelit'], ['🤝', 'Sousedé a Jazyky', 'Kvízy.', 'kvizSousede'],
  ['🌋', 'Výprava Sopky', 'Od Vesuvu po Krakatou.', 'vypravy'], ['🏫', 'Oceány a polární kraje', 'Lekce.', 'skola'],
  ['⚖️', 'Porovnání států', 'V kartě státu.', null], ['🗺️', 'Diplom cestovatele', 'V pasu.', 'pas'],
  ['🎤', 'Hledání hlasem', 'Mikrofon v hledání.', 'hledani'], ['🍽️', 'Další jídla a svátky', 'Maté, dolma…', 'jidla'],
];

function hlava(nadpis, popis) {
  return h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', {}, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
}

function seznam(polozky, { akce, zavri }, kratce = false) {
  return h('ul', { class: `napoveda-seznam${kratce ? ' kratce' : ''}` }, ...polozky.map(([ikona, nazev, popis, klic]) => h('li', { class: 'napoveda-polozka' },
    h('span', { class: 'napoveda-ikona', 'aria-hidden': 'true' }, ikona),
    h('div', {}, h('strong', {}, nazev, tlacitkoHlas(h, `${nazev}. ${popis}`, `Přečíst: ${nazev}`)), h('p', {}, popis)),
    klic && akce[klic] ? h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zavri(); akce[klic](); },
    }, 'Vyzkoušet') : null)));
}

// Nastavení zobrazení – pamatuje si ho prohlížeč (assets/efekty.js).
function nastaveni(api) {
  const prepinac = (popis, zapnuto, zmena) => h('label', { class: 'napoveda-prepinac' },
    h('input', { type: 'checkbox', checked: zapnuto, onchange: (e) => zmena(e.target.checked) }), h('span', {}, popis));
  return h('section', { class: 'napoveda-nastaveni' },
    h('h3', {}, '⚙️ Nastavení'),
    prepinac('🔊 Zvuky v kvízu a ve hrách', zvukyZapnute(), nastavZvuky),
    umiCesky() ? prepinac('🗣️ Čti mi nahlas – karty, otázky, vysvětlení a výpravy se přečtou samy (taky tlačítko 🔈 nahoře)', ctiNahlas(), (zap) => {
      nastavCteni(zap);
      if (zap) mluv('Budu ti číst nahlas.');
    }) : null,
    umiCesky() ? h('div', { class: 'napoveda-rychlost', role: 'radiogroup', 'aria-label': 'Rychlost čtení' }, h('span', {}, 'Rychlost čtení:'),
      ...Object.entries(RYCHLOSTI_CTENI).map(([k, [popis]]) => h('button', {
        type: 'button', class: 'kviz-volba', role: 'radio', 'aria-checked': String(rychlostCteni() === k),
        onclick: (e) => {
          nastavRychlost(k);
          for (const b of e.currentTarget.parentElement.querySelectorAll('button')) b.setAttribute('aria-checked', String(b === e.currentTarget));
          mluv('Takhle rychle budu číst.');
        },
      }, popis))) : null,
    prepinac('🔠 Větší písmo', vetsiPismo(), nastavPismo),
    prepinac('🌓 Výrazné panely (bez průhlednosti – lépe se čtou)', vyraznePanely(), nastavPanely),
    api.akce.vychoziVrstvy ? h('p', {}, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { api.zavri(); api.akce.vychoziVrstvy(); } }, '↺ Vrátit mapu a vrstvy na začátek')) : null,
    h('p', { class: 'poznamka' }, '⌨️ Na klávesnici: ', h('kbd', {}, '/'), ' hledání · ', h('kbd', {}, '?'), ' nápověda · ', h('kbd', {}, 'Esc'), ' zavře okno · ',
      h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' kroky výpravy'));
}

export function vykresliNapovedu(el, api) {
  el.replaceChildren(
    hlava('❓ Co tu můžu dělat?', 'Glóbus jde otáčet prstem, přibližovat dvěma prsty (nebo kolečkem myši) a na všechno se dá klepnout.'),
    h('div', { class: 'napoveda-telo' },
      h('p', { class: 'napoveda-novinky-odkaz' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vykresliNovinky(el, api) }, '🆕 Co je nového')),
      ...SKUPINY.map((s) => h('section', {}, h('h3', {}, s.nazev), seznam(s.polozky, api))), nastaveni(api)));
}

export function vykresliNovinky(el, api) {
  el.replaceChildren(
    hlava('🆕 Co je na Glóbu nového', 'Od tvé poslední návštěvy přibylo:'),
    h('div', { class: 'napoveda-telo' },
      h('section', {}, h('h3', {}, 'Úplně nové'), seznam(NOVE, api)),
      h('section', {}, h('h3', {}, 'Nedávno přibylo'), seznam(NEDAVNO, api, true)),
      h('p', { class: 'napoveda-pata' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => vykresliNapovedu(el, api) }, '❓ Všechno, co tu jde dělat'),
        h('button', { type: 'button', class: 'tlacitko-start', onclick: api.zavri }, 'Jdu objevovat!'))));
}

// Ukázat novinky? true = vracející se uživatel, který je ještě neviděl; 'tip' = nový návštěvník (jen tip na nápovědu).
export function cekajiNovinky() {
  try {
    const videl = localStorage.getItem('globus-novinky');
    if (videl === NOVINKY_ID) return false;
    const vraci = ['globus-pas', 'globus-den', 'globus-nastaveni', 'globus-kviz'].some((k) => localStorage.getItem(k));
    localStorage.setItem('globus-novinky', NOVINKY_ID);
    return vraci ? true : 'tip';
  } catch {
    return false;
  }
}
