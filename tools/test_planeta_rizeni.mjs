import test from 'node:test';
import assert from './tvrzeni.mjs';
import { nastup, pobliz } from '../assets/planeta/rizeni.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { prenes, zacatek, soused, prechod } from '../assets/planeta/cesta.js';
import { ovzdusi } from '../assets/planeta/pocasi.js';
import { lucerny, natocLampu, stozar } from '../assets/planeta/osvetleni.js';
import { delkaKroku } from '../assets/planeta/kroky.js';
import { POSTAVA } from '../assets/planeta/meritko.js';

function ulice(omezeni={}) {
  const vuz={x:0,z:0,y:5,smer:0,rychlost:0,delka:4.7,sirka:1.9,vyska:1.72};
  const ulice=[vuz];
  const auta={
    okoli:()=>ulice,
    prevez(a){if(a!==vuz || !ulice.includes(a))return false;ulice.shift();return true;},
    zaparkuj(a,{x,y,z,smer}){Object.assign(a,{x,y,z,smer});ulice.unshift(a);return true;}
  };
  const fyzika=pohyb({origin:[0,0],size:3,step:1024,heights:Array(9).fill(5),domy:[]},[-1.4,0],0,assert.fail);
  Object.assign(fyzika.zem,omezeni);
  return {fyzika,p:fyzika.p,auta,vuz};
}
function jed(r,f,a,sekundy,bok,plyn,brzda=false,boost=false,fps=60){
  for(let i=0;i<Math.round(sekundy*fps);i++)r.krok(f,a,1/fps,bok,plyn,brzda,boost);
}

test('Před krajem krajiny auto plynule zpomalí, dokud se další chystá',()=>{
  const {p,fyzika:f,auta:a}=ulice(), r=nastup(f,a), jedS=(sekundy,nejvic)=>{for(let i=0;i<sekundy*60;i++)r.krok(f,a,1/60,0,1,false,true,nejvic);};
  jedS(4,Infinity);
  const naplno=p.rychlost;
  assert.ok(naplno>12,naplno);
  jedS(.1,5);
  assert.ok(p.rychlost>naplno-3 && p.rychlost<naplno,'neškubne');
  jedS(9,5);
  assert.ok(Math.abs(p.rychlost-5)<.01,p.rychlost);
  jedS(4,Infinity);
  assert.ok(p.rychlost>12);
});

test('Řidič má stejný vůz při rozjezdu, brzdění, couvání, parkování a návratu',()=>{
  const {p,fyzika:f,auta:a,vuz}=ulice();
  assert.equal(pobliz(f,a),vuz);
  const r=nastup(f,a);
  assert.ok(p.ridi && p.stoji && !p.leti);
  assert.equal(a.okoli().length,0);
  jed(r,f,a,2,0,1);
  assert.ok(p.z< -9 && p.rychlost>9);
  jed(r,f,a,1,1,1);
  assert.ok(p.smer>0 && p.x>0);
  jed(r,f,a,1,0,0,true);
  assert.equal(r.rychlost,0);
  const x=p.x;
  jed(r,f,a,1,0,-1);
  assert.ok(p.x<x && r.rychlost<0);
  const byl=p.x;
  assert.ok(r.vystup(f,a));
  assert.equal(p.ridi,false);
  assert.equal(vuz.x,byl);
  assert.equal(pobliz(f,a),vuz);
  assert.equal(nastup(f,a).vuz,vuz);
});

test('Žádný nástup za plot, z jiné výšky ani v letu. Výstup ke druhým dveřím.',()=>{
  const {fyzika:f,p,auta:a,vuz}=ulice();
  f.zem.naraz=x=>x>-.92 && x<-.74;
  assert.equal(pobliz(f,a),undefined);
  f.zem.naraz=()=>false;
  vuz.y=11;
  assert.equal(pobliz(f,a),undefined);
  vuz.y=5;f.jetpack();
  assert.equal(pobliz(f,a),undefined);
  Object.assign(p,{leti:false,stoji:true});
  const r=nastup(f,a);
  f.zem.naraz=()=>true;
  assert.equal(r.vystup(f,a),false);
  assert.ok(p.ridi && !a.okoli().length);
  f.zem.naraz=x=>x< -1.02;
  assert.ok(r.vystup(f,a) && p.x>1.3);
});

test('Nárazník zastaví před úzkou zdí, zábradlím, autem, nízkým podjezdem i břehem',()=>{
  for(const druh of ['zed','zabradli','voda','auto','strop']) for(const fps of [13,60]) {
    const {p,fyzika:f,auta:a}=ulice();
    const r=nastup(f,a);
    const za=z=>z< -149;
    if(druh==='zed') f.zem.naraz=(x,z,y,r)=>za(z-r)&&z+r> -149.07;
    if(druh==='zabradli')f.zem.zabradli=(x,z)=>za(z);
    if(druh==='voda')f.zem.nadVodou=(x,z)=>za(z);
    if(druh==='strop')f.zem.strop=(x,z)=>za(z)?6.47:Infinity;
    if(druh==='auto')a.okoli().push({x:0,y:5,z:-151,smer:0,sirka:1.9,delka:4});
    jed(r,f,a,8.5,0,1,false,true,fps);
    assert.ok(p.z> -147 && p.z< -146 && p.rychlost===0,druh+' '+fps+' '+p.z);
    jed(r,f,a,1,0,-1);
    assert.ok(p.z> -145 && r.rychlost<0);
  }
});

test('Po přejezdu hranice pokračuje jízda, při rychlém letu se soused chystá dřív',()=>{
  const {p,fyzika:f,auta:a}=ulice(),r=nastup(f,a);
  const m=zacatek({id:'misto',origin:[10,48]});
  assert.equal(soused(m,{x:410,z:0},[8.4,0]),null);
  const cil=soused(m,{x:410,z:0},[120,0]);
  assert.deepEqual(cil.mrizka,[1,0]);
  Object.assign(p,{x:877,smer:Math.PI*.5});
  const druha=ulice().fyzika;
  assert.ok(prechod(m,p,cil));
  prenes(m,p,cil,druha,0);
  const x=druha.p.x;
  jed(r,druha,a,2,0,1);
  assert.ok(druha.p.ridi && druha.p.x>x+8);
  assert.ok(r.vystup(druha,a));
});

test('Sprint má delší krok i vyšší frekvenci, při stoupání platí rychlý režim',()=>{
  assert.equal(POSTAVA.beh,8.4);
  assert.ok(delkaKroku(8.4)>delkaKroku(3.2));
  assert.ok(8.4/delkaKroku(8.4)<5);
  const {fyzika:f,p}=ulice();
  f.jetpack(); f.krok(1,0,1,1,true);
  assert.ok(Math.abs(p.rychlost-120)<.01 && p.vy>53 && p.vyska>43);
});

test('Přízemní teplotu nemění let. V tropech při náhodných srážkách prší, ručně lze zvolit sníh',()=>{
  const d=ovzdusi(),s=d.stav;
  s.obdobi='zima';s.plyne=false;
  const data={origin:[100,4],oblast:{pas:'tropy'},waterLevel:0};
  let dest=false;
  for(let i=0;i<40;i++) {
    d.krok(80,data,{y:4300,vyska:4298});
    if(s.pocasi==='dest')dest=true;
    assert.notEqual(s.pocasi,'snih');
  }
  assert.ok(dest);
  s.volba='snih';d.krok(10,data,{y:2});
  assert.ok(s.snih);
  s.volba='jasno';d.krok(10,data,{y:2});
  assert.ok(!s.snih);
});

test('Mapované lampy mají přednost před odhady včetně výšky a prázdného parku',()=>{
  const dil={},data={lampy:[{x:0,z:0,h:8},{x:.2,z:0},{x:7,z:3},{x:5,z:-32}],meta:{}};
  const l=lucerny(data,(x,z)=>z< -10?0:3,()=>-Infinity,()=>dil);
  assert.equal(data.meta.lampyMapa,2);
  assert.equal(dil.lampy[0][3],8);
  assert.equal(l.pridej(14,3,7),false);
  assert.ok(l.pridej(31,3,7));
  assert.equal(l.pridej(35,3,7),false);
});

test('Výložník míří nad vozovku a respektuje výšku lampy z mapy',()=>{
  const dil={},data={lampy:[{x:0,z:0,h:6},{x:7,z:0},{x:10,z:0,h:4}]};
  const {svetla}=lucerny(data,()=>3,()=>-Infinity,()=>dil);
  const u={x:-10,z:-6,w:10,dx:30,dz:0,len:30,trida:'primary'};
  natocLampu(svetla[0],[{...u,most:true},{...u,trida:'footway'}]);
  assert.equal(svetla[0][6],0);
  for(const p of svetla) natocLampu(p,[u]);
  assert.equal(svetla[0][3],6);
  assert.ok(svetla[1][3]>8);
  assert.equal(svetla[0][5],0);
  assert.ok(svetla[0][6]<-1);
  assert.equal(svetla[2][6],0);
  const vrcholy=[];
  stozar(0,3,0,6,0,svetla[0][6],(...v)=>vrcholy.push(v),x=>x);
  assert.ok(vrcholy.every(v=>v.every(Number.isFinite)));
  assert.ok(vrcholy.some(([x,y,z,,typ])=>typ===-10 && y>8 && z< -1));
});

test('Velikost kol, pohon a řazení se projeví v kabině i při stejném plynu',()=>{
  const hodnoty=[];
  for(const [motor,polomerKola] of [['benzin',.298],['benzin',.36],['nafta',.298],['elektro',.298]]){
    const {p,fyzika:f,auta:a,vuz}=ulice();
    Object.assign(vuz,{motor,polomerKola,hmotnost:1390,rozvor:2.66});
    const r=nastup(f,a);
    assert.equal(p.motor,motor);
    assert.equal(p.otacky===0,motor==='elektro');
    jed(r,f,a,1.4,0,1);
    hodnoty.push(p.otacky);
    const prevody=new Set();
    let minulost=p.otacky,pokles=false;
    for(let i=0;i<42;i++){
      jed(r,f,a,.1,0,1,false,true);
      assert.ok(Number.isFinite(p.otacky));
      prevody.add(p.stupen);
      if(p.otacky<minulost-100)pokles=true;
      minulost=p.otacky;
    }
    if(motor==='elektro') assert.deepEqual([...prevody],['D']);
    else assert.ok(pokles && prevody.size>=3);
    jed(r,f,a,3,0,0,true);
    jed(r,f,a,.5,0,-1);
    assert.equal(p.stupen,'R');
    assert.ok(r.vystup(f,a));
    assert.deepEqual([p.stupen,p.otacky],['P',0]);
  }
  assert.ok(hodnoty[0]>hodnoty[1] && hodnoty[0]>hodnoty[2]);
});
