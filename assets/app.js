// Glóbus – atlas světa česky. Hlavní skript stránky.
import * as maplibregl from './vendor/maplibre-gl/maplibre-gl.mjs';
import { vytvorStyl, obloha, PODKLADY, PODROBNA_VRSTVY, TEMA, dataUrl, VERZE_DAT } from './styl.js?v=f9548c42';
import { Fotky, popisFotky } from './fotky.js?v=f9548c42';
import { Hledani } from './hledani.js?v=f9548c42';
import { Kviz } from './kviz.js?v=f9548c42';
import { Tisk } from './tisk.js?v=f9548c42';
import { ZivaZeme } from './zive.js?v=f9548c42';
import { tlacitkoHlas } from './hlas.js?v=f9548c42';
import { $, h } from './dom.js?v=f9548c42';

// Zoom, při kterém glóbus zabere asi tři čtvrtiny menšího rozměru okna.
const zoomCeleZeme = () => Math.max(0.2, Math.min(2.1, Math.log2((Math.min(innerWidth, innerHeight) * 0.37) / 81.5)));
const cislo = new Intl.NumberFormat('cs-CZ');
const cislo1 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const abeceda = new Intl.Collator('cs').compare;
const CESKO_BBOX = [12.0, 48.5, 18.9, 51.1];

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
  '08_Cesko': { nazev: 'Česko', koho: 'Česko', center: [15.45, 49.8], zoom: 6.2 },
};
const DRUH_MISTA = {
  hl: 'Hlavní město', hl2: 'Hlavní město (druhé sídlo)', reg: 'Správní centrum', mesto: 'Velkoměsto',
  more: 'Moře, záliv nebo průliv', ocean: 'Oceán', pohori: 'Pohoří', vrchol: 'Hora', jezero: 'Jezero',
  reka: 'Řeka', poust: 'Poušť', krajina: 'Krajina', ostrov: 'Ostrov', poloostrov: 'Poloostrov', mys: 'Mys',
  vodopad: 'Vodopád', pol: 'Pól', proluka: 'Proláklina', svetadil: 'Světadíl',
  cz_kraj_mesto: 'Krajské město', cz_mesto: 'Město v Česku', np: 'Národní park', chko: 'Chráněná krajinná oblast',
  nadrz: 'Vodní nádrž nebo jezero', nizina: 'Nížina, úval nebo pánev',
};

// Vrstvy v panelu. `vrstvy` = id vrstev ve stylu, `sluzba` = fotky z internetu, `zive` = živá data,
// `nacti` = data se stáhnou až při zapnutí, `akce` = něco jiného.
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
    skupina: 'Česko', poznamka: 'Ukáže se po přiblížení na Česko.', polozky: [
      { id: 'kraje', nazev: 'Kraje a města', vrstvy: ['cz-kraje-plocha', 'cz-kraje-hranice', 'cz-kraje-popisky', 'cz-mesta-body', 'cz-mesta-popisky', 'cz-mesta-body-male', 'cz-mesta-popisky-male'], zap: true },
      { id: 'chranene', nazev: 'Národní parky a CHKO', vrstvy: ['cz-chranene-plochy', 'cz-chranene-obrys', 'cz-chranene-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Příroda', polozky: [
      { id: 'more', nazev: 'Moře a oceány', vrstvy: ['oceany-popisky', 'more-popisky', 'more-popisky-male'], zap: true },
      { id: 'reky', nazev: 'Řeky', vrstvy: ['reky-cary', 'reky-popisky', 'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'cz-reky-popisky', 'cz-reky-popisky-male'], zap: false },
      { id: 'jezera', nazev: 'Jezera a nádrže', vrstvy: ['jezera-plochy', 'jezera-obrys', 'jezera-popisky', 'cz-vody', 'cz-vody-popisky'], zap: false },
      {
        id: 'pohori', nazev: 'Pohoří a hory',
        vrstvy: ['pohori-plochy', 'pohori-plochy-cz', 'pohori-popisky', 'pohori-popisky-cz', 'vrcholy', 'vrcholy-male', 'cz-pohori-pasy', 'cz-pohori-popisky-1', 'cz-pohori-popisky-2', 'cz-pohori-popisky-3', 'cz-vrcholy'],
        zap: false,
      },
      { id: 'krajiny', nazev: 'Pouště, nížiny, vodopády', vrstvy: ['krajiny-popisky', 'zajimavosti', 'cz-niziny-popisky'], zap: false },
      { id: 'ostrovy', nazev: 'Ostrovy a poloostrovy', vrstvy: ['ostrovy-popisky'], zap: false },
      { id: 'sit', nazev: 'Rovník, obratníky a síť', vrstvy: ['sit-cary', 'sit-hlavni', 'sit-popisky'], zap: false },
    ],
  },
  {
    skupina: 'Zajímavosti', polozky: [
      { id: 'zvirata', nazev: 'Zvířata světa', vrstvy: ['zvirata-ikony'], nacti: 'zvirata', zap: false },
      { id: 'unesco', nazev: 'Památky UNESCO', vrstvy: ['unesco-ikony'], nacti: 'unesco', zap: false },
    ],
  },
  {
    skupina: 'Živá Země', poznamka: 'Data se načítají živě z internetu.', polozky: [
      { id: 'noc', nazev: 'Den a noc – právě teď', vrstvy: ['noc'], zive: 'noc', zap: false },
      { id: 'pasma', nazev: 'Časová pásma a čas', vrstvy: ['pasma-plochy', 'pasma-cary', 'pasma-popisky'], zive: 'pasma', zap: false },
      { id: 'zemetreseni', nazev: 'Zemětřesení za 7 dní', vrstvy: ['zemetreseni'], zive: 'zemetreseni', zap: false },
      { id: 'iss', nazev: 'Vesmírná stanice ISS', vrstvy: ['iss', 'iss-draha'], zive: 'iss', zap: false },
    ],
  },
  {
    skupina: 'Fotky z okolí', poznamka: 'Objeví se po přiblížení na město nebo krajinu.', polozky: [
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
  vrstvy: {}, info: {}, katalog: null, vybrany: null, vybranyKraj: null, hover: null, hoverKraj: null, detail: false,
  otaceni: !location.hash.includes('pohled=') && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  iss: null, sledujIss: false,
};
for (const v of Object.values(VRSTVA)) stav.vrstvy[v.id] = v.sluzba || v.akce ? v.zap : (ulozene.vrstvy?.[v.id] ?? v.zap);
let predKvizem = null; // podklad před spuštěním kvízu (po kvízu se vrátí)
function uloz() {
  try {
    const vrstvy = Object.fromEntries(Object.entries(stav.vrstvy).filter(([id]) => VRSTVA[id].vrstvy));
    localStorage.setItem('globus-nastaveni', JSON.stringify({ podklad: predKvizem ? predKvizem.podklad : stav.podklad, vrstvy }));
  } catch { /* soukromé okno apod. */ }
}

// ---------------------------------------------------------------- data na požádání
const souboryCache = new Map();
function data(soubor) {
  if (!souboryCache.has(soubor)) souboryCache.set(soubor, fetch(dataUrl(soubor)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(soubor)))));
  return souboryCache.get(soubor);
}

// Podrobná data o Česku – stáhnou se, až se na Česko někdo přiblíží (nebo je potřebuje kvíz, tisk či hledání).
let ceskoP = null;
function nactiCesko() {
  if (!ceskoP) {
    const soubory = ['kraje', 'hranice_kraju', 'mesta', 'reky', 'vody', 'pohori', 'chranene', 'popisky'];
    ceskoP = Promise.all(soubory.map((f) => data(`cesko_${f}.json`))).then(([kraje, hranice, mesta, reky, vody, pohori, chranene, popisky]) => {
      const d = { kraje, hranice, mesta, reky, vody, pohori, chranene, popisky };
      if (map) {
        for (const [zdroj, obsah] of [['cz-kraje', kraje], ['cz-hranice', hranice], ['cz-mesta', mesta], ['cz-reky', reky], ['cz-vody', vody],
          ['cz-pohori', pohori], ['cz-chranene', chranene], ['cz-popisky', popisky]]) map.getSource(zdroj)?.setData(obsah);
      }
      return d;
    }).catch((e) => {
      ceskoP = null;
      throw e;
    });
  }
  return ceskoP;
}
function ceskoNaDohled() {
  if (!map || ceskoP || map.getZoom() < 3.2) return;
  const b = map.getBounds();
  const [w, s, e, n] = CESKO_BBOX;
  if (b.getWest() < e && b.getEast() > w && b.getSouth() < n && b.getNorth() > s) nactiCesko().catch((err) => console.warn('Česko', err));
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

const ziva = map ? new ZivaZeme(map, { onIss: (iss) => aktualizujIss(iss) }) : null;

if (map) {
  map.addControl(new maplibregl.AttributionControl({
    compact: true,
    customAttribution: 'Data: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, české názvy <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>, Česko © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a>',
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
    ceskoNaDohled();
    otacej();
  });
  map.on('zoomend', nactiDetail);
  map.on('moveend', () => {
    otacej();
    ceskoNaDohled();
  });
  for (const ev of ['mousedown', 'touchstart', 'wheel', 'keydown']) {
    map.getCanvasContainer().addEventListener(ev, () => {
      zastavOtaceni();
      stav.sledujIss = false;
    }, { passive: true });
  }
}

const ikona = (kresli, s = 48) => {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  kresli(g, s);
  return g.getImageData(0, 0, s, s);
};
function pridejIkony() {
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
  // Památka UNESCO: kroužek s chrámem.
  map.addImage('ikona-unesco', ikona((g, s) => {
    g.beginPath();
    g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2);
    g.fillStyle = '#b8325a';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(s * 0.22, s * 0.42);
    g.lineTo(s / 2, s * 0.22);
    g.lineTo(s * 0.78, s * 0.42);
    g.closePath();
    g.fill();
    for (const x of [0.29, 0.43, 0.57, 0.71]) g.fillRect(s * x - 2.5, s * 0.46, 5, s * 0.22);
    g.fillRect(s * 0.22, s * 0.7, s * 0.56, 5);
  }, 56), { pixelRatio: 2 });
  // ISS: solární panely a modul.
  map.addImage('ikona-iss', ikona((g, s) => {
    g.translate(s / 2, s / 2);
    g.rotate(-0.5);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#0b1d33';
    g.lineWidth = 3;
    for (const x of [-26, 10]) {
      g.fillStyle = '#3b82f6';
      g.fillRect(x, -16, 16, 32);
      g.strokeRect(x, -16, 16, 32);
    }
    g.fillStyle = '#f3f4f6';
    g.fillRect(-10, -6, 20, 12);
    g.strokeRect(-10, -6, 20, 12);
    g.fillRect(-2, -20, 4, 40);
  }, 64), { pixelRatio: 2 });
}

// Ikony zvířat se kreslí z emoji (systémové písmo), až když se vrstva zapne.
let ikonyZvirat = false;
function pridejIkonyZvirat(zvirata) {
  if (ikonyZvirat) return;
  ikonyZvirat = true;
  const hotove = new Set();
  for (const f of zvirata.features) {
    const { zid, ikona: emoji } = f.properties;
    if (hotove.has(zid)) continue;
    hotove.add(zid);
    map.addImage(`zvire-${zid}`, ikona((g, s) => {
      g.beginPath();
      g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#f0a92a';
      g.stroke();
      g.font = `${s * 0.56}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(emoji, s / 2, s / 2 + s * 0.04);
    }, 64), { pixelRatio: 2 });
  }
}

// Podrobnější data se stáhnou až po přiblížení (rychlejší start).
function nactiDetail() {
  if (stav.detail || map.getZoom() < 3.2) return;
  stav.detail = true;
  map.getSource('staty').setData(dataUrl('staty.json'));
  map.getSource('reky').setData(dataUrl('reky_vse.json'));
  map.getSource('jezera').setData(dataUrl('jezera_vse.json'));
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
  for (const l of PODROBNA_VRSTVY) map.setLayoutProperty(l, 'visibility', id === 'podrobna' ? 'visible' : 'none');
  const pol = id === 'politicka';
  for (const l of ['politicka-staty', 'politicka-jezera', 'politicka-vody-cz', 'politicka-relief']) map.setLayoutProperty(l, 'visibility', pol ? 'visible' : 'none');
  map.setPaintProperty('pozadi', 'background-color', pol ? '#a8d5f2' : id === 'podrobna' ? '#f2efe9' : '#0b1d33');
  const svetle = PODKLADY[id].tema === 'svetle';
  map.setSky(obloha(svetle));
  for (const [l, prop, tmave, svetlo] of TEMA) if (map.getLayer(l)) map.setPaintProperty(l, prop, svetle ? svetlo : tmave);
  document.body.dataset.tema = svetle ? 'svetle' : 'tmave';
  for (const r of document.querySelectorAll('input[name="podklad"]')) r.checked = r.value === id;
  if (ulozit) uloz();
}

async function nastavVrstvu(id, zap, ulozit = true, zPanelu = false) {
  stav.vrstvy[id] = zap;
  const v = VRSTVA[id];
  const cb = document.getElementById(`vrstva-${id}`);
  if (cb) cb.checked = zap;
  if (ulozit) uloz();
  if (v.nacti && zap) {
    try {
      const d = await data(`${v.nacti}.json`);
      if (v.nacti === 'zvirata') pridejIkonyZvirat(d);
      map.getSource(v.nacti).setData(d);
    } catch (e) {
      console.warn(v.nacti, e);
      zobrazStav('Data se nepodařilo načíst – zkontroluj připojení k internetu.', 5000);
    }
  }
  if (!stav.vrstvy[id] && zap) return; // mezitím vypnuto
  if (v.vrstvy && !predKvizem) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none');
  if (v.sluzba) fotky.nastav(v.sluzba, zap);
  if (v.zive) ziva.nastav(v.zive, zap);
  if (v.akce === 'teren') nastavTeren(zap);
  if (zap && zPanelu && id === 'iss') zobrazStav('ISS obletí Zemi asi za hodinu a půl. Klikni na ni a uvidíš, nad kterým státem právě letí.', 6000);
  if (zap && zPanelu && (id === 'kraje' || id === 'chranene') && map.getZoom() < 5) zobrazStav('Přibliž se na Česko – kraje, města, parky a hory Česka se ukážou po přiblížení.', 6000);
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
    noc: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/3/2/4.png',
    vcera: PODKLADY.vcera.zdroj.tiles[0].replace('{z}/{y}/{x}', '2/1/2'),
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
        h('input', { type: 'checkbox', id: `vrstva-${v.id}`, checked: stav.vrstvy[v.id], onchange: (e) => nastavVrstvu(v.id, e.target.checked, true, true) }),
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
  clearInterval(stav.hodiny);
  info.replaceChildren(h('button', { class: 'zavrit', type: 'button', 'aria-label': 'Zavřít', onclick: zavriInfo }, '×'), ...obsah.filter(Boolean));
  info.hidden = false;
  info.scrollTop = 0;
  document.body.classList.add('info-otevrene');
}
function zavriInfo() {
  clearInterval(stav.hodiny);
  info.hidden = true;
  document.body.classList.remove('info-otevrene');
  vyberStat(null);
  vyberKraj(null);
  stav.issKarta = false;
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !info.hidden && !document.querySelector('dialog[open]')) zavriInfo(); });

function wikiBlok(title, { obrazek = true, nahradni } = {}) {
  const box = h('div', { class: 'wiki' }, h('p', { class: 'nacitam' }, 'Načítám z Wikipedie…'));
  wikiSouhrn(title).then((s) => {
    if (!s || !s.extract) { box.replaceChildren(...(nahradni ? [nahradni] : [])); return; }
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

const fakt = (nazev, ...hodnota) => h('div', {}, h('dt', {}, nazev), h('dd', {}, ...hodnota));
const faktSiroky = (nazev, ...hodnota) => h('div', { class: 'siroky' }, h('dt', {}, nazev), h('dd', {}, ...hodnota));
const hlavicka = (nadtitul, nazev, cteni, ...navic) => h('header', { class: 'info-hlava' }, ...navic,
  h('div', {}, h('p', { class: 'nadtitul' }, nadtitul), h('h2', {}, nazev, tlacitkoHlas(h, cteni || nazev))));
const tlacitkoPriblizit = (fn, text = 'Přiblížit na mapě') => h('button', { type: 'button', class: 'tlacitko-sekundarni', onclick: fn }, text);

function vyberStat(id) {
  if (!map) return;
  if (stav.vybrany) map.setFeatureState({ source: 'staty', id: stav.vybrany }, { vybrany: false });
  stav.vybrany = id;
  if (id) map.setFeatureState({ source: 'staty', id }, { vybrany: true });
}
function vyberKraj(id) {
  if (!map) return;
  if (stav.vybranyKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.vybranyKraj }, { vybrany: false });
  stav.vybranyKraj = id;
  if (id) map.setFeatureState({ source: 'cz-kraje', id }, { vybrany: true });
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

// Přiblíží rámeček [západ, jih, východ, sever]; `oddalit` > 0 nechá kolem víc okolí (kvíz „Poznej“).
function priletNaRamecek(bbox, maxZoom = 6.5, oddalit = 0) {
  const [w, so, e, n] = bbox;
  zastavOtaceni();
  if (e - w >= 180) {
    map.flyTo({ center: [(w + e) / 2, (so + n) / 2], zoom: 2.6, duration: 1600 });
    return;
  }
  const kamera = map.cameraForBounds([[w, so], [e, n]], { padding: okrajePanelu() });
  if (!kamera) return;
  map.flyTo({ center: kamera.center, zoom: Math.min(maxZoom, kamera.zoom - oddalit), pitch: 0, duration: 1600 });
}

function priletNaStat(id, maxZoom = 6.5, oddalit = 0) {
  const s = stav.info[id];
  if (!s) return;
  if (s.bbox[2] - s.bbox[0] >= 180) {
    zastavOtaceni();
    if (s.bod) map.flyTo({ center: s.bod, zoom: 2.6, duration: 1600 });
    return;
  }
  priletNaRamecek(s.bbox, maxZoom, oddalit);
}

function priletNaBod(lngLat, zoom) {
  zastavOtaceni();
  map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), zoom), duration: 1500 });
}

// ---------------------------------------------------------------- čas a srovnání
// Posun časového pásma oproti UTC v hodinách (i s letním časem) – bez závislosti na formátu prohlížeče.
function posunPasma(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  const jakoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  return Math.round((jakoUtc - Math.floor(d.getTime() / 60000) * 60000) / 60000) / 60;
}
function hodin(n) {
  const a = Math.abs(n);
  if (!Number.isInteger(a)) return `${cislo1.format(a)} hodiny`;
  return a === 1 ? '1 hodinu' : a >= 2 && a <= 4 ? `${a} hodiny` : `${a} hodin`;
}
function mistniCas(tz) {
  const ted = new Date();
  const cas = new Intl.DateTimeFormat('cs-CZ', { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'long' }).format(ted);
  const rozdil = posunPasma(tz, ted) - posunPasma('Europe/Prague', ted);
  const vztah = Math.abs(rozdil) < 0.01 ? 'stejně jako u nás' : rozdil > 0 ? `o ${hodin(rozdil)} víc než u nás` : `o ${hodin(rozdil)} míň než u nás`;
  return { cas, vztah };
}
function kolikrat(k) {
  return k >= 10 ? cislo.format(Math.round(k)) : cislo1.format(Math.round(k * 10) / 10);
}
function srovnaniSCeskem(s, id) {
  const cz = stav.info.CZE;
  if (!cz || id === 'CZE') return null;
  const radky = [];
  if (s.rozloha && cz.rozloha) {
    const k = s.rozloha / cz.rozloha;
    radky.push(k >= 1.15 ? `je ${kolikrat(k)}× větší než Česko` : k <= 0.87 ? `je ${kolikrat(1 / k)}× menší než Česko` : 'je skoro stejně velký jako Česko');
  }
  if (s.obyvatel && cz.obyvatel) {
    const k = s.obyvatel / cz.obyvatel;
    radky.push(k >= 1.15 ? `žije tam ${kolikrat(k)}× víc lidí` : k <= 0.87 ? `žije tam ${kolikrat(1 / k)}× míň lidí` : 'žije tam skoro stejně lidí');
  }
  return radky.length ? `${s.name} ${radky.join(' a ')}.` : null;
}

function hymnaBlok(hy) {
  if (!hy) return null;
  const zdroje = [hy.mp3 && h('source', { src: hy.mp3, type: 'audio/mpeg' }), hy.ogg && !/\.midi?$/i.test(hy.ogg) && h('source', { src: hy.ogg, type: 'audio/ogg' })].filter(Boolean);
  return h('div', { class: 'hymna' },
    h('p', {}, h('strong', {}, hy.nazev ? 'Hymna: ' : 'Hymna'), hy.nazev || ''),
    zdroje.length ? h('audio', { controls: true, preload: 'none' }, ...zdroje) : null,
    hy.stranka ? h('a', { href: hy.stranka, target: '_blank', rel: 'noopener', class: 'odkaz maly' }, 'Nahrávka z Wikimedia Commons ↗') : null);
}

function ukazStat(id, { prelet = false } = {}) {
  const s = stav.info[id];
  if (!s) return;
  vyberStat(id);
  vyberKraj(null);
  if (prelet) priletNaStat(id);
  const fakta = [];
  if (s.mesta?.length) fakta.push(fakt(s.mesta.length > 1 ? 'Hlavní města' : 'Hlavní město', s.mesta.join(', ')));
  fakta.push(fakt('Světadíl', KONTINENT[s.kont] || '—'));
  if (s.obyvatel) fakta.push(fakt('Obyvatel', popisLidi(s.obyvatel), s.rok ? h('small', {}, ` (${s.rok})`) : null));
  if (s.rozloha) fakta.push(fakt('Rozloha', `${cislo.format(Math.round(s.rozloha))} km²`));
  if (s.jazyky?.length) fakta.push(fakt(s.jazyky.length > 1 ? 'Jazyky' : 'Jazyk', s.jazyky.slice(0, 4).join(', ') + (s.jazyky.length > 4 ? ' a další' : '')));
  if (s.meny?.length) fakta.push(fakt('Měna', s.meny.join(', ')));
  if (s.vrchol?.nazev) fakta.push(fakt('Nejvyšší hora', s.vrchol.nazev, s.vrchol.vyska ? h('small', {}, ` (${cislo.format(s.vrchol.vyska)} m)`) : null));
  let hodiny = null;
  if (s.tz) {
    hodiny = h('span');
    const obnov = () => {
      const { cas, vztah } = mistniCas(s.tz);
      hodiny.replaceChildren(cas, h('small', {}, ` – ${vztah}${s.tz_vic ? ' (v hlavním městě)' : ''}`));
    };
    obnov();
    fakta.push(faktSiroky('Místní čas', hodiny));
  }
  const srovnani = srovnaniSCeskem(s, id);
  const sousede = (s.sousede || []).filter((a) => stav.info[a]).sort((a, b) => abeceda(stav.info[a].name, stav.info[b].name));
  const typ = s.sov ? `Území, které patří pod stát ${s.sov}` : (s.typ === 'Disputed' || s.typ === 'Indeterminate') ? 'Území se sporným postavením' : null;
  const mapy = (s.atlas || []).map((sl) => h('button', { type: 'button', class: 'stitek', onclick: () => otevriStahovani(sl) }, `⤓ ${OBLASTI[sl]?.nazev || sl}`));
  const cteni = [s.name, s.mesta?.length ? `Hlavní město ${s.mesta[0]}.` : ''].join('. ');
  otevriInfo(
    hlavicka(s.sov ? 'Závislé území' : 'Stát', s.name, cteni,
      s.iso2 ? h('img', { class: 'vlajka', src: `data/vlajky/${s.iso2}.png`, alt: `Vlajka – ${s.name}`, onerror: (e) => e.target.remove() }) : null),
    typ ? h('p', { class: 'typ' }, typ) : null,
    h('dl', { class: 'fakta' }, fakta),
    srovnani ? h('p', { class: 'srovnani' }, '📏 ', srovnani) : null,
    sousede.length ? h('div', { class: 'sousede' }, h('p', {}, `Sousedé (${sousede.length}):`),
      h('div', { class: 'stitky' }, ...sousede.map((a) => h('button', { type: 'button', class: 'stitek', onclick: () => ukazStat(a, { prelet: true }) }, stav.info[a].name))))
      : (s.stat ? h('p', { class: 'poznamka' }, 'Nemá žádné sousedy po souši – hranice má jen na moři.') : null),
    hymnaBlok(s.hymna),
    wikiBlok(s.wiki, { obrazek: false }),
    h('div', { class: 'info-mapy' }, h('p', {}, 'Mapy k tisku:'), h('div', { class: 'stitky' }, mapy)),
    tlacitkoPriblizit(() => priletNaStat(id)));
  if (hodiny) stav.hodiny = setInterval(() => { if (hodiny.isConnected) hodiny.firstChild.textContent = mistniCas(s.tz).cas; }, 20_000);
}

function ukazMisto(p, lngLat) {
  const druhKlic = p.typ && DRUH_MISTA[p.typ] ? p.typ : p.vrstva;
  const druh = DRUH_MISTA[druhKlic] || p.druhPopis || 'Místo';
  const st = p.id && stav.info[p.id];
  const radky = [];
  if (p.vyska != null) radky.push(fakt(p.vrstva === 'proluka' ? 'Pod hladinou moře' : 'Výška', `${cislo.format(p.vyska)} m n. m.`));
  if (st && p.typ && !p.typ.startsWith('cz_')) radky.push(fakt('Stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.id, { prelet: true }) }, st.name)));
  if (p.pop) radky.push(fakt(p.typ?.startsWith('cz_') ? 'Obyvatel' : 'Obyvatel (aglomerace)', popisLidi(p.pop)));
  if (p.kraj) radky.push(fakt('Kraj', p.kraj));
  if (p.delka) radky.push(fakt('Délka', `${cislo.format(p.delka)} km`));
  if (p.usti) radky.push(fakt('Vlévá se do', p.usti));
  if (p.vrchol) radky.push(fakt('Nejvyšší vrchol', p.vrchol));
  // U nádrží by plocha z obrysu v OSM nesouhlasila s Wikipedií (hladina kolísá) – proto jen u parků.
  if (p.rozloha && p.vrstva !== 'nadrz') radky.push(fakt('Rozloha', `${cislo1.format(p.rozloha)} km²`));
  const mesto = ['hl', 'hl2', 'reg', 'mesto', 'cz_mesto', 'cz_kraj_mesto'].includes(p.typ);
  otevriInfo(
    hlavicka(druh, p.name, `${druh} ${p.name}`),
    radky.length ? h('dl', { class: 'fakta' }, radky) : null,
    p.wiki ? wikiBlok(p.wiki) : h('p', { class: 'poznamka' }, 'K tomuto místu nemám článek z české Wikipedie.'),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, mesto ? 9 : 6.5), 'Přiblížit') : null);
}

function ukazKraj(id) {
  nactiCesko().then((cz) => {
    const f = cz.kraje.features.find((k) => k.properties.id === id);
    if (!f) return;
    const p = f.properties;
    vyberStat(null);
    vyberKraj(id);
    const fakta = [];
    fakta.push(fakt('Krajské město', id === 'CZ-10' ? 'Praha je samostatný kraj' : p.mesto));
    if (p.obyvatel) fakta.push(fakt('Obyvatel', popisLidi(p.obyvatel), p.rok ? h('small', {}, ` (${p.rok})`) : null));
    if (p.rozloha) fakta.push(fakt('Rozloha', `${cislo.format(p.rozloha)} km²`));
    otevriInfo(
      hlavicka('Kraj', p.name, `${p.name}. Krajské město ${p.mesto}.`),
      h('dl', { class: 'fakta' }, fakta),
      wikiBlok(p.wiki, { obrazek: false }),
      tlacitkoPriblizit(() => priletNaRamecek(bboxGeometrie(f.geometry), 9)));
  });
}

function ukazUnesco(p, lngLat) {
  const st = p.stat && stav.info[p.stat];
  const foto = p.foto ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.foto)}?width=640` : null;
  const odkazUnesco = h('p', {}, h('a', { href: `https://whc.unesco.org/en/list/${encodeURIComponent(String(p.id).replace(/\D+$/, ''))}`, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Stránka památky na webu UNESCO (anglicky) ↗'));
  otevriInfo(
    hlavicka('Památka UNESCO', p.name, `Památka UNESCO. ${p.name}`),
    foto ? h('img', { class: 'info-foto', src: foto, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }) : null,
    st ? h('dl', { class: 'fakta' }, fakt('Stát', h('button', { type: 'button', class: 'odkaz-tlacitko', onclick: () => ukazStat(p.stat, { prelet: true }) }, st.name))) : null,
    p.wiki ? wikiBlok(p.wiki, { obrazek: false, nahradni: odkazUnesco }) : odkazUnesco,
    h('p', { class: 'poznamka' }, 'Světové dědictví UNESCO jsou místa tak výjimečná, že je chrání celý svět.'),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 12), 'Přiblížit') : null);
}

function ukazZvire(p, lngLat) {
  otevriInfo(
    hlavicka('Zvíře', `${p.ikona} ${p.name}`, `${p.name}. ${p.zije}.`),
    h('dl', { class: 'fakta' }, faktSiroky('Kde žije', p.zije)),
    wikiBlok(p.wiki),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 5), 'Ukázat, kde žije') : null);
}

const relativni = new Intl.RelativeTimeFormat('cs', { numeric: 'auto' });
function ukazZemetreseni(p, lngLat) {
  const hodinZpet = (Date.now() - p.cas) / 3600e3;
  const kdy = hodinZpet < 1 ? relativni.format(-Math.max(1, Math.round(hodinZpet * 60)), 'minute')
    : hodinZpet < 48 ? relativni.format(-Math.round(hodinZpet), 'hour') : relativni.format(-Math.round(hodinZpet / 24), 'day');
  const datum = new Date(p.cas).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  otevriInfo(
    hlavicka('Zemětřesení', `Síla ${cislo1.format(p.mag)}`, `Zemětřesení o síle ${cislo1.format(p.mag)}`),
    h('dl', { class: 'fakta' },
      fakt('Kdy', kdy, h('small', {}, ` (${datum})`)),
      fakt('Hloubka', `${cislo.format(Math.round(p.hloubka))} km`),
      faktSiroky('Kde (anglicky)', p.misto || '—')),
    p.tsunami ? h('p', { class: 'varovani' }, '🌊 U tohoto zemětřesení se varovalo před vlnou tsunami.') : null,
    h('p', { class: 'poznamka' }, 'Síla (magnitudo) říká, kolik energie se uvolnilo. Od síly asi 4 lidé otřesy jasně cítí, od 7 bývají velké škody.'),
    h('p', {}, h('a', { href: p.url, target: '_blank', rel: 'noopener', class: 'odkaz' }, 'Podrobnosti na USGS (anglicky) ↗')),
    lngLat ? tlacitkoPriblizit(() => priletNaBod(lngLat, 6), 'Přiblížit') : null);
}

// ISS: karta se při otevření obnovuje s každou novou polohou.
function issNadCim(iss) {
  if (!map) return null;
  const bod = map.project([iss.lon, iss.lat]);
  const f = map.queryRenderedFeatures(bod, { layers: ['stat-vyber-plocha'] })[0];
  const id = f ? (f.id ?? f.properties.id) : null;
  return id && stav.info[id] ? stav.info[id].name : null;
}
function aktualizujIss(iss) {
  stav.iss = iss;
  if (stav.sledujIss) map.easeTo({ center: [iss.lon, iss.lat], duration: 1000 });
  if (stav.issKarta && !info.hidden) {
    const el = info.querySelector('[data-iss]');
    if (el) el.replaceChildren(...issFakta(iss));
  }
}
function issFakta(iss) {
  const nad = issNadCim(iss);
  return [
    fakt('Výška', `${cislo.format(Math.round(iss.vyska))} km`),
    fakt('Rychlost', `${cislo.format(Math.round(iss.rychlost / 100) * 100)} km/h`),
    faktSiroky('Právě letí nad', nad || 'mořem nebo místem, které není na mapě vidět'),
    faktSiroky('Na stanici je', iss.viditelnost === 'daylight' ? 'den ☀️' : 'noc 🌙'),
  ];
}
function ukazIss() {
  const iss = stav.iss;
  if (!iss) return;
  stav.issKarta = true;
  otevriInfo(
    hlavicka('Vesmírná stanice', 'ISS', 'Mezinárodní vesmírná stanice'),
    h('dl', { class: 'fakta', 'data-iss': '' }, ...issFakta(iss)),
    h('p', { class: 'poznamka' }, 'Stanice obletí Zemi asi za 92 minut – za den 16×. Bílá čárkovaná čára ukazuje, kudy letěla a poletí.'),
    h('button', {
      type: 'button', class: 'tlacitko-sekundarni',
      onclick: (e) => { stav.sledujIss = !stav.sledujIss; e.currentTarget.textContent = stav.sledujIss ? 'Přestat sledovat' : 'Sledovat ISS na mapě'; if (stav.sledujIss) map.easeTo({ center: [stav.iss.lon, stav.iss.lat], zoom: Math.min(map.getZoom(), 3.5), duration: 1200 }); },
    }, stav.sledujIss ? 'Přestat sledovat' : 'Sledovat ISS na mapě'),
    wikiBlok('Mezinárodní vesmírná stanice'));
}

function ukazClanek(p) {
  otevriInfo(
    hlavicka('Zajímavé místo · Wikipedie', p.nazev, p.nazev),
    p.popis ? h('p', { class: 'typ' }, p.popis) : null,
    wikiBlok(p.nazev));
}

function bboxGeometrie(g) {
  let w = 180, s = 90, e = -180, n = -90;
  const projdi = (c) => {
    if (typeof c[0] === 'number') {
      w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]);
    } else c.forEach(projdi);
  };
  projdi(g.coordinates);
  return [w, s, e, n];
}

// ---------------------------------------------------------------- klikání a najetí myší
const KLIKACI = [
  'iss', 'zemetreseni', 'zvirata-ikony', 'unesco-ikony',
  'hlavni-popisky', 'hlavni-body', 'hlavni2-popisky', 'hlavni2-body', 'cz-mesta-popisky', 'cz-mesta-body', 'cz-mesta-popisky-male', 'cz-mesta-body-male',
  'mesta-popisky', 'mesta-body', 'cz-vrcholy', 'vrcholy', 'vrcholy-male', 'zajimavosti',
  'cz-pohori-popisky-1', 'cz-pohori-popisky-2', 'cz-pohori-popisky-3', 'pohori-popisky', 'pohori-popisky-cz', 'cz-chranene-popisky', 'cz-niziny-popisky',
  'cz-vody-popisky', 'jezera-popisky', 'cz-reky-popisky', 'cz-reky-popisky-male', 'reky-popisky',
  'oceany-popisky', 'more-popisky', 'more-popisky-male', 'krajiny-popisky', 'ostrovy-popisky', 'svetadily-popisky',
  'staty-popisky-1', 'staty-popisky-2', 'staty-popisky-3', 'staty-popisky-4', 'cz-kraje-popisky',
  'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'reky-cary', 'cz-vody', 'cz-chranene-plochy', 'cz-kraje-plocha', 'stat-vyber-plocha',
];
const viditelne = () => KLIKACI.filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none');

function klikNaPrvek(f, e) {
  const p = f.properties;
  const l = f.layer.id;
  const bod = f.geometry.type === 'Point' ? f.geometry.coordinates : [e.lngLat.lng, e.lngLat.lat];
  if (l === 'iss') return ukazIss();
  if (l === 'zemetreseni') return ukazZemetreseni(p, bod);
  if (l === 'zvirata-ikony') return ukazZvire(p, bod);
  if (l === 'unesco-ikony') return ukazUnesco(p, bod);
  if (l === 'stat-vyber-plocha') return ukazStat(f.id ?? p.id);
  if (l === 'cz-kraje-plocha') return ukazKraj(f.id ?? p.id);
  if (l.startsWith('staty-popisky')) return ukazStat(p.id);
  if (l === 'cz-kraje-popisky') return ukazKraj(p.id);
  if (l.startsWith('cz-mesta')) {
    const kraje = new Map();
    return nactiCesko().then((cz) => {
      for (const k of cz.kraje.features) kraje.set(k.properties.id, k.properties.name);
      ukazMisto({ ...p, typ: p.typ === 'mesto' ? 'cz_mesto' : 'cz_kraj_mesto', kraj: kraje.get(p.kraj), id: null }, bod);
    });
  }
  if (l.startsWith('cz-reky')) return ukazMisto({ ...p, vrstva: 'reka' }, [e.lngLat.lng, e.lngLat.lat]);
  if (l.startsWith('reky')) return ukazMisto({ ...p, vrstva: 'reka' }, [e.lngLat.lng, e.lngLat.lat]);
  if (l.startsWith('cz-pohori-popisky')) {
    return nactiCesko().then((cz) => {
      const pp = cz.pohori.features.find((x) => x.properties.pid === p.pid)?.properties || {};
      ukazMisto({ ...p, vrstva: 'pohori', wiki: pp.wiki, vrchol: pp.vrchol }, bod);
    });
  }
  if (l === 'cz-chranene-popisky' || l === 'cz-chranene-plochy') {
    return nactiCesko().then((cz) => {
      const pp = cz.chranene.features.find((x) => x.properties.name === p.name)?.properties || p;
      ukazMisto({ ...pp, vrstva: pp.druh }, bod);
    });
  }
  if (l === 'cz-vody' || l === 'cz-vody-popisky') return ukazMisto({ ...p, vrstva: 'nadrz' }, bod);
  if (l === 'cz-niziny-popisky') return ukazMisto({ ...p, wiki: p.name }, bod);
  return ukazMisto(p, bod);
}

if (map) {
  map.on('click', (e) => {
    if (kviz.otevreny) return kviz.klik(e);
    const b = 7;
    const feats = map.queryRenderedFeatures([[e.point.x - b, e.point.y - b], [e.point.x + b, e.point.y + b]], { layers: viditelne() });
    if (!feats.length) return;
    feats.sort((a, c) => KLIKACI.indexOf(a.layer.id) - KLIKACI.indexOf(c.layer.id));
    zastavOtaceni();
    klikNaPrvek(feats[0], e);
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
    const kraj = feats.find((f) => f.layer.id === 'cz-kraje-plocha');
    const kid = kraj ? (kraj.id ?? kraj.properties.id) : null;
    if (kid !== stav.hoverKraj) {
      if (stav.hoverKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.hoverKraj }, { hover: false });
      stav.hoverKraj = kid;
      if (kid) map.setFeatureState({ source: 'cz-kraje', id: kid }, { hover: true });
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
    if (stav.hoverKraj) map.setFeatureState({ source: 'cz-kraje', id: stav.hoverKraj }, { hover: false });
    stav.hover = null;
    stav.hoverKraj = null;
  });
}

// ---------------------------------------------------------------- vyhledávání
fetch(dataUrl('staty_info.json')).then((r) => r.json()).then((d) => {
  stav.info = d;
  return fetch(dataUrl('staty_popisky.json')).then((r) => r.json());
}).then((labels) => {
  for (const f of labels.features) if (stav.info[f.properties.id]) stav.info[f.properties.id].bod = f.geometry.coordinates;
}).catch((e) => console.warn('staty_info', e));

// Do hledání přibude Česko (kraje, města, řeky, hory…), památky UNESCO a zvířata.
async function doplnkyHledani() {
  const [cz, unesco, zvirata] = await Promise.all([nactiCesko(), data('unesco.json'), data('zvirata.json')]);
  const out = [];
  const bod = (f) => f.geometry.coordinates;
  const kraje = new Map(cz.kraje.features.map((f) => [f.properties.id, f.properties.name]));
  for (const f of cz.kraje.features) {
    const bb = bboxGeometrie(f.geometry);
    const p = cz.popisky.features.find((x) => x.properties.vrstva === 'kraj' && x.properties.id === f.properties.id);
    const [lng, lat] = p ? bod(p) : [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2];
    out.push({ name: f.properties.name === 'Praha' ? 'Praha (kraj)' : f.properties.name, druh: 'kraj', lng, lat, krajId: f.properties.id, bbox: bb, vaha: 5 });
  }
  for (const f of cz.mesta.features) {
    if (f.properties.typ === 'hl') continue;
    out.push({ name: f.properties.name, druh: f.properties.typ === 'kraj' ? 'cz_kraj_mesto' : 'cz_mesto', lng: bod(f)[0], lat: bod(f)[1], pop: f.properties.pop, wiki: f.properties.wiki, kraj: kraje.get(f.properties.kraj), vaha: Math.log10(f.properties.pop + 10) });
  }
  for (const f of cz.reky.features) {
    const bb = bboxGeometrie(f.geometry);
    out.push({ name: f.properties.name, druh: 'reka', lng: (bb[0] + bb[2]) / 2, lat: (bb[1] + bb[3]) / 2, bbox: bb, wiki: f.properties.wiki, delka: f.properties.delka, usti: f.properties.usti, cesko: true, vaha: 10 - f.properties.r });
  }
  for (const f of cz.popisky.features) {
    const p = f.properties;
    if (p.vrstva === 'pohori') {
      const pp = cz.pohori.features.find((x) => x.properties.pid === p.pid)?.properties || {};
      out.push({ name: p.name, druh: 'pohori', lng: bod(f)[0], lat: bod(f)[1], wiki: pp.wiki, vrchol: pp.vrchol, cesko: true, vaha: 5 - p.r });
    } else if (p.vrstva === 'vrchol') out.push({ name: p.name, druh: 'vrchol', lng: bod(f)[0], lat: bod(f)[1], wiki: p.wiki, vyska: p.vyska, cesko: true, vaha: 1 });
    else if (p.vrstva === 'np' || p.vrstva === 'chko') {
      const pp = cz.chranene.features.find((x) => x.properties.name === p.name)?.properties || {};
      out.push({ name: p.name, druh: p.vrstva, lng: bod(f)[0], lat: bod(f)[1], wiki: pp.wiki, rozloha: pp.rozloha, cesko: true });
    } else if (p.vrstva === 'nizina') out.push({ name: p.name, druh: 'nizina', lng: bod(f)[0], lat: bod(f)[1], wiki: p.name, cesko: true });
  }
  for (const f of cz.vody.features) {
    const bb = bboxGeometrie(f.geometry);
    out.push({ name: f.properties.name, druh: 'nadrz', lng: (bb[0] + bb[2]) / 2, lat: (bb[1] + bb[3]) / 2, wiki: f.properties.wiki, rozloha: f.properties.rozloha, cesko: true });
  }
  for (const f of unesco.features) out.push({ name: f.properties.name, druh: 'unesco', lng: bod(f)[0], lat: bod(f)[1], p: f.properties, vaha: f.properties.cesky });
  const zvirataVidena = new Set();
  for (const f of zvirata.features) {
    if (zvirataVidena.has(f.properties.zid)) continue;
    zvirataVidena.add(f.properties.zid);
    out.push({ name: f.properties.name, druh: 'zvire', lng: bod(f)[0], lat: bod(f)[1], p: f.properties });
  }
  return out;
}

const hledani = new Hledani({
  input: $('#hledat'), seznam: $('#vysledky'), info: new Proxy({}, { get: (_, k) => stav.info[k] }), doplnky: doplnkyHledani,
  onVyber: (e) => {
    zastavOtaceni();
    if (e.druh === 'stat') return ukazStat(e.id, { prelet: true });
    if (e.druh === 'kraj') {
      if (!stav.vrstvy.kraje) nastavVrstvu('kraje', true);
      priletNaRamecek(e.bbox, 8.5);
      return ukazKraj(e.krajId);
    }
    const zoom = {
      hl: 10, hl2: 10, reg: 10, mesto: 10, vrchol: 9, vodopad: 10, jezero: 6, reka: 5, ocean: 2.2, more: 4, svetadil: 2,
      cz_mesto: 11, cz_kraj_mesto: 10.5, np: 9, chko: 9, nadrz: 10.5, nizina: 8, pohori: e.cesko ? 8 : 5, unesco: 12, zvire: 4,
    }[e.druh] ?? 5;
    if (e.bbox && e.bbox[2] - e.bbox[0] < 180) {
      map.fitBounds([[e.bbox[0], e.bbox[1]], [e.bbox[2], e.bbox[3]]], { padding: 80, maxZoom: e.cesko ? 9 : 7.5, duration: 1800 });
    } else map.flyTo({ center: [e.lng, e.lat], zoom, duration: 1800 });
    // Ať je hledané místo na mapě vidět, zapne se jeho vrstva.
    const vrstva = {
      reka: 'reky', jezero: 'jezera', nadrz: 'jezera', pohori: 'pohori', vrchol: 'pohori', more: 'more', ocean: 'more',
      poust: 'krajiny', krajina: 'krajiny', nizina: 'krajiny', vodopad: 'krajiny', pol: 'krajiny', proluka: 'krajiny',
      ostrov: 'ostrovy', poloostrov: 'ostrovy', mys: 'ostrovy', mesto: 'mesta', hl: 'hlavni', hl2: 'hlavni', reg: 'hlavni', svetadil: 'svetadily',
      cz_mesto: 'kraje', cz_kraj_mesto: 'kraje', np: 'chranene', chko: 'chranene', unesco: 'unesco', zvire: 'zvirata',
    }[e.druh];
    if (vrstva && !stav.vrstvy[vrstva]) nastavVrstvu(vrstva, true);
    if (e.druh === 'unesco') return ukazUnesco(e.p, [e.lng, e.lat]);
    if (e.druh === 'zvire') return ukazZvire(e.p, [e.lng, e.lat]);
    const mesto = ['hl', 'hl2', 'reg', 'mesto'].includes(e.druh);
    const czMesto = e.druh === 'cz_mesto' || e.druh === 'cz_kraj_mesto';
    ukazMisto({
      name: e.name, vrstva: mesto || czMesto ? undefined : e.druh, typ: mesto || czMesto ? e.druh : undefined, id: mesto ? e.idStatu : undefined,
      pop: e.pop, wiki: e.wiki, vyska: e.vyska, kraj: e.kraj, delka: e.delka, usti: e.usti, vrchol: e.vrchol, rozloha: e.rozloha,
    }, null);
  },
});
void hledani;

// ---------------------------------------------------------------- mapy ke stažení
async function nactiKatalog() {
  if (!stav.katalog) stav.katalog = fetch(`mapy/katalog.json${VERZE_DAT}`).then((r) => r.json());
  return stav.katalog;
}

const NOVE_DRUHY = ['slepa_mapa', 'obrysova_mapa', 'slepa_mapa_vyskova'];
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
    NOVE_DRUHY.includes(m.druh) || oblast.slozka === '08_Cesko' ? h('span', { class: 'novinka' }, 'nové') : null),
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
    const [w, s, e, n] = CESKO_BBOX;
    if (z > 5 && c.lng > w && c.lng < e && c.lat > s && c.lat < n) sl = '08_Cesko';
    else {
      let best = Infinity;
      for (const [k, o] of Object.entries(OBLASTI)) {
        if (k === '07_Cely_svet' || k === '08_Cesko') continue;
        const d = Math.hypot(((c.lng - o.center[0] + 540) % 360) - 180, c.lat - o.center[1]);
        if (d < best) { best = d; sl = k; }
      }
    }
  }
  otevriStahovani(sl);
});
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
}

// ---------------------------------------------------------------- vlastní mapa k tisku
const tisk = map ? new Tisk({ map, info: () => stav.info, cesko: nactiCesko }) : null;
$('#tisk-tlacitko').addEventListener('click', () => { zastavOtaceni(); tisk?.otevri(); });
$('#stahovani-vlastni').addEventListener('click', () => {
  $('#stahovani').close();
  zastavOtaceni();
  tisk?.otevri();
});

// ---------------------------------------------------------------- kvíz
// Během kvízu: politická mapa bez jakýchkoli názvů + jen vrstvy, na které se v tématu kliká.
const KVIZ_VRSTVY = {
  staty: [], vlajky: [], more: [],
  mesta: ['hlavni-body'],
  reky: ['reky-cary', 'cz-reky-1'],
  pohori: ['pohori-plochy', 'pohori-plochy-cz', 'cz-pohori-pasy'],
  cz_kraje: ['cz-kraje-plocha', 'cz-kraje-hranice', 'cz-reky-1'],
  cz_mesta: ['cz-kraje-hranice', 'cz-mesta-body', 'cz-reky-1'],
  cz_reky: ['cz-reky-1', 'cz-reky-2', 'cz-kraje-hranice'],
  cz_pohori: ['cz-pohori-pasy', 'cz-reky-1', 'cz-kraje-hranice'],
};
const KVIZ_SKRYT = ['mesta-body', 'hlavni2-body', 'cz-mesta-body-male', 'cz-chranene-plochy', 'cz-chranene-obrys', 'pohori-plochy', 'pohori-plochy-cz', 'cz-pohori-pasy',
  'reky-cary', 'cz-reky-1', 'cz-reky-2', 'cz-reky-3', 'cz-kraje-plocha', 'cz-kraje-hranice', 'cz-mesta-body', 'hlavni-body', 'svetadily-barvy'];
const kviz = new Kviz({
  map,
  info: () => stav.info,
  data,
  cesko: nactiCesko,
  oblasti: OBLASTI,
  zoomCeleZeme,
  priletNa: priletNaStat,
  priletNaRamecek,
  posun: posunStredu,
  zapni(tema) {
    if (!predKvizem) {
      predKvizem = { podklad: stav.podklad };
      zastavOtaceni();
      zavriInfo();
      otevriVrstvy(false);
      const input = $('#hledat');
      input.disabled = true;
      input.dataset.placeholder = input.placeholder;
      input.placeholder = 'Během kvízu se nehledá 😉';
    }
    nastavPodklad('politicka', false);
    const vidim = (l, zap) => { if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', zap ? 'visible' : 'none'); };
    for (const l of map.getStyle().layers) if (l.type === 'symbol' && !l.id.startsWith('podrobna-')) vidim(l.id, false);
    for (const l of KVIZ_SKRYT) vidim(l, false);
    for (const l of KVIZ_VRSTVY[tema] || []) vidim(l, true);
    vidim('hranice', true);
    if (tema.startsWith('cz_') || tema === 'reky' || tema === 'pohori') nactiCesko().catch(() => {});
  },
  vypni() {
    if (!predKvizem) return;
    const puvodni = predKvizem;
    predKvizem = null;
    nastavPodklad(puvodni.podklad, false);
    for (const v of Object.values(VRSTVA)) {
      if (v.vrstvy) for (const l of v.vrstvy) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', stav.vrstvy[v.id] ? 'visible' : 'none');
    }
    const input = $('#hledat');
    input.disabled = false;
    input.placeholder = input.dataset.placeholder || input.placeholder;
  },
});
window.globus.kviz = kviz;
window.globus.tisk = tisk;
$('#kviz-tlacitko').addEventListener('click', () => {
  if (!map) return;
  if (kviz.otevreny) kviz.zavri(); else kviz.otevri();
});
