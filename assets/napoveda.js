// Nápověda „Co tu můžu dělat?“ a novinky po aktualizaci (ty se ukážou jednou – jen tomu, kdo už web dřív používal).
import { h } from './dom.js?v=c7404ece';

// Při každé větší novince změnit – vracejícím se uživatelům se pak novinky jednou ukážou.
export const NOVINKY_ID = '2026-11-30';

// [ikona, název, popis, akce] – akce = klíč do mapy funkcí z app.js (tlačítko „Vyzkoušet“).
const SKUPINY = [
  {
    nazev: '🔎 Objevuj', polozky: [
      ['🔍', 'Hledání', 'Napiš stát, město, řeku, horu, hrad nebo jídlo – poradí si i s překlepem a s „Anglie“ nebo „Amerika“.', 'hledani'],
      ['🗺️', 'Karta státu', 'Klepni na stát na glóbu: vlajka, hymna, pozdrav, anglický název, typické jídlo, svátek, počasí…', null],
      ['🧭', 'Výpravy s průvodcem', 'Glóbus tě provede kolem světa, po Vltavě, k sedmi divům nebo do Alp a Himálaje ve 3D.', 'vypravy'],
      ['✈️', 'Letíme do…', 'Naplánuj cestu: jak daleko to je, jak dlouho se letí, kolik je tam hodin a co si zabalit.', 'cesta'],
      ['📍', 'Kde jsem?', 'Ukáže, kde právě jsi, jak vysoko, kdy u tebe vychází Slunce a kde jsou protinožci.', 'kdeJsem'],
      ['🧩', 'Vrstvy', 'Zvířata, památky UNESCO, rekordy Země, jídla světa, hrady a zámky, počasí, krajiny a další.', 'vrstvy'],
    ],
  },
  {
    nazev: '🎓 Uč se', polozky: [
      ['🏫', 'Škola', 'Krátké lekce podle učiva vlastivědy a zeměpisu – s ukázkou na glóbu a otázkami na konec.', 'skola'],
      ['☀️', 'Otázka dne', 'Každý den jedna nová otázka a přehled svátků ve světě. Sbírej sérii dní v řadě.', 'den'],
      ['🎯', 'Kvíz', 'Státy, města, vlajky, řeky, hymny, obrysy, jídla, anglické názvy, Česko… I pro celou rodinu.', 'kviz'],
    ],
  },
  {
    nazev: '🎲 Hraj', polozky: [
      ['🃏', 'Pexeso', 'Vlajky a státy, státy a hlavní města, nebo česky a anglicky – sám, nebo ve dvou.', 'pexeso'],
      ['🂡', 'Kvarteto států', 'Karetní hra proti počítači: přebij ho rozlohou, obyvateli nebo horami.', 'kvarteto'],
      ['🧩', 'Skládačka', 'Přetáhni obrys státu nebo kraje Česka na jeho místo na glóbu.', 'skladacka'],
    ],
  },
  {
    nazev: '⏳ Čas a vesmír', polozky: [
      ['🏛️', 'Mapy minulosti', 'Jak vypadal svět za Římanů, za Karla IV. nebo v roce 1918.', 'dejiny'],
      ['🦖', 'Pravěká Země', 'Pangea, dinosauři a kam se pevniny za miliony let posunuly.', 'pravek'],
      ['🪐', 'Sluneční soustava', 'Proměň glóbus v Měsíc, Mars, Jupiter, Saturn nebo jinou planetu.', 'planety'],
      ['🌓', 'Den a noc', 'Kde je teď noc a stroj času, který ukáže roční období.', 'noc'],
      ['📅', 'Kalendář svátků', 'Co se kde slaví – Vánoce na pláži, svátek barev, svátek světel…', 'kalendar'],
    ],
  },
  {
    nazev: '🛂 Sbírej a tvoř', polozky: [
      ['🛂', 'Cestovatelský pas', 'Razítka za objevené státy, odznaky a deník míst, kde jsi byl/a nebo kam chceš.', 'pas'],
      ['📏', 'Měření', 'Změř vzdálenost mezi dvěma místy. V kartě státu jde porovnat jeho skutečnou velikost.', 'mereni'],
      ['🖨️', 'Tisk', 'Vytiskni slepou mapu nebo pracovní list z toho, co je zrovna vidět na glóbu.', 'tisk'],
      ['⤓', 'Mapy ke stažení', 'Hotové mapy světadílů a Česka k tisku – i slepé.', 'stahovani'],
    ],
  },
  {
    nazev: '👪 Pro rodiče', polozky: [
      ['👪', 'Přehled a vlastní kvíz', 'Jak se dítěti daří, co se plete, a kvíz na míru (třeba státy EU na test).', 'rodice'],
      ['📥', 'Bez internetu', 'V panelu Vrstvy jde glóbus uložit do zařízení – pak funguje i offline.', 'vrstvy'],
    ],
  },
];

const NOVE = [
  ['🎲', 'Hry: pexeso, kvarteto a skládačka', 'Najdi dvojice vlajek, přebij počítač v kartách, nebo slož státy na glóbu.', 'hry'],
  ['🔤', 'Anglicky', 'V kartě státu je anglický název (i nahlas) a v kvízu nové téma Anglicky.', 'kvizAnglicky'],
  ['📅', 'Kalendář svátků na celý rok', 'Co se kde slaví v příštích dvanácti měsících.', 'kalendar'],
  ['🔍', 'Chytřejší hledání', 'Najde i „Anglie“, „Amerika“ nebo „Holandsko“ a poradí si s překlepy.', 'hledani'],
  ['🏅', 'Nové odznaky', 'Za hry, hrady, jídla, svátky, pravěk a angličtinu.', 'pas'],
];
const NEDAVNO = [
  ['🏫', 'Škola', 'Lekce podle učiva.', 'skola'], ['🦖', 'Pravěká Země', 'Dinosauři a Pangea.', 'pravek'],
  ['🏰', 'Hrady a zámky', 'Přes 1 700 míst v Česku.', 'hrady'], ['🍽️', 'Jídla světa', 'Co se kde jí.', 'jidla'],
  ['✈️', 'Letíme do…', 'Plánovač cesty.', 'cesta'], ['📍', 'Kde jsem?', 'Tvoje poloha na glóbu.', 'kdeJsem'],
  ['🪐', 'Sluneční soustava', 'Všechny planety.', 'planety'], ['👪', 'Pro rodiče', 'Přehled a vlastní kvíz.', 'rodice'],
];

function hlava(nadpis, popis) {
  return h('div', { class: 'dialog-hlava' },
    h('div', {}, h('h2', {}, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×')));
}

function seznam(polozky, { akce, zavri }, kratce = false) {
  return h('ul', { class: `napoveda-seznam${kratce ? ' kratce' : ''}` }, ...polozky.map(([ikona, nazev, popis, klic]) => h('li', { class: 'napoveda-polozka' },
    h('span', { class: 'napoveda-ikona', 'aria-hidden': 'true' }, ikona),
    h('div', {}, h('strong', {}, nazev), h('p', {}, popis)),
    klic && akce[klic] ? h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zavri(); akce[klic](); },
    }, 'Vyzkoušet') : null)));
}

export function vykresliNapovedu(el, api) {
  el.replaceChildren(
    hlava('❓ Co tu můžu dělat?', 'Glóbus jde otáčet prstem, přibližovat dvěma prsty (nebo kolečkem myši) a na všechno se dá klepnout.'),
    h('div', { class: 'napoveda-telo' }, ...SKUPINY.map((s) => h('section', {}, h('h3', {}, s.nazev), seznam(s.polozky, api)))));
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
