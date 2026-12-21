import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { vedeni, doprava, spojDrahy, tramMosty } from '../assets/planeta/vedeni.js';
import { pripravMosty } from '../assets/planeta/mosty.js';
import { povrch } from '../assets/planeta/prostor.js';
import { podpory, lanovka } from '../assets/planeta/lanovka.js';
import { obeh, naTrati, tramvaje } from '../assets/planeta/tramvaj.js';

const tram=(p,most=false)=>({typ:'tram',p,druh:'tram',most,depo:false});
const mesto=()=>({size:11,step:32,heights:Array(121).fill(5),domy:[],roads:[],vedeni:[],meta:{}});
const blizko=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' / '+b);

test('Koleje na povrchu, zastávky a lanovky z vektorové dlaždice bez tunelu',()=>{
  const vrstva=prvky=>({length:prvky.length,extent:4096,feature:i=>prvky[i]});
  const prvek=(typ,druh,p,dalsi={},type=2)=>({properties:{class:typ,subclass:druh,...dalsi},type,loadGeometry:()=>p});
  const trasa=[[[-20,0],[20,0]]];
  const vrstvy={transportation:vrstva([prvek('transit','tram',trasa),prvek('transit','tram',trasa,{brunnel:'tunnel'}),
    prvek('aerialway','gondola',[[[2,3],[2,8],[6,9]]]),prvek('rail','rail',trasa)]),
    poi:vrstva([prvek('railway','tram_stop',[[[0,0],[10,0]]],{},1)])};
  const v=vedeni(vrstvy,p=>p,[-10,-10,10,10]);
  assert.deepEqual(v.map(o=>o.typ),['tram','lano','zastavka']);
  assert.deepEqual(v[0].p,[[-10,0],[10,0]]);
  assert.equal(v[1].p.length,3);
});

test('Spojí rozříznuté koleje i v obráceném směru, nikoliv depo a odbočku kolmo z výhybky',()=>{
  const a=tram([[0,0],[50,0]]),b=tram([[90,0],[50,0]]),c=tram([[50,0],[50,60]]);
  const spoj=spojDrahy([a,tram(a.p.slice().reverse()),b,c,{...tram([[90,0],[94,0]]),depo:true}]);
  assert.equal(spoj.length,3);
  assert.deepEqual(spoj[0].p.map(t=>t.slice(0,2)),[[0,0],[50,0],[90,0]]);
});

test('Tramvaj jede po výškovém profilu mostu, podvozek dobrzdí a stojí u značky',()=>{
  const d=mesto();
  for(let j=0;j<11;j++)d.heights[j*11+5]=-3;
  d.vedeni=[tram([[-156,0],[-45,0]]),tram([[-45,0],[45,0]],true),tram([[45,0],[156,0]]),
    {typ:'zastavka',x:87,z:1.5},{typ:'zastavka',x:85,z:2},{typ:'zastavka',x:-105,z:52}];
  tramMosty(d);
  assert.equal(d.roads.length,1);
  pripravMosty(d.roads,povrch(d));
  doprava(d);
  assert.equal(d.meta.tramMetry,312);
  assert.equal(d.meta.tramZastavky,1);
  const a=d.tramvaje[0];
  assert.ok(a.jezdi);
  assert.ok(naTrati(a,156).y>4);
  const poloha=obeh(a);
  let u=poloha(0),v=0,stani=0,vratila=false;
  for(let k=1;k<1200;k++){
    const t=poloha(k*.1),w=(t-u)*10;
    assert.ok(t>=12 && t<=300 && Math.abs(w)<13.001 && Math.abs(w-v)<.117);
    if(Math.abs(t-a.stanice[0].u)<.001)stani++;
    if(u>t)vratila=true;
    u=t;v=w;
  }
  assert.ok(stani>=65 && vratila);
  const scena=new T.Scene();
  const jed=tramvaje(T,scena,d,false);
  jed(40,{x:0,z:0});
  assert.equal(scena.children.filter(m=>m.castShadow).length,3);
  for(const m of scena.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
});

test('Společný silniční most nemá druhou mostovku',()=>{
  const d=mesto();
  d.roads.push({p:[[-71,0],[71,0]],w:9,most:true});
  d.vedeni=[tram([[-67,1.52],[67,1.52]],true)];
  tramMosty(d);assert.equal(d.roads.length,1);
});

test('Lanovka drží všechny lomy a bezpečný odstup nad hřebenem i při jízdě',()=>{
  const p=[[-130,-5],[33,0],[133,0]];
  const h=x=>4+32*Math.exp(-((x+44)**2)/315);
  const r=podpory(p,'gondola',h);
  assert.ok(r.length>2 && r.some(t=>t.b.x===33));
  for(let i=0;i<r.length;i++){
    const u=r[i];
    if(i)blizko(r[i-1].vyska(1),u.vyska(0));
    for(let j=0;j<=50;j++)assert.ok(u.vyska(j/50)>h(u.a.x+u.s*u.d*j/50)+5);
  }
  const d=mesto(),scena=new T.Scene();
  const krok=lanovka(T,scena,{...d,lanovky:[{p,druh:'gondola'}]});
  let konec=false;
  for(let cas=0;cas<100;cas++){
    krok(cas);
    for(const a of scena.children.filter(o=>o.userData.objev)) {
      if(a.position.x>115)konec=true;
      assert.ok(a.position.y>10);
    }
  }
  assert.ok(konec);
});

import { hloubkaProVlny } from '../assets/planeta/barva-more.js';
test('Modelová mělčina nevyrobí na otevřeném moři kroužky pěny a nezmění fyziku vody',()=>{
  const n=81,h=new Float32Array(n*n).fill(-.6);
  for(let i=0;i<n;i++)h[i*n]=2;
  const u=new Uint8Array(h.length).fill(132);
  const d={size:n,heights:h,step:8,waterLevel:0,meta:{more:true}};
  const k=40*n;
  u[k+40]=144;
  const kopie=h.slice();
  hloubkaProVlny(d,u);
  assert.deepEqual(kopie,h);
  assert.equal(u[k],132);
  assert.equal(u[k+1],132);
  assert.ok(u[k+2]>132 && u[k+2]<154 && u[k+15]>200);
  assert.equal(u[k+40],u[k+41]);
  const jezero=new Uint8Array(h.length).fill(132);
  hloubkaProVlny({...d,meta:{more:false}},jezero);
  assert.ok(jezero.every(b=>b===132));
});
