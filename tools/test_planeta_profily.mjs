import test from 'node:test';
import assert from 'node:assert/strict';
import { voda } from '../assets/planeta/online.js';
import { pripravSpad, hloubkaVody, sitToku } from '../assets/planeta/spad.js';
import { srovnejPodklady } from '../assets/planeta/vodni-plochy.js';
import { profily } from '../assets/planeta/profily.js';
import { pripravMosty } from '../assets/planeta/mosty.js';
import { povrch } from '../assets/planeta/prostor.js';
import { povrchCesty } from '../assets/planeta/meritko.js';
import { kolejiste, vyskaLoze } from '../assets/planeta/koleje.js';

const n=81,step=8,idx=(x,z)=>40+x/step+(40+z/step)*n;
const blizko=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,`${a} vs. ${b}, tolerance ${tol}`);
function model(vyska,typ=()=>30) {
  const pole=(f,typ)=>typ.from({length:n*n},(_,i)=>f(((i%n)-40)*step,(Math.floor(i/n)-40)*step));
  return {size:n,step,heights:pole(vyska,Float32Array),cover:pole(typ,Uint8Array),
    waterLevel:0,meta:{vectorLoaded:4,vectorTiles:4},roads:[]};
}

test('Moře, dvě nádrže a suchá sníženina mají v jediném výřezu vlastní výšky',()=>{
  const typ=(x,z)=>x< -220?81:Math.abs(z)<=48 && (Math.abs(x)<=48 || Math.abs(x-160)<=48)?82:30;
  const d=model((x,z)=>x< -220?-1:typ(x,z)===82?(x<60?36:17):z>100?4:x<60?37:18,typ);
  voda(d);
  assert.equal(d.meta.pobrezi,true);
  assert.equal(d.meta.nadrze,2);
  assert.ok(d.cover.every(t=>t===30 || t===80));
  pripravSpad(d);
  d.roads=[{p:[[-96,56],[224,56]],w:2}];
  profily(d);
  const h=povrch(d),v=hloubkaVody(d);
  for(const [x,y] of [[-272,0],[0,36],[160,17]]) {
    assert.ok(v(x,0)>0);
    blizko(h(x,0)+v(x,0),y);
    if(x>=0) blizko(h(x,56)+v(x,56),y);
  }
  assert.ok(v(0,200)<0);
  blizko(h(0,200),4);
  const sit=sitToku(d);
  assert.ok(sit.pole.length>0);
  for(let i=0;i<sit.body.length;i+=3) assert.ok(sit.body[i]> -100,'moře už má vlastní síť');
});

test('Otevřený záliv v nule může mít v mapě příznak jezera',()=>{
  const d=model(x=>x<0?0:15,x=>x<0?82:30);
  voda(d);
  assert.equal(d.waterLevel,0);
  assert.ok(povrch(d)(-200,0)<0);
  assert.equal(d.cover[idx(-200,0)],80);
});

test('Řeka se skutečným spádem klesá i po korekci, přes hráz nepřeteče',()=>{
  const d=model((x,z)=>250+.03*x+(Math.abs(z)>40?2:0),(x,z)=>Math.abs(z)<=40?83:30);
  voda(d);
  assert.equal(d.meta.spad,true);
  pripravSpad(d);
  const h=povrch(d),v=hloubkaVody(d);
  blizko(h(200,0)+v(200,0)-h(-200,0)-v(-200,0),12,.1);
  assert.ok(v(0,48)<0);
});

test('Výškové usazení rastrů vyžaduje prostorovou shodu a chrání moře',()=>{
  const d=model((x,z)=>x< -240?-3:78+.035*z,x=>x< -240?81:30);
  const dolni=model((x,z)=>10+.035*z).heights;
  const ok=d.cover.map((t,i)=>t===81 || i%n===40?0:1);
  const lokalni=ok.map((v,i)=>v && i%n<20 && i<20*n?1:0);
  srovnejPodklady(d,dolni,lokalni);
  assert.equal(d.meta.posunGEM,undefined);
  srovnejPodklady(d,dolni,ok);
  blizko(d.meta.posunGEM,68);
  blizko(d.heights[idx(-280,0)],-3);
  blizko(d.heights[idx(0,0)],10);
  blizko(d.heights[idx(0,200)],17);
  d.dalka=new Float32Array(161*161).fill(78);
  d.predhuri={pole:new Float32Array(193*193).fill(10),n:193,krok:64};
  voda(d);
  assert.equal(d.dalka,undefined);
});

test('Příčný náklon cesty klesne, podélná rampa zůstane i při otočení linie',()=>{
  for(const w of [2,7]) for(const dir of [-1,1]){
    const d=model((x,z)=>210+.17*x+.32*z);
    d.roads=[{w,p:[[-288*dir,0],[-54*dir,0],[288*dir,0]]}];
    profily(d);
    const h=povrch(d);
    blizko((h(160,0)-h(-160,0))/320,.17,.002);
    assert.ok(Math.abs(h(0,1)-h(0,-1))<.13);
    blizko(h(0,80),235.6);
  }
});

test('Výšková stopa se nezapisuje z tunelů, mostů a schodišť',()=>{
  const d=model((x,z)=>300-.41*x+.22*z);
  d.roads=[{most:true},{tunel:true},{podtrida:'steps'}].map(t=>({...t,w:8,p:[[-280,0],[280,0]]}));
  const pred=d.heights.slice();
  profily(d);
  assert.deepEqual(d.heights,pred);
});

test('Společné lože překlene šev mapových linií i nerovnost, obě úrovně detailu mají shodnou hlavu koleje a chůzi',()=>{
  const d=model((x,z)=>120+.015*x+.25*z+(x%16?.36:-.36));
  d.roads=[[-280,0],[0,280]].map(([x,u])=>({w:4,koleje:true,p:[[x,0],[u,0]]}));
  profily(d);
  d.trasy=d.roads;
  const [a,b]=d.roads,h=povrch(d),cesta=povrchCesty(d);
  const y=x=>x<0?vyskaLoze(a.loze[1],(x+280)/280):vyskaLoze(b.loze[1],x/280);
  blizko(a.loze[1].at(-1),b.loze[1][0]);
  blizko((y(160)-y(-160))/320,.015,.001);
  for(let x=-144;x<=144;x+=4){
    blizko(y(x),.5*(y(x-8)+y(x+8)),.035);
    for(const z of [-.75,.75]) blizko(h(x,z)+cesta(x,z),y(x)+.235);
  }
  for(const detail of [true,false]){
    let kusu=0;
    const usek={trasa:b,i:1,x:32,z:0,dx:50,dz:0,len:50,delka:32,posun:32};
    const bod=(x,v,z,c)=>{
      assert.ok([x,v,z].every(Number.isFinite));
      if(c===0xc4c5c6){ blizko(v,y(x)+.235);kusu++; }
    };
    assert.ok(kolejiste(usek,h,bod,c=>c,detail));
    assert.ok(kusu>40);
  }
});

test('Železniční most přebírá úroveň lože i při opačném směru a nízkém profilu',()=>{
  const most={p:[[-70,0],[70,0]],koleje:true,most:true,w:3.72};
  const trat=(x)=>({p:[[x,0],[x*3,0]],koleje:true,loze:[null,[2.19,2.3]]});
  pripravMosty([trat(-70),most,trat(70)],x=>Math.abs(x)<69?-2:2);
  blizko(most.niveleta[0],2.19);
  blizko(most.niveleta.at(-1),2.19);
  for(let i=1;i<most.niveleta.length;i++) {
    assert.ok(Math.abs(most.niveleta[i]-most.niveleta[i-1])<.021*7);
  }
});

test('Samostatná nádrž s chybějící hladinou respektuje okolní břeh',()=>{
  const typ=(x,z)=>Math.hypot(x,z)<80?82:30;
  const d=model((x,z)=>typ(x,z)===82?0:340,typ);
  voda(d);
  blizko(d.waterLevel,339);
  assert.ok(povrch(d)(0,0)<0);
  blizko(povrch(d)(112,0),1);
});
