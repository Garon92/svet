import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import {zivot} from '../assets/planeta/zivot.js';
import {prirodaKolem,polohaZvirete,amazonie} from '../assets/planeta/zivot-zvirata.js';
import {povrch,indexBudov} from '../assets/planeta/prostor.js';

function mapa(kod=10) {
  const size=97;
  return {size,step:8,waterLevel:0,origin:[-60.145,-2.613],domy:[],trasy:[],
    oblast:{stat:'BRA',pas:'tropy',biom:1,prales:true},
    kod:new Uint8Array(size**2).fill(kod),heights:new Float32Array(size**2).fill(107)};
}

function priprav(d) {
  const fauna=prirodaKolem(d,povrch(d),indexBudov(d.domy),'online');
  const jedinci=[];
  fauna.pobliz(0,0,jedinci);
  return jedinci;
}

test('Výběr vyžaduje současně vhodnou oblast, místní pokryv a nadmořskou výšku',()=>{
  const d=mapa();
  assert.ok(amazonie(d));
  const amazonieBezVody=new Set(priprav(d).map(o=>o.typ));
  assert.deepEqual(amazonieBezVody,new Set(['ara','morfo','tapir']));
  d.waterLevel=1500;
  assert.equal(priprav(d).length,0);
  d.waterLevel=0;
  d.heights.fill(-7);
  assert.equal(priprav(d).length,0);
  d.heights.fill(12);
  d.oblast.stat=null;
  assert.equal(priprav(d).length,0);
  d.origin=[116,.5]; d.oblast.stat='IDN';
  assert.ok(!amazonie(d));
  assert.deepEqual(new Set(priprav(d).map(o=>o.typ)),new Set(['motyl']));
  assert.equal(priprav(mapa(60)).length,0);
});

test('Vlhký les, břeh, savana a pole mají odlišné obyvatele',()=>{
  const d=mapa();
  d.heights=d.heights.map((v,i)=>i%d.size>48 ? -1 : .7);
  const uVody=priprav(d).filter(o=>o.typ==='kapybara');
  assert.ok(uVody.length>=2);
  assert.ok(uVody.every(o=>o.tvor.x<=4 && o.tvor.x> -27));
  const e=mapa(30);
  e.origin=[36.5,-.4];
  e.oblast={stat:'KEN',pas:'savana',biom:7};
  assert.ok(priprav(e).some(o=>o.typ==='zebra'));
  e.origin=[14.4,50.02];
  e.oblast={stat:'CZE',pas:'mirne',biom:4};
  e.kod=e.kod.map((v,i)=>i%e.size%5<2 ? 10 : 30);
  const druhe=priprav(e);
  assert.ok(druhe.some(o=>o.typ==='liska'));
  assert.ok(!druhe.some(o=>o.typ==='zebra'));
});

test('Denní let, déšť a večerní pastva se liší včetně vykreslených modelů',()=>{
  const d=mapa(), s=new T.Group(), p=new T.Vector3(0,107,0);
  const hra=zivot(T,s,d,'online',false);
  const ara=s.getObjectByName('ara'), motyl=s.getObjectByName('morfo'), tapir=s.getObjectByName('tapir');
  const mat=new T.Matrix4();
  hra.krok(1,p,14,{voda:0,den:1});
  assert.ok(ara.count>=2 && motyl.count>=1);
  assert.ok(motyl.userData.objev.puvod.includes('prostředí'));
  const letky=ara.geometry.attributes.kloub;
  const klouby=new Set(Array.from({length:letky.count},(_,i)=>letky.getW(i)));
  assert.ok([30,-30,31,-31].every(id=>klouby.has(id)));
  ara.getMatrixAt(0,mat);
  const prvni=mat.clone();
  assert.ok(prvni.elements[13]>121);
  hra.krok(2,p,14,{voda:.8,den:1});
  ara.getMatrixAt(0,mat);
  assert.ok(!prvni.equals(mat));
  assert.equal(motyl.count,0);
  hra.krok(3,p,22,{voda:0,den:0});
  assert.equal(ara.count,0);
  assert.equal(motyl.count,0);
  assert.ok(tapir.count>0);
  hra.krok(1,p,14,{voda:0,den:1});
  ara.getMatrixAt(0,mat);
  assert.ok(prvni.equals(mat));
  hra.zrus();
  assert.equal(s.children.length,0);
});

test('Motýl mine kmen, který se načte se zpožděním',()=>{
  const d=mapa(),teren=povrch(d),p={x:0,y:107,z:0};
  const o=priprav(d).find(o=>o.typ==='morfo');
  assert.ok(polohaZvirete(o,0,p,12,null,teren));
  const x=o.x,z=o.z;
  o.tvor.s.kmen=(a,b)=>Math.hypot(x-a,z-b)<.51;
  assert.ok(polohaZvirete(o,.02,p,12,null,teren));
  assert.ok(Math.hypot(o.x-x,o.z-z)>.51);
});

test('Hejno na náměstí vzlétne před návštěvníkem a zase se snese',()=>{
  const d=mapa(102);
  d.origin=[14.42,50.09]; d.oblast={stat:'CZE',pas:'mirne',biom:4};
  d.domy=Array.from({length:6},(_,i)=>({
    x0:201+i*5,x1:205+i*5,z0:200,z1:210,y:122,p:[[201,200],[205,200],[205,210],[201,210]],
  }));
  const ptaci=priprav(d).filter(o=>o.typ==='holub');
  const o=ptaci[0], hejno=ptaci.filter(q=>q.tvor.s===o.tvor.s);
  assert.ok(hejno.length>1);
  const p={x:o.tvor.x,y:107,z:o.tvor.z};
  const stav=(o,t)=>polohaZvirete(o,t,p,13,null,povrch(d));
  stav(o,0);
  for(const q of hejno) {
    assert.ok(stav(q,2.1));
    assert.ok(q.vyskaLetu>110);
    assert.ok(stav(q,6.1));
    assert.equal(q.vyskaLetu,0);
  }
});
