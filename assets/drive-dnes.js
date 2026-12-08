// Dřív a dnes: stejné místo ze satelitu v roce 2000 a teď (NASA MODIS, denní snímky ve dnech bez mraků).
// Posuvníkem se jeden snímek prolíná do druhého – je vidět, jak vysychají jezera, mizí prales a rostou města.
import { posunNaMape } from './vyrez-mapy.js?v=b107e2dd';
import { h } from './dom.js?v=b107e2dd';
import { ctiSam, tlacitkoCti } from './hlas.js?v=b107e2dd';

const VRSTVA = 'MODIS_Terra_CorrectedReflectance_TrueColor';
const url = (datum) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${VRSTVA}/default/${datum}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
// Dny vybrané podle toho, kde nad místem nebyly mraky (tools: výběr podle podílu bílých bodů na dlaždici).
export const SROVNANI = [
  { id: 'aral', nazev: 'Aralské jezero', bod: [59.6, 45.0], zoom: 6.2, dny: ['2000-09-08', '2024-08-30'],
    text: 'Aralské jezero bývalo čtvrté největší jezero světa. Řeky, které do něj tekly, lidé odvedli na pole s bavlnou – a jezero skoro celé vyschlo. Kde plavaly lodě, je dnes poušť.' },
  { id: 'rondonia', nazev: 'Prales v Brazílii', bod: [-62.8, -10.4], zoom: 6.4, dny: ['2000-07-25', '2024-07-16'],
    text: 'Amazonský prales ve státě Rondônie. Hnědé a světlé pruhy jsou místa, kde lidé prales vykáceli na pastviny a pole – vypadá to jako rybí kost.' },
  { id: 'mead', nazev: 'Jezero Mead v USA', bod: [-114.55, 36.25], zoom: 8.3, dny: ['2000-06-01', '2022-07-04'],
    text: 'Objemem největší přehradní nádrž v USA, na řece Colorado. Po letech sucha v ní bylo v roce 2022 vody jen asi čtvrtina.' },
  { id: 'urmia', nazev: 'Jezero Urmia v Íránu', bod: [45.45, 37.6], zoom: 7.4, dny: ['2000-08-01', '2023-08-22'],
    text: 'Velké slané jezero, které ztratilo většinu vody. Zbytky solanky jsou červené od drobných řas.' },
  { id: 'dubaj', nazev: 'Dubaj', bod: [55.17, 25.1], zoom: 9.3, dny: ['2000-11-01', '2024-11-01'],
    text: 'Z pouště vyrostlo obří město. V moři si lidé navezli písek a postavili umělé ostrovy ve tvaru palmy.' },
];

class DriveDnes {
  constructor({ map, zastavOtaceni, prvniPopisek }) {
    this.map = map;
    this.zastavOtaceni = zastavOtaceni;
    this.prvniPopisek = prvniPopisek;
    this.panel = null;
  }

  odeber() {
    for (const id of ['drive-dnes-0', 'drive-dnes-1']) {
      if (this.map.getLayer(id)) this.map.removeLayer(id);
      if (this.map.getSource(id)) this.map.removeSource(id);
    }
  }

  ukaz(s) {
    this.zastavOtaceni?.();
    this.odeber();
    s.dny.forEach((datum, i) => {
      this.map.addSource(`drive-dnes-${i}`, { type: 'raster', tiles: [url(datum)], tileSize: 256, maxzoom: 9, attribution: 'Snímky: NASA EOSDIS GIBS (MODIS Terra)' });
      this.map.addLayer({ id: `drive-dnes-${i}`, type: 'raster', source: `drive-dnes-${i}`, paint: { 'raster-opacity': i === 0 ? 1 : 0, 'raster-fade-duration': 0 } },
        this.map.getLayer(this.prvniPopisek) ? this.prvniPopisek : undefined);
    });
    const roky = s.dny.map((d) => d.slice(0, 4));
    const stitek = h('strong', { class: 'drive-dnes-rok' }, roky[0]);
    const posuvnik = h('input', { type: 'range', min: 0, max: 100, value: 0, 'aria-label': `Prolnutí: ${roky[0]} až ${roky[1]}` });
    const nastav = (v) => {
      if (this.map.getLayer('drive-dnes-1')) this.map.setPaintProperty('drive-dnes-1', 'raster-opacity', v / 100);
      stitek.textContent = v < 50 ? roky[0] : roky[1];
    };
    posuvnik.addEventListener('input', () => nastav(+posuvnik.value));
    // Přehrát: posuvník sám pojede tam a zpátky.
    const prehraj = () => {
      let v = +posuvnik.value >= 100 ? 100 : 0;
      const cil = v === 100 ? 0 : 100;
      const krok = () => {
        v += cil > v ? 2 : -2;
        posuvnik.value = v;
        nastav(v);
        if ((cil === 100 && v < 100) || (cil === 0 && v > 0)) requestAnimationFrame(krok);
      };
      requestAnimationFrame(krok);
    };
    const text = h('p', { class: 'dejiny-text' }, s.text, ' ', tlacitkoCti(() => text, 'Přečíst'));
    this.panel?.remove();
    this.panel = h('section', { class: 'panel cas-panel drive-dnes-panel', 'aria-label': 'Dřív a dnes' },
      h('div', { class: 'cas-hlava' }, h('div', { class: 'cas-udaje' }, h('strong', {}, '🛰️ Dřív a dnes'), h('span', {}, s.nazev)),
        h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít', onclick: () => this.zavri() }, '×')),
      h('div', { class: 'drive-dnes-ovladani' }, h('span', {}, roky[0]), posuvnik, h('span', {}, roky[1]), stitek),
      h('div', { class: 'stitky' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: prehraj }, '▶ Přehrát'),
        ...SROVNANI.filter((x) => x.id !== s.id).map((x) => h('button', { type: 'button', class: 'stitek', onclick: () => this.ukaz(x) }, x.nazev))),
      text,
      h('p', { class: 'dejiny-zdroj' }, `Snímky NASA (MODIS Terra) z ${s.dny.map((d) => new Date(d).toLocaleDateString('cs-CZ')).join(' a ')} – volné dílo.`));
    document.body.append(this.panel);
    this.map.flyTo({ center: s.bod, offset: posunNaMape(this.map), zoom: s.zoom, pitch: 0, bearing: 0, duration: 2000 });
    ctiSam(null, { prvek: text, uvod: s.nazev, zpozdeni: 900 });
  }

  zavri() {
    this.odeber();
    this.panel?.remove();
    this.panel = null;
  }
}

let instance = null;
export function otevriDriveDnes(api, id = 'aral') {
  instance ||= new DriveDnes(api);
  instance.ukaz(SROVNANI.find((s) => s.id === id) || SROVNANI[0]);
  return instance;
}
export function zavriDriveDnes() {
  instance?.zavri();
}
