// Letecké snímky úřadů, které je dovolují zobrazit zdarma, bez klíče a s uvedením
// zdroje. Podmínky a stav služeb popisuje docs/planeta-zdroje.md. Bez prohlížeče,
// výběr zdroje ověřuje tools/test_planeta_ortofota.mjs.
import { UZEMI } from './ortofota-uzemi.js?v=0a9ba09c';

// Kde se území překrývají, má přednost dřívější zdroj, proto stojí města před
// státem. Adresa s {x} a {y} vede na hotové dlaždice, s {box} na mapový server,
// od kterého si hra řekne o čtyři sousední dlaždice najednou.
//   kredit    krátké uvedení zdroje na obrazovce
//   nazev     datová sada v panelu Data, spolu s licencí a odkazem
//   nejvic    nejpodrobnější úroveň se skutečným snímkem, bez údaje 18
//   vyrez     mapový server pro jeden větší obrázek, když jinak má jen dlaždice
//   typ       služba, která obrázky posílá jako obecný soubor
//   bila      místa bez snímku jsou bílá, jinak černá nebo průhledná
//   mimo      obdélníky [západ, jih, východ, sever], kde je snímek pod mraky
//             nebo v cizích barvách a družice je lepší
//   svet      kryje celou Zemi, stojí až za úřady
//   zaloha    celosvětový zdroj je lepší: hrubé body, vodoznak nebo skoro černý snímek
//   prazdna   velikost souboru, který služba posílá místo chybějícího snímku
//   stiny     z družic a mezi mrakodrapy bývají stíny černomodré, hra je zesvětlí
//   sytost    křiklavým barvám kolik sytosti nechat
const CC = 'CC BY 4.0', DL = 'dl-de/by-2-0', NULA = 'dl-de/zero-2-0';
const wms = (sluzba,vrstva) => `${sluzba}SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${vrstva}&STYLES=&CRS=EPSG:3857` +
  '&BBOX={box}&WIDTH={bodu}&HEIGHT={bodu}&FORMAT=image/jpeg&BGCOLOR=0x000000';
const wmts = (sluzba,vrstva,styl,sada,predpona='') => `${sluzba}?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${vrstva}&STYLE=${styl}` +
  `&FORMAT=image/jpeg&TILEMATRIXSET=${sada}&TILEMATRIX=${predpona}{z}&TILEROW={y}&TILECOL={x}`;
const arcgis = sluzba => sluzba+'?bbox={box}&bboxSR=3857&imageSR=3857&size={bodu},{bodu}&format=jpg&f=image';
const agea = rok => `https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_${rok}/ImageServer/WMTS/tile/1.0.0/AgEA_Ortofoto_AgEA_${rok}/default/GoogleMapsCompatible/{z}/{y}/{x}`;
const italie = rok => ({ kredit:'© AGEA', nazev:'Ortofoto AgEA '+rok, licence:CC, odkaz:'https://geoportale.agea.gov.it/', url:agea(rok) });

export const ORTOFOTA = {
  cz: { kredit:'© ČÚZK', nazev:'Ortofoto ČR', licence:CC, odkaz:'https://geoportal.cuzk.gov.cz/',
    url:'https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}',
    vyrez:arcgis('https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO/MapServer/export') },
  sk: { kredit:'© GKÚ Bratislava', nazev:'Ortofotomozaika SR', licence:CC, odkaz:'https://www.geoportal.sk/',
    url:wms('https://zbgisws.skgeodesy.sk/zbgis_ortofoto_wms/service.svc/get?','1') },
  pl: { kredit:'© GUGiK', nazev:'Ortofotomapa, geoportal.gov.pl', licence:'volné užití', odkaz:'https://www.geoportal.gov.pl/',
    url:wmts('https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution','ORTOFOTOMAPA','default','EPSG:3857','EPSG:3857:') },
  at: { kredit:'Datenquelle: basemap.at', nazev:'Orthofoto', licence:CC, odkaz:'https://basemap.at/', bila:true,
    url:'https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg' },
  ch: { kredit:'© swisstopo', nazev:'SWISSIMAGE', licence:'OGD swisstopo', odkaz:'https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices',
    url:'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg' },
  'de-be': { kredit:'© Geoportal Berlin', nazev:'TrueDOP 2024', licence:NULA, odkaz:'https://gdi.berlin.de/',
    url:wms('https://gdi.berlin.de/services/wms/truedop_2024?','truedop_2024') },
  'de-bb': { kredit:'© GeoBasis-DE/LGB', nazev:'DOP20 Brandenburg', licence:DL, odkaz:'https://geobasis-bb.de/',
    url:wms('https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms?','bebb_dop20c') },
  'de-bw': { kredit:'© LGL-BW, www.lgl-bw.de', nazev:'DOP20 Baden-Württemberg', licence:DL, odkaz:'https://www.lgl-bw.de/',
    url:wms('https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?','IMAGES_DOP_20_RGB') },
  'de-by': { kredit:'© Bayerische Vermessungsverwaltung', nazev:'DOP20 Bayern', licence:CC, odkaz:'https://www.geodaten.bayern.de/',
    url:wms('https://geoservices.bayern.de/od/wms/dop/v1/dop20?','by_dop20c') },
  'de-he': { kredit:'© HVBG', nazev:'DOP20 Hessen', licence:'volné užití, § 18 HVGG', odkaz:'https://gds.hessen.de/', stiny:true,
    url:wms('https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows?','he_dop_rgb') },
  'de-hh': { kredit:'© FHH, LGV', nazev:'DOP Hamburg', licence:DL, odkaz:'https://geoportal-hamburg.de/',
    url:wms('https://geodienste.hamburg.de/wms_dop_zeitreihe_unbelaubt?','dop_zeitreihe_unbelaubt') },
  'de-hb': { kredit:'© Landesamt GeoInformation Bremen', nazev:'DOP10 2025', licence:'CC BY', odkaz:'https://geoportal.bremen.de/',
    url:wms('https://geodienste.bremen.de/wms_dop_lb?','dop10_2025_HB') },
  'de-ni': { kredit:'© LGLN', nazev:'DOP20 Niedersachsen', licence:CC, odkaz:'https://opengeodata.lgln.niedersachsen.de/',
    url:wms('https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms?','ni_dop20') },
  'de-nw': { kredit:'© Geobasis NRW', nazev:'DOP Nordrhein-Westfalen', licence:NULA, odkaz:'https://www.bezreg-koeln.nrw.de/',
    url:wms('https://www.wms.nrw.de/geobasis/wms_nw_dop?','nw_dop_rgb') },
  'de-rp': { kredit:'© GeoBasis-DE / LVermGeoRP', nazev:'DOP20 Rheinland-Pfalz', licence:DL, odkaz:'https://www.lvermgeo.rlp.de/',
    url:wms('https://geo4.service24.rlp.de/wms/rp_dop20.fcgi?','rp_dop20') },
  'de-sl': { kredit:'© GeoBasis DE/LVGL-SL', nazev:'DOP20 Saarland 2023', licence:DL, odkaz:'https://geoportal.saarland.de/',
    url:wms('https://geoportal.saarland.de/freewms/dop2023?','sl_dop20_rgb') },
  'de-sh': { kredit:'© GeoBasis-DE/LVermGeo SH', nazev:'DOP20 Schleswig-Holstein', licence:CC, odkaz:'https://geodaten.schleswig-holstein.de/',
    url:wms('https://dienste.gdi-sh.de/WMS_SH_DOP20col_OpenGBD?','sh_dop20_rgb') },
  'de-sn': { kredit:'Quelle: GeoSN', nazev:'DOP Sachsen', licence:DL, odkaz:'https://www.landesvermessung.sachsen.de/',
    url:wms('https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest?','sn_dop_020') },
  'de-st': { kredit:'© GeoBasis-DE / LVermGeo ST', nazev:'DOP20 Sachsen-Anhalt', licence:DL, odkaz:'https://www.lvermgeo.sachsen-anhalt.de/',
    url:wms('https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_DOP_WMS_OpenData/guest?','lsa_lvermgeo_dop20_2') },
  'de-th': { kredit:'© GDI-Th', nazev:'DOP Thüringen', licence:CC, odkaz:'https://geoportal.thueringen.de/', bila:true,
    url:wms('https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP?','th_dop') },
  fr: { kredit:'© IGN', nazev:'BD ORTHO', licence:'Licence Ouverte 2.0', odkaz:'https://geoservices.ign.fr/bdortho',
    url:wmts('https://data.geopf.fr/wmts','ORTHOIMAGERY.ORTHOPHOTOS','normal','PM') },
  nl: { kredit:'Beeldmateriaal.nl', nazev:'Luchtfoto HR, PDOK', licence:CC, odkaz:'https://www.beeldmateriaal.nl/',
    url:'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg' },
  'be-vl': { kredit:'© Digitaal Vlaanderen', nazev:'Luchtopnamen Vlaanderen', licence:'Gratis Hergebruik', odkaz:'https://www.vlaanderen.be/digitaal-vlaanderen/',
    url:wms('https://geo.api.vlaanderen.be/OMWRGBMRVL/wms?','Ortho') },
  'be-wa': { kredit:'© SPW', nazev:'Orthophotos Wallonie', licence:CC, odkaz:'https://geoportail.wallonie.be/', bila:true,
    url:arcgis('https://geoservices.wallonie.be/arcgis/rest/services/IMAGERIE/ORTHO_LAST/MapServer/export') },
  es: { kredit:'Obra derivada de PNOA, scne.es', nazev:'PNOA máxima actualidad', licence:CC, odkaz:'https://pnoa.ign.es/',
    url:wmts('https://www.ign.es/wmts/pnoa-ma','OI.OrthoimageCoverage','default','GoogleMapsCompatible') },
  pt: { kredit:'© Direção-Geral do Território', nazev:'Ortofotos 2025', licence:CC, odkaz:'https://www.dgterritorio.gov.pt/',
    url:wms('https://geo.dgterritorio.gov.pt/wms/ortos2025?','Ortos2025-RGB') },
  it22:italie(2022), it23:italie(2023), it24:italie(2024),
  si: { kredit:'© Geodetska uprava RS', nazev:'DOF025', licence:CC, odkaz:'https://www.e-prostor.gov.si/',
    url:wms('https://ipi.eprostor.gov.si/wms-si-gurs-dts/wms?','SI.GURS.ZPDZ:DOF025') },
  ee: { kredit:'© Maa- ja Ruumiamet', nazev:'Ortofoto Eesti', licence:'Estonian open data licence', odkaz:'https://geoportaal.maaamet.ee/',
    url:'https://tiles.maaamet.ee/tm/tms/1.0.0/foto@GMC/{z}/{x}/{-y}.png' },
  'fi-hel': { kredit:'© Helsingin kaupunki', nazev:'Orthophotographs of Helsinki, Helsinki Region Infoshare', licence:CC, odkaz:'https://hri.fi/data/en_GB/dataset/helsingin-ortoilmakuvat',
    url:wms('https://kartta.hel.fi/ws/geoserver/avoindata/wms?','avoindata:Ortoilmakuva') },
  fo: { kredit:'© Umhvørvisstovan', nazev:'Myndakort, Faroese Environment Agency', licence:'free data terms', odkaz:'https://foroyakort.fo/um-foeroyakort/terms-and-conditions-in-english', bila:true, sytost:.6,
    url:arcgis('https://gis.us.fo/arcgis/rest/services/myndakort/myndakort_fotm/MapServer/export') },
  'us-nyc': { kredit:'© City of New York', nazev:'NYC Orthos 2024, NYC OTI', licence:CC, odkaz:'https://maps.nyc.gov/tiles/', typ:'image/jpeg', stiny:true,
    url:'https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer/tile/{z}/{y}/{x}' },
  'us-dc': { kredit:'© DC GIS', nazev:'Orthophoto 2023, Open Data DC', licence:CC, odkaz:'https://opendata.dc.gov/',
    url:arcgis('https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_2023/ImageServer/exportImage') },
  'us-ma': { kredit:'MassGIS', nazev:'2021 Aerial Imagery', licence:'volné užití', odkaz:'https://www.mass.gov/orgs/massgis-bureau-of-geographic-information', typ:'image/jpeg',
    url:'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/orthos2021/MapServer/tile/{z}/{y}/{x}' },
  us: { kredit:'USGS', nazev:'The National Map, Orthoimagery', licence:'public domain', odkaz:'https://www.usgs.gov/programs/national-geospatial-program/national-map', nejvic:16, bila:true, zaloha:true,
    mimo:[[-155.396,19.427,-155.148,20.096],[-155.98,19.01,-155.78,19.23],[-156.64,20.82,-156.52,20.98]],
    url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}' },
  'ca-tor': { kredit:'City of Toronto', nazev:'Orthoimagery', licence:'Open Government Licence – Toronto', odkaz:'https://open.toronto.ca/open-data-licence/',
    url:'https://gis.toronto.ca/arcgis/rest/services/basemap/cot_ortho/MapServer/tile/{z}/{y}/{x}' },
  jp: { kredit:'地理院タイル (GSI Japan)', nazev:'Seamless aerial photo', licence:'PDL 1.0', odkaz:'https://maps.gsi.go.jp/development/ichiran.html',
    url:'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg' },
  tw: { kredit:'© 內政部國土測繪中心 (NLSC)', nazev:'正射影像', licence:'NLSC terms', odkaz:'https://maps.nlsc.gov.tw/pro/use_clause.jsp', zaloha:true,
    url:'https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}' },
  'au-act': { kredit:'© Australian Capital Territory and Metromaps', nazev:'ACT Aerial Imagery', licence:CC, odkaz:'https://actmapi-actgov.opendata.arcgis.com/', typ:'image/jpeg',
    url:'https://tiles.arcgis.com/tiles/E5n4f1VY84i0xSjy/arcgis/rest/services/ACT_Aerial_Imagery_Current_3857/MapServer/tile/{z}/{y}/{x}' },
  'au-nsw': { kredit:'© State of New South Wales', nazev:'NSW Imagery, Spatial Services', licence:'CC BY', odkaz:'https://data.nsw.gov.au/data/dataset/nsw-imagery', stiny:true,
    url:'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/tile/{z}/{y}/{x}' },
  'au-qld': { kredit:'© State of Queensland, © Planet Labs', nazev:'Latest State Program', licence:'CC BY-NC', odkaz:'https://qldglobe.information.qld.gov.au/', stiny:true,
    url:'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/tile/{z}/{y}/{x}' },
  uy: { kredit:'IDE Uruguay / AGESIC', nazev:'Ortofotos 2019', licence:'Licencia de Datos Abiertos', odkaz:'https://catalogodatos.gub.uy/dataset/ide-ortofotos-urbano',
    url:wms('https://mapas.ide.uy/geoserver-raster/ortofotos/ows?','ORTOFOTOS_2019') },
  'br-rio': { kredit:'© Instituto Pereira Passos', nazev:'Mosaico 2024, PCRJ', licence:CC, odkaz:'https://www.data.rio/', bila:true,
    url:arcgis('https://pgeo3.rio.rj.gov.br/arcgis/rest/services/Imagens/Mosaico_2024/ImageServer/exportImage') },
  'br-sp': { kredit:'GeoSampa – PMSP', nazev:'Ortofoto 2020', licence:'CC BY-SA 4.0', odkaz:'https://geosampa.prefeitura.sp.gov.br/', bila:true, stiny:true,
    url:wms('https://raster.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/wms?','geoportal:ORTO_RGB_2020') },
  ar: { kredit:'© Instituto Geográfico Nacional', nazev:'Mosaicos de vuelos', licence:'Ley 27.275', odkaz:'https://www.ign.gob.ar/', zaloha:true,
    url:wms('https://imagenes.ign.gob.ar/geoserver/ows?','mosaicos_vuelos') },
  // Tytéž snímky, jaké ukazuje glóbus.
  esri: { kredit:'© Esri, Maxar, Earthstar Geographics', nazev:'World Imagery', licence:'podmínky Esri', odkaz:'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9', svet:true, prazdna:2521, stiny:true,
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}' },
};
export const nejvic = id => ORTOFOTA[id].nejvic || 18;
// Místo chybějící dlaždice chodí pořád stejný obrázek s nápisem.
export const jePrazdna = (id,blob) => blob.size===ORTOFOTA[id].prazdna;

const OKRAJ = 1.5;
const SVET = Object.keys(ORTOFOTA).filter(id => ORTOFOTA[id].svet);
const obrysy = Object.keys(ORTOFOTA).filter(id => UZEMI[id]).map(id => ({ id, kruhy:UZEMI[id].map(body => {
  const mez = [Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<body.length;i+=2) {
    mez[0] = Math.min(mez[0],body[i]); mez[1] = Math.min(mez[1],body[i+1]);
    mez[2] = Math.max(mez[2],body[i]); mez[3] = Math.max(mez[3],body[i+1]);
  }
  return { body, mez };
}) }));

// Kilometry od obrysu, uvnitř záporné. Dál než „mez“ už přesnost netřeba.
function odObrysu({body,mez},lon,lat,mezKm) {
  const x = lon*100, y = lat*100, kx = 1.1132*Math.cos(lat*Math.PI/180), ky = 1.1132;
  const rx = mezKm/Math.max(.1,kx), ry = mezKm/ky;
  if(x<mez[0]-rx || x>mez[2]+rx || y<mez[1]-ry || y>mez[3]+ry) return Infinity;
  let uvnitr = false, nej = Infinity;
  for(let i=0, j=body.length-2; i<body.length; j=i, i+=2) {
    const ax = body[j], ay = body[j+1], bx = body[i], by = body[i+1];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) uvnitr = !uvnitr;
    const ux = (bx-ax)*kx, uy = (by-ay)*ky, vx = (x-ax)*kx, vy = (y-ay)*ky;
    const t = Math.max(0,Math.min(1,(ux*vx+uy*vy)/(ux*ux+uy*uy || 1)));
    nej = Math.min(nej,Math.hypot(vx-t*ux,vy-t*uy));
  }
  return uvnitr ? -nej : nej;
}

// Zdroje pro jedno místo: nejdřív ty, v jejichž území leží, potom sousedé do
// půldruhého kilometru a nakonec celosvětový. U kraje území může část dlaždice
// chybět. Pod šedesátou rovnoběžkou na jihu celosvětový zdroj snímky nemá.
export function zdrojeMista([lon,lat]) {
  const uvnitr = [], vedle = [];
  let okraj = false;
  for(const {id,kruhy} of obrysy) {
    if(ORTOFOTA[id].mimo?.some(([z,j,v,s]) => lon>z && lon<v && lat>j && lat<s)) continue;
    const km = Math.min(...kruhy.map(k => odObrysu(k,lon,lat,OKRAJ)));
    if(km>OKRAJ) continue;
    if(km>-2*OKRAJ) okraj = true;
    (km<=0 ? uvnitr : vedle).push([km,id]);
  }
  const zdroje = [...uvnitr,...vedle.sort((a,b)=>a[0]-b[0])].map(([,id])=>id), zaloha = id => ORTOFOTA[id].zaloha;
  return { zdroje:[...zdroje.filter(id=>!zaloha(id)),...lat>-60 && lat<84 ? SVET : [],...zdroje.filter(zaloha)], okraj };
}

const RAD = Math.PI/180;
export const stredDlazdice = (z,x,y) => [(x+.5)/2**z*360-180, Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/2**z)))/RAD];

// Adresa jedné dlaždice, nebo čtverce „strana × strana“ dlaždic od mapového serveru.
const OBVOD = 2*Math.PI*6378137;
export const mapovy = zdroj => zdroj.url.includes('{box}');
export function adresa(zdroj,z,x,y,strana=1) {
  const k = OBVOD/2**z, metru = v => v.toFixed(2);
  const box = [x*k-OBVOD/2, OBVOD/2-(y+strana)*k, (x+strana)*k-OBVOD/2, OBVOD/2-y*k].map(metru).join(',');
  return zdroj.url.replace('{z}',z).replace('{x}',x).replace('{y}',y).replace('{-y}',2**z-1-y)
    .replace('{box}',box).replaceAll('{bodu}',strana*256);
}
