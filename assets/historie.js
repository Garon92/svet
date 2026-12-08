// Slavné výbuchy sopek a zemětřesení v historii (vrstva s kartami) a Časová osa Země: jedna osa od vzniku Země
// přes dinosaury a mapy minulosti až po dnešek – klepnutím se glóbus přepne do té doby.
import { h } from './dom.js?v=6cacadbb';
import { ctiSam, tlacitkoCti } from './hlas.js?v=6cacadbb';

export const UDALOSTI = [
  { id: 'vesuv', n: 'Vesuv', rok: 79, druh: 'sopka', bod: [14.426, 40.821], text: 'Výbuch zasypal římská města Pompeje a Herculaneum popelem. Archeologové je vykopávají dodnes – jsou tam ulice, domy, nápisy na zdech i chleba v pecích.' },
  { id: 'lisabon', n: 'Lisabon', rok: 1755, druh: 'zemetreseni', bod: [-9.14, 38.72], text: 'Zemětřesení, vlna tsunami a požáry zničily skoro celé město. Lidé pak začali stavět domy tak, aby zemětřesení vydržely.' },
  { id: 'tambora', n: 'Tambora', rok: 1815, druh: 'sopka', bod: [118.0, -8.25], text: 'Největší výbuch za posledních pár tisíc let. Drobné kapičky ze sopečných plynů zastínily vysoko na obloze Slunce a rok 1816 byl „rokem bez léta“ – i v Evropě v létě sněžilo.' },
  { id: 'krakatoa', n: 'Krakatoa', rok: 1883, druh: 'sopka', bod: [105.42, -6.1], text: 'Jeden z nejhlasitějších zvuků v dějinách – výbuch bylo slyšet až 4 800 km daleko. Ostrov se sopkou skoro celý zmizel.' },
  { id: 'sanfrancisko', n: 'San Francisko', rok: 1906, druh: 'zemetreseni', bod: [-122.42, 37.77], text: 'Zemětřesení a velký požár zničily většinu města. Leží na zlomu San Andreas, kde se dvě desky zemské kůry posouvají kolem sebe.' },
  { id: 'chile', n: 'Valdivie (Chile)', rok: 1960, druh: 'zemetreseni', bod: [-73.05, -39.81], text: 'Nejsilnější zemětřesení, jaké kdy přístroje změřily – síla 9,5. Vlna tsunami doplula přes celý Tichý oceán až do Japonska.' },
  { id: 'sthelens', n: 'Mount St. Helens', rok: 1980, druh: 'sopka', bod: [-122.19, 46.2], text: 'Sopka v USA vybuchla do boku a přišla o vrchol – je o 400 metrů nižší než předtím.' },
  { id: 'pinatubo', n: 'Pinatubo', rok: 1991, druh: 'sopka', bod: [120.35, 15.13], text: 'Popel vyletěl až 35 km vysoko. Sopečné plyny pak na dva roky trochu ochladily celou Zemi.' },
  { id: 'sumatra', n: 'Indický oceán', rok: 2004, druh: 'zemetreseni', bod: [95.85, 3.32], text: 'Zemětřesení pod mořem vyvolalo tsunami, které zasáhlo pobřeží 14 zemí od Indonésie až po Afriku.' },
  { id: 'eyjafjalla', n: 'Eyjafjallajökull', rok: 2010, druh: 'sopka', bod: [-19.62, 63.63], text: 'Islandská sopka pod ledovcem. Mrak popela zastavil letadla nad Evropou skoro na týden.' },
  { id: 'tohoku', n: 'Japonsko', rok: 2011, druh: 'zemetreseni', bod: [142.37, 38.32], text: 'Síla 9,1. Tsunami zaplavilo pobřeží a poškodilo jadernou elektrárnu Fukušima. Hlavní japonský ostrov Honšú se posunul asi o 2,4 metru na východ.' },
  { id: 'tonga', n: 'Hunga Tonga', rok: 2022, druh: 'sopka', bod: [-175.39, -20.55], text: 'Podmořská sopka. Tlaková vlna z výbuchu oběhla celou Zemi několikrát – zachytily ji i barometry v Česku.' },
];

export function geojsonUdalosti() {
  return {
    type: 'FeatureCollection',
    features: UDALOSTI.map((u, i) => ({ type: 'Feature', properties: { i, n: `${u.n} ${u.rok}`, uid: u.druh, ikona: u.druh === 'sopka' ? '🌋' : '💥' }, geometry: { type: 'Point', coordinates: u.bod } })),
  };
}

// ------------------------------------------------------------------ časová osa Země
// Kdyby celé dějiny Země (4,6 miliardy let) byly jeden den: kdy co přišlo.
const DEN_ZEME = [
  ['0:00', 'vznikla Země'], ['4:00', 'první život v moři (bakterie)'], ['21:10', 'první živočichové s kostrou a krunýřem'], ['22:48', 'první dinosauři'],
  ['23:39', 'dinosauři vymřeli'], ['23:59:54', 'první lidé našeho druhu'], ['desetinu sekundy před půlnocí', 'první města a písmo'],
];

/** api: { eryPravek: [{ma, nazev}], ery: [{rok, titul}], ukazPravek(ma), ukazEru(rok), naDnesniZemi() } */
export function otevriCasovouOsu(api) {
  let d = document.getElementById('casova-osa-zeme');
  if (!d) {
    d = h('dialog', { id: 'casova-osa-zeme', class: 'dialog dialog-nastroj', 'aria-labelledby': 'casova-osa-nadpis' },
      h('div', { class: 'dialog-hlava' },
        h('div', {}, h('h2', { id: 'casova-osa-nadpis' }, '⏳ Časová osa Země'), h('p', {}, 'Od dinosaurů po dnešek – klepni na dobu a glóbus se přepne.')),
        h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))),
      h('div', { class: 'nastroj-obsah' }));
    document.body.append(d);
  }
  const obsah = d.querySelector('.nastroj-obsah');
  const den = h('div', { class: 'den-zeme' }, h('p', {}, h('strong', {}, 'Kdyby celé dějiny Země byly jeden den:')),
    h('ul', {}, ...DEN_ZEME.map(([cas, co]) => h('li', {}, h('strong', {}, cas), ` – ${co}`))));
  const zavriA = (f) => () => { d.close(); f(); };
  const polozky = [
    ...api.eryPravek.filter((e) => e.ma).map((e) => ({ kdy: `před ${e.ma} mil. let`, nazev: e.nazev, ikona: '🦕', akce: zavriA(() => api.ukazPravek(e.ma)) })),
    ...api.ery.map((e) => ({ kdy: e.rok < 0 ? `${-e.rok} př. n. l.` : `rok ${e.rok}`, nazev: e.titul, ikona: '📜', akce: zavriA(() => api.ukazEru(e.rok)) })),
    { kdy: 'dnes', nazev: 'Dnešní svět', ikona: '🌍', akce: zavriA(() => api.naDnesniZemi()) },
  ];
  const text = h('p', { class: 'dejiny-text' }, 'Země je stará asi 4,6 miliardy let. Dinosauři žili před 230 až 66 miliony let, lidé jsou na Zemi jen asi 300 tisíc let – na celé ose by to byl jen kousíček na samém konci.',
    ' ', tlacitkoCti(() => text, 'Přečíst'));
  obsah.replaceChildren(text, den, h('ol', { class: 'casova-osa casova-osa-zeme' }, ...polozky.map((p) => h('li', {},
    h('span', { class: 'casova-osa-rok' }, p.kdy), h('span', { class: 'casova-osa-ikona', 'aria-hidden': 'true' }, p.ikona),
    h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: p.akce }, p.nazev)))));
  if (!d.open) d.showModal();
  ctiSam(null, { prvek: text, uvod: 'Časová osa Země', zpozdeni: 400 });
}
