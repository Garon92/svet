// Výstup ukládáme do lokální složky. Do vydání hry se fotografie nepřidávají.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { obrysy } from './planeta_promitnuti.mjs';
import vyhledy from './planeta_vyhledy.cjs';
const d=process.env.PLANETA_FOTO, cil=process.argv[2]||join(d,'srovnani');
const [pred='drive',po='nyni']=process.argv.slice(3);
const json=j=>JSON.parse(readFileSync(join(d,j+'.json'),'utf8'));
const hlavni=json('shoda');
const postrehy=existsSync(join(d,'postrehy.json'))?json('postrehy'):{};
const boky=existsSync(join(d,'shoda-boky.json'))?json('shoda-boky'):[];
const zaznamy=new Map([...hlavni,...boky].map(v=>[v.key,v]));
const vystup=[];
function podklady({vrstvy:v,meta:m}){
  if(!m.vectorTiles || m.vectorTiles!==m.vectorLoaded)throw Error('Chybí část podrobné mapy');
  const sn=m.fototest||{},f=sn.fotodomy,p=m.vysazeno??sn.fotovegetace;
  return [m.vectorLoaded,v.domy,v.ulice,v.foto||0,v.fasady||0,!!v.druzice,sn.kalibrace?.upraveno||0,
    sn.stereo?.potvrzene||0,f?.steny||0,f?.osy||0,f?.rady||0,sn.vysky||0,v.fotostromy??p?.stromy??0,(v.fotokere??p?.kere??0)+(v.fotoploty??p?.ploty??0),
    sn.detail?.pocet||0,f?.textury||0,f?.dvere||0,f?.balkony||0,f?.vylohy||0,f?.prujezdy||0,
    p?.prostorove||0,p?.podrost||0];
}
mkdirSync(join(cil,'snimky'),{recursive:true});
for(const k of json('vzorek')){
  const {key,title,lat,lon,autor,licence,id,sada,datum,presnost,pano,kontrola,fov,height,ratio}=k;
  if(!zaznamy.has(key))continue;
  if(!/^[a-z0-9_-]+$/.test(key))throw Error('Neplatný klíč');
  const soubor='fotometrie/'+key;
  const rekonstrukce=json(po+'/'+key).meta.rekonstrukce??
    (existsSync(join(d,soubor+'.json'))?json(soubor):null);
  const mapa=rekonstrukce?json('mapy/'+key):null;
  const uhly=[];
  for(const u of [0,90,180,270]){
    const j=key+(u?'-'+u:'');
    const vys=zaznamy.get(j);
    if(!vys)continue;
    const nove=json(po+'/'+j), puvodni=json(pred+'/'+j), kamera=nove.kamera;
    if(kamera.id!==id || kamera.sada!==sada || !vys[po] || !vys[pred])throw Error('Změna vzorku');
    const {heading,tilt,roll}=kamera;
    const info={key:j,postreh:typeof postrehy[j]==='string'?postrehy[j]:undefined,heading,tilt,roll,u,real:vys.vzor,pred:vys[pred],po:vys[po],
      dukazy:obrysy(nove,rekonstrukce,mapa),
      vrstvy:[podklady(puvodni),podklady(nove)]};
    for(const [od,doK] of [['vzor','real'],[pred,'pred'],[po,'po']]){
      copyFileSync(join(d,od,j+'.jpg'),join(cil,'snimky',j+'-'+doK+'.jpg'));
    }
    uhly.push(info);
  }
  const rozhled=[];
  for(const u of vyhledy.rozhled(k)){
    if(!existsSync(join(d,'rozhled',u.key+'.json'))) continue;
    const od=json('rozhled/'+u.key);
    if(od.kamera.id!==id || od.kamera.lat!==lat || od.kamera.lon!==lon ||
       od.kamera.heading!==u.heading || od.kamera.fov!==fov || od.kamera.ratio!==ratio ||
       od.kamera.tilt!==k.tilt || od.kamera.roll!==k.roll || od.kamera.height!==height)
      throw Error('Jiná kamera v rozhledu');
    copyFileSync(join(d,'rozhled',u.key+'.jpg'),join(cil,'snimky',u.key+'.jpg'));
    rozhled.push({key:u.key,heading:u.heading});
  }
  vystup.push({prameny:rekonstrukce?.prameny||[],key,title,lat,lon,autor,licence,id,sada,datum,presnost,pano,kontrola,fov,height,ratio,uhly,rozhled});
}
if(!vystup.length)throw Error('Chybí vyhodnocené snímky.');
const zabal=JSON.stringify(vystup).replaceAll('<','\\u003c');
const sablona=readFileSync(new URL('./planeta_galerie.html',import.meta.url),'utf8');
writeFileSync(join(cil,'Globus.html'),sablona.replace('/*SNIMKY*/[]',()=>zabal));
console.log('Místa',vystup.length,'pohledy',vystup.flatMap(k=>k.uhly).length);
