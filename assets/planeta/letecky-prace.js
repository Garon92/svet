// Samostatné vlákno pro skutečné snímky. Stahuje a dekóduje je, takže
// čekání na ně nebrzdí přípravu výřezu ani vykreslování. © ČÚZK, CC BY 4.0.
// Sentinel-2: © ESA WorldCover 2021, upravená data Copernicus, CC BY 4.0.
import { nacti, zacelDiry } from './snimky.js?v=8a4861b3';
import { vynechCerne, barvaSouse, jasObrazu } from './letecky-mapa.js?v=8a4861b3';

const CUZK = 'https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/';
const DRUZICE = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0' +
  '&layers=esa-worldcover-s2rgbnir-10m-2021-v2_tcc&styles=&format=image/jpeg&crs=EPSG:3857&time=2021-01-01';
const LIMIT = 240000, SOUBEZNE = 4;
let fronta = [], bezi = 0;
const platno = new OffscreenCanvas(256,256).getContext('2d',{ willReadFrequently:true });
// Spojení se může ztratit i uprostřed přistání. Vlákno se pak už neptá.
const bezSite = () => self.navigator?.onLine===false;

async function dlazdice(u) {
  if(bezSite()) return {chyba:true};
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),9000);
  try {
    // Uvnitř republiky chodí JPEG, na hranici PNG s průhledným okrajem.
    const blob = await nacti(CUZK+u.z+'/'+u.y+'/'+u.x,konec.signal,LIMIT,'image/');
    const obraz = await createImageBitmap(blob);
    if(obraz.width!==256 || obraz.height!==256) { obraz.close(); return {chyba:true}; }
    platno.clearRect(0,0,256,256);
    platno.drawImage(obraz,0,0);
    const body = platno.getImageData(0,0,256,256), pryc = vynechCerne(body.data,256);
    const jas = u.uroven==='vyrez' ? jasObrazu(body.data) : 0;
    if(!pryc) return {obraz, jas, bajty:blob.size};
    obraz.close();
    if(pryc>.995) return {bajty:blob.size};
    return {obraz:await createImageBitmap(body,{premultiplyAlpha:'none'}), jas, bajty:blob.size};
  } catch(e) { return e.stav===404 ? {mimo:true} : {chyba:true}; }
  finally { clearTimeout(cas); }
}

function dalsi() {
  while(bezi<SOUBEZNE && fronta.length) {
    const u = fronta.shift();
    bezi++;
    dlazdice(u).then(v => {
      bezi--;
      // Krátký výpadek zopakujeme na konci fronty, chybějící dlaždici ne.
      if(v.chyba && !u.pokus && !bezSite()) { setTimeout(()=>{ fronta.push({...u,pokus:1}); dalsi(); },900); return dalsi(); }
      postMessage({uroven:u.uroven,x:u.x,y:u.y,obraz:v.obraz,jas:v.jas||0,bajty:v.bajty||0,chyba:!!v.chyba,mimo:!!v.mimo},v.obraz ? [v.obraz] : []);
      dalsi();
    });
  }
}

// Družicový snímek celého okolí. Služba chladné místo připravuje i patnáct
// vteřin, hra na něj proto nečeká a do obrazu ho přidá, až dorazí.
async function druzice(u,pokus=0) {
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),28000);
  let v;
  try {
    if(bezSite()) throw new Error('Bez spojení.');
    const blob = await nacti(`${DRUZICE}&width=${u.bodu}&height=${u.bodu}&bbox=${u.box}`,konec.signal,620000,'image/');
    // Oceán bez snímků služba vrací jako prázdný průhledný obrázek.
    if(blob.size<3000) v = {bajty:blob.size,mimo:true};
    else {
      const puvodni = await createImageBitmap(blob);
      const g = new OffscreenCanvas(u.bodu,u.bodu).getContext('2d',{ willReadFrequently:true });
      g.drawImage(puvodni,0,0,u.bodu,u.bodu);
      puvodni.close();
      const body = g.getImageData(0,0,u.bodu,u.bodu), pryc = vynechCerne(body.data,u.bodu);
      if(pryc<.98) zacelDiry(body.data,u.bodu);
      v = pryc>.98 ? {bajty:blob.size,mimo:true} :
        {bajty:blob.size, stred:barvaSouse(body.data), obraz:await createImageBitmap(body,{premultiplyAlpha:'none'})};
    }
  } catch { v = {chyba:true}; }
  finally { clearTimeout(cas); }
  if(v.chyba && !pokus && !bezSite()) { setTimeout(()=>druzice(u,1),2500); return; }
  postMessage({uroven:u.uroven,klic:u.klic,obraz:v.obraz,stred:v.stred,bajty:v.bajty||0,chyba:!!v.chyba,mimo:!!v.mimo},v.obraz ? [v.obraz] : []);
}

self.onmessage = ({data}) => {
  if(data.druzice) data.druzice.forEach(u=>druzice(u));
  // Po přesunu okna nemá smysl dotahovat dlaždice, které z něj vypadly.
  if(data.zrus) fronta = fronta.filter(u => u.uroven!==data.zrus);
  if(data.dlazdice) fronta.push(...data.dlazdice);
  dalsi();
};
