// Střechy vysokých lodí. Rozměry jsou z mapy: brněnský Petrov, Kutná Hora,
// olomoucký svatý Václav, florentské baptisterium a plzeňský Bartoloměj.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sirkaLodi, strechyLodi } from '../assets/planeta/lode.js';
import { bodyStaveb, doplnUcel, kostel } from '../assets/planeta/ucel-map.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';

let cislo=0;
const kvadr=(a,b,x=0,z=0,uhel=0)=>[[-a/2,-b/2],[a/2,-b/2],[a/2,b/2],[-a/2,b/2]]
  .map(([u,v])=>[x+u*Math.cos(uhel)-v*Math.sin(uhel),z+u*Math.sin(uhel)+v*Math.cos(uhel)]);
const osmistran=D=>Array.from({length:8},(_,i)=>[D/2*Math.cos(i*Math.PI/4),D/2*Math.sin(i*Math.PI/4)]);
const dil=(p,h,vic={})=>({id:'l'+cislo++,p,h,rodic:'omt/1',rodicTyp:'church',...vic});
const profil=oblast([14.42,50.08],'online',{},200);
const zastres=(domy,region='stred',meta={},stat)=>{ strechyLodi(domy,{region,stat},meta); return meta.strechyLodi; };

test('Šířka lodi nezávisí na natočení a příčná loď ji nerozšíří', () => {
  for(const uhel of [0,.4,1.1]) {
    const p=kvadr(25,60,8,-4,uhel);
    assert.ok(Math.abs(sirkaLodi(p,plocha(p))-25)<.01);
  }
  // Kříž s rameny přesahujícími 15 metrů na každou stranu.
  const kriz=[[-10,-30],[10,-30],[10,-5],[25,-5],[25,5],[10,5],[10,30],[-10,30],[-10,5],[-25,5],[-25,-5],[-10,-5]];
  const s=sirkaLodi(kriz,plocha(kriz));
  assert.ok(s>20 && s<32,String(s));
});

test('Vysoká loď dostane střechu uvnitř výšky z mapy', () => {
  const lod=dil(kvadr(25.5,35.6),40), strany=JSON.stringify(lod.p);
  assert.equal(zastres([lod]),1);
  assert.equal(lod.tvar,'gabled');
  assert.equal(lod.h,40);
  assert.equal(JSON.stringify(lod.p),strany);
  assert.ok(Math.abs(lod.vyskaStrechy-18)<.01);
  const d=modelDomu(lod,{meta:{},step:8},profil,()=>0);
  assert.equal(d.stit,true);
  assert.ok(Math.abs(d.y+d.hreben-40)<.01,'hřeben je pořád ve 40 metrech');
});

test('Sklon se řídí krajem a kupolí', () => {
  const vyska=(region,vic=[])=>{ const lod=dil(kvadr(20,50),40); zastres([lod,...vic],region); return lod.vyskaStrechy; };
  assert.ok(vyska('stred')>14);
  assert.ok(Math.abs(vyska('stredomori')-4.8)<.01);
  assert.ok(Math.abs(vyska('stred',[dil(osmistran(9),52,{spodek:40,tvar:'dome',vrsek:'kupole'})])-8)<.01);
  assert.equal(vyska('sucho'),undefined,'jinde o střeše nic nevíme');
});

test('Horní díl nízký vůči šířce je celý střecha', () => {
  // Olomouc: nad zdí do 33 metrů sahá díl do 47, to je jen krov.
  const zdivo=dil(kvadr(29,60),33), krov=dil(kvadr(20.5,58),47,{spodek:33});
  assert.equal(zastres([zdivo,krov]),1);
  assert.equal(krov.vyskaStrechy,14);
  assert.equal(zdivo.tvar,undefined,'zeď pod krovem zůstane rovná');
});

test('Osmiboké baptisterium má jehlan a tři stany Kutné Hory jsou tři', () => {
  const krtitelnice=dil(osmistran(36.5),30);
  zastres([krtitelnice],'stredomori');
  assert.equal(krtitelnice.tvar,'pyramidal');
  const stany=[dil(kvadr(18.1,25.2,-1,-3),50),dil(kvadr(22.8,24.4,19,-5),50)];
  assert.equal(zastres(stany),2);
});

test('Věž, terasa, dům ani výprava bez mapy se nezmění', () => {
  const vez=dil(kvadr(13,13),60), dum=dil(kvadr(20,40),30,{rodic:undefined,rodicTyp:undefined,typ:'apartments'});
  const plocha0=dil(kvadr(20,40),30,{sklonDmp:.2}), hotova=dil(kvadr(20,40),30,{tvar:'flat'}), nizka=dil(kvadr(9,20),9);
  zastres([vez,dum,plocha0,hotova,nizka]);
  for(const b of [vez,dum,plocha0,nizka]) assert.equal(b.tvar,undefined);
  assert.equal(hotova.tvar,'flat');
  // Sevilla: katedrála zakreslená do posledního dílu má na střeše terasy.
  const terasy=Array.from({length:8},(_,i)=>dil(kvadr(14,40,i*14),26));
  assert.equal(zastres(terasy,'stredomori',{},'ESP'),undefined);
  // Římské baziliky mají krov i pod nízkou střechou, stejně podrobný obrys nic nemění.
  assert.equal(zastres(Array.from({length:8},(_,i)=>dil(kvadr(14,40,i*14),26)),'stredomori',{},'ITA'),8);
  // Milánský dóm má v mapě nad terasami celou střední loď od patra nahoru.
  const milan=[...Array.from({length:8},(_,i)=>dil(kvadr(14,40,i*14),26)),dil(kvadr(20,60,0,60),62,{spodek:28})];
  assert.equal(zastres(milan,'stredomori',{},'ITA'),undefined);
  const lod=dil(kvadr(25,40),40);
  strechyLodi([lod],{region:'stred'},undefined);
  assert.equal(lod.tvar,undefined);
});

test('Věž s fiálami na rozích zůstane rovná', () => {
  // York: věže do 54 metrů a na nich fiály. Nad jehlanem by visely ve vzduchu.
  const cast=(p,h,spodek)=>{ const xs=p.map(q=>q[0]), zs=p.map(q=>q[1]); return {b:dil(p,h,spodek ? {spodek} : {}),m2:plocha(p),x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}; };
  const celek=cast(kvadr(60,40),30);
  const zkus=fialy=>{ const vez=cast(kvadr(11.6,11.6),54); kostel(celek,[vez,...fialy],'church'); return vez.b.tvar; };
  assert.equal(zkus([]),'pyramidal');
  assert.equal(zkus([cast(kvadr(1.7,1.7,5,5),63,54),cast(kvadr(1.7,1.7,-5,5),63,54)]),undefined);
});

test('Katedrála se najde podle čísla prvku i podle jména, kaple palác nezmění', () => {
  const vrstva=(id,jmeno)=>({length:1,extent:4096,feature:()=>({type:1,id,properties:{class:'place_of_worship',subclass:'christian',name:jmeno},loadGeometry:()=>[[{x:0,y:0}]]})});
  const zkus=(id,jmeno)=>{
    const domy=[{id:'50/1/1/0',p:kvadr(12,12,-20,0),h:60},{id:'51/1/1/0',p:kvadr(12,12,20,0),h:60},{id:'52/1/1/0',p:kvadr(28,14,0,20),h:30}];
    const body=[];
    bodyStaveb(vrstva(id,jmeno),p=>[p.x,p.y],[-99,-99,99,99],body);
    doplnUcel(domy,body,[{id:'120747430/8023/6061/1',p:kvadr(60,60)}]);
    return domy.map(b=>b.rodicTyp);
  };
  const ano=['church','church','church'], ne=[undefined,undefined,undefined];
  assert.deepEqual(zkus(120747433,'Santa María'),ano,'relace má jinou poslední číslici');
  for(const jmeno of ['Cathédrale Notre-Dame','Catedral de Burgos','Katedrála svatého Víta','Kölner Dom','Uppsala domkyrka']) assert.deepEqual(zkus(777,jmeno),ano,jmeno);
  for(const jmeno of ['Chapelle palatine','Freedom Chapel','Kaple svaté Anny',undefined]) assert.deepEqual(zkus(777,jmeno),ne,String(jmeno));
});

test('Věž zakreslená dvakrát s metrem rozdílu dostane celou špici', () => {
  // Plzeň: totéž zdivo do 102 a 103 metrů. Dřív zbyl na špici jediný metr.
  const castVeze=h=>({b:dil(kvadr(9.75,9.75),h),m2:95,x:0,z:0,x0:-4.9,x1:4.9,z0:-4.9,z1:4.9});
  const [a,b]=[castVeze(103),castVeze(102)], celek={b:{id:1,typ:'church',p:kvadr(40,40),h:50},m2:1600,x:0,z:0,x0:-20,x1:20,z0:-20,z1:20};
  kostel(celek,[a,b],'church');
  for(const q of [a,b]) {
    assert.equal(q.b.tvar,'pyramidal');
    assert.ok(q.b.vyskaStrechy>25,String(q.b.vyskaStrechy));
  }
});
