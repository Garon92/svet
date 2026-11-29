// Měsíc a Mars jako glóbus: povrch (NASA LRO a USGS Viking – volné dílo), fakta a zajímavá místa
// včetně přistání sond. Souřadnice: zeměpisná délka na východ kladná (−180 až 180).
import { h } from './dom.js?v=d03780ad';

export const PLANETY = {
  mesic: {
    nazev: 'Měsíc', ikona: '🌕', obrazek: 'assets/planety/mesic.jpg', zdroj: 'Povrch: NASA, LRO (LROC)',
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
      { n: 'Apollo 15', druh: 'pristani', rok: 1971, bod: [3.63, 26.13], text: 'Astronauti tu poprvé jezdili po Měsíci elektrickým vozítkem.' },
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
    nazev: 'Mars', ikona: '🔴', obrazek: 'assets/planety/mars.jpg', zdroj: 'Povrch: NASA a USGS, sondy Viking',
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
  }

  get aktivni() { return this.planeta !== 'zeme'; }

  otevri() {
    this.otevreno = true;
    this.panel.hidden = false;
    this.nastav(this.planeta === 'zeme' ? 'mesic' : this.planeta);
  }

  zavri() {
    this.otevreno = false;
    this.panel.hidden = true;
    this.nastav('zeme');
  }

  nastav(planeta) {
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
      for (const id of Object.keys(PLANETY)) {
        const vrstva = `planeta-obraz-${id}`;
        if (id === planeta && !this.map.getLayer(vrstva)) {
          this.map.addLayer({ id: vrstva, type: 'raster', source: `planeta-${id}`, paint: { 'raster-fade-duration': 0 } }, 'planeta-mista-body');
        }
        if (this.map.getLayer(vrstva)) this.map.setLayoutProperty(vrstva, 'visibility', id === planeta ? 'visible' : 'none');
      }
      this.map.getSource('planeta-mista')?.setData(mistaGeojson(planeta));
      for (const l of ['planeta-mista-body', 'planeta-mista-popisky']) this.map.setLayoutProperty(l, 'visibility', 'visible');
      this.map.setSky(planeta === 'mars'
        ? { 'sky-color': '#c98b60', 'horizon-color': '#e8b48a', 'fog-color': '#e8b48a', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 3, 0] }
        : { 'atmosphere-blend': 0 });
      this.map.easeTo({ center: planeta === 'mesic' ? [10, 10] : [-60, 5], zoom: Math.min(this.map.getZoom(), 2.2), pitch: 0, bearing: 0, duration: 1200 });
    }
    this.vykresli();
  }

  vykresli() {
    if (!this.otevreno) return;
    const p = PLANETY[this.planeta];
    const prepinac = h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Planeta' },
      ...[['zeme', '🌍 Země'], ['mesic', '🌕 Měsíc'], ['mars', '🔴 Mars']].map(([id, text]) => h('button', {
        type: 'button', role: 'radio', class: 'dejiny-era', 'aria-checked': String(this.planeta === id), onclick: () => this.nastav(id),
      }, text)));
    this.panel.replaceChildren(
      h('div', { class: 'cas-hlava' },
        h('strong', {}, '🪐 Měsíc a Mars'), h('span', {}, p ? `${p.ikona} ${p.nazev}` : 'zpátky na Zemi'),
        h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít a vrátit se na Zemi', onclick: () => this.api.onZavri() }, '×')),
      prepinac,
      p ? h('p', { class: 'dejiny-text' }, p.uvod) : h('p', { class: 'dejiny-text' }, 'Vyber Měsíc nebo Mars a glóbus se promění v jiné vesmírné těleso.'),
      p ? h('details', { class: 'planeta-detail' }, h('summary', {}, `📋 Fakta – ${p.nazev}`),
        h('dl', { class: 'fakta planeta-fakta' }, ...p.fakta.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))) : null,
      p ? h('div', { class: 'stitky planeta-mista' }, ...p.mista.map((m) => h('button', {
        type: 'button', class: 'stitek', onclick: () => this.ukazMisto(m),
      }, `${m.druh === 'pristani' ? '🚀 ' : ''}${m.n}`))) : null,
      p ? h('p', { class: 'dejiny-zdroj' }, `${p.zdroj} – volné dílo.`) : null);
  }

  ukazMisto(m) {
    this.map.flyTo({ center: m.bod, zoom: 3.2, pitch: 0, duration: 1500 });
    this.api.karta(m, PLANETY[this.planeta]);
  }

  klik(e) {
    const b = 8;
    const f = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['planeta-mista-popisky', 'planeta-mista-body'] })[0];
    const m = f && PLANETY[this.planeta]?.mista[f.properties.i];
    if (m) this.api.karta(m, PLANETY[this.planeta]);
  }
}
