// Škola: krátké lekce podle učiva vlastivědy (4.–5. třída) a zeměpisu (6. třída).
// Každá lekce = pár zastávek s výkladem a ukázkou na glóbu + otázky na konec. Pokrok si pamatuje prohlížeč.
import { h } from './dom.js?v=1b6ed888';
import { mluv, tlacitkoHlas, umiCesky, ztlum } from './hlas.js?v=1b6ed888';

const KLIC = 'globus-lekce';
const CELA_ZEME = { center: [15, 25], zoom: 1.4 };

// Zastávka: nadpis, text, pohled {center, zoom}, vrstvy (zapnou se jen na chvíli), staty (zvýraznit), mercator (plochá mapa).
// Otázka: [text, správná odpověď, ...špatné odpovědi].
export const LEKCE = [
  {
    id: 'globus', ikona: '🌐', nazev: 'Glóbus a mapa', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Země je koule', pohled: CELA_ZEME, text: 'Země má tvar koule – na pólech je jen trochu zploštělá. Glóbus je její zmenšený model: ukazuje státy, moře i hory ve správném tvaru a velikosti.' },
      { nadpis: 'Rovník a póly', pohled: { center: [15, 15], zoom: 1.6 }, vrstvy: ['sit'], text: 'Rovník je myšlená čára kolem Země, přesně v půlce mezi severním a jižním pólem. Dělí Zemi na severní a jižní polokouli. Česko leží na severní polokouli.' },
      { nadpis: 'Rovnoběžky a poledníky', pohled: { center: [0, 51.48], zoom: 3.6 }, vrstvy: ['sit'], text: 'Rovnoběžky vedou kolem Země souběžně s rovníkem, poledníky od pólu k pólu. Nultý poledník prochází hvězdárnou v Greenwichi v Londýně. Podle nich se určuje poloha – zeměpisné souřadnice.' },
      { nadpis: 'Mapa', pohled: { center: [-20, 55], zoom: 1.2 }, mercator: true, text: 'Mapa je obrázek Země na rovném papíře. Kouli ale nejde rozložit do roviny bez natažení. Podívej se, jak je Grónsko na téhle mapě obrovské – ve skutečnosti je asi čtrnáctkrát menší než Afrika.' },
    ],
    otazky: [
      ['Jak se jmenuje čára, která dělí Zemi na severní a jižní polokouli?', 'rovník', 'nultý poledník', 'obratník Raka', 'polární kruh'],
      ['Kudy prochází nultý poledník?', 'Londýnem (Greenwich)', 'Prahou', 'Paříží', 'Římem'],
      ['Na které polokouli leží Česko?', 'na severní', 'na jižní'],
      ['Proč je Grónsko na plochých mapách tak velké?', 'kouli nejde rozložit do roviny bez natažení', 'je to největší země světa', 'je na něm hodně ledu'],
    ],
  },
  {
    id: 'svetadily', ikona: '🌍', nazev: 'Světadíly a oceány', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Světadíly', pohled: CELA_ZEME, vrstvy: ['svetadily'], text: 'Pevninu dělíme na světadíly: Evropu, Asii, Afriku, Ameriku, Austrálii a Oceánii a Antarktidu. Ameriku někdy počítáme jako jeden světadíl, jindy jako dva – Severní a Jižní.' },
      { nadpis: 'Největší a nejmenší', pohled: { center: [90, 40], zoom: 1.5 }, vrstvy: ['svetadily'], text: 'Největší světadíl je Asie – zabírá skoro třetinu pevniny Země. Nejmenší je Austrálie a Oceánie.' },
      { nadpis: 'Oceány', pohled: { center: [-160, 0], zoom: 1.2 }, text: 'Oceány jsou čtyři velké: Tichý (největší), Atlantský, Indický a Severní ledový (nejmenší). Moře kolem Antarktidy se někdy počítá jako pátý – Jižní oceán.' },
      { nadpis: 'Antarktida', pohled: { center: [0, -75], zoom: 1.6 }, text: 'Antarktida u jižního pólu je skoro celá pokrytá ledem, místy silným přes 4 kilometry. Nežijí tam stálí obyvatelé, jen vědci na stanicích.' },
    ],
    otazky: [
      ['Který světadíl je největší?', 'Asie', 'Afrika', 'Evropa', 'Antarktida'],
      ['Který oceán je největší?', 'Tichý', 'Atlantský', 'Indický', 'Severní ledový'],
      ['Na kterém světadílu leží Česko?', 'v Evropě', 'v Asii', 'v Africe', 'v Americe'],
      ['Který světadíl je skoro celý pokrytý ledem?', 'Antarktida', 'Evropa', 'Austrálie', 'Afrika'],
    ],
  },
  {
    id: 'pasy', ikona: '🌡️', nazev: 'Teplotní pásy', trida: '6. třída',
    zastavky: [
      { nadpis: 'Slunce nesvítí všude stejně', pohled: CELA_ZEME, vrstvy: ['pasy'], text: 'Kolem rovníku dopadají sluneční paprsky skoro kolmo a hřejí nejvíc. Čím blíž k pólům, tím šikměji dopadají a tím je chladněji. Podle toho se Země dělí na teplotní pásy.' },
      { nadpis: 'Tropický pás', pohled: { center: [20, 0], zoom: 1.6 }, vrstvy: ['pasy'], text: 'Mezi obratníkem Raka a obratníkem Kozoroha je tropický pás – horko je tam celý rok a roční období se poznají spíš podle dešťů.' },
      { nadpis: 'Mírné pásy', pohled: { center: [15, 48], zoom: 2.2 }, vrstvy: ['pasy'], text: 'Mezi obratníky a polárními kruhy jsou mírné pásy. V tom severním leží i Česko – střídá se u nás jaro, léto, podzim a zima.' },
      { nadpis: 'Polární pásy', pohled: { center: [0, 75], zoom: 1.6 }, vrstvy: ['pasy'], text: 'Za polárními kruhy jsou polární pásy. V létě tam slunce nezapadá (polární den) a v zimě nevyjde (polární noc).' },
    ],
    otazky: [
      ['Ve kterém teplotním pásu leží Česko?', 'v mírném', 'v tropickém', 'v polárním'],
      ['Kde je horko celý rok?', 'kolem rovníku', 'u pólů', 've střední Evropě'],
      ['Jak se jmenuje čára, která ohraničuje tropický pás na severu?', 'obratník Raka', 'rovník', 'polární kruh', 'nultý poledník'],
      ['Co je polární den?', 'slunce celý den nezapadá', 'slunce vůbec nevyjde', 'den trvá přesně 12 hodin'],
    ],
  },
  {
    id: 'cas', ikona: '🕐', nazev: 'Den, noc a čas', trida: '4.–6. třída',
    zastavky: [
      { nadpis: 'Den a noc', pohled: { center: [15, 20], zoom: 1.5 }, vrstvy: ['noc'], text: 'Země se jednou za den otočí kolem své osy. Tam, kam svítí Slunce, je den, na druhé straně noc. Stín noci se po Zemi pořád posouvá.' },
      { nadpis: 'Rok', pohled: CELA_ZEME, text: 'Kolem Slunce oběhne Země jednou za rok – za 365 dní a skoro 6 hodin. Proto máme každý čtvrtý rok přestupný s 29. únorem.' },
      { nadpis: 'Časová pásma', pohled: { center: [60, 30], zoom: 1.4 }, vrstvy: ['pasma'], text: 'Když je u nás poledne, v Japonsku je večer a v Americe teprve ráno. Proto je Země rozdělená na časová pásma a v každém mají hodiny jinak.' },
    ],
    otazky: [
      ['Za jak dlouho se Země otočí kolem své osy?', 'za jeden den', 'za rok', 'za měsíc', 'za hodinu'],
      ['Za jak dlouho Země oběhne kolem Slunce?', 'za rok', 'za den', 'za týden', 'za sto let'],
      ['Když je v Praze poledne, je v Tokiu…', 'večer', 'ráno', 'taky poledne'],
      ['Proč má Země časová pásma?', 'Slunce svítí v různých místech v jinou dobu', 'každý stát si vybral jiný čas', 'kvůli rychlosti letadel'],
    ],
  },
  {
    id: 'cesko', ikona: '🇨🇿', nazev: 'Česko a sousedé', trida: '4. třída',
    zastavky: [
      { nadpis: 'Kde leží Česko', pohled: { center: [15.5, 49.8], zoom: 4 }, staty: ['CZE'], text: 'Česko leží uprostřed Evropy a nemá moře. Hlavním městem je Praha. Je to vnitrozemský stát.' },
      { nadpis: 'Naši sousedé', pohled: { center: [15.5, 50], zoom: 4.2 }, staty: ['DEU', 'POL', 'SVK', 'AUT'], text: 'Česko sousedí se čtyřmi státy: na západě a severu s Německem, na severu s Polskem, na východě se Slovenskem a na jihu s Rakouskem. Nejdelší hranici máme s Německem.' },
      { nadpis: 'Čechy, Morava a Slezsko', pohled: { center: [15.6, 49.8], zoom: 6.2 }, vrstvy: ['kraje'], text: 'Česko se skládá ze tří historických zemí: Čech na západě, Moravy na východě a části Slezska na severovýchodě.' },
    ],
    otazky: [
      ['S kolika státy Česko sousedí?', '4', '3', '5', '6'],
      ['Který z těchto států NENÍ soused Česka?', 'Maďarsko', 'Polsko', 'Rakousko', 'Slovensko'],
      ['Má Česko moře?', 'nemá', 'má'],
      ['S kterým státem má Česko nejdelší hranici?', 's Německem', 's Polskem', 's Rakouskem', 'se Slovenskem'],
    ],
  },
  {
    id: 'kraje', ikona: '🗺️', nazev: 'Kraje Česka', trida: '4.–5. třída',
    zastavky: [
      { nadpis: '14 krajů', pohled: { center: [15.6, 49.8], zoom: 6.2 }, vrstvy: ['kraje'], text: 'Česko je rozdělené na 14 krajů. Každý kraj má krajské město, kde sídlí krajský úřad.' },
      { nadpis: 'Praha a Středočeský kraj', pohled: { center: [14.6, 50.0], zoom: 7.2 }, vrstvy: ['kraje'], text: 'Praha je hlavní město a zároveň samostatný kraj. Kolem dokola ji obklopuje Středočeský kraj – největší kraj Česka. Jeho úřad sídlí přímo v Praze.' },
      { nadpis: 'Morava', pohled: { center: [17.2, 49.4], zoom: 6.8 }, vrstvy: ['kraje'], text: 'Na Moravě jsou kraje Jihomoravský (Brno), Zlínský (Zlín), Olomoucký (Olomouc) a Moravskoslezský (Ostrava). Brno je druhé největší město Česka.' },
    ],
    otazky: [
      ['Kolik krajů má Česko?', '14', '10', '13', '16'],
      ['Který kraj obklopuje Prahu?', 'Středočeský', 'Jihočeský', 'Ústecký', 'Plzeňský'],
      ['Které je krajské město Jihomoravského kraje?', 'Brno', 'Zlín', 'Jihlava', 'Olomouc'],
      ['Které město je druhé největší v Česku?', 'Brno', 'Ostrava', 'Plzeň', 'Olomouc'],
    ],
  },
  {
    id: 'reky', ikona: '🏞️', nazev: 'Řeky Česka a tři moře', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Střecha Evropy', pohled: { center: [15.5, 50], zoom: 5.6 }, vrstvy: ['reky'], text: 'Česku se říká střecha Evropy: řeky od nás tečou do tří různých moří a skoro všechny u nás i pramení.' },
      { nadpis: 'Labe a Vltava', pohled: { center: [14.4, 50.2], zoom: 6.4 }, vrstvy: ['reky'], text: 'Vltava je nejdelší řeka Česka (430 km). U Mělníka se vlévá do Labe a to teče přes Německo do Severního moře.' },
      { nadpis: 'Odra a Morava', pohled: { center: [17.5, 49.5], zoom: 6.4 }, vrstvy: ['reky'], text: 'Odra pramení v Oderských vrších a teče přes Polsko do Baltského moře. Morava se vlévá do Dunaje a s ním doteče až do Černého moře.' },
    ],
    otazky: [
      ['Do kterého moře teče Labe?', 'do Severního', 'do Baltského', 'do Černého', 'do Středozemního'],
      ['Která řeka je nejdelší v Česku?', 'Vltava', 'Labe', 'Morava', 'Odra'],
      ['Do které řeky se vlévá Morava?', 'do Dunaje', 'do Labe', 'do Odry', 'do Vltavy'],
      ['Do kolika moří tečou řeky z Česka?', 'do tří', 'do jednoho', 'do dvou', 'do pěti'],
    ],
  },
  {
    id: 'hory', ikona: '⛰️', nazev: 'Hory Česka', trida: '4.–5. třída',
    zastavky: [
      { nadpis: 'Sněžka', pohled: { center: [15.74, 50.74], zoom: 8.5 }, text: 'Nejvyšší hora Česka je Sněžka v Krkonoších – měří 1 603 metrů. Krkonoše jsou naše nejvyšší pohoří a je tu nejstarší národní park.' },
      { nadpis: 'Hory po obvodu', pohled: { center: [15.5, 49.8], zoom: 5.8 }, text: 'Čechy jsou ze všech stran obklopené horami: Šumava na jihozápadě, Krušné hory na severozápadě, Krkonoše na severu. Na Moravě jsou Jeseníky s Pradědem (1 491 m) a Beskydy.' },
      { nadpis: 'Šumava', pohled: { center: [13.6, 48.95], zoom: 7.6 }, text: 'Šumava je naše největší národní park. Pramení tu Vltava a jsou tu ledovcová jezera, rašeliniště a hluboké lesy.' },
    ],
    otazky: [
      ['Jak se jmenuje nejvyšší hora Česka?', 'Sněžka', 'Praděd', 'Lysá hora', 'Plechý'],
      ['Ve kterých horách leží Sněžka?', 'v Krkonoších', 'na Šumavě', 'v Beskydech', 'v Jeseníkách'],
      ['Jak vysoká je Sněžka?', '1 603 m', '1 203 m', '2 003 m', '803 m'],
      ['Kde pramení Vltava?', 'na Šumavě', 'v Krkonoších', 'v Beskydech', 'v Krušných horách'],
    ],
  },
  {
    id: 'evropa', ikona: '🏰', nazev: 'Evropa', trida: '5.–6. třída',
    zastavky: [
      { nadpis: 'Evropa', pohled: { center: [15, 52], zoom: 2.6 }, text: 'Evropa je druhý nejmenší světadíl, ale žije v ní hodně lidí. Na východě ji od Asie odděluje pohoří Ural.' },
      { nadpis: 'Největší a nejmenší', pohled: { center: [20, 48], zoom: 3 }, staty: ['UKR', 'VAT'], text: 'Největší stát, který leží celý v Evropě, je Ukrajina. Nejmenší stát Evropy i celého světa je Vatikán uprostřed Říma.' },
      { nadpis: 'Hory a řeky', pohled: { center: [25, 46], zoom: 3 }, text: 'Nejvyšší hora Alp je Mont Blanc (skoro 4 810 m), nejvyšší hora Evropy je Elbrus na Kavkaze (5 642 m). Nejdelší evropská řeka je Volha.' },
    ],
    otazky: [
      ['Který stát je nejmenší na světě?', 'Vatikán', 'Monako', 'Lucembursko', 'Malta'],
      ['Jak se jmenuje nejvyšší hora Alp?', 'Mont Blanc', 'Elbrus', 'Sněžka', 'Matterhorn'],
      ['Která řeka je nejdelší v Evropě?', 'Volha', 'Dunaj', 'Rýn', 'Labe'],
      ['Které pohoří odděluje Evropu od Asie?', 'Ural', 'Alpy', 'Karpaty', 'Pyreneje'],
    ],
  },
  {
    id: 'krajiny', ikona: '🌳', nazev: 'Přírodní krajiny', trida: '6. třída',
    zastavky: [
      { nadpis: 'Deštné pralesy', pohled: { center: [-60, -3], zoom: 2.4 }, vrstvy: ['biomy'], text: 'Kolem rovníku rostou tropické deštné pralesy – prší tam skoro každý den a žije v nich víc druhů zvířat a rostlin než kdekoli jinde.' },
      { nadpis: 'Savany a pouště', pohled: { center: [15, 12], zoom: 2.4 }, vrstvy: ['biomy'], text: 'Dál od rovníku jsou savany – tráva s roztroušenými stromy, kde se střídá období dešťů a sucha. Za nimi leží pouště, kde skoro neprší. Největší horká poušť je Sahara.' },
      { nadpis: 'Lesy, tajga a tundra', pohled: { center: [60, 58], zoom: 2 }, vrstvy: ['biomy'], text: 'V mírném pásu rostou listnaté a smíšené lesy a jsou tu stepi. Na severu Ruska a Kanady je jehličnatá tajga a u Severního ledového oceánu tundra, kde rostou jen mechy, lišejníky a nízké keříky.' },
    ],
    otazky: [
      ['Kde roste tropický deštný prales?', 'kolem rovníku', 'u pólů', 'v Česku'],
      ['Jak se jmenuje jehličnatý les na severu Ruska a Kanady?', 'tajga', 'savana', 'tundra', 'step'],
      ['Která poušť je největší horká poušť?', 'Sahara', 'Gobi', 'Atacama', 'Kalahari'],
      ['Co roste v tundře?', 'mechy, lišejníky a nízké keříky', 'vysoké palmy', 'hluboké jehličnaté lesy'],
    ],
  },
];

const zamichej = (pole) => {
  const a = [...pole];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function nacti() {
  try { return JSON.parse(localStorage.getItem(KLIC) || '{}'); } catch { return {}; }
}

export class Skola {
  /** @param {object} api – map, posun(), zapniVrstvy(ids) → vrátí funkci na vrácení, onHotovo(), onOtevri(), onZavri() */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('skola');
    this.otevreno = false;
    this.hvezdy = nacti();
    this.zvyraznene = [];
  }

  souhrn() {
    const hotove = Object.values(this.hvezdy);
    return { hotovo: hotove.length, tri: hotove.filter((x) => x >= 3).length, celkem: LEKCE.length };
  }

  otevri() {
    this.api.onOtevri?.();
    this.otevreno = true;
    this.panel.hidden = false;
    document.body.classList.add('vyprava-otevrena');
    this.seznam();
  }

  zavri() {
    if (!this.otevreno) return;
    this.uklid();
    ztlum();
    this.otevreno = false;
    this.panel.hidden = true;
    document.body.classList.remove('vyprava-otevrena');
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít školu', onclick: () => this.api.onZavri?.() }, '×'),
      ...obsah.filter(Boolean));
  }

  seznam() {
    this.uklid();
    const s = this.souhrn();
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Škola'),
      h('h2', {}, 'Lekce zeměpisu'),
      h('p', { class: 'vyprava-uvod' }, `Krátké lekce podle učiva vlastivědy a zeměpisu. Hotovo ${s.hotovo} z ${s.celkem}, na tři hvězdy ${s.tri}.`),
      h('div', { class: 'vypravy-seznam' }, ...LEKCE.map((l) => h('button', { type: 'button', class: 'vyprava-karta', onclick: () => this.start(l) },
        h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, l.ikona),
        h('span', { class: 'vyprava-text' },
          h('strong', {}, l.nazev, this.hvezdy[l.id] ? ` ${'★'.repeat(this.hvezdy[l.id])}${'☆'.repeat(3 - this.hvezdy[l.id])}` : ''),
          h('small', {}, `${l.trida} · ${l.zastavky.length} zastávky a ${l.otazky.length} otázky`))))));
  }

  start(l) {
    this.lekce = l;
    this.krok = 0;
    this.ukazZastavku();
  }

  uklid() {
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    for (const id of this.zvyraznene) this.map.removeFeatureState({ source: 'staty', id }, 'kviz');
    this.zvyraznene = [];
    if (this.mercator) {
      this.map.setProjection({ type: 'globe' });
      this.mercator = false;
    }
  }

  ukazZastavku() {
    this.uklid();
    const l = this.lekce;
    const z = l.zastavky[this.krok];
    const posledni = this.krok === l.zastavky.length - 1;
    if (z.vrstvy) this.vratVrstvy = this.api.zapniVrstvy(z.vrstvy);
    for (const id of z.staty || []) {
      this.map.setFeatureState({ source: 'staty', id }, { kviz: 'cil' });
      this.zvyraznene.push(id);
    }
    if (z.mercator) {
      this.map.setProjection({ type: 'mercator' });
      this.mercator = true;
    }
    this.map.flyTo({ ...z.pohled, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 2200 });
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${l.ikona} ${l.nazev}`), h('span', { class: 'kviz-body' }, `${this.krok + 1} / ${l.zastavky.length}`)),
      h('div', { class: 'kviz-prubeh' }, h('span', { style: `width:${((this.krok + 1) / (l.zastavky.length + 1)) * 100}%` })),
      h('h2', {}, z.nadpis, tlacitkoHlas(h, `${z.nadpis}. ${z.text}`)),
      h('p', { class: 'vyprava-krok-text' }, z.text),
      h('div', { class: 'vyprava-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: this.krok === 0, onclick: () => { this.krok -= 1; this.ukazZastavku(); } }, '◀ Zpět'),
        h('button', {
          type: 'button', class: 'tlacitko-start', onclick: () => {
            if (posledni) this.otazky();
            else { this.krok += 1; this.ukazZastavku(); }
          },
        }, posledni ? 'Otázky ▶' : 'Další ▶')),
      h('button', { type: 'button', class: 'odkaz-tlacitko vyprava-zpet', onclick: () => this.seznam() }, '← Jiná lekce'));
    if (umiCesky() && this.krok === 0) mluv(`${z.nadpis}. ${z.text}`);
  }

  otazky() {
    this.uklid();
    ztlum();
    this.poradi = 0;
    this.spravne = 0;
    this.sada = zamichej(this.lekce.otazky);
    this.otazka();
  }

  otazka() {
    const l = this.lekce;
    if (this.poradi >= this.sada.length) return this.konec();
    const [text, spravna, ...spatne] = this.sada[this.poradi];
    const moznosti = zamichej([spravna, ...spatne]);
    const zprava = h('p', { class: 'kviz-zprava', 'aria-live': 'polite' });
    const dalsi = h('div', { class: 'kviz-tlacitka' });
    const tlacitka = moznosti.map((m) => h('button', {
      type: 'button', class: 'kviz-moznost', onclick: (e) => {
        const ok = m === spravna;
        if (ok) this.spravne += 1;
        tlacitka.forEach((b, i) => {
          b.disabled = true;
          if (moznosti[i] === spravna) b.classList.add('ok');
        });
        if (!ok) e.currentTarget.classList.add('spatne');
        zprava.replaceChildren(ok ? h('strong', { class: 'kviz-ok' }, 'Správně! ') : h('strong', {}, 'Kdepak. '), ok ? '' : `Správně je: ${spravna}.`);
        dalsi.replaceChildren(h('button', { type: 'button', class: 'tlacitko-start', onclick: () => { this.poradi += 1; this.otazka(); } },
          this.poradi + 1 >= this.sada.length ? 'Výsledek' : 'Další otázka →'));
      },
    }, m));
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${l.ikona} ${l.nazev} · otázka ${this.poradi + 1} z ${this.sada.length}`), h('span', { class: 'kviz-body' }, `★ ${this.spravne}`)),
      h('h2', {}, text, tlacitkoHlas(h, text)),
      h('div', { class: `kviz-moznosti${moznosti.length === 2 ? ' dve' : ''}` }, ...tlacitka),
      zprava, dalsi);
  }

  konec() {
    const l = this.lekce;
    const z = this.sada.length;
    const hvezdy = this.spravne === z ? 3 : this.spravne >= z - 1 ? 2 : 1;
    this.hvezdy[l.id] = Math.max(this.hvezdy[l.id] || 0, hvezdy);
    try { localStorage.setItem(KLIC, JSON.stringify(this.hvezdy)); } catch { /* soukromé okno */ }
    this.api.onHotovo?.();
    const index = LEKCE.indexOf(l);
    const dalsiLekce = LEKCE[index + 1];
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Lekce hotová'),
      h('h2', {}, `${l.ikona} ${l.nazev}`),
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, `${this.spravne} z ${z} správně. ${hvezdy === 3 ? 'Výborně, máš to celé!' : 'Zkus to klidně znovu na tři hvězdy.'}`),
      h('div', { class: 'kviz-tlacitka' },
        dalsiLekce ? h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start(dalsiLekce) }, `Další lekce: ${dalsiLekce.nazev}`) : null,
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.start(l) }, 'Znovu'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.seznam() }, 'Všechny lekce')));
    if (hvezdy === 3) mluv('Výborně, máš to celé!');
  }
}
