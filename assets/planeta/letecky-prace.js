// Samostatné vlákno pro skutečné snímky. Stahuje a dekóduje je, takže
// čekání na ně nebrzdí přípravu výřezu ani vykreslování.
// Letecké snímky: úřady ze seznamu v ortofota.js.
// Sentinel-2: © ESA WorldCover 2021, upravená data Copernicus, CC BY 4.0.
// Záloha a letní krajina: EOxCloudless 2016 © EOX, CC BY 4.0.
import { nacti, zacelDiry } from './snimky.js?v=fadfaa62';
import { MERCATOR, sZalohou, doCasu, slad, podilSnehu, doplnLeto, podilDer, doplnDiry } from './letni-mozaika.js?v=fadfaa62';
import { vynechPrazdne, barvaSouse, jasObrazu, sitoDruzice, sitoDlazdice, oznacVodu } from './letecky-mapa.js?v=fadfaa62';
import { ORTOFOTA, adresa, mapovy, nejvic } from './ortofota.js?v=fadfaa62';

const TERRASCOPE = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0' +
  '&styles=&crs=EPSG:3857&time=2021-01-01&layers=esa-worldcover-';
const DRUZICE = TERRASCOPE+'s2rgbnir-10m-2021-v2_tcc&format=image/jpeg';
const POKRYV = TERRASCOPE+'map-10m-2021-v2_map&format=image/png';
// Limit jedné dlaždice a čtveřice dlaždic z mapového serveru v bajtech.
const LIMIT = 240000, LIMIT_BLOKU = 900000, SOUBEZNE = 4;
const platno = new OffscreenCanvas(256,256).getContext('2d',{ willReadFrequently:true });
// Spojení se může ztratit i uprostřed přistání. Vlákno se pak už neptá.
const bezSite = () => self.navigator?.onLine===false;
// Dlaždice, kterou služba nemá, není výpadek. Některé odpovídají kódem 400.
const chybi = e => e.stav===404 || e.stav===400;

// Stahují se nejvýš čtyři soubory najednou, v pořadí od středu ven.
const fronta = [];
let bezi = 0;
function dalsi() {
  while(bezi<SOUBEZNE && fronta.length) {
    bezi++;
    fronta.shift()().finally(()=>{ bezi--; dalsi(); });
  }
}
// Služba, která osmkrát po sobě selže, dostane půl minuty klid. Chyby chodí
// rychleji než obrázky, kratší řada by zastavila i službu, které vypadává jen něco. Hra zatím
// použije sousední zdroj nebo družici a na každou dlaždici nečeká devět vteřin.
// Druhé pokusy se nepočítají, ty se u pár vadných dlaždic sejdou za sebou.
const selhani = {}, klid = {};
function soubor(id,url,limit,znovu) {
  return new Promise((ok,ne) => {
    fronta.push(async () => {
      if(bezSite() || klid[id]>performance.now()) return ne(new Error('Bez spojení.'));
      const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),9000);
      try {
        const blob = await nacti(url,konec.signal,limit,ORTOFOTA[id].typ || 'image/');
        selhani[id] = 0;
        ok({obraz:await createImageBitmap(blob),bajty:blob.size});
      } catch(e) {
        if(!chybi(e) && !znovu && (selhani[id] = (selhani[id]||0)+1)>7) { klid[id] = performance.now()+30000; selhani[id] = 0; }
        ne(e);
      } finally { clearTimeout(cas); }
    });
    dalsi();
  });
}

// Mapový server pošle čtyři sousední dlaždice v jednom obrázku a hrubší zdroj
// jednu dlaždici, která se rozdělí na čtyři. Obrázek se drží, dokud se
// zpracovává dávka, protože se na něj dočkají všechny čtyři.
const bloky = new Map();
async function kus(id,u) {
  const zdroj = ORTOFOTA[id], server = mapovy(zdroj), hloub = server ? 0 : Math.max(0,u.z-nejvic(id));
  if(!server && !hloub) return {...await soubor(id,adresa(zdroj,u.z,u.x,u.y),LIMIT,u.znovu),x:0,y:0,strana:256,jeden:true};
  const [bx,by] = server ? u.blok : [u.x>>hloub,u.y>>hloub], strana = 256>>hloub, klic = [id,u.z,bx,by].join();
  if(!bloky.has(klic)) {
    const b = server ? soubor(id,adresa(zdroj,u.z,bx,by,2),LIMIT_BLOKU,u.znovu) : soubor(id,adresa(zdroj,u.z-hloub,bx,by),LIMIT,u.znovu);
    b.catch(()=>bloky.delete(klic));
    bloky.set(klic,b);
  }
  const b = await bloky.get(klic), bajty = b.bajty;
  b.bajty = 0;
  return {obraz:b.obraz,bajty,strana,x:(u.x-(bx<<hloub))*strana,y:(u.y-(by<<hloub))*strana};
}

async function dlazdice(u) {
  const zdroje = [];
  let body, bajty = 0, chyba = false;
  for(const id of u.zdroje) {
    let v;
    try { v = await kus(id,u); } catch(e) { chyba ||= !chybi(e); continue; }
    bajty += v.bajty;
    platno.clearRect(0,0,256,256);
    if(v.obraz.width>=v.x+v.strana && v.obraz.height>=v.y+v.strana) platno.drawImage(v.obraz,v.x,v.y,v.strana,v.strana,0,0,256,256);
    else chyba = true;
    if(v.jeden) v.obraz.close();
    const novy = platno.getImageData(0,0,256,256);
    let pryc = vynechPrazdne(novy.data,256,ORTOFOTA[id].bila);
    if(pryc>.995) continue;
    // Na hranici doplní chybějící část snímku soused.
    if(body) for(let i=0;i<body.data.length;i+=4) { if(!body.data[i+3]) for(let k=0;k<4;k++) body.data[i+k] = novy.data[i+k]; }
    else body = novy;
    zdroje.push(id);
    if(pryc && zdroje.length>1) { pryc = 0; for(let i=3;i<body.data.length;i+=4) pryc += !body.data[i]; }
    if(!pryc) break;
  }
  if(!body) return {bajty,chyba,mimo:!chyba};
  const cely = u.uroven==='vyrez', jas = cely ? jasObrazu(body.data) : 0, sito = cely ? sitoDlazdice(body.data) : undefined;
  return {sito,obraz:await createImageBitmap(body,{premultiplyAlpha:'none'}),jas,bajty,zdroje,zvetseni:2**Math.max(0,u.z-nejvic(zdroje[0]))};
}

let rozdelano = 0;
async function hotova(u) {
  rozdelano++;
  let v = await dlazdice(u).catch(()=>({chyba:true}));
  // Krátký výpadek zopakujeme, chybějící dlaždici ne.
  if(v.chyba && !bezSite()) { await new Promise(ok=>setTimeout(ok,900)); v = await dlazdice({...u,znovu:true}).catch(()=>({chyba:true})); }
  postMessage({uroven:u.uroven,x:u.x,y:u.y,obraz:v.obraz,jas:v.jas||0,sito:v.sito,bajty:v.bajty||0,zdroje:v.zdroje||[],zvetseni:v.zvetseni||1,chyba:!!v.chyba,mimo:!!v.mimo},v.obraz ? [v.obraz] : []);
  if(--rozdelano) return;
  for(const b of bloky.values()) b.then(({obraz})=>obraz.close(),()=>{});
  bloky.clear();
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
  return {body, bajty:blob.size, mimo:vynechPrazdne(body.data,u.bodu)>.98};
}
// Mapa pokryvu stejného čtverce. Hra ji potřebuje jen k rozpoznání vody.
async function pokryv(u,signal) {
  const n = u.bodu>600 ? 768 : 512;
  const blob = await nacti(`${POKRYV}&width=${n}&height=${n}&bbox=${u.box}`,signal,420000,'image/');
  const obraz = await createImageBitmap(blob);
  const g = new OffscreenCanvas(n,n).getContext('2d',{ willReadFrequently:true });
  g.drawImage(obraz,0,0,n,n);
  obraz.close();
  return {body:g.getImageData(0,0,n,n).data,n,bajty:blob.size};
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
// když se hlavní do devíti vteřin neozve. Mapa vody ho nezdrží: když dorazí
// později, pošle se snímek s vyznačenou vodou znovu.
async function druzice(u,pokus=0) {
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),28000);
  let v, obraz, voda, pozde;
  try {
    if(bezSite()) throw new Error('Bez spojení.');
    voda = pokryv(u,konec.signal).catch(()=>null);
    v = await sZalohou(stahni(DRUZICE,u,konec.signal),()=>letni(u,konec.signal),5000,9000);
    if(!v.mimo) {
      const {data} = v.body, sneh = v.leto ? 0 : podilSnehu(data,u.bodu);
      // Leto je podíl letního snímku. Zůstane prázdné, dokud je v krajině
      // zimní sníh: v zimě tam patří, jindy ho zakryje aspoň shader. Kvůli
      // pár bílým střechám a skleníkům se na zálohu neptáme.
      if(sneh<.003) v.leto ??= 0;
      const m = await doCasu(voda,1200), tani = sneh>.01 && u.leto, deravy = m && podilDer(data,u.bodu,m)>.01;
      if(tani || deravy) {
        const l = await doCasu(letni(u,konec.signal),8000);
        if(l) {
          v.bajty += l.bajty;
          if(tani) v.leto = doplnLeto(data,l.body.data,u.bodu);
          if(deravy) v.diry = doplnDiry(data,l.body.data,u.bodu,m,u.zima);
        }
      }
      zacelDiry(data,u.bodu);
      v.stred = barvaSouse(data);
      if(m) { oznacVodu(data,u.bodu,m.body,m.n); v.bajty += m.bajty; }
      else pozde = voda;
      if(u.uroven==='vnitrni') v.sito = sitoDruzice(data,u.bodu);
      obraz = await createImageBitmap(v.body,{premultiplyAlpha:'none'});
    }
  } catch { v = {chyba:true}; }
  finally { if(!pozde) { clearTimeout(cas); konec.abort(); } }
  if(v.chyba && !pokus && !bezSite()) { setTimeout(()=>druzice(u,1),2500); return; }
  postMessage({uroven:u.uroven,klic:u.klic,obraz,stred:v.stred,sito:v.sito,leto:v.leto,diry:v.diry,bajty:v.bajty||0,chyba:!!v.chyba,mimo:!!v.mimo},obraz ? [obraz] : []);
  const m = await pozde;
  clearTimeout(cas);
  konec.abort();
  if(!m) return;
  oznacVodu(v.body.data,u.bodu,m.body,m.n);
  obraz = await createImageBitmap(v.body,{premultiplyAlpha:'none'});
  postMessage({uroven:u.uroven,klic:u.klic,obraz,sito:v.sito && sitoDruzice(v.body.data,u.bodu),bajty:m.bajty,znovu:true},[obraz]);
}

self.onmessage = ({data}) => {
  data.druzice?.forEach(u=>druzice(u));
  data.dlazdice?.forEach(hotova);
};
