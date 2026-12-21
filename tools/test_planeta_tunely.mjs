import test from 'node:test';
import assert from 'node:assert/strict';
import { tunely, uvnitrTunelu, STROP } from '../assets/planeta/tunely.js';
import { proraz } from '../assets/planeta/prurez-tunelu.js';
import { portal } from '../assets/planeta/portal.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { nastup } from '../assets/planeta/rizeni.js';

function hora(h=28){
  const n=25,d={size:n,step:4,origin:[0,0],heights:[],domy:[],meta:{}};
  const ulice=(a,b)=>({trida:'primary',w:7,p:[[a,0],[b,0]]});
  d.roads=[ulice(-48,-32),ulice(32,48)];
  d.vedeni=[{typ:'tunel',druh:'primary',p:[[-32,0],[0,0],[32,0]]}];
  const body=[],pole=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i-12)*4,y=12+h*Math.max(0,1-Math.abs(x)/32),z=(j-12)*4,k=i+j*n;
    d.heights.push(y);
    body.push(x,y,z);
    if(i<n-1 && j<n-1)pole.push(k,k+n,k+1,k+1,k+n,k+n+1);
  }
  d.silnicniTunely=tunely(d);
  return {d,geo:{body,normaly:body,barvy:body,pole,uv:new Float32Array(n*n*2)}};
}
test('Na rovině nebo při chybějící vozovce u východu nevymýšlíme horský tunel',()=>{
  const {d}=hora();
  assert.equal(d.meta.tunely,1);
  assert.equal(hora(1).d.silnicniTunely.length,0);
  d.roads.pop();
  assert.equal(tunely(d).length,0);
});

test('V tunelu lze projet autem i projít pěšky. Strop a povrch nahoře jsou samostatné.',()=>{
  const {d}=hora();
  const f=pohyb(d,[-43,0],90,assert.fail);
  const y=f.zem(0,0,12);
  assert.ok(Math.abs(y-12)<.06);
  assert.equal(f.zem(0,0,55),40);
  assert.equal(f.strop(0,0,y),y+STROP);
  assert.ok(f.zem.naraz(0,4.07,12,.27));
  for(let i=0;i<200;i++)f.krok(.05,0,1,0,true);
  assert.ok(f.p.x>40);
  const auto={x:42,z:0,y:12,smer:-Math.PI/2,delka:4.7,sirka:1.9,vyska:1.72};
  const auta={okoli:()=>[],prevez:()=>true};
  const r=nastup(f,auta,auto);
  for(let i=0;i<130;i++)r.krok(f,auta,.05,0,1,false,false);
  assert.ok(f.p.x< -37);
});
test('Výřez terénu zachová vrchol a barvy a uvolní vozovku v obou portálech',()=>{
  const {d,geo}=hora(),sit=proraz(geo,d,d.silnicniTunely);
  const uvnitr=uvnitrTunelu(d.silnicniTunely);
  assert.ok(sit.pole.length>geo.pole.length);
  assert.equal(sit.body.length/3,sit.uv.length/2);
  assert.ok(sit.body.every(Number.isFinite));
  assert.deepEqual(sit.barvy,sit.body);
  let vyska=0;
  for(let i=0;i<sit.pole.length;i+=3){
    const osa=k=>(sit.body[3*sit.pole[i]+k]+sit.body[3*sit.pole[i+1]+k]+sit.body[3*sit.pole[i+2]+k])/3;
    const x=osa(0),y=osa(1),z=osa(2),t=uvnitr(x,z,y);
    if(t&&t.bok<-.03&&Math.abs(x)<31.97)assert.ok(y>t.strop+.1);
    vyska=Math.max(vyska,y);
  }
  assert.ok(vyska>38);
  const {q,r}=d.silnicniTunely[0];
  let bodu=0;
  for(let i=1;i<q.length;i++)portal({a:q[i-1],b:q[i],r,zacatek:i===1,konec:i===q.length-1},
    (x,y,z)=>{assert.ok(Number.isFinite(x+y+z));bodu++;},c=>c,()=>12);
  assert.ok(bodu>200);
});


test('Odchylka výškopisu před portálem nevytvoří na vozovce nesjízdný schod',()=>{
  const {d}=hora();
  // Od vyústění původně 3,2 metru na čtyřmetrovou buňku, tedy stoupání 80 %.
  for(let j=0;j<25;j++)for(let i=20;i<=24;i++){
    d.heights[j*25+i]=12-Math.max(0,6.4-(i-20)*3.2);
  }
  d.silnicniTunely=tunely(d);
  assert.equal(d.silnicniTunely.length,1);
  const f=pohyb(d,[42,0],-90,assert.fail);
  for(let x=28;x<46;x++)assert.ok(Math.abs(f.zem(x+1,0,12)-f.zem(x,0,12))<.24);
  const a={x:42,z:0,y:f.p.y,smer:-Math.PI/2,delka:4.7,sirka:1.9,vyska:1.72};
  const auta={okoli:()=>[],prevez:()=>true};
  const r=nastup(f,auta,a);
  for(let i=0;i<130;i++)r.krok(f,auta,.05,0,1,false,false);
  assert.ok(f.p.x< -37);
});
