import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rozmer,pripojDetail } from '../assets/planeta/foto-rastr.js';
import { barevnost } from '../assets/planeta/foto-ton.js';
import { pametFotografii } from '../assets/planeta/foto-pamet.js';
import { doplnKamery } from '../assets/planeta/fotopary.js';
import { pohledyDomu } from '../assets/planeta/foto-rovina.js';
import { dolozPovrchy } from '../assets/planeta/foto-obklad.js';
import { overDlazdici } from '../assets/planeta/fotodlazdice.js';
import { okoliKamer } from '../assets/planeta/fotopruskum.js';
import { zakladMereni, rozbalVrstvy, lepsiSteny, uklidMereni, pouzijZaznam } from '../assets/planeta/foto-vyrez.js';

const pramen=n=>({id:'10000000-0000-0000-0000-'+String(n).padStart(12,'0'),
  sada:'12345678-9123-4567-8123-456789012345',licence:'CC-BY-SA-4.0',autor:'Test',rok:'2024'});
function kamera(n,x,z=0,smer=0){
  return {x,z,smer,oko:1.75,zaber:Math.PI/2,pomer:.625,sirka:512,vyska:320,odchylka:1,udaje:pramen(n)};
}
const zdroje=[pramen(1).id,pramen(2).id];
const svet=()=>({origin:[1,47],size:31,heights:new Float32Array(961),waterLevel:0,step:2,roads:[],
  buildings:[{p:[[-8,-16],[8,-16],[8,-23],[-8,-23]],h:9}]});
const profil=()=>({snimky:{prameny:[pramen(1),pramen(2)]},fasady:[0xddddff]});
function platno(k,r,g,b){
  const detail=new Uint8ClampedArray(512*320*4);
  for(let i=0;i<detail.length;i+=4)detail.set([r,g,b,255],i);
  return {...k,detail};
}
function odhad(){
  const data=svet(),a=platno(kamera(1,-3),165,120,105),b=platno(kamera(2,3),180,134,116);
  const steny=pohledyDomu(data,[a,b]);
  assert.equal(dolozPovrchy(steny),1);
  return data;
}

test('Rozměry detailu nesmějí změnit poměr, zvětšit náhled ani přetéct rozpočet',()=>{
  const k=kamera(1,0),p={...k,zaber:2*Math.PI};
  assert.deepEqual(rozmer(p,2048,1024,768),[768,384]);
  assert.deepEqual(rozmer(k,512,320,1536),[]);
  assert.equal(rozmer(p,2048,1500,1024),undefined);
  assert.equal(rozmer(p,8000,4000,2048),undefined);
  const [w,h]=rozmer({...k,pomer:1.55},2400,3720,2048);
  assert.ok(w*h<=2460000 && w%8===0 && h%2===0);
  assert.equal(pripojDetail(p,768,384,new Uint8ClampedArray(768*384*4).fill(255)),false);
  const pix=new Uint8ClampedArray(768*384*4).fill(255);
  for(let i=0;i<pix.length;i+=4)pix[i+1]=i%28<16?70:180;
  assert.ok(pripojDetail(p,768,384,pix));
  assert.equal(p.hd.pixely,pix);
});

test('Kontrast vyžaduje tři různá stanoviště s podobným rozložením jasů',()=>{
  const rada=[-6,0,6].map((x,i)=>{
    const k=platno(kamera(i+1,x),186,180,185);
    for(let i=0;i<k.detail.length/2;i+=4)k.detail.fill(65,i,i+3);
    return k;
  });
  assert.equal(barevnost(rada.slice(0,2)),undefined);
  assert.equal(barevnost(rada.map(k=>({...k,x:0}))),undefined);
  const [x,z,c,t]=barevnost(rada);
  assert.ok(x===0 && z===0 && c>0 && c<=.32 && t>0 && t<=.34);
  assert.equal(barevnost(rada.map(k=>({...k,ztrata:.85}))),undefined);
});

test('Sousední výběr započítá překrytí, nepřidá duplikát a respektuje rozpočet',()=>{
  const a=kamera(1,-4),b=kamera(2,4),c=kamera(3,60,55,Math.PI);
  const d=svet(),v=doplnKamery([a],[a,b,c],d.buildings,1);
  assert.deepEqual(v,[b]);
  assert.deepEqual(v,doplnKamery([a],[c,b,a],d.buildings,1));
  assert.deepEqual(doplnKamery([a],[a,c],d.buildings,0),[]);
  const okoli=okoliKamer(d.origin);
  assert.ok(okoli.length>=3&&okoli.length<=5);
  assert.equal(new Set(okoli).size,okoli.length);
  assert.deepEqual(okoliKamer([1,89]),[]);
});

test('Ze shodné barvy nevzniknou okna ani záruka slepé stěny',()=>{
  const d=odhad(),s=d.buildings[0].fotosteny[0];
  assert.ok(s.pouzePovrch && s.omitka && s.kresba);
  assert.deepEqual(s.zdroje,zdroje);
  assert.ok(!s.plna && !s.osy.length && !s.rady.length);
  for(const druhy of [[139,64,108],[40,172,46],[212,222,247]]){
    const data=svet(),a=platno(kamera(1,-3),165,120,105),b=platno(kamera(2,3),...druhy);
    assert.equal(dolozPovrchy(pohledyDomu(data,[a,b])),0);
  }
  assert.equal(dolozPovrchy(pohledyDomu(d,[platno(kamera(1,0),165,120,105)])),0);
});

test('Přenesená vrstva výšek je oddělená a mimo mřížku nezabalí souřadnice',()=>{
  const data=svet();
  data.koruna=(x,z)=>x+z;
  const k={...kamera(1,-2),hd:{pixely:[]},detail:[],pixely:[]};
  const q=structuredClone(zakladMereni(data,profil(),[k]));
  rozbalVrstvy(q);
  assert.equal(q.data.koruna(10,8),18);
  assert.equal(q.data.koruna(205,0),undefined);
  assert.equal(q.fotky[0].hd,undefined);
  assert.equal(q.fotky[0].detail,undefined);
  data.buildings[0].h=13;
  assert.equal(q.data.buildings[0].h,9);
});

test('Do dočasné paměti patří číselné měření, znovupoužití jen na stejném místě',()=>{
  const data=odhad(),p=profil(),t=uklidMereni(data,p),v=svet();
  assert.ok(overDlazdici(t.mereni));
  assert.ok(!/pixely|jpeg|\.jpg/.test(JSON.stringify(t)));
  assert.equal(pouzijZaznam({...v,origin:[1.0001,47]},p,t),false);
  assert.ok(pouzijZaznam(v,p,t));
  assert.deepEqual(v.buildings[0].fotosteny,data.buildings[0].fotosteny);
  assert.ok(p.snimky.pamet);
  const mem=pametFotografii(1,100);
  mem.uloz(t,1000);assert.equal(mem.najdi(v.origin,1100),t);
  assert.equal(mem.najdi(v.origin,1101),undefined);
  mem.uloz(t,1500);mem.uloz({mereni:{origin:[1,49]}},1510);
  assert.equal(mem.najdi(v.origin,1520),undefined);
  mem.smaz();assert.equal(mem.najdi([1,49],1520),undefined);
});

test('Chybné štíty, barvy a přidané otvory odmítneme před prvním zápisem',()=>{
  const t=uklidMereni(odhad(),profil());
  for(const uprav of [
    d=>d.steny[0].kresba.jas[0]=NaN,d=>d.steny[0].kresba.latka='nic',d=>d.steny[0].plna=true,
    d=>d.steny[0].prvky=[{}],d=>d.silueta={h:8,hrana:0,strecha:7,jistota:.64,zdroje}
  ]){
    const v=svet(),q=structuredClone(t);
    uprav(q.mereni.domy[0]);
    assert.equal(pouzijZaznam(v,profil(),q),false);
    assert.deepEqual(v,svet());
  }
});

test('Na pozadí nepřepíšeme přesná okna obyčejnou barvou',()=>{
  const a=odhad().buildings[0].fotosteny[0];
  const b={...a,jistota:.74,rady:[{osy:[2,4]}]};
  assert.equal(lepsiSteny([b],[a]),undefined);
  assert.deepEqual(lepsiSteny([a],[b]),[b]);
});

test('120 míst nemá žádný překryv kontrolních snímků se vstupy',()=>{
  const cti=n=>JSON.parse(readFileSync(new URL('./planeta-'+n+'.json',import.meta.url)));
  const puvodni=cti('serie'),nove=cti('rozsireni'),vse=[...puvodni,...nove];
  const odlozene=new Set(vse.map(s=>s.snimky[0].id));
  const prvni=new Set(puvodni.flatMap(s=>s.snimky.map(p=>p.id)));
  assert.equal(puvodni.length,30);
  assert.equal(nove.length,90);
  assert.equal(odlozene.size,120);
  assert.equal(new Set(vse.map(v=>v.key)).size,120);
  for(const v of nove)assert.ok(v.kontrola && v.snimky.every(p=>!prvni.has(p.id)));
  for(const v of vse)assert.ok(v.snimky.slice(1).every(p=>!odlozene.has(p.id)));
});
