// Spustí přesně stejné měření jako živý pracovní proces. Záchytný snímek
// se nenačítá. Na výstupu stačí JSON a souřadnice v místním katalogu.
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { vyrez,vstupy } from './planeta_opakovani.cjs';
import { pouzijFotky } from '../assets/planeta/fotopruskum.js';
import { vytvorDlazdici,pripojDlazdici } from '../assets/planeta/fotodlazdice.js';
import { detaily } from './planeta_detail.mjs';
import assert from 'node:assert/strict';

const d=process.env.PLANETA_FOTO;
if(!d)throw Error('Chybí pracovní adresář PLANETA_FOTO');
const json=(...cesta)=>JSON.parse(readFileSync(join(d,...cesta),'utf8'));
const cile=json('vzorek.json');
const rezervovane=new Set(cile.map(q=>q.id));
const volba=process.argv.slice(2);
const index=[];
mkdirSync(join(d,'fotometrie'),{recursive:true});
for(const {key,id} of cile){
  if(volba.length && !volba.includes(key))continue;
  assert.match(key,/^[a-z0-9_-]+$/);
  const a=vstupy(d,key,rezervovane);
  assert.equal(id,a.kontrola);
  const klic=key+'.json',druh='mapy';
  const data=vyrez(json(druh,klic)),profil=data.profil;
  assert.deepEqual(data.origin,a.origin);
  profil.snimky={};
  data.podrobneFoto=process.env.PLANETA_HLOUBKA==='1';
  const t=performance.now();
  if(data.podrobneFoto || process.env.PLANETA_HD==='1')
    detaily(d,key,a.vstupy,rezervovane,data.podrobneFoto?2048:1024);
  pouzijFotky(data,a.vstupy,profil);
  const cas=Math.round(performance.now()-t),sn=profil.snimky;
  const q=vytvorDlazdici(data,profil),obsah=JSON.stringify(q);
  if(q.domy.length||q.porost.length||q.volno.length){
    assert.ok(Buffer.byteLength(obsah)<384000);
    assert.ok(pripojDlazdici(vyrez(json(druh,klic)),{},JSON.parse(obsah)),'Nelze připojit '+key);
    index.push([q.origin,klic]);
  }
  writeFileSync(join(d,'fotometrie',klic),obsah);
  console.log(key,a.vstupy.length,'fotek',sn.detail?.pocet||0,'HD',sn.kalibrace?.upraveno||0,'úprav',sn.stereo?.potvrzene||0,
    '3D bodů ze 3+ pohledů',sn.fotodomy?.steny||0,'zdí',sn.fotodomy?.osy||0,'os',sn.fotodomy?.rady||0,
    'řad',sn.vysky||0,'výšek',q.porost.length,'porostů',q.volno.length,'mezer',cas,'ms');
}
if(!index.length && volba.length && !volba.some(k=>cile.some(c=>c.key===k)))throw Error('Neznámá série');
writeFileSync(join(d,'fotokatalog.js'),'export const katalog='+JSON.stringify(index)+';\n');
