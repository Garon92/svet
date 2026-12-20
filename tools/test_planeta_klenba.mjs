import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color,Ray,Vector3} from '../assets/vendor/three-187/three.core.js';
import {klenba} from '../assets/planeta/klenba.js';
import {postavDomy} from '../assets/planeta/domy.js';
import {meze,podhled} from '../assets/planeta/prostor.js';

const profil={region:'stred',fasady:[0xd8d0bb],strechy:[0x953629]};
const barva=k=>new Color(k);
const otvor={x:0,z:0,nx:1,nz:0,r:2.35,pata:-1.6,oblouk:2.35};
const p=[[-5,-6],[5,-6],[5,6],[-5,6]];
const skoro=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' ≠ '+b);
function vez(p,pruchod,stit=false) {
  return {p,...meze(p),min:9,y:25,vyska:16,stit,hreben:stit ? 5 : 0,
    arch:5,zed:37,styl:.48,podchod:true,pruchod};
}

function sit(d,detail,vse=false) {
  const body=[];
  function bod(x,y,z,c,u=-1,v=0,jas=1) {
    assert([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
    body.push({v:new Vector3(x,y,z),u,jas});
  }
  if(vse) postavDomy([d],[],profil,detail,bod,barva,()=>0,{});
  else klenba(d,detail,bod,barva(0xc3b395),barva);
  assert(body.length>0 && body.length%3===0);
  const troj=[];
  for(let i=0;i<body.length;i+=3) {
    const [a,b,c]=body.slice(i,i+3);
    if(!vse) assert(b.v.clone().sub(a.v).cross(c.v.clone().sub(a.v)).length()>1e-10);
    troj.push([a.v,b.v,c.v]);
  }
  const u=d.pruchod;
  const misto=(k,s,h)=>new Vector3(u.x+u.nx*k-u.nz*s,h,u.z+u.nz*k+u.nx*s);
  function vzd(k,s,h,dk,ds,dy) {
    const p=misto(k,s,h);
    const ray=new Ray(p,misto(k+dk,s+ds,h+dy).sub(p).normalize());
    const t=new Vector3();
    let m=Infinity;
    for(const [a,b,c] of troj) if(ray.intersectTriangle(a,b,c,false,t)) m=Math.min(m,p.distanceTo(t));
    return m;
  }
  return {body,troj,misto,vzd};
}

test('Průchod má pilíře po obou stranách a klenbu shodnou s kolizí i bez detailu',()=>{
  for(const detail of [false,true]) for(const stit of [false,true]) {
    const d=vez(p,otvor,stit);
    const {vzd,misto,body}=sit(d,detail,true);
    assert(body.length<5600);
    assert(!body.some(q=>q.u>=0));
    assert.equal(vzd(0,-12,1.8,0,1,0),Infinity);
    for(const strana of [-1,1]) {
      skoro(vzd(0,0,2,strana,0,0),otvor.r);
      skoro(vzd(3.2*strana,-12,1.8,0,1,0),6);
      assert.equal(vzd(strana*1.95,-12,6,0,1,0),Infinity);
      skoro(vzd(strana*2.2,-12,8.85,0,1,0),6,detail ? .18 : 1e-6);
    }
    for(let i=-9;i<=9;i++) {
      const k=otvor.r*i/10, v=misto(k,0,0);
      const h=podhled(d,v.x,v.z), y=vzd(k,0,0,0,0,1);
      assert(y<=h+1e-6);
      skoro(h,y,detail ? .018 : .059);
    }
    assert(body.some(q=>q.jas<.42));
    assert.equal(body.some(q=>q.v.z< -6.05 && q.v.y<9),detail);
  }
});

test('Šikmá brána se zkoseným rohem funguje při obou orientacích obrysu a osy',()=>{
  const obrys=[[144.62,37.15],[146.92,28.34],[157.64,31.4],[154.58,42.13],[144.23,39.07]];
  const norm=Math.hypot(.251,.968);
  for(const p of [obrys,[...obrys].reverse()]) for(const smer of [1,-1]) {
    const u={...otvor,x:145.77,z:33.32,nx:-.251*smer/norm,nz:.968*smer/norm,pata:3.18};
    const d=vez(p,u);
    d.min=14.55;
    for(const detail of [false,true]) {
      const {vzd}=sit(d,detail);
      assert.equal(vzd(0,-21,8.3,0,1,0),Infinity);
      skoro(vzd(0,-smer*5,8,0,0,1),6.55);
      for (const strana of [-1,1]) skoro(vzd(0,-smer*5,8,strana,0,0),u.r);
    }
  }
});

test('Konkávní obrys má dvě samostatné klenby s otevřeným prostorem mezi nimi',()=>{
  const d=vez([[-5,-6],[5,-6],[5,6],[-5,6],[-5,2],[3,2],[3,-2],[-5,-2]],{...otvor,oblouk:1.55});
  for(const detail of [false,true]) {
    const {vzd,troj}=sit(d,detail);
    assert.equal(vzd(0,0,0,0,0,1),Infinity);
    skoro(vzd(0,0,1,1,0,0),3);
    for(const z of [-4,4]) {
      skoro(vzd(0,z,0,0,0,1),9);
      skoro(vzd(0,z,1,1,0,0),otvor.r);
    }
    if(!detail) {
      let plocha=0;
      for(const [a,b,c] of troj) plocha+=Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z))*.5;
      skoro(plocha,2*otvor.r*8);
    }
  }
});

test('Přesně tečná hrana nevyrobí v prostoru další pilíř',()=>{
  const d=vez([[-5,-6],[otvor.r,-6],[otvor.r,6],[-5,6]],otvor);
  const {vzd}=sit(d,false);
  assert.equal(vzd(0,0,1,1,0,0),Infinity);
  skoro(vzd(0,0,1,-1,0,0),otvor.r);
});
