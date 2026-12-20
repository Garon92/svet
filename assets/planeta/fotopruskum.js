// Barevný průzkum ulice. Z veřejného katalogu Panoramax použijeme jen malé
// náhledy s uvedenou otevřenou licencí, směrem, autorem a známým úhlem záběru.
// Obraz nikdy neopustí worker. Do scény přejde odstín a původ pozorování.
import { zMapy, meze, omez, uvnitr } from './prostor.js?v=6898a4cb';
import { nacti, rastr } from './snimky.js?v=6898a4cb';

const rad = Math.PI/180;
const servery = new Set(['panoramax.openstreetmap.fr','panoramax.mapcomplete.org',
  'panoramax.ign.fr','panoramax-storage-public-fast.s3.gra.perf.cloud.ovh.net']);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const W=128, H=80;
export function kamera(f,origin) {
  const p = f?.properties;
  if (!p || !['etalab-2.0','CC-BY-SA-4.0','CC-BY-4.0','CC0-1.0'].includes(p.license) ||
      !uuid.test(f.id) || !uuid.test(f.collection) || f.geometry?.type!=='Point') return;
  const src=f.assets?.thumb?.href;
  if (!src || !/^https:\/\/[a-z0-9.-]+\/deriva(?:tes|tives)\/[a-f0-9/-]+\/thumb\.jpg$/.test(src) ||
      !servery.has(new URL(src).hostname)) return;
  const autor=p['geovisio:producer'];
  const [x,z]=zMapy(origin,f.geometry.coordinates);
  const a=p['view:azimuth'], odchylka=p['quality:horizontal_accuracy'] ?? 9;
  if (!Number.isFinite(a) || !(Math.hypot(x,z)<850) || !(odchylka<=12) || typeof autor!=='string' || !autor.trim()) return;
  const o=p['pers:interior_orientation'] || {};
  const f35=Number(p.exif?.['Exif.Photo.FocalLengthIn35mmFilm']);
  const zaber=o.field_of_view || (f35>0 ? 2*Math.atan(18/f35)/rad : 0);
  const [w,h]=o.sensor_array_dimensions || [];
  if (!(w>0 && h>0 && (zaber===360 || zaber>=34 && zaber<=115))) return;
  const udaje={autor:autor.slice(0,100),licence:p.license,id:f.id,sada:f.collection,rok:String(p.datetime).slice(0,4)};
  return {x,z,src,udaje,odchylka,smer:a*rad, zaber:zaber*rad, pomer:h/w};
}

export async function pruzkum(r,origin) {
  if (!r) return [];
  const uc=new AbortController(), cas=setTimeout(()=>uc.abort(),2700);
  try {
    const url='https://api.panoramax.xyz/api/search?bbox='+r.ulice+'&limit=24';
    const blob=await nacti(url,uc.signal,750000,'application/');
    const list=JSON.parse(await blob.text()).features.map(f=>kamera(f,origin)).filter(Boolean);
    list.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||a.udaje.id.localeCompare(b.udaje.id));
    const fotky=[];
    for(const k of list) {
      // Pro další pohled je užitečnější odstup než série téměř shodných snímků.
      if(fotky.some(q=>Math.hypot(q.x-k.x,q.z-k.z)<6 && Math.cos(q.smer-k.smer)>.7)) continue;
      fotky.push(k);
      if(fotky.length>=5) break;
    }
    let dalsi=0;
    async function nactiDalsi(){
      while(dalsi<fotky.length && !uc.signal.aborted){
        const k=fotky[dalsi++];
        try { k.pixely=await rastr(await nacti(k.src,uc.signal,145000,'image/jpeg'),W,H); }
        catch { /* Náhled může chybět, původní snímek nestahovat. */ }
      }
    }
    await Promise.all([nactiDalsi(),nactiDalsi()]);
    return fotky.filter(k=>k.pixely);
  } catch { return []; }
  finally { clearTimeout(cas); }
}

// Nejdříve najdeme stěnu, která je z místa fotografování skutečně vidět.
// Při nejisté poloze nebo zásahu do země snímek nepřiřadíme.
export function zasah(k,domy,u){
  const uhel=k.smer+(k.zaber>6 ? (u-.5)*k.zaber : Math.atan((2*u-1)*Math.tan(k.zaber/2)));
  const dx=Math.sin(uhel), dz=-Math.cos(uhel);
  let dum, vzd=96;
  for(const d of domy) {
    for(let i=0,j=d.p.length-1;i<d.p.length;j=i++) {
      const [x,z]=d.p[j], ex=d.p[i][0]-x, ez=d.p[i][1]-z;
      const det=dx*ez-dz*ex;
      if(Math.abs(det)<.001) continue;
      const t=((x-k.x)*ez-(z-k.z)*ex)/det;
      const v=((x-k.x)*dz-(z-k.z)*dx)/det;
      if(t>0 && t<vzd && v>=0 && v<=1){dum=d;vzd=t;}
    }
  }
  if(!dum || vzd<Math.max(4,k.odchylka*1.35)) return;
  return {dum,vzd};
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
  if(k.zaber<6 || Math.abs(k.pomer-.5)>.02 || k.odchylka>3 || vzd<12 || vzd>60) return;
  let y=10;
  for(;y<38;y++) {
    const i=4*(y*W+x), r=k.pixely[i], g=k.pixely[i+1], b=k.pixely[i+2];
    if(!(b>145 && b>r+18 && b>g+3)) break;
  }
  if(y<=15 || y>=37) return;
  return 2+vzd*Math.tan(Math.PI*(.5-y/H));
}

export function shoda(pozorovani) {
  const vysky=pozorovani.filter(k=>k.vyska>=3 && k.vyska<60);
  for(const a of vysky) for(const b of vysky) {
    if(Math.hypot(a.x-b.x,a.z-b.z)<6 || Math.abs(a.vyska-b.vyska)>Math.min(a.vyska,b.vyska)*.14) continue;
    return Math.round((a.vyska+b.vyska)*5)/10;
  }
}

export function pouzijFotky(data,fotky,profil) {
  if(!fotky?.length || !data.buildings.length) return;
  const zdi=new Map(), prameny=[], paleta=[];
  const seznam=data.buildings.map(b=>({b,...meze(b.p)}));
  for(const k of fotky) {
    const blizke=seznam.filter(d=>k.x>d.x0-96 && k.x<d.x1+96 && k.z>d.z0-96 && k.z<d.z1+96)
      .map(d=>d.b).filter(b=>!b.spodek && !b.kamen);
    if(blizke.some(d=>uvnitr(d.p,k.x,k.z))) continue;
    const pozorovani=new Map();
    for(let x=6;x<W-5;x+=4) {
      const stena=zasah(k,blizke,x/W);
      if(!stena) continue;
      const rgb=omitka(k.pixely,x);
      if(!rgb) continue;
      const {dum,vzd}=stena;
      if(!pozorovani.has(dum)) pozorovani.set(dum,{barvy:[],obrys:[]});
      const p=pozorovani.get(dum);
      p.barvy.push(rgb);
      const vyska=silueta(k,x,vzd);
      if(vyska) p.obrys.push(vyska);
    }
    let vyuzito=false;
    for(const [b,p] of pozorovani) {
      if(p.barvy.length<2) continue;
      if(!zdi.has(b)) zdi.set(b,[]);
      zdi.get(b).push({x:k.x,z:k.z,vyska:p.obrys.length>=3 ? median(p.obrys) : 0, barvy:p.barvy});
      vyuzito=true;
    }
    if(vyuzito) prameny.push(k.udaje);
  }
  const info=profil.snimky;
  let zmeny=0, vysky=0;
  for(const [b,poz] of zdi) {
    const vzorky=poz.flatMap(p=>p.barvy);
    const barva=odstin(vzorky);
    paleta.push(barva);
    if(b.omitka==null && vzorky.length>=3) { b.omitka=barva; b.zFotky=true; zmeny++; }
    if(b.levels || b.mereni || b.h && b.h!==5 || b.greenhouse) continue;
    const h=shoda(poz);
    if(h) { b.h=h; b.fotoVyska=true; vysky++; }
  }
  if(paleta.length>=3) profil.fasady=[...profil.fasady,...paleta.slice(0,4)];
  else if(!zmeny && !vysky) return;
  Object.assign(info,{prameny,fasady:zmeny,vysky,paleta:paleta.length>=3});
}
