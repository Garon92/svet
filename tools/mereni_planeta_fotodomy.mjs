// Nezávislá kamera nevstupuje do výběru, kalibrace ani rozvržení oken.
// Skript pracuje jen s místními záznamy. Vypisuje počty a kontrast,
// nikoli kopie snímků nebo zeměpisné souřadnice.
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { jas, pohledyDomu, promitni, vzorek } from '../assets/planeta/foto-rovina.js';
import { pouzijFotky } from '../assets/planeta/fotopruskum.js';
import { vyberKamery } from '../assets/planeta/fotopary.js';
import { modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { osazeni, rozvrh, stredOkna } from '../assets/planeta/ctvrt.js';
import { vyrez,vstupy as nactiVstupy } from './planeta_opakovani.cjs';
import { detaily } from './planeta_detail.mjs';

// V měřené výšce porovnáme střed předpokládaného okna s oběma
// sousedními ostěními. Neměníme polohu podle výsledku kontroly.
function kontrast(p,x,y,h,sirka){
  const k=p.a.k;
  const pruh=u=>{
    const a=promitni(p,u,true);
    if(!a)return;
    const vz=[];
    for(const dy of [-.22,0,.22]){
      const c=vzorek(k,a.u,a.radek(y+h*dy));
      if(c)vz.push(jas(c));
    }
    if(vz.length<2)return;
    return vz.reduce((a,b)=>a+b)/vz.length;
  };
  const hodnoty=[-.69,-.21,0,.21,.69].map(t=>pruh(x+t*sirka));
  if(!hodnoty.every(Number.isFinite))return;
  const [l,a,b,c,r]=hodnoty;
  return (l+r)*.5-(a+b+c)/3;
}

export function zmerDomy({data,fotky,kontrola,profil=data.profil}){
  if(kontrola.some(k=>fotky.some(v=>k.udaje.id===v.udaje.id)))throw Error('Kontrolní snímek je mezi zdroji');
  const ks=vyberKamery(fotky,data.podrobneFoto?24:7);
  profil.snimky={};
  pouzijFotky(data,ks,profil);
  const okoli=okoliDomu(data.buildings);
  const m=profil.snimky.fotodomy;
  const r={...m,otvory:0,kontrolnich:kontrola.length,viditelnych:0,tmavsich:0,kontrast:0,
    srovnatelnych:0,pred:0,po:0};
  for(const b of data.buildings)for(const v of b.fotosteny||[])for(const q of v.rady)r.otvory+=q.osy.length;
  for(const k of kontrola){
    for(const s of pohledyDomu(data,[k,...ks])){
      const p=s.pohledy.find(p=>p.a.k.udaje.id===k.udaje.id);
      const v=s.b.fotosteny?.find(v=>v.hrana===s.hrana);
      if(!p || !v?.osy.length)continue;
      // Výchozí modul včetně původního odhadu z ulice. Srovnáváme
      // nejbližší výchozí osu v téže výšce a na stejně širokém pruhu.
      const d=modelDomu({...s.b,fotosteny:undefined,fotoPatra:undefined},data,profil,()=>1,okoli);
      const c=d.pruceli?.hrana===v.hrana || d.pruceli?.hrana==null?d.pruceli:null;
      const o=rozvrh(s.L,osazeni(d,c).modul,c?.osy);
      const puvodni=d.zed || c?.plne?.includes(s.hrana)?[]:
        Array.from({length:o.n},(_,i)=>stredOkna(o,i));
      for(const q of v.rady)for(const [i,x] of q.osy.entries()){
        const cena=t=>kontrast(p,t,q.y,q.vyska,q.sirky?.[i]??v.roztec*v.sirka);
        const j=cena(x);
        if(!Number.isFinite(j))continue;
        r.viditelnych++;r.kontrast+=j;
        if(j>10)r.tmavsich++;
        if(!puvodni.length)continue;
        const l=cena(puvodni.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b));
        if(!Number.isFinite(l))continue;
        r.srovnatelnych++;r.pred+=l;r.po+=j;
      }
    }
  }
  return r;
}

// U každé zmrazené sady postupně dáme stranou jednu kameru ze
// vstupní sedmice. Původní záchytný snímek se vůbec neotevírá.
async function krizem(slozka,mista){
  if(!slozka || !mista.length)throw Error('Chybí PLANETA_FOTO nebo názvy sérií');
  const rezervovane=new Set(JSON.parse(await readFile(join(slozka,'vzorek.json'),'utf8')).map(k=>k.id));
  const soucet={};
  for(const jmeno of mista){
    if(!/^[a-z0-9_-]+$/.test(jmeno))throw Error('Neplatný název série');
    const {vstupy}=nactiVstupy(slozka,jmeno,rezervovane);
    const podrobne=process.env.PLANETA_HLOUBKA==='1';
    if(podrobne || process.env.PLANETA_HD==='1')detaily(slozka,jmeno,vstupy,rezervovane,podrobne?2048:1024);
    const mapa=await readFile(join(slozka,'mapy',jmeno+'.json'),'utf8');
    for(const k of vstupy){
      const data=vyrez(JSON.parse(mapa));
      data.podrobneFoto=podrobne;
      const m=zmerDomy({data,fotky:vstupy.filter(a=>a!==k),kontrola:[k]});
      for(const pole of ['kontrolnich','otvory','viditelnych','tmavsich','kontrast','srovnatelnych','pred','po'])
        soucet[pole]=(soucet[pole]||0)+m[pole];
      console.log(JSON.stringify({misto:jmeno,kamera:vstupy.indexOf(k),...m}));
    }
  }
  console.log(JSON.stringify({soucet}));
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='--krizem')await krizem(process.env.PLANETA_FOTO,process.argv.slice(3));
  else for(const f of process.argv.slice(2)){
    const sada=JSON.parse(await readFile(f,'utf8'));
    for(const k of [...sada.fotky,...sada.kontrola]){
      for(const pole of ['detail','pixely']){
        const q=k[pole];
        k[pole]=new Uint8ClampedArray(typeof q==='string'?Buffer.from(q,'base64'):q);
      }
      if(k.detail.length!==512*320*4 || k.pixely.length!==128*80*4)throw Error('Chybí rastr snímku');
    }
    console.log(JSON.stringify({misto:basename(f),...zmerDomy(sada)}));
  }
}
