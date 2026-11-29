// Styl mapy: zdroje, vrstvy a barevná témata pro tmavé (satelit) a světlé podklady.
const BASE = new URL('.', import.meta.url).href;          // …/assets/
export const DATA = new URL('../data/', import.meta.url).href;

const PISMO = ['Noto Sans Regular'];
const PISMO_TUCNE = ['Noto Sans Bold'];
const PISMO_KURZIVA = ['Noto Sans Italic'];

// Podkladové mapy. `tema` určuje barvy popisků.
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
  priroda: {
    nazev: 'Přírodní', popis: 'Blue Marble – krajina a mořské dno', tema: 'tmave',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 8,
      tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'],
      attribution: '<a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA Blue Marble (GIBS)</a>',
    },
  },
  podrobna: {
    nazev: 'Podrobná', popis: 'Ulice a místa z OpenStreetMap', tema: 'svetle',
    zdroj: {
      type: 'raster', tileSize: 256, maxzoom: 19,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">přispěvatelé OpenStreetMap</a>',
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
const PASTEL = ['match', ['get', 'barva'],
  1, '#f6d7a7', 2, '#cfe6b8', 3, '#f3c2c2', 4, '#c9d9f2', 5, '#efe3a6', 6, '#d9c7ec', 7, '#bfe3df', '#e8e2d6'];
export const SVETADILY_BARVY = {
  evropa: '#5b8def', asie: '#f2b134', afrika: '#e5684f', severni_amerika: '#53b36b',
  jizni_amerika: '#a466d6', oceanie: '#2fb8c4', antarktida: '#c9d6e3',
};
const KONT_BARVA = ['match', ['get', 'kont'], ...Object.entries(SVETADILY_BARVY).flat(), '#999999'];
// Stav státu v kvízu (feature-state „kviz“). Pozor: `match` nad feature-state MapLibre 6 neumí – proto `case` a `==`.
const kvizJe = (hodnota) => ['==', ['feature-state', 'kviz'], hodnota];
const KVIZ_ZNACENY = ['any', kvizJe('spravne'), kvizJe('spatne'), kvizJe('cil')];
const KVIZ_BARVA = ['case', kvizJe('spravne'), '#2fbf63', kvizJe('spatne'), '#ff5a4a', kvizJe('cil'), '#ffc531', '#000000'];

export const STATY_PASMA = [[-1, 2.5, 0], [2.5, 3.5, 1.5], [3.5, 4.5, 2.5], [4.5, 99, 3.5]];
const zoomSize = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];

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

export function vytvorStyl() {
  const sources = {
    staty: { type: 'geojson', data: DATA + 'staty_hruby.json', promoteId: 'id', tolerance: 0.45 },
    'staty-popisky': { type: 'geojson', data: DATA + 'staty_popisky.json' },
    mesta: { type: 'geojson', data: DATA + 'mesta.json' },
    reky: { type: 'geojson', data: DATA + 'reky.json', tolerance: 0.6 },
    jezera: { type: 'geojson', data: DATA + 'jezera.json', tolerance: 0.5 },
    pohori: { type: 'geojson', data: DATA + 'pohori.json' },
    priroda: { type: 'geojson', data: DATA + 'priroda_popisky.json' },
    sit: { type: 'geojson', data: zemepisnaSit() },
    dem: {
      type: 'raster-dem', tileSize: 256, maxzoom: 14, encoding: 'terrarium',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      attribution: 'Terén: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>',
    },
    'dem-stin': {
      type: 'raster-dem', tileSize: 256, maxzoom: 12, encoding: 'terrarium',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
    },
  };
  for (const [id, p] of Object.entries(PODKLADY)) if (p.zdroj) sources[`podklad-${id}`] = p.zdroj;

  const vis = (on) => ({ visibility: on ? 'visible' : 'none' });
  const layers = [
    { id: 'pozadi', type: 'background', paint: { 'background-color': '#0b1d33' } },
    ...Object.entries(PODKLADY).filter(([, p]) => p.zdroj).map(([id]) => ({
      id: `podklad-${id}`, type: 'raster', source: `podklad-${id}`, layout: vis(id === 'satelit'),
      paint: { 'raster-fade-duration': 200, ...(id === 'satelit' ? { 'raster-saturation': 0.08 } : {}) },
    })),
    // Politická mapa: pastelové státy + jemný stínovaný reliéf.
    { id: 'politicka-staty', type: 'fill', source: 'staty', layout: vis(false), paint: { 'fill-color': PASTEL, 'fill-antialias': false } },
    { id: 'politicka-jezera', type: 'fill', source: 'jezera', layout: vis(false), paint: { 'fill-color': '#a8d5f2' } },
    {
      id: 'politicka-relief', type: 'hillshade', source: 'dem-stin', layout: vis(false),
      paint: { 'hillshade-exaggeration': 0.32, 'hillshade-shadow-color': 'rgba(70,52,30,0.55)', 'hillshade-highlight-color': 'rgba(255,255,255,0.25)', 'hillshade-accent-color': 'rgba(70,52,30,0.2)' },
    },
    { id: 'svetadily-barvy', type: 'fill', source: 'staty', layout: vis(false), paint: { 'fill-color': KONT_BARVA, 'fill-opacity': 0.42 } },
    { id: 'pohori-plochy', type: 'fill', source: 'pohori', layout: vis(false), paint: { 'fill-color': '#9a6b3f', 'fill-opacity': 0.16 } },
    { id: 'jezera-plochy', type: 'fill', source: 'jezera', layout: vis(false), paint: { 'fill-color': '#7cc4f0', 'fill-opacity': 0.35 } },
    { id: 'jezera-obrys', type: 'line', source: 'jezera', layout: vis(false), paint: { 'line-color': '#7fd3ff', 'line-width': zoomSize(1, 0.4, 6, 1.1) } },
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
    { id: 'sit-cary', type: 'line', source: 'sit', layout: vis(false), filter: ['==', ['get', 'druh'], 'sit'], paint: { 'line-color': 'rgba(255,255,255,0.28)', 'line-width': 0.7 } },
    {
      id: 'sit-hlavni', type: 'line', source: 'sit', layout: vis(false), filter: ['!=', ['get', 'druh'], 'sit'],
      paint: { 'line-color': ['match', ['get', 'druh'], 'rovnik', '#ffcf5a', 'poledník', '#ffcf5a', '#ff9f7a'], 'line-width': 1.3, 'line-dasharray': [4, 3] },
    },
    { id: 'hranice', type: 'line', source: 'staty', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffe08a', 'line-opacity': 0.75, 'line-width': zoomSize(1, 0.5, 4, 1, 8, 1.8) } },
    {
      id: 'stat-vyber-plocha', type: 'fill', source: 'staty',
      paint: { 'fill-color': '#ffcf5a', 'fill-opacity': ['case', ['boolean', ['feature-state', 'vybrany'], false], 0.22, ['boolean', ['feature-state', 'hover'], false], 0.1, 0] },
    },
    {
      id: 'stat-vyber', type: 'line', source: 'staty', layout: { 'line-join': 'round' },
      paint: { 'line-color': '#ffcf5a', 'line-width': ['case', ['boolean', ['feature-state', 'vybrany'], false], 2.6, ['boolean', ['feature-state', 'hover'], false], 1.4, 0] },
    },
    // Kvíz: zeleně správně, červeně špatně, žlutě hledaný stát.
    { id: 'kviz-plocha', type: 'fill', source: 'staty', paint: { 'fill-color': KVIZ_BARVA, 'fill-opacity': ['case', KVIZ_ZNACENY, 0.62, 0] } },
    {
      id: 'kviz-obrys', type: 'line', source: 'staty', layout: { 'line-join': 'round' },
      paint: { 'line-color': KVIZ_BARVA, 'line-width': ['case', KVIZ_ZNACENY, 3, 0] },
    },

    // ---------------------------------------------------------------- popisky
    {
      id: 'reky-popisky', type: 'symbol', source: 'reky', minzoom: 3.2, layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': zoomSize(3, 10.5, 8, 13), 'symbol-spacing': 380, 'text-letter-spacing': 0.06,
        'symbol-sort-key': ['get', 'sr'], 'text-max-angle': 30,
      }, paint: { 'text-color': '#a8e2ff', 'text-halo-color': 'rgba(0,20,40,0.85)', 'text-halo-width': 1.4 },
    },
    {
      id: 'sit-popisky', type: 'symbol', source: 'sit', filter: ['has', 'name'], layout: {
        ...vis(false), 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': PISMO_KURZIVA,
        'text-size': 11, 'symbol-spacing': 520, 'text-letter-spacing': 0.04,
      }, paint: { 'text-color': '#ffdf8a', 'text-halo-color': 'rgba(0,0,0,0.7)', 'text-halo-width': 1.2 },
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
      id: 'zajimavosti', type: 'symbol', source: 'priroda', minzoom: 2,
      filter: ['match', ['get', 'vrstva'], ['vodopad', 'pol', 'proluka'], true, false], layout: {
        ...vis(false), 'icon-image': ['match', ['get', 'vrstva'], 'vodopad', 'ikona-vodopad', 'pol', 'ikona-pol', 'ikona-proluka'],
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
      id: 'pohori-popisky', type: 'symbol', source: 'priroda', minzoom: 1.8, filter: ['==', ['get', 'vrstva'], 'pohori'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-transform': 'uppercase',
        'text-size': ['interpolate', ['linear'], ['zoom'], 1.8, ['case', ['<=', ['get', 'sr'], 2], 10.5, 9], 7, ['case', ['<=', ['get', 'sr'], 2], 15, 12]],
        'text-letter-spacing': 0.25, 'text-rotate': ['coalesce', ['get', 'rot'], 0], 'text-rotation-alignment': 'map',
        'text-max-width': 30, 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#ffd2a1', 'text-halo-color': 'rgba(40,20,0,0.8)', 'text-halo-width': 1.2 },
    },
    {
      id: 'vrcholy', type: 'symbol', source: 'priroda', minzoom: 2.5,
      filter: ['all', ['==', ['get', 'vrstva'], 'vrchol'], ['<=', ['get', 'sr'], 4]], layout: {
        ...vis(false), 'icon-image': 'ikona-vrchol', 'icon-size': 0.5, 'icon-allow-overlap': false,
        'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'vyska']], ' m'],
        'text-font': PISMO, 'text-size': 11, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'vrcholy-male', type: 'symbol', source: 'priroda', minzoom: 5,
      filter: ['all', ['==', ['get', 'vrstva'], 'vrchol'], ['>', ['get', 'sr'], 4]], layout: {
        ...vis(false), 'icon-image': 'ikona-vrchol', 'icon-size': 0.42,
        'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'vyska']], ' m'],
        'text-font': PISMO, 'text-size': 10.5, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'symbol-sort-key': ['get', 'sr'],
      }, paint: { 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'svetadily-popisky', type: 'symbol', source: 'priroda', maxzoom: 3.2, filter: ['==', ['get', 'vrstva'], 'svetadil'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-size': zoomSize(0, 15, 3, 22),
        'text-transform': 'uppercase', 'text-letter-spacing': 0.3, 'text-allow-overlap': true,
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.55)', 'text-halo-width': 2, 'text-opacity': zoomSize(2.4, 1, 3.2, 0) },
    },
    // Názvy států ve čtyřech pásmech podle velikosti – malé státy se ukážou až po přiblížení.
    ...STATY_PASMA.map(([od, doo, minzoom], i) => ({
      id: `staty-popisky-${i + 1}`, type: 'symbol', source: 'staty-popisky', minzoom,
      filter: ['all', ['>', ['get', 'minz'], od], ['<=', ['get', 'minz'], doo]],
      layout: {
        'text-field': ['get', 'name'], 'text-font': PISMO_TUCNE, 'text-transform': 'uppercase',
        'text-size': ['interpolate', ['linear'], ['zoom'],
          1, ['case', ['<=', ['get', 'rank'], 2], 11, ['<=', ['get', 'rank'], 4], 9.5, 8.5],
          4, ['case', ['<=', ['get', 'rank'], 2], 15, ['<=', ['get', 'rank'], 4], 13, 11.5],
          7, ['case', ['<=', ['get', 'rank'], 4], 18, 15]],
        'text-letter-spacing': 0.08, 'text-max-width': 8, 'text-padding': 4,
        'symbol-sort-key': ['+', ['*', ['get', 'rank'], 10], ['get', 'minz']],
      }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.78)', 'text-halo-width': 1.6 },
    })),
    {
      id: 'mesta-body', type: 'circle', source: 'mesta', minzoom: 4, filter: ['==', ['get', 'typ'], 'mesto'], layout: vis(false),
      paint: { 'circle-radius': zoomSize(4, 2.5, 9, 4.5), 'circle-color': '#ffffff', 'circle-stroke-color': '#1f2937', 'circle-stroke-width': 1 },
    },
    {
      id: 'mesta-popisky', type: 'symbol', source: 'mesta', minzoom: 4, filter: ['==', ['get', 'typ'], 'mesto'], layout: {
        ...vis(false), 'text-field': ['get', 'name'], 'text-font': PISMO, 'text-size': zoomSize(4, 10.5, 9, 13.5),
        'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.55, 'text-justify': 'auto',
        'symbol-sort-key': ['-', 0, ['get', 'pop']],
      }, paint: { 'text-color': '#f3f4f6', 'text-halo-color': 'rgba(0,0,0,0.8)', 'text-halo-width': 1.3 },
    },
    {
      id: 'hlavni2-body', type: 'circle', source: 'mesta', minzoom: 4, filter: ['match', ['get', 'typ'], ['hl2', 'reg'], true, false],
      paint: { 'circle-radius': zoomSize(4, 3, 9, 4.5), 'circle-color': '#ffffff', 'circle-stroke-color': '#ff5b5b', 'circle-stroke-width': 1.6 },
    },
    {
      id: 'hlavni-body', type: 'circle', source: 'mesta', minzoom: 1.8, filter: ['==', ['get', 'typ'], 'hl'],
      paint: { 'circle-radius': zoomSize(1.8, 2.2, 5, 4, 9, 5.5), 'circle-color': '#ff5b5b', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.4 },
    },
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
  ];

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

// Barvy, které se liší podle tmavého / světlého podkladu: [vrstva, vlastnost, tmavé, světlé].
export const TEMA = [
  ...STATY_PASMA.flatMap((_, i) => [
    [`staty-popisky-${i + 1}`, 'text-color', '#ffffff', '#3b2f2a'],
    [`staty-popisky-${i + 1}`, 'text-halo-color', 'rgba(0,0,0,0.78)', 'rgba(255,255,255,0.85)'],
  ]),
  ['hlavni-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['hlavni-popisky', 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ['hlavni2-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['hlavni2-popisky', 'text-halo-color', 'rgba(0,0,0,0.85)', 'rgba(255,255,255,0.9)'],
  ['mesta-popisky', 'text-color', '#f3f4f6', '#374151'],
  ['mesta-popisky', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['hranice', 'line-color', '#ffe08a', '#8a7a8f'],
  ['hranice', 'line-opacity', 0.75, 0.9],
  ['reky-cary', 'line-color', '#7fd3ff', '#3f8fd2'],
  ['jezera-plochy', 'fill-color', '#7cc4f0', '#a9d6f5'],
  ['jezera-plochy', 'fill-opacity', 0.35, 1],
  ['jezera-obrys', 'line-color', '#7fd3ff', '#5aa2d8'],
  ['reky-popisky', 'text-color', '#a8e2ff', '#1f5f99'],
  ['reky-popisky', 'text-halo-color', 'rgba(0,20,40,0.85)', 'rgba(255,255,255,0.85)'],
  ['jezera-popisky', 'text-color', '#a8e2ff', '#1f5f99'],
  ['jezera-popisky', 'text-halo-color', 'rgba(0,20,40,0.85)', 'rgba(255,255,255,0.85)'],
  ['oceany-popisky', 'text-color', '#9fdcff', '#2c6fa6'],
  ['oceany-popisky', 'text-halo-color', 'rgba(0,25,50,0.6)', 'rgba(255,255,255,0.6)'],
  ['more-popisky', 'text-color', '#9fdcff', '#2c6fa6'],
  ['more-popisky', 'text-halo-color', 'rgba(0,25,50,0.7)', 'rgba(255,255,255,0.7)'],
  ['more-popisky-male', 'text-color', '#9fdcff', '#2c6fa6'],
  ['more-popisky-male', 'text-halo-color', 'rgba(0,25,50,0.7)', 'rgba(255,255,255,0.7)'],
  ['pohori-popisky', 'text-color', '#ffd2a1', '#7a4a1e'],
  ['pohori-popisky', 'text-halo-color', 'rgba(40,20,0,0.8)', 'rgba(255,255,255,0.8)'],
  ['pohori-plochy', 'fill-opacity', 0.16, 0.22],
  ['vrcholy', 'text-color', '#ffe2c2', '#5b3714'],
  ['vrcholy', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['vrcholy-male', 'text-color', '#ffe2c2', '#5b3714'],
  ['vrcholy-male', 'text-halo-color', 'rgba(0,0,0,0.8)', 'rgba(255,255,255,0.9)'],
  ['krajiny-popisky', 'text-color', ['match', ['get', 'vrstva'], 'poust', '#ffd59a', '#e6f2c9'], ['match', ['get', 'vrstva'], 'poust', '#9a5b12', '#4f6b2a']],
  ['krajiny-popisky', 'text-halo-color', 'rgba(30,20,5,0.75)', 'rgba(255,255,255,0.85)'],
  ['ostrovy-popisky', 'text-color', '#ffe9c7', '#5b4636'],
  ['ostrovy-popisky', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.85)'],
  ['zajimavosti', 'text-color', '#ffffff', '#1f2937'],
  ['zajimavosti', 'text-halo-color', 'rgba(0,0,0,0.75)', 'rgba(255,255,255,0.9)'],
  ['sit-cary', 'line-color', 'rgba(255,255,255,0.28)', 'rgba(40,70,110,0.28)'],
  ['sit-popisky', 'text-color', '#ffdf8a', '#8a4b00'],
  ['sit-popisky', 'text-halo-color', 'rgba(0,0,0,0.7)', 'rgba(255,255,255,0.85)'],
  ['svetadily-popisky', 'text-color', '#ffffff', '#1f2937'],
  ['svetadily-popisky', 'text-halo-color', 'rgba(0,0,0,0.55)', 'rgba(255,255,255,0.75)'],
];

// Zeměpisná síť s významnými rovnoběžkami a poledníky (zhuštěné body, aby čáry na glóbu kopírovaly kouli).
export function zemepisnaSit() {
  const features = [];
  const line = (coords, props) => features.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coords } });
  const parallel = (lat) => Array.from({ length: 361 }, (_, i) => [-180 + i, lat]);
  const meridian = (lon) => Array.from({ length: 171 }, (_, i) => [lon, -85 + i]);
  for (let lat = -75; lat <= 75; lat += 15) if (lat !== 0) line(parallel(lat), { druh: 'sit' });
  for (let lon = -165; lon <= 180; lon += 15) if (lon !== 0 && lon !== 180) line(meridian(lon), { druh: 'sit' });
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
