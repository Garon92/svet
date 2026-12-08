// Vesmír 3 (třetí stovka): měsíce planet, hvězdy proti Slunci, sondy, planeta dne, kvíz o měsících a sondách,
// vesmírná abeceda, souhvězdí podle ročního období, jak se žije na ISS a den a rok na planetách.
import { h } from './dom.js?v=87a9a1e7';
import { mluv, tlacitkoCti } from './hlas.js?v=87a9a1e7';

function okno(id, nadpis, popis, ...obsah) {
  let d = document.getElementById(id);
  if (!d) {
    d = h('dialog', { id, class: 'dialog dialog-nastroj', 'aria-labelledby': `${id}-nadpis` });
    document.body.append(d);
  }
  d.replaceChildren(h('div', { class: 'dialog-hlava' }, h('div', {}, h('h2', { id: `${id}-nadpis` }, nadpis), popis ? h('p', {}, popis) : null),
    h('form', { method: 'dialog' }, h('button', { class: 'zavrit', 'aria-label': 'Zavřít' }, '×'))), h('div', { class: 'nastroj-obsah' }, ...obsah));
  if (!d.open) d.showModal();
  return d;
}
const karty = (polozky) => h('div', { class: 'vesmir3-karty' }, ...polozky.map(([ikona, nazev, podnazev, text]) => {
  const p = h('p', {}, text);
  return h('article', { class: 'vesmir3-karta' }, h('h3', {}, `${ikona} ${nazev}`, tlacitkoCti(() => p, 'Přečíst', { uvod: nazev })), podnazev ? h('small', {}, podnazev) : null, p);
}));

// ------------------------------------------------------------------ měsíce planet
export const MESICE = [
  ['🌕', 'Měsíc', 'Země · 3 474 km', 'Jediné místo mimo Zemi, kde stáli lidé. Je vždycky otočený k Zemi stejnou stranou.'],
  ['🥔', 'Phobos', 'Mars · 22 km', 'Vypadá jako brambora. Pomalu se blíží k Marsu a za miliony let se rozpadne nebo na Mars spadne.'],
  ['🪨', 'Deimos', 'Mars · 12 km', 'Druhý malý měsíc Marsu – z povrchu Marsu vypadá jen jako jasná hvězda.'],
  ['🌋', 'Io', 'Jupiter · 3 643 km', 'Nejsopečnatější místo ve Sluneční soustavě – stovky sopek chrlí síru, proto je žlutooranžový.'],
  ['🧊', 'Europa', 'Jupiter · 3 122 km', 'Pod ledovým krunýřem je slaný oceán s víc vodou než na celé Zemi. Možná v něm je život – letí k němu sonda Europa Clipper.'],
  ['👑', 'Ganymed', 'Jupiter · 5 268 km', 'Největší měsíc Sluneční soustavy – je větší než planeta Merkur.'],
  ['🌑', 'Kallisto', 'Jupiter · 4 821 km', 'Má nejvíc kráterů ze všech těles Sluneční soustavy – povrch se nezměnil miliardy let.'],
  ['🌫️', 'Titan', 'Saturn · 5 150 km', 'Má hustou oranžovou atmosféru a jezera z kapalného metanu. V roce 2005 na něm přistála sonda Huygens.'],
  ['⛲', 'Enceladus', 'Saturn · 504 km', 'Z prasklin v ledu stříkají gejzíry vody až do vesmíru – pod ledem je oceán.'],
  ['🔄', 'Triton', 'Neptun · 2 707 km', 'Obíhá Neptun pozpátku – asi to byl kdysi samostatný trpaslík, kterého Neptun chytil.'],
  ['🤝', 'Charon', 'Pluto · 1 212 km', 'Je skoro poloviční než Pluto – obíhají kolem sebe jako tanečníci.'],
];
export function otevriMesice() {
  okno('mesice-planet', '🌙 Měsíce planet', 'Kolem planet obíhají měsíce – každý je jiný.', karty(MESICE));
}

// ------------------------------------------------------------------ hvězdy proti Slunci
// [název, kolikrát větší průměr než Slunce, vzdálenost ve světelných letech, poznámka]
export const HVEZDY = [
  ['Proxima Centauri', 0.15, '4,2', 'Nejbližší hvězda ke Slunci – malý červený trpaslík.'],
  ['Slunce', 1, '—', 'Naše hvězda. Je tak velké, že by se do něj vešlo přes milion Zemí.'],
  ['Sirius', 1.7, '8,6', 'Nejjasnější hvězda noční oblohy (v zimě nízko na jihu).'],
  ['Vega', 2.7, '25', 'Jasná hvězda letního nebe, jedna ze tří hvězd Letního trojúhelníku.'],
  ['Arcturus', 25, '37', 'Oranžový obr – nejjasnější hvězda jarní oblohy.'],
  ['Aldebaran', 44, '65', 'Červené oko souhvězdí Býka.'],
  ['Polárka', 46, '430', 'Ukazuje sever – stojí skoro přesně nad severním pólem.'],
  ['Rigel', 79, '860', 'Modrobílý obr v Orionu – svítí asi 100 000× víc než Slunce.'],
  ['Antares', 680, '550', 'Rudý veleobr ve Štíru. Kdyby byl místo Slunce, sahal by za Mars.'],
  ['Betelgeuze', 760, '550', 'Rudé rameno Oriona. Jednou vybuchne jako supernova – ale nejspíš až za mnoho tisíc let.'],
];
const cm = (x) => (x < 1 ? `${String(Math.round(x * 10) / 10).replace('.', ',')} cm` : x < 100 ? `${String(Math.round(x * 10) / 10).replace('.', ',')} cm` : `${String(Math.round(x / 10) / 10).replace('.', ',')} m`);
export function otevriHvezdy() {
  const max = Math.log10(HVEZDY.at(-1)[1] * 10);
  okno('hvezdy-velikost', '⭐ Hvězdy proti Slunci', 'Kdyby bylo Slunce kulička velká 1 cm, jak velké by byly jiné hvězdy?',
    h('ol', { class: 'hvezdy-sloupce' }, ...HVEZDY.map(([n, x, ly, pozn]) => h('li', {},
      h('div', { class: 'hvezda-radek' }, h('strong', {}, n), h('span', {}, ` ${cm(x)}`), ly !== '—' ? h('small', {}, ` · ${ly} světelných let od nás`) : null),
      h('span', { class: 'hvezda-pruh', style: `width:${Math.max(2, (Math.log10(x * 10) / max) * 100)}%` }),
      h('small', { class: 'poznamka' }, pozn)))),
    h('p', { class: 'poznamka' }, 'Pruhy jsou zkrácené (logaritmicky) – jinak by se Betelgeuze nevešla na obrazovku.'));
}

// ------------------------------------------------------------------ sondy
export const SONDY = [
  ['🛰️', 'Voyager 1', 'start 1977 · mezihvězdný prostor', 'Nejvzdálenější věc, kterou kdy lidé vyrobili. Nese zlatou desku se zvuky Země pro mimozemšťany.', 'hvězdy'],
  ['🛰️', 'Voyager 2', 'start 1977 · Uran a Neptun', 'Jediná sonda, která navštívila Uran a Neptun.', 'Neptun', ['Jupiter']],
  ['🐾', 'New Horizons', 'start 2006 · Pluto 2015', 'Proletěla kolem Pluta a vyfotila na něm ledové srdce.', 'Pluto', ['Jupiter']],
  ['🌀', 'Juno', 'start 2011 · Jupiter od 2016', 'Obíhá Jupiter a zkoumá jeho bouře a polární záře.', 'Jupiter'],
  ['🔥', 'Parker Solar Probe', 'start 2018 · Slunce', 'Nejrychlejší věc, kterou lidé postavili, a sonda, která se dostala nejblíž ke Slunci.', 'Slunce'],
  ['🔭', 'Vesmírný dalekohled Jamese Webba', 'start 2021 · 1,5 milionu km od Země', 'Největší vesmírný dalekohled. Vidí první galaxie, které vznikly po velkém třesku.', 'galaxie'],
  ['🚙', 'Perseverance', 'přistála 2021 · Mars', 'Vozítko, které sbírá vzorky hornin na Marsu. Vzalo s sebou i malý vrtulník Ingenuity, který na Marsu létal.', 'Mars'],
  ['🚙', 'Curiosity', 'přistála 2012 · Mars', 'Vozítko velké jako auto, které na Marsu jezdí už přes deset let.', 'Mars'],
  ['☿️', 'BepiColombo', 'start 2018 · u Merkuru od 2026', 'Evropská a japonská sonda, která v roce 2026 začala obíhat Merkur – teprve druhá v historii.', 'Merkur'],
  ['🧊', 'JUICE', 'start 2023 · Jupiterovy měsíce', 'Evropská sonda letí k ledovým měsícům Jupiteru – Ganymedu, Europě a Kallisto. Doletí v roce 2031.', 'Jupiter'],
  ['🌊', 'Europa Clipper', 'start 2024 · Europa', 'Bude zkoumat, jestli by v oceánu pod ledem Europy mohl být život.', 'Jupiter', ['Mars']],
  ['☄️', 'Rosetta', 'start 2004 · kometa 2014', 'Doletěla ke kometě a spustila na ni přistávací modul Philae.', 'kometa', ['Mars']],
];
export function otevriSondy() {
  okno('sondy', '🛰️ Vesmírné sondy', 'Roboti, kteří za nás zkoumají Sluneční soustavu.', karty(SONDY.map(([i, n, p, t]) => [i, n, p, t])));
}

// ------------------------------------------------------------------ den a rok na planetách
// [ikona, planeta, den, rok, měsíce, zajímavost]
export const PLANETY = [
  ['☿️', 'Merkur', '59 pozemských dní', '88 dní', 'žádný', 'Ve dne je tu +430 °C, v noci −180 °C.'],
  ['♀️', 'Venuše', '243 dní', '225 dní', 'žádný', 'Den je delší než rok! A Slunce tu vychází na západě.'],
  ['🌍', 'Země', '24 hodin', '365 dní', '1', 'Jediná planeta, o které víme, že na ní je život.'],
  ['🔴', 'Mars', '24 h 37 min', '687 dní', '2', 'Den je skoro stejný jako u nás, ale rok skoro dvakrát delší.'],
  ['🟠', 'Jupiter', '10 hodin', '12 let', 'přes 100', 'Největší planeta – točí se tak rychle, že je zploštělý.'],
  ['🪐', 'Saturn', '11 hodin', '29 let', 'přes 280', 'Planeta s nejvíc měsíci a nejkrásnějšími prstenci.'],
  ['🧊', 'Uran', '17 hodin', '84 let', '29', 'Leží na boku – jeden pól má 42 let den a pak 42 let noc.'],
  ['🔵', 'Neptun', '16 hodin', '165 let', '16', 'Největrnější planeta – vítr tu fičí přes 2 000 km/h.'],
];
export function otevriDenRok() {
  okno('den-rok', '🕐 Den a rok na planetách', 'Den = jedno otočení planety. Rok = jeden oběh kolem Slunce.',
    h('table', { class: 'den-rok' }, h('thead', {}, h('tr', {}, h('th', {}, 'Planeta'), h('th', {}, 'Den'), h('th', {}, 'Rok'), h('th', {}, 'Měsíců'))),
      h('tbody', {}, ...PLANETY.map(([i, n, den, rok, mes, pozn]) => h('tr', { title: pozn }, h('td', {}, `${i} ${n}`), h('td', {}, den), h('td', {}, rok), h('td', {}, mes))))),
    h('ul', { class: 'zajimavosti-seznam' }, ...PLANETY.map(([i, n, , , , pozn]) => h('li', {}, `${i} ${n}: ${pozn}`))));
}

// ------------------------------------------------------------------ planeta dne
export const planetaDne = (d = new Date()) => PLANETY[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % PLANETY.length];
export function otevriPlanetuDne() {
  const [i, n, den, rok, mes, pozn] = planetaDne();
  okno('planeta-dne', '🪐 Planeta dne', 'Každý den jedna planeta Sluneční soustavy.',
    h('p', { class: 'planeta-dne-ikona', 'aria-hidden': 'true' }, i), h('h3', { class: 'planeta-dne-nazev' }, n),
    h('dl', { class: 'fakta' }, h('div', {}, h('dt', {}, 'Den'), h('dd', {}, den)), h('div', {}, h('dt', {}, 'Rok'), h('dd', {}, rok)), h('div', {}, h('dt', {}, 'Měsíců'), h('dd', {}, mes))),
    h('p', {}, pozn));
  mluv(`Planeta dne: ${n}. ${pozn}`);
}

// ------------------------------------------------------------------ kvíz: měsíce a sondy
export function otazkyMesiceSondy() {
  const zam = (a) => [...a].sort(() => Math.random() - 0.5);
  const planety = ['Země', 'Mars', 'Jupiter', 'Saturn', 'Neptun', 'Pluto'];
  const m = zam(MESICE.filter(([, n]) => n !== 'Měsíc')).slice(0, 5).map(([, n, pod]) => {
    const a = pod.split(' · ')[0];
    return { q: `Kolem čeho obíhá měsíc ${n}?`, a, moznosti: zam([a, ...zam(planety.filter((x) => x !== a)).slice(0, 3)]) };
  });
  const cile = [...new Set(SONDY.map((s) => s[4]))];
  // Cestou sondy prolétají i kolem jiných těles (Voyager 2 u Jupiteru) – ta se jako špatná odpověď nenabízejí.
  const s = zam(SONDY.filter((x) => !['hvězdy', 'galaxie'].includes(x[4]))).slice(0, 5).map(([, n, , , cil, cestou = []]) => ({
    q: `Co hlavně zkoumá (nebo zkoumala) sonda ${n}?`, a: cil, moznosti: zam([cil, ...zam(cile.filter((x) => x !== cil && !cestou.includes(x) && !['hvězdy', 'galaxie'].includes(x))).slice(0, 3)]),
  }));
  return zam([...m, ...s]);
}

// ------------------------------------------------------------------ vesmírná abeceda
export const ABECEDA = [
  ['A', '🧑‍🚀', 'Astronaut', 'člověk, který letí do vesmíru'], ['B', '🔴', 'Betelgeuze', 'obří rudá hvězda v Orionu'], ['C', '🌌', 'Cefeida', 'hvězda, která pravidelně bliká'],
  ['Č', '🕳️', 'Černá díra', 'místo, odkud neunikne ani světlo'], ['D', '🔭', 'Dalekohled', 'přiblíží vzdálené hvězdy'], ['E', '🧊', 'Europa', 'Jupiterův měsíc s oceánem pod ledem'],
  ['F', '🌗', 'Fáze Měsíce', 'Měsíc se mění z úplňku na nov a zpátky'], ['G', '🌀', 'Galaxie', 'obří skupina miliard hvězd'], ['H', '⭐', 'Hvězda', 'obří zářící koule plynu, jako Slunce'],
  ['CH', '☄️', 'Chvost komety', 'svítící ohon z prachu a plynu'], ['I', '🛰️', 'ISS', 'vesmírná stanice, kde bydlí astronauti'], ['J', '🟠', 'Jupiter', 'největší planeta'],
  ['K', '☄️', 'Kometa', 'špinavá sněhová koule z kraje Sluneční soustavy'], ['L', '🌕', 'Lunochod', 'vozítko, které jezdilo po Měsíci'], ['M', '🌌', 'Mléčná dráha', 'naše galaxie'],
  ['N', '🔵', 'Neptun', 'nejvzdálenější planeta'], ['O', '🔄', 'Oběžná dráha', 'cesta, po které těleso krouží'], ['P', '🪐', 'Planeta', 'velké těleso, které obíhá hvězdu'],
  ['R', '🚀', 'Raketa', 'dopraví lidi a družice do vesmíru'], ['Ř', '🌠', 'Řada meteorů', 'roj „padajících hvězd“ – třeba Perseidy v srpnu'], ['S', '☀️', 'Slunce', 'naše hvězda'],
  ['Š', '🧑‍🚀', 'Skafandr', 'oblek, který chrání astronauta ve vesmíru'], ['T', '🌫️', 'Titan', 'Saturnův měsíc s jezery metanu'], ['U', '🧊', 'Uran', 'planeta, která leží na boku'],
  ['V', '♀️', 'Venuše', 'nejteplejší planeta'], ['Z', '🌍', 'Země', 'naše planeta'], ['Ž', '🔥', 'Žhavé jádro', 'střed Země je skoro stejně horký jako povrch Slunce'],
];
export function otevriAbecedu() {
  okno('vesmirna-abeceda', '🔤 Vesmírná abeceda', 'Od A jako astronaut po Ž jako žhavé jádro.',
    h('div', { class: 'abeceda' }, ...ABECEDA.map(([p, i, slovo, text]) => h('button', {
      type: 'button', class: 'abeceda-pismeno', onclick: () => mluv(`${p} jako ${slovo}. ${text}.`), title: `${slovo} – ${text}`,
    }, h('strong', {}, p), h('span', { 'aria-hidden': 'true' }, i), h('small', {}, slovo)))));
}

// ------------------------------------------------------------------ souhvězdí podle ročního období
export const OBDOBI_SOUHVEZDI = [
  ['zima', '❄️ Zima', 'Orion (lovec s pásem tří hvězd), Býk s Aldebaranem, Blíženci, Velký pes se Siriem – nejjasnější hvězdou noci.'],
  ['jaro', '🌱 Jaro', 'Lev, Panna a vysoko nad hlavou Velký vůz – podle jeho zadních kol najdeš Polárku.'],
  ['leto', '☀️ Léto', 'Letní trojúhelník (Vega v Lyře, Deneb v Labuti, Altair v Orlu), nízko na jihu Štír s rudým Antaresem a Mléčná dráha.'],
  ['podzim', '🍂 Podzim', 'Pegas (velký čtverec), Andromeda s galaxií, kterou jde vidět i bez dalekohledu, Kasiopeja jako písmeno W a Perseus.'],
];
export const obdobiTed = (d = new Date()) => ['zima', 'zima', 'jaro', 'jaro', 'jaro', 'leto', 'leto', 'leto', 'podzim', 'podzim', 'podzim', 'zima'][d.getMonth()];
export function otevriSouhvezdiObdobi() {
  const ted = obdobiTed();
  okno('souhvezdi-obdobi', '✨ Co je na obloze v kterém období', 'Během roku se obloha mění – v zimě vidíme jiné hvězdy než v létě.',
    ...OBDOBI_SOUHVEZDI.map(([k, nazev, text]) => h('article', { class: `deti-karta${k === ted ? ' teď' : ''}` }, h('h3', {}, nazev, k === ted ? h('small', {}, ' · právě teď') : null), h('p', {}, text))));
}

// ------------------------------------------------------------------ báje o souhvězdích (I078) – řecké příběhy pro děti
// [ikona, souhvězdí, kdy je u nás vidět, příběh]
export const BAJE_SOUHVEZDI = [
  ['🐻', 'Velká medvědice', 'Celý rok – na jaře vysoko nad hlavou', 'Bohyně Héra ze žárlivosti proměnila krásnou Kallistó v medvědici. Když na ni jednou málem vystřelil její vlastní syn Arkas, bůh Zeus je oba vynesl na nebe – jako Velkou a Malou medvědici. Sedm jasných hvězd Velké medvědice tvoří Velký vůz.'],
  ['🏹', 'Orion a Štír', 'Orion v zimě, Štír v létě', 'Lovec Orion se chlubil, že uloví každé zvíře na světě. Bohyně Země na něj proto poslala malého štíra, který ho bodl. Oba skončili na obloze, ale každý na opačné straně – když Štír vychází, Orion zapadá, a tak je nikdy neuvidíš spolu. U Orionových nohou běží jeho pes, Velký pes s jasným Siriem.'],
  ['⛓️', 'Andromeda, Perseus a Kasiopeja', 'Na podzim', 'Královna Kasiopeja se chlubila, že její dcera Andromeda je krásnější než mořské víly. Rozzlobený bůh moří Poseidon poslal mořskou obludu a Andromedu připoutali ke skále. Na poslední chvíli přiletěl hrdina Perseus a obludu přemohl. Na podzimní obloze jsou všichni spolu – i s okřídleným koněm Pegasem.'],
  ['🎵', 'Lyra', 'V létě vysoko nad hlavou', 'Lyra patřila hudebníkovi Orfeovi. Hrál na ni tak krásně, že ho poslouchala zvířata, stromy i kameny. Po jeho smrti dali bohové lyru na nebe. Nejjasnější hvězda Lyry se jmenuje Vega.'],
  ['🦢', 'Labuť', 'V létě a na podzim', 'Kyknos se pořád dokola potápěl do řeky, aby našel svého ztraceného kamaráda Faethónta. Bohové ho proměnili v labuť a dali na oblohu. Labuť letí podél Mléčné dráhy a její hvězdy tvoří velký kříž.'],
  ['👬', 'Blíženci', 'V zimě', 'Bratři dvojčata Kastor a Polydeukés (Pollux) byli nerozluční. Když Kastor zemřel, nesmrtelný Polydeukés poprosil Dia, aby mohli zůstat spolu. Proto svítí na obloze vedle sebe dvě jasné hvězdy – Kastor a Pollux.'],
  ['🦁', 'Lev', 'Na jaře', 'Nemejského lva nešlo zranit žádnou zbraní. Silák Héraklés ho přemohl holýma rukama – byl to první z jeho dvanácti úkolů. Na památku se lev dostal na oblohu.'],
  ['✨', 'Plejády – sedm sester', 'V zimě, v souhvězdí Býka', 'Sedm sester, dcer obra Atlanta, prý honil lovec Orion. Zeus je proměnil v holubice a pak ve hvězdy. Plejády jsou hvězdokupa – malý shluk hvězd, který na obloze uvidíš i bez dalekohledu.'],
];
export function otevriBajeSouhvezdi() {
  const ted = { zima: 'zima', jaro: 'jaro', leto: 'léto', podzim: 'podzim' }[obdobiTed()];
  okno('souhvezdi-baje', '📖 Báje o souhvězdích', `Staří Řekové si ke hvězdám vyprávěli příběhy. Teď je ${ted} – u každého souhvězdí je napsané, kdy ho u nás uvidíš.`,
    karty(BAJE_SOUHVEZDI.map(([ikona, nazev, kdy, text]) => [ikona, nazev, `🔭 ${kdy}`, text])));
}

// ------------------------------------------------------------------ jak velké jsou rakety (I082) – výšky z Wikidat (P2048)
// [ikona, název, výška v m, text, srovnání (stavba, ne raketa)]
export const RAKETY_VELIKOST = [
  ['🚀', 'Starship', 123, 'Největší a nejsilnější raketa, jaká kdy letěla. Obě její části mají přistávat a létat znovu.'],
  ['🌕', 'Saturn V', 111, 'Dovezla astronauty na Měsíc – v roce 1969 s ní letělo Apollo 11.'],
  ['🌙', 'SLS', 98, 'Raketa programu Artemis. V roce 2026 s ní letěli čtyři astronauti kolem Měsíce.'],
  ['🗽', 'Socha Svobody i s podstavcem', 93, 'Pro srovnání: socha v New Yorku.', true],
  ['🔁', 'Falcon 9', 70, 'Její první stupeň po startu přistane a letí znovu – některé už letěly víc než dvacetkrát.'],
  ['🗼', 'Petřínská rozhledna', 63.5, 'Pro srovnání: rozhledna v Praze.', true],
  ['🛩️', 'Raketoplán', 56, 'Na Zemi se vracel jako letadlo. Vozil astronauty v letech 1981–2011.'],
  ['🛰️', 'Sojuz', 46, 'Vozí lidi na Mezinárodní vesmírnou stanici – Sojuzy létají už přes 50 let.'],
  ['👨‍🚀', 'Vostok', 31, 'S touhle raketou letěl v roce 1961 Jurij Gagarin jako první člověk do vesmíru.'],
];
export function otevriRaketyVelikost() {
  const max = Math.max(...RAKETY_VELIKOST.map((r) => r[2]));
  const m = (v) => `${String(v).replace('.', ',')} m`;
  okno('rakety-velikost', '🚀 Jak velké jsou rakety', 'Od Gagarinova Vostoku po Starship – a vedle nich pro srovnání rozhledna a socha.',
    h('div', { class: 'rakety-seznam' }, ...RAKETY_VELIKOST.map(([ikona, nazev, vyska, text, srovnani]) => h('div', { class: `rakety-radek${srovnani ? ' srovnani' : ''}` },
      h('strong', {}, `${ikona} ${nazev}`),
      h('div', { class: 'rakety-osa' }, h('span', { class: 'rakety-pruh', style: `width:${((100 * vyska) / max).toFixed(1)}%` }), h('span', { class: 'rakety-vyska' }, m(vyska))),
      h('small', {}, text)))),
    h('p', { class: 'poznamka' }, 'Dospělý člověk by tu byl jen 1,8 m – tenoučká čárka. Výšky jsou zaokrouhlené, podle Wikidat.'));
}

// ------------------------------------------------------------------ jak se žije na ISS
export const ISS_ZIVOT = [
  ['😴', 'Spaní', null, 'Astronauti spí ve spacím pytli připnutém ke stěně, aby neuletěli. Nahoru a dolů tu neexistuje.'],
  ['🌯', 'Jídlo', null, 'Jí z balíčků a místo chleba mají tortilly – drobky by létaly a mohly by se dostat do přístrojů.'],
  ['💧', 'Pití', null, 'Pijí brčkem z vaku. Voda se recykluje – i z potu a z moči se znovu udělá čistá voda.'],
  ['🚽', 'Záchod', null, 'Funguje jako vysavač: proud vzduchu všechno odsaje, protože by to jinak plavalo vzduchem.'],
  ['🏋️', 'Cvičení', null, 'Cvičí dvě hodiny denně. Bez tíže by jim slábly svaly a kosti.'],
  ['🌅', 'Šestnáct východů Slunce', null, 'Stanice oběhne Zemi za 90 minut, rychlostí 28 000 km/h – za den uvidí 16 východů a 16 západů Slunce.'],
];
export function otevriISS() {
  okno('iss-zivot', '🛰️ Jak se žije na vesmírné stanici', 'Den astronautů na ISS, 400 km nad Zemí.', karty(ISS_ZIVOT));
}

// ------------------------------------------------------------------ příští starty raket (I083)
// Launch Library 2 (The Space Devs) – volné API s nejbližšími starty. Bez účtu pustí jen asi 15 dotazů za hodinu,
// a tak se odpověď hodinu pamatuje. Bez internetu (nebo když API neodpoví) okno řekne, že starty teď nejdou načíst.
export const URL_STARTU = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=6&mode=normal';
const KLIC_STARTU = 'globus-starty';
const STAV_STARTU = {
  Go: '✅ start je potvrzený', TBC: '🕐 čeká se na potvrzení', TBD: '❔ přesný čas ještě není jistý', Hold: '⏸️ start je pozastavený',
  'In Flight': '🚀 právě letí', Success: '🎉 start se povedl', Failure: '💥 start se nepovedl', 'Partial Failure': '⚠️ povedl se jen napůl',
};
const UKOL_STARTU = {
  Communications: 'spojení a internet', 'Earth Science': 'zkoumání Země', 'Government/Top Secret': 'tajná družice',
  Resupply: 'zásoby pro vesmírnou stanici', 'Human Exploration': 'let s lidmi', 'Planetary Science': 'cesta k planetám',
  Astrophysics: 'pozorování vesmíru', Navigation: 'navigace (jako GPS)', Tourism: 'vesmírní turisté', 'Dedicated Rideshare': 'víc malých družic najednou',
  'Test Flight': 'zkušební let', 'Robotic Exploration': 'průzkumná sonda', Technology: 'zkoušení nové techniky', Heliophysics: 'zkoumání Slunce',
  Meteorology: 'předpověď počasí',
};

function ulozeneStarty() {
  try {
    const u = JSON.parse(localStorage.getItem(KLIC_STARTU) || 'null');
    return u && Date.now() - u.cas < 3_600_000 && Array.isArray(u.starty) ? u.starty : null;
  } catch { return null; }
}

export async function nactiStarty() {
  const ulozene = ulozeneStarty();
  if (ulozene) return ulozene;
  const r = await fetch(URL_STARTU);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  const starty = (d.results || []).map((x) => ({
    nazev: x.name || '', raketa: x.rocket?.configuration?.name || '', mise: x.mission?.name || '', ukol: x.mission?.type || '',
    cas: x.net, stav: x.status?.abbrev || '', misto: x.pad?.location?.name || '', firma: x.launch_service_provider?.name || '',
    bod: [Number(x.pad?.longitude), Number(x.pad?.latitude)],
  })).filter((x) => x.cas);
  try { localStorage.setItem(KLIC_STARTU, JSON.stringify({ cas: Date.now(), starty })); } catch { /* plné úložiště */ }
  return starty;
}

// „za 3 h 20 min“, „za 2 dny“, „právě teď“…
export function kdyStart(iso, ted = Date.now()) {
  const min = Math.round((new Date(iso).getTime() - ted) / 60_000);
  if (min < -30) return 'už odstartovala';
  if (min < 1) return 'právě teď';
  if (min < 60) return `za ${min} min`;
  if (min < 24 * 60) return `za ${Math.floor(min / 60)} h ${min % 60} min`;
  const dni = Math.round(min / 1440);
  return `za ${dni} ${dni === 1 ? 'den' : dni <= 4 ? 'dny' : 'dní'}`;
}

const datumStartu = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

export async function otevriStarty(api = {}) {
  const seznam = h('div', { class: 'vesmir3-karty starty-seznam' }, h('p', { class: 'poznamka' }, '⏳ Načítám nejbližší starty…'));
  okno('starty-raket', '🚀 Příští starty raket', 'Kdy a odkud poletí další rakety do vesmíru. Časy jsou podle našich hodin.', seznam,
    h('p', { class: 'poznamka' }, 'Údaje: Launch Library 2 (The Space Devs). Časy startů se často posouvají – kvůli počasí i technice.'));
  try {
    // API vrací i starty z posledních hodin – „příští“ jsou jen ty, které ještě nebyly (nebo před chvílí, do hodiny).
    const starty = (await nactiStarty()).filter((x) => new Date(x.cas).getTime() > Date.now() - 3_600_000).slice(0, 5);
    seznam.replaceChildren(...(starty.length ? starty.map((x) => h('div', { class: 'vesmir3-karta starty-karta' },
      h('strong', {}, `🚀 ${x.raketa || x.nazev.split(' | ')[0]}${x.mise ? ` – ${x.mise}` : ''}`),
      h('p', {}, h('strong', {}, kdyStart(x.cas)), ` · ${datumStartu.format(new Date(x.cas))}`),
      x.misto ? h('p', {}, `Odkud: ${x.misto}`) : null,
      UKOL_STARTU[x.ukol] ? h('p', {}, `Úkol: ${UKOL_STARTU[x.ukol]}`) : null,
      STAV_STARTU[x.stav] ? h('small', {}, STAV_STARTU[x.stav]) : null,
      api.naGlobu && Number.isFinite(x.bod[0]) && Number.isFinite(x.bod[1])
        ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => api.naGlobu(x.bod) }, '🌍 Ukázat na glóbu') : null))
      : [h('p', { class: 'poznamka' }, 'Teď žádný start v plánu není.')]));
  } catch {
    seznam.replaceChildren(h('p', { class: 'poznamka' }, navigator.onLine ? 'Starty se teď nepodařilo načíst – zkus to za chvíli.' : '📶 Starty raket potřebují internet.'));
  }
}
