// Glóbus – atlas světa česky. Hlavní skript stránky.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { vytvorStyl, obloha, PODKLADY, TEMA, DATA } from './styl.js?v=4f248ef2';
import { Fotky, popisFotky } from './fotky.js?v=4f248ef2';
import { Hledani } from './hledani.js?v=4f248ef2';
import { Kviz } from './kviz.js?v=4f248ef2';
import { $, h } from './dom.js?v=4f248ef2';

// Zoom, při kterém glóbus zabere asi tři čtvrtiny menšího rozměru okna.
const zoomCeleZeme = () => Math.max(0.2, Math.min(2.1, Math.log2((Math.min(innerWidth, innerHeight) * 0.37) / 81.5)));
const cislo = new Intl.NumberFormat('cs-CZ');
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

const KONTINENT = {
  evropa: 'Evropa', asie: 'Asie', afrika: 'Afrika', severni_amerika: 'Severní Amerika',
  jizni_amerika: 'Jižní Amerika', oceanie: 'Austrálie a Oceánie', antarktida: 'Antarktida',
};
const OBLASTI = {
  '01_Evropa': { nazev: 'Evropa', koho: 'Evropu', center: [18, 52], zoom: 2.9 },
  '02_Afrika': { nazev: 'Afrika', koho: 'Afriku', center: [20, 2], zoom: 2.4 },
  '03_Asie': { nazev: 'Asie', koho: 'Asii', center: [92, 38], zoom: 2.1 },
  '04_Severni_Amerika': { nazev: 'Severní Amerika', koho: 'Severní Ameriku', center: [-98, 45], zoom: 2.2 },
  '05_Jizni_Amerika': { nazev: 'Jižní Amerika', koho: 'Jižní Ameriku', center: [-60, -20], zoom: 2.4 },
  '06_Australie_a_Oceanie': { nazev: 'Austrálie a Oceánie', koho: 'Austrálii a Oceánii', center: [160, -18], zoom: 2.2 },
  '07_Cely_svet': { nazev: 'Celý svět', koho: 'celou Zemi', center: [15, 20], zoom: 1.4 },
};
const DRUH_MISTA = {
  hl: 'Hlavní město', hl2: 'Hlavní město (druhé sídlo)', reg: 'Správní centrum', mesto: 'Velkoměsto',
  more: 'Moře, záliv nebo průliv', ocean: 'Oceán', pohori: 'Pohoří', vrchol: 'Hora', jezero: 'Jezero',
  reka: 'Řeka', poust: 'Poušť', krajina: 'Krajina', ostrov: 'Ostrov', poloostrov: 'Poloostrov', mys: 'Mys',
  vodopad: 'Vodopád', pol: 'Pól', proluka: 'Proláklina', svetadil: 'Světadíl',
};

// Vrstvy v panelu. `vrstvy` = id vrstev ve stylu, `sluzba` = fotky z internetu, `akce` = něco jiného.
const VRSTVY = [
  {
    skupina: 'Názvy a hranice', polozky: [
      { id: 'staty', nazev: 'Státy', vrstvy: ['staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4'], zap: true },
      { id: 'hlavni', nazev: 'Hlavní města', vrstvy: ['hlavni-body', 'hlavni-popisky', 'hlavni2-body', 'hlavni2-popisky'], zap: true },
      { id: 'mesta', nazev: 'Další velkoměsta', vrstvy: ['mesta-body', 'mesta-popisky'], zap: false },
      { id: 'hranice', nazev: 'Hranice států', vrstvy: ['hranice'], zap: true },
      { id: 'svetadily', nazev: 'Světadíly barevně', vrstvy: ['svetadily-barvy', 'svetadily-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Příroda', polozky: [
      { id: 'more', nazev: 'Moře a oceány', vrstvy: ['oceany-popisky', 'more-popisky', 'more-popisky-male'], zap: true },
      { id: 'reky', nazev: 'Řeky', vrstvy: ['reky-cary', 'reky-popisky'], zap: false },
      { id: 'jezera', nazev: 'Jezera', vrstvy: ['jezera-plochy', 'jezera-obrys', 'jezera-popisky'], zap: false },
      { id: 'pohori', nazev: 'Pohoří a hory', vrstvy: ['pohori-plochy', 'pohori-popisky', 'vrcholy', 'vrcholy-male'], zap: false },
      { id: 'krajiny', nazev: 'Pouště, nížiny, vodopády', vrstvy: ['krajiny-popisky', 'zajimavosti'], zap: false },
      { id: 'ostrovy', nazev: 'Ostrovy a poloostrovy', vrstvy: ['ostrovy-popisky'], zap: false },
      { id: 'sit', nazev: 'Rovník, obratníky a síť', vrstvy: ['sit-cary', 'sit-hlavni', 'sit-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Fotky a zajímavosti', poznamka: 'Objeví se po přiblížení na město nebo krajinu.', polozky: [
      { id: 'commons', nazev: 'Fotky z Wikimedia Commons', sluzba: 'commons', zap: false },
      { id: 'wiki', nazev: 'Zajímavá místa z Wikipedie', sluzba: 'wiki', zap: false },
      { id: 'inat', nazev: 'Zvířata a rostliny (iNaturalist)', sluzba: 'inat', zap: false },
    ],
  },
  {
    skupina: '3D', polozky: [
      { id: 'teren', nazev: 'Hory ve 3D (terén)', akce: 'teren', zap: false },
    ],
  },
];
const VRSTVA = Object.fromEntries(VRSTVY.flatMap((s) => s.polozky).map((v) => [v.id, v]));

// ---------------------------------------------------------------- uložené nastavení
const ulozene = (() => {
  try { return JSON.parse(localStorage.getItem('globus-nastaveni') || '{}'); } catch { return {}; }
})();
const stav = {
  podklad: PODKLADY[ulozene.podklad] ? ulozene.podklad : 'satelit',
  vrstvy: {}, info: {}, katalog: null, vybrany: null, hover: null, detail: false,
  otaceni: !location.hash.includes('pohled=') && !matchMedia('(prefers-reduced-motion: reduce)').matches,
};
for (const v of Object.values(VRSTVA)) stav.vrstvy[v.id] = v.sluzba || v.akce ? v.zap : (ulozene.vrstvy?.[v.id] ?? v.zap);
let predKvizem = null; // nastavení vrstev před spuštěním kvízu (po kvízu se vrátí)
function uloz() {
  try {
    const zdroj = predKvizem || stav;
    const vrstvy = Object.fromEntries(Object.entries(zdroj.vrstvy).filter(([id]) => VRSTVA[id].vrstvy));
    localStorage.setItem('globus-nastaveni', JSON.stringify({ podklad: zdroj.podklad, vrstvy }));
  } catch { /* soukromé okno apod. */ }
}

// ---------------------------------------------------------------- mapa
let map;
try {
  map = new maplibregl.Map({
    container: 'mapa',
    style: vytvorStyl(),
    center: [15, 28],
    zoom: zoomCeleZeme(),
    hash: 'pohled',
    maxPitch: 75,
    attributionControl: false,
    locale: {
      'NavigationControl.ZoomIn': 'Přiblížit', 'NavigationControl.ZoomOut': 'Oddálit',
      'NavigationControl.ResetBearing': 'Natočit na sever', 'GlobeControl.Enable': 'Zobrazit jako glóbus',
      'GlobeControl.Disable': 'Zobrazit jako plochou mapu', 'AttributionControl.ToggleAttribution': 'Zdroje dat',
      'AttributionControl.MapFeedback': 'Nahlásit chybu v mapě', 'ScaleControl.Meters': 'm', 'ScaleControl.Kilometers': 'km',
      'FullscreenControl.Enter': 'Na celou obrazovku', 'FullscreenControl.Exit': 'Zpět z celé obrazovky',
    },
  });
} catch (e) {
  console.error(e);
  $('#mapa').append(h('div', { class: 'chyba-webgl' },
    h('p', {}, 'Tenhle prohlížeč neumí zobrazit 3D glóbus (chybí WebGL 2).'),
    h('p', {}, 'Zkus aktuální Chrome, Firefox, Safari nebo Edge. Mapy ke stažení fungují i tak – tlačítko vlevo dole.')));
}

if (map) {
  map.addControl(new maplibregl.AttributionControl({
    compact: true,
    customAttribution: 'Data: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, české názvy <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>',
  }), 'bottom-right');
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.addControl(new maplibregl.GlobeControl(), 'bottom-right');
  map.addControl(new maplibregl.FullscreenControl(), 'bottom-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 110 }), 'bottom-left');

  map.on('load', () => {
    // Zdroje dat sbalit do ikonky „i“, ať nepřekrývají tlačítka (hlavně na mobilu).
    document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    pridejIkony();
    nastavPodklad(stav.podklad);
    for (const v of Object.values(VRSTVA)) if (v.vrstvy) nastavVrstvu(v.id, stav.vrstvy[v.id], false);
    nactiDetail();
    otacej();
  });
  map.on('zoomend', nactiDetail);
  map.on('moveend', otacej);
  for (const ev of ['mousedown', 'touchstart', 'wheel', 'keydown']) {
    map.getCanvasContainer().addEventListener(ev, () => zastavOtaceni(), { passive: true });
  }
}

function pridejIkony() {
  const ikona = (kresli, s = 48) => {
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    kresli(g, s);
    return g.getImageData(0, 0, s, s);
  };
  const trojuhelnik = (barva, dolu = false) => ikona((g, s) => {
    g.beginPath();
    if (dolu) { g.moveTo(8, 12); g.lineTo(s - 8, 12); g.lineTo(s / 2, s - 8); } else { g.moveTo(s / 2, 8); g.lineTo(s - 6, s - 10); g.lineTo(6, s - 10); }
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 6;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = barva;
    g.fill();
  });
  map.addImage('ikona-vrchol', trojuhelnik('#8a4b1a'), { pixelRatio: 2 });
  map.addImage('ikona-proluka', trojuhelnik('#2f7d4f', true), { pixelRatio: 2 });
  map.addImage('ikona-vodopad', ikona((g, s) => {
    g.beginPath();
    g.moveTo(s / 2, 5);
    g.bezierCurveTo(s * 0.85, s * 0.45, s * 0.82, s - 6, s / 2, s - 6);
    g.bezierCurveTo(s * 0.18, s - 6, s * 0.15, s * 0.45, s / 2, 5);
    g.lineWidth = 5;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = '#2b8fe0';
    g.fill();
  }), { pixelRatio: 2 });
  map.addImage('ikona-pol', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 8 : 20;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.lineWidth = 4;
    g.strokeStyle = '#1f2937';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fill();
  }), { pixelRatio: 2 });
}

// Podrobnější data se stáhnou až po přiblížení (rychlejší start).
function nactiDetail() {
  if (stav.detail || map.getZoom() < 3.2) return;
  stav.detail = true;
  map.getSource('staty').setData(DATA + 'staty.json');
  map.getSource('reky').setData(DATA + 'reky_vse.json');
  map.getSource('jezera').setData(DATA + 'jezera_vse.json');
}

// ---------------------------------------------------------------- otáčení Země
function otacej() {
  if (!stav.otaceni || !map || map.getZoom() > 3.6) return;
  const c = map.getCenter();
  map.easeTo({ center: [c.lng - 5, c.lat], duration: 2000, easing: (t) => t, essential: false });
}
function zastavOtaceni() {
  if (!stav.otaceni) return;
  stav.otaceni = false;
  map?.stop();
  $('#otacet').setAttribute('aria-pressed', 'false');
}
$('#otacet').addEventListener('click', () => {
  stav.otaceni = !stav.otaceni;
  $('#otacet').setAttribute('aria-pressed', String(stav.otaceni));
  if (stav.otaceni) {
    if (map.getZoom() > 3.6) map.easeTo({ zoom: zoomCeleZeme(), pitch: 0, duration: 1200 });
    else otacej();
  } else map.stop();
});
$('#otacet').setAttribute('aria-pressed', String(stav.otaceni));
$('#domu').addEventListener('click', () => {
  zastavOtaceni();
  map.flyTo({ center: [15, 25], zoom: zoomCeleZeme(), pitch: 0, bearing: 0, duration: 1800 });
});

// ---------------------------------------------------------------- podklady a vrstvy
function nastavPodklad(id, ulozit = true) {
  stav.podklad = id;
  for (const [pid, p] of Object.entries(PODKLADY)) {
    if (p.zdroj) map.setLayoutProperty(`podklad-${pid}`, 'visibility', pid === id ? 'visible' : 'none');
  }
  const pol = id === 'politicka';
  for (const l of ['politicka-staty', 'politicka-jezera', 'politicka-relief']) map.setLayoutProperty(l, 'visibility', pol ? 'visible' : 'none');
  map.setPaintProperty('pozadi', 'background-color', pol ? '#a8d5f2' : '#0b1d33');
  const svetle = PODKLADY[id].tema === 'svetle';
  map.setSky(obloha(svetle));
  for (const [l, prop, tmave, svetlo] of TEMA) if (map.getLayer(l)) map.setPaintProperty(l, prop, svetle ? svetlo : tmave);
  document.body.dataset.tema = svetle ? 'svetle' : 'tmave';
  for (const r of document.querySelectorAll('input[name="podklad"]')) r.checked = r.value === id;
  if (ulozit) uloz();
}

function nastavVrstvu(id, zap, ulozit = true) {
  stav.vrstvy[id] = zap;
  const v = VRSTVA[id];
  if (v.vrstvy) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none');
  if (v.sluzba) fotky.nastav(v.sluzba, zap);
  if (v.akce === 'teren') nastavTeren(zap);
  const cb = document.getElementById(`vrstva-${id}`);
  if (cb) cb.checked = zap;
  if (ulozit) uloz();
}

function nastavTeren(zap) {
  if (zap) {
    map.setTerrain({ source: 'dem', exaggeration: 1.5 });
    zastavOtaceni();
    if (map.getPitch() < 35) map.easeTo({ pitch: 62, duration: 1400 });
    if (map.getZoom() < 5) zobrazStav('Hory ve 3D: přibliž se třeba na Alpy nebo Himálaj a nakloň pohled pravým tlačítkem / dvěma prsty.', 7000);
  } else {
    map.setTerrain(null);
    if (map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 900 });
  }
}

function vykresliPanelVrstev() {
  const nahledy = {
    satelit: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/3/2/4',
    priroda: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/3/2/4.jpeg',
    podrobna: 'https://tile.openstreetmap.org/5/17/10.png',
    noc: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/3/2/4.png',
  };
  const box = $('#podklady');
  for (const [id, p] of Object.entries(PODKLADY)) {
    box.append(h('label', { class: 'podklad' },
      h('input', { type: 'radio', name: 'podklad', value: id, checked: id === stav.podklad, onchange: () => nastavPodklad(id) }),
      h('span', { class: `podklad-nahled podklad-${id}`, style: nahledy[id] ? `background-image:url("${nahledy[id]}")` : null }),
      h('span', { class: 'podklad-text' }, h('strong', {}, p.nazev), h('small', {}, p.popis))));
  }
  const sk = $('#skupiny');
  for (const s of VRSTVY) {
    sk.append(h('section', {},
      h('h3', {}, s.skupina),
      s.poznamka ? h('p', { class: 'poznamka' }, s.poznamka) : null,
      ...s.polozky.map((v) => h('label', { class: 'prepinac' },
        h('input', { type: 'checkbox', id: `vrstva-${v.id}`, checked: stav.vrstvy[v.id], onchange: (e) => nastavVrstvu(v.id, e.target.checked) }),
        h('span', { class: 'prepinac-ui', 'aria-hidden': 'true' }),
        h('span', { class: `prepinac-text ikona-${v.id}` }, v.nazev)))));
  }
}
vykresliPanelVrstev();

const panelVrstev = $('#vrstvy');
const prepinacVrstev = $('#vrstvy-prepinac');
function otevriVrstvy(zap) {
  panelVrstev.classList.toggle('otevreny', zap);
  prepinacVrstev.setAttribute('aria-expanded', String(zap));
}
prepinacVrstev.addEventListener('click', () => otevriVrstvy(!panelVrstev.classList.contains('otevreny')));
$('[data-zavrit-vrstvy]').addEventListener('click', () => otevriVrstvy(false));
if (window.innerWidth >= 900) otevriVrstvy(true);

// ---------------------------------------------------------------- stavový řádek
let stavTimer;
function zobrazStav(text, ms = 0) {
  const el = $('#stav');
  clearTimeout(stavTimer);
  el.hidden = !text;
  el.textContent = text || '';
  if (text && ms) stavTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// ---------------------------------------------------------------- fotky a zajímavosti
const fotky = map ? new Fotky(map, {
  onStav: (t) => zobrazStav(t),
  onOtevri: (p) => (p.druh === 'wiki' ? ukazClanek(p) : ukazFoto(p)),
}) : null;
window.globus = { map, fotky }; // pro ladění v konzoli prohlížeče (kvíz se doplní níže)

function ukazFoto(p) {
  const d = $('#foto');
  const img = h('img', { src: p.velka || p.nahled, alt: p.nazev, loading: 'eager' });
  img.addEventListener('error', () => { if (p.original && img.src !== p.original) img.src = p.original; }, { once: true });
  const nazev = h('h3', {}, p.nazev);
  const popis = h('p', {}, p.popis || '');
  const autor = h('p', { class: 'autor' }, [p.autor && `Autor: ${p.autor}`, p.licence, p.datum].filter(Boolean).join(' · ') || (p.pageid ? 'Načítám popis…' : ''));
  $('#foto-obsah').replaceChildren(
    h('figure', {}, img,
      h('figcaption', {}, nazev,
        p.latinsky ? h('p', { class: 'latinsky' }, p.latinsky) : null,
        popis, autor,
        h('p', {}, h('a', { href: p.odkaz, target: '_blank', rel: 'noopener' }, `Otevřít na ${p.zdroj === 'iNaturalist' ? 'iNaturalist' : 'Wikimedia Commons'} ↗`)))));
  d.showModal();
  if (p.pageid) {
    popisFotky(p).then((m) => {
      nazev.textContent = m.nazev;
      popis.textContent = m.popis;
      autor.textContent = [m.autor && `Autor: ${m.autor}`, m.licence, m.datum].filter(Boolean).join(' · ');
    }).catch(() => { autor.textContent = 'Autora a licenci najdeš na stránce fotky.'; });
  }
}

// ---------------------------------------------------------------- info panel
const info = $('#info');
const souhrny = new Map();
function wikiSouhrn(title) {
  if (!title) return Promise.resolve(null);
  if (!souhrny.has(title)) {
    const url = `https://cs.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    souhrny.set(title, fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return souhrny.get(title);
}
function otevriInfo(...obsah) {
  info.replaceChildren(h('button', { class: 'zavrit', type: 'button', 'aria-label': 'Zavřít', onclick: zavriInfo }, '×'), ...obsah.filter(Boolean));
  info.hidden = false;
  info.scrollTop = 0;
  document.body.classList.add('info-otevrene');
}
function zavriInfo() {
  info.hidden = true;
  document.body.classList.remove('info-otevrene');
  vyberStat(null);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !info.hidden && !document.querySelector('dialog[open]')) zavriInfo(); });

function wikiBlok(title, { obrazek = true } = {}) {
  const box = h('div', { class: 'wiki' }, h('p', { class: 'nacitam' }, 'Načítám z Wikipedie…'));
  wikiSouhrn(title).then((s) => {
    if (!s || !s.extract) { box.replaceChildren(); return; }
    box.replaceChildren(...[
      obrazek && s.thumbnail?.source ? h('img', { src: s.thumbnail.source, alt: '', class: 'wiki-obrazek', loading: 'lazy' }) : null,
      h('p', {}, zkrat(s.extract, 520)),
      h('a', { href: s.content_urls?.desktop?.page || `https://cs.wikipedia.org/wiki/${encodeURIComponent(title)}`, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Číst dál na Wikipedii ↗'),
    ].filter(Boolean));
  });
  return box;
}

function zkrat(text, max) {
  if (!text || text.length <= max) return text;
  const cut = text.slice(0, max);
  const tecka = cut.lastIndexOf('. ');
  return tecka > max * 0.5 ? cut.slice(0, tecka + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}

function popisLidi(n) {
  if (n == null) return null;
  if (n >= 1e9) return `${cislo1.format(n / 1e9)} mld.`;
  if (n >= 1e6) return `${cislo1.format(n / 1e6)} mil.`;
  return cislo.format(n);
}

function vyberStat(id) {
  if (!map) return;
  if (stav.vybrany) map.setFeatureState({ source: 'staty', id: stav.vybrany }, { vybrany: false });
  stav.vybrany = id;
  if (id) map.setFeatureState({ source: 'staty', id }, { vybrany: true });
}

// Okraje mapy, které zakrývá panel (info/kvíz vlevo na počítači, dole na mobilu).
function okrajePanelu() {
  return window.innerWidth > 900
    ? { top: 80, bottom: 80, left: 420, right: 120 }
    : { top: 120, bottom: Math.round(window.innerHeight * 0.45), left: 30, right: 30 };
}

// O kolik posunout střed pohledu, aby oblast nebyla schovaná pod panelem.
function posunStredu() {
  return window.innerWidth > 900 ? [190, 0] : [0, -Math.round(window.innerHeight * 0.22)];
}

// Přiblíží stát; `oddalit` > 0 nechá kolem něj víc okolí (kvíz „Poznej stát“).
function priletNaStat(id, maxZoom = 6.5, oddalit = 0) {
  const s = stav.info[id];
  if (!s) return;
  const [w, so, e, n] = s.bbox;
  zastavOtaceni();
  if (e - w >= 180) {
    if (s.bod) map.flyTo({ center: s.bod, zoom: 2.6, duration: 1600 });
    return;
  }
  const kamera = map.cameraForBounds([[w, so], [e, n]], { padding: okrajePanelu() });
  if (!kamera) return;
  map.flyTo({ center: kamera.center, zoom: Math.min(maxZoom, kamera.zoom - oddalit), pitch: 0, duration: 1600 });
}

function ukazStat(id, { prelet = false } = {}) {
  const s = stav.info[id];
  if (!s) return;
  vyberStat(id);
  if (prelet) priletNaStat(id);
  const fakta = [];
  if (s.mesta?.length) fakta.push(h('div', {}, h('dt', {}, s.mesta.length > 1 ? 'Hlavní města' : 'Hlavní město'), h('dd', {}, s.mesta.join(', '))));
  fakta.push(h('div', {}, h('dt', {}, 'Světadíl'), h('dd', {}, KONTINENT[s.kont] || '—')));
  if (s.obyvatel) fakta.push(h('div', {}, h('dt', {}, 'Obyvatel'), h('dd', {}, popisLidi(s.obyvatel), s.rok ? h('small', {}, ` (${s.rok})`) : null)));
  if (s.rozloha) fakta.push(h('div', {}, h('dt', {}, 'Rozloha'), h('dd', {}, `${cislo.format(Math.round(s.rozloha))} km²`)));
  const typ = s.sov ? `Území, které patří pod stát ${s.sov}` : (s.typ === 'Disputed' || s.typ === 'Indeterminate') ? 'Území se sporným postavením' : null;
  const mapy = (s.atlas || []).map((sl) => h('button', { type: 'button', class: 'stitek', onclick: () => otevriStahovani(sl) }, `⤓ ${OBLASTI[sl]?.nazev || sl}`));
  otevriInfo(
    h('header', { class: 'info-hlava' },
      s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: `Vlajka – ${s.name}`, onerror: (e) => e.target.remove() }) : null,
      h('div', {}, h('p', { class: 'nadtitul' }, s.sov ? 'Závislé území' : 'Stát'), h('h2', {}, s.name), typ ? h('p', { class: 'typ' }, typ) : null)),
    h('dl', { class: 'fakta' }, fakta),
    wikiBlok(s.wiki, { obrazek: false }),
    h('div', { class: 'info-mapy' }, h('p', {}, 'Mapy k tisku:'), h('div', { class: 'stitky' }, mapy)),
    h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => priletNaStat(id) }, 'Přiblížit na mapě'));
}

function ukazMisto(p, lngLat) {
  const druh = DRUH_MISTA[p.vrstva || p.typ] || p.druhPopis || 'Místo';
  const st = p.id && stav.info[p.id];
  const radky = [];
  if (p.vyska != null) radky.push(h('div', {}, h('dt', {}, p.vrstva === 'proluka' ? 'Pod hladinou moře' : 'Výška'), h('dd', {}, `${cislo.format(p.vyska)} m n. m.`)));
  if (st && p.typ) radky.push(h('div', {}, h('dt', {}, 'Stát'), h('dd', {}, h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.id, { prelet: true }) }, st.name))));
  if (p.pop) radky.push(h('div', {}, h('dt', {}, 'Obyvatel (aglomerace)'), h('dd', {}, popisLidi(p.pop))));
  otevriInfo(
    h('header', { class: 'info-hlava' }, h('div', {}, h('p', { class: 'nadtitul' }, druh), h('h2', {}, p.name))),
    radky.length ? h('dl', { class: 'fakta' }, radky) : null,
    p.wiki ? wikiBlok(p.wiki) : h('p', { class: 'poznamka' }, 'K tomuto místu nemám článek z české Wikipedie.'),
    lngLat ? h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: () => { zastavOtaceni(); map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), ['hl', 'hl2', 'reg', 'mesto'].includes(p.typ) ? 9 : 5), duration: 1500 }); } }, 'Přiblížit') : null);
}

function ukazClanek(p) {
  otevriInfo(
    h('header', { class: 'info-hlava' }, h('div', {}, h('p', { class: 'nadtitul' }, 'Zajímavé místo · Wikipedie'), h('h2', {}, p.nazev))),
    p.popis ? h('p', { class: 'typ' }, p.popis) : null,
    wikiBlok(p.nazev));
}

// ---------------------------------------------------------------- klikání a najetí myší
const KLIKACI = [
  'hlavni-popisky', 'hlavni-body', 'hlavni2-popisky', 'hlavni2-body', 'mesta-popisky', 'mesta-body',
  'vrcholy', 'vrcholy-male', 'zajimavosti', 'pohori-popisky', 'jezera-popisky', 'reky-popisky',
  'oceany-popisky', 'more-popisky', 'more-popisky-male', 'krajiny-popisky', 'ostrovy-popisky', 'svetadily-popisky',
  'staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'reky-cary', 'stat-vyber-plocha',
];
const viditelne = () => KLIKACI.filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none');

if (map) {
  map.on('click', (e) => {
    if (kviz.otevreny) return kviz.klik(e);
    const b = 7;
    const feats = map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: viditelne() });
    if (!feats.length) return;
    feats.sort((a, c) => KLIKACI.indexOf(a.layer.id) - KLIKACI.indexOf(c.layer.id));
    const f = feats[0];
    const p = f.properties;
    zastavOtaceni();
    if (f.layer.id === 'stat-vyber-plocha') return ukazStat(f.id ?? p.id);
    if (f.layer.id.startsWith('staty-popisky')) return ukazStat(p.id);
    if (f.layer.id.startsWith('reky')) return ukazMisto({ ...p, vrstva: 'reka' }, e.lngLat);
    const coords = f.geometry.type === 'Point' ? f.geometry.coordinates : [e.lngLat.lng, e.lngLat.lat];
    ukazMisto(p, coords);
  });

  const tooltip = $('#tooltip');
  map.on('mousemove', (e) => {
    const feats = map.queryRenderedFeatures(e.point, { layers: viditelne() });
    const stat = feats.find((f) => f.layer.id === 'stat-vyber-plocha');
    const id = stat ? (stat.id ?? stat.properties.id) : null;
    if (id !== stav.hover) {
      if (stav.hover) map.setFeatureState({ source: 'staty', id: stav.hover }, { hover: false });
      stav.hover = id;
      if (id) map.setFeatureState({ source: 'staty', id }, { hover: true });
    }
    map.getCanvas().style.cursor = feats.length ? 'pointer' : '';
    const nazev = id && stav.info[id]?.name;
    if (nazev && !stav.vrstvy.staty && !kviz.otevreny && matchMedia('(hover: hover)').matches) {
      tooltip.textContent = nazev;
      tooltip.style.transform = `translate(${e.point.x + 14}px, ${e.point.y + 14}px)`;
      tooltip.hidden = false;
    } else tooltip.hidden = true;
  });
  map.on('mouseout', () => {
    $('#tooltip').hidden = true;
    if (stav.hover) map.setFeatureState({ source: 'staty', id: stav.hover }, { hover: false });
    stav.hover = null;
  });
}

// ---------------------------------------------------------------- vyhledávání
fetch(DATA + 'staty_info.json').then((r) => r.json()).then((d) => {
  stav.info = d;
  return fetch(DATA + 'staty_popisky.json').then((r) => r.json());
}).then((labels) => {
  for (const f of labels.features) if (stav.info[f.properties.id]) stav.info[f.properties.id].bod = f.geometry.coordinates;
}).catch((e) => console.warn('staty_info', e));

const hledani = new Hledani({
  input: $('#hledat'), seznam: $('#vysledky'), info: new Proxy({}, { get: (_, k) => stav.info[k] }),
  onVyber: (e) => {
    zastavOtaceni();
    if (e.druh === 'stat') return ukazStat(e.id, { prelet: true });
    const zoom = { hl: 10, hl2: 10, reg: 10, mesto: 10, vrchol: 9, vodopad: 10, jezero: 6, reka: 5, ocean: 2.2, more: 4, svetadil: 2 }[e.druh] ?? 5;
    if (e.bbox && e.bbox[2] - e.bbox[0] < 180) {
      map.fitBounds([[e.bbox[0], e.bbox[1]], [e.bbox[2], e.bbox[3]]], { padding: 80, maxZoom: 7.5, duration: 1800 });
    } else map.flyTo({ center: [e.lng, e.lat], zoom, duration: 1800 });
    // Ať je hledané místo na mapě vidět, zapne se jeho vrstva.
    const vrstva = {
      reka: 'reky', jezero: 'jezera', pohori: 'pohori', vrchol: 'pohori', more: 'more', ocean: 'more',
      poust: 'krajiny', krajina: 'krajiny', vodopad: 'krajiny', pol: 'krajiny', proluka: 'krajiny',
      ostrov: 'ostrovy', poloostrov: 'ostrovy', mys: 'ostrovy', mesto: 'mesta', hl: 'hlavni', hl2: 'hlavni', reg: 'hlavni', svetadil: 'svetadily',
    }[e.druh];
    if (vrstva && !stav.vrstvy[vrstva]) nastavVrstvu(vrstva, true);
    const mesto = ['hl', 'hl2', 'reg', 'mesto'].includes(e.druh);
    ukazMisto({ name: e.name, vrstva: mesto ? undefined : e.druh, typ: mesto ? e.druh : undefined, id: mesto ? e.idStatu : undefined, pop: e.pop, wiki: e.wiki, vyska: e.vyska }, null);
  },
});
void hledani;

// ---------------------------------------------------------------- mapy ke stažení
async function nactiKatalog() {
  if (!stav.katalog) stav.katalog = fetch('mapy/katalog.json').then((r) => r.json());
  return stav.katalog;
}

async function otevriStahovani(slozka = '07_Cely_svet') {
  const d = $('#stahovani');
  if (!d.open) d.showModal();
  const k = await nactiKatalog();
  const zalozky = $('#stahovani-zalozky');
  zalozky.replaceChildren(...k.oblasti.map((o) => h('button', {
    type: 'button', role: 'tab', class: 'zalozka', 'aria-selected': String(o.slozka === slozka),
    onclick: () => otevriStahovani(o.slozka),
  }, o.nazev)));
  const oblast = k.oblasti.find((o) => o.slozka === slozka) || k.oblasti[0];
  const mb = (x) => `${cislo1.format(x)} MB`;
  $('#stahovani-mapy').replaceChildren(...oblast.mapy.map((m) => h('article', { class: `mapa-karta druh-${m.druh}` },
    h('button', {
      type: 'button', class: 'mapa-nahled', 'aria-label': `Zvětšit náhled: ${m.nazev} – ${oblast.nazev}`,
      onclick: () => ukazNahled(m, oblast),
    }, h('img', { src: m.nahled, alt: '', loading: 'lazy', width: 480, height: 320 }),
    ['slepa_mapa', 'obrysova_mapa'].includes(m.druh) ? h('span', { class: 'novinka' }, 'nové') : null),
    h('div', { class: 'mapa-text' }, h('h4', {}, m.nazev), h('p', {}, m.popis), h('p', { class: 'meta' }, `${m.px} px · ${m.dpi} DPI · 3 : 2`)),
    h('div', { class: 'mapa-tlacitka' },
      h('a', { class: 'tlacitko-stahnout', href: m.png, download: '' }, `PNG · ${mb(m.png_mb)}`),
      m.pdf ? h('a', { class: 'tlacitko-stahnout druhotne', href: m.pdf, download: '' }, `PDF na A4 · ${mb(m.pdf_mb)}`) : null))));
  $('#stahovani-ukazat').onclick = () => {
    d.close();
    zastavOtaceni();
    const o = OBLASTI[oblast.slozka];
    map?.flyTo({ center: o.center, zoom: zoomCeleZeme() + (o.zoom - 1.4), pitch: 0, bearing: 0, duration: 1800 });
  };
  $('#stahovani-ukazat').textContent = `Ukázat ${OBLASTI[oblast.slozka]?.koho || oblast.nazev} na glóbu`;
}

function ukazNahled(m, oblast) {
  const d = $('#foto');
  $('#foto-obsah').replaceChildren(h('figure', {},
    h('img', { src: m.nahled_velky, alt: `${m.nazev} – ${oblast.nazev}` }),
    h('figcaption', {},
      h('h3', {}, `${m.nazev} – ${oblast.nazev}`),
      h('p', {}, m.popis),
      h('p', { class: 'autor' }, `Tiskový soubor ${m.px} px, ${m.dpi} DPI. Náhled je zmenšený.`),
      h('p', { class: 'mapa-tlacitka' },
        h('a', { class: 'tlacitko-stahnout', href: m.png, download: '' }, 'Stáhnout PNG'),
        m.pdf ? h('a', { class: 'tlacitko-stahnout druhotne', href: m.pdf, download: '' }, 'Stáhnout PDF na A4') : null))));
  d.showModal();
}

$('#stahnout').addEventListener('click', () => {
  const z = map?.getZoom() ?? 0;
  let sl = '07_Cely_svet';
  if (map && z > zoomCeleZeme() + 0.7) {
    const c = map.getCenter();
    let best = Infinity;
    for (const [k, o] of Object.entries(OBLASTI)) {
      if (k === '07_Cely_svet') continue;
      const d = Math.hypot(((c.lng - o.center[0] + 540) % 360) - 180, c.lat - o.center[1]);
      if (d < best) { best = d; sl = k; }
    }
  }
  otevriStahovani(sl);
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
}

// ---------------------------------------------------------------- kvíz
const kviz = new Kviz({
  map,
  info: () => stav.info,
  oblasti: OBLASTI,
  zoomCeleZeme,
  priletNa: priletNaStat,
  posun: posunStredu,
  // Slepá mapa: politický podklad, bez názvů států a měst (ostrovy by názvy prozradily).
  zapni() {
    if (predKvizem) return;
    predKvizem = { podklad: stav.podklad, vrstvy: { ...stav.vrstvy } };
    zastavOtaceni();
    zavriInfo();
    otevriVrstvy(false);
    nastavPodklad('politicka', false);
    for (const id of ['staty', 'hlavni', 'mesta', 'ostrovy', 'svetadily']) if (stav.vrstvy[id]) nastavVrstvu(id, false, false);
    if (!stav.vrstvy.hranice) nastavVrstvu('hranice', true, false);
    const input = $('#hledat');
    input.disabled = true;
    input.dataset.placeholder = input.placeholder;
    input.placeholder = 'Během kvízu se nehledá 😉';
  },
  vypni() {
    if (!predKvizem) return;
    const puvodni = predKvizem;
    predKvizem = null;
    for (const [id, zap] of Object.entries(puvodni.vrstvy)) {
      if (VRSTVA[id].vrstvy && stav.vrstvy[id] !== zap) nastavVrstvu(id, zap, false);
    }
    nastavPodklad(puvodni.podklad, false);
    const input = $('#hledat');
    input.disabled = false;
    input.placeholder = input.dataset.placeholder || input.placeholder;
  },
});
window.globus.kviz = kviz;
$('#kviz-tlacitko').addEventListener('click', () => {
  if (!map) return;
  if (kviz.otevreny) kviz.zavri(); else kviz.otevri();
});
