// Sestavení pevného vzorku ještě před spuštěním hry. Fotografii vybíráme
// výlučně podle polohy a metadat. Obsah výhledu hraje roli až při hodnocení.
import {readFileSync as cti, writeFileSync as zapis,existsSync,mkdirSync} from 'node:fs';
import vyhledy from './planeta_vyhledy.cjs';
import {kamera} from '../assets/planeta/fotopruskum.js';
const d=process.env.PLANETA_FOTO, rad=Math.PI/180;
if(!d) throw Error('Nastav PLANETA_FOTO na pracovní adresář mimo repozitář');
const vzorek=d+'/vzorek.json';
mkdirSync(d+'/odkazy',{recursive:true});
mkdirSync(d+'/foto',{recursive:true});
const cekej=ms=>new Promise(r=>setTimeout(r,ms));
async function dej(url,n,typ){
  await cekej(1050);
  const r=await fetch(url,{headers:{'User-Agent':'Globus photo test https://github.com/Garon92/svet'},signal:AbortSignal.timeout(18000),redirect:'error'});
  if(r.status===429) process.exit(2);
  const mime=r.headers.get('content-type')||'';
  if(!r.ok||!(mime.startsWith(typ)||typ==='image/jpeg'&&/^(application|binary)\/octet-stream/.test(mime))||Number(r.headers.get('content-length'))>n) throw Error('Odpověď '+r.status);
  const buf=Buffer.from(await r.arrayBuffer());
  if(typ==='image/jpeg'&&buf.readUIntBE(0,3)!==0xffd8ff)throw Error('JPEG');
  if(buf.length>n) throw Error('Velikost');
  return buf;
}
const json=p=>JSON.parse(cti(p));
if(!existsSync(vzorek)){
  const vys=[];
  const pevne=!existsSync(d+'/centra.json');
  const body=pevne?json(new URL('./planeta-vyhledy.json',import.meta.url)):
    Object.entries(json(d+'/centra.json')).map(([key,[title,lon,lat]])=>({key,title,lon,lat}));
  for(const bod of body){
    const {key,title,lon:x,lat:y}=bod;
    if(!/^[a-z0-9_-]+$/.test(key))throw Error('Neplatný klíč');
    const cesta=d+'/odkazy/'+key+'.json', r=.009/Math.cos(y*rad);
    try {
      if(!existsSync(cesta)){
        const url=pevne?'https://api.panoramax.xyz/api/collections/'+bod.sada+'/items/'+bod.id:
          'https://api.panoramax.xyz/api/search?bbox='+[x-r,y-.009,x+r,y+.009].map(t=>t.toFixed(5)).join(',')+'&limit=24';
        const data=JSON.parse(await dej(url,1900000,'application/'));
        zapis(cesta,JSON.stringify(pevne?[data]:data.features));
      }
      const kandidati=[];
      for(const f of json(cesta)){
        if(pevne && (f.id!==bod.id || f.collection!==bod.sada || f.properties?.license!==bod.licence))continue;
        const k=kamera(f,[x,y]);
        if(!k || k.pomer>1 || k.pomer<.4) continue;
        const p=f.properties, [lon,lat]=f.geometry.coordinates;
        const datum=p.datetimetz||p.datetime;
        const cas=new Date(p.datetime);
        let hour=p.datetimetz?+datum.slice(11,13)+ +datum.slice(14,16)/60:(cas.getUTCHours()+cas.getUTCMinutes()/60+lon/15+24)%24;
        if(!(hour>=6 && hour<=19))continue;
        const pano=k.zaber>6;
        kandidati.push({key,title,lon,lat,heading:p['view:azimuth'],pano,ratio:pano?.625:k.pomer,
          fov:pano?90:k.zaber/rad,tilt:p['pers:pitch']||0,roll:p['pers:roll']||0,
          height:pano?2.25:1.65,datum,hour,src:k.src,...k.udaje,presnost:p['quality:horizontal_accuracy']??null,
          vzd:Math.hypot(k.x,k.z)+4*k.odchylka});
      }
      kandidati.sort((a,b)=>a.vzd-b.vzd||a.id.localeCompare(b.id));
      if(kandidati[0])vys.push({...kandidati[0],kontrola:bod.kontrola??(vys.length%3===2)});
    } catch(e){console.warn(key,e.message)}
  }
  if(pevne && vys.length!==body.length)console.warn('Část fotografií v katalogu chybí nebo se změnily údaje.',vys.length,'/',body.length);
  zapis(vzorek,JSON.stringify(vys,null,2));
}
for(const k of json(vzorek).sort((a,b)=>a.kontrola-b.kontrola)){
  const fn=d+'/foto/'+k.key+'.jpg';
  if(existsSync(fn))continue;
  const f=json(d+'/odkazy/'+k.key+'.json').find(q=>q.id===k.id);
  if(kamera(f,[k.lon,k.lat])?.src!==k.src) throw Error('Změna zdroje');
  for(const typ of ['sd','thumb']){
    try {
      const buf=await dej(k.src.replace('/thumb.jpg','/'+typ+'.jpg'),3200000,'image/jpeg');
      zapis(fn,buf);console.log(k.key,typ,buf.length);break;
    } catch(e){console.warn(k.key,typ,e.message)}
  }
}

// Z panoramatu vytvoříme perspektivu ve směru středu, stejně jako v testu
// kamery. U běžné fotografie zachováme celý záběr.
const {chromium}=await import('playwright').catch(async()=> {
  const {createRequire}=await import('node:module');
  return createRequire(import.meta.url)('playwright');
});
const prohlizec=await chromium.launch(process.platform==='darwin'?{channel:'chromium'}:{});
mkdirSync(d+'/vzor',{recursive:true});
try{
  const p=await prohlizec.newPage();
  await p.addScriptTag({content:vyhledy.panorama.toString()});
  zapis(d+'/boky.json',JSON.stringify(json(vzorek).flatMap(vyhledy.boky),null,2));
  for(const k of json(vzorek)){
    const fn=d+'/foto/'+k.key+'.jpg';
    if(!existsSync(fn))continue;
    for(const pohled of [k,...vyhledy.boky(k)]){
      const obraz=await p.evaluate(async ({k,url})=>{
        const img=new Image();img.src=url;await img.decode();
        const w=960,h=Math.round(w*k.ratio);
        const canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        const ctx=canvas.getContext('2d');
        if(!k.pano)ctx.drawImage(img,0,0,w,h);
        else window.panorama({k,img,ctx,w,h});
        return canvas.toDataURL('image/jpeg',.95).split(',')[1];
      },{k:pohled,url:'data:image/jpeg;base64,'+cti(fn).toString('base64')});
      zapis(d+'/vzor/'+pohled.key+'.jpg',Buffer.from(obraz,'base64'));
    }
  }
}finally{await prohlizec.close()}
