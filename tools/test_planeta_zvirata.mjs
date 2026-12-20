import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import {zivot,tipNaZvire} from '../assets/planeta/zivot.js';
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

function sidlo(kod) {
  const d=mapa(kod);
  d.origin=[14.42,50.09]; d.oblast={stat:'CZE',pas:'mirne',biom:4,vlevo:false};
  for(let i=0;i<7;i++) {
    const x=i*20-60;
    d.domy.push({x0:x,x1:x+12,z0:24,z1:36,y:122,p:[[x,24],[x+12,24],[x+12,36],[x,36]]});
  }
  return d;
}

test('I bez pěšího náměstí se může v záběru objevit hejno. Tip zmizí za tmy a po odchodu',()=>{
  const d=sidlo(50);
  for(const smer of [0,Math.PI/2,Math.PI]) {
    const s=new T.Group(), hra=zivot(T,s,d,'online',false), p={x:0,y:107,z:0,smer};
    hra.krok(1,p,12);
    const m=s.getObjectByName('holub'), mat=new T.Matrix4();
    assert.ok(m.count>=2 && m.count<14);
    let pred=0;
    for(let i=0;i<m.count;i++) {
      m.getMatrixAt(i,mat);
      const x=mat.elements[12],z=mat.elements[14];
      if(Math.hypot(x,z)<13 && x*Math.sin(smer)-z*Math.cos(smer)>.61*Math.hypot(x,z)) pred++;
    }
    assert.ok(pred>=1);
    assert.match(tipNaZvire(d,p),/^Městský holub/);
    hra.krok(2,p,23);
    assert.equal(tipNaZvire(d,p),null);
    hra.krok(3,p,14);
    hra.zrus();
    assert.equal(tipNaZvire(d,p),null);
  }
});

test('V parku ptáci poskakují a vzlétnou, na otevřené vodě kachny nehledáme',()=>{
  const d=sidlo(30), p={x:0,y:107,z:0,smer:0};
  const ptaci=priprav(d).filter(o=>o.typ==='pevec');
  const o=ptaci.find(q=>q.tvor.s.vychozi);
  assert.ok(o && o.tvor.z< -3);
  assert.ok(polohaZvirete(o,.1,p,10,null,povrch(d)));
  assert.equal(o.vyskaLetu,0);
  const pred={x:o.x,y:107,z:o.z};
  polohaZvirete(o,1,pred,10,null,povrch(d));
  polohaZvirete(o,3,pred,10,null,povrch(d));
  assert.ok(o.vyskaLetu>108);
  d.heights.fill(-1);
  assert.equal(priprav(d).length,0);
  d.heights=d.heights.map((v,k)=>k%d.size>48 ? -.7 : 1);
  const hejno=priprav(d).filter(o=>o.typ==='kachna');
  assert.ok(hejno.length>=2);
  assert.ok(hejno[0].barva<.5 && hejno[1].barva>=.5);
  for(const k of hejno) for(let t=0;t<80;t+=.25) {
    assert.ok(polohaZvirete(k,t,p,13,{vitr:.44},povrch(d)));
    assert.ok(povrch(d)(k.x,k.z)<0);
    assert.ok(Math.abs(k.vyskaLetu)<.09 && Number.isFinite(k.dx));
  }
});

test('Na pěším mostě mohou holubi sedět nad vodou a odlétnout, na kolejích nikdo nechodí',()=>{
  for(const koleje of [false,true]) {
    const d=sidlo(80);
    d.heights.fill(-2);
    d.trasy=[{p:[[-187,0],[187,0]],w:10.3,most:true,niveleta:[6,6],trida:koleje ? 'rail' : 'path',koleje}];
    const s=new T.Group(),hra=zivot(T,s,d,'online',false),p={x:0,y:6,z:0,smer:Math.PI/2};
    hra.krok(.1,p,13);
    if(koleje) assert.equal(s.children.reduce((n,m)=>n+m.count,0),0);
    else {
      const m=s.getObjectByName('holub'), mat=new T.Matrix4();
      assert.ok(m.count>0);
      m.getMatrixAt(0,mat);
      assert.ok(Math.abs(mat.elements[13]-6.048)<.005);
      p.x=mat.elements[12];p.z=mat.elements[14];
      hra.krok(1,p,13); hra.krok(3,p,13);
      m.getMatrixAt(0,mat);
      assert.ok(mat.elements[13]>8);
    }
    hra.zrus();
  }
});

test('Pes jde s člověkem, vodítko se drží v dosahu a nepokračuje bez něj',()=>{
  const d=sidlo(50), p={x:0,y:107,z:0,smer:0};
  for(let i=-5;i<=5;i++) d.trasy.push({id:i,p:[[-175,i*9],[175,i*9]],w:2.8,trida:'path'});
  const s=new T.Group(),hra=zivot(T,s,d,'online',false);
  const pes=s.getObjectByName('pes'),mat=new T.Matrix4(),pan=new T.Matrix4();
  assert.equal(pes.userData.objev.id,'zvire');
  let celkem=0;
  for(let t=0;t<7;t+=.08) {
    hra.krok(t,p,8);
    for(let j=0;j<pes.count;j++) {
      pes.getMatrixAt(j,mat);
      const a=pes.geometry.attributes.provozZ;
      const ruka=new T.Vector3(a.getX(j),a.getY(j),a.getZ(j)).applyMatrix4(mat);
      assert.ok(ruka.y>107.74 && ruka.y<108.15);
      let dosah=Infinity;
      for(const typ of ['cesta','vylet']) {
        const lid=s.getObjectByName(typ);
        for(let i=0;i<lid.count;i++) {
          lid.getMatrixAt(i,pan);
          dosah=Math.min(dosah,Math.hypot(ruka.x-pan.elements[12],ruka.z-pan.elements[14]));
        }
      }
      assert.ok(dosah<.44);
      celkem++;
    }
  }
  assert.ok(celkem>30);
  hra.zrus();
});
