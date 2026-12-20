import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oblast } from '../assets/planeta/oblasti.js';
import { indexBudov } from '../assets/planeta/prostor.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';
import { provozBodu, priradProvoz } from '../assets/planeta/provoz.js';
import { bodyStaveb } from '../assets/planeta/ucel-map.js';
import { celoDomu, ulice } from '../assets/planeta/pruceli.js';
import { osazeni, typ } from '../assets/planeta/ctvrt.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { zed } from '../assets/planeta/ucel.js';
import { sitStrechy } from '../assets/planeta/strechy.js';
import { pruchody } from '../assets/planeta/pruchody.js';

const obrys=(x=0,z=0,a=30,b=12)=>[[x,z],[x+a,z],[x+a,z+b],[x,z+b]];
const profil=oblast([13.37,52.54],'online');
const zem=()=>5;
const volno={strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30};
const ulicePred=[{x:-3,z:-5,dx:50,dz:0,len:50,w:4}];
const dum=(b={})=>modelDomu({id:42,p:obrys(),h:24,levels:8,typ:'apartments',tvar:'flat',...b},
  {meta:{},provozovny:[],step:8},profil,zem);
const celo=d=>celoDomu(d,osazeni(d),osazeni(d),1,ulice(ulicePred),zem,volno);
const pesi=(...p)=>({p,w:1.65,trida:'path',podtrida:'footway'});
function vykresli(d,detail=true){
  const body=[];
  postavDomy([d],ulicePred,profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert([x,y,z,u,v,jas].every(Number.isFinite));
    body.push({x,y,z,u,v});
  },hex=>hex,zem,volno);
  assert.equal(body.length%3,0);
  return body;
}

test('Bod v obchodním přízemí neudává účel celého domu, nezahrne patro ani dvůr',()=>{
  const b={id:'8/72',p:obrys(),typ:'apartments',diry:[obrys(10,4,5,5)]};
  const data={buildings:[b],meta:{},provozovny:[]};
  const list=[
    {type:1,id:20,properties:{class:'shop',subclass:'books',name:'X'},loadGeometry:()=>[[[8,1]]]},
    {type:1,id:21,properties:{class:'cafe',level:2},loadGeometry:()=>[[[6,1]]]},
    {type:1,id:22,properties:{class:'restaurant'},loadGeometry:()=>[[[12,6]]]},
  ];
  bodyStaveb({length:3,feature:i=>list[i]},p=>p,[-80,-80,80,80],[],data.provozovny);
  priradProvoz(data);
  assert.deepEqual(b.obchody,[{x:8,z:1,typ:'knihy'}]);
  assert.equal(b.typ,'apartments');
  const d=dum(b);
  assert.equal(d.patra,8);
  assert(d.prodejna);
  for(const detail of [false,true]){
    const body=vykresli(d,detail);
    const vystava=body.filter(t=>Math.floor(t.u%32768/1024)===27);
    assert(vystava.length>0 && vystava.every(t=>t.y<=8.01 && t.z<.3));
    assert(body.some(t=>t.y>10 && Math.floor(t.u%32768/1024)===typ.bytovy));
  }
  assert.equal(provozBodu({class:'entrance',subclass:'subway_entrance'}),undefined);
  assert.equal(provozBodu({class:'shop',subclass:'vacant'}),undefined);
  assert.equal(provozBodu({class:'cafe',level:0}),'jidlo');
});

test('Nízká velká prodejna má komerční stěny a výlohu, malý obchod pod byty jim nevezme patra',()=>{
  const a={p:obrys(),h:6},b={p:obrys(0,20),h:25,typ:'apartments'};
  priradProvoz({buildings:[a,b],provozovny:[{x:3,z:2,typ:'supermarket'},{x:8,z:22,typ:'supermarket'}]});
  const d=dum({...a,tvar:null,levels:null});
  assert.equal(d.arch,typ.obchod);
  assert(d.prodejna && d.patra===1 && !d.stit);
  assert.equal(b.typ,'apartments');
  assert(!dum({}).prodejna);
});

test('Přímý vchod má přednost, samostatné konce kolmých pěšin umožní další dveře',()=>{
  const b={p:obrys()},meta={};
  const roads=[pesi([21,-11],[21,0]),pesi([27,-9],[27,0]),pesi([27,0],[33,0]),
    pesi([3,-.6],[10,-.6]),{...pesi([13,-6],[13,0]),zakaz:true}];
  priradProvoz({meta,buildings:[b],roads,vstupy:[{x:6,z:0,typ:'main'},{x:7,z:0,typ:'yes'}]});
  assert.equal(meta.vstupy,1);
  assert.equal(meta.vstupyCesty,1);
  const d=dum(b),v=celo(d);
  assert.equal(v.i,0);
  assert.equal(v.s,6);
  assert.equal(v.dalsi[0].s,21);
  assert.equal(v.lodzie.i,2);
  const body=vykresli(d);
  assert(body.some(t=>t.z>13 && t.y>8 && t.u===-8));
  for(const x of [6,21]) assert(body.some(t=>Math.abs(t.x-x)<1.2 && t.z<0 && Math.round(t.u)===-22));
});

test('Obrys sportovní haly nese prosklení pod střechou, doložená plochá krytina má přednost',()=>{
  const p=obrys(0,0,42,22);
  const b={id:'6/87',p,h:11,typ:'industrial'};
  priradProvoz({buildings:[b],provozovny:[{id:6,x:10,z:4,typ:'sports_centre'}]});
  const d=dum({...b,levels:null,tvar:null});
  assert.equal(d.zed,zed.sport);
  assert.equal(d.modelStrechy,'valena');
  assert(d.sportovniHala && !d.prodejna);
  const index=indexBudov([d]);
  assert(Math.abs(index(21,11)-16)<1e-5);
  assert(index(21,.3)<15);
  const plochaSiti=sitStrechy(d).reduce((s,t)=>s+plocha(t),0);
  assert(Math.abs(plochaSiti-42*22)<1e-5);
  for(const detail of [false,true]){
    const body=vykresli(d,detail);
    assert(body.some(t=>Math.round(t.u)===-zed.sport));
    assert(!body.some(t=>t.u>=0 || Math.round(t.u)===-23));
    if(detail) assert(body.some(t=>Math.round(t.u)===-22));
  }
  assert(!dum({...b,tvar:'flat'}).stit);
  assert(!dum({...b,tvar:null,dmp:true,sklonDmp:.3}).stit);
  const byt={p,h:26,typ:'apartments'};
  priradProvoz({buildings:[byt],provozovny:[{x:1,z:2,typ:'sports_centre'}]});
  assert.equal(byt.typ,'apartments');
});

test('Spojení dvou částí tunelu vytvoří mezi sekcemi společný rovný průchod',()=>{
  const a=dum({p:obrys(0,0,15,12)}),b=dum({p:obrys(15,0,15,12)});
  const u=[pesi([15,-9],[15,0]),pesi([15,12],[15,24])];
  assert.equal(pruchody([a,b],u,[pesi([15,0],[15,7]),pesi([15,12],[15,7])],zem),2);
  for(const d of [a,b]){
    assert.equal(d.pruchod.oblouk,0);
    vykresli(d);
  }
  assert.equal(u.length,3);
  const index=indexBudov([a,b]);
  for(const x of [14.5,15,15.5]) assert.equal(index(x,4,5),-Infinity);
  for(const x of [12,18]) assert(index(x,4,5)>18);
});

test('Jen průběžná pěšina přes obě stěny otevře blok, přízemí okolo otvoru zůstává',()=>{
  const d=dum(),u=[pesi([15,-9],[15,24])];
  assert.equal(pruchody([d],u,[],zem),1);
  assert.equal(d.pruchod.odhad,true);
  assert.equal(u.length,1);
  const index=indexBudov([d]);
  assert.equal(index(15,8,5),-Infinity);
  assert(index(12,8,5)>18);
  for(const detail of [true,false]){
    const body=vykresli(d,detail);
    assert(body.some(q=>q.y<7 && q.u>=0 && q.z===0));
    for(let i=0;i<body.length;i+=3){
      const t=body.slice(i,i+3);
      if(t.every(v=>v.y<d.min && v.z===0)) assert(t.every(v=>v.x<=14) || t.every(v=>v.x>=16));
    }
  }
  for(const trasy of [[pesi([15,-9],[15,0]),pesi([15,12],[15,24])],
    [pesi([15,-9],[15,7])],[pesi([1,-7],[28,21])],[{...u[0],most:true}],[{...u[0],zakaz:true}]]){
    assert.equal(pruchody([dum()],trasy,[],zem),0);
  }
});

test('Kratší průchod neprořízne druhé křídlo téhož domu',()=>{
  const d=dum({p:[[0,0],[32,0],[32,10],[6,10],[6,18],[32,18],[32,28],[0,28]]});
  const u=[pesi([16,-7],[16,0]),pesi([16,10],[16,14])];
  assert.equal(pruchody([d],u,[pesi([16,0],[16,10])],zem),0);
});

test('V dlouhém přízemí zůstane mezera mezi prodejnou a kavárnou',()=>{
  const d=dum({p:obrys(0,0,66,12),obchody:[{x:5,z:1,typ:'obchod'},{x:61,z:1,typ:'jidlo'}]});
  for(const detail of [false,true]){
    const body=vykresli(d,detail);
    for(const druh of [25,26]){
      const vylohy=body.filter(t=>Math.floor(t.u%32768/1024)===druh);
      assert(vylohy.length && vylohy.every(t=>druh===25 ? t.x>47 : t.x<18));
    }
  }
});
