// Výpravy s průvodcem: glóbus sám letí z místa na místo, ukazuje karty a čte texty nahlas.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { h } from './dom.js?v=0b7787b1';
import { mluv, umiCesky, ztlum } from './hlas.js?v=0b7787b1';

// Každá zastávka: kam letět (bod + zoom), nadpis, text, případně článek na Wikipedii (kvůli fotce),
// zvýrazněný stát nebo řeka a vrstvy, které se mají zapnout.
export const VYPRAVY = [
  {
    id: 'kolem-sveta', nazev: 'Cesta kolem světa', ikona: '✈️', popis: 'Z Prahy na východ až kolem celé Země – památky, hory i oceány.',
    kroky: [
      { nadpis: 'Start v Praze', bod: [14.4, 50.09], zoom: 11, wiki: 'Pražský hrad', text: 'Začínáme doma v Praze, hlavním městě Česka. Nad Vltavou stojí Pražský hrad, jeden z největších hradních areálů na světě. Teď poletíme pořád na východ, až obletíme celou Zemi!' },
      { nadpis: 'Řím a Koloseum', bod: [12.4922, 41.8903], zoom: 12.5, wiki: 'Koloseum', text: 'Řím, hlavní město Itálie. Koloseum je téměř dva tisíce let staré a vešlo se do něj asi padesát tisíc diváků, kteří tu sledovali souboje gladiátorů.' },
      { nadpis: 'Pyramidy v Gíze', bod: [31.1333, 29.9792], zoom: 12.5, wiki: 'Gízská nekropole', text: 'Pyramidy v Gíze v Egyptě stojí přes čtyři a půl tisíce let. Největší z nich, Cheopsova pyramida, byla skoro čtyři tisíce let nejvyšší stavbou na světě.' },
      { nadpis: 'Tádž Mahal', bod: [78.0419, 27.175], zoom: 13, wiki: 'Tádž Mahal', text: 'Tádž Mahal v Indii je hrobka z bílého mramoru. Nechal ji postavit císař Šáhdžahán pro svou zesnulou manželku.' },
      { nadpis: 'Mount Everest', bod: [86.925, 27.9881], zoom: 9, wiki: 'Mount Everest', text: 'Himálaj a nejvyšší hora světa Mount Everest, 8 849 metrů. Na vrcholu je vzduch tak řídký, že horolezci většinou dýchají kyslík z lahví.' },
      { nadpis: 'Velká čínská zeď', bod: [116.0164, 40.354], zoom: 12, wiki: 'Velká čínská zeď', text: 'Velká čínská zeď se klikatí přes hory a pouště severní Číny. Se všemi větvemi měří přes dvacet tisíc kilometrů.' },
      { nadpis: 'Japonsko a hora Fudži', bod: [138.7275, 35.3606], zoom: 9, wiki: 'Fudži', text: 'Japonsko leží na ostrovech v Tichém oceánu. Nejvyšší horou je sopka Fudži, kterou je za jasného dne vidět i z Tokia.' },
      { nadpis: 'Sydney', bod: [151.2149, -33.8571], zoom: 12.5, wiki: 'Opera v Sydney', text: 'Sydney v Austrálii a slavná opera se střechou jako lodní plachty. Když je u nás zima, mají tady léto.' },
      { nadpis: 'Velikonoční ostrov', bod: [-109.35, -27.12], zoom: 9.5, wiki: 'Velikonoční ostrov', text: 'Velikonoční ostrov uprostřed Tichého oceánu je jedno z nejodlehlejších obydlených míst na Zemi. Stojí tu stovky kamenných soch moai.' },
      { nadpis: 'Machu Picchu', bod: [-72.5456, -13.1633], zoom: 12.5, wiki: 'Machu Picchu', text: 'Machu Picchu je město Inků vysoko v Andách v Peru. Postavili ho v patnáctém století a svět o něm skoro nevěděl až do roku 1911.' },
      { nadpis: 'New York', bod: [-74.0444, 40.6892], zoom: 12, wiki: 'Socha Svobody', text: 'New York ve Spojených státech. Socha Svobody byla dárkem od Francie a vítala lodě s lidmi, kteří se do Ameriky stěhovali.' },
      { nadpis: 'Londýn', bod: [-0.1246, 51.5007], zoom: 13, wiki: 'Big Ben', text: 'Londýn, hlavní město Spojeného království. Big Ben je ve skutečnosti jméno obřího zvonu ve věži, ne věže samotné.' },
      { nadpis: 'Paříž', bod: [2.2945, 48.8583], zoom: 13, wiki: 'Eiffelova věž', text: 'Paříž a Eiffelova věž. Postavili ji v roce 1889 na světovou výstavu a měla stát jen dvacet let – ale lidé si ji zamilovali.' },
      { nadpis: 'Zpátky doma', bod: [15.45, 49.8], zoom: 5.5, text: 'A jsme zpátky doma! Obletěli jsme celou Zemi. Kolem dokola měří na rovníku přes čtyřicet tisíc kilometrů.' },
    ],
  },
  {
    id: 'vltava', nazev: 'Po Vltavě až do moře', ikona: '🛶', popis: 'Od pramene na Šumavě přes Prahu a po Labi až do Severního moře.',
    reka: { nazev: 'Vltava', cesko: true },
    kroky: [
      { nadpis: 'Pramen Vltavy', bod: [13.5608, 48.9747], zoom: 11, wiki: 'Pramen Vltavy', reka: 'Vltava', text: 'Vltava pramení na Šumavě pod Černou horou. Z pramene teče jen malý potůček – teprve cestou nabírá vodu z dalších potoků a říček.' },
      { nadpis: 'Lipno', bod: [14.17, 48.66], zoom: 10, wiki: 'Vodní nádrž Lipno', reka: 'Vltava', text: 'Na Lipně je Vltava zadržená přehradou. Je to největší vodní plocha v Česku – lidé jí říkají jihočeské moře.' },
      { nadpis: 'Český Krumlov', bod: [14.3152, 48.811], zoom: 13, wiki: 'Český Krumlov', reka: 'Vltava', text: 'Vltava se kroutí kolem Českého Krumlova. Tamní zámek je po Pražském hradu druhý největší zámecký areál v Česku a celé město je památkou UNESCO.' },
      { nadpis: 'České Budějovice', bod: [14.4747, 48.9747], zoom: 12, wiki: 'České Budějovice', reka: 'Vltava', text: 'V Českých Budějovicích se do Vltavy vlévá řeka Malše. Město má jedno z největších čtvercových náměstí v Česku.' },
      { nadpis: 'Orlík', bod: [14.1705, 49.513], zoom: 12, wiki: 'Orlík (zámek)', reka: 'Vltava', text: 'Přehrada Orlík. Zámek Orlík dřív stál vysoko na skále nad řekou – po napuštění přehrady má vodu skoro u svých zdí.' },
      { nadpis: 'Praha', bod: [14.4119, 50.0864], zoom: 13, wiki: 'Karlův most', reka: 'Vltava', text: 'Vltava protéká Prahou. Přes řeku vede Karlův most se třiceti sochami. Stavět se začal v roce 1357.' },
      { nadpis: 'Soutok u Mělníka', bod: [14.4742, 50.3506], zoom: 11.5, wiki: 'Mělník', reka: 'Labe', text: 'U Mělníka se Vltava vlévá do Labe. I když je Vltava na soutoku delší a má víc vody, dál teče řeka jménem Labe.' },
      { nadpis: 'Hřensko', bod: [14.2426, 50.8745], zoom: 11, wiki: 'Hřensko', reka: 'Labe', text: 'U Hřenska Labe opouští Česko. Je to nejnižší místo naší země – jen 115 metrů nad mořem.' },
      { nadpis: 'Drážďany', bod: [13.7381, 51.0493], zoom: 11, wiki: 'Drážďany', reka: 'Labe', text: 'V Německu protéká Labe Drážďany a pak dál přes celou zemi na sever.' },
      { nadpis: 'Severní moře', bod: [8.7, 53.8667], zoom: 8, wiki: 'Cuxhaven', reka: 'Labe', text: 'Za Hamburkem se Labe široce rozlévá a u Cuxhavenu se vlévá do Severního moře. Kapka vody ze Šumavy tu má za sebou víc než tisíc kilometrů.' },
    ],
  },
  {
    id: 'divy', nazev: 'Sedm divů světa', ikona: '🏛️', popis: 'Sedm nových divů světa, jak o nich v roce 2007 hlasovali lidé z celé Země.',
    kroky: [
      { nadpis: 'Pyramidy – čestný div', bod: [31.1333, 29.9792], zoom: 12, wiki: 'Gízská nekropole', text: 'Ze sedmi divů starověku se dodnes zachovaly jen pyramidy v Gíze. V roce 2007 lidé z celého světa hlasovali o sedmi nových divech. Pojďme je navštívit!' },
      { nadpis: 'Velká čínská zeď', bod: [116.0164, 40.354], zoom: 12, wiki: 'Velká čínská zeď', text: 'Velká čínská zeď měla chránit Čínu před nájezdníky ze severu. Stavěla se mnoho staletí a pracovaly na ní statisíce lidí.' },
      { nadpis: 'Petra', bod: [35.4444, 30.3285], zoom: 13, wiki: 'Petra (město)', text: 'Petra v Jordánsku je skalní město. Jeho chrámy a hrobky vytesali Nabatejci přímo do růžového pískovce před více než dvěma tisíci lety.' },
      { nadpis: 'Koloseum', bod: [12.4922, 41.8903], zoom: 13, wiki: 'Koloseum', text: 'Koloseum v Římě je největší amfiteátr, jaký Římané postavili. Dovnitř vedlo osmdesát vchodů, aby diváci rychle přišli i odešli.' },
      { nadpis: 'Chichén Itzá', bod: [-88.5686, 20.6831], zoom: 13, wiki: 'Chichén Itzá', text: 'Chichén Itzá v Mexiku postavili Mayové. Pyramida El Castillo má 365 schodů – tolik, kolik má rok dní.' },
      { nadpis: 'Machu Picchu', bod: [-72.5456, -13.1633], zoom: 12.5, wiki: 'Machu Picchu', text: 'Machu Picchu leží na hřebeni hor v Peru, víc než dva tisíce metrů nad mořem. Inkové ho postavili bez malty – kameny do sebe přesně zapadají.' },
      { nadpis: 'Kristus Spasitel', bod: [-43.2105, -22.9519], zoom: 12.5, wiki: 'Socha Krista Spasitele', text: 'Socha Krista Spasitele shlíží na Rio de Janeiro v Brazílii. Je vysoká třicet metrů a rozpažené ruce má od sebe dvacet osm metrů.' },
      { nadpis: 'Tádž Mahal', bod: [78.0419, 27.175], zoom: 13, wiki: 'Tádž Mahal', text: 'Tádž Mahal v Indii mění barvu podle denní doby – ráno je narůžovělý, v poledne bílý a večer zlatavý.' },
      { nadpis: 'A co divy starověku?', bod: [25, 35], zoom: 3.6, wiki: 'Sedm divů světa', text: 'Ze sedmi divů starověku se kromě pyramid nic nezachovalo – zmizel třeba maják na ostrově Faros nebo visuté zahrady Semiramidiny. Pyramidy jsou tak nejstarším divem, který můžeš navštívit i dnes.' },
    ],
  },
  {
    id: 'zvirata', nazev: 'Za zvířaty světa', ikona: '🦁', popis: 'Savana, pralesy, ostrovy i led – kde žijí lvi, lemuři, klokani a tučňáci.',
    vrstvy: ['zvirata'],
    kroky: [
      { nadpis: 'Serengeti', bod: [34.6, -2.4], zoom: 7, wiki: 'Serengeti', text: 'V národním parku Serengeti v Tanzanii putuje každý rok přes milion pakoňů a statisíce zeber za čerstvou trávou. Za nimi chodí lvi a gepardi.' },
      { nadpis: 'Madagaskar', bod: [46.8, -19.5], zoom: 5.5, wiki: 'Lemur kata', text: 'Madagaskar je velký ostrov u Afriky. Žijí tu lemuři – a nikde jinde na světě je ve volné přírodě nenajdeš.' },
      { nadpis: 'Borneo', bod: [114, 0.5], zoom: 5.5, wiki: 'Orangutan', text: 'V pralesích Bornea žijí orangutani. Jejich jméno v malajštině znamená „lesní člověk“.' },
      { nadpis: 'Austrálie', bod: [140, -27], zoom: 4, wiki: 'Klokan rudý', text: 'V Austrálii skáčou klokani a na eukalyptech odpočívají koaly, které prospí až dvacet hodin denně.' },
      { nadpis: 'Galapágy', bod: [-90.55, -0.6667], zoom: 7.5, wiki: 'Galapágy', text: 'Na Galapágách žijí obří želvy, které se dožívají přes sto let. Tady přemýšlel Charles Darwin o tom, jak se zvířata vyvíjejí.' },
      { nadpis: 'Amazonský prales', bod: [-63, -3.5], zoom: 5, wiki: 'Lenochod tříprstý', text: 'V amazonském pralese visí ve větvích lenochodi. Jsou tak pomalí, že jim v srsti roste řasa a vypadají trochu zeleně.' },
      { nadpis: 'Arktida', bod: [16, 78.5], zoom: 4.5, wiki: 'Medvěd lední', text: 'Na Špicberkách v Arktidě žijí lední medvědi. Na mořském ledu loví tuleně a umí plavat i desítky kilometrů.' },
      { nadpis: 'Antarktida', bod: [166.5, -77.5], zoom: 4, wiki: 'Tučňák císařský', text: 'V Antarktidě žijí tučňáci císařští. Samečci zahřívají vejce na nohou celé dva měsíce uprostřed mrazivé zimy.' },
    ],
  },
  {
    id: 'poly', nazev: 'Na sever a na jih', ikona: '🧭', popis: 'Za polární kruh, k polární záři, na severní pól, přes rovník až do Antarktidy.',
    vrstvy: ['sit'],
    kroky: [
      { nadpis: 'Start v Praze', bod: [14.42, 50.087], zoom: 4, text: 'Z Prahy vyrazíme nejdřív až na severní pól a pak na úplně opačný konec Země. Žluté čáry na glóbu ukazují rovník, obratníky a polární kruhy.' },
      { nadpis: 'Polární kruh', bod: [25.7285, 66.5028], zoom: 6, wiki: 'Rovaniemi', text: 'U finského města Rovaniemi překročíme severní polární kruh. Za ním v létě aspoň jeden den Slunce vůbec nezapadne a v zimě aspoň jeden den nevyjde.' },
      { nadpis: 'Polární záře', bod: [18.957, 69.6496], zoom: 6.5, wiki: 'Polární záře', text: 'Nad severem Evropy se v zimních nocích objevuje polární záře – zelené závoje na obloze. Vzniká, když do ovzduší narážejí částice ze Slunce.' },
      { nadpis: 'Špicberky', bod: [15.6333, 78.2167], zoom: 6, wiki: 'Longyearbyen', text: 'Longyearbyen na Špicberkách je jedno z nejsevernějších měst světa. V zimě tu skoro čtyři měsíce nevyjde Slunce.' },
      { nadpis: 'Severní pól', bod: [0, 84], zoom: 2.6, wiki: 'Severní pól', text: 'Severní pól je uprostřed zamrzlého Severního ledového oceánu. Pod ledem není pevnina, ale moře hluboké přes čtyři kilometry.' },
      { nadpis: 'Rovník', bod: [-78.5125, -0.22], zoom: 6, wiki: 'Rovník', text: 'Cestou na jih překročíme rovník – třeba v Ekvádoru, který je po něm pojmenovaný. Den a noc tu trvají celý rok skoro stejně dlouho, zhruba dvanáct hodin.' },
      { nadpis: 'Jižní pól', bod: [0, -84], zoom: 2.6, wiki: 'Jižní pól', text: 'Jižní pól leží uprostřed Antarktidy na ledovci silném skoro tři kilometry. Jako první sem v roce 1911 dorazil Roald Amundsen.' },
      { nadpis: 'Nejstudenější místo', bod: [106.8658, -78.4642], zoom: 4, wiki: 'Vostok (polární stanice)', text: 'Na stanici Vostok naměřili nejnižší teplotu na Zemi: minus 89,2 stupně. To je víc než dvakrát větší mráz než nejstudenější den, jaký kdy byl v Česku.' },
    ],
  },
  {
    id: 'cesko', nazev: 'Česko za jeden den', ikona: '🇨🇿', popis: 'Hrady, skály, propasti a hory – to nejlepší z Česka.',
    kroky: [
      { nadpis: 'Pražský hrad', bod: [14.4, 50.09], zoom: 13.5, wiki: 'Pražský hrad', text: 'Pražský hrad bylo sídlo českých knížat a králů a dnes tu sídlí prezident. Uprostřed stojí katedrála svatého Víta.' },
      { nadpis: 'Kutná Hora', bod: [15.2636, 49.9449], zoom: 13.5, wiki: 'Chrám svaté Barbory', text: 'Kutná Hora zbohatla na stříbře – razily se tu pražské groše. Chrám svaté Barbory je památkou UNESCO.' },
      { nadpis: 'Sněžka', bod: [15.7403, 50.7361], zoom: 12, wiki: 'Sněžka', text: 'Sněžka v Krkonoších je nejvyšší hora Česka, 1 603 metrů. Na vrcholu stojí česká poštovna i polská meteorologická stanice.' },
      { nadpis: 'Adršpašské skály', bod: [16.115, 50.6114], zoom: 13, wiki: 'Adršpašsko-teplické skály', text: 'Adršpašsko-teplické skály jsou skalní město s pískovcovými věžemi. Některé mají jména – třeba Starosta a Starostová.' },
      { nadpis: 'Propast Macocha', bod: [16.7298, 49.3732], zoom: 13.5, wiki: 'Macocha', text: 'Propast Macocha v Moravském krasu je hluboká 138 metrů. Na jejím dně teče podzemní řeka Punkva a dá se po ní projet na lodičce.' },
      { nadpis: 'Brno', bod: [16.5989, 49.1944], zoom: 13, wiki: 'Špilberk', text: 'Brno je druhé největší město Česka. Na hradě Špilberk bývalo obávané vězení.' },
      { nadpis: 'Lednice a Valtice', bod: [16.775, 48.7758], zoom: 11.5, wiki: 'Lednicko-valtický areál', text: 'Lednicko-valtický areál je obrovský park se zámky, minaretem a rybníky. Je zapsaný mezi památky UNESCO.' },
      { nadpis: 'Šumava', bod: [13.8121, 48.9771], zoom: 11, wiki: 'Boubínský prales', text: 'Šumava je náš největší národní park. V Boubínském pralese rostou stromy staré stovky let a les se tu nechává růst bez lidí.' },
    ],
  },
];

export class Vypravy {
  /** @param {object} api – map, panel, zapniVrstvy(ids) → vrátí funkci na vrácení, onKonec(id), posun() */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('vyprava');
    this.otevrena = false;
    this.vyprava = null;
    this.krok = 0;
    this.prehrava = false;
    this.cteni = umiCesky();
    this.znacka = null;
    this.zvyraznene = [];
    this.casovac = null;
    document.addEventListener('keydown', (e) => {
      if (!this.otevrena || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') this.zavri();
      if (this.vyprava && e.key === 'ArrowRight') this.dalsi();
      if (this.vyprava && e.key === 'ArrowLeft') this.zpet();
    });
  }

  otevri() {
    this.otevrena = true;
    this.panel.hidden = false;
    document.body.classList.add('vyprava-otevrena');
    this.seznam();
  }

  zavri() {
    this.stop();
    this.uklid();
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    this.vyprava = null;
    this.otevrena = false;
    this.panel.hidden = true;
    document.body.classList.remove('vyprava-otevrena');
  }

  obrazovka(...obsah) {
    this.panel.replaceChildren(
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít výpravu', onclick: () => this.zavri() }, '×'),
      ...obsah.filter(Boolean));
  }

  seznam() {
    this.stop();
    this.uklid();
    this.vratVrstvy?.();
    this.vratVrstvy = null;
    this.vyprava = null;
    const hotove = this.api.dokoncene?.() || {};
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Výpravy s průvodcem'),
      h('h2', {}, 'Kam se vydáme?'),
      h('p', { class: 'vyprava-uvod' }, 'Glóbus poletí z místa na místo a u každé zastávky ti něco poví.',
        umiCesky() ? ' Texty umí i přečíst nahlas.' : ''),
      h('div', { class: 'vypravy-seznam' }, ...VYPRAVY.map((v) => h('button', { type: 'button', class: 'vyprava-karta', onclick: () => this.start(v) },
        h('span', { class: 'vyprava-ikona', 'aria-hidden': 'true' }, v.ikona),
        h('span', { class: 'vyprava-text' },
          h('strong', {}, v.nazev, hotove[v.id] ? ' ✓' : ''),
          h('small', {}, `${v.popis} · ${v.kroky.length} zastávek`))))));
  }

  start(v) {
    this.vyprava = v;
    this.krok = 0;
    this.vratVrstvy?.();
    this.vratVrstvy = v.vrstvy ? this.api.zapniVrstvy(v.vrstvy) : null;
    this.prehrava = this.cteni;
    this.ukazKrok();
  }

  ukazKrok() {
    clearTimeout(this.casovac);
    this.uklid();
    const v = this.vyprava;
    const k = v.kroky[this.krok];
    const posledni = this.krok === v.kroky.length - 1;
    const foto = h('div', { class: 'vyprava-foto' });
    if (k.wiki) {
      this.api.souhrn(k.wiki).then((s) => {
        if (s?.thumbnail?.source && foto.isConnected) foto.replaceChildren(h('img', { src: s.thumbnail.source, alt: '', loading: 'lazy' }));
      });
    }
    this.tlacitkoPrehrat = h('button', {
      type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.prepniPrehravani(),
      title: 'Číst nahlas a pokračovat samo',
    }, this.prehrava ? '⏸ Pozastavit' : '▶ Přehrávat');
    this.obrazovka(
      h('div', { class: 'kviz-hlava' }, h('span', {}, `${v.ikona} ${v.nazev}`), h('span', { class: 'kviz-body' }, `${this.krok + 1} / ${v.kroky.length}`)),
      h('div', { class: 'kviz-prubeh' }, h('span', { style: `width:${((this.krok + 1) / v.kroky.length) * 100}%` })),
      h('h2', {}, k.nadpis),
      foto,
      h('p', { class: 'vyprava-krok-text' }, k.text),
      h('div', { class: 'vyprava-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: this.krok === 0, onclick: () => this.zpet() }, '◀ Zpět'),
        umiCesky() ? this.tlacitkoPrehrat : null,
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => (posledni ? this.konec() : this.dalsi()) }, posledni ? 'Dokončit ✓' : 'Další ▶')),
      h('button', { type: 'button', class: 'odkaz-tlacitko vyprava-zpet', onclick: () => this.seznam() }, '← Jiná výprava'));

    this.map.flyTo({ center: k.bod, zoom: k.zoom, pitch: 0, bearing: 0, offset: this.api.posun(), duration: 4200 }); // při „omezeném pohybu“ v systému skočí rovnou
    this.znacka = new maplibregl.Marker({ element: h('div', { class: 'kviz-pulz-obal', 'aria-hidden': 'true' }, h('div', { class: 'kviz-pulz' })) })
      .setLngLat(k.bod).addTo(this.map);
    if (k.reka) this.zvyrazniReku(k.reka);
    if (this.prehrava) this.prectiAPokracuj(k);
  }

  prectiAPokracuj(k) {
    // Počkat, až glóbus doletí, pak číst; po dočtení chvilku počkat a jít dál.
    clearTimeout(this.casovac);
    const id = this.krok;
    this.casovac = setTimeout(() => {
      if (!this.prehrava || this.krok !== id || !this.vyprava) return;
      const dal = () => {
        this.casovac = setTimeout(() => {
          if (!this.prehrava || this.krok !== id || !this.vyprava) return;
          if (this.krok < this.vyprava.kroky.length - 1) this.dalsi(); else this.konec();
        }, 1800);
      };
      if (!mluv(`${k.nadpis}. ${k.text}`, { onEnd: dal })) dal();
    }, 3600);
  }

  prepniPrehravani() {
    this.prehrava = !this.prehrava;
    this.tlacitkoPrehrat.textContent = this.prehrava ? '⏸ Pozastavit' : '▶ Přehrávat';
    if (this.prehrava) this.prectiAPokracuj(this.vyprava.kroky[this.krok]);
    else this.stop(false);
  }

  stop(uplne = true) {
    clearTimeout(this.casovac);
    ztlum();
    if (uplne) this.prehrava = false;
  }

  dalsi() {
    if (!this.vyprava || this.krok >= this.vyprava.kroky.length - 1) return;
    ztlum();
    this.krok += 1;
    this.ukazKrok();
  }

  zpet() {
    if (!this.vyprava || this.krok === 0) return;
    ztlum();
    this.krok -= 1;
    this.ukazKrok();
  }

  konec() {
    const v = this.vyprava;
    this.stop();
    this.uklid();
    this.api.onKonec?.(v.id);
    this.obrazovka(
      h('p', { class: 'nadtitul' }, 'Výprava dokončena'),
      h('h2', {}, `${v.ikona} ${v.nazev} ✓`),
      h('p', { class: 'kviz-hvezdy' }, '🏁'),
      h('p', {}, 'Skvělá cesta! Do cestovatelského pasu ti přibylo razítko za výpravu.'),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.seznam() }, 'Další výprava'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zavri() }, 'Zavřít')));
  }

  // Řeka se zvýrazní žlutě (stejně jako v kvízu) – v Česku podrobná, jinde ze světové vrstvy.
  async zvyrazniReku(nazev) {
    const krok = this.krok;
    await this.api.cesko?.().catch(() => {});
    const platne = () => this.vyprava && this.krok === krok;
    if (!platne()) return;
    const zvyrazni = () => {
      for (const [source, id] of this.zvyraznene) this.map.removeFeatureState({ source, id }, 'kviz');
      this.zvyraznene = [];
      // Podrobná česká řeka má přednost – hrubá světová čára by po přiblížení vedla vedle koryta.
      for (const zdroj of ['cz-reky', 'reky']) {
        if (!this.map.getSource(zdroj)) continue;
        const ids = new Set(this.map.querySourceFeatures(zdroj).filter((f) => f.properties.name === nazev && f.id != null).map((f) => f.id));
        for (const id of ids) {
          this.map.setFeatureState({ source: zdroj, id }, { kviz: 'cil' });
          this.zvyraznene.push([zdroj, id]);
        }
        if (ids.size) break;
      }
    };
    zvyrazni();
    // Po doletu se načtou dlaždice nového místa – zvýraznit znovu.
    this.map.once('idle', () => { if (platne()) zvyrazni(); });
  }

  uklid() {
    this.znacka?.remove();
    this.znacka = null;
    for (const [source, id] of this.zvyraznene) this.map.removeFeatureState({ source, id }, 'kviz');
    this.zvyraznene = [];
  }
}
