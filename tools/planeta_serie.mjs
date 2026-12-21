// Získání místních sérií z Panoramaxu pro předvýpočet a opakovatelný test.
// Při opakování se změněný záznam nepořizuje pod jiným identifikátorem.
import { readFileSync,writeFileSync,mkdirSync,existsSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as cekej } from 'node:timers/promises';
import { kamera } from '../assets/planeta/fotopruskum.js';
import { vyberKamery } from '../assets/planeta/fotopary.js';
import { ramec,nacti } from '../assets/planeta/snimky.js';
import assert from 'node:assert/strict';

const d=process.env.PLANETA_FOTO;
if(!d)throw Error('Chybí pracovní adresář PLANETA_FOTO');
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const pevne=!existsSync(join(d,'centra.json'));
const vzorek=pevne?json(new URL('./planeta-serie.json',import.meta.url)):
  Object.entries(json(join(d,'centra.json'))).map(([key,[title,x,y,kontrola]])=>({key,title,origin:[x,y],kontrola:!!kontrola}));
const api='https://api.panoramax.xyz/api/';
async function dej(url,n,typ){
  await cekej(1100);
  const a=await nacti(url,AbortSignal.timeout(18000),n,typ);
  return Buffer.from(await a.arrayBuffer());
}
async function zaznamy(m,dir){
  if(pevne){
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
  const odpoved=await dej(api+'search?bbox='+r.ulice+'&limit=48',750000,'application/');
  const kandidat=JSON.parse(odpoved).features.slice(0,48).map(p=>({p,k:kamera(p,m.origin)}))
    .filter(({k})=>k && (k.zaber>6 || k.pomer>=.4 && k.pomer<1.6));
  const vybrane=vyberKamery(kandidat.map(({k})=>k),9);
  return vybrane.map(k=>kandidat.find(a=>a.k===k).p);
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
  console.log(key,sada.prvky.length);
}
