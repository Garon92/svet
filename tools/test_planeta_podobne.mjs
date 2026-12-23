import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelDomu, okoliDomu, atributyBudovy } from '../assets/planeta/zastavba.js';
import { pomerRastru } from '../assets/planeta/podobne-domy.js';
import { oblast } from '../assets/planeta/oblasti.js';

const profil={...oblast([0,0],'online'),region:'zapad'};
function dum(x,z,h=0,vel=12,navic={}) {
  const d=vel*.5;
  return {id:x+':'+z,h,p:[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d]],tvar:'flat',...navic};
}
const fix=(x,z,h,d,navic)=>dum(x,z,h,d,{mereni:true,...navic});
const model=(b,s=[],ghsl=()=>23)=>modelDomu(b,{origin:[0,0],meta:{},vyskyDomu:ghsl},profil,()=>0,okoliDomu(s));
function blizko(x,y) { assert(Math.abs(x-y)<1e-5,x+' != '+y); }

test('Ve stejném bloku se malé domy a velké bytové domy porovnávají samostatně',()=>{
  const s=[];
  for(const x of [-80,-40,40,80]) s.push(fix(x,0,7,10),fix(x,45,38,26));
  s.push(fix(0,20,45,10),fix(0,-45,118,26));
  for(const [d,h] of [[10,7],[26,38]]) {
    const b=dum(0,0,0,d);
    for(const vzorek of [s,s.slice().reverse()]) {
      const odhad=model(b,vzorek);
      assert.equal(odhad.zdroj,'podobne');
      assert.equal(odhad.vzorky,4);
      assert.equal(odhad.vyskaOSM,0);
      blizko(odhad.vyska,h);
    }
  }
});

test('Využití stavby a tvar střechy rozliší stejně velké sousední půdorysy',()=>{
  const s=[-42,-20,20,42].flatMap(x=>[
    fix(x,0,9,14,{typ:'house'}),fix(x,19,30,14,{typ:'apartments'}),
    fix(x,-19,6,14,{typ:'warehouse'}),fix(x,35,12,14,{typ:'house',tvar:'gabled'}),
  ]);
  for(const [typ,h] of [['house',9],['apartments',30],['warehouse',6]]) {
    const d=model(dum(0,0,0,14,{typ}),s);
    assert.equal(d.zdroj,'podobne');
    blizko(d.vyska,h);
  }
  assert.equal(model(dum(0,0,0,14,{typ:'garage'}),s).zdroj,'odhad');
});

test('Z modelů jednotlivých částí, odvozených výšek ani hrstky svědků nevzniká přesná shoda',()=>{
  const s=[{dmp:true},{openBuildings:true},{fotoVyska:true},{spodek:4},{rodic:'a'},
    {typ:'church'},{greenhouse:true},{kamen:true},{rodicTyp:'tower'},{typ:'garage'}]
    .map((b,i)=>dum(15+i*8,0,16,12,b));
  s.push(fix(-20,0,11),fix(-40,0,11),fix(240,0,11));
  assert.equal(model(dum(0,0),s).zdroj,'ghsl');
  const dveSkupiny=[-50,-30,-15,15,30,50].map(x=>fix(x,0,x<0?8:28));
  assert.equal(model(dum(0,0),dveSkupiny).zdroj,'ghsl');
  const kopie=Array.from({length:8},(_,id)=>fix(30,0,9,12,{id}));
  assert.equal(model(dum(0,0),kopie).zdroj,'ghsl');
});

test('Výška domu má přednost včetně pěti metrů, archivních balíčků, podlaží a podchodů',()=>{
  const s=Array.from({length:28},(_,i)=>dum(i*5-60,26,i<20?5:12));
  s.push(...[-50,-25,25,50].map(x=>fix(x,0,12)));
  const odhad=navic=>model(dum(0,0,5,12,navic),s);
  assert.equal(odhad({}).zdroj,'podobne');
  for(const [b,z] of [[{mereni:true},'vyska'],[{levels:4},'patra'],[{dmp:true},'dmp'],
    [{openBuildings:true},'openBuildings'],[{fotoVyska:true},'snimky'],[{modelVysky:true},'model'],
    [{spodek:3},'model'],[{rodic:'a'},'model']]) {
    const d=odhad(b);
    assert.equal(d.zdroj,z);
    if(z!=='patra') blizko(d.y,5);
    assert.equal(d.vzorky,undefined);
  }
  const b=dum(0,0,5);
  assert.equal(modelDomu(b,{origin:[0,0]},profil,()=>0,okoliDomu(s)).vyskaOSM,5);
  assert.equal(model(fix(0,0,7,12,{greenhouse:true})).vyskaOSM,7);
});

test('Výška z podlaží využije stabilní páry metrů a pater, odečte střechu právě jednou',()=>{
  const s=Array.from({length:12},(_,i)=>fix(18*i,50,21,12,
    {typ:'office',levels:5,tvar:'gabled',vyskaStrechy:2}));
  const kancelar=dum(0,0,0,12,{typ:'office',levels:6});
  const d=model(kancelar,s);
  blizko(d.vyska,22.8);
  assert.equal(d.zdroj,'patra');
  blizko(model({...kancelar,typ:'house'},s).vyska,19.2);
  blizko(model(kancelar,s.slice(0,7)).vyska,19.2);
  const jenPatra=s.map(b=>({...b,h:0,mereni:false}));
  const sedlo=model({...kancelar,levels:0,tvar:'gabled',vyskaStrechy:2},jenPatra);
  assert.equal(sedlo.zdroj,'podobne');
  blizko(sedlo.vyska,16);
  blizko(sedlo.hreben,2);
  const vcetne=model({...kancelar,levels:0,tvar:'gabled',vyskaStrechy:2},s);
  blizko(vcetne.vyska+vcetne.hreben,21);
});

test('Oprava hrubého rastru vyžaduje více oddělených bloků a odpovídající velikost domu',()=>{
  const s=Array.from({length:28},(_,i)=>fix(310+(i%7)*104,18*Math.floor(i/7),10,18));
  const b=dum(0,0,0,18);
  const ghsl=()=>24;
  const d=model(b,s,ghsl);
  assert.equal(d.zdroj,'ghsl');
  assert(d.vyska<model(b,[],ghsl).vyska);
  blizko(model(b,s.slice(0,8),ghsl).vyska,model(b,[],ghsl).vyska);
  blizko(model({...b,typ:'office'},s,ghsl).vyska,model({...b,typ:'office'},[],ghsl).vyska);
  const jiny=dum(0,0,0,29);
  blizko(model(jiny,s,ghsl).vyska,model(jiny,[],ghsl).vyska);
  blizko(model(b,s.map((_,i)=>fix(350+4*i,0,10,18)),ghsl).vyska,model(b,[],ghsl).vyska);
  // Domy, které výšce rozdělené podle plochy přesně odpovídají, odhad nemění.
  const presne=24*pomerRastru(18*18,profil.stat || profil.odhadJizdy);
  blizko(model(b,s.map(d=>({...d,h:presne})),ghsl).vyska,model(b,[],ghsl).vyska);
});

test('Stopy a palce, metrické jednotky a nejednoznačné hodnoty mají odlišné zacházení',()=>{
  for(const h of ['10 ft 6 in','10\'6"','10′ 6″','10.5 feet','3,2004 m','320.04 cm']) {
    const b=atributyBudovy({height:h,'roof:height':'2 ft',min_height:'6 in'});
    blizko(b.h,3.2004);
    blizko(b.vyskaStrechy,.6096);
    assert.equal(b.mereni,true);
    assert.equal(b.spodek,undefined);
  }
  for(const h of ['4–6 m','12 ft 14 in','3 m approx','1;2','10.2 ft 2 in','10e3','1 km']) {
    assert.equal(atributyBudovy({height:h,render_height:9}).h,9);
  }
  assert.equal(atributyBudovy({levels:'8 ft'}).levels,undefined);
});

test('Rastr výšek se rozdělí podle plochy: malé domy jsou nižší, velké kolem průměru buňky',()=>{
  // Naměřeno na 48 městech: dům do 120 m² má asi polovinu výšky buňky, velký nad 600 m² skoro celou.
  assert.ok(pomerRastru(60,'JPN')>.42 && pomerRastru(60,'JPN')<.55);
  assert.ok(pomerRastru(100,'JPN')>.5 && pomerRastru(100,'JPN')<.62);
  assert.ok(pomerRastru(700,'JPN')>.82 && pomerRastru(5000,'JPN')<=1.15);
  for(const stat of ['JPN','TUR','AUS',undefined]) for(let m=20;m<4000;m*=1.5) assert.ok(pomerRastru(m*1.5,stat)>=pomerRastru(m,stat));
  assert.ok(pomerRastru(100,'TUR')>1.25*pomerRastru(100,'JPN') && pomerRastru(100,'AUS')<.8*pomerRastru(100,'JPN'));

  const japonsko={...oblast([139.65,35.65],'online'),stat:'JPN'};
  const prumer=(vel,p=japonsko)=>{ let s=0; for(let i=0;i<60;i++) s+=modelDomu(dum(i*40,0,0,vel),{origin:[0,0],meta:{},vyskyDomu:()=>16},p,()=>0,okoliDomu([])).vyska; return s/60; };
  assert.ok(prumer(10)>6.5 && prumer(10)<11,'malý dům '+prumer(10));
  assert.ok(prumer(30)>13 && prumer(30)<18,'velký dům '+prumer(30));
  assert.ok(prumer(12,{...japonsko,stat:null,odhadJizdy:'TUR'})>prumer(12)*1.2);
});
