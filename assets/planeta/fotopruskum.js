// Snímky z veřejného katalogu Panoramax s otevřenou licencí, směrem,
// autorem a známým úhlem záběru. Ponecháme jen číselné údaje a zdroje.
import { kalibruj } from './fotokalibrace.js?v=49441c89';
import { spojBody } from './fotobody.js?v=49441c89';
import { pohledyDomu } from './foto-rovina.js?v=49441c89';
import { fotovysky } from './fotovyska.js?v=49441c89';
import { barevnost } from './foto-ton.js?v=49441c89';
import { dolozPovrchy } from './foto-obklad.js?v=49441c89';
import { fotodomy, souhrnDomu } from './fotodomy.js?v=49441c89';
import { fotovegetace } from './fotovegetace.js?v=49441c89';
import { nactiDetail } from './foto-rastr.js?v=49441c89';
import { doplnKamery, vyberKamery } from './fotopary.js?v=49441c89';
import { rozbor, spojRozvrhy, podilZelene } from './okenni-rytmus.js?v=49441c89';
import { doMapy, zMapy, meze, omez, uvnitr } from './prostor.js?v=49441c89';
import { vyrovnej, vzorkyZeme } from './foto-povrch.js?v=49441c89';
import { nacti, ramec } from './snimky.js?v=49441c89';

const rad = Math.PI/180;
const servery = new Set(['panoramax.openstreetmap.fr','panoramax.mapcomplete.org',
  'panoramax.osm-hr.org','images.panoramax.osm.be','images.panoramax.basi.re','nl.panoramax.xyz',
  'panoramax.osm.tw','panoramax.multimodall.com','panoramax.veloroute.hamburg','pano.kasik-gis.eu',
  'panoramax.ocarroeletrico.com','panoramax.koenhabets.nl',
  'panoramax-storage-public-fast.s3.gra.perf.cloud.ovh.net']);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const W=128, H=80;
export function kamera(f,origin) {
  const p = f?.properties;
  if (!p || !['etalab-2.0','CC-BY-SA-4.0','CC-BY-4.0','CC0-1.0'].includes(p.license) ||
      !uuid.test(f.id) || !uuid.test(f.collection) || f.geometry?.type!=='Point') return;
  let src=f.assets?.thumb?.href;
  // Novější katalog předává místo souboru cesty API. U IGN vrací API
  // přesměrování. Vytvoříme přímo adresu veřejného úložiště z ověřeného
  // ID, aby fetch nemusel povolit libovolné přesměrování z metadat.
  const api='/api/pictures/'+f.id+'/thumb.jpg';
  if(src==='https://panoramax.ign.fr'+api) {
    const prefix=f.id.slice(0,8).match(/../g).join('/');
    src='https://panoramax-storage-public-fast.s3.gra.perf.cloud.ovh.net/derivates/'+prefix+'/'+f.id.slice(9)+'/thumb.jpg';
  }
  const prime=typeof src==='string' && src.endsWith(api) && /^https:\/\/[a-z0-9.-]+\/api\/pictures\/[0-9a-f-]+\/thumb\.jpg$/.test(src);
  if (typeof src!=='string' || (!prime && !/^https:\/\/[a-z0-9.-]+\/deriva(?:tes|tives)\/[a-f0-9/-]+\/thumb\.jpg$/.test(src)) ||
      !servery.has(new URL(src).hostname)) return;
  const autor=p['geovisio:producer'];
  if(!Array.isArray(f.geometry.coordinates) || !f.geometry.coordinates.slice(0,2).every(Number.isFinite))return;
  const [x,z]=zMapy(origin,f.geometry.coordinates);
  const a=p['view:azimuth'], odchylka=p['quality:horizontal_accuracy'] ?? 9;
  if (!Number.isFinite(a) || a<0 || a>360 || !(Math.hypot(x,z)<850) || !(Number.isFinite(odchylka)&&odchylka>=0&&odchylka<=12) || typeof autor!=='string' || !autor.trim()) return;
  const o=p['pers:interior_orientation'] || {};
  const f35=Number(p.exif?.['Exif.Photo.FocalLengthIn35mmFilm']);
  const zaber=o.field_of_view || (f35>0 ? 2*Math.atan(18/f35)/rad : 0);
  if(!Array.isArray(o.sensor_array_dimensions))return;
  const [w,h]=o.sensor_array_dimensions;
  if (![w,h,zaber].every(Number.isFinite) || !(w>0 && h>0 && (zaber===360 || zaber>=34 && zaber<=115))) return;
  const udaje={autor:autor.slice(0,100),licence:p.license,id:f.id,sada:f.collection,rok:String(p.datetime).slice(0,4)};
  const sklon=p['pers:pitch']??0, otoceni=p['pers:roll']??0;
  if(!Number.isFinite(sklon) || !Number.isFinite(otoceni) || Math.abs(sklon)>25 || Math.abs(otoceni)>28)return;
  return {x,z,src,udaje,odchylka,mesic:Number(String(p.datetime).slice(5,7))||undefined,oko:zaber===360?2.25:1.65,smer:a*rad, zaber:zaber*rad, pomer:h/w,sklon:sklon*rad,otoceni:otoceni*rad};
}

// Jediný vstup pro živý průzkum i předvýpočet z vybraných snímků.
export function pripravKameru(k,obraz){
  k.sirka=W*4;k.vyska=H*4;
  if(obraz?.length!==4*k.sirka*k.vyska)throw Error('Chybné rozměry fotografie');
  k.detail=vyrovnej(k,obraz);
  k.pixely=new Uint8ClampedArray(W*H*4);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const stred=(y*4+1)*k.sirka+x*4+1;
    for(let c=0;c<3;c++){
      const i=stred*4+c;
      k.pixely[(y*W+x)*4+c]=(k.detail[i]+k.detail[i+4]+k.detail[i+k.sirka*4]+k.detail[i+k.sirka*4+4])/4;
    }
  }
  return k;
}

// U panoramat je běžný náhled perspektivním výřezem. Vztáhnout ho na
// všech 360° by přiřadilo část obrazu i ke stavbám za zády fotografa.
// Hostitel a cesta pocházejí výhradně z ověřené adresy náhledu.
export function obrazKamery(k){
  if(k.zaber>6)return {url:k.src.replace(/\/thumb\.jpg$/,'/sd.jpg'),limit:625000,pomer:.5};
  return {url:k.src,limit:145000,pomer:k.pomer};
}

export function okoliKamer(origin){
  const m=new Set();
  for(const [x,z] of [[0,0],[104,0],[-104,0],[0,104],[0,-104]]){
    const r=ramec(doMapy(origin,x,z));
    if(r)m.add(r.ulice);
  }
  return [...m];
}

async function seznam(ulice,origin,signal){
  const url='https://api.panoramax.xyz/api/search?bbox='+ulice+'&limit=48';
  const blob=await nacti(url,signal,750000,'application/');
  return JSON.parse(await blob.text()).features.slice(0,48).map(f=>kamera(f,origin)).filter(Boolean);
}

async function rozbal(fotky,signal,limit,uchovat){
  let dalsi=0;
  async function nactiDalsi(){
    while(dalsi<fotky.length && !signal.aborted){
      const k=fotky[dalsi++];
      const nahled=obrazKamery(k);
      const sd={url:k.src.replace('/thumb.jpg','/sd.jpg'),limit:limit>1024?950000:625000};
      const vyber=k.zaber>6?[sd]:limit>768?[sd,nahled]:[nahled];
      for(const {url,limit:mez} of vyber){
        try{
          const jpeg=await nacti(url,signal,mez,'image/jpeg');
          if(await nactiDetail(k,jpeg,limit,pripravKameru)){
            if(uchovat)k.jpeg=jpeg;
            break;
          }
        }catch { /* Při nedostupném detailu zkusíme menší perspektivní náhled. */ }
        if(signal.aborted)break;
      }
    }
  }
  await Promise.all([nactiDalsi(),nactiDalsi(),nactiDalsi()]);
  return fotky.filter(k=>k.pixely);
}

export async function pruzkum(r,origin,uspora=false,uchovat=false) {
  if (!r) return [];
  const uc=new AbortController(), cas=setTimeout(()=>uc.abort(),3800);
  try {
    const list=await seznam(r.ulice,origin,uc.signal);
    const fotky=vyberKamery(list);
    const vysledek=await rozbal(fotky,uc.signal,uspora?768:1024,uchovat);
    if(uchovat && vysledek.length)vysledek[0].sousedi=list.filter(k=>!fotky.includes(k));
    return vysledek;
  } catch { return []; }
  finally { clearTimeout(cas); }
}

// Jeden sousední výřez, přednost má kolmý směr k původní sérii.
export async function okoliUlice(origin,fotky,domy){
  const uc=new AbortController(),cas=setTimeout(()=>uc.abort(),6500);
  try{
    const [a,b]=fotky,dx=b.x-a.x,dz=b.z-a.z;
    const sousedi=a.sousedi||[];
    const r=okoliKamer(origin).slice(1).sort((a,b)=>{
      const vzd=u=>{
        const [x,z,X,Z]=u.split(',').map(Number);
        const [i,j]=zMapy(origin,[(x+X)/2,(z+Z)/2]);
        return Math.abs(dx*i+dz*j)+.01*Math.hypot(i,j);
      };
      return vzd(a)-vzd(b);
    })[0];
    if(r)sousedi.push(...await seznam(r,origin,uc.signal).catch(()=>[]));
    const dalsi=doplnKamery(fotky,sousedi,domy,4);
    return await rozbal(dalsi,uc.signal,1536,false);
  }finally{clearTimeout(cas)}
}

// Nejdříve najdeme stěnu, která je z místa fotografování skutečně vidět.
// Při nejisté poloze nebo zásahu do země snímek nepřiřadíme.
export function zasah(k,domy,u){
  const uhel=k.smer+(k.zaber>6 ? (u-.5)*k.zaber : Math.atan((2*u-1)*Math.tan(k.zaber/2)));
  const dx=Math.sin(uhel), dz=-Math.cos(uhel);
  let dum, vzd=96, hrana, delka;
  for(const d of domy) {
    for(let i=0,j=d.p.length-1;i<d.p.length;j=i++) {
      const [x,z]=d.p[j], ex=d.p[i][0]-x, ez=d.p[i][1]-z;
      const det=dx*ez-dz*ex;
      if(Math.abs(det)<.001) continue;
      const t=((x-k.x)*ez-(z-k.z)*ex)/det;
      const v=((x-k.x)*dz-(z-k.z)*dx)/det;
      if(t>0 && t<vzd && v>=0 && v<=1){dum=d;vzd=t;hrana=j;delka=v*Math.hypot(ex,ez);}
    }
  }
  if(!dum || vzd<Math.max(4,k.odchylka*1.35)) return;
  return {dum,vzd,hrana,delka};
}

const median = a=>a.sort((x,y)=>x-y)[a.length>>1];
function omitka(pixely,u) {
  // Světlé, spíše matné plochy nad úrovní očí. Přeskočit přepaly, nebe,
  // stíny oken, koruny stromů a hrany nesoucí více různých barev.
  const vzorky=[];
  for(let y=27;y<40;y++) for(let x=u-2;x<=u+2;x++) {
    const i=4*(y*W+x), r=pixely[i], g=pixely[i+1], b=pixely[i+2];
    if(Math.max(r,g,b)>244 || Math.min(r,g,b)<52 || r+2*g+b<435 ||
        b>r+9 || g>r+9 || r-b>106 || Math.abs(g-pixely[i+5])>18) continue;
    vzorky.push([r,g,b]);
  }
  if(vzorky.length<14) return;
  const c=[0,1,2].map(n=>median(vzorky.map(v=>v[n])));
  if(vzorky.filter(v=>Math.abs(v[1]-c[1])<28).length<12) return;
  return c.map(x=>Math.round(omez(x+(212-c[1])*.63,55,247)));
}

function odstin(vzorky) {
  const [r,g,b]=[0,1,2].map(n=>median(vzorky.map(v=>v[n])));
  return (r<<16)+(g<<8)+b;
}

// Pokud je v horizontálně srovnaném panoramatu nad zdí zřetelně obloha,
// odhadneme výšku průsečíku s průčelím z úhlu zdvihu a vzdálenosti.
// Samotné jedno pozorování k úpravě domu nestačí.
function silueta(k,x,vzd) {
  if(k.zaber<6 || Math.abs(k.pomer-.5)>.02 || k.odchylka>4 || vzd<Math.max(12,k.odchylka*5)  || vzd>60) return;
  let y=10;
  for(;y<38;y++) {
    const i=4*(y*W+x), r=k.pixely[i], g=k.pixely[i+1], b=k.pixely[i+2];
    if(!(b>145 && b>r+18 && b>g+3)) break;
  }
  if(y<=15 || y>=37) return;
  return 2.25+vzd*Math.tan(Math.PI*(.5-y/H));
}

export function shoda(pozorovani) {
  const vysky=pozorovani.filter(k=>k.vyska>=3 && k.vyska<60);
  for(const a of vysky) for(const b of vysky) {
    if(Math.hypot(a.x-b.x,a.z-b.z)<6 || Math.abs(a.vyska-b.vyska)>Math.min(a.vyska,b.vyska)*.14) continue;
    return Math.round((a.vyska+b.vyska)*5)/10;
  }
}

export function pouzijFotky(data,vstup,profil) {
  if(!vstup?.length) return;
  const fotky=vstup.map(k=>({...k}));
  const sn=profil.snimky??={};
  const hd=fotky.filter(k=>k.hd);
  if(hd.length)sn.detail={pocet:hd.length,max:Math.max(...hd.map(k=>k.hd.sirka)),
    pixely:hd.reduce((n,k)=>n+k.hd.pixely.byteLength/4,0),podrobne:!!data.podrobneFoto};
  if(data.heights && data.step && data.size){
    kalibruj(data,fotky,profil);
    data.fotobody=spojBody(data,fotky,profil);
  }
  zakladniOdhady(data,fotky,profil);
  const ton=barevnost(fotky);
  if(ton)sn.barevnost=ton;
  if(fotky.length<2 || !data.size || !data.step || !data.heights)return;
  const steny=pohledyDomu(data,fotky);
  fotovysky(data,fotky,profil,steny);
  fotodomy(data,fotky,profil,steny);
  if(dolozPovrchy(steny,data.podrobneFoto))sn.fotodomy=souhrnDomu(data.buildings);
  fotovegetace(data,fotky,profil);
  // Zdroje zahrnují i pohledy, které přispěly jen kalibrací či kontrolou.
  const seznam=new Map((sn.prameny||[]).filter(k=>k?.id).map(k=>[k.id,k]));
  if(sn.barevnost || sn.stereo?.body || sn.kalibrace?.upraveno || sn.fotodomy?.steny || sn.fotovegetace)
    for(const k of fotky)if(k.udaje?.id)seznam.set(k.udaje.id,k.udaje);
  if(seznam.size){
    sn.prameny=[...seznam.values()].sort((a,b)=>a.id<b.id?-1:1);
    sn.fasady??=0;
  }
  delete data.fotobody;
}

function zakladniOdhady(data,fotky,profil){
  const zdi=new Map(), prameny=[], paleta=[], zelen=[];
  const seznam=data.buildings.map(b=>({b,...meze(b.p)}));
  for(const k of fotky) {
    const podil=podilZelene(k);
    if(podil!=null) zelen.push({x:k.x,z:k.z,podil,udaje:k.udaje});
    const blizke=seznam.filter(d=>k.x>d.x0-96 && k.x<d.x1+96 && k.z>d.z0-96 && k.z<d.z1+96)
      .map(d=>d.b).filter(b=>!b.spodek && !b.kamen);
    if(blizke.some(d=>uvnitr(d.p,k.x,k.z))) continue;
    const vzorky=vzorkyZeme(k);
    if(vzorky.length>=7)(data.vzorkyZeme??=[]).push({x:k.x,z:k.z,udaje:k.udaje,vzorky});
    const pozorovani=new Map();
    for(let x=1;x<W-1;x++) {
      const stena=zasah(k,blizke,x/W);
      if(!stena) continue;
      const {dum,vzd,hrana,delka}=stena;
      if(!pozorovani.has(dum)) pozorovani.set(dum,{barvy:[],obrys:[],steny:[]});
      const p=pozorovani.get(dum);
      // Nepropojovat dvě části oddělené jinou budovou.
      let s=p.steny.at(-1);
      if(!s || s.hrana!==hrana || s.posledni!==x-1){
        s={hrana,od:delka,doM:delka}; p.steny.push(s);
      }
      s.posledni=x; s.od=Math.min(s.od,delka); s.doM=Math.max(s.doM,delka);
      if(x%4!==2 || x<6 || x>=W-5) continue;
      const rgb=omitka(k.pixely,x);
      if(!rgb) continue;
      p.barvy.push(rgb);
      const vyska=data.heights ? undefined : silueta(k,x,vzd);
      if(vyska) p.obrys.push(vyska);
    }
    let vyuzito=false;
    for(const [b,p] of pozorovani) {
      const okna=p.steny.map(s=>rozbor(k,b,s)).filter(Boolean);
      if(p.barvy.length<2 && !okna.length) continue;
      if(!zdi.has(b)) zdi.set(b,[]);
      zdi.get(b).push({x:k.x,z:k.z,vyska:p.obrys.length>=3 ? median(p.obrys) : 0, barvy:p.barvy,okna});
      vyuzito=true;
    }
    if(vyuzito) prameny.push(k.udaje);
  }
  const info=profil.snimky;
  let zmeny=0, vysky=0, clenenych=0, vyplne=0, shod=0, okolnich=0, plne=0;
  if(zelen.length>=2){
    profil.ulicniZelen=zelen.map(({x,z,podil,udaje})=>{
      if(!prameny.includes(udaje)) prameny.push(udaje);
      return {x,z,podil};
    });
  }
  const vzory=[];
  for(const [b,poz] of zdi) {
    const vzorky=poz.flatMap(p=>p.barvy);
    const pruceli=spojRozvrhy(poz.flatMap(p=>p.okna));
    if(pruceli && !b.greenhouse) {
      b.pruceli=pruceli;
      plne+=pruceli.plne?.length || 0;
      if(pruceli.roztec) {
        clenenych++;
        if(pruceli.presne) shod++;
        const {x0,x1,z0,z1}=meze(b.p);
        vzory.push({x:(x0+x1)/2,z:(z0+z1)/2,b});
      } else if (pruceli.sirka) vyplne++;
    }
    const barva=vzorky.length>=2 ? odstin(vzorky) : undefined;
    if(barva!=null) paleta.push(barva);
    if(b.omitka==null && vzorky.length>=3) { b.omitka=barva; b.zFotky=true; zmeny++; }
    if(b.levels || b.mereni || b.dmp || b.openBuildings || b.h && b.h!==5 || b.greenhouse) continue;
    const h=shoda(poz);
    if(h) { b.h=h; b.fotoVyska=true; vysky++; }
  }
  // V okruhu jednoho bloku použijeme rytmus podobných domů jen při shodě
  // dvou různých vzorů. Konkrétní polohu oken na sousedy nepřenášíme.
  if(vzory.length>=2) for(const {b,x0,z0,x1,z1} of seznam){
    if(b.pruceli || b.greenhouse || b.spodek || b.kamen || Math.max(x1-x0,z1-z0)>70) continue;
    const vzor=vzory.filter(v=>Math.hypot((x0+x1)/2-v.x,(z0+z1)/2-v.z)<85 &&
      v.b.typ===b.typ && Math.abs((v.b.levels||3)-(b.levels||3))<=2).map(v=>v.b.pruceli);
    if(vzor.length<2) continue;
    const m=median(vzor.map(p=>p.roztec));
    const typ=vzor.filter(p=>Math.abs(p.roztec-m)<.17*m);
    if(typ.length<2) continue;
    b.pruceli={roztec:m,sirka:median(typ.map(p=>p.sirka)),okoli:true,presne:false};
    okolnich++;
  }
  // Barvy z místních fotek dostanou třetinu domů, ať má paleta země jakoukoli délku.
  if(paleta.length>=3) profil.fasady=[...profil.fasady,...Array(Math.max(1,Math.round(profil.fasady.length/7.5))).fill(paleta.slice(0,4)).flat()];
  else if(!zmeny && !vysky && !clenenych && !vyplne && !plne && !profil.ulicniZelen) return;
  Object.assign(info,{prameny,fasady:zmeny,vysky,paleta:paleta.length>=3,clenenych,vyplne,shod,okolnich});
}
