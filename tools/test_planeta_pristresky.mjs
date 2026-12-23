// Přístřešky na sloupcích a stavby, které mapa kreslí přes sebe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jePristresek, sloupkyPristresku, vyskaPristresku } from '../assets/planeta/pristresky.js';
import { srovnejPrekryvy, uvnitrStavby } from '../assets/planeta/prekryvy.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { prekazky } from '../assets/planeta/prekazky.js';
import { indexBudov, meze, uvnitr } from '../assets/planeta/prostor.js';
import { oblast } from '../assets/planeta/oblasti.js';

const obrys=(x,z,a,b)=>[[x,z],[x+a,z],[x+a,z+b],[x,z+b]];
const profil=oblast([14.42,50.08],'online'), zem=()=>5;
const model=(b,data={})=>modelDomu({id:7,h:5,...b},{meta:{},provozovny:[],step:8,...data},profil,zem);
const volno={strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30};
const kresli=d=>{ const body=[]; postavDomy([d],[],profil,true,(x,y,z,c,u=-1)=>{ assert([x,y,z].every(Number.isFinite)); body.push([x,y,z,u]); },hex=>hex,zem,volno); return body; };

test('Střecha bez stěn stojí na sloupcích a dá se pod ní projít',()=>{
  for(const typ of ['roof','canopy','carport','shelter']) {
    const d=model({typ,p:obrys(0,0,24,12),tvar:'flat'});
    assert(d.pristresek && d.podchod,typ);
    assert(d.min>5+2.2,`${typ}: podhled ${d.min-5}`);
    assert(d.y-d.min<.8);
    assert(d.sloupky.length>=6);
    for(const q of d.sloupky) assert(uvnitr(d.p,q.x,q.z) && q.y<=5);
    const f=indexBudov([d]);
    assert.equal(f(12,6,5),-Infinity,'chodec pod střechou');
    assert(Math.abs(f(12,6)-d.y)<.01,'shora střecha');
    // Mezi podhledem a zemí jsou jen sloupky, žádná souvislá stěna.
    const body=kresli(d), dole=body.filter(b=>b[1]<d.min-.5);
    assert.equal(dole.length,d.sloupky.length*4*6/2);
    for(const [x,,z] of dole) assert(d.sloupky.some(q=>Math.abs(q.x-x)<=q.r+1e-6 && Math.abs(q.z-z)<=q.r+1e-6));
  }
});

test('Dům, zvýšený díl ani vícepatrová garáž přístřešek nejsou',()=>{
  for(const b of [{typ:'house'},{typ:'garage'},{},{typ:'roof',spodek:9,h:12},{typ:'canopy',kamen:true},{typ:'roof',levels:3}]) assert.equal(jePristresek(b),false,JSON.stringify(b));
  const garaz=model({typ:'garage',p:obrys(0,0,6,5)});
  assert.equal(garaz.sloupky,undefined);
});

test('Výška přístřešku odpovídá velikosti, změřená zůstane',()=>{
  const vysky=[12,80,300,1500].map(m=>vyskaPristresku(m));
  assert.deepEqual(vysky,[...vysky].sort((a,b)=>a-b));
  assert(vysky[0]>2.3 && vysky[0]<3);
  assert.equal(vyskaPristresku(5000,11),11);
  assert.equal(vyskaPristresku(5000,0),5.6);
  assert.equal(vyskaPristresku(5000,60),15);
  const znama=model({typ:'roof',p:obrys(0,0,24,12),h:7.4,tvar:'flat'});
  assert(Math.abs(znama.y-5-7.4)<.6);
});

test('Nástupiště má řadu sloupů uprostřed, velká hala i uvnitř, stříška do L u rohů',()=>{
  const nastupiste=sloupkyPristresku(obrys(0,0,120,6),null,720);
  assert(nastupiste.length>=12 && nastupiste.length<=20);
  for(const q of nastupiste) assert(Math.abs(q.z-3)<.01);
  // Totéž natočené o 30 stupňů.
  const c=Math.cos(Math.PI/6), s=Math.sin(Math.PI/6), p=obrys(0,0,120,6).map(([x,z])=>[x*c-z*s,x*s+z*c]);
  const sikme=sloupkyPristresku(p,null,720);
  assert.equal(sikme.length,nastupiste.length);
  for(const q of sikme) assert(Math.abs(-q.x*s+q.z*c-3)<.01);
  const hala=sloupkyPristresku(obrys(0,0,60,40),null,2400);
  assert(hala.some(q=>q.x>15 && q.x<45 && q.z>10 && q.z<30));
  const mala=sloupkyPristresku(obrys(0,0,16,14),null,224);
  assert(mala.every(q=>q.x<2 || q.x>14 || q.z<2 || q.z>12));
  const L=[[0,0],[20,0],[20,5],[5,5],[5,20],[0,20]];
  for(const q of sloupkyPristresku(L,null,175)) assert(uvnitr(L,q.x,q.z));
  const dvur=[obrys(4,4,52,32)];
  assert(sloupkyPristresku(obrys(0,0,60,40),dvur,736).every(q=>!uvnitr(dvur[0],q.x,q.z)));
});

test('Do sloupku přístřešku se narazí, mezi sloupky ne',()=>{
  const d=model({typ:'roof',p:obrys(0,0,24,12),tvar:'flat'}), q=d.sloupky[0];
  const {naraz}=prekazky({domy:[d]});
  assert.equal(naraz(q.x+.1,q.z,5),true);
  assert.equal(naraz(12,6,5),false);
  assert.equal(naraz(q.x+.1,q.z,d.y+.1),false,'na střeše');
});

const dum=(p,h,navic={})=>({...meze(p),p,min:3.5,y:5+h,vyska:h+1.5,hreben:0,...navic});

test('Nižší dům uvnitř vyššího zmizí, z vyššího zůstane část nad střechou',()=>{
  const velky=dum(obrys(0,0,60,40),15), maly=dum(obrys(0,0,20,20),10), vez=dum(obrys(30,0,15,15),26,{patra:8});
  const vysledek=srovnejPrekryvy([velky,maly,vez]);
  assert.deepEqual(vysledek,[velky,vez]);
  assert(Math.abs(vez.min-(velky.y-.35))<1e-9);
  assert(vez.naStrese && vez.podchod);
  assert(vez.patra>=3 && vez.patra<=4,`pater ${vez.patra}`);
  assert.equal(velky.min,3.5);
  // Pořadí nerozhoduje.
  const a=dum(obrys(0,0,20,20),10), b=dum(obrys(0,0,60,40),15);
  assert.deepEqual(srovnejPrekryvy([a,b]),[b]);
});

test('Dva stejné obrysy nechají jeden dům',()=>{
  const a=dum(obrys(0,0,20,20),12), b=dum(obrys(.1,.1,20.4,20.2),12);
  assert.equal(srovnejPrekryvy([a,b]).length,1);
  // O kousek vyšší kopie není nástavba.
  const c=dum(obrys(0,0,20,20),12.8), d=dum(obrys(.1,.1,20.4,20.2),12);
  assert.equal(srovnejPrekryvy([c,d]).length,1);
});

test('Sousední dům, stavba ve dvoře, pod přístřeškem ani kostelní věž se nemění',()=>{
  const sousede=[dum(obrys(0,0,20,20),12),dum(obrys(20,0,20,20),9)];
  assert.equal(srovnejPrekryvy(sousede).length,2);
  const blok=dum(obrys(0,0,60,60),18,{diry:[obrys(15,15,30,30)]}), vnitrek=dum(obrys(20,20,10,10),4);
  assert.equal(uvnitrStavby(vnitrek,blok),false);
  assert.equal(srovnejPrekryvy([blok,vnitrek]).length,2);
  const strecha=dum(obrys(0,0,30,30),5,{podchod:true}), stanek=dum(obrys(10,10,4,4),2.8);
  assert.equal(srovnejPrekryvy([strecha,stanek]).length,2);
  const castecne=[dum(obrys(0,0,40,40),15),dum(obrys(30,30,20,20),9)];
  assert.equal(srovnejPrekryvy(castecne).length,2);
  const lod=dum(obrys(0,0,40,20),15,{zed:36}), vez=dum(obrys(0,5,8,8),40,{zed:35});
  srovnejPrekryvy([lod,vez]);
  assert.equal(vez.min,3.5,'kostel má vlastní pravidla');
  const budova=dum(obrys(0,0,40,20),15), zvonice=dum(obrys(0,5,8,8),40,{zed:35});
  srovnejPrekryvy([budova,zvonice]);
  assert.equal(zvonice.min,3.5,'věž stojí od země');
});
