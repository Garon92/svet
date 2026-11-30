// Pravěká Země: jak se pohybovaly pevniny a kde žili dinosauři.
// Pobřeží: GPlates Web Service, deskový model Müller et al. 2019 (EarthByte, CC BY 4.0) – data/pravek/<mil. let>.json.
import { h } from './dom.js?v=25dda10d';

export const ERY_PRAVEK = [
  {
    ma: 250, nazev: 'Pangea', obdobi: 'konec prvohor',
    text: 'Před 250 miliony lety byly skoro všechny pevniny spojené do jednoho obrovského superkontinentu – Pangey. Kolem ní byl jediný oceán. Dinosauři ještě nežili, právě skončilo největší vymírání v dějinách Země.',
  },
  {
    ma: 200, nazev: 'Pangea se trhá', obdobi: 'trias a jura',
    text: 'Pangea se začíná trhat a mezi Severní Amerikou a Afrikou se otevírá Atlantský oceán. Žijí první dinosauři – zatím menší rychlí lovci a býložravci s dlouhým krkem.',
  },
  {
    ma: 150, nazev: 'Jura', obdobi: 'jura',
    text: 'Na severu je pevnina Laurasie, na jihu Gondwana. Žijí obří býložravci brachiosaurus a diplodokus, dravý allosaurus a stegosaurus s deskami na zádech. Objevují se první ptáci.',
  },
  {
    ma: 100, nazev: 'Křída', obdobi: 'křída',
    text: 'Kontinenty se dál rozjíždějí a Jižní Amerika se odtrhává od Afriky. Moře jsou teplá a velká – i velkou část Česka tehdy zalilo moře. Žije tu burianosaurus, jediný dinosaurus pojmenovaný podle nálezu z Česka.',
  },
  {
    ma: 66, nazev: 'Konec dinosaurů', obdobi: 'konec křídy',
    text: 'Žije tyranosaurus i triceratops. Pak do oblasti dnešního Mexika dopadne obří planetka (kráter Chicxulub) a většina dinosaurů vymře. Přežili jen ti, ze kterých jsou dnešní ptáci.',
  },
  {
    ma: 0, nazev: 'Dnes', obdobi: 'dnes',
    text: 'Pevniny jsou tam, kde je známe – a pořád se pomalu posouvají, o pár centimetrů za rok. Zhruba tak rychle, jako ti rostou nehty.',
  },
];

const PRAZDNE = { type: 'FeatureCollection', features: [] };

export class Pravek {
  /** @param {object} api – map, data(soubor), schovej(), obnov(), ikony(fc), onZavri(), karta(p, era) */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = document.getElementById('pravek-panel');
    this.otevreno = false;
    this.era = ERY_PRAVEK[0];
  }

  async otevri(ma = 250) {
    if (!this.otevreno) {
      this.otevreno = true;
      this.panel.hidden = false;
      this.api.schovej();
      this.map.easeTo({ center: [10, 10], zoom: Math.min(this.map.getZoom(), 1.6), pitch: 0, bearing: 0, duration: 1200 });
    }
    return this.ukaz(ma);
  }

  zavri() {
    if (!this.otevreno) return;
    this.otevreno = false;
    this.panel.hidden = true;
    this.map.getSource('pravek')?.setData(PRAZDNE);
    this.map.getSource('pravek-dino')?.setData(PRAZDNE);
    this.api.obnov();
  }

  async ukaz(ma) {
    const era = ERY_PRAVEK.find((e) => e.ma === ma) || ERY_PRAVEK[0];
    this.era = era;
    this.api.onEra?.(era.ma);
    this.dino = [];
    this.vykresli();
    try {
      const [zeme, dino] = await Promise.all([this.api.data(`pravek/${era.ma}.json`), this.api.data('dinosauri.json')]);
      if (this.era !== era || !this.otevreno) return;
      this.api.ikony(dino);
      this.dino = dino.features.filter((f) => f.properties.era === era.ma).map((f) => ({
        type: 'Feature', properties: { ...f.properties, dnes: f.geometry.coordinates }, geometry: { type: 'Point', coordinates: f.properties.paleo },
      }));
      this.map.getSource('pravek')?.setData(zeme);
      this.map.getSource('pravek-dino')?.setData({ type: 'FeatureCollection', features: this.dino });
      this.vykresli();
    } catch {
      this.zprava.textContent = 'Pravěkou mapu se nepodařilo načíst – zkontroluj připojení k internetu.';
    }
  }

  vykresli() {
    const era = this.era;
    const i = ERY_PRAVEK.indexOf(era);
    this.zprava = h('p', { class: 'dejiny-text' }, era.text);
    this.panel.replaceChildren(...[
      h('div', { class: 'cas-hlava' },
        h('strong', {}, '🦖 Pravěká Země'), h('span', {}, era.ma ? `před ${era.ma} miliony let · ${era.obdobi}` : 'dnes'),
        h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít pravěkou Zemi', onclick: () => this.api.onZavri() }, '×')),
      h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Doba' }, ...ERY_PRAVEK.map((e) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(e === era), class: 'dejiny-era', onclick: () => this.ukaz(e.ma),
      }, e.ma ? `${e.ma} mil. let` : 'dnes'))),
      this.zprava,
      this.dino.length ? h('div', { class: 'stitky planeta-mista' }, ...this.dino.map((f) => h('button', {
        type: 'button', class: 'stitek', onclick: () => {
          this.map.flyTo({ center: f.geometry.coordinates, zoom: Math.max(this.map.getZoom(), 2.4), duration: 1400 });
          this.api.karta(f.properties, era);
        },
      }, `${f.properties.ikona} ${f.properties.n}`))) : null,
      h('div', { class: 'dejiny-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === 0, onclick: () => this.ukaz(ERY_PRAVEK[i - 1].ma) }, '◀ Dřív'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === ERY_PRAVEK.length - 1, onclick: () => this.ukaz(ERY_PRAVEK[i + 1].ma) }, 'Později ▶')),
      h('p', { class: 'dejiny-zdroj' }, 'Pevniny: GPlates, model Müller a kol. 2019 (EarthByte, CC BY 4.0) – podle toho, co dnes víme o pohybu zemských desek.')].filter(Boolean));
  }

  klik(e) {
    const b = 10;
    const f = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['pravek-dino-ikony'] })[0];
    if (f) this.api.karta({ ...f.properties, dnes: JSON.parse(f.properties.dnes) }, this.era);
  }
}
