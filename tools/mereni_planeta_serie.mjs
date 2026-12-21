// Vyhodnocení nezávislého pohledu bez herního vykreslovače.
// Při výpočtu geometrie jsou vyhrazená ID zakázána i v sousední sérii.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { detaily } from './planeta_detail.mjs';
import assert from 'node:assert/strict';
import { zmer as zmerKamery } from './mereni_planeta_fotokalibrace.mjs';
import { zmerDomy } from './mereni_planeta_fotodomy.mjs';
import { vyrez,vstupy } from './planeta_opakovani.cjs';
import { kamera,pripravKameru } from '../assets/planeta/fotopruskum.js';

const dir=process.env.PLANETA_FOTO;
const json=(...casti)=>JSON.parse(readFileSync(join(dir,...casti)));
const vzorek=json('vzorek.json');
const cile=new Set(vzorek.map(v=>v.id));
const volba=process.argv.slice(2);
const vys=[];
for(const {key,id,kontrola} of vzorek){
  if(volba.length && !volba.includes(key))continue;
  assert.match(key,/^[a-z0-9_-]+$/);
  const a=vstupy(dir,key,cile),data=vyrez(json('mapy',key+'.json'));
  assert.ok(a.kontrola===id);
  assert.deepEqual(data.origin,a.origin);
  data.podrobneFoto=process.env.PLANETA_HLOUBKA==='1';
  if(data.podrobneFoto || process.env.PLANETA_HD==='1')
    detaily(dir,key,a.vstupy,cile,data.podrobneFoto?2048:1024);
  const prvni=kamera(json('sady',key,'meta.json').prvky[0],a.origin);
  assert.equal(prvni.udaje.id,id);
  const soubor=join(dir,'sady',key,id+'.jpg');
  const pix=execFileSync(process.env.PLANETA_PYTHON||'python3',['-c',
    'from PIL import Image; import sys; sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGBA").resize((512,320)).tobytes())',soubor]);
  const k=[pripravKameru(prvni,new Uint8ClampedArray(pix))];
  const kalibrace=zmerKamery(data,a.vstupy,k);
  const domy=zmerDomy({data,fotky:a.vstupy,kontrola:k});
  const {stereo,vysky}=data.profil.snimky;
  vys.push({key,kontrola,kalibrace,domy,stereo,vysky});
}
for(const kontrola of [false,true]){
  const m=vys.filter(v=>v.kontrola===kontrola);
  if(!m.length)continue;
  const suma=f=>m.reduce((s,v)=>s+(f(v)||0),0);
  const prumer=(s,n)=>n?+(s/n).toFixed(4):null;
  const pocet=suma(v=>v.kalibrace.pruhu),body=suma(v=>v.stereo?.potvrzene);
  const rohy=v=>v.stereo?.rohyPotvrzene??v.stereo?.potvrzene;
  const rohyPotvrzene=suma(rohy);
  const kontrast=suma(v=>v.domy.viditelnych),srovnani=suma(v=>v.domy.srovnatelnych);
  const vypis={
    kontrola,mist:m.length,snimky:suma(v=>v.kalibrace.celkem),kalibrovano:suma(v=>v.kalibrace.upraveno),
    spolecnePruhy:pocet,pary:suma(v=>v.kalibrace.pocet),
    fasadyPred:prumer(suma(v=>v.kalibrace.pruhu*v.kalibrace.pred),pocet),
    fasadyPo:prumer(suma(v=>v.kalibrace.pruhu*v.kalibrace.po),pocet),
    domy:suma(v=>v.domy.domy),steny:suma(v=>v.domy.steny),mistSeStenami:suma(v=>v.domy.steny>0),
    otvory:suma(v=>v.domy.otvory),osy:suma(v=>v.domy.osy),rady:suma(v=>v.domy.rady),
    vysky:suma(v=>v.vysky),overitelnych:kontrast,tmavsich:suma(v=>v.domy.tmavsich),
    kontrast:prumer(suma(v=>v.domy.kontrast),kontrast),srovnani,
    kontrastPred:prumer(suma(v=>v.domy.pred),srovnani),kontrastPo:prumer(suma(v=>v.domy.po),srovnani),
    body,rohyPotvrzene,hloubky:suma(v=>v.stereo?.hustota?.potvrzene),
    chybaPred:prumer(suma(v=>v.stereo?.pred*rohy(v)),rohyPotvrzene),
    chybaPo:prumer(suma(v=>v.stereo?.po*rohy(v)),rohyPotvrzene)
  };
  console.log(JSON.stringify(vypis));
}
