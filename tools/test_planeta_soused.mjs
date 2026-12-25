// Sousední svět: co hráč vidí kolem sebe, musí po přeletu zůstat, kde to bylo. Bez sítě.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { DIL, doMapy, kdeNaCare, klicBunky, klicMista, losBodu } from '../assets/planeta/prostor.js';
import { predejPorost, stejneDruhy, vysadPrevzaty, zapusteni } from '../assets/planeta/porost-souseda.js';
import { druhStromu } from '../assets/planeta/skladba.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { najdiKere } from '../assets/planeta/kere.js';
import { spojTrasy } from '../assets/planeta/zivot-trasy.js';
import { zivot } from '../assets/planeta/zivot.js';

const KROK=4*DIL;
const soused=([lon,lat],i,j)=>doMapy([lon,lat],i*KROK,j*KROK);

test('Klíč místa a los bodu jsou v sousedním světě stejné, o pár metrů dál už jiné',()=>{
  for(const origin of [[14.4213,50.0877],[-58.4,-34.61],[36.82,-1.28],[25.7,71.2]]) for(const [i,j] of [[1,0],[0,-1],[1,1]]) {
    const vedle={origin:soused(origin,i,j)}, zde={origin};
    let shod=0,ruznych=0;
    for(let k=0;k<400;k++) {
      const x=-900+losBodu(k,1)*1800, z=-900+losBodu(k,2)*1800;
      if(klicMista(zde,x,z)===klicMista(vedle,x-i*KROK,z-j*KROK)) shod++;
      if(klicMista(zde,x,z)!==klicMista(zde,x+5,z)) ruznych++;
    }
    // Délka stupně se s šířkou nepatrně mění, u hrany metru se proto klíč smí občas přehoupnout.
    assert(shod>(origin[1]>60 ? 200 : 300),[origin,i,j,shod].join(' '));
    assert.equal(ruznych,400);
  }
  // Kdo hledá místa v pravidelné síti, dostane shodný klíč vždycky.
  const prvniStred=[14.42,50.08], vedle={prvniStred,origin:soused(prvniStred,2,-1),posunSveta:[2048,-1024]};
  for(let k=-60;k<60;k++) assert.equal(klicBunky(vedle,k*24-2048,k*8+1024,8),klicBunky({origin:prvniStred},k*24,k*8,8));
  assert.notEqual(klicBunky({origin:[14.5,50.08]},0,0,8),klicBunky({origin:prvniStred},0,0,8));
  const losy=Array.from({length:4000},(_,k)=>losBodu(k%63,Math.floor(k/63)));
  assert(losy.every(v=>v>=0 && v<1));
  assert(Math.abs(losy.reduce((s,v)=>s+v)/4000-.5)<.02);
});

test('Čára useknutá okrajem výřezu ví, jak daleko je od svého začátku',()=>{
  const cara=[[0,0],[100,0],[100,50],[300,50]];
  assert.deepEqual(kdeNaCare(cara,[0,0]),[0,350]);
  assert.deepEqual(kdeNaCare(cara,[100,20]).map(Math.round),[120,350]);
  assert.deepEqual(kdeNaCare(cara,[250,50]).map(Math.round),[300,350]);
  // Zdvojený bod ani jednobodová čára nesmí skončit nesmyslným číslem.
  assert.deepEqual(kdeNaCare([[0,0],[0,0],[40,0]],[30,0]),[30,40]);
  assert.deepEqual(kdeNaCare([[5,5],[5,5]],[5,5]),[0,0]);
});

test('Podrobný porost předá starý svět všude, hrubý jen tam, kam dosáhla fotka',()=>{
  const profil=oblast([14.42,50.08],'online'), les=[1,2,3,1,0,0,.5], dil={detail:true,les,zakladnich:1,detailZeme:[]};
  assert.deepEqual(predejPorost(dil,{detail:true},profil,4,-5,true).les,les);
  assert.equal(predejPorost({...dil,detail:false},{detail:true},profil,0,0,true),null);
  assert.equal(predejPorost({...dil,detail:false},{detail:false},profil,0,0,false).detail,false);
  for(const [x,z] of [[3,0],[-4,0],[0,3],[0,-4]]) assert.equal(predejPorost({...dil,detail:false},{detail:false},profil,x,z,false),undefined);
  assert.equal(predejPorost(undefined,undefined,profil,0,0,true),undefined);
  assert.equal(predejPorost({...dil,zFotekUlice:true},undefined,profil,0,0,true),undefined);
});

test('Převzaté stromy stojí na terénu nového světa a jinde než pod střechou',()=>{
  const profil=oblast([14.42,50.08],'online'), druhy=Array.from({length:23},(_,typ)=>druhStromu(profil,typ));
  const les=[300,9,10,2,.1,0,.2, 310,9,20,1,.2,5,.3, 320,9,30,1,.3,21,.4], byliny=[305,9,12,.5,.1,2,.7];
  const prevzaty={les,druhy,byliny,zakladnich:2,detail:true,posun:[256,0]};
  assert(stejneDruhy(prevzaty,profil));
  assert(!stejneDruhy({...prevzaty,druhy:druhy.map(d=>d+' jiný')},profil));
  const vysad=(detail,strecha=()=>-1)=>{ const stromy=[],rostliny=[]; return [vysadPrevzaty(prevzaty,detail,{teren:()=>5,strecha,stromy,rostliny}),stromy,rostliny]; };
  const [n,stromy,rostliny]=vysad(true);
  assert.equal(n,2);
  assert.deepEqual([0,7,14].map(i=>stromy[i]),[44,54,64]);
  assert.deepEqual([0,7,14].map(i=>stromy[i+1]),[5-zapusteni(0,2),5-zapusteni(5,1),5-zapusteni(21,1)]);
  assert.deepEqual(rostliny.slice(0,3),[49,5,12]);
  // Vzdálený díl má jen základní stromy a žádné byliny.
  const hruby=vysad(false);
  assert.deepEqual([hruby[0],hruby[1].length,hruby[2].length],[2,14,0]);
  assert.equal(vysad(true,x=>x<50 ? 8 : -1)[1].length,14);
});

test('Keře v parku rostou na týchž místech, i když je najde sousední svět',()=>{
  const size=321, profil=oblast([14.42,50.08],'online'), origin=[14.42,50.08];
  const kere=(posunSveta,data={})=>najdiKere({origin:soused(origin,posunSveta[0]/KROK,0),posunSveta,size,step:8,heights:new Float32Array(size**2).fill(5),
    kod:new Uint8Array(size**2).fill(30),trasy:[],roads:[],areas:[],meta:{},...data},{strecha:()=>-Infinity,teren:()=>5,klic:(a,b)=>a*65536+b,profil});
  const seznam=k=>(Array.isArray(k) ? k : [...(k?.values?.() || [])]).flat().filter(b=>Number.isFinite(b?.x)).map(b=>[b.x,b.z]);
  const a=seznam(kere([0,0])), b=seznam(kere([KROK,0]));
  const okoli=(s,x0)=>s.filter(([x,z])=>Math.abs(x-x0)<150 && Math.abs(z)<150).map(([x,z])=>(x-x0).toFixed(1)+' '+z.toFixed(1)).sort();
  if(!a.length) return; // Podoba výsledku se smí změnit, polohu hlídá zkouška ve hře.
  assert.deepEqual(okoli(b,562-KROK),okoli(a,562));
});

// Pravidelná čtvrť v souřadnicích prvního světa. Každý svět dostane jen to, co leží v jeho výřezu,
// ulice přes okraj useknuté a v jiném pořadí.
function ctvrt(origin,i) {
  const dx=i*KROK, domy=[], trasy=[], n=321;
  for(let r=-12;r<=24;r++) for(let s=-12;s<=12;s++) {
    const x=r*100-dx+50, z=s*100+50;
    if(Math.max(Math.abs(x),Math.abs(z))>1260) continue;
    const p=[[x-14,z-12],[x+14,z-12],[x+14,z+12],[x-14,z+12]];
    domy.push({id:r*100+s,p,x0:x-14,x1:x+14,z0:z-12,z1:z+12,y:20,vyska:15});
  }
  const pridej=(id,a,b,navic={})=>{
    const q=[a,b].map(([x,z])=>[Math.max(-1280,Math.min(1280,x-dx)),z]);
    if(q[0][0]===q[1][0] && a[0]!==b[0] || Math.abs(q[0][0])===1280 && a[0]===b[0]) return;
    trasy.push({id,w:8,trida:'minor',chodnik:true,rady:[2.05,.7,2.05,.4],usek:[a[0]===b[0] ? 0 : q[0][0]+dx-a[0],0],kotva:[a[0]/100,a[1]/100,b[0]/100,b[1]/100],p:q,...navic});
  };
  for(let s=-12;s<=12;s++) for(let r=-12;r<24;r+=3) pridej(1000+s*50+r,[r*100,s*100],[(r+3)*100,s*100]);
  for(let r=-12;r<=24;r+=3) for(let s=-12;s<12;s+=2) pridej(9000+r*50+s,[r*100,s*100],[r*100,(s+2)*100],{w:6});
  trasy.sort((a,b)=>Math.hypot(...a.p[0])-Math.hypot(...b.p[0]));
  const stani=[];
  for(let k=0;k<40;k++) stani.push({x:520+3*k-dx,z:31,dx:0,dz:1});
  return {origin:soused(origin,i,0),posunSveta:[dx,0],domy,trasy,stani,size:n,step:8,heights:new Float32Array(n*n).fill(5),
    oblast:{...oblast(origin,'online'),stat:'CZE',vlevo:false}};
}

test('Ulice složená z několika čar má v obou světech stejný směr i číslo',()=>{
  const kus=(id,p,kotva)=>({id,w:7,trida:'minor',kotva,p});
  const a=kus(1,[[0,0],[100,0]],[1,1]), b=kus(2,[[200,3],[100,0]],[3,1]), c=kus(3,[[200,3],[320,0]],[3,1]);
  const jedna=spojTrasy([a,b,c]), dve=spojTrasy([c,b,a]), tri=spojTrasy([b,c,a]);
  assert.deepEqual([jedna,dve,tri].map(s=>s.length),[1,1,1]);
  assert.deepEqual(dve[0].p,jedna[0].p);
  assert.deepEqual(tri[0].p,jedna[0].p);
  assert.equal(dve[0].los,jedna[0].los);
  assert(jedna[0].p[0][0]<jedna[0].p.at(-1)[0]);
});

test('Zaparkovaná auta u hráče stojí po přeletu na stejných místech',()=>{
  // Jedoucí auta a chodci závisejí na délce celé ulice, tu okraj výřezu zkracuje pokaždé jinde.
  const origin=[14.42,50.08], mista=[];
  for(const i of [0,1]) {
    const scena=new T.Group(), hra=zivot(T,scena,ctvrt(origin,i),'online',false), kamera=new T.Vector3(562-i*KROK,6,0);
    const m=new T.Matrix4(), seznam=[];
    hra.krok(40,kamera,14.5);
    for(const s of scena.children) if(s.name==='stani') for(let k=0;k<s.count;k++) {
      s.getMatrixAt(k,m);
      const [x,,z]=m.elements.slice(12);
      if(Math.hypot(x-kamera.x,z)<75) seznam.push(Math.round(x-kamera.x)+' '+Math.round(z));
    }
    hra.zrus();
    mista.push(seznam);
  }
  const [a,b]=mista.map(m=>new Set(m)), shod=[...a].filter(q=>b.has(q)).length;
  assert(a.size>12 && shod>=.9*a.size && shod>=.9*b.size,[shod,a.size,b.size].join(' z '));
});
