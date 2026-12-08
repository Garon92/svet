// Hra na cestovatele: z Prahy do Tokia, New Yorku nebo Kapského Města vlakem, autobusem, lodí a letadlem.
// Letadlo je rychlé, ale drahé, vlak a loď levnější, ale pomalé – kdo se vejde do rozpočtu, vyhrál.
// Ceny a doby jsou zaokrouhlené a jen přibližné (aby šly porovnat), trasy podle skutečných spojení.
import { posunNaMape } from './vyrez-mapy.js?v=8dbf15f4';
import { h } from './dom.js?v=8dbf15f4';
import { mluv } from './hlas.js?v=8dbf15f4';
import { oslava, zvuk } from './efekty.js?v=8dbf15f4';
import { oblouk } from './mereni.js?v=8dbf15f4';

export const MESTA = {
  PRG: ['Praha', 14.42, 50.09], VIE: ['Vídeň', 16.37, 48.21], BER: ['Berlín', 13.4, 52.52], MUN: ['Mnichov', 11.58, 48.14], PAR: ['Paříž', 2.35, 48.86],
  LON: ['Londýn', -0.13, 51.51], AMS: ['Amsterdam', 4.9, 52.37], WAW: ['Varšava', 21.01, 52.23], MOS: ['Moskva', 37.62, 55.75], IST: ['Istanbul', 28.98, 41.01],
  ROM: ['Řím', 12.5, 41.9], MAR: ['Marseille', 5.37, 43.3], LIS: ['Lisabon', -9.14, 38.72], CAI: ['Káhira', 31.24, 30.04], DXB: ['Dubaj', 55.27, 25.2],
  DEL: ['Dillí', 77.21, 28.61], PEK: ['Peking', 116.4, 39.9], SHA: ['Šanghaj', 121.47, 31.23], TYO: ['Tokio', 139.69, 35.69], SIN: ['Singapur', 103.82, 1.35],
  SYD: ['Sydney', 151.21, -33.87], NYC: ['New York', -74, 40.71], RIO: ['Rio de Janeiro', -43.2, -22.9], CPT: ['Kapské Město', 18.42, -33.92],
  NBO: ['Nairobi', 36.82, -1.29], VLA: ['Vladivostok', 131.9, 43.12], REK: ['Reykjavík', -21.9, 64.15], BKK: ['Bangkok', 100.5, 13.75], LAX: ['Los Angeles', -118.24, 34.05],
};
export const DOPRAVA = {
  vlak: { ikona: '🚆', nazev: 'Vlakem', barva: '#5be37d' }, bus: { ikona: '🚌', nazev: 'Autobusem', barva: '#ffd54a' },
  lod: { ikona: '🚢', nazev: 'Lodí', barva: '#4fb3ff' }, letadlo: { ikona: '✈️', nazev: 'Letadlem', barva: '#ffffff' },
};
// [odkud, kam, doprava, cena v Kč, hodin, zajímavost]
export const SPOJENI = [
  ['PRG', 'VIE', 'vlak', 600, 4], ['PRG', 'VIE', 'bus', 350, 4.5], ['PRG', 'BER', 'vlak', 700, 4.5], ['PRG', 'MUN', 'vlak', 900, 5.5], ['PRG', 'WAW', 'vlak', 1000, 8],
  ['PRG', 'LON', 'letadlo', 3000, 2], ['PRG', 'PAR', 'letadlo', 3000, 2], ['PRG', 'IST', 'letadlo', 4000, 2.5], ['PRG', 'DXB', 'letadlo', 9000, 6], ['PRG', 'NYC', 'letadlo', 14000, 10.5],
  ['VIE', 'ROM', 'vlak', 1800, 13, 'Noční vlak – lehneš si do lůžka ve Vídni a ráno vystoupíš v Římě.'], ['VIE', 'IST', 'bus', 1500, 24],
  ['MUN', 'PAR', 'vlak', 2500, 6], ['BER', 'AMS', 'vlak', 1500, 6], ['BER', 'WAW', 'vlak', 1000, 6], ['WAW', 'MOS', 'vlak', 3500, 18],
  ['PAR', 'LON', 'vlak', 2500, 2.5, 'Eurostar jede 20 minut tunelem pod mořem – pod průlivem La Manche.'], ['PAR', 'MAR', 'vlak', 1800, 3.5], ['PAR', 'AMS', 'vlak', 1500, 3.5],
  ['MOS', 'PEK', 'vlak', 16000, 144, 'Transmongolská železnice: 6 dní vlakem přes Sibiř, poušť Gobi a Mongolsko.'],
  ['MOS', 'VLA', 'vlak', 14000, 160, 'Transsibiřská magistrála – nejdelší železnice světa, 9 288 km a 7 časových pásem.'],
  ['PEK', 'SHA', 'vlak', 1800, 5, 'Rychlovlak jede až 350 km/h.'], ['VLA', 'PEK', 'vlak', 6000, 48], ['BKK', 'SIN', 'vlak', 3000, 40, 'Vlakem přes celou Malajsii, kolem pralesů a plantáží.'],
  ['SHA', 'TYO', 'lod', 5000, 48, 'Trajekt pluje dva dny přes Východočínské moře do Ósaky, odtud do Tokia jede rychlovlak.'], ['VLA', 'TYO', 'lod', 6000, 40],
  ['LON', 'NYC', 'lod', 30000, 168, 'Zaoceánská loď pluje přes Atlantik celý týden – jako lidé před sto lety.'], ['LIS', 'RIO', 'lod', 26000, 260],
  ['SIN', 'SYD', 'lod', 22000, 300], ['CPT', 'RIO', 'lod', 25000, 250],
  ['LON', 'NYC', 'letadlo', 12000, 8], ['PAR', 'NYC', 'letadlo', 12000, 8.5], ['LIS', 'NYC', 'letadlo', 12000, 8], ['DXB', 'DEL', 'letadlo', 5000, 3.5],
  ['DXB', 'BKK', 'letadlo', 8000, 6], ['DXB', 'SIN', 'letadlo', 9000, 7.5], ['DXB', 'SYD', 'letadlo', 20000, 14], ['DXB', 'NBO', 'letadlo', 7000, 5],
  ['DXB', 'CPT', 'letadlo', 12000, 9.5], ['DEL', 'PEK', 'letadlo', 9000, 6], ['DEL', 'BKK', 'letadlo', 5000, 4], ['BKK', 'SIN', 'letadlo', 2500, 2.5],
  ['SIN', 'SYD', 'letadlo', 9000, 8], ['SIN', 'TYO', 'letadlo', 9000, 7], ['PEK', 'TYO', 'letadlo', 6000, 3.5], ['SHA', 'TYO', 'letadlo', 5000, 3],
  ['NYC', 'LAX', 'letadlo', 6000, 6], ['LAX', 'TYO', 'letadlo', 15000, 11.5], ['LAX', 'SYD', 'letadlo', 20000, 15], ['NYC', 'RIO', 'letadlo', 14000, 10],
  ['LIS', 'RIO', 'letadlo', 15000, 10], ['CAI', 'NBO', 'letadlo', 8000, 5], ['NBO', 'CPT', 'letadlo', 7000, 4.5], ['IST', 'CAI', 'letadlo', 5000, 2.5],
  ['IST', 'DXB', 'letadlo', 6000, 4.5], ['ROM', 'CAI', 'letadlo', 5000, 3.5], ['LON', 'REK', 'letadlo', 5000, 3], ['REK', 'NYC', 'letadlo', 9000, 6],
  ['MOS', 'PEK', 'letadlo', 9000, 7.5], ['IST', 'DEL', 'letadlo', 9000, 6.5], ['LON', 'DXB', 'letadlo', 9000, 7], ['PAR', 'CAI', 'letadlo', 7000, 4.5],
  ['MAR', 'ROM', 'vlak', 1500, 9], ['LIS', 'PAR', 'letadlo', 3000, 2.5],
];
const CILE = ['TYO', 'NYC', 'CAI', 'SYD', 'RIO', 'CPT', 'PEK', 'DEL', 'REK', 'BKK'];

// Sousedé města: spojení platí oběma směry.
function spojeniZ(mesto) {
  return SPOJENI.filter(([a, b]) => a === mesto || b === mesto).map(([a, b, druh, cena, hodin, fakt]) => ({ z: mesto, do: a === mesto ? b : a, druh, cena, hodin, fakt }));
}
// Nejlevnější cesta (Dijkstra podle ceny) – podle ní se počítá rozpočet.
export function nejlevnejsi(z, cil) {
  const cena = { [z]: 0 };
  const hotovo = new Set();
  while (true) {
    const ted = Object.keys(cena).filter((m) => !hotovo.has(m)).sort((a, b) => cena[a] - cena[b])[0];
    if (!ted) return Infinity;
    if (ted === cil) return cena[ted];
    hotovo.add(ted);
    for (const s of spojeniZ(ted)) if (!hotovo.has(s.do) && (cena[s.do] == null || cena[ted] + s.cena < cena[s.do])) cena[s.do] = cena[ted] + s.cena;
  }
}
const kc = (n) => `${new Intl.NumberFormat('cs-CZ').format(n)} Kč`;
function doba(hodin) {
  const dny = Math.floor(hodin / 24);
  const hod = Math.round(hodin % 24);
  return [dny ? `${dny} ${dny === 1 ? 'den' : dny < 5 ? 'dny' : 'dní'}` : '', hod || !dny ? `${hod} h` : ''].filter(Boolean).join(' ');
}

class Cestovatel {
  /** api: { map, zastavOtaceni(), onKonec(hvezdy) } */
  constructor(api) {
    this.api = api;
    this.map = api.map;
    this.panel = null;
  }

  start(cil = null) {
    this.api.zastavOtaceni?.();
    this.cil = cil && MESTA[cil] ? cil : CILE[Math.floor(Math.random() * CILE.length)];
    this.minimum = nejlevnejsi('PRG', this.cil);
    this.rozpocet = Math.ceil((this.minimum * 1.35) / 1000) * 1000;
    this.penize = this.rozpocet;
    this.hodin = 0;
    this.ted = 'PRG';
    this.cesta = [];
    this.zprava = 'Vyber, čím pojedeš dál. Porovnej cenu i čas: letadlo je nejrychlejší, vlak bývá levnější, loď je pomalá.';
    this.pridejVrstvu();
    this.nakresli();
    mluv(`Cestuješ z Prahy do města ${MESTA[this.cil][0]}. Máš ${kc(this.rozpocet)}.`);
    this.vykresli();
    this.map.flyTo({ center: MESTA.PRG.slice(1), offset: posunNaMape(this.map), zoom: 3.2, pitch: 0, bearing: 0, duration: 1400 });
  }

  pridejVrstvu() {
    if (this.map.getSource('cestovatel')) return;
    this.map.addSource('cestovatel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    this.map.addLayer({
      id: 'cestovatel-trasa', type: 'line', source: 'cestovatel', filter: ['==', ['geometry-type'], 'LineString'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'barva'], 'line-width': 3.5, 'line-dasharray': ['case', ['==', ['get', 'druh'], 'letadlo'], ['literal', [2, 1.5]], ['literal', [1, 0]]] },
    });
    this.map.addLayer({
      id: 'cestovatel-mesta', type: 'circle', source: 'cestovatel', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': ['case', ['get', 'ted'], 8, ['get', 'cil'], 8, 5], 'circle-color': ['case', ['get', 'cil'], '#ff5d5d', ['get', 'ted'], '#ffd54a', '#ffffff'], 'circle-stroke-color': '#222', 'circle-stroke-width': 1.5 },
    });
  }

  nakresli() {
    const cary = this.cesta.map((s) => ({
      type: 'Feature', properties: { barva: DOPRAVA[s.druh].barva, druh: s.druh },
      geometry: { type: 'LineString', coordinates: oblouk(MESTA[s.z].slice(1), MESTA[s.do].slice(1)) },
    }));
    const navstivene = new Set(['PRG', ...this.cesta.map((s) => s.do)]);
    const body = [...navstivene, this.cil].map((id) => ({ type: 'Feature', properties: { ted: id === this.ted, cil: id === this.cil }, geometry: { type: 'Point', coordinates: MESTA[id].slice(1) } }));
    this.map.getSource('cestovatel')?.setData({ type: 'FeatureCollection', features: [...cary, ...body] });
  }

  vykresli() {
    const moznosti = spojeniZ(this.ted).sort((a, b) => a.cena - b.cena);
    const pruh = Math.max(0, Math.min(100, (this.penize / this.rozpocet) * 100));
    this.panel?.remove();
    this.panel = h('section', { class: 'panel info kviz cestovatel-panel', 'aria-label': 'Hra na cestovatele' },
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Ukončit hru', onclick: () => this.ukonci() }, '×'),
      h('p', { class: 'nadtitul' }, '🧳 Hra na cestovatele'),
      h('h2', {}, `Z Prahy do: ${MESTA[this.cil][0]}`),
      h('div', { class: 'cestovatel-stav' },
        h('span', {}, `💰 ${kc(this.penize)}`), h('span', {}, `⏱ ${doba(this.hodin)}`), h('span', {}, `📍 ${MESTA[this.ted][0]}`)),
      h('div', { class: 'cestovatel-penize', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': this.rozpocet, 'aria-valuenow': this.penize, 'aria-label': 'Zbývající peníze' },
        h('span', { style: `width:${pruh}%` })),
      h('p', { class: 'kviz-zprava', 'aria-live': 'polite' }, this.zprava),
      h('div', { class: 'cestovatel-moznosti' }, ...moznosti.map((s) => h('button', {
        type: 'button', class: 'cestovatel-moznost', disabled: s.cena > this.penize, onclick: () => this.jed(s),
      }, h('span', { class: 'cestovatel-ikona', 'aria-hidden': 'true' }, DOPRAVA[s.druh].ikona),
      h('span', {}, h('strong', {}, `${DOPRAVA[s.druh].nazev} do: ${MESTA[s.do][0]}`), h('small', {}, `${kc(s.cena)} · ${doba(s.hodin)}${s.do === this.cil ? ' · 🎯 cíl!' : ''}`))))),
      this.cesta.length ? h('div', { class: 'kviz-tlacitka' }, h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.zpet() }, '↩ Vrátit poslední cestu')) : null);
    document.body.append(this.panel);
  }

  jed(s) {
    this.cesta.push(s);
    this.penize -= s.cena;
    this.hodin += s.hodin;
    this.ted = s.do;
    zvuk('ok');
    this.zprava = `${DOPRAVA[s.druh].ikona} ${DOPRAVA[s.druh].nazev} z města ${MESTA[s.z][0]} do města ${MESTA[s.do][0]}.${s.fakt ? ` ${s.fakt}` : ''}`;
    if (s.fakt) mluv(s.fakt);
    this.nakresli();
    if (this.ted === this.cil) this.konec();
    else {
      if (!spojeniZ(this.ted).some((x) => x.cena <= this.penize)) {
        this.zprava += ' 😬 Došly ti peníze – odsud už se dál nedostaneš. Vrať poslední cestu nebo začni znovu.';
        zvuk('chyba');
      }
      this.vykresli();
    }
    this.ukazMesto();
  }

  ukazMesto() {
    this.map.flyTo({ center: MESTA[this.ted].slice(1), offset: posunNaMape(this.map), zoom: Math.min(this.map.getZoom(), 3.4), duration: 1600 });
  }

  zpet() {
    const s = this.cesta.pop();
    if (!s) return;
    this.penize += s.cena;
    this.hodin -= s.hodin;
    this.ted = s.z;
    this.zprava = `Vrátil ses do města ${MESTA[s.z][0]}.`;
    this.nakresli();
    this.vykresli();
    this.ukazMesto();
  }

  konec() {
    const utraceno = this.rozpocet - this.penize;
    const hvezdy = utraceno <= this.minimum * 1.05 ? 3 : utraceno <= this.minimum * 1.2 ? 2 : 1;
    if (hvezdy === 3) oslava();
    const text = `Jsi v cíli! Cesta trvala ${doba(this.hodin)} a stála ${kc(utraceno)}.`;
    mluv(text);
    this.api.onKonec?.(hvezdy);
    this.panel?.remove();
    this.panel = h('section', { class: 'panel info kviz cestovatel-panel', 'aria-label': 'Hra na cestovatele' },
      h('button', { type: 'button', class: 'zavrit', 'aria-label': 'Zavřít', onclick: () => this.ukonci() }, '×'),
      h('p', { class: 'nadtitul' }, '🧳 Hra na cestovatele'),
      h('h2', {}, `🎯 ${MESTA[this.cil][0]}!`),
      h('p', { class: 'kviz-hvezdy', 'aria-label': `${hvezdy} ze 3 hvězd` }, '★'.repeat(hvezdy) + '☆'.repeat(3 - hvezdy)),
      h('p', {}, text, ` Zbylo ti ${kc(this.penize)}.`),
      h('p', { class: 'poznamka' }, `Nejlevnější cesta by stála ${kc(this.minimum)}.`),
      h('ol', { class: 'cestovatel-cesta' }, ...this.cesta.map((s) => h('li', {}, `${DOPRAVA[s.druh].ikona} ${MESTA[s.z][0]} → ${MESTA[s.do][0]} (${kc(s.cena)}, ${doba(s.hodin)})`))),
      h('div', { class: 'kviz-tlacitka' },
        h('button', { type: 'button', class: 'tlacitko-start', onclick: () => this.start() }, 'Nová cesta'),
        h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => this.start(this.cil) }, 'Znovu stejná')));
    document.body.append(this.panel);
  }

  ukonci() {
    this.panel?.remove();
    this.panel = null;
    this.map.getSource('cestovatel')?.setData({ type: 'FeatureCollection', features: [] });
  }
}

let instance = null;
export function cestovatel(api) {
  instance ||= new Cestovatel(api);
  instance.api = api;
  return instance;
}
