// Získání místních sérií z Panoramaxu pro předvýpočet a opakovatelný test.
// Při opakování se změněný záznam nepořizuje pod jiným identifikátorem.
import { readFileSync,writeFileSync,mkdirSync,existsSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as cekej } from 'node:timers/promises';
import { kamera,okoliKamer } from '../assets/planeta/fotopruskum.js';
import { vyberKamery,doplnKamery } from '../assets/planeta/fotopary.js';
import { ramec,nacti } from '../assets/planeta/snimky.js';
import assert from 'node:assert/strict';

const d=process.env.PLANETA_FOTO;
if(!d)throw Error('Chybí pracovní adresář PLANETA_FOTO');
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const pevne=!existsSync(join(d,'centra.json'));
const rozsirene=process.env.PLANETA_ROZSIRENI==='1',hloubka=process.env.PLANETA_HLOUBKA==='1';
const puvodni=()=>json(new URL('./planeta-serie.json',import.meta.url));
const pevnyVzorek=()=>rozsirene?[...puvodni().map(m=>({...m,kontrola:false})),
  ...json(new URL('./planeta-rozsireni.json',import.meta.url))]:puvodni();
const vzorek=pevne?pevnyVzorek():
  Object.entries(json(join(d,'centra.json'))).map(([key,[title,x,y,kontrola]])=>({key,title,origin:[x,y],kontrola:!!kontrola}));
const api='https://api.panoramax.xyz/api/';
async function dej(url,n,typ){
  await cekej(1100);
  const a=await nacti(url,AbortSignal.timeout(18000),n,typ);
  return Buffer.from(await a.arrayBuffer());
}
const pridat=Number(process.env.PLANETA_DOPLNIT||0);
assert.ok(Number.isInteger(pridat)&&pridat>=0&&pridat<=24);
const vyhrazeno=new Set(vzorek.map(m=>m.snimky?.[0]?.id).filter(Boolean));
if(pridat)assert.ok(hloubka && pevne,'Rozšíření patří k pevnému vzorku v režimu PLANETA_HLOUBKA');
async function zaznamy(m,dir,dosud){
  if(pevne&&!dosud){
    const pole=[];
    for(const {id,sada,licence} of m.snimky){
      for(const cislo of [id,sada])assert.match(cislo,/^[a-f0-9-]{36}$/);
      const f=join(dir,id+'.json');
      if(!existsSync(f))writeFileSync(f,await dej(api+'collections/'+sada+'/items/'+id,240000,'application/'));
      const p=json(f);
      assert.ok(p.id===id && p.collection===sada && p.properties.license===licence,'Změna snímku nebo licence');
      pole.push(p);
    }
    return pole;
  }
  const r=ramec(m.origin);
  if(!r)return [];
  const kandidat=[];
  for(const ulice of hloubka?okoliKamer(m.origin):[r.ulice]){
    let odpoved;
    try{odpoved=await dej(api+'search?bbox='+ulice+'&limit=48',750000,'application/')}
    catch(e){if(!dosud)throw e;continue}
    for(const p of JSON.parse(odpoved).features.slice(0,48)){
      if(vyhrazeno.has(p.id) || kandidat.some(q=>q.p.id===p.id))continue;
      const k=kamera(p,m.origin);
      if(k && (k.zaber>6 || k.pomer>=.4 && k.pomer<1.6))kandidat.push({p,k});
    }
  }
  const kamery=kandidat.map(q=>q.k);
  const vybrane=dosud?dosud.slice(1).map(p=>kamera(p,m.origin)):vyberKamery(kamery,9);
  const zacatek=dosud?vybrane.length:0;
  if(hloubka){
    const cesta=join(d,'mapy',m.key+'.json'),mapa=existsSync(cesta)?json(cesta):null;
    const domy=mapa?.origin?.every((v,i)=>v===m.origin[i])?mapa.buildings:[];
    const pocet=dosud?Math.min(pridat,24-vybrane.length):25-vybrane.length;
    vybrane.push(...doplnKamery(vybrane,kamery,domy,pocet));
  }
  return vybrane.slice(zacatek).map(k=>kandidat.find(a=>a.k===k).p);
}
const volba=process.argv.slice(2);
for(const m of vzorek){
  const {key,title,origin,kontrola}=m;
  if(volba.length&&!volba.includes(key))continue;
  assert.match(key,/^[a-z0-9_-]+$/);
  assert.ok(origin.length===2 && origin.every(Number.isFinite) && Math.abs(origin[0])<=180 && Math.abs(origin[1])<85);
  const dir=join(d,'sady',key);
  mkdirSync(dir,{recursive:true});
  const soubor=join(dir,'meta.json');
  const sada=existsSync(soubor)?json(soubor):{key,origin,title,kontrola,prvky:await zaznamy(m,dir)};
  assert.deepEqual(sada.origin,origin);
  if(sada.prvky.length<3){console.log(key,'málo překrývajících se pohledů');continue}
  if(pevne)assert.deepEqual(sada.prvky.map(p=>p.id),m.snimky.map(p=>p.id));
  writeFileSync(soubor,JSON.stringify(sada));
  for(const p of sada.prvky){
    const k=kamera(p,origin);
    assert.ok(k,'Nevhodný snímek nebo zdroj');
    const f=join(dir,p.id+'.jpg');
    if(existsSync(f))continue;
    const url=k.src.replace(/\/thumb\.jpg$/,'/sd.jpg');
    const b=await dej(url,3500000,'image/jpeg');
    assert.equal(b.readUIntBE(0,3),0xffd8ff);
    writeFileSync(f,b);
  }
  if(pridat){
    const pridane=[];
    for(const p of await zaznamy(m,dir,sada.prvky)){
      const k=kamera(p,origin);
      const f=join(dir,p.id+'.jpg');
      if(!existsSync(f)){
        try{
          const b=await dej(k.src.replace('/thumb.jpg','/sd.jpg'),3500000,'image/jpeg');
          if(b.readUIntBE(0,3)!==0xffd8ff)continue;
          writeFileSync(f,b);
        }catch{console.warn('Chybí doplňkový pohled',key,p.id);continue}
      }
      pridane.push(p);
    }
    writeFileSync(join(dir,'doplnek.json'),JSON.stringify(pridane));
    console.log(key,'doplněno',pridane.length);
  }
  console.log(key,sada.prvky.length);
}
