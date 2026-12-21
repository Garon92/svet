import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { postoj } from '../assets/planeta/kroky.js';
import { meze, povrch, indexBudov } from '../assets/planeta/prostor.js';
import { lode, rozmisteniLodi } from '../assets/planeta/zivot-lode.js';
import { naTrase } from '../assets/planeta/zivot-plavba.js';
import { prirodaKolem } from '../assets/planeta/zivot-zvirata.js';

function pobrezi() {
  const size=161,step=5,stred=(size-1)/2;
  const heights=new Float32Array(size**2),kod=new Uint8Array(size**2);
  for(let k=0;k<heights.length;k++) {
    const x=(k%size-stred)*step;
    heights[k]=x>0 ? -1.87:1.04;
    kod[k]=x>0 ? 80 : x>=-66 ? 101 : 50;
  }
  const domy=Array.from({length:42},(_,i)=>{
    const x=-97,z=-373+i*18;
    const p=[[x,z],[x+10,z],[x+10,z+11],[x,z+11]];
    return {p,...meze(p),y:10,vyska:9};
  });
  return {size,step,origin:[3,42],heights,kod,domy,trasy:[],waterLevel:0,meta:{more:true},
    oblast:{stat:'FRA',pas:'more',biom:12,vlevo:false},populace:new Float32Array(32*32).fill(18200)};
}

function overHladinu(data,lode) {
  const zem=povrch(data),dum=indexBudov(data.domy);
  const most=data.trasy.find(o=>o.most);
  for(const puvodni of lode) {
    const o={...puvodni},d=o.draha;
    const n=d ? 479 : 1;
    for(let i=0;i<n;i++) {
      if(d) naTrase(o,2*Math.PI*d.r/d.rychlost*i/n);
      assert.ok(Math.abs(Math.hypot(o.dx,o.dz)-1)<1e-5);
      for(const a of [-o.l,-o.l*.49,0,o.l*.49,o.l]) for(const b of [-o.w,0,o.w]) {
        const x=o.x+o.dx*a-o.dz*b,z=o.z+o.dz*a+o.dx*b;
        assert.ok(zem(x,z)<0 && dum(x,z)===-Infinity);
        if(most) assert.ok(Math.abs(z)>most.w/2);
      }
    }
  }
}

test('Na obydleném pobřeží lze potkat lodě podél břehu. Dál od souše nebo u neurčené vodní plochy nevzniknou',()=>{
  const d=pobrezi();
  const a=rozmisteniLodi(d);
  assert.ok(a.length>=1 && a.length<=5);
  assert.deepEqual(rozmisteniLodi(d),a);
  assert.ok(a.every(o=>o.draha?.bok>0 && ['motorak','plavba','rybarska'].includes(o.typ)));
  overHladinu(d,a);
  assert.deepEqual(rozmisteniLodi({...d,meta:{}}),[]);
  assert.deepEqual(rozmisteniLodi({...d,domy:[]}),[]);
  const jezero={...d,heights:d.heights.map(y=>y+8),hloubky:d.heights.map(y=>-y),meta:{more:true,pobrezi:true}};
  assert.deepEqual(rozmisteniLodi(jezero),[]);
  d.heights.fill(-7);d.kod.fill(80);
  assert.deepEqual(rozmisteniLodi(d),[]);
});

test('Plavební trasa i lodě u bodově vyznačené maríny nechají přechod přes vodu volný',()=>{
  const d=pobrezi();
  d.trasy=[{p:[[-380,0],[380,0]],w:12,most:true}];
  d.pristavy=[{typ:'linka',p:[[197,-380],[197,-212],[197,145],[197,358]]},
    {typ:'marina',p:[[-9,131]]},{typ:'kotviste',p:[[95,160]]}];
  const a=rozmisteniLodi(d);
  const lod=a.find(o=>o.typ==='trajekt' && o.draha);
  assert.ok(lod && !lod.draha.bok && Math.abs(lod.x-197)<1e-5);
  assert.ok(a.some(o=>o.typ==='plachetnice' && Math.hypot(o.x-95,o.z-160)<17.01));
  assert.ok(a.filter(o=>!o.draha && Math.hypot(o.x+9,o.z-131)<96).length>=3);
  overHladinu(d,a);
  const s=new T.Group(),svet=lode(T,s,d,false),p=new T.Vector3(197,3,-80);
  const pozice=t=>{
    svet.krok(t,p);
    const m=s.children.find(q=>q.name==='trajekt' && q.count);
    const mat=new T.Matrix4(); m.getMatrixAt(0,mat);
    return mat.elements[14];
  };
  const zacatek=pozice(2);
  assert.notEqual(zacatek,pozice(17));
  assert.equal(zacatek,pozice(2));
  assert.ok(s.getObjectByName('Brázdy za loděmi').count>0);
  for(const m of s.children) {
    if(m.name!=='Brázdy za loděmi') assert.match(m.userData.objev.puvod,/odhadla/);
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  }
  svet.zrus();
  assert.equal(s.children.length,0);
});

test('V husté síti zastávek vznikají i menší linkové lodě. Většina zastávek zůstává volná',()=>{
  const d=pobrezi();
  d.pristavy=Array.from({length:19},(_,i)=>({typ:'trajekt',p:[[0,i*40-360]]}));
  const vysledek=rozmisteniLodi(d);
  assert.ok(vysledek.some(o=>o.typ==='linkova'));
  assert.ok(vysledek.filter(o=>!o.draha).length<10);
  overHladinu(d,vysledek);
  const s=new T.Group(), svet=lode(T,s,d,true);
  svet.krok(.1,{x:0,y:2,z:0});
  assert.ok(s.getObjectByName('linkova').geometry.attributes.position.array.every(Number.isFinite));
  svet.zrus();
});

test('Moře, smíšené pobřeží a záložní podklady nepřidají sladkovodní kachny',()=>{
  const d=pobrezi();
  const druhy=()=>prirodaKolem(d,povrch(d),indexBudov(d.domy),'online').typy;
  assert.ok(druhy().includes('racekMorsky'));
  for(const meta of [{more:true},{ocean:true},{pobrezi:true},{more:false},{zaloha:true}]) {
    d.meta=meta;
    assert.ok(!druhy().includes('kachna'));
  }
  d.waterLevel=118; d.meta={more:false};
  assert.ok(druhy().includes('kachna'));
  assert.ok(!druhy().includes('racekMorsky'));
});

test('Plavec i plavky patří k písku za teplého dne. Déšť, tma, chlad a chybějící pláž koupání vyloučí',()=>{
  const d=pobrezi(),s=new T.Group(),p={x:0,z:0,y:3};
  const hra=zivot(T,s,d,'online',false);
  const typy=['plavec','brodeni','plaz','odpocinek'];
  const pocet=()=>typy.map(typ=>s.getObjectByName(typ)?.count||0);
  const vedro={den:1,voda:0,zdroj:{teplota:29}};
  hra.krok(1,p,14,vedro);
  assert.ok(pocet().every(n=>n>0));
  const matice=new T.Matrix4(),zem=povrch(d);
  const plavec=s.getObjectByName('plavec');
  const ruka=plavec.geometry.attributes.levaZ.getZ(0);
  for(let i=0;i<42;i++) {
    hra.krok(i*.38+1,p,14,vedro);
    for(const typ of typy) {
      const m=s.getObjectByName(typ);
      assert.equal(m.userData.objev.id,'chodec');
      for(let j=0;j<m.count;j++) {
        m.getMatrixAt(j,matice);
        const [x,y,z]=matice.elements.slice(12);
        assert.equal(zem(x,z)<0,typ==='plavec'||typ==='brodeni');
        if(typ==='plavec') assert.ok(y>-.26 && y<-.113);
      }
    }
  }
  assert.notEqual(plavec.geometry.attributes.levaZ.getZ(0),ruka);
  assert.ok(s.getObjectByName('Vlnky u břehu').count>0);
  for(const stav of [{den:.1},{voda:.82},{pocasi:'snih'},{zdroj:{teplota:12}}]) {
    hra.krok(22,p,14,{...vedro,...stav});
    assert.ok(pocet().every(n=>!n));
    assert.equal(s.getObjectByName('Vlnky u břehu').count,0);
  }
  hra.krok(23,p,22,vedro);
  assert.ok(pocet().every(n=>!n));
  hra.krok(24,p,14,{den:1,rok:{leto:1}});
  assert.ok(pocet().every(n=>n>0));
  hra.zrus();
  assert.equal(s.children.length,0);
  d.kod=d.kod.map(k=>k===101?60:k);
  const pustina=zivot(T,s,d,'online',true);
  pustina.krok(24,p,14,vedro);
  assert.ok(pocet().every(n=>!n));
  pustina.zrus();
});

test('Chodidla na molu sedí na palubě. Platí pro pěšinu i dlouhé molo bez zakreslené osy',()=>{
  for(const trasa of [true,false]) {
    const d=pobrezi(),s=new T.Group(),hrac={x:0,z:0,y:1.3,leti:true};
    d.heights.fill(-6);d.kod.fill(80); d.domy=[];
    const p=[[-171,-1.2],[171,-1.2],[171,1.2],[-171,1.2]];
    const paluba=1.02;
    d.mola=[{p,...meze(p),y:paluba}];
    d.pristavy=[{typ:'marina',p:[[0,0]]},{typ:'molo',p,plocha:true}];
    if(trasa) d.trasy=[{id:2,trida:'path',podtrida:'footway',w:1.8,p:[[-166,0],[166,0]]}];
    const hra=zivot(T,s,d,'online',false);
    const m=new T.Matrix4();
    let kroky=0;
    for(let i=0;i<90;i++) {
      hra.krok(i*.08,hrac,9);
      for(const sit of s.children) {
        if(sit.userData.objev?.id!=='chodec') continue;
        const {zivot}=sit.geometry.attributes;
        for(let j=0;j<sit.count;j++) {
          sit.getMatrixAt(j,m);
          const meritko=new T.Vector3().setFromMatrixScale(m).y;
          const beh=sit.name==='beh';
          const panev=postoj([{},{}],zivot.getX(j),zivot.getY(j),beh?1:0,1,beh?1.04:.682);
          const dosed=m.elements[13]-meritko*(panev-.915);
          assert.ok(Math.abs(dosed-paluba)<1e-4);
          assert.ok(Math.abs(m.elements[14])<=1.2);
          kroky++;
        }
      }
    }
    assert.ok(kroky>=90);
    hra.zrus();
  }
});
