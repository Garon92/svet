// Pravěká Země: jak se pohybovaly pevniny a kde žili dinosauři.
// Pobřeží: GPlates Web Service, deskový model Müller et al. 2019 (EarthByte, CC BY 4.0) – data/pravek/<mil. let>.json;
// kambrium, devon a karbon (500–300 mil. let) model Merdith et al. 2021 (EarthByte, CC BY 4.0).
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { posunNaMape } from './vyrez-mapy.js?v=5c6dfae2';
import { h, hlavaSbalovaci, nastavSbaleni, tlacitkoSbalit } from './dom.js?v=5c6dfae2';
import { ctiSam, tlacitkoCti } from './hlas.js?v=5c6dfae2';

// Kde ležela Praha (dnešní Česko) – GPlates Web Service, model Müller a kol. 2019.
export const CESKO_V_PRAVEKU = { 500: [0.33, -53.97], 400: [5.41, -22.06], 300: [27.38, 10.09], 250: [22.87, 17.52], 200: [19.80, 21.21], 150: [14.65, 25.19], 100: [9.11, 33.26], 66: [5.80, 43.73], 0: [14.42, 50.08] };

export const ERY_PRAVEK = [
  {
    ma: 500, nazev: 'Kambrium', obdobi: 'kambrium', model: 'Merdith',
    text: 'Před 500 miliony lety žil skoro všechen život v moři – trilobiti, ramenonožci, houby a první rybky bez čelistí. Na souši ještě nerostly žádné rostliny. Zkamenělé trilobity z té doby najdeš i v Česku, třeba u Skryjí.',
    klima: 'Teplo a hladina moří vysoko – velké kusy pevnin zalévalo mělké moře.',
  },
  {
    ma: 400, nazev: 'Devon', obdobi: 'devon', model: 'Merdith',
    text: 'Doba ryb: v mořích plavaly pancéřnaté ryby a žraloci. Během devonu vyrostly první lesy a na jeho konci vylezli na souš první čtyřnožci. Z devonu jsou vápence Moravského krasu i Koněprus.',
    klima: 'Teplo – území dnešního Česka leželo pod teplým mělkým mořem s korálovými útesy.',
  },
  {
    ma: 300, nazev: 'Karbon', obdobi: 'karbon', model: 'Merdith',
    text: 'Obrovské bažinaté pralesy plavuní a přesliček – z jejich dřeva vzniklo černé uhlí, které se těžilo na Ostravsku i Kladensku. Létaly tu vážky s křídly velkými jako holub.',
    klima: 'U rovníku teplo a vlhko, ale na jižních pevninách ležely obrovské ledovce.',
  },
  {
    ma: 250, nazev: 'Pangea', obdobi: 'konec prvohor', klima: 'Velké horko a sucho – uvnitř Pangey se táhly obrovské pouště a na pólech nebyl žádný led.',
    text: 'Před 250 miliony lety byly skoro všechny pevniny spojené do jednoho obrovského superkontinentu – Pangey. Kolem ní byl jediný oceán. Dinosauři ještě nežili, právě skončilo největší vymírání v dějinách Země.',
  },
  {
    ma: 200, nazev: 'Pangea se trhá', obdobi: 'trias a jura', klima: 'Teplo, ve vnitrozemí sucho, u moře vlhčí. Ledovce na pólech pořád nebyly.',
    text: 'Pangea se začíná trhat a mezi Severní Amerikou a Afrikou se otevírá Atlantský oceán. Žijí první dinosauři – zatím menší rychlí lovci a býložravci s dlouhým krkem.',
  },
  {
    ma: 150, nazev: 'Jura', obdobi: 'jura', klima: 'Teplé a vlhčí než dřív – lesy kapradin, přesliček a jehličnanů rostly daleko na sever i na jih.',
    text: 'Na severu je pevnina Laurasie, na jihu Gondwana. Žijí obří býložravci brachiosaurus a diplodokus, dravý allosaurus a stegosaurus s deskami na zádech. Objevují se první ptáci.',
  },
  {
    ma: 100, nazev: 'Křída', obdobi: 'křída', klima: 'Jedno z nejteplejších období v dějinách Země – i u pólů rostly lesy a hladina moří byla mnohem výš než dnes.',
    text: 'Kontinenty se dál rozjíždějí a Jižní Amerika se odtrhává od Afriky. Moře jsou teplá a velká – i velkou část Česka tehdy zalilo moře. Žije tu burianosaurus, první dinosaurus pojmenovaný podle nálezu z Česka.',
  },
  {
    ma: 66, nazev: 'Konec dinosaurů', obdobi: 'konec křídy', klima: 'Teplo – jenže po dopadu planetky zakryly prach a saze na čas Slunce a na celé Zemi se ochladilo.',
    text: 'Žije tyranosaurus i triceratops. Pak do oblasti dnešního Mexika dopadne obří planetka (kráter Chicxulub) a většina dinosaurů vymře. Přežili jen ti, ze kterých jsou dnešní ptáci.',
  },
  {
    ma: 0, nazev: 'Dnes', obdobi: 'dnes', klima: 'Na pólech leží led. Poslední doba ledová skončila asi před 11 700 lety – tehdy ležel ledovec i nad severní Evropou.',
    text: 'Pevniny jsou tam, kde je známe – a pořád se pomalu posouvají, o pár centimetrů za rok. Zhruba tak rychle, jako ti rostou nehty.',
  },
];

const PRAZDNE = { type: 'FeatureCollection', features: [] };

export class Pravek {
  /** @param {object} api – map, data(soubor), schovej(), obnov(), ikony(fc), onZavri(), karta(p, era), most(ma) → odkaz ven nebo null */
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
    this.zastavPrehravani();
    this.otevreno = false;
    this.panel.hidden = true;
    nastavSbaleni(this.panel, false);
    this.znackaCesko?.remove();
    this.znackaCesko = null;
    this.map.getSource('pravek')?.setData(PRAZDNE);
    this.map.getSource('pravek-dino')?.setData(PRAZDNE);
    this.api.obnov();
  }

  // Přehrát pohyb pevnin (I087): od Pangey po dnešek po krocích, značka Česka se posouvá s pevninami.
  prehraj() {
    if (this.prehravani) {
      this.zastavPrehravani();
      this.vykresli();
      return;
    }
    let i = 0;
    const generace = (this.prehravani = (this.cisloPrehravani || 0) + 1);
    this.cisloPrehravani = generace;
    const krok = async () => {
      if (this.prehravani !== generace || !this.otevreno) return;
      await this.ukaz(ERY_PRAVEK[i].ma, true);
      i += 1;
      if (this.prehravani !== generace) return;
      if (i < ERY_PRAVEK.length) this.casovacPrehravani = setTimeout(krok, 2200);
      else {
        this.prehravani = null;
        this.vykresli();
        this.zprava.textContent = 'Pevniny se posouvají pořád – o pár centimetrů za rok, asi tak rychle, jako ti rostou nehty.';
      }
    };
    krok();
  }

  zastavPrehravani() {
    clearTimeout(this.casovacPrehravani);
    this.prehravani = null;
  }

  async ukaz(ma, zPrehravani = false) {
    if (!zPrehravani) this.zastavPrehravani();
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

  // 📍 Značka „Tady je dnes Česko“ – kde Praha ležela v té době (pevniny se posouvají).
  ukazCesko() {
    const bod = CESKO_V_PRAVEKU[this.era.ma];
    if (!bod) return;
    if (!this.znackaCesko) {
      const el = h('div', { class: 'pravek-cesko', title: 'Tady je dnes Česko' }, h('span', { 'aria-hidden': 'true' }, '📍'), h('strong', {}, 'Česko'));
      this.znackaCesko = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(bod).addTo(this.map);
    } else this.znackaCesko.setLngLat(bod);
  }

  kdeCesko() {
    const bod = CESKO_V_PRAVEKU[this.era.ma];
    if (!bod) return;
    const sirka = Math.abs(Math.round(bod[1]));
    const jih = bod[1] < 0;
    const kde = sirka < 24 ? 'v teplých tropech u rovníku – jako dnes Sahara nebo Karibik' : sirka < 40 ? 'v teplém subtropickém pásu – jako dnes Středomoří'
      : jih ? 'daleko na jižní polokouli v chladnějším pásu' : 'v mírném pásu, kde je dnes';
    this.zprava.textContent = this.era.ma
      ? `Před ${this.era.ma} miliony let leželo území dnešního Česka asi na ${sirka}. rovnoběžce ${jih ? 'jižní' : 'severní'} šířky – ${kde}. Dnes je na 50. rovnoběžce severní šířky.`
      : 'Dnes leží Česko na 50. rovnoběžce severní šířky.';
    this.map.flyTo({ center: bod, offset: posunNaMape(this.map), zoom: Math.max(this.map.getZoom(), 2.6), pitch: 0, bearing: 0, duration: 1400 });
  }

  vykresli() {
    const era = this.era;
    const i = ERY_PRAVEK.indexOf(era);
    this.ukazCesko();
    // Podnebí v té době (I088) – součást textu, ať ho přečte i 🔊.
    this.zprava = h('p', { class: 'dejiny-text' }, era.text, era.klima ? h('span', { class: 'pravek-klima' }, ` 🌡️ Podnebí: ${era.klima}`) : null, ' ', tlacitkoCti(() => this.zprava, 'Přečíst'));
    ctiSam(null, { prvek: () => this.zprava, uvod: era.nazev, zpozdeni: 700 });
    this.panel.replaceChildren(...[
      hlavaSbalovaci(this.panel,
        h('strong', {}, '🦖 Pravěká Země'), h('span', {}, era.ma ? `před ${era.ma} miliony let · ${era.obdobi}` : 'dnes'),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Dřív', title: 'Dřív', disabled: i === 0, onclick: () => this.ukaz(ERY_PRAVEK[i - 1].ma) }, '◀'),
        h('button', { type: 'button', class: 'tlacitko-sipka jen-sbaleny', 'aria-label': 'Později', title: 'Později', disabled: i === ERY_PRAVEK.length - 1, onclick: () => this.ukaz(ERY_PRAVEK[i + 1].ma) }, '▶'),
        tlacitkoSbalit(this.panel),
        h('button', { type: 'button', class: 'zavrit rezim-zpet', 'aria-label': 'Zavřít pravěkou Zemi a vrátit se do dneška', onclick: () => this.api.onZavri() }, '🌍 Zpět do dneška')),
      h('div', { class: 'dejiny-ery', role: 'radiogroup', 'aria-label': 'Doba' }, ...ERY_PRAVEK.map((e) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(e === era), class: 'dejiny-era', onclick: () => this.ukaz(e.ma),
      }, e.ma ? `${e.ma} mil. let` : 'dnes', e.ma ? h('small', { class: 'era-obdobi' }, e.obdobi) : null))),
      this.zprava,
      // U kambria (trilobiti) jeden odkaz ven z app.js – mimo text, ať ho 🔊 nečte a „Kde bylo Česko?“ nepřepíše; při přehrávání ne.
      era.ma === 500 && !this.prehravani ? this.api.most?.(era.ma) : null,
      this.dino.length ? h('div', { class: 'stitky planeta-mista' }, ...this.dino.map((f) => h('button', {
        type: 'button', class: 'stitek', onclick: () => {
          this.api.karta(f.properties, era);
          this.map.flyTo({ center: f.geometry.coordinates, offset: posunNaMape(this.map), zoom: Math.max(this.map.getZoom(), 2.4), duration: 1400 });
        },
      }, f.properties.ikona === '☄️' ? `${f.properties.ikona} ` : h('img', {
        class: 'dino-ikonka', src: `data/dino/${f.properties.did}.png`, alt: '', onerror: (e) => e.currentTarget.replaceWith(`${f.properties.ikona} `),
      }), f.properties.n))) : null,
      h('div', { class: 'dejiny-ovladani' },
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === 0, onclick: () => this.ukaz(ERY_PRAVEK[i - 1].ma) }, '◀ Dřív'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.kdeCesko() }, '📍 Kde bylo Česko?'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni pravek-prehrat', 'aria-pressed': String(!!this.prehravani), onclick: () => this.prehraj() },
          this.prehravani ? '⏸ Zastavit' : '▶ Přehrát pohyb pevnin'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', disabled: i === ERY_PRAVEK.length - 1, onclick: () => this.ukaz(ERY_PRAVEK[i + 1].ma) }, 'Později ▶')),
      h('p', { class: 'dejiny-zdroj' }, `Pevniny: GPlates, model ${era.model === 'Merdith' ? 'Merdith a kol. 2021' : 'Müller a kol. 2019'} (EarthByte, CC BY 4.0) – podle toho, co dnes víme o pohybu zemských desek.`)].filter(Boolean));
  }

  // Dinosaurus z hledání nebo z kvízu: přiletět k jeho nalezišti v té době a ukázat kartičku.
  ukazDino(nazev) {
    const f = this.dino.find((x) => x.properties.n === nazev);
    if (!f) return;
    this.api.karta(f.properties, this.era);
    this.map.flyTo({ center: f.geometry.coordinates, offset: posunNaMape(this.map), zoom: Math.max(this.map.getZoom(), 2.4), pitch: 0, bearing: 0, duration: 1400 });
  }

  klik(e) {
    const b = 10;
    const f = this.map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: ['pravek-dino-ikony'] })[0];
    if (!f) return;
    // Nová MapLibre vrací pole (dnešní poloha) rovnou jako pole, starší jako text JSON.
    const dnes = typeof f.properties.dnes === 'string' ? JSON.parse(f.properties.dnes) : f.properties.dnes;
    this.api.karta({ ...f.properties, dnes }, this.era);
  }
}
