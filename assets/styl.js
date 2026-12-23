// Styl mapy: zdroje, vrstvy a barevná témata pro tmavé (satelit) a světlé podklady.
const BASE = new URL('.', import.meta.url).href;          // …/assets/
export const DATA = new URL('../data/', import.meta.url).href;
// Verze dat podle obsahu – doplňuje tools/verze.py, aby po nasazení nepřišla stará data z mezipaměti.
export const VERZE_DAT = '?v=71e46fcf';
// Kolik MB zabere „Uložit do zařízení“ (doplňuje tools/verze.py).
export const VELIKOST_OFFLINE = {"zaklad": 11.4, "data": 25.1, "pravek": 2.1, "vlajky": 1.5, "vesmir": 4.3};
export const dataUrl = (soubor) => `${DATA}${soubor}${VERZE_DAT}`;

const PISMO = ['Noto Sans Regular'];
const PISMO_TUCNE = ['Noto Sans Bold'];
const PISMO_KURZIVA = ['Noto Sans Italic'];
const PRAZDNE = { type: 'FeatureCollection', features: [] };

// Včerejší den (UTC) – denní snímek Země z družice je za celý den hotový až druhý den.
export const VCERA = new Date(Date.now() - 864e5).toISOString().slice(0, 10);

// Podkladové mapy. `tema` určuje barvy popisků, `vektor` = podrobná mapa skládaná z vrstev níže.
export const PODKLADY = {
  satelit: {
    nazev: 'Satelit', popis: 'Snímky Země z vesmíru', tema: 'tmave',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 19,
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      attribution: 'Snímky © <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics',
    },
  },
  politicka: { nazev: 'Politická', popis: 'Státy barevně jako v atlase', tema: 'svetle', zdroj: null },
  podrobna: { nazev: 'Podrobná', popis: 'Města, silnice, lesy – česky (OpenStreetMap)', tema: 'svetle', zdroj: null, vektor: true },
  vcera: {
    nazev: 'Včera z vesmíru', popis: 'Snímek celé Země i s mraky (NASA)', tema: 'tmave',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 9,
      tiles: [`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${VCERA}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`],
      attribution: `<a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA GIBS</a> – VIIRS NOAA-20, ${VCERA}`,
    },
  },
  priroda: {
    nazev: 'Přírodní', popis: 'Blue Marble – krajina a mořské dno', tema: 'tmave',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 8,
      tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'],
      attribution: '<a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA Blue Marble (GIBS)</a>',
    },
  },
  noc: {
    nazev: 'Noc', popis: 'Světla měst z družice', tema: 'tmave',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 8,
      tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'],
      attribution: '<a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA Black Marble (GIBS)</a>',
    },
  },
};

// Pastelové barvy států (Natural Earth MAPCOLOR7: sousední státy mají různé číslo).
export const PASTEL = ['match', ['get', 'barva'],
  1, '#f6d7a7', 2, '#cfe6b8', 3, '#f3c2c2', 4, '#c9d9f2', 5, '#efe3a6', 6, '#d9c7ec', 7, '#bfe3df', '#e8e2d6'];
// Politická mapa pro barvoslepé (C089): stejné dělení na 7 barev (sousedé se liší), ale světlé odstíny palety
// Okabe–Ito, které se dají rozlišit i při poruchách vnímání červené a zelené.
export const PASTEL_BARVOSLEPE = ['match', ['get', 'barva'],
  1, '#f2cf7f', 2, '#a9d9f3', 3, '#7fcfb8', 4, '#f6f1a0', 5, '#7fb8d8', 6, '#eaae7f', 7, '#e5bbd2', '#e8e2d6'];
export const SVETADILY_BARVY = {
  evropa: '#5b8def', asie: '#f2b134', afrika: '#e5684f', severni_amerika: '#53b36b',
  jizni_amerika: '#a466d6', oceanie: '#2fb8c4', antarktida: '#c9d6e3',
};
const KONT_BARVA = ['match', ['get', 'kont'], ...Object.entries(SVETADILY_BARVY).flat(), '#999999'];
// Stav v kvízu (feature-state „kviz“). Pozor: `match` nad feature-state MapLibre 6 neumí – proto `case` a `==`.
// 8) Barevné plochy se při přiblížení postupně zeslabí (až zmizí) – přiblížená mapa pod nimi zůstane čitelná.
// `hodnota` je číslo nebo výraz (podle stavu prvku); od zoomu `od` do `do_` klesne na `zbytek` × hodnota.
const nasob = (hodnota, k) => (typeof hodnota === 'number' ? hodnota * k : ['*', hodnota, k]);
export const slabne = (hodnota, od = 3.5, do_ = 7, zbytek = 0) => ['interpolate', ['linear'], ['zoom'], od, hodnota, do_, nasob(hodnota, zbytek)];
export const BIOMY_PRUHLEDNOST = slabne(0.62, 3.5, 7);
const kvizJe = (hodnota) => ['==', ['feature-state', 'kviz'], hodnota];
const KVIZ_ZNACENY = ['any', kvizJe('spravne'), kvizJe('spatne'), kvizJe('cil'), kvizJe('zadani')];
const KVIZ_BARVA = ['case', kvizJe('spravne'), '#2fbf63', kvizJe('spatne'), '#ff5a4a', kvizJe('cil'), '#ffc531', kvizJe('zadani'), '#3d9bff', '#000000'];
const kvizPlocha = (id, source) => [
  { id: `${id}-plocha`, type: 'fill', source, paint: { 'fill-color': KVIZ_BARVA, 'fill-opacity': slabne(['case', KVIZ_ZNACENY, 0.6, 0], 5, 9, 0.5) } },
  { id: `${id}-obrys`, type: 'line', source, layout: { 'line-join': 'round' }, paint: { 'line-color': KVIZ_BARVA, 'line-width': ['case', KVIZ_ZNACENY, 3, 0] } },
];
const kvizCara = (id, source, sirka = 5.5, pruhledna = 1) => ({
  id, type: 'line', source, layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': KVIZ_BARVA, 'line-width': ['case', KVIZ_ZNACENY, sirka, 0], 'line-opacity': pruhledna },
});
const kvizBod = (id, source) => ({
  id, type: 'circle', source,
  paint: {
    'circle-radius': ['case', KVIZ_ZNACENY, 9, 0], 'circle-color': KVIZ_BARVA,
    'circle-stroke-color': '#ffffff', 'circle-stroke-width': ['case', KVIZ_ZNACENY, 2.5, 0],
  },
});

// Malé státy (Vatikán, Monako, ostrovní státy…): na glóbu kroužek, aby byly vidět a šly trefit prstem.
export const MALE_STATY = ['VAT', 'MCO', 'SMR', 'LIE', 'AND', 'MLT', 'SGP', 'MDV', 'SYC', 'MUS', 'COM', 'STP', 'BRB', 'GRD', 'VCT', 'LCA', 'DMA', 'ATG', 'KNA',
  'TON', 'TUV', 'NRU', 'KIR', 'MHL', 'FSM', 'PLW'];
export const STATY_PASMA = [[-1, 2.5, 0], [2.5, 3.5, 1.5], [3.5, 4.5, 2.5], [4.5, 99, 3.5]];
export const ZOOM_HLAVNICH_MEST = 2.4;
// Vlajka v popisku státu (zapíná aplikace): malá vlajka přímo v textu před názvem – posouvá se s názvem
// a nikdy ho nepřekryje. Bez vlajek jen název (výchozí).
export const VLAJKY_V_NAZVECH = {
  zap: { 'text-field': ['format', ['image', ['concat', 'vlajka-', ['get', 'id']]], { 'vertical-align': 'center' }, '  ', {}, ['get', 'name'], { 'vertical-align': 'center' }] },
  vyp: { 'text-field': ['get', 'name'] },
};
const zoomSize = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const vis = (on) => ({ visibility: on ? 'visible' : 'none' });

// Záře atmosféry jen při pohledu na celou Zemi – po přiblížení by bělila mapu.
// Na světlé (politické) mapě je slabší, jinak by přesvětlila osvětlenou stranu glóbu.
export function obloha(svetla) {
  const sila = svetla ? 0.45 : 1;
  return {
    'sky-color': '#5aa9ff', 'horizon-color': '#cfe8ff', 'fog-color': '#cfe8ff',
    'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.8, 'fog-ground-blend': 0.9,
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, sila, 2.2, sila * 0.9, 3.4, 0],
  };
}

// ---------------------------------------------------------------- podrobná mapa (OpenFreeMap)
// Vektorové dlaždice OpenStreetMap ve schématu OpenMapTiles mají i české názvy (name:cs).
const JMENO_CS = ['coalesce', ['get', 'name:cs'], ['get', 'name:latin'], ['get', 'name']];
const OMT = 'podrobna';
export const PODROBNA_VRSTVY = [];
function podrobnaVrstvy() {
  const L = (id, type, sourceLayer, def) => {
    const v = { id: `podrobna-${id}`, type, source: OMT, 'source-layer': sourceLayer, ...def, layout: { visibility: 'none', ...(def.layout || {}) } };
    PODROBNA_VRSTVY.push(v.id);
    return v;
  };
  const silnice = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
  return [
    L('les', 'fill', 'landcover', {
      filter: ['match', ['get', 'class'], ['wood', 'forest'], true, false],
      paint: { 'fill-color': '#add19e', 'fill-opacity': zoomSize(4, 0.5, 10, 0.85) },
    }),
    L('trava', 'fill', 'landcover', {
      filter: ['match', ['get', 'class'], ['grass', 'farmland', 'wetland', 'sand', 'ice', 'rock'], true, false],
      paint: {
        'fill-color': ['match', ['get', 'class'], 'grass', '#cdebb0', 'farmland', '#eef0d5', 'wetland', '#d6eddc', 'sand', '#f5e9c6', 'ice', '#ffffff', '#e5ddd3'],
        'fill-opacity': 0.8,
      },
    }),
    L('zastavba', 'fill', 'landuse', {
      minzoom: 7,
      filter: ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail', 'cemetery', 'pitch', 'stadium'], true, false],
      paint: {
        'fill-color': ['match', ['get', 'class'], ['commercial', 'retail'], '#f2dad9', 'industrial', '#ebdbe8', 'cemetery', '#aacbaf', ['pitch', 'stadium'], '#aae0cb', '#e0dfdf'],
        'fill-opacity': zoomSize(7, 0.4, 11, 1),
      },
    }),
    L('parky', 'fill', 'park', { paint: { 'fill-color': '#b9e3b4', 'fill-opacity': zoomSize(4, 0.25, 12, 0.5) } }),
    L('voda', 'fill', 'water', { filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': '#aad3df' } }),
    L('toky', 'line', 'waterway', {
      filter: ['!=', ['get', 'brunnel'], 'tunnel'], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#8cc6e8', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, ['match', ['get', 'class'], 'river', 1, 0.3], 14, ['match', ['get', 'class'], 'river', 5, ['canal'], 3, 1.2]] },
    }),
    // Budovy ve 3D – při přiblížení vyrostou do skutečné výšky (render_height z OpenStreetMap).
    L('budovy', 'fill-extrusion', 'building', {
      minzoom: 13,
      paint: {
        'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#e2d9cf', 25, '#d4c6b8', 80, '#b9a594'],
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 6]],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.88,
      },
    }),
    L('cesty-male', 'line', 'transportation', {
      minzoom: 12, filter: ['match', ['get', 'class'], ['minor', 'service'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': zoomSize(12, 1, 16, 6) },
    }),
    L('pesiny', 'line', 'transportation', {
      minzoom: 13, filter: ['match', ['get', 'class'], ['track', 'path'], true, false],
      paint: { 'line-color': '#b69e7c', 'line-width': zoomSize(13, 0.8, 16, 2), 'line-dasharray': [2, 1] },
    }),
    L('silnice-obrys', 'line', 'transportation', {
      minzoom: 6, filter: ['match', ['get', 'class'], silnice, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#b0a38f', 'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 6, ['match', ['get', 'class'], ['motorway', 'trunk'], 1.6, 0.8], 14, ['match', ['get', 'class'], ['motorway', 'trunk'], 12, 9]] },
    }),
    L('silnice', 'line', 'transportation', {
      minzoom: 6, filter: ['match', ['get', 'class'], silnice, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'class'], 'motorway', '#e892a2', 'trunk', '#f9b29c', 'primary', '#fcd6a4', 'secondary', '#f7fabf', '#ffffff'],
        'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 6, ['match', ['get', 'class'], ['motorway', 'trunk'], 1, 0.4], 14, ['match', ['get', 'class'], ['motorway', 'trunk'], 9, 7]],
      },
    }),
    L('zeleznice', 'line', 'transportation', {
      minzoom: 9, filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': '#8f8f8f', 'line-width': zoomSize(9, 0.6, 15, 2), 'line-dasharray': [3, 3] },
    }),
    L('hranice-kraju', 'line', 'boundary', {
      minzoom: 4, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#a08cb0', 'line-width': zoomSize(4, 0.6, 10, 1.6), 'line-dasharray': [3, 2] },
    }),
    L('nazvy-vod', 'symbol', 'water_name', {
      minzoom: 7, filter: ['match', ['get', 'class'], ['lake', 'bay', 'strait'], true, false],
      layout: { 'text-field': JMENO_CS, 'text-font': PISMO_KURZIVA, 'text-size': 12, 'text-max-width': 6 },
      paint: { 'text-color': '#2c6fa6', 'text-halo-color': 'rgba(255,255,255,0.8)', 'text-halo-width': 1.2 },
    }),
    L('nazvy-toku', 'symbol', 'waterway', {
      minzoom: 10, filter: ['==', ['get', 'class'], 'river'],
      layout: { 'symbol-placement': 'line', 'text-field': JMENO_CS, 'text-font': PISMO_KURZIVA, 'text-size': 12, 'symbol-spacing': 400 },
      paint: { 'text-color': '#2c6fa6', 'text-halo-color': 'rgba(255,255,255,0.8)', 'text-halo-width': 1.2 },
    }),
    L('nazvy-ulic', 'symbol', 'transportation_name', {
      minzoom: 13,
      layout: { 'symbol-placement': 'line', 'text-field': JMENO_CS, 'text-font': PISMO, 'text-size': zoomSize(13, 10, 17, 13) },
      paint: { 'text-color': '#555555', 'text-halo-color': '#ffffff', 'text-halo-width': 1.2 },
    }),
    L('vrcholy', 'symbol', 'mountain_peak', {
      minzoom: 11, filter: ['has', 'name'],
      layout: { 'text-field': ['concat', JMENO_CS, '\n', ['to-string', ['coalesce', ['get', 'ele'], '']], ' m'], 'text-font': PISMO, 'text-size': 11, 'text-max-width': 8 },
      paint: { 'text-color': '#7a4a1e', 'text-halo-color': '#ffffff', 'text-halo-width': 1.2 },
    }),
    L('mista', 'symbol', 'place', {
      minzoom: 6,
      filter: ['match', ['get', 'class'], ['city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood', 'hamlet'], true, false],
      layout: {
        'text-field': JMENO_CS, 'text-font': ['match', ['get', 'class'], ['city', 'town'], ['literal', PISMO_TUCNE], ['literal', PISMO]],
        'text-size': ['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', 'class'], 'city', 13, 'town', 11, 10], 14, ['match', ['get', 'class'], 'city', 20, 'town', 16, 13]],
        'text-max-width': 8, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
      },
      // Vesnice a části měst až po přiblížení.
      paint: {
        'text-color': '#2b2b2b', 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.4,
        'text-opacity': ['step', ['zoom'], ['match', ['get', 'class'], ['city', 'town'], 1, 0], 10, ['match', ['get', 'class'], ['city', 'town', 'village'], 1, 0], 12, 1],
      },
    }),
  ];
}

// Politická mapa po přiblížení (online): zástavba, silnice, železnice a názvy obcí z OpenStreetMap – ať není prázdná.
// Satelit a ostatní snímky: po přiblížení názvy měst, vesnic a čtvrtí z OpenStreetMap – bílé s tmavým lemem,
// ať jsou na snímku čitelné (velká města má glóbus vlastní, s tečkou).
export const SATELIT_DETAIL = [];
function satelitDetail(podrobna) {
  SATELIT_DETAIL.length = 0;
  const vzor = podrobna.find((v) => v.id === 'podrobna-mista');
  if (!vzor) return [];
  SATELIT_DETAIL.push('satelit-mista');
  return [{
    ...vzor, id: 'satelit-mista', minzoom: 8,
    filter: ['match', ['get', 'class'], ['town', 'village', 'suburb', 'quarter', 'hamlet'], true, false],
    layout: { ...vzor.layout, visibility: 'none' },
    paint: { ...vzor.paint, 'text-color': '#ffffff', 'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.7 },
  }];
}

export const POLITICKA_DETAIL = [];
const DETAIL_OD = { zastavba: 7, 'silnice-obrys': 6.5, silnice: 6.5, zeleznice: 9, mista: 7.5 };
function politickaDetail(podrobna) {
  POLITICKA_DETAIL.length = 0;
  return podrobna.filter((v) => DETAIL_OD[v.id.slice(9)] != null).map((v) => {
    const id = v.id.replace('podrobna-', 'politicka-');
    POLITICKA_DETAIL.push(id);
    const kopie = { ...v, id, minzoom: Math.max(v.minzoom || 0, DETAIL_OD[v.id.slice(9)]), layout: { ...v.layout, visibility: 'none' } };
    // Velká města má glóbus vlastní (s tečkou) – z OpenStreetMap jen menší obce, ať nejsou názvy dvakrát.
    if (id === 'politicka-mista') kopie.filter = ['match', ['get', 'class'], ['town', 'village', 'suburb', 'hamlet'], true, false];
    return kopie;
  });
}

// Souboj o mapu: území podle hráčů (feature-state „souboj“), žlutý okraj = kam může hráč táhnout, bílý = cíl tahu.
// Stejné pořadí jako BARVY_SOUBOJE v souboj.js – bez dvojice červená–zelená (rozliší je i lidé s poruchou barvocitu).
const SOUBOJ_BARVY = ['#e5484d', '#3e8ef7', '#f5a524', '#8e4ec6'];
function soubojVrstvy(id, zdroj) {
  const hrac = ['coalesce', ['feature-state', 'souboj'], -9];
  return [
    {
      id, type: 'fill', source: zdroj, layout: vis(false),
      paint: {
        'fill-color': ['match', hrac, -9, '#11161f', -1, '#f3ecdc', 0, SOUBOJ_BARVY[0], 1, SOUBOJ_BARVY[1], 2, SOUBOJ_BARVY[2], 3, SOUBOJ_BARVY[3], '#999999'],
        'fill-opacity': ['match', hrac, -9, 0.45, -1, 0.82, 0.72],
      },
    },
    {
      id: `${id}-obrys`, type: 'line', source: zdroj, layout: { ...vis(false), 'line-join': 'round' },
      paint: {
        'line-color': ['case', ['boolean', ['feature-state', 'cil'], false], '#ffffff', ['boolean', ['feature-state', 'moznost'], false], '#ffd84d', 'rgba(60, 50, 40, 0.5)'],
        'line-width': ['case', ['boolean', ['feature-state', 'cil'], false], 4, ['boolean', ['feature-state', 'moznost'], false], 3, 0.8],
      },
    },
  ];
}

// ---------------------------------------------------------------- styl
export function vytvorStyl() {
  const sources = {
    staty: { type: 'geojson', data: dataUrl('staty_hruby.json'), promoteId: 'id', tolerance: 0.45 },
    'staty-popisky': { type: 'geojson', data: dataUrl('staty_popisky.json') },
    mesta: { type: 'geojson', data: dataUrl('mesta.json'), promoteId: 'mid' },
    reky: { type: 'geojson', data: dataUrl('reky.json'), tolerance: 0.6, promoteId: 'rid' },
    jezera: { type: 'geojson', data: dataUrl('jezera.json'), tolerance: 0.5 },
    pohori: { type: 'geojson', data: dataUrl('pohori.json'), promoteId: 'pid' },
    priroda: { type: 'geojson', data: dataUrl('priroda_popisky.json') },
    sit: { type: 'geojson', data: zemepisnaSit() },
    // Česko – načte se až po přiblížení (assets/app.js → nactiCesko).
    'cz-kraje': { type: 'geojson', data: PRAZDNE, promoteId: 'id' },
    'cz-hranice': { type: 'geojson', data: PRAZDNE },
    'cz-mesta': { type: 'geojson', data: PRAZDNE, promoteId: 'cid' },
    'cz-reky': { type: 'geojson', data: PRAZDNE, promoteId: 'rid' },
    // Klepáč – „střecha Evropy“: odtud teče voda do tří moří.
    'cz-klepac': { type: 'geojson', data: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { n: 'Klepáč' }, geometry: { type: 'Point', coordinates: [16.7908, 50.1564] } }] } },
    'cz-vody': { type: 'geojson', data: PRAZDNE },
    'cz-pohori': { type: 'geojson', data: PRAZDNE, promoteId: 'pid' },
    'cz-chranene': { type: 'geojson', data: PRAZDNE },
    'cz-popisky': { type: 'geojson', data: PRAZDNE },
    // Zajímavosti a živá data – načtou se, až je někdo zapne.
    unesco: { type: 'geojson', data: PRAZDNE },
    zvirata: { type: 'geojson', data: PRAZDNE },
    jidla: { type: 'geojson', data: PRAZDNE },
    radia: { type: 'geojson', data: PRAZDNE },
    noc: { type: 'geojson', data: PRAZDNE },
    pasma: { type: 'geojson', data: PRAZDNE },
    desky: { type: 'geojson', data: PRAZDNE },
    vodopady: { type: 'geojson', data: PRAZDNE },
    olympiady: { type: 'geojson', data: PRAZDNE },
    osobnosti: { type: 'geojson', data: PRAZDNE },
    stanice: { type: 'geojson', data: PRAZDNE },
    zoo: { type: 'geojson', data: PRAZDNE },
    cyklostezky: { type: 'geojson', data: PRAZDNE, attribution: 'Cyklostezky: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a> (ODbL)' },
    zeme: { type: 'geojson', data: PRAZDNE, attribution: 'Historické země: obce © <a href="https://cuzk.gov.cz/" target="_blank" rel="noopener">ČÚZK</a> (CC BY 4.0), <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>' },
    okresy: { type: 'geojson', data: PRAZDNE, attribution: 'Okresy: © <a href="https://cuzk.gov.cz/" target="_blank" rel="noopener">ČÚZK</a> (CC BY 4.0)' },
    zeleznice: { type: 'geojson', data: PRAZDNE, attribution: 'Železnice: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a> (ODbL)' },
    'pasma-popisky': { type: 'geojson', data: PRAZDNE },
    zemetreseni: { type: 'geojson', data: PRAZDNE },
    zare: { type: 'geojson', data: PRAZDNE },
    iss: { type: 'geojson', data: PRAZDNE },
    rekordy: { type: 'geojson', data: PRAZDNE },
    udalosti: { type: 'geojson', data: PRAZDNE },
    biomy: {
      type: 'geojson', data: PRAZDNE, promoteId: 'bid',
      attribution: 'Krajiny: <a href="https://ecoregions.appspot.com/" target="_blank" rel="noopener">Ecoregions 2017 © RESOLVE</a> (CC BY 4.0)',
    },
    'biomy-body': { type: 'geojson', data: PRAZDNE },
    pasy: { type: 'geojson', data: teplotniPasy() },
    mereni: { type: 'geojson', data: PRAZDNE },
    porovnani: { type: 'geojson', data: PRAZDNE },
    skladacka: { type: 'geojson', data: PRAZDNE },
    'skladacka-hotove': { type: 'geojson', data: PRAZDNE },
    'kviz-pomoc': { type: 'geojson', data: PRAZDNE },
    'souboj-cary': { type: 'geojson', data: PRAZDNE },
    'stopy-trasa': { type: 'geojson', data: PRAZDNE },
    'vyprava-trasa': { type: 'geojson', data: PRAZDNE },
    'planeta-mista': { type: 'geojson', data: PRAZDNE },
    denik: { type: 'geojson', data: PRAZDNE },
    pravek: {
      type: 'geojson', data: PRAZDNE,
      attribution: 'Pravěké pevniny: <a href="https://www.gplates.org/" target="_blank" rel="noopener">GPlates</a>, modely Müller a kol. 2019 a Merdith a kol. 2021 (EarthByte, CC BY 4.0)',
    },
    'pravek-dino': { type: 'geojson', data: PRAZDNE },
    hrady: { type: 'geojson', data: PRAZDNE },
    dejiny: {
      type: 'geojson', data: PRAZDNE, tolerance: 0.5,
      attribution: 'Mapy minulosti: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noopener">Cliopatria</a> (Seshat, CC BY 4.0)',
    },
    'dejiny-cesko': { type: 'geojson', data: PRAZDNE },
    pocasi: { type: 'geojson', data: PRAZDNE, attribution: 'Počasí: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0)' },
    dem: {
      type: 'raster-dem', tileSize: 256, maxzoom: 14, encoding: 'terrarium',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      attribution: 'Terén: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>',
    },
    'dem-stin': {
      type: 'raster-dem', tileSize: 256, maxzoom: 12, encoding: 'terrarium',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    },
    [OMT]: {
      type: 'vector', url: 'https://tiles.openfreemap.org/planet',
      attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a>',
    },
  };
  for (const [id, p] of Object.entries(PODKLADY)) if (p.zdroj) sources[`podklad-${id}`] = p.zdroj;
  PODROBNA_VRSTVY.length = 0;

  const podrobna = podrobnaVrstvy();
  const layers = [
    { id: 'pozadi', type: 'background', paint: { 'background-color': '#0b1d33' } },
    ...Object.entries(PODKLADY).filter(([, p]) => p.zdroj).map(([id]) => ({
      id: `podklad-${id}`, type: 'raster', source: `podklad-${id}`, layout: vis(id === 'satelit'),
      paint: { 'raster-fade-duration': 200, ...(id === 'satelit' ? { 'raster-saturation': 0.08 } : {}) },
    })),
    ...podrobna,
    // Politická mapa: pastelové státy + jemný stínovaný reliéf.
    { id: 'politicka-staty', type: 'fill', source: 'staty', layout: vis(false), paint: { 'fill-color': PASTEL, 'fill-antialias': false } },
    { id: 'politicka-jezera', type: 'fill', source: 'jezera', layout: vis(false), paint: { 'fill-color': '#a8d5f2' } },
    { id: 'politicka-vody-cz', type: 'fill', source: 'cz-vody', layout: vis(false), paint: { 'fill-color': '#a8d5f2' } },
    {
      id: 'politicka-relief', type: 'hillshade', source: 'dem-stin', layout: vis(false),
      paint: { 'hillshade-exaggeration': 0.32, 'hillshade-shadow-color': 'rgba(70,52,30,0.55)', 'hillshade-highlight-color': 'rgba(255,255,255,0.25)', 'hillshade-accent-color': 'rgba(70,52,30,0.2)' },
    },
    ...politickaDetail(podrobna),
    ...satelitDetail(podrobna),
    { id: 'svetadily-barvy', type: 'fill', source: 'staty', layout: vis(false), paint: { 'fill-color': KONT_BARVA, 'fill-opacity': slabne(0.42) } },
    { id: 'pasma-plochy', type: 'fill', source: 'pasma', layout: vis(false), paint: { 'fill-color': ['case', ['==', ['get', 'pruh'], 1], 'rgba(255,214,120,0.16)', 'rgba(120,190,255,0.10)'], 'fill-opacity': slabne(1, 4, 7.5) } },
    // Přírodní krajiny (biomy) a teplotní pásy.
    { id: 'biomy-plochy', type: 'fill', source: 'biomy', layout: vis(false), paint: { 'fill-color': ['get', 'barva'], 'fill-opacity': BIOMY_PRUHLEDNOST, 'fill-antialias': false } },
    // Mapy minulosti: státy vybarvené tak, aby sousedé měli jinou barvu; velké říše čárkovaně.
    {
      id: 'dejiny-plochy', type: 'fill', source: 'dejiny', filter: ['has', 'c'],
      paint: {
        'fill-color': ['match', ['get', 'c'], 0, '#e9b9a6', 1, '#b7d7a8', 2, '#f3d58b', 3, '#a9c7e8', 4, '#d7b4d9', 5, '#f2b880', 6, '#c9dca0', '#d9d0c0'],
        'fill-opacity': slabne(0.78, 4.5, 8, 0.4),
      },
    },
    { id: 'dejiny-hranice', type: 'line', source: 'dejiny', filter: ['has', 'c'], paint: { 'line-color': 'rgba(70, 45, 25, 0.75)', 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 5, 1.2] } },
    // Tematické mapy: barvu státu nastaví aplikace přes feature-state „tema“.
    {
      id: 'tema-plochy', type: 'fill', source: 'staty', layout: vis(false),
      paint: {
        'fill-color': ['to-color', ['coalesce', ['feature-state', 'tema'], 'rgba(0,0,0,0)']],
        'fill-opacity': slabne(['case', ['!=', ['feature-state', 'tema'], null], 0.84, 0]),
      },
    },
    {
      id: 'dejiny-risse', type: 'line', source: 'dejiny', filter: ['has', 'risse'], layout: { 'line-join': 'round' },
      paint: { 'line-color': '#7a1f1f', 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.4, 5, 2.6], 'line-dasharray': [2, 1.4] },
    },
    // Dnešní Česko v mapách minulosti (I090): oranžový čárkovaný obrys – ať je v každé době vidět, kde jsme.
    {
      id: 'dejiny-cesko', type: 'line', source: 'dejiny-cesko', layout: { 'line-join': 'round' },
      paint: { 'line-color': '#f76707', 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.6, 5, 3], 'line-dasharray': [1.6, 1.2], 'line-opacity': 0.95 },
    },
    // Vybraný stát z minulosti (z karty dnešního státu) – žlutý obrys.
    {
      id: 'dejiny-vyber', type: 'line', source: 'dejiny', filter: ['==', ['get', 'id'], -1], layout: { 'line-join': 'round' },
      paint: { 'line-color': '#ffd84d', 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 2.5, 6, 5] },
    },
    {
      id: 'pasy-plochy', type: 'fill', source: 'pasy', layout: vis(false),
      paint: { 'fill-color': ['match', ['get', 'pas'], 'tropicky', '#ff7a45', 'mirny', '#58c26a', '#7cc3ff'], 'fill-opacity': slabne(0.26), 'fill-antialias': false },
    },
    { id: 'pohori-plochy', type: 'fill', source: 'pohori', layout: vis(false), filter: ['!=', ['get', 'cz'], 1], paint: { 'fill-color': '#9a6b3f', 'fill-opacity': slabne(0.16, 5, 8) } },
    { id: 'pohori-plochy-cz', type: 'fill', source: 'pohori', maxzoom: 5, layout: vis(false), filter: ['==', ['get', 'cz'], 1], paint: { 'fill-color': '#9a6b3f', 'fill-opacity': 0.16 } },
    // Pohoří Česka: rozmazaný pruh podél hřebene (v OSM jsou jen osy, ne obrysy).
    {
      id: 'cz-pohori-pasy', type: 'line', source: 'cz-pohori', minzoom: 5, filter: ['==', ['get', 'druh'], 'hlavni'],
      layout: { ...vis(false), 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#9a6b3f', 'line-opacity': 0.2, 'line-blur': zoomSize(5, 4, 9, 14), 'line-width': zoomSize(5, 10, 9, 46) },
    },
    {
      id: 'cz-chranene-plochy', type: 'fill', source: 'cz-chranene', minzoom: 5, layout: vis(false),
      paint: { 'fill-color': ['match', ['get', 'druh'], 'np', '#2fae55', '#8fd16a'], 'fill-opacity': slabne(['match', ['get', 'druh'], 'np', 0.24, 0.14], 9, 12, 0.3) },
    },
    {
      id: 'cz-chranene-obrys', type: 'line', source: 'cz-chranene', minzoom: 5, layout: vis(false),
      paint: { 'line-color': ['match', ['get', 'druh'], 'np', '#36c46a', '#a2dd7a'], 'line-width': ['match', ['get', 'druh'], 'np', 1.8, 1.1], 'line-dasharray': [3, 2] },
    },
    { id: 'jezera-plochy', type: 'fill', source: 'jezera', layout: vis(false), paint: { 'fill-color': '#7cc4f0', 'fill-opacity': slabne(0.35, 6, 9) } },
    { id: 'jezera-obrys', type: 'line', source: 'jezera', layout: vis(false), paint: { 'line-color': '#7fd3ff', 'line-width': zoomSize(1, 0.4, 6, 1.1) } },
    { id: 'cz-vody', type: 'fill', source: 'cz-vody', layout: vis(false), paint: { 'fill-color': '#7cc4f0', 'fill-opacity': slabne(0.55, 9, 12, 0.2) } },
    {
      id: 'reky-cary', type: 'line', source: 'reky', layout: { ...vis(false), 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#7fd3ff',
        'line-width': ['interpolate', ['linear'], ['zoom'],
          1, ['match', ['get', 'sr'], [1, 2], 1.1, [3, 4], 0.7, 0.4],
          5, ['match', ['get', 'sr'], [1, 2], 2.4, [3, 4], 1.7, [5, 6], 1.2, 0.8],
          9, ['match', ['get', 'sr'], [1, 2], 4, [3, 4], 3, [5, 6], 2.2, 1.5]],
        'line-opacity': ['case', ['==', ['get', 'int'], 1], 0.5, 0.95],
      },
    },
    // Řeky Česka podle důležitosti: hlavní toky hned, menší po přiblížení.
    ...[[1, 3.2], [2, 5.8], [3, 7.3]].map(([r, minzoom]) => ({
      id: `cz-reky-${r}`, type: 'line', source: 'cz-reky', minzoom, filter: ['==', ['get', 'r'], r],
      layout: { ...vis(false), 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#7fd3ff', 'line-width': zoomSize(minzoom, r === 1 ? 1.6 : 0.9, 9, r === 1 ? 4 : r === 2 ? 2.6 : 1.8) },
    })),
    // Úmoří: řeky Česka podle moře, kam z nich voda doteče (vlastnost „more“ doplní app.js).
    {
      id: 'cz-reky-umori', type: 'line', source: 'cz-reky', minzoom: 3.2, layout: { ...vis(false), 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'more'], 'S', '#4fa3ff', 'B', '#2ecc71', 'C', '#ff6b6b', '#cccccc'],
        'line-width': zoomSize(4, ['match', ['get', 'r'], 1, 2.6, 2, 1.8, 1.2], 9, ['match', ['get', 'r'], 1, 5, 2, 3.6, 2.4]),
      },
    },
    {
      id: 'cz-klepac-bod', type: 'circle', source: 'cz-klepac', minzoom: 3.2, layout: vis(false),
      paint: { 'circle-radius': 7, 'circle-color': '#ffffff', 'circle-stroke-color': '#7a5cff', 'circle-stroke-width': 3 },
    },
    {
      id: 'cz-klepac-popisek', type: 'symbol', source: 'cz-klepac', minzoom: 3.2, layout: {
        ...vis(false), 'text-field': 'Klepáč – střecha Evropy', 'text-font': PISMO_TUCNE, 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top',
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.5 },
    },
    { id: 'sit-cary', type: 'line', source: 'sit', layout: vis(false), filter: ['==', ['get', 'druh'], 'sit'], paint: { 'line-color': 'rgba(255,255,255,0.28)', 'line-width': 0.7 } },
    {
      id: 'sit-hlavni', type: 'line', source: 'sit', layout: vis(false), filter: ['!=', ['get', 'druh'], 'sit'],
      paint: { 'line-color': ['match', ['get', 'druh'], 'rovnik', '#ffcf5a', 'poledník', '#ffcf5a', '#ff9f7a'], 'line-width': 1.3, 'line-dasharray': [4, 3] },
    },
    // Tektonické desky: hranice (červeně, kde se jedna deska podsouvá pod druhou) a názvy hlavních desek.
    {
      id: 'desky-cary', type: 'line', source: 'desky', filter: ['==', ['geometry-type'], 'LineString'], layout: { ...vis(false), 'line-join': 'round' },
      paint: { 'line-color': ['case', ['==', ['get', 's'], 1], '#ff3b3b', '#ff9a3c'], 'line-width': ['case', ['==', ['get', 's'], 1], 2.2, 1.5], 'line-opacity': 0.9 },
    },
    {
      id: 'desky-popisky', type: 'symbol', source: 'desky', filter: ['has', 'n'],
      layout: { ...vis(false), 'text-field': ['get', 'n'], 'text-size': 12, 'text-font': PISMO_TUCNE, 'text-letter-spacing': 0.05, 'text-max-width': 8 },
      paint: { 'text-color': '#ffd2a1', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.4 },
    },
    { id: 'pasma-cary', type: 'line', source: 'pasma', layout: vis(false), paint: { 'line-color': 'rgba(255,214,120,0.55)', 'line-width': 0.8 } },
    { id: 'cz-kraje-hranice', type: 'line', source: 'cz-hranice', minzoom: 4.5, layout: { ...vis(false), 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-opacity': 0.55, 'line-width': zoomSize(5, 0.7, 9, 1.8), 'line-dasharray': [3, 2] } },
    { id: 'hranice', type: 'line', source: 'staty', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffe08a', 'line-opacity': 0.75, 'line-width': zoomSize(1, 0.5, 4, 1, 8, 1.8) } },
    // Kraje: neviditelná plocha pro klikání a zvýraznění vybraného kraje.
    {
      id: 'cz-kraje-plocha', type: 'fill', source: 'cz-kraje', minzoom: 4.5, layout: vis(false),
      // Žlutý nádech kraje pod myší a vybraného kraje zblízka zmizí (jinak by byla celá obrazovka do žluta).
      paint: {
        'fill-color': '#ffcf5a',
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7, ['case', ['boolean', ['feature-state', 'vybrany'], false], 0.2, ['boolean', ['feature-state', 'hover'], false], 0.08, 0],
          9, ['case', ['boolean', ['feature-state', 'vybrany'], false], 0.07, 0], 10.5, 0],
      },
    },
    // Historické země (H083): Čechy, Morava a Slezsko v barvách svých znaků (červená, modrá, zlatá) a čárkovaná hranice.
    {
      id: 'zeme-plochy', type: 'fill', source: 'zeme', filter: ['has', 'km2'], minzoom: 4, layout: vis(false),
      paint: { 'fill-color': ['match', ['get', 'id'], 'cechy', '#e85d5d', 'morava', '#4f7fd9', '#f2c230'], 'fill-opacity': 0.3 },
    },
    {
      id: 'zeme-hranice', type: 'line', source: 'zeme', filter: ['==', ['get', 'vrstva'], 'hranice'], minzoom: 4, layout: { ...vis(false), 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-opacity': 0.9, 'line-width': zoomSize(5, 1.6, 9, 3.2), 'line-dasharray': [2, 1.4] },
    },
    // Okresy Česka (H005): jemný nádech plochy (pro klepnutí) a hranice okresů; popisky se SPZ jsou výš.
    {
      id: 'okresy-plochy', type: 'fill', source: 'okresy', filter: ['has', 'km2'], minzoom: 4.5, layout: vis(false),
      paint: { 'fill-color': '#ffd27a', 'fill-opacity': 0.05 },
    },
    {
      id: 'okresy-hranice', type: 'line', source: 'okresy', filter: ['has', 'km2'], minzoom: 4.5, layout: { ...vis(false), 'line-join': 'round' },
      paint: { 'line-color': '#ffd27a', 'line-opacity': 0.8, 'line-width': zoomSize(6, 0.6, 10, 1.8) },
    },
    // Moje objevené státy z pasu (feature-state „objeveno“ nastavuje app.js).
    {
      id: 'navstivene', type: 'fill', source: 'staty', layout: vis(false),
      paint: { 'fill-color': '#ffb347', 'fill-opacity': slabne(['case', ['boolean', ['feature-state', 'navstiveno'], false], 0.5, 0]) },
    },
    {
      id: 'znalosti-plochy', type: 'fill', source: 'staty', layout: vis(false),
      paint: {
        'fill-color': ['match', ['coalesce', ['feature-state', 'znalost'], 0], 3, '#2fbf63', 2, '#ffd23f', 1, '#ff6b5a', 'rgba(0,0,0,0)'],
        'fill-opacity': slabne(['case', ['>', ['coalesce', ['feature-state', 'znalost'], 0], 0], 0.5, 0]),
      },
    },
    {
      id: 'pas-objevene', type: 'fill', source: 'staty', layout: vis(false),
      paint: { 'fill-color': '#5fd48a', 'fill-opacity': slabne(['case', ['boolean', ['feature-state', 'objeveno'], false], 0.45, 0]) },
    },
    {
      id: 'stat-vyber-plocha', type: 'fill', source: 'staty',
      // Stát pod myší a vybraný stát: žlutý nádech jen z dálky – zblízka zůstane jen obrys.
      paint: {
        'fill-color': '#ffcf5a',
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 3, ['case', ['boolean', ['feature-state', 'vybrany'], false], 0.22, ['boolean', ['feature-state', 'hover'], false], 0.1, 0],
          5.5, ['case', ['boolean', ['feature-state', 'vybrany'], false], 0.1, ['boolean', ['feature-state', 'hover'], false], 0.02, 0], 7, 0],
      },
    },
    {
      id: 'stat-vyber', type: 'line', source: 'staty', layout: { 'line-join': 'round' },
      paint: { 'line-color': '#ffcf5a', 'line-width': ['case', ['boolean', ['feature-state', 'vybrany'], false], 2.6, ['boolean', ['feature-state', 'hover'], false], 1.4, 0] },
    },
    // Noc: stín tam, kde právě nesvítí slunce (počítá assets/zive.js).
    { id: 'noc', type: 'fill', source: 'noc', layout: vis(false), paint: { 'fill-color': '#020817', 'fill-opacity': slabne(['match', ['get', 'stupen'], 0, 0.28, 1, 0.16, 0.12], 4, 8, 0.5), 'fill-antialias': false } },
    // Kvíz: zeleně správně, červeně špatně, žlutě hledané místo.
    ...kvizPlocha('kviz', 'staty'),
    ...kvizPlocha('kviz-pohori', 'pohori'),
    ...kvizPlocha('kviz-cz-kraje', 'cz-kraje'),
    ...soubojVrstvy('souboj-staty', 'staty'),
    ...soubojVrstvy('souboj-kraje', 'cz-kraje'),
    // Čára tahu v Souboji o mapu: odkud se útočí.
    {
      id: 'souboj-cara', type: 'line', source: 'souboj-cary', layout: { 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'barva'], 'line-width': 4, 'line-dasharray': [1.2, 1.2], 'line-opacity': 0.95 },
    },
    ...kvizPlocha('kviz-biomy', 'biomy'),
    // Porovnání velikosti: obrys státu, který jde přetáhnout kamkoli na glóbu.
    { id: 'porovnani-plocha', type: 'fill', source: 'porovnani', paint: { 'fill-color': '#ff9f1c', 'fill-opacity': 0.42 } },
    { id: 'porovnani-obrys', type: 'line', source: 'porovnani', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffd166', 'line-width': 2.4 } },
    kvizCara('kviz-reky', 'reky'),
    kvizCara('kviz-cz-reky', 'cz-reky'),
    kvizCara('kviz-cz-pohori', 'cz-pohori', 18, 0.75),

    // ---------------------------------------------------------------- popisky
    {
      id: 'reky-popisky', type: 'symbol', source: 'reky', minzoom: 3.2, layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': zoomSize(3, 10.5, 8, 13), 'symbol-spacing': 380, 'text-letter-spacing': 0.06,
        'symbol-sort-key': ['get', 'sr'], 'text-max-angle': 30,
      }, paint: { 'text-color': '#a8e2ff', 'text-halo-color': 'rgba(0,20,40,0.85)', 'text-halo-width': 1.4 },
    },
    ...[[6, ['<=', ['get', 'r'], 2]], [8, ['==', ['get', 'r'], 3]]].map(([minzoom, filter], i) => ({
      id: `cz-reky-popisky${i ? '-male' : ''}`, type: 'symbol', source: 'cz-reky', minzoom, filter, layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': zoomSize(6, 11, 10, 14), 'symbol-spacing': 320, 'text-letter-spacing': 0.06, 'symbol-sort-key': ['get', 'r'], 'text-max-angle': 30,
      }, paint: { 'text-color': '#a8e2ff', 'text-halo-color': 'rgba(0,20,40,0.85)', 'text-halo-width': 1.4 },
    })),
    {
      id: 'sit-popisky', type: 'symbol', source: 'sit', filter: ['has', 'name'], layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': ['case', ['has', 'stupne'], 10.5, 11], 'symbol-spacing': 420, 'text-letter-spacing': 0.04,
      }, paint: { 'text-color': ['case', ['has', 'stupne'], '#e6f0ff', '#ffdf8a'], 'text-halo-color': 'rgba(0,0,0,0.7)', 'text-halo-width': 1.2 },
    },
    {
      id: 'pasma-popisky', type: 'symbol', source: 'pasma-popisky', layout: {
        ...vis(false), 'text-field': ['get', 'text'], 'text-font': PISMO_TUCNE, 'text-size': 12, 'text-allow-overlap': false, 'text-padding': 6,
      }, paint: { 'text-color': '#ffe3a3', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.5 },
    },
    {
      id: 'oceany-popisky', type: 'symbol', source: 'priroda', filter: ['==', ['get', 'vrstva'], 'ocean'], layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(0, 12, 3, 17),
        'text-letter-spacing': 0.22, 'text-transform': 'uppercase', 'text-max-width': 7, 'text-padding': 8,
      }, paint: { 'text-color': '#9fdcff', 'text-halo-color': 'rgba(0,25,50,0.6)', 'text-halo-width': 1 },
    },
    {
      id: 'more-popisky', type: 'symbol', source: 'priroda', minzoom: 1.6,
      filter: ['all', ['==', ['get', 'vrstva'], 'more'], ['<=', ['get', 'sr'], 2]], layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(1.6, 10.5, 5, 14),
        'text-letter-spacing': 0.08, 'text-max-width': 7, 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#9fdcff', 'text-halo-color': 'rgba(0,25,50,0.7)', 'text-halo-width': 1.1 },
    },
    {
      id: 'more-popisky-male', type: 'symbol', source: 'priroda', minzoom: 3.6,
      filter: ['all', ['==', ['get', 'vrstva'], 'more'], ['>', ['get', 'sr'], 2]], layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(3.6, 10, 8, 13),
        'text-letter-spacing': 0.06, 'text-max-width': 7, 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#9fdcff', 'text-halo-color': 'rgba(0,25,50,0.7)', 'text-halo-width': 1.1 },
    },
    {
      id: 'krajiny-popisky', type: 'symbol', source: 'priroda', minzoom: 2,
      filter: ['match', ['get', 'vrstva'], ['poust', 'krajina'], true, false], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': ['interpolate', ['linear'], ['zoom'], 2, ['case', ['<=', ['get', 'sr'], 2], 12, 10], 7, ['case', ['<=', ['get', 'sr'], 2], 16, 13]],
        'text-letter-spacing': 0.1, 'text-max-width': 8, 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': ['match', ['get', 'vrstva'], 'poust', '#ffd59a', '#e6f2c9'], 'text-halo-color': 'rgba(30,20,5,0.75)', 'text-halo-width': 1.2 },
    },
    {
      id: 'biomy-popisky', type: 'symbol', source: 'biomy-body', minzoom: 1.6, layout: {
        ...vis(false), 'text-field': ['get', 'nazev'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(1.6, 10.5, 5, 13.5),
        'text-max-width': 8, 'text-padding': 6,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.4 },
    },
    {
      id: 'pasy-popisky', type: 'symbol', source: 'pasy', filter: ['==', ['geometry-type'], 'Point'], layout: {
        ...vis(false), 'text-field': ['get', 'nazev'], 'text-font': PISMO_TUCNE, 'text-size': 12.5, 'text-transform': 'uppercase',
        'text-letter-spacing': 0.12, 'text-max-width': 12, 'text-allow-overlap': false, 'text-padding': 20,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.5 },
    },
    {
      id: 'cz-niziny-popisky', type: 'symbol', source: 'cz-popisky', minzoom: 6.3, filter: ['==', ['get', 'vrstva'], 'nizina'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(6.3, 11, 9, 14),
        'text-letter-spacing': 0.1, 'text-max-width': 8,
      }, paint: { 'text-color': '#e6f2c9', 'text-halo-color': 'rgba(30,20,5,0.75)', 'text-halo-width': 1.2 },
    },
    {
      id: 'zajimavosti', type: 'symbol', source: 'priroda', minzoom: 2,
      // Póly a proláklina (vodopády jsou ve vlastní vrstvě Vodopády).
      filter: ['match', ['get', 'vrstva'], ['pol', 'proluka'], true, false], layout: {
        ...vis(false), 'icon-image': ['match', ['get', 'vrstva'], 'pol', 'ikona-pol', 'ikona-proluka'],
        'icon-size': 0.5, 'text-field': ['case', ['has', 'vyska'], ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'vyska']], ' m'], ['get', 'name']],
        'text-font': PISMO, 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.3 },
    },
    {
      id: 'ostrovy-popisky', type: 'symbol', source: 'priroda', minzoom: 2.4,
      filter: ['match', ['get', 'vrstva'], ['ostrov', 'poloostrov', 'mys'], true, false], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(2.4, 10.5, 8, 13.5),
        'text-max-width': 8, 'symbol-sort-key': ['get', 'sr'], 'text-padding': 3,
      }, paint: { 'text-color': '#ffe9c7', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.2 },
    },
    {
      id: 'jezera-popisky', type: 'symbol', source: 'priroda', minzoom: 2.6, filter: ['==', ['get', 'vrstva'], 'jezero'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': zoomSize(2.6, 10, 8, 13),
        'text-max-width': 7, 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#a8e2ff', 'text-halo-color': 'rgba(0,20,40,0.85)', 'text-halo-width': 1.3 },
    },
    {
      id: 'cz-vody-popisky', type: 'symbol', source: 'cz-vody', minzoom: 7.5, layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA, 'text-size': 11.5, 'text-max-width': 7,
      }, paint: { 'text-color': '#a8e2ff', 'text-halo-color': 'rgba(0,20,40,0.85)', 'text-halo-width': 1.3 },
    },
    {
      id: 'pohori-popisky', type: 'symbol', source: 'priroda', minzoom: 1.8,
      filter: ['all', ['==', ['get', 'vrstva'], 'pohori'], ['!=', ['get', 'cz'], 1]], layout: pohoriPopisek(['get', 'sr'], 2),
      paint: { 'text-color': '#ffd2a1', 'text-halo-color': 'rgba(40,20,0,0.8)', 'text-halo-width': 1.2 },
    },
    {
      id: 'pohori-popisky-cz', type: 'symbol', source: 'priroda', minzoom: 1.8, maxzoom: 5.5,
      filter: ['all', ['==', ['get', 'vrstva'], 'pohori'], ['==', ['get', 'cz'], 1]], layout: pohoriPopisek(['get', 'sr'], 2),
      paint: { 'text-color': '#ffd2a1', 'text-halo-color': 'rgba(40,20,0,0.8)', 'text-halo-width': 1.2 },
    },
    ...[[1, 5.5], [2, 6.4], [3, 7.4]].map(([r, minzoom]) => ({
      id: `cz-pohori-popisky-${r}`, type: 'symbol', source: 'cz-popisky', minzoom,
      filter: ['all', ['==', ['get', 'vrstva'], 'pohori'], ['==', ['get', 'r'], r]], layout: pohoriPopisek(['get', 'r'], 1),
      paint: { 'text-color': '#ffd2a1', 'text-halo-color': 'rgba(40,20,0,0.8)', 'text-halo-width': 1.2 },
    })),
    {
      id: 'vrcholy', type: 'symbol', source: 'priroda', minzoom: 2.5,
      filter: ['all', ['==', ['get', 'vrstva'], 'vrchol'], ['<=', ['get', 'sr'], 4]], layout: vrcholPopisek(0.5, 11),
      paint: { 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'vrcholy-male', type: 'symbol', source: 'priroda', minzoom: 5,
      filter: ['all', ['==', ['get', 'vrstva'], 'vrchol'], ['>', ['get', 'sr'], 4]], layout: vrcholPopisek(0.42, 10.5),
      paint: { 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'cz-vrcholy', type: 'symbol', source: 'cz-popisky', minzoom: 6.4, filter: ['==', ['get', 'vrstva'], 'vrchol'], layout: vrcholPopisek(0.46, 11),
      paint: { 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'cz-chranene-popisky', type: 'symbol', source: 'cz-popisky', minzoom: 6.4,
      filter: ['match', ['get', 'vrstva'], ['np', 'chko'], true, false], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': ['match', ['get', 'vrstva'], 'np', ['literal', PISMO_TUCNE], ['literal', PISMO_KURZIVA]],
        'text-size': ['match', ['get', 'vrstva'], 'np', 12.5, 11], 'text-max-width': 8, 'symbol-sort-key': ['get', 'r'],
      }, paint: { 'text-color': '#bdf5c8', 'text-halo-color': 'rgba(0,30,10,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'svetadily-popisky', type: 'symbol', source: 'priroda', maxzoom: 3.2, filter: ['==', ['get', 'vrstva'], 'svetadil'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(0, 15, 3, 22),
        'text-transform': 'uppercase', 'text-letter-spacing': 0.3, 'text-allow-overlap': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.55)', 'text-halo-width': 2, 'text-opacity': zoomSize(2.4, 1, 3.2, 0) },
    },
    {
      id: 'cz-kraje-popisky', type: 'symbol', source: 'cz-popisky', minzoom: 6, maxzoom: 9.5, filter: ['==', ['get', 'vrstva'], 'kraj'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-transform': 'uppercase',
        'text-size': zoomSize(6, 10, 9, 14), 'text-letter-spacing': 0.12, 'text-max-width': 8, 'text-padding': 6,
      }, paint: { 'text-color': '#ffe7b0', 'text-halo-color': 'rgba(0,0,0,0.75)', 'text-halo-width': 1.4, 'text-opacity': 0.9 },
    },
    {
      // Na celé Zemi jen jídla, která se vejdou (malé státy Evropy by se překrývaly); názvy států nikdy neschovávají.
      id: 'jidla-ikony-svet', type: 'symbol', source: 'jidla', maxzoom: 3, layout: {
        ...vis(false), 'icon-image': ['concat', 'jidlo-', ['to-string', ['get', 'jid']]], 'icon-size': zoomSize(1, 0.42, 3, 0.65),
        'icon-offset': [0, 30], 'icon-padding': 3, 'icon-ignore-placement': true,
      },
    },
    {
      // Jídla sedí pod názvem státu (posunutá ikona). Vrstva je pod názvy států, takže názvy mají přednost a název jídla se ukáže, jen když je místo.
      id: 'jidla-ikony', type: 'symbol', source: 'jidla', minzoom: 3, layout: {
        ...vis(false), 'icon-image': ['concat', 'jidlo-', ['to-string', ['get', 'jid']]], 'icon-size': zoomSize(1, 0.42, 3, 0.65, 5, 0.9),
        'icon-offset': [0, 30], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'text-field': ['step', ['zoom'], '', 3.5, ['get', 'n']], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 3.5], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 8,
      }, paint: { 'text-color': '#ffe2c4', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.4 },
    },
    // Rádia světa: zelená tečka = místo s rádii (větší = víc stanic), žlutý kroužek = odtud teď hraje rádio.
    {
      id: 'radia-body', type: 'circle', source: 'radia', layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['+', 2, ['*', 0.5, ['sqrt', ['get', 'p']]]], 6, ['+', 4.5, ['*', 1.1, ['sqrt', ['get', 'p']]]], 10, ['+', 7, ['*', 1.4, ['sqrt', ['get', 'p']]]]],
        'circle-color': '#38e07b', 'circle-opacity': 0.9, 'circle-stroke-color': 'rgba(8, 40, 20, 0.85)', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 6, 1.4],
      },
    },
    {
      id: 'radia-hraje', type: 'circle', source: 'radia', filter: ['==', ['get', 'i'], -1], layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 9, 6, 15, 10, 20], 'circle-color': 'rgba(255, 213, 74, 0.25)',
        'circle-stroke-color': '#ffd54a', 'circle-stroke-width': 3,
      },
    },
    // Kroužky malých států – jen do přiblížení, kdy už jde trefit samotný stát.
    {
      id: 'male-staty', type: 'circle', source: 'staty-popisky', minzoom: 2.3, maxzoom: 7.5, filter: ['in', ['get', 'id'], ['literal', MALE_STATY]],
      paint: {
        'circle-radius': zoomSize(2.3, 4, 4, 9, 7, 12), 'circle-color': 'rgba(255, 207, 90, 0.1)',
        'circle-stroke-color': '#ffcf5a', 'circle-stroke-width': 1.5, 'circle-stroke-opacity': 0.85,
      },
    },
    // Názvy států ve čtyřech pásmech podle velikosti – malé státy se ukážou až po přiblížení.
    ...STATY_PASMA.map(([od, doo, minzoom], i) => ({
      id: `staty-popisky-${i + 1}`, type: 'symbol', source: 'staty-popisky', minzoom,
      filter: ['all', ['>', ['get', 'minz'], od], ['<=', ['get', 'minz'], doo]],
      layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-transform': 'none',
        'text-size': ['interpolate', ['linear'], ['zoom'],
          1, ['case', ['<=', ['get', 'rank'], 2], 13.5, ['<=', ['get', 'rank'], 4], 12, 11],
          4, ['case', ['<=', ['get', 'rank'], 2], 15, ['<=', ['get', 'rank'], 4], 13, 11.5],
          7, ['case', ['<=', ['get', 'rank'], 4], 18, 15]],
        'text-letter-spacing': 0.025, 'text-max-width': 8, 'text-padding': 7,
        // Když je uprostřed popisek hlavního města (Brusel, Amsterdam…), název státu se uhne – nezmizí.
        'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.9, 'text-justify': 'auto',
        'symbol-sort-key': ['+', ['*', ['get', 'rank'], 10], ['get', 'minz']],
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.78)', 'text-halo-width': 1.6 },
    })),
    {
      id: 'mesta-body', type: 'circle', source: 'mesta', minzoom: 4, filter: ['==', ['get', 'typ'], 'mesto'], layout: vis(false),
      // Velikost tečky podle počtu obyvatel (I012): odmocnina, ať velkoměsta nepřekryjí okolí (150 tisíc → malá, 19 milionů → velká).
      paint: {
        'circle-radius': zoomSize(4, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'pop'], 150000]], 390, 2.2, 4400, 6.5], 9, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'pop'], 150000]], 390, 4, 4400, 11]),
        'circle-color': '#ffffff', 'circle-stroke-color': '#1f2937', 'circle-stroke-width': 1,
      },
    },
    {
      id: 'mesta-popisky', type: 'symbol', source: 'mesta', minzoom: 4, filter: ['==', ['get', 'typ'], 'mesto'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO, 'text-size': zoomSize(4, 10.5, 9, 13.5),
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.55, 'text-justify': 'auto',
        'symbol-sort-key': ['-', 0, ['get', 'pop']],
      }, paint: { 'text-color': '#f3f4f6', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    // Krajská a další města Česka. Praha má popisek mezi hlavními městy, tečku i tady (kvíz na ni kliká).
    ...[['', ['match', ['get', 'typ'], ['hl', 'kraj'], true, false], 5.3], ['-male', ['==', ['get', 'typ'], 'mesto'], 6.8]].flatMap(([k, filter, minzoom]) => [
      {
        id: `cz-mesta-body${k}`, type: 'circle', source: 'cz-mesta', minzoom, filter, layout: vis(false),
        paint: {
          'circle-radius': k ? 2.8 : 4.2, 'circle-color': '#ffffff',
          'circle-stroke-color': k ? '#1f2937' : '#ff5b5b', 'circle-stroke-width': k ? 1 : 1.8,
        },
      },
      {
        id: `cz-mesta-popisky${k}`, type: 'symbol', source: 'cz-mesta', minzoom, filter: k ? filter : ['==', ['get', 'typ'], 'kraj'], layout: {
          ...vis(false), 'text-field': ['get', 'name'], 'text-font': k ? PISMO : PISMO_TUCNE,
          'text-size': k ? 11 : 12.5, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
          'text-radial-offset': 0.6, 'text-justify': 'auto', 'symbol-sort-key': ['-', 0, ['get', 'pop']],
        }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.5 },
      },
    ]),
    {
      id: 'hlavni2-body', type: 'circle', source: 'mesta', minzoom: 4, filter: ['match', ['get', 'typ'], ['hl2', 'reg'], true, false],
      paint: { 'circle-radius': zoomSize(4, 3, 9, 4.5), 'circle-color': '#ffffff', 'circle-stroke-color': '#ff5b5b', 'circle-stroke-width': 1.6 },
    },
    {
      id: 'hlavni-body', type: 'circle', source: 'mesta', minzoom: ZOOM_HLAVNICH_MEST, filter: ['==', ['get', 'typ'], 'hl'],
      paint: { 'circle-radius': zoomSize(1.8, 2.2, 5, 4, 9, 5.5), 'circle-color': '#ff5b5b', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.4 },
    },
    kvizBod('kviz-mesta', 'mesta'),
    kvizBod('kviz-cz-mesta', 'cz-mesta'),
    {
      id: 'hlavni2-popisky', type: 'symbol', source: 'mesta', minzoom: 4, filter: ['match', ['get', 'typ'], ['hl2', 'reg'], true, false],
      layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO, 'text-size': zoomSize(4, 11, 10, 14),
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.6, 'text-justify': 'auto',
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.5 },
    },
    {
      id: 'hlavni-popisky', type: 'symbol', source: 'mesta', minzoom: 2.6, filter: ['==', ['get', 'typ'], 'hl'],
      layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(2.6, 10.5, 6, 13, 10, 15),
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.6, 'text-justify': 'auto',
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.5 },
    },
    // Hlavní město státu s otevřenou kartou (I002): vždy vidět – i když by ho jinak schovala vlajka nebo sousední hlavní
    // město (Vídeň a Bratislava). Filtr nastavuje aplikace při výběru státu; běžný popisek toho města se zatím schová.
    {
      id: 'hlavni-vybrane', type: 'symbol', source: 'mesta', filter: ['all', ['==', ['get', 'typ'], 'hl'], ['==', ['get', 'id'], '']],
      layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(2, 12, 6, 14, 10, 16),
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.6, 'text-justify': 'auto', 'text-allow-overlap': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.8 },
    },
    // Vlajky států bez názvů (vrstva „Vlajky u států“, když jsou názvy států vypnuté – hádej, čí je vlajka).
    // S názvy se vlajka kreslí přímo v popisku státu (VLAJKY_V_NAZVECH). Obrázky dodá aplikace, až je mapa potřebuje.
    // Je nad hlavními městy – vlajky mají přednost a popisky měst se jim uhnou.
    {
      id: 'vlajky-ikony', type: 'symbol', source: 'staty-popisky', filter: ['<=', ['get', 'minz'], ['+', ['zoom'], 1]],
      layout: {
        ...vis(false), 'icon-image': ['concat', 'vlajka-', ['get', 'id']], 'icon-padding': 3,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.9, 4, 1.1, 7, 1.4],
        'symbol-sort-key': ['+', ['*', ['get', 'rank'], 10], ['get', 'minz']],
      },
    },
    // Zajímavosti a živá data nad ostatním.
    {
      id: 'unesco-ikony', type: 'symbol', source: 'unesco', minzoom: 2.6, layout: {
        ...vis(false), 'icon-image': 'ikona-unesco', 'icon-size': zoomSize(2.6, 0.34, 6, 0.5), 'icon-padding': 2,
        'text-field': ['step', ['zoom'], '', 6, ['get', 'name']], 'text-font': PISMO, 'text-size': 11, 'text-max-width': 9,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'symbol-sort-key': ['-', 1, ['get', 'cesky']],
      }, paint: { 'text-color': '#ffe9b8', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'zvirata-ikony', type: 'symbol', source: 'zvirata', layout: {
        ...vis(false), 'icon-image': ['concat', 'zvire-', ['to-string', ['get', 'zid']]], 'icon-size': zoomSize(1, 0.5, 5, 0.8),
        'icon-padding': 1, 'text-field': ['step', ['zoom'], '', 3.5, ['get', 'name']], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 8,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.4 },
    },
    {
      id: 'vyska-barvy', type: 'color-relief', source: 'dem-stin', layout: vis(false),
      paint: {
        'color-relief-color': ['interpolate', ['linear'], ['elevation'], -8000, '#08306b', -3000, '#174a8c', -200, '#3a7bd5', 0, '#a8e6a3', 300, '#7cc36b',
          1000, '#e8d58a', 2000, '#c9a27e', 3500, '#8a5a3c', 5000, '#f2f2f2', 7000, '#ffffff'],
        'color-relief-opacity': 0.78,
      },
    },
    {
      id: 'zemetreseni', type: 'circle', source: 'zemetreseni', layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['get', 'mag'], 2.5, 3, 5, 7, 7, 15, 9, 26],
        'circle-color': ['step', ['get', 'stari'], '#ff3b30', 24, '#ff9f0a', 72, '#ffd60a'],
        'circle-opacity': 0.75, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1,
      },
    },
    // Polární záře teď (G079): rozmazané zelené tečky, čím větší šance, tím jasnější.
    {
      id: 'zare', type: 'circle', source: 'zare', layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 0, 3, 3, 11, 5, 34],
        'circle-color': ['interpolate', ['linear'], ['get', 'p'], 3, '#1f9e5a', 20, '#39e67a', 50, '#b6ff8a'],
        'circle-opacity': ['interpolate', ['linear'], ['get', 'p'], 3, 0.2, 20, 0.5, 50, 0.75],
        'circle-blur': 1,
      },
    },
    // Okresy Česka (H005): název okresu a pod ním kód ze starých SPZ (do roku 2001), třeba BN = Benešov.
    {
      id: 'okresy-popisky', type: 'symbol', source: 'okresy', filter: ['==', ['get', 'vrstva'], 'popisek'], minzoom: 5.6, layout: {
        ...vis(false), 'text-field': ['format', ['get', 'n'], {}, '\n', {}, ['get', 'spz'], { 'font-scale': 1.3 }],
        'text-font': PISMO_TUCNE, 'text-size': zoomSize(5.6, 8.5, 9, 13), 'text-max-width': 9, 'text-padding': 1,
      }, paint: { 'text-color': '#fff3d1', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // Okresní města (K159): bílá tečka, zblízka i název (data z tools/okresni_mesta.py).
    {
      id: 'okresy-mesta', type: 'circle', source: 'okresy', filter: ['==', ['get', 'vrstva'], 'mesto'], minzoom: 5.6, layout: vis(false),
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 3, 9, 5.5], 'circle-color': '#ffffff', 'circle-stroke-color': '#5a3d10', 'circle-stroke-width': 1.5 },
    },
    {
      id: 'okresy-mesta-popisky', type: 'symbol', source: 'okresy', filter: ['==', ['get', 'vrstva'], 'mesto'], minzoom: 7.2, layout: {
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO, 'text-size': 11.5, 'text-offset': [0, 0.8], 'text-anchor': 'top', 'text-optional': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.3 },
    },
    // Historické země (H083): velký název země (nad popisky okresů, ať ho nepřekryjí).
    {
      id: 'zeme-popisky', type: 'symbol', source: 'zeme', filter: ['==', ['get', 'vrstva'], 'popisek'], minzoom: 4, layout: {
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(5, 14, 8, 26), 'text-letter-spacing': 0.12,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.8 },
    },
    // Cyklostezky (H038): dálkové trasy EuroVelo, Greenways a Panevropská – každá svou barvou, značka podél čáry.
    {
      id: 'cyklo-cary', type: 'line', source: 'cyklostezky', layout: { ...vis(false), 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['match', ['get', 'ref'], 'EV7', '#ffd43b', 'EV4', '#ff922b', 'EV9', '#94d82d', 'EV13', '#ff6b6b', 'GW P-W', '#63e6be', 'GW K-M-W', '#4dabf7', '#da77f2'], 'line-width': zoomSize(5, 2, 10, 4.5), 'line-opacity': 0.9 },
    },
    {
      id: 'cyklo-popisky', type: 'symbol', source: 'cyklostezky', minzoom: 6.5, layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-font': PISMO_TUCNE, 'text-size': 11.5, 'symbol-spacing': 320,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.6 },
    },
    // Železnice Česka (H040): hlavní tratě jako kolej (tmavá čára s bílými pražci) a velká nádraží.
    {
      id: 'zeleznice-cary', type: 'line', source: 'zeleznice', filter: ['==', ['geometry-type'], 'LineString'], layout: { ...vis(false), 'line-join': 'round' },
      paint: { 'line-color': '#7a2e2e', 'line-width': zoomSize(5, 1.6, 10, 4) },
    },
    {
      id: 'zeleznice-prazce', type: 'line', source: 'zeleznice', filter: ['==', ['geometry-type'], 'LineString'], minzoom: 7, layout: vis(false),
      paint: { 'line-color': '#f3e9d6', 'line-width': zoomSize(7, 0.8, 10, 1.6), 'line-dasharray': [1.5, 2.5] },
    },
    {
      id: 'zeleznice-nadrazi', type: 'circle', source: 'zeleznice', filter: ['==', ['geometry-type'], 'Point'], layout: vis(false),
      paint: { 'circle-radius': zoomSize(5, 4.5, 10, 8), 'circle-color': '#ffffff', 'circle-stroke-color': '#7a2e2e', 'circle-stroke-width': 3 },
    },
    {
      id: 'zeleznice-nadrazi-popisky', type: 'symbol', source: 'zeleznice', filter: ['==', ['geometry-type'], 'Point'], minzoom: 6.2, layout: {
        // Bez emoji – písma mapy znaky emoji nemají (glyfy by se hledaly marně).
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      }, paint: { 'text-color': '#ffe3e3', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // ZOO v Česku: zelené kroužky s názvem.
    {
      id: 'zoo-body', type: 'circle', source: 'zoo', layout: vis(false),
      paint: { 'circle-radius': zoomSize(5, 5, 9, 8), 'circle-color': '#5fd48a', 'circle-stroke-color': '#0d3b1e', 'circle-stroke-width': 2 },
    },
    {
      id: 'zoo-popisky', type: 'symbol', source: 'zoo', minzoom: 6, layout: {
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      }, paint: { 'text-color': '#c9f7d9', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // Polární stanice v Antarktidě: česká Mendelova stanice červeně, ostatní ledově modře.
    {
      id: 'stanice-body', type: 'circle', source: 'stanice', layout: vis(false),
      paint: { 'circle-radius': 7, 'circle-color': ['case', ['==', ['get', 'cz'], 1], '#ff4d4d', '#bfe6ff'], 'circle-stroke-color': '#0b2a4a', 'circle-stroke-width': 2 },
    },
    {
      id: 'stanice-popisky', type: 'symbol', source: 'stanice', layout: {
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      }, paint: { 'text-color': '#e6f6ff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // Slavní Češi: zlaté kroužky v místech narození (víc lidí na jednom místě = větší kroužek).
    {
      id: 'osobnosti-body', type: 'circle', source: 'osobnosti', layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['get', 'pocet'], 1, 6, 10, 11], 'circle-color': '#ffd166',
        'circle-stroke-color': '#7a4b00', 'circle-stroke-width': 1.5,
      },
    },
    {
      id: 'osobnosti-popisky', type: 'symbol', source: 'osobnosti', layout: {
        ...vis(false), 'text-field': ['get', 'popisek'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      }, paint: { 'text-color': '#ffe8a8', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // Olympijské hry: oranžově letní, modře zimní, fialově obojí (Peking); popisek s roky.
    {
      id: 'olympiady-body', type: 'circle', source: 'olympiady', layout: vis(false),
      paint: {
        'circle-radius': zoomSize(1, 4.5, 5, 7), 'circle-color': ['match', ['get', 'druh'], 'letni', '#ff9f43', 'zimni', '#74c0fc', '#c084fc'],
        'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5,
      },
    },
    {
      id: 'olympiady-popisky', type: 'symbol', source: 'olympiady', layout: {
        ...vis(false), 'text-field': ['get', 'popisek'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      }, paint: { 'text-color': '#ffe3b3', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    // Vodopády: modré kroužky (čím vyšší vodopád, tím větší) a jméno s výškou.
    {
      id: 'vodopady-body', type: 'circle', source: 'vodopady', layout: vis(false),
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['get', 'v'], 0, 4.5, 100, 6.5, 1000, 11],
        'circle-color': '#4fb3ff', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5,
      },
    },
    {
      id: 'vodopady-popisky', type: 'symbol', source: 'vodopady', layout: {
        ...vis(false), 'text-field': ['concat', ['get', 'n'], '\n', ['to-string', ['get', 'v']], ' m'], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9,
      }, paint: { 'text-color': '#bfe6ff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    {
      id: 'udalosti-ikony', type: 'symbol', source: 'udalosti', layout: {
        ...vis(false), 'icon-image': ['concat', 'udalost-', ['get', 'uid']], 'icon-size': zoomSize(1, 0.55, 5, 0.8), 'icon-allow-overlap': true,
        'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 11.5, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true,
      }, paint: { 'text-color': '#ffb38a', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    {
      id: 'rekordy-ikony', type: 'symbol', source: 'rekordy', layout: {
        ...vis(false), 'icon-image': ['concat', 'rekord-', ['to-string', ['get', 'rid']]], 'icon-size': zoomSize(1, 0.5, 5, 0.75), 'icon-padding': 1,
        'text-field': ['step', ['zoom'], '', 3, ['get', 'nazev']], 'text-font': PISMO_TUCNE, 'text-size': 11.5,
        'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9,
        'symbol-sort-key': ['match', ['get', 'skupina'], 'svet', 0, 1],
      }, paint: { 'text-color': '#ffe08a', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.4 },
    },
    {
      id: 'slunce', type: 'symbol', source: 'noc', filter: ['all', ['==', ['geometry-type'], 'Point'], ['has', 'slunce']], layout: {
        ...vis(false), 'icon-image': 'ikona-slunce', 'icon-size': 0.62, 'icon-allow-overlap': true, 'icon-ignore-placement': true,
      },
    },
    // Světla měst na noční straně (I043): rozmazané žluté tečky, větší u velkoměst.
    {
      id: 'noc-svetla', type: 'circle', source: 'noc', filter: ['has', 'svetlo'], layout: vis(false),
      paint: {
        'circle-color': '#ffd36e', 'circle-blur': 0.7, 'circle-opacity': 0.85,
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['*', 1.4, ['get', 'svetlo']], 5, ['*', 3.5, ['get', 'svetlo']]],
      },
    },
    { id: 'iss-draha', type: 'line', source: 'iss', filter: ['==', ['geometry-type'], 'LineString'], layout: vis(false), paint: { 'line-color': '#ffffff', 'line-width': 1.6, 'line-dasharray': [2, 2], 'line-opacity': 0.8 } },
    {
      id: 'iss', type: 'symbol', source: 'iss', filter: ['==', ['geometry-type'], 'Point'], layout: {
        // Vedle ISS i Hubble a čínská stanice Tchien-kung (I037).
        ...vis(false), 'icon-image': ['match', ['get', 'druh'], 'hubble', 'ikona-hubble', 'ikona-iss'], 'icon-size': ['match', ['get', 'druh'], 'iss', 0.6, 0.48],
        'icon-allow-overlap': true, 'icon-ignore-placement': true,
        'text-field': ['match', ['get', 'druh'], 'hubble', 'Hubble', 'tiangong', 'Tchien-kung', 'ISS'], 'text-font': PISMO_TUCNE, 'text-size': 12,
        'text-offset': [0, 1.6], 'text-anchor': 'top', 'text-allow-overlap': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.5 },
    },
  ];

  // Měření vzdálenosti a pomůcky kvízu „Kde to je?“ (čára od kliknutí k cíli).
  layers.push(
    { id: 'mereni-plocha', type: 'fill', source: 'mereni', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#ffd166', 'fill-opacity': 0.28 } },
    { id: 'mereni-cara', type: 'line', source: 'mereni', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffd166', 'line-width': 3, 'line-dasharray': [2, 1.5] } },
    { id: 'mereni-body', type: 'circle', source: 'mereni', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#ffd166', 'circle-stroke-color': '#1f2937', 'circle-stroke-width': 2 } },
    {
      id: 'mereni-popisek', type: 'symbol', source: 'mereni', filter: ['has', 'text'], layout: {
        'text-field': ['get', 'text'], 'text-font': PISMO_TUCNE, 'text-size': 13, 'text-offset': [0, -1.3], 'text-allow-overlap': true, 'text-ignore-placement': true,
      }, paint: { 'text-color': '#1f2937', 'text-halo-color': '#ffd166', 'text-halo-width': 3 },
    },
    {
      id: 'porovnani-popisek', type: 'symbol', source: 'porovnani', filter: ['has', 'popisek'], layout: {
        'text-field': ['get', 'popisek'], 'text-font': PISMO_TUCNE, 'text-size': 13, 'symbol-placement': 'point', 'text-allow-overlap': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(120,60,0,0.9)', 'text-halo-width': 2 },
    },
    // Skládačka: hotové dílky zeleně, ten, který se právě táhne, oranžově.
    { id: 'skladacka-hotove-plocha', type: 'fill', source: 'skladacka-hotove', filter: ['==', ['get', 'druh'], 'dilek'], paint: { 'fill-color': '#5fd48a', 'fill-opacity': 0.55 } },
    { id: 'skladacka-hotove-obrys', type: 'line', source: 'skladacka-hotove', filter: ['==', ['get', 'druh'], 'dilek'], paint: { 'line-color': '#effff4', 'line-width': 1.4 } },
    { id: 'skladacka-plocha', type: 'fill', source: 'skladacka', filter: ['==', ['get', 'druh'], 'dilek'], paint: { 'fill-color': '#ff9f1c', 'fill-opacity': 0.7 } },
    {
      id: 'skladacka-obrys', type: 'line', source: 'skladacka', filter: ['==', ['get', 'druh'], 'dilek'], layout: { 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 2.6 },
    },
    {
      id: 'skladacka-popisky', type: 'symbol', source: 'skladacka-hotove', filter: ['==', ['get', 'druh'], 'popisek'], layout: {
        'text-field': ['get', 'nazev'], 'text-font': PISMO_TUCNE, 'text-size': 12, 'text-max-width': 8, 'text-padding': 2,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(10,60,30,0.9)', 'text-halo-width': 1.6 },
    },
    {
      id: 'skladacka-popisek', type: 'symbol', source: 'skladacka', filter: ['==', ['get', 'druh'], 'popisek'], layout: {
        'text-field': ['get', 'nazev'], 'text-font': PISMO_TUCNE, 'text-size': 14, 'text-allow-overlap': true, 'text-ignore-placement': true,
        'text-anchor': 'bottom', 'text-offset': [0, -0.9],
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(120,60,0,0.95)', 'text-halo-width': 2 },
    },
    // Tvar rekordu po odpovědi (celá řeka, stát, poušť…) – žlutě, pod čárou od kliknutí.
    {
      id: 'kviz-pomoc-tvar-plocha', type: 'fill', source: 'kviz-pomoc',
      filter: ['all', ['==', ['get', 'druh'], 'tvar'], ['in', ['geometry-type'], ['literal', ['Polygon', 'MultiPolygon']]]],
      paint: { 'fill-color': '#ffd84d', 'fill-opacity': 0.3 },
    },
    { id: 'kviz-pomoc-tvar', type: 'line', source: 'kviz-pomoc', filter: ['==', ['get', 'druh'], 'tvar'], paint: { 'line-color': '#ffd84d', 'line-width': zoomSize(1, 2.5, 6, 4.5) } },
    { id: 'kviz-pomoc-cara', type: 'line', source: 'kviz-pomoc', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'druh'], 'tvar']], paint: { 'line-color': '#ffffff', 'line-width': 2.5, 'line-dasharray': [2, 2] } },
    // Počasí teď u hlavních měst (Česko má přednost, ať je vidět u nás).
    {
      id: 'pocasi-ikony', type: 'symbol', source: 'pocasi',
      layout: {
        ...vis(false), 'icon-image': ['concat', 'pocasi-', ['get', 'typ']], 'icon-size': 0.9, 'symbol-sort-key': ['-', 1, ['get', 'cz']],
        'text-field': ['concat', ['to-string', ['get', 't']], '°'], 'text-font': PISMO_TUCNE, 'text-size': 13, 'text-offset': [0, 1.25], 'text-anchor': 'top',
        'icon-padding': 4,
      },
      paint: {
        'text-color': ['interpolate', ['linear'], ['get', 't'], -20, '#9fd0ff', 0, '#e8f6ff', 15, '#fff3c4', 25, '#ffc96b', 35, '#ff8a5c'],
        'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.6,
      },
    },
    // Objevné plavby: trasa lodi.
    {
      id: 'vyprava-trasa-zbyva', type: 'line', source: 'vyprava-trasa', filter: ['==', ['get', 'druh'], 'zbyva'], layout: { 'line-cap': 'round' },
      paint: { 'line-color': 'rgba(255, 255, 255, 0.7)', 'line-width': 2, 'line-dasharray': [1.5, 2] },
    },
    {
      id: 'vyprava-trasa-hotovo', type: 'line', source: 'vyprava-trasa', filter: ['==', ['get', 'druh'], 'hotovo'], layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffd45c', 'line-width': 3.5 },
    },
    // Stopovačka: kudy letěl papoušek.
    {
      id: 'stopy-cara', type: 'line', source: 'stopy-trasa', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round' },
      paint: { 'line-color': '#ffb02e', 'line-width': 3, 'line-dasharray': [1.2, 1.6] },
    },
    {
      id: 'stopy-body', type: 'circle', source: 'stopy-trasa', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 6, 'circle-color': '#ffb02e', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 },
    },
    // Hrady, zámky a zříceniny Česka (známější mají přednost, popisky až po přiblížení).
    {
      id: 'hrady-ikony', type: 'symbol', source: 'hrady', minzoom: 5.2,
      layout: {
        ...vis(false),
        'icon-image': ['match', ['get', 'typ'], 'zřícenina', 'hrad-zricenina', 'zámek', 'hrad-zamek', 'hrad a zámek', 'hrad-hradzamek', 'hrad-hrad'],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 5.2, 0.62, 9, 0.95], 'icon-padding': 1, 'symbol-sort-key': ['-', 0, ['get', 'linky']],
        'text-field': ['step', ['zoom'], '', 8.4, ['get', 'n']], 'text-font': PISMO_TUCNE, 'text-size': 11.5, 'text-offset': [0, 1.3], 'text-anchor': 'top',
        'text-optional': true, 'text-max-width': 8,
      },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.5 },
    },
    // Pravěká Země: pevniny v minulosti, superkontinenty a dinosauři.
    { id: 'pravek-zeme', type: 'fill', source: 'pravek', filter: ['!', ['has', 'popisek']], layout: vis(false), paint: { 'fill-color': '#7fa35a', 'fill-opacity': 0.95 } },
    { id: 'pravek-pobrezi', type: 'line', source: 'pravek', filter: ['!', ['has', 'popisek']], layout: vis(false), paint: { 'line-color': '#e8dcae', 'line-width': 1.1 } },
    {
      id: 'pravek-popisky', type: 'symbol', source: 'pravek', filter: ['has', 'popisek'],
      layout: { ...vis(false), 'text-field': ['get', 'popisek'], 'text-font': PISMO_TUCNE, 'text-size': 22, 'text-letter-spacing': 0.25, 'text-allow-overlap': true },
      paint: { 'text-color': '#fff6d8', 'text-halo-color': 'rgba(40, 30, 10, 0.75)', 'text-halo-width': 2 },
    },
    {
      id: 'pravek-dino-ikony', type: 'symbol', source: 'pravek-dino',
      layout: {
        ...vis(false), 'icon-image': ['concat', 'dino-', ['to-string', ['get', 'did']]], 'icon-allow-overlap': true, 'icon-size': 1,
        'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 12, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true,
      },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.5 },
    },
    // Můj deník cestovatele: ✓ = byl/a jsem tu, ⭐ = chci se tam podívat.
    {
      id: 'denik-body', type: 'circle', source: 'denik',
      paint: {
        'circle-radius': 8, 'circle-color': ['match', ['get', 'druh'], 'byl', '#2fbf63', 'domov', '#4fb3ff', 'rodina', '#ff7eb6', 'oblibene', '#ff5d5d', 'planeta', '#9359df', '#ffc531'],
        // Místo s fotkou nebo kresbou v deníku (I058): zlatý kroužek.
        'circle-stroke-color': ['case', ['to-boolean', ['get', 'foto']], '#ffd166', '#ffffff'], 'circle-stroke-width': ['case', ['to-boolean', ['get', 'foto']], 3.6, 2.2],
      },
    },
    {
      id: 'denik-popisky', type: 'symbol', source: 'denik',
      layout: {
        'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 12.5, // značky ✓/★ písmo glóbu nemá – druh ukazuje barva tečky
        'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9,
      },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.6 },
    },
    // Měsíc a Mars: zajímavá místa a přistání sond (povrch se přidá až při přepnutí planety).
    {
      id: 'planeta-mista-body', type: 'circle', source: 'planeta-mista', layout: vis(false),
      paint: {
        'circle-radius': 6.5, 'circle-color': ['match', ['get', 'druh'], 'pristani', '#ff9f2e', '#ffffff'],
        'circle-stroke-color': '#1a1a1a', 'circle-stroke-width': 1.5,
      },
    },
    {
      id: 'planeta-mista-popisky', type: 'symbol', source: 'planeta-mista',
      layout: {
        ...vis(false), 'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-size': 13, 'text-offset': [0, 0.9], 'text-anchor': 'top',
        'text-max-width': 8,
      },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0, 0, 0, 0.85)', 'text-halo-width': 1.6 },
    },
    {
      id: 'dejiny-popisky', type: 'symbol', source: 'dejiny', filter: ['has', 'popisek'],
      layout: {
        'text-field': ['get', 'n'], 'text-font': PISMO_TUCNE, 'text-max-width': 7, 'symbol-sort-key': ['-', 0, ['get', 'km2']],
        'text-size': ['interpolate', ['linear'], ['get', 'km2'], 20000, 10.5, 500000, 12.5, 3000000, 15],
        'text-padding': 3,
      },
      paint: { 'text-color': '#2b1a0c', 'text-halo-color': 'rgba(255, 248, 232, 0.9)', 'text-halo-width': 1.6 },
    },
    // Dobová jména měst v Mapách minulosti (I091): Vindobona (Vídeň), Cařihrad (Istanbul)… – body přidává dejiny.js.
    {
      id: 'dejiny-mesta-body', type: 'circle', source: 'dejiny', filter: ['has', 'mesto'], minzoom: 2.2,
      paint: { 'circle-radius': 3.5, 'circle-color': '#8c1c13', 'circle-stroke-color': '#fff8e8', 'circle-stroke-width': 1.5 },
    },
    {
      id: 'dejiny-mesta', type: 'symbol', source: 'dejiny', filter: ['has', 'mesto'], minzoom: 2.2,
      layout: {
        'text-field': ['format', ['get', 'mesto'], {}, '\n', {}, ['concat', '(', ['get', 'dnes'], ')'], { 'font-scale': 0.82 }],
        'text-font': PISMO_KURZIVA, 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.5], 'text-max-width': 9, 'text-optional': true,
      },
      paint: { 'text-color': '#8c1c13', 'text-halo-color': 'rgba(255, 248, 232, 0.92)', 'text-halo-width': 1.5 },
    },
    {
      id: 'kviz-pomoc-body', type: 'circle', source: 'kviz-pomoc', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 7, 'circle-color': ['match', ['get', 'druh'], ['cil', 'klik-ok'], '#2fbf63', '#ff5a4a'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 },
    },
  );

  return {
    version: 8,
    name: 'Glóbus',
    projection: { type: 'globe' },
    glyphs: `${BASE}fonts/{fontstack}/{range}.pbf`,
    sky: obloha(false),
    // Světlo vůči obrazovce: Země je vždy hezky nasvícená zleva shora, ať se točí jakkoli.
    light: { anchor: 'viewport', position: [1.5, 200, 40] },
    sources,
    layers,
  };
}

function pohoriPopisek(dulezitost, hranice) {
  return {
    ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-transform': 'uppercase',
    'text-size': ['interpolate', ['linear'], ['zoom'], 1.8, ['case', ['<=', dulezitost, hranice], 10.5, 9], 7, ['case', ['<=', dulezitost, hranice], 15, 12]],
    'text-letter-spacing': 0.25, 'text-rotate': ['coalesce', ['get', 'rot'], 0], 'text-rotation-alignment': 'map',
    'text-max-width': 30, 'symbol-sort-key': dulezitost,
  };
}

function vrcholPopisek(ikona, pismo) {
  return {
    ...vis(false), 'icon-image': 'ikona-vrchol', 'icon-size': ikona,
    'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'vyska']], ' m'],
    'text-font': PISMO, 'text-size': pismo, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'symbol-sort-key': ['coalesce', ['get', 'sr'], 0],
  };
}

// Barvy, které se liší podle tmavého / světlého podkladu: [vrstva, vlastnost, tmavé, světlé].
const REKY_POPISKY = ['reky-popisky', 'cz-reky-popisky', 'cz-reky-popisky-male', 'jezera-popisky', 'cz-vody-popisky'];
const POHORI_POPISKY = ['pohori-popisky', 'pohori-popisky-cz', 'cz-pohori-popisky-1', 'cz-pohori-popisky-2', 'cz-pohori-popisky-3'];
const VRCHOLY = ['vrcholy', 'vrcholy-male', 'cz-vrcholy'];
export const TEMA = [
  ...STATY_PASMA.flatMap((_, i) => [
    [`staty-popisky-${i + 1}`, 'text-color', '#ffffff', '#3b2f2a'],
    [`staty-popisky-${i + 1}`, 'text-halo-color', 'rgba(0,0,0,0.78)', 'rgba(255,255,255,0.85)'],
  ]),
  ...['hlavni-popisky', 'hlavni-vybrane', 'hlavni2-popisky', 'cz-mesta-popisky', 'cz-mesta-popisky-male'].flatMap((l) => [
    [l, 'text-color', '#ffffff', '#1f2937'],
    [l, 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ]),
  ['mesta-popisky', 'text-color', '#f3f4f6', '#374151'],
  ['mesta-popisky', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['hranice', 'line-color', '#ffe08a', '#8a7a8f'],
  ['male-staty', 'circle-stroke-color', '#ffcf5a', '#b45309'],
  ['hranice', 'line-opacity', 0.75, 0.9],
  ['cz-kraje-hranice', 'line-color', '#ffffff', '#8a7a8f'],
  ['cz-kraje-hranice', 'line-opacity', 0.55, 0.8],
  ['cz-kraje-popisky', 'text-color', '#ffe7b0', '#7a5a3a'],
  ['cz-kraje-popisky', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.85)'],
  ['okresy-hranice', 'line-color', '#ffd27a', '#9a6a1a'],
  ['zeme-hranice', 'line-color', '#ffffff', '#4a3a2a'],
  ['zeme-popisky', 'text-color', '#ffffff', '#2a2320'],
  ['zeme-popisky', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['okresy-popisky', 'text-color', '#fff3d1', '#5a3d10'],
  ['okresy-popisky', 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ['okresy-mesta-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['okresy-mesta-popisky', 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ['reky-cary', 'line-color', '#7fd3ff', '#3f8fd2'],
  ...[1, 2, 3].map((r) => [`cz-reky-${r}`, 'line-color', '#7fd3ff', '#3f8fd2']),
  ['jezera-plochy', 'fill-color', '#7cc4f0', '#a9d6f5'],
  ['jezera-plochy', 'fill-opacity', 0.35, 1],
  ['cz-vody', 'fill-color', '#7cc4f0', '#a9d6f5'],
  ['cz-vody', 'fill-opacity', 0.55, 1],
  ['jezera-obrys', 'line-color', '#7fd3ff', '#5aa2d8'],
  ...REKY_POPISKY.flatMap((l) => [
    [l, 'text-color', '#a8e2ff', '#1f5f99'],
    [l, 'text-halo-color', 'rgba(0,20,40,0.85)', 'rgba(255,255,255,0.85)'],
  ]),
  ['oceany-popisky', 'text-color', '#9fdcff', '#2c6fa6'],
  ['oceany-popisky', 'text-halo-color', 'rgba(0,25,50,0.6)', 'rgba(255,255,255,0.6)'],
  ['more-popisky', 'text-color', '#9fdcff', '#2c6fa6'],
  ['more-popisky', 'text-halo-color', 'rgba(0,25,50,0.7)', 'rgba(255,255,255,0.7)'],
  ['more-popisky-male', 'text-color', '#9fdcff', '#2c6fa6'],
  ['more-popisky-male', 'text-halo-color', 'rgba(0,25,50,0.7)', 'rgba(255,255,255,0.7)'],
  ...POHORI_POPISKY.flatMap((l) => [
    [l, 'text-color', '#ffd2a1', '#7a4a1e'],
    [l, 'text-halo-color', 'rgba(40,20,0,0.8)', 'rgba(255,255,255,0.8)'],
  ]),
  ...['pohori-plochy', 'pohori-plochy-cz'].map((l) => [l, 'fill-opacity', 0.16, 0.22]),
  ['cz-pohori-pasy', 'line-opacity', 0.2, 0.3],
  ...VRCHOLY.flatMap((l) => [
    [l, 'text-color', '#ffe2c2', '#5b3714'],
    [l, 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ]),
  ['krajiny-popisky', 'text-color', ['match', ['get', 'vrstva'], 'poust', '#ffd59a', '#e6f2c9'], ['match', ['get', 'vrstva'], 'poust', '#9a5b12', '#4f6b2a']],
  ['krajiny-popisky', 'text-halo-color', 'rgba(30,20,5,0.75)', 'rgba(255,255,255,0.85)'],
  ['cz-niziny-popisky', 'text-color', '#e6f2c9', '#4f6b2a'],
  ['cz-niziny-popisky', 'text-halo-color', 'rgba(30,20,5,0.75)', 'rgba(255,255,255,0.85)'],
  ['cz-chranene-popisky', 'text-color', '#bdf5c8', '#1f6b35'],
  ['cz-chranene-popisky', 'text-halo-color', 'rgba(0,30,10,0.8)', 'rgba(255,255,255,0.85)'],
  ['ostrovy-popisky', 'text-color', '#ffe9c7', '#5b4636'],
  ['ostrovy-popisky', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.85)'],
  ['zajimavosti', 'text-color', '#ffffff', '#1f2937'],
  ['zajimavosti', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.9)'],
  ['unesco-ikony', 'text-color', '#ffe9b8', '#6b3b00'],
  ['unesco-ikony', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['zvirata-ikony', 'text-color', '#ffffff', '#1f2937'],
  ['zvirata-ikony', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['jidla-ikony', 'text-color', '#ffe2c4', '#7a3410'],
  ['jidla-ikony', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['sit-cary', 'line-color', 'rgba(255,255,255,0.28)', 'rgba(40,70,110,0.28)'],
  ['sit-popisky', 'text-color', '#ffdf8a', '#8a4b00'],
  ['sit-popisky', 'text-halo-color', 'rgba(0,0,0,0.7)', 'rgba(255,255,255,0.85)'],
  ['pasma-cary', 'line-color', 'rgba(255,214,120,0.55)', 'rgba(150,90,0,0.45)'],
  ['pasma-popisky', 'text-color', '#ffe3a3', '#6b3d00'],
  ['pasma-popisky', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['biomy-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['biomy-popisky', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.85)'],
  ['biomy-plochy', 'fill-opacity', 0.62, 0.8],
  ['pasy-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['pasy-popisky', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.85)'],
  ['rekordy-ikony', 'text-color', '#ffe08a', '#7a4a00'],
  ['rekordy-ikony', 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ['svetadily-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['svetadily-popisky', 'text-halo-color', 'rgba(0,0,0,0.55)', 'rgba(255,255,255,0.75)'],
];

// Teplotní pásy: tropický mezi obratníky, mírné mezi obratníky a polárními kruhy, studené za polárními kruhy.
// Souřadnice slovy: 50,1° s. š. / 14,4° v. d.
export const souradniceText = (hodnota, osa) => {
  const v = Math.round(Math.abs(hodnota) * 10) / 10;
  const cislo = String(v).replace('.', ',');
  if (osa === 'sirka') return v === 0 ? '0° (rovník)' : `${cislo}° ${hodnota > 0 ? 's. š.' : 'j. š.'}`;
  return v === 0 ? '0° (nultý poledník)' : v === 180 ? '180°' : `${cislo}° ${hodnota > 0 ? 'v. d.' : 'z. d.'}`;
};
export function teplotniPasy() {
  const E = 23.44, P = 66.56;
  const pas = (od, doo, druh, nazev) => {
    const ring = [];
    for (let lon = -180; lon <= 180; lon += 5) ring.push([lon, od]);
    for (let lon = 180; lon >= -180; lon -= 5) ring.push([lon, doo]);
    ring.push(ring[0]);
    return { type: 'Feature', properties: { pas: druh, nazev }, geometry: { type: 'Polygon', coordinates: [ring] } };
  };
  const features = [
    pas(-E, E, 'tropicky', 'Tropický (horký) pás'),
    pas(E, P, 'mirny', 'Severní mírný pás'), pas(-P, -E, 'mirny', 'Jižní mírný pás'),
    pas(P, 85, 'studeny', 'Severní studený pás'), pas(-85, -P, 'studeny', 'Jižní studený pás'),
  ];
  // Popisky na několika poledníkách, ať jsou vidět z každé strany glóbu.
  for (const lon of [-150, -90, -30, 30, 90, 150]) {
    for (const [lat, druh, nazev] of [[0, 'tropicky', 'Tropický pás'], [45, 'mirny', 'Mírný pás'], [-45, 'mirny', 'Mírný pás'], [75, 'studeny', 'Studený pás'], [-75, 'studeny', 'Studený pás']]) {
      features.push({ type: 'Feature', properties: { pas: druh, nazev }, geometry: { type: 'Point', coordinates: [lon, lat] } });
    }
  }
  return { type: 'FeatureCollection', features };
}

// Zeměpisná síť s významnými rovnoběžkami a poledníky (zhuštěné body, aby čáry na glóbu kopírovaly kouli).
export function zemepisnaSit() {
  const features = [];
  const line = (coords, props) => features.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coords } });
  const parallel = (lat) => Array.from({ length: 361 }, (_, i) => [-180 + i, lat]);
  const meridian = (lon) => Array.from({ length: 171 }, (_, i) => [lon, -85 + i]);
  // Popisky se stupni (30° s. š., 45° v. d.) – podle nich jde hledat místo podle souřadnic.
  for (let lat = -75; lat <= 75; lat += 15) if (lat !== 0) line(parallel(lat), { druh: 'sit', name: souradniceText(lat, 'sirka'), stupne: 1 });
  for (let lon = -165; lon <= 180; lon += 15) if (lon !== 0 && lon !== 180) line(meridian(lon), { druh: 'sit', name: souradniceText(lon, 'delka'), stupne: 1 });
  const E = 23.44, P = 66.56;
  line(parallel(0), { druh: 'rovnik', name: 'rovník 0°' });
  line(parallel(E), { druh: 'obratnik', name: 'obratník Raka 23,4° s. š.' });
  line(parallel(-E), { druh: 'obratnik', name: 'obratník Kozoroha 23,4° j. š.' });
  line(parallel(P), { druh: 'kruh', name: 'severní polární kruh 66,6° s. š.' });
  line(parallel(-P), { druh: 'kruh', name: 'jižní polární kruh 66,6° j. š.' });
  line(meridian(0), { druh: 'poledník', name: 'nultý poledník (Greenwich) 0°' });
  line(meridian(180), { druh: 'poledník', name: '180. poledník' });
  return { type: 'FeatureCollection', features };
}
