import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { oblast } from '../assets/planeta/oblasti.js';
import { indexBudov } from '../assets/planeta/prostor.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { priradProvoz, typZony } from '../assets/planeta/provoz.js';
import { doplnUcel } from '../assets/planeta/ucel-map.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { zed } from '../assets/planeta/ucel.js';
import { pruchody } from '../assets/planeta/pruchody.js';
import { rozvrzeniSteny } from '../assets/planeta/zdivo.js';

const obrys=(x=0,z=0,a=36,b=12)=>[[x,z],[x+a,z],[x+a,z+b],[x,z+b]];
const profil=oblast([13.37,52.54],'online');
const zem=()=>5;
const volno={strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30};
const ulicePred=[{x:-3,z:-5,dx:50,dz:0,len:50,w:4}];
const dum=(b={})=>modelDomu({id:42,p:obrys(),h:24,levels:8,typ:'apartments',tvar:'flat',...b},
  {meta:{},provozovny:[],step:8},profil,zem);
const pesi=(...p)=>({p,w:1.75,trida:'path',podtrida:'footway'});
function vykresli(d,detail=true){
  const body=[];
  postavDomy([d],ulicePred,profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert([x,y,z,u,v,jas].every(Number.isFinite));
    body.push({x,y,z,u,v});
  },hex=>hex,zem,volno);
  assert.equal(body.length%3,0);
  return body;
}

test('Budovu supermarketu obloží panely a sklem, obchod pod byty zahájí jedinou výlohu',()=>{
  const a={id:'a',p:obrys(0,0,66,33),h:8},b={id:'b',p:obrys(77,0,50,21),h:13,typ:'apartments',levels:4};
  const data={buildings:[a,b],vstupy:[{x:16,z:0,typ:'main'}],
    provozovny:[{x:7,z:2,typ:'supermarket'},{x:85,z:2,typ:'supermarket'}],meta:{}};
  priradProvoz(data);
  assert.equal(data.meta.obchodniDomy,1);
  assert.equal(a.obchodniDum,'prodejna');
  assert(!b.obchodniDum);
  const d=dum({...a,levels:null});
  assert.equal(d.arch,typ.obchod);
  assert.equal(d.obchodniDum,'prodejna');
  for(const detail of [false,true]){
    const body=vykresli(d,detail);
    assert(body.some(v=>Math.round(v.u)===-82));
    assert(body.some(v=>Math.round(v.u)===-83 && v.z===0 && Math.abs(v.x-16)<12));
    assert(!body.some(v=>v.u>=0 && v.y>8 && v.y<11));
  }
  const byty=dum(b);
  assert(byty.prodejna && byty.patra===4);
  assert(!vykresli(byty).some(v=>Math.round(v.u)===-83));
});

test('V obchodním centru se při zahuštění bodů neztratí zásadní údaj o využití',()=>{
  const velky={p:obrys(0,0,89,43),h:16};
  const provozovny=Array.from({length:25},(_,i)=>({x:1+3*i,z:2,typ:'obchod'}));
  provozovny.push({x:16,z:16,typ:'mall'});
  priradProvoz({buildings:[velky],provozovny});
  assert.equal(velky.obchodniDum,'centrum');
  assert(velky.obchody.length<=12 && velky.obchody.some(o=>o.typ==='mall'));
  const d=dum({...velky,typ:undefined,levels:null});
  assert(vykresli(d).some(v=>Math.round(v.u)===-84));
  for(const b of [{levels:8},{typ:'church'},{h:65},{tvar:'gabled'},{spodek:3.3}]){
    const j={p:velky.p,h:16,...b};
    priradProvoz({buildings:[j],provozovny});
    assert(!j.obchodniDum);
  }
});

test('Věž dostane pouze chybějící dřík podle podkladového obrysu, převis ani sloupy nezazdíme',()=>{
  const podklad={id:'1/base',p:obrys(-5,-5,10,10),h:41};
  const patro={id:'2/top',p:obrys(-6,-6,12,12),h:44,spodek:41};
  const vrchol={id:'3/roof',p:obrys(-5,-5,10,10),h:60,spodek:44};
  const budovy=[{...patro},{...vrchol}];
  doplnUcel(budovy,[],[podklad]);
  assert.equal(budovy.length,3);
  assert(budovy[2].drik && budovy[2].h===41 && budovy[2].typ==='tower');
  const d=dum({...budovy[2],levels:null});
  assert(d.odhadUcelu==='drik' && d.ucel==='vez' && !d.odvozenyTvar && d.zed);
  assert(indexBudov([d])(0,0,5)>43);
  assert(!vykresli(d).some(q=>q.u>=0 && q.y>=9 && q.y<40));
  // Obrys bývá vyšší než spodek vršku. Mezera pod ním nesmí zůstat ani tak.
  const nizsi=[{...patro,spodek:34},{...vrchol}];
  doplnUcel(nizsi,[],[podklad]);
  assert.equal(nizsi[2].h,34);
  for(const okoli of [
    [{...patro,p:obrys(-26,-6,54,13)}],
    [{...patro},{p:obrys(-1,-1,2,2),h:41}],
    [{...patro},{p:obrys(-4,-4,1,1),h:41}],
  ]){
    const n=okoli.length;
    doplnUcel(okoli,[],[podklad]);
    assert.equal(okoli.length,n);
  }
});

test('Mrakodrap zapsaný jen od podnože nahoru stojí na zemi, tržnice ani lávka se nezazdí',()=>{
  const beh=(domy,obrysy)=>{ const pred=domy.length; doplnUcel(domy,[],obrysy); return domy.slice(pred); };
  // Věž Docomo v Tokiu: díly začínají ve 117 metrech, obrys má výšku 153 m.
  const docomo={id:'1/o',p:obrys(-20,-17,40,35),h:153};
  const vez=[{id:'2/a',p:obrys(-15,-13,30,27),h:177,spodek:117},{id:'3/b',p:obrys(-13,-12,26,24),h:192,spodek:135}];
  const [spodek,...dalsi]=beh(vez,[docomo]);
  assert(!dalsi.length && spodek.h===117 && spodek.drik && !spodek.typ);
  assert.equal(spodek.rodic,vez[0].rodic,'spodek i vršek dosedají na stejnou výšku');
  // Dva obrysy přes sebe: menší už pod sebou podklad má.
  assert.equal(beh([{p:obrys(-30,-20,60,40),h:90,spodek:18}],[{id:'1/m',p:obrys(-32,-22,64,44),h:30},{id:'2/v',p:obrys(-45,-40,90,80),h:19}]).length,1);
  for(const [proc,domy,o] of [
    ['tenká střecha tržnice',[{p:obrys(-44,-29,88,58),h:11,spodek:10}],{id:'1/o',p:obrys(-45,-30,90,60),h:5}],
    ['spojovací lávka',[{p:obrys(-15,-6,30,12),h:11,spodek:7}],{id:'1/o',p:obrys(-15,-6,30,12),h:11}],
    ['věž na sloupech',[{p:obrys(-25,-20,50,40),h:151,spodek:24},{p:obrys(-2,-2,4,4),h:24}],{id:'1/o',p:obrys(-25,-20,50,40),h:5}],
    ['stavba s vlastním přízemím',[{p:obrys(-25,-20,50,40),h:12},{p:obrys(-10,-10,20,20),h:60,spodek:12}],{id:'1/o',p:obrys(-25,-20,50,40),h:60}],
    ['převis nad ulicí',[{p:obrys(-25,-20,20,40),h:60},{p:obrys(-5,-20,30,40),h:60,spodek:20}],{id:'1/o',p:obrys(-25,-20,50,40),h:60}],
  ]){
    const pred=domy.map(d=>d.spodek);
    assert.equal(beh(domy,[o]).length,0,proc);
    assert.deepEqual(domy.map(d=>d.spodek),pred,proc);
  }
  // Podnož má i vlastní díly. Věž nad ní dosedne až na zem, druhý obrys nepřibude.
  const smes=[{p:obrys(-30,-30,60,12),h:25},{p:obrys(-12,-10,25,25),h:279,spodek:40}];
  assert.equal(beh(smes,[{id:'1/o',p:obrys(-30,-30,60,60),h:40}]).length,0);
  assert.equal(smes[1].spodek,undefined);
});

test('Okna výškové budovy pokračují nad společnou podnoží. Plné věže zůstávají bez oken.',()=>{
  function stena(arch,h,navic={},patra=60){
    const f={x:0,z:0,xx:16,zz:0,ux:1,uz:0,nx:0,nz:-1,i:0,delka:16,nej:16};
    const d={arch,vyska:180,min:5,y:185,styl:.9,...navic};
    rozvrzeniSteny(d,f,{patra,krok:3},zem,typeof h==='function' ? h : ()=>h);
    return f;
  }
  for(const a of [typ.kancelare,typ.sklo]){
    const st=stena(a,17);
    assert.equal(st.min,17);
    assert(!st.kod);
    assert(stena(a,183).kod);
    assert.equal(stena(a,17,{zed:zed.vez}).kod,zed.vez);
  }
  // Soused nezakryje dvousetmetrový věžák nad svou střechou, o pár pater vyšší dům má k němu holou zeď.
  for(const h of [44,140,182]) assert(!stena(typ.bytovy,h).kod && stena(typ.bytovy,h).min===h,`soused ${h} m`);
  assert(stena(typ.bytovy,183).kod);
  assert(stena(typ.bytovy,23,{vyska:36,y:41},12).kod);
  // Newyorský činžák o dvanácti patrech vedle dvoupatrového domu. O pět pater vyšší má zeď holou.
  const nizky=stena(typ.cihla,11,{vyska:36,y:41},12);
  assert.deepEqual([!!nizky.kod,nizky.min],[false,11]);
  assert(stena(typ.cihla,11,{vyska:21,y:26},7).kod);
  assert.equal(stena(typ.letovisko,8).min,8);
  assert(!stena(typ.letovisko,8).kod);
  assert(!stena(typ.letovisko,135).kod && stena(typ.letovisko,135).min>=135);
  assert(stena(typ.letovisko,23,{vyska:36,y:41},12).kod);
  // Vyšší soused stojí jen u části stěny a okna za sebou zakryje. Vedle něj nesmějí chybět.
  for(const a of [typ.sklo,typ.bytovy]){
    const vedle=stena(a,x=>x>3 ? 140 : 20);
    assert(!vedle.kod && vedle.min===20,`od ${vedle.min}`);
    assert.equal(stena(a,x=>x>3 ? 140 : -Infinity).min,5);
  }
  // Úzký bok paneláku nebo činžáku bývá slepý, mrakodrap a jeho ústupky mají okna kolem dokola.
  const bok=(navic,patra)=>{ const f={x:0,z:0,xx:14,zz:0,ux:1,uz:0,nx:0,nz:-1,i:1,delka:14,nej:42}; rozvrzeniSteny({arch:typ.bytovy,vyska:180,min:5,y:185,styl:.1,...navic},f,{patra,krok:3},zem,()=>-Infinity); return !!f.kod; };
  assert.equal(bok({vyska:36,y:41},12),true);
  assert.equal(bok({},60),false);
  assert.equal(bok({min:95,y:119,vyska:24},8),false,'ústupek');
  assert.equal(bok({min:23,y:47,vyska:24},8),true,'nástavba činžáku');
  // Loubí před radnicí sahá do osmi metrů, za ním je náměstí. Průčelí nad ním okna má.
  const radnice={vyska:21,y:26}, loubi=(hloubka,h)=>(x,z)=>z>-hloubka ? h : -Infinity;
  assert.equal(stena(typ.palac,loubi(8,11),radnice,7).min,11);
  assert(!stena(typ.palac,loubi(8,11),radnice,7).kod);
  assert(stena(typ.palac,loubi(20,11),radnice,7).kod,'skutečný soused');
  assert(stena(typ.palac,loubi(8,20),radnice,7).kod,'předsazené křídlo skoro stejně vysoké');
  // U běžného domu je celá zeď k sousedovi holá i dál.
  assert(stena(typ.mestsky,x=>x>3 ? 20 : -Infinity,{vyska:21,y:26},7).kod);
});

test('Průjezd nevezme zámku všechna okna, dost vysokým zámkem ale projít jde',()=>{
  const cesta=()=>[{...pesi([9,0],[9,6],[9,12]),primo:true}];
  const zkus=navic=>{ const d=dum(navic); return [pruchody([d],[],cesta(),zem),!!d.pruchod]; };
  assert.deepEqual(zkus({h:4.8,levels:0,typ:'castle',hrad:'zamek'}),[0,false]);
  assert.deepEqual(zkus({h:14,levels:0,typ:'castle',hrad:'zamek'}),[1,true]);
  assert.deepEqual(zkus({h:4.8,levels:0,typ:'house'}),[1,true]);
});

test('Dvě mapované spojky prorazí stejný blok v obou detailech i v kolizích. Dvojník nepřidá třetí otvor.',()=>{
  const d=dum(),u=[];
  const tunely=[9,26,9.12].map(x=>({...pesi([x,0],[x,6],[x,12]),primo:true}));
  assert.equal(pruchody([d],u,tunely,zem),2);
  assert.equal(d.pruchod.dalsi.length,1);
  assert(d.pruchod.primo);
  assert.equal(u.length,2);
  const b=indexBudov([d]);
  for(const x of [9,26]){
    for(const z of [.3,6,11.8])assert.equal(b(x,z,5),-Infinity);
    assert(b(x,4,d.min+1)>20);
  }
  assert(b(16,6,5)>19);
  for(const detail of [true,false]){
    const body=vykresli(d,detail);
    for(const z of [0,12]){
      assert(body.some(q=>q.z===z && q.y<6 && q.x>11 && q.x<24));
      for(let i=0;i<body.length;i+=3){
        const t=body.slice(i,i+3);
        if(t.every(p=>p.z===z && p.y<d.min))for(const x of [9,26])
          assert(t.every(v=>v.x<=x-.8) || t.every(v=>v.x>=x+.8));
      }
    }
  }
});

test('Průběžná čára může mít běžné uzly, přerušená nebo prudce zalomená cestu skrz neotevře',()=>{
  const d=dum(),p=pesi([11,-7],[11,0],[11.1,4],[11,12],[11,21]);
  assert.equal(pruchody([d],[p],[],zem),1);
  assert(d.pruchod.odhad);
  for(const c of [[pesi([10,-9],[10,0]),pesi([10,12],[10,19])],[pesi([11,-7],[11,0],[19,4],[11,12],[11,21])],
    [{...p,most:true}],[{...p,zakaz:true}]])assert.equal(pruchody([dum()],c,[],zem),0);
});

test('Účel zóny pomůže velké hale a obchodnímu domu, nepřebije přímý účel ani počet pater',()=>{
  function vyber(zona,b={}){
    const zony=new Uint8Array(41**2).fill(typZony(zona));
    const budova={p:obrys(-22,-17,44,34),h:8,...b};
    const data={zony,step:4,size:41,buildings:[budova]};
    priradProvoz(data);
    assert(!data.zony);
    return budova;
  }
  assert.equal(vyber('retail').obchodniDum,'prodejna');
  assert.equal(vyber('industrial').typ,'industrial');
  assert(!vyber('industrial',{levels:2}).odhadZony);
  assert(!vyber('retail',{rsoPatra:true,levels:5}).odhadZony);
  assert(!vyber('retail',{typ:'apartments'}).obchodniDum);
  assert(!vyber('commercial').odhadZony);
  assert(!vyber('retail',{p:obrys(0,0,9,13)}).obchodniDum);
  assert.equal(vyber('garages',{h:4,p:obrys(0,0,27,6)}).typ,'garages');
});
