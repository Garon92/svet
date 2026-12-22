// Samostatné vlákno pro skutečné snímky. Stahuje a dekóduje je, takže
// čekání na ně nebrzdí přípravu výřezu ani vykreslování. © ČÚZK, CC BY 4.0.
// Sentinel-2: © ESA WorldCover 2021, upravená data Copernicus, CC BY 4.0.
// Záloha a letní krajina: EOxCloudless 2016 © EOX, CC BY 4.0.
import { nacti, zacelDiry } from './snimky.js?v=272d72eb';
import { MERCATOR, sZalohou, doCasu, slad, podilSnehu, doplnLeto } from './letni-mozaika.js?v=272d72eb';
import { vynechCerne, barvaSouse, jasObrazu } from './letecky-mapa.js?v=272d72eb';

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

async function stahni(sluzba,u,signal) {
  const blob = await nacti(`${sluzba}&width=${u.bodu}&height=${u.bodu}&bbox=${u.box}`,signal,620000,'image/');
  // Oceán bez snímků služba vrací jako prázdný průhledný obrázek.
  if(blob.size<3000) return {bajty:blob.size,mimo:true};
  const obraz = await createImageBitmap(blob);
  const g = new OffscreenCanvas(u.bodu,u.bodu).getContext('2d',{ willReadFrequently:true });
  g.drawImage(obraz,0,0,u.bodu,u.bodu);
  obraz.close();
  const body = g.getImageData(0,0,u.bodu,u.bodu);
  return {body, bajty:blob.size, mimo:vynechCerne(body.data,u.bodu)>.98};
}
async function letni(u,signal) {
  const v = await stahni(MERCATOR,u,signal);
  if(v.mimo) throw new Error('Prázdný snímek.');
  slad(v.body.data);
  return {...v,leto:1};
}

// Družicový snímek celého okolí. Služba chladné místo připravuje i patnáct
// vteřin a občas vypadne. Hra na něj proto nečeká, do obrazu ho přidá, až
// dorazí, a po pěti vteřinách se zeptá i záložní služby. Její snímek ukáže,
// když se hlavní do devíti vteřin neozve.
async function druzice(u,pokus=0) {
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),28000);
  let v, obraz;
  try {
    if(bezSite()) throw new Error('Bez spojení.');
    v = await sZalohou(stahni(DRUZICE,u,konec.signal),()=>letni(u,konec.signal),5000,9000);
    if(!v.mimo) {
      const {data} = v.body, sneh = v.leto ? 0 : podilSnehu(data,u.bodu);
      // Leto je podíl letního snímku. Zůstane prázdné, dokud je v krajině
      // zimní sníh: v zimě tam patří, jindy ho zakryje aspoň shader. Kvůli
      // pár bílým střechám a skleníkům se na zálohu neptáme.
      if(sneh<.003) v.leto ??= 0;
      if(sneh>.01 && u.leto) {
        const l = await doCasu(letni(u,konec.signal),8000);
        if(l) { v.leto = doplnLeto(data,l.body.data,u.bodu); v.bajty += l.bajty; }
      }
      zacelDiry(data,u.bodu);
      v.stred = barvaSouse(data);
      obraz = await createImageBitmap(v.body,{premultiplyAlpha:'none'});
    }
  } catch { v = {chyba:true}; }
  finally { clearTimeout(cas); konec.abort(); }
  if(v.chyba && !pokus && !bezSite()) { setTimeout(()=>druzice(u,1),2500); return; }
  postMessage({uroven:u.uroven,klic:u.klic,obraz,stred:v.stred,leto:v.leto,bajty:v.bajty||0,chyba:!!v.chyba,mimo:!!v.mimo},obraz ? [obraz] : []);
}

self.onmessage = ({data}) => {
  if(data.druzice) data.druzice.forEach(u=>druzice(u));
  // Po přesunu okna nemá smysl dotahovat dlaždice, které z něj vypadly.
  if(data.zrus) fronta = fronta.filter(u => u.uroven!==data.zrus);
  if(data.dlazdice) fronta.push(...data.dlazdice);
  dalsi();
};
