// Stavivo domu z barvy v mapové dlaždici. Bez sítě, v metrech.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { atributyBudovy, modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { zed } from '../assets/planeta/ucel.js';
import { barvaSkla } from '../assets/planeta/sloh.js';
import { bezOtvoru } from '../assets/planeta/zdivo.js';

const kvadr=(w,l,x=0,z=0)=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
const zeme=(lon,lat,stat,region)=>({...oblast([lon,lat],'online'),stat,...(region ? {region} : {})});
const cesko=zeme(14.42,50.08,'CZE','stred'), kanada=zeme(-123.12,49.28,'CAN','zapad'), britanie=zeme(-.1,51.5,'GBR','zapad'),
  ghana=zeme(-.2,5.55,'GHA','tropy'), finsko=zeme(25,60.2,'FIN','sever'), polsko=zeme(21,52.2,'POL','stred');
const mesto=okoliDomu(Array.from({length:196},(_,i)=>({p:kvadr(20,16,i%14*24-115,Math.floor(i/14)*22-114),levels:5,tvar:'hipped'})));
const vesnice=okoliDomu([{p:kvadr(10,9),levels:1}]);
const model=(b,misto,okoli=mesto)=>modelDomu({id:9,p:kvadr(40,30),...b},{origin:[14,50],meta:{},step:8},misto,()=>6,okoli);
// Dům tak, jak přijde z dlaždice: výška a barva, která může být jen kódem staviva.
const dlazdice=(colour,h,misto,navic={},okoli)=>model({...atributyBudovy({colour,render_height:h}),...navic},misto,okoli);
const kody={glass:'#5a81a0',brick:'#bd8161',plaster:'#dadbdb',wood:'#d48741',concrete:'#d3c2b0',metal:'#b7b1a6',stone:'#b4a995',mud:'#9d8b75',cement_block:'#6a7880',timber_framing:'#b3b0a9'};

test('Pevná barva z dlaždice je kód staviva, ne nátěr',()=>{
  for(const [material,colour] of Object.entries(kody)) {
    const b=atributyBudovy({colour,render_height:12});
    assert.equal(b.material,material);
    assert.equal(b.omitka,undefined,material);
    assert.equal(b.kodStaviva,parseInt(colour.slice(1),16));
    assert.equal(atributyBudovy({colour:colour.toUpperCase()}).material,material);
  }
  // Skutečná barva zůstane barvou, o stavivu nic neříká.
  assert.deepEqual(atributyBudovy({colour:'#5a81a1',render_height:12}),{h:12,omitka:0x5a81a1});
  // Přesnější údaj z mapy má přednost, kód se za nátěr nevydává ani pak.
  const oceli=atributyBudovy({colour:'#b7b1a6','building:material':'steel'});
  assert.deepEqual([oceli.material,oceli.omitka,oceli.kodStaviva],['steel',undefined,undefined]);
  assert.equal(atributyBudovy({colour:'#5a81a0','building:colour':'#ffffff'}).omitka,0xffffff);
});

test('Skleněný dům je prosklený v paneláku, činžáku i ve věži',()=>{
  for(const misto of [cesko,kanada,britanie,polsko]) for(const h of [9,21,60,125]) for(const typDomu of ['apartments','office',undefined,'commercial']) {
    const d=dlazdice(kody.glass,h,misto,{typ:typDomu});
    assert.deepEqual([d.arch,d.zed,d.omitka],[typ.sklo,undefined,undefined],`${misto.stat} ${h} ${typDomu}`);
  }
  // Prosklené schodiště je úzké, pořád má sklo. Tenký skleněný plát zůstane bez oken a má barvu skla.
  for(const p of [kvadr(4,5),kvadr(3.4,4)]) for(const h of [5.5,18]) assert.deepEqual([dlazdice(kody.glass,h,cesko,{p}).zed,dlazdice(kody.glass,h,cesko,{p}).arch],[undefined,typ.sklo]);
  assert.equal(dlazdice(kody.glass,60,kanada,{p:kvadr(1.2,20)}).zed,undefined);
  const plat=dlazdice(kody.glass,4,kanada,{p:kvadr(.5,3)});
  assert(plat.zed && plat.omitka>0x500000 && (plat.omitka&255)>(plat.omitka>>16),'barva skla');
});

test('Každé stavivo dostane svoji zeď a jiné neprozradí cihly ani prkna',()=>{
  assert.equal(dlazdice(kody.brick,21,cesko,{typ:'apartments'}).arch,typ.cihla);
  assert.equal(dlazdice(kody.brick,8,britanie,{typ:'house',p:kvadr(6,9)}).arch,typ.radovy);
  assert.equal(dlazdice(kody.brick,8,kanada,{typ:'house',p:kvadr(9,9)},vesnice).arch,typ.cihla);
  assert.equal(dlazdice(kody.brick,9,polsko,{typ:'industrial'}).arch,typ.tovarna);
  assert.equal(dlazdice(kody.wood,7,finsko,{typ:'house',p:kvadr(9,9)},vesnice).arch,typ.drevo);
  assert.equal(dlazdice(kody.mud,4,ghana,{typ:'house',p:kvadr(8,6)},vesnice).arch,typ.hlineny);
  assert.equal(dlazdice(kody.stone,6,britanie,{typ:'house',p:kvadr(9,7)},vesnice).arch,typ.zdeny);
  assert.equal(dlazdice(kody.timber_framing,9,cesko,{typ:'house',p:kvadr(9,9)},vesnice).hrazdeni,true);
  // Plechový přístřešek je hala, plechem obložený mrakodrap má okna.
  assert.equal(dlazdice(kody.metal,5,ghana,{p:kvadr(20,30)},vesnice).arch,typ.hala);
  assert.equal(dlazdice(kody.metal,90,kanada).arch,typ.kancelare);
  assert.equal(dlazdice(kody.metal,40,kanada,{typ:'apartments'}).arch,typ.novy);
  for(let id=0;id<60;id++) for(const s of ['plaster','concrete','stone','cement_block']) {
    const cinzak=dlazdice(kody[s],24,britanie,{id,typ:'apartments'}).arch, domek=dlazdice(kody[s],7,finsko,{id,typ:'house',p:kvadr(9,9)},vesnice).arch;
    assert(![typ.cihla,typ.radovy].includes(cinzak),`${s} ${id}: ${cinzak}`);
    assert.notEqual(domek,typ.drevo,`${s} ${id}`);
  }
});

test('Modrý dům bez staviva nemá modré cihly, světle modrý panelák zůstane panelákem',()=>{
  assert(barvaSkla(0x4f7590) && !barvaSkla(0xb8cede) && !barvaSkla(0x8a5a44) && !barvaSkla(undefined));
  for(let id=0;id<60;id++) {
    assert.equal(model({id,h:125,typ:'apartments',omitka:0x4f7590},kanada).arch,typ.sklo);
    assert.equal(model({id,h:28,typ:'apartments',omitka:0x4f7590},kanada).arch,typ.novy);
    assert.notEqual(model({id,h:28,typ:'apartments',omitka:0xb8cede},kanada).arch,typ.cihla);
    assert.notEqual(model({id,h:38,typ:'apartments',omitka:0xb8cede},cesko).arch,typ.sklo);
    assert.notEqual(model({id,h:21,rok:1905,typ:'apartments',omitka:0x4f7590},cesko).arch,typ.sklo);
  }
});

test('Slepá zeď je ze stejného staviva a díly jedné budovy mají jeden odstín',()=>{
  for(const [m,z] of [['brick',zed.cihla],['stone',zed.kamen],['concrete',zed.beton],['wood',zed.drevo],['plaster',zed.omitka]])
    assert.equal(bezOtvoru({material:m,arch:typ.mestsky}),z,m);
  const rodic='omt/8', casti=Array.from({length:12},(_,i)=>[10,11,i%4*12,18+i%3,Math.floor(i/4)*13]).map(([w,l,x,h,z],i)=>({...atributyBudovy({colour:kody.stone,render_height:h}),id:'d/'+i,p:kvadr(w,l,x,z),rodic,typ:'commercial'}));
  const okoli=okoliDomu(casti), domy=casti.map(b=>modelDomu(b,{origin:[14,50],meta:{},step:8},cesko,()=>6,okoli)), barvy=new Set();
  for(const d of domy) postavDomy([d],[],cesko,false,(x,y,z,c,u)=>{ if(u>=0) barvy.add(c.getHex()); },h=>new Color(h),()=>6,{strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30});
  assert.equal(barvy.size,1,`odstíny ${[...barvy].map(b=>b.toString(16))}`);
});

test('Mrakodrap složený jen z úzkých dílů má okna, štíhlá věž bez nich zůstane',()=>{
  // Vancouver: osm pásů po sedmdesáti metrech čtverečních, každý jinak vysoký.
  const rodic='omt/5', pasy=[75,70,80,85,90,85,80,75].map((h,i)=>({id:'v/'+i,p:kvadr(24,3,0,i*3),h,rodic}));
  const okoli=okoliDomu(pasy), domy=pasy.map(b=>modelDomu(b,{origin:[-123,49],meta:{},step:8},kanada,()=>6,okoli));
  for(const d of domy) assert.deepEqual([d.zed,d.arch,!!d.clanek],[undefined,domy[0].arch,false]);
  assert(![typ.chram,typ.omitka].includes(domy[0].arch));
  // Jeden díl větší než ostatní na tom nic nemění. Věž radnice nad nízkou budovou zůstane věží.
  const smes=[...pasy.slice(0,6),{id:'v/9',p:kvadr(24,7,0,22),h:85,rodic}], kolem=okoliDomu(smes);
  for(const b of smes) assert.equal(modelDomu(b,{origin:[-123,49],meta:{},step:8},kanada,()=>6,kolem).zed,undefined,b.id);
  const radnice=[{id:'r/0',p:kvadr(50,40),h:25,rodic:'omt/7'},{id:'r/1',p:kvadr(8,8,20,10),h:62,rodic:'omt/7'}], namesti=okoliDomu(radnice);
  assert.equal(modelDomu(radnice[1],{origin:[14,50],meta:{},step:8},cesko,()=>6,namesti).zed,zed.vez);
  // Stupně jedné štíhlé věže leží nad sebou a plochu jen opakují.
  const stupne=[[0,40],[40,58],[58,72],[72,80]].map(([spodek,h],i)=>({id:'w/'+i,p:kvadr(9.5-i,9.5-i),h,spodek,rodic:'omt/6'}));
  const samy=okoliDomu(stupne);
  assert(stupne.every(b=>modelDomu(b,{origin:[-123,49],meta:{},step:8},kanada,()=>6,samy).zed));
});
