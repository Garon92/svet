// Izolované metrové půdorysy, test bez sítě a bez údajů o adresách.
import {test} from 'node:test';
import assert from './tvrzeni.mjs';
import {Ray,Vector3} from '../assets/vendor/three-187/three.core.js';
import {priradProvoz,typZony} from '../assets/planeta/provoz.js';
import {oblast} from '../assets/planeta/oblasti.js';
import {typ,osazeni} from '../assets/planeta/ctvrt.js';
import {modelDomu} from '../assets/planeta/zastavba.js';
import {postavDomy} from '../assets/planeta/domy.js';
import {pripravStrechy} from '../assets/planeta/vybaveni-strech.js';
import {najdiPodloubi} from '../assets/planeta/podloubi.js';
import {okrajeOSM,pripojArealy} from '../assets/planeta/arealy-data.js';
import {indexBudov,doMapy,meze,vBudove} from '../assets/planeta/prostor.js';
import {pruchody,cilePruchodu} from '../assets/planeta/pruchody.js';

const puvod=[13.72,51.06],teren=()=>5;
const profil=oblast(puvod,'online');
const obrys=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const sour=(x,z)=>{const [lon,lat]=doMapy(puvod,x,z);return {lon,lat}};
const dum=(prvky={},kraj=profil)=>modelDomu({p:obrys(-15,-8,15,8),id:5,h:16,tvar:'flat',...prvky},
  {meta:{},provozovny:[],step:8},kraj,teren);
const chodnik=(p,primo=true)=>({trida:'path',p,primo,w:2.1});
const skoro=(x,z)=>assert(Math.abs(x-z)<1e-6);
function vykresli(domy,detail,px=0,pz=0){
  const body=[];
  postavDomy(domy,[],profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert([x,y,z,c,u,v,jas].every(Number.isFinite));
    body.push({v:new Vector3(x,y,z),u,c});
  },k=>k,teren,{strecha:indexBudov(domy),px,pz});
  assert.equal(body.length%3,0);
  function paprsek(x,y,z,dx,dy,dz){
    const o=new Vector3(x,y,z),r=new Ray(o,new Vector3(dx,dy,dz)),q=new Vector3();
    let m=Infinity;
    for(let i=0;i<body.length;i+=3){
      if(r.intersectTriangle(body[i].v,body[i+1].v,body[i+2].v,false,q))m=Math.min(m,o.distanceTo(q));
    }
    return m;
  }
  return {body,paprsek};
}

test('Průchod do dvora končí ve dvoře. Druhý vchod na kolmém křídle nemění zadní zeď',()=>{
  const hrana=obrys(-18,-16,18,16),dvur=obrys(-9,-7,9,7);
  for(const p of [hrana,hrana.toReversed()]){
    const d=dum({p,diry:[dvur]});
    const a=chodnik([[0,-16],[.73,-10],[0,-7]]);
    const b=chodnik([[-18,0],[-9,0]]);
    const trasy=[];
    assert.equal(pruchody([d],trasy,[a,b,{...a,p:a.p.toReversed()}],teren),2);
    assert.equal(trasy.length,2);
    assert.equal(d.pruchod.dalsi.length,1);
    const strecha=indexBudov([d]);
    assert.equal(cilePruchodu([d],teren,strecha).length,2);
    for(const [x,z] of [[0,-11],[-12,0],[0,0]])assert.equal(strecha(x,z,5),-Infinity);
    for(const [x,z] of [[0,12],[12,0],[4,-9]])assert.equal(strecha(x,z,5),d.y);
    for(const detail of [false,true]){
      const {paprsek,body}=vykresli([d],detail);
      skoro(paprsek(0,6,-21,0,0,1),28);
      skoro(paprsek(-21,6,0,1,0,0),30);
      skoro(paprsek(0,6,-10,0,1,0),strecha.strop(0,-10,5)-6);
      assert(body.some(b=>b.u< -99 && b.u> -99.5));
      assert(body.some(b=>b.u> -99 && b.u< -98.5));
    }
  }
});

test('Chybějící spojení, zakázaný vchod ani podzemní cesta neotevřou budovu',()=>{
  const t=chodnik([[0,-8],[0,8]]);
  for(const a of [{...t,primo:false},{...t,zakaz:true},{...t,bezPesich:true}]){
    const d=dum();
    assert.equal(pruchody([d],[],[a],teren),0);
    assert.equal(d.pruchod,undefined);
  }
  const prvky=['private','no','yes'].map(access=>({type:'way',geometry:t.p.map(a=>sour(...a)),
    tags:{highway:'footway',tunnel:'building_passage',access}}));
  const zasah=okrajeOSM(puvod,{elements:[...prvky,{...prvky[2],tags:{...prvky[2].tags,location:'underground'}}]});
  assert.equal(zasah.filter(b=>b.typ==='pruchod').length,1);
});

test('Podloubí potřebuje doloženou osu nebo navazující spojky. Otvory i pilíře existují v obou sítích a při chůzi',()=>{
  const t=chodnik([[-13,-5.7],[13,-5.7]],false);
  const a=chodnik([[-5,-8],[-5,-5.7]],false);
  const b=chodnik([[3,-8],[3,-5.7]],false);
  assert.equal(najdiPodloubi([dum()],[t,a],teren),0);
  assert.equal(najdiPodloubi([dum()],[{...t,primo:true,zakaz:true}],teren),0);
  assert.equal(najdiPodloubi([dum()],[{...t,primo:true}],teren),1);
  const d=dum();
  d.arch=typ.palac;
  assert.equal(najdiPodloubi([d],[t,a,b],teren),1);
  const q=d.podloubi,strop=indexBudov([d]),x=q.x+q.od+q.krok*.5;
  assert(q.oblouk>0 && q.n>2);
  assert.equal(strop(x,-7.59,5),-Infinity);
  assert.equal(strop(x+q.krok*.5,-7.59,5),d.y);
  skoro(strop.strop(x,-7.59,5),q.y);
  assert.equal(strop(x,-7.59,q.y),d.y);
  assert(cilePruchodu([d],teren,strop)[0].odhad);
  for(const detail of [true,false]){
    const {paprsek,body}=vykresli([d],detail);
    assert(paprsek(x,6,-10,0,0,1)>4);
    assert(paprsek(x+q.krok*.5,6,-10,0,0,1)<2.5);
    assert(body.some(a=>Math.round(a.u)===-97));
  }
});

test('Přímá data o slohu, výšce a poloze komína se vážou pouze na jednoznačné půdorysy',()=>{
  const b={id:6,p:obrys(-15,-8,15,8),h:5,openBuildings:true};
  const tags={building:'yes','building:architecture':'Neoclassical',height:'13',name:'Neukládat',
    'building:material':'stone','building:levels':'3','roof:shape':'gabled'};
  const pole=okrajeOSM(puvod,{elements:[
    {type:'way',tags,center:sour(0,0)},
    {type:'node',tags:{man_made:'chimney'},...sour(3,0)},
  ]});
  assert(!JSON.stringify(pole).includes(tags.name));
  const dva=[{...b},{...b}];
  pripojArealy({meta:{},buildings:dva},{pole});
  assert(!dva.some(b=>b.sloh||b.komin));
  const meta={};
  pripojArealy({meta,buildings:[b]},{pole});
  assert.equal(b.sloh,'klasicismus');
  assert.equal(b.h,13);
  assert(!b.openBuildings && b.mereni);
  assert.equal(b.material,'stone');
  const d=dum(b);
  assert.equal(d.arch,typ.palac);
  assert.equal(d.patra,3);
  const domy=[d],strecha=indexBudov(domy);
  pripravStrechy(domy,profil,strecha,meta);
  const a=d.nastavby[0];
  assert(a.mapa && meta.kominyMapa===1);
  skoro(a.x,3);skoro(a.z,0);
  skoro(strecha(a.x,a.z),a.vrch);
  assert(a.vrch>d.y+d.hreben);
  for(const detail of [true,false]){
    const {body}=vykresli(domy,detail);
    skoro(Math.max(...body.map(b=>b.v.y)),a.vrch);
  }
});

test('Strojovny a žaluzie nepřesáhnou dvůr ani plochu sousední střechy. Nejvyšší bod lze použít k přistání',()=>{
  const d=dum({typ:'apartments',h:29,levels:9,p:obrys(-34,-15,34,15),diry:[obrys(-7,-6,7,6)]});
  const domy=[d],s=indexBudov(domy),meta={};
  pripravStrechy(domy,profil,s,meta);
  assert(meta.nastavby>0 && meta.nastavby<=4);
  const k=d.nastavby[0];
  assert.equal(k.druh,'vytah');
  assert.equal(s(0,0),-Infinity);
  assert(vBudove(d,k.x,k.z));
  const s2=indexBudov(structuredClone(domy));
  skoro(s2(k.x,k.z),k.vrch);
  for(const detail of [true,false]){
    const {paprsek,body}=vykresli(domy,detail);
    skoro(paprsek(k.x,99,k.z,0,-1,0),99-k.vrch);
    assert.equal(body.some(a=>Math.round(a.u)===-96),detail);
  }
  const v=dum({typ:'apartments',h:29}),n=dum({h:40});
  pripravStrechy([v,n],profil,indexBudov([v,n]),{});
  assert.equal(v.nastavby,undefined);
});

test('Školní zóna ovlivní neoznačený pavilon, přímá výška a užití mají přednost',()=>{
  const zony=new Uint8Array(31*31).fill(typZony('school'));
  const budova=()=>({id:42,p:obrys(-23,-4,23,4),h:5});
  const a=budova(),b={...budova(),typ:'apartments'},c={...budova(),h:18,mereni:true};
  const data={buildings:[a,b,c],step:8,size:31,zony,meta:{},vyskyDomu:()=>20};
  priradProvoz(data);
  assert(a.odhadZony && a.typ==='school' && b.typ==='apartments');
  const d=modelDomu(a,data,profil,teren,()=>({jednotne:true}));
  assert.equal(d.arch,typ.skola);
  skoro(d.vyska,5);
  assert.equal(modelDomu(c,data,profil,teren).vyskaOSM,18);
  const sever=dum({h:6.4,p:obrys(0,0,12,10)},oblast([18,65],'online'));
  assert.notEqual(sever.arch,typ.ustav);
});

test('Úzké přilehlé křídlo nepřevezme výšku hlavního sálu a velká členitá budova se liší od chaty',()=>{
  const p=[[-24,0],[24,0],[24,8],[-14,8],[-14,23],[-22,23],[-22,8],[-24,8]];
  const kridlo={h:5,p,id:1},zname={...kridlo,id:2,levels:4};
  const skola={h:17,typ:'school',p:obrys(-40,-39,40,-7),id:3};
  const data={buildings:[kridlo,zname,skola],meta:{},vyskyDomu:()=>20};
  priradProvoz(data);
  assert(kridlo.kridlo && !zname.kridlo);
  const okoli=()=>({jednotne:true,vyska:17});
  const nizke=modelDomu(kridlo,data,profil,teren,okoli);
  skoro(nizke.vyska,5);
  assert.equal(osazeni(nizke).patra,1);
  assert.equal(osazeni(modelDomu(zname,data,profil,teren,okoli)).patra,4);
  const q=dum({h:6.4,p:p.map(([x,z])=>[x*1.4,z*1.4])},{...profil,region:'sever'});
  assert.equal(q.arch,typ.ustav);
  assert(q.moderni);
  assert.equal(osazeni(q).patra,2);
});

test('Blízký dům dostane žlab a podbití i po vyčerpání rozpočtu v pořadí dat. Seznam se nemění',()=>{
  const domy=Array.from({length:260},(_,i)=>dum({id:i,p:obrys(0,i*20,13,i*20+10),tvar:'hipped',h:8}));
  const pred=structuredClone(domy);
  const k=domy.length-1,z=20*k+5;
  const {body}=vykresli(domy,true,7,z);
  const zlab=z=>body.some(b=>Math.abs(b.v.z-z)<7 && b.v.x<-.3 && b.u===-1 && b.v.y>domy[k].y-1);
  assert(zlab(z));
  assert(!zlab(5),'na domy daleko od hráče už rozpočet nezbyl');
  // Střecha sama přečnívá zeď všude, i tam, kde žlab není.
  assert(body.some(b=>Math.abs(b.v.z-5)<7 && b.v.x<-.3 && b.u< -100));
  assert.deepEqual(domy,pred);
  assert.deepEqual(meze(domy[k].p),{x0:0,x1:13,z0:z-5,z1:z+5});
});
