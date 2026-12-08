// Měsíc a Mars jako glóbus: povrch (NASA LRO a USGS Viking – volné dílo), fakta a zajímavá místa
// včetně přistání sond. Souřadnice: zeměpisná délka na východ kladná (−180 až 180).
import { posunNaMape } from './vyrez-mapy.js?v=1fe0d2b2';
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=1fe0d2b2';
import { ctiSam, tlacitkoCti } from './hlas.js?v=1fe0d2b2';
import { TREK, registrujTrek } from './dlazdice.js?v=1fe0d2b2';

// Slunce dnes (I061): nejnovější snímky sondy SDO (NASA, volné dílo) – obnovují se zhruba každou čtvrthodinu.
// Načtou se až po rozbalení (šetří data); bez internetu jen věta.
export const SLUNCE_DNES = [
  ['https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_HMIIF.jpg', 'Přes ochranný filtr', 'Tmavé tečky jsou sluneční skvrny – chladnější místa, často větší než celá Země. Slunce se otáčí, a tak jsou každý den jinde.'],
  ['https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_0171.jpg', 'V ultrafialovém světle', 'Zářící smyčky jsou žhavý plyn, který se vznáší nad povrchem podél magnetického pole Slunce.'],
];

function slunceDnes() {
  const obrazky = SLUNCE_DNES.map(([src, nadpis, text]) => h('figure', { class: 'slunce-dnes' },
    h('img', { 'data-src': src, alt: `Slunce dnes – ${nadpis.toLowerCase()}`, width: 512, height: 512, decoding: 'async', hidden: true }),
    h('figcaption', {}, h('strong', {}, nadpis), ' – ', text)));
  const pozn = h('p', { class: 'poznamka' }, 'Snímky z dnešního dne fotí sonda SDO (NASA) z vesmíru – volné dílo. Do Slunce se nikdy nedívej přímo, ani dalekohledem!');
  const d = h('details', { class: 'planeta-detail' }, h('summary', {}, '🛰️ Slunce dnes – snímky ze sondy'), h('div', { class: 'slunce-dnes-mrizka' }, ...obrazky), pozn);
  d.addEventListener('toggle', () => {
    if (!d.open) return;
    if (!navigator.onLine) { pozn.textContent = '📶 Dnešní snímky Slunce potřebují internet.'; return; }
    for (const img of d.querySelectorAll('img[data-src]')) {
      img.onload = () => { img.hidden = false; };
      img.onerror = () => img.closest('figure')?.remove();
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    }
  });
  return d;
}

export const PLANETY = {
  slunce: {
    nazev: 'Slunce', ikona: '☀️', obrazek: 'assets/planety/slunce.webp', maxZoom: 4,
    zdroj: 'Povrch: kresba podle snímků sondy SDO (NASA) – zrnění a sluneční skvrny',
    obloha: { 'sky-color': '#ff8a1c', 'horizon-color': '#ffd27a', 'fog-color': '#ffb347', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 4, 0.4] },
    uvod: 'Slunce je hvězda – obrovská koule žhavého plynu. Vešel by se do něj víc než milion Zemí. Povrch je samé zrnko: bubliny horkého plynu, '
      + 'každá velká jako Česko. Tmavé skvrny jsou chladnější místa (i tak 3 500 °C) a bývají větší než celá Země. Nikdy se do Slunce nedívej přímo – poškodilo by ti oči!',
    fakta: [
      ['Průměr', '1,39 milionu km – 109× víc než Země'], ['Povrch', 'asi 5 500 °C, uprostřed 15 milionů °C'],
      ['Od Země', '150 milionů km – světlo letí 8 minut a 20 sekund'], ['Z čeho je', 'hlavně vodík a helium'],
      ['Otočení kolem osy', 'asi 25 dní na rovníku, 35 dní u pólů'], ['Stáří', 'asi 4,6 miliardy let – svítit bude ještě asi 5 miliard let'],
    ],
    mista: [],
  },
  merkur: {
    nazev: 'Merkur', ikona: '🪨', obrazek: 'assets/planety/merkur.webp', maxZoom: 7.5, zdroj: 'Povrch: NASA, sonda MESSENGER (zvýrazněné barvy)',
    uvod: 'Merkur je nejmenší planeta a nejblíž Slunci. Nemá skoro žádný vzduch, takže je plný kráterů jako Měsíc.',
    fakta: [
      ['Průměr', '4 879 km – asi dvě pětiny Země'], ['Od Slunce', 'asi 58 milionů km – nejblíž ze všech'],
      ['Rok', '88 dní'], ['Den (od poledne do poledne)', 'asi 176 našich dní'], ['Teplota', 've dne přes 400 °C, v noci −180 °C'], ['Měsíce', 'žádné'],
    ],
    mista: [],
  },
  venuse: {
    nazev: 'Venuše', ikona: '🌕', obrazek: 'assets/planety/venuse.webp', maxZoom: 5, zdroj: 'Povrch: NASA, radar sondy Magellan (barvy jsou umělé)',
    obloha: { 'sky-color': '#d8b46a', 'horizon-color': '#f0d08a', 'fog-color': '#f0d08a', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 3, 0] },
    uvod: 'Venuše je skoro stejně velká jako Země, ale je to nejteplejší planeta – hustý vzduch z oxidu uhličitého drží teplo jako skleník. Povrch je schovaný pod mraky, a tak ho sonda Magellan prozkoumala radarem.',
    fakta: [
      ['Průměr', '12 104 km – skoro jako Země'], ['Od Slunce', 'asi 108 milionů km'], ['Teplota', 'asi 465 °C – rozpustilo by se tam olovo'],
      ['Rok', '225 dní'], ['Otočení kolem osy', '243 dní – delší než její rok, a navíc obráceně'], ['Měsíce', 'žádné'],
    ],
    mista: [],
  },
  jupiter: {
    nazev: 'Jupiter', ikona: '🟠', obrazek: 'assets/planety/jupiter.webp', maxZoom: 4.5, zdroj: 'Snímky: NASA, sonda Cassini (2000)',
    obloha: { 'sky-color': '#c9b08a', 'horizon-color': '#e8d6b0', 'fog-color': '#e8d6b0', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] },
    uvod: 'Jupiter je největší planeta – vešlo by se do něj přes tisíc Zemí. Nemá pevný povrch, je to obrovská koule plynů. Velká rudá skvrna je bouře větší než celá Země, která trvá stovky let.',
    fakta: [
      ['Průměr', '139 820 km – 11× víc než Země'], ['Od Slunce', 'asi 778 milionů km'], ['Den', 'necelých 10 hodin – nejkratší ze všech planet'],
      ['Rok', 'skoro 12 let'], ['Měsíce', 'přes sto – největší Ganymed je větší než planeta Merkur'],
    ],
    mista: [],
  },
  saturn: {
    nazev: 'Saturn', ikona: '🪐', obrazek: 'assets/planety/saturn.webp', maxZoom: 4.5, zdroj: 'Pásy nakreslené podle barev ze snímků sond Voyager a Cassini',
    obloha: { 'sky-color': '#d8c49a', 'horizon-color': '#efe0b8', 'fog-color': '#efe0b8', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] },
    uvod: 'Saturn je plynný obr s nádhernými prstenci z ledu a kamení (na glóbu je neukážu). Je lehčí než voda – v obřím bazénu by plaval.',
    fakta: [
      ['Průměr', '116 460 km – 9× víc než Země'], ['Od Slunce', 'asi 1,4 miliardy km'], ['Den', 'asi 10 a půl hodiny'],
      ['Rok', 'asi 29 let'], ['Měsíce', 'nejvíc ze všech planet – přes 200; Titan má hustou atmosféru a jezera'],
    ],
    mista: [],
  },
  uran: {
    nazev: 'Uran', ikona: '🔵', obrazek: 'assets/planety/uran.webp', maxZoom: 4, zdroj: 'Barvy podle snímků sondy Voyager 2',
    obloha: { 'sky-color': '#9fd3d8', 'horizon-color': '#c6eef0', 'fog-color': '#c6eef0', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] },
    uvod: 'Uran je ledový obr a leží na boku – jeho osa je skoro vodorovně, takže se Slunci kutálí jako sud. Modrozelenou barvu mu dává plyn metan.',
    fakta: [
      ['Průměr', '50 724 km – 4× víc než Země'], ['Od Slunce', 'asi 2,9 miliardy km'], ['Rok', '84 let'], ['Den', 'asi 17 hodin'], ['Teplota', 'až −224 °C'],
    ],
    mista: [],
  },
  neptun: {
    nazev: 'Neptun', ikona: '🔷', obrazek: 'assets/planety/neptun.webp', maxZoom: 4, zdroj: 'Barvy podle snímků sondy Voyager 2',
    obloha: { 'sky-color': '#3f63c9', 'horizon-color': '#7fa0e8', 'fog-color': '#7fa0e8', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] },
    uvod: 'Neptun je nejvzdálenější planeta. Fouká na něm nejsilnější vítr ve Sluneční soustavě – přes 2 000 km/h. Astronomové ho v roce 1846 nejdřív vypočítali a teprve pak našli dalekohledem.',
    fakta: [
      ['Průměr', '49 244 km – skoro 4× víc než Země'], ['Od Slunce', 'asi 4,5 miliardy km'], ['Rok', '165 let'], ['Den', 'asi 16 hodin'],
    ],
    mista: [],
  },
  mesic: {
    nazev: 'Měsíc', ikona: '🌕', obrazek: 'assets/planety/mesic.webp', maxZoom: 9, zdroj: 'Povrch: NASA, LRO (LROC)',
    uvod: 'Měsíc ukazuje Zemi pořád stejnou stranu. Tmavé skvrny jsou „moře“ – roviny ze ztuhlé lávy, voda v nich není. Světlá místa jsou hory a krátery.',
    fakta: [
      ['Průměr', '3 474 km – asi čtvrtina Země'],
      ['Vzdálenost od Země', 'průměrně 384 400 km'],
      ['Gravitace', 'šestkrát menší – vyskočil bys šestkrát výš'],
      ['Den a noc', 'den trvá asi dva týdny a noc taky'],
      ['Vzduch', 'žádný – proto je obloha i ve dne černá'],
    ],
    mista: [
      { n: 'Apollo 11', druh: 'pristani', rok: 1969, bod: [23.473, 0.674], text: '20. července 1969 tu přistáli Neil Armstrong a Buzz Aldrin – první lidé na Měsíci. Armstrong při prvním kroku řekl, že je to malý krok pro člověka, ale velký skok pro lidstvo.' },
      { n: 'Apollo 12', druh: 'pristani', rok: 1969, bod: [-23.42, -3.01], text: 'Druhé přistání lidí. Astronauti došli k sondě Surveyor 3, která tu přistála o dva roky dřív, a kousek z ní přivezli domů.' },
      { n: 'Apollo 14', druh: 'pristani', rok: 1971, bod: [-17.47, -3.65], text: 'Astronaut Alan Shepard tu odpálil golfové míčky – na Měsíci doletí mnohem dál než na Zemi.' },
      { n: 'Apollo 15', druh: 'pristani', rok: 1971, bod: [3.63, 26.13], text: 'Astronauti tu poprvé jezdili po Měsíci elektrickým vozítkem.' },
      { n: 'Apollo 16', druh: 'pristani', rok: 1972, bod: [15.5, -8.97], text: 'Jediné přistání lidí v měsíčních horách. Astronaut Charlie Duke tu nechal fotku své rodiny.' },
      { n: 'Apollo 17', druh: 'pristani', rok: 1972, bod: [30.77, 20.19], text: 'Zatím poslední lidé na Měsíci. Odletěli v prosinci 1972.' },
      { n: 'Luna 9', druh: 'pristani', rok: 1966, bod: [-64.37, 7.08], text: 'Sovětská sonda tu jako první měkce přistála na Měsíci a poslala první fotky z jeho povrchu.' },
      { n: 'Lunochod 1', druh: 'pristani', rok: 1970, bod: [-35.0, 38.24], text: 'První vozítko řízené ze Země, které jezdilo po jiném vesmírném tělese.' },
      { n: 'Čchang-e 4', druh: 'pristani', rok: 2019, bod: [177.6, -45.46], text: 'Čínská sonda jako první přistála na odvrácené straně Měsíce – na té, kterou ze Země nikdy neuvidíme.' },
      { n: 'Čandraján-3', druh: 'pristani', rok: 2023, bod: [32.32, -69.37], text: 'Indická sonda jako první přistála blízko jižního pólu Měsíce, kde se ve stínu kráterů může skrývat led.' },
      { n: 'Moře klidu', druh: 'misto', bod: [31.4, 8.5], text: 'Velká tmavá rovina ze ztuhlé lávy. Na jejím okraji přistálo Apollo 11.' },
      { n: 'Moře dešťů', druh: 'misto', bod: [-15.6, 32.8], text: 'Jedno z největších měsíčních moří – obří kráter, který kdysi zalila láva.' },
      { n: 'Oceán bouří', druh: 'misto', bod: [-57.4, 18.4], text: 'Největší tmavá oblast na Měsíci – jediné „moře“, kterému se říká oceán.' },
      { n: 'Kráter Tycho', druh: 'misto', bod: [-11.36, -43.31], text: 'Mladý kráter, asi 100 milionů let starý. Jeho světlé paprsky jsou vidět ze Země i obyčejným dalekohledem.' },
      { n: 'Kráter Koperník', druh: 'misto', bod: [-20.08, 9.62], text: 'Velký kráter široký 93 kilometrů – vešla by se do něj celá Praha i s okolím.' },
      { n: 'Pánev Jižní pól–Aitken', druh: 'misto', bod: [-169, -53], text: 'Obří kráter na odvrácené straně, široký asi 2 500 km – jeden z největších ve Sluneční soustavě.' },
    ],
  },
  mars: {
    nazev: 'Mars', ikona: '🔴', obrazek: 'assets/planety/mars.webp', maxZoom: 8, zdroj: 'Povrch: NASA a USGS, sondy Viking',
    uvod: 'Mars je rudá planeta – rezavou barvu mu dává prach s oxidy železa. Má sopky, kaňony i polární čepičky z ledu. Kdysi na něm tekla voda.',
    fakta: [
      ['Průměr', '6 779 km – asi polovina Země'],
      ['Vzdálenost od Země', '55 až 400 milionů km, podle toho, kde jsou planety na své dráze'],
      ['Gravitace', 'asi třetinová – vážil bys skoro třikrát méně'],
      ['Den a rok', 'den trvá 24 h 37 min, rok 687 dní'],
      ['Teplota', 'průměrně asi −60 °C'],
      ['Měsíce', 'dva malé: Phobos a Deimos'],
    ],
    mista: [
      { n: 'Olympus Mons', druh: 'misto', bod: [-133.8, 18.65], text: 'Nejvyšší sopka ve Sluneční soustavě – asi 22 km nad okolím, dvaapůlkrát víc než Mount Everest.' },
      { n: 'Valles Marineris', druh: 'misto', bod: [-59.2, -13.9], text: 'Obří soustava kaňonů – dlouhá přes 4 000 km a hluboká až 7 km. Na Zemi by se táhla přes celou Evropu.' },
      { n: 'Hellas', druh: 'misto', bod: [70.5, -42.4], text: 'Obrovská prohlubeň po dopadu planetky – nejníže položené místo na Marsu.' },
      { n: 'Severní polární čepička', druh: 'misto', bod: [0, 84], text: 'Led z vody, v zimě pokrytý i zmrzlým oxidem uhličitým – suchým ledem.' },
      { n: 'Viking 1', druh: 'pristani', rok: 1976, bod: [-47.95, 22.27], text: 'První sonda, která na Marsu úspěšně přistála a dlouho posílala fotky a měření – vydržela přes 6 let.' },
      { n: 'Sojourner', druh: 'pristani', rok: 1997, bod: [-33.22, 19.13], text: 'Tady jezdilo první vozítko na Marsu – malý Sojourner, velký asi jako mikrovlnka.' },
      { n: 'Opportunity', druh: 'pristani', rok: 2004, bod: [-5.53, -1.95], text: 'Vozítko mělo vydržet 90 dní, ale jezdilo skoro 15 let a ujelo přes 45 km.' },
      { n: 'Curiosity', druh: 'pristani', rok: 2012, bod: [137.44, -4.59], text: 'Vozítko velké jako auto zkoumá kráter Gale. Našlo důkazy, že tu kdysi bylo jezero.' },
      { n: 'Perseverance', druh: 'pristani', rok: 2021, bod: [77.45, 18.44], text: 'Vozítko hledá stopy dávného života v kráteru Jezero. Přivezlo helikoptéru Ingenuity – první stroj, který létal na jiné planetě.' },
      { n: 'Ču-žung', druh: 'pristani', rok: 2021, bod: [109.93, 25.07], text: 'První čínské vozítko na Marsu.' },
    ],
  },
};

export function mistaGeojson(planeta) {
  const p = PLANETY[planeta];
  return {
    type: 'FeatureCollection',
    features: (p?.mista || []).map((m, i) => ({
      type: 'Feature', properties: { i, n: m.n, druh: m.druh, rok: m.rok || null }, geometry: { type: 'Point', coordinates: m.bod },
    })),
  };
}

export class Planety {
  /** @param {object} api – map, schovej(), obnov(), onZavri(), karta(misto, planeta) */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('planety-panel');
    this.planeta = 'zeme';
    this.otevreno = false;
    this.priOtevreni = null; // { id, zoom } – přistání z vesmíru: rovnou na těleso a na tento zoom
  }

  get aktivni() { return this.planeta !== 'zeme'; }

  otevri() {
    this.otevreno = true;
    this.panel.hidden = false;
    const chci = this.priOtevreni;
    this.priOtevreni = null;
    this.nastav(chci?.id || (this.planeta === 'zeme' ? 'mesic' : this.planeta), chci || {});
  }

  zavri() {
    this.otevreno = false;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    this.nastav('zeme');
  }

  // zoom = kam se glóbus tělesa přiblíží (při přistání z vesmíru celé těleso), jinak nejvýš 2,2.
  nastav(planeta, { zoom = null } = {}) {
    const predtim = this.planeta;
    this.planeta = planeta;
    if (planeta === 'zeme') {
      if (predtim !== 'zeme') this.api.obnov();
    } else {
      if (predtim === 'zeme') this.api.schovej();
      const p = PLANETY[planeta];
      const zdroj = `planeta-${planeta}`;
      if (!this.map.getSource(zdroj)) {
        this.map.addSource(zdroj, {
          type: 'image', url: p.obrazek,
          coordinates: [[-180, 85.0511], [180, 85.0511], [180, -85.0511], [-180, -85.0511]],
        });
      }
      // Měsíc, Mars a Merkur mají po přiblížení i podrobné snímky z NASA Trek (jen online).
      if (TREK[planeta] && !this.map.getSource(`${zdroj}-detail`)) {
        registrujTrek();
        this.map.addSource(`${zdroj}-detail`, { type: 'raster', tiles: [`trek://${planeta}/{z}/{x}/{y}`], tileSize: 256, maxzoom: TREK[planeta].max + 1 });
      }
      for (const id of Object.keys(PLANETY)) {
        const vrstva = `planeta-obraz-${id}`;
        if (id === planeta && !this.map.getLayer(vrstva)) {
          this.map.addLayer({ id: vrstva, type: 'raster', source: `planeta-${id}`, paint: { 'raster-fade-duration': 0 } }, 'planeta-mista-body');
          if (TREK[id]) this.map.addLayer({ id: `planeta-detail-${id}`, type: 'raster', source: `planeta-${id}-detail`, minzoom: 3, paint: { 'raster-fade-duration': 300 } }, 'planeta-mista-body');
        }
        for (const v of [vrstva, `planeta-detail-${id}`]) if (this.map.getLayer(v)) this.map.setLayoutProperty(v, 'visibility', id === planeta ? 'visible' : 'none');
      }
      this.map.getSource('planeta-mista')?.setData(mistaGeojson(planeta));
      for (const l of ['planeta-mista-body', 'planeta-mista-popisky']) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.map.setSky(planeta === 'mars'
        ? { 'sky-color': '#c98b60', 'horizon-color': '#e8b48a', 'fog-color': '#e8b48a', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] }
        : p.obloha || { 'atmosphere-blend': 0 });
      this.map.easeTo({ center: planeta === 'mesic' ? [10, 10] : planeta === 'mars' ? [-60, 5] : [0, 5], zoom: zoom ?? Math.min(this.map.getZoom(), 2.2), pitch: 0, bearing: 0, duration: 1200 });
    }
    this.api.onZmena?.(planeta);
    this.vykresli();
  }

  vykresli() {
    if (!this.otevreno) return;
    const p = PLANETY[this.planeta];
    // Úvod o tělese s 🔊 (zvýrazní čtenou větu); v režimu „Čti mi nahlas“ se přečte sám.
    const uvod = h('p', { class: 'dejiny-text' }, p ? p.uvod : 'Vyber planetu nebo Měsíc a glóbus se promění v jiné vesmírné těleso.', ' ', tlacitkoCti(() => uvod, 'Přečíst'));
    if (p) ctiSam(null, { prvek: uvod, uvod: p.nazev, zpozdeni: 700 });
    const prepinac = h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Planeta' },
      ...[['slunce', '☀️ Slunce'], ['merkur', 'Merkur'], ['venuse', 'Venuše'], ['zeme', '🌍 Země'], ['mesic', 'Měsíc'], ['mars', 'Mars'], ['jupiter', 'Jupiter'], ['saturn', 'Saturn'], ['uran', 'Uran'], ['neptun', 'Neptun']].map(([id, text]) => h('button', {
        type: 'button', role: 'radio', class: 'dejiny-era', 'aria-checked': String(this.planeta === id), onclick: () => this.nastav(id),
      }, text)));
    // Šipky v sbaleném panelu: další a předchozí těleso (bez Země).
    const poradi = ['slunce', 'merkur', 'venuse', 'mesic', 'mars', 'jupiter', 'saturn', 'uran', 'neptun'];
    const kde = poradi.indexOf(this.planeta);
    this.panel.replaceChildren(...[
      hlavaSbalovaci(this.panel,
        h('strong', {}, '🪐 Sluneční soustava'), h('span', {}, p ? `${p.ikona} ${p.nazev}` : 'zpátky na Zemi'),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Předchozí těleso', title: 'Předchozí', disabled: kde <= 0, onclick: () => this.nastav(poradi[kde - 1]) }, '◀'),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Další těleso', title: 'Další', disabled: kde === poradi.length - 1, onclick: () => this.nastav(poradi[kde + 1] || 'merkur') }, '▶'),
        tlacitkoSbalit(this.panel),
        this.api.doVesmiru ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.api.doVesmiru() }, '🚀 Vesmír') : null,
        h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': 'Zavřít a vrátit se na Zemi', onclick: () => this.api.onZavri() }, '🌍 Zpět na Zemi')),
      prepinac,
      uvod,
      this.planeta === 'slunce' ? slunceDnes() : null,
      h('details', { class: 'planeta-detail' }, h('summary', {}, '📏 Jak velká je Sluneční soustava?'),
        h('p', { class: 'dejiny-text' }, 'Kdyby Slunce bylo míč velký 30 cm, Země by byla zrnko pepře (3 mm) 32 metrů daleko. Jupiter by byl kulička velká 3 cm '
          + 'asi 170 metrů od míče a Neptun hrášek (1 cm) skoro kilometr daleko. Světlo ze Slunce letí k Zemi asi 8 minut, k Neptunu přes 4 hodiny.')),
      p ? h('details', { class: 'planeta-detail' }, h('summary', {}, `📋 Fakta – ${p.nazev}`),
        h('dl', { class: 'fakta planeta-fakta' }, ...p.fakta.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))) : null,
      p?.mista.length ? h('div', { class: 'stitky planeta-mista' }, ...p.mista.map((m) => h('button', {
        type: 'button', class: 'stitek', onclick: () => this.ukazMisto(m),
      }, `${m.druh === 'pristani' ? '🚀 ' : ''}${m.n}`))) : null,
      p ? h('p', { class: 'dejiny-zdroj' }, `${p.zdroj}${TREK[this.planeta] ? `; po přiblížení podrobné snímky ${TREK[this.planeta].zdroj}` : ''} – volné dílo.`) : null].filter(Boolean));
  }

  ukazMisto(m) {
    this.api.karta(m, PLANETY[this.planeta]);
    this.map.flyTo({ center: m.bod, offset: posunNaMape(this.map), zoom: TREK[this.planeta] ? 5 : 3.2, pitch: 0, duration: 1500 });
  }

  klik(e) {
    const b = 8;
    const f = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['planeta-mista-popisky', 'planeta-mista-body'] })[0];
    const m = f && PLANETY[this.planeta]?.mista[f.properties.i];
    if (m) this.api.karta(m, PLANETY[this.planeta]);
  }
}
