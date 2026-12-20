import { test } from 'node:test';
import assert from 'node:assert/strict';
import { voda, opravTrhliny } from '../assets/planeta/online.js';
import { pripravSpad, hloubkaVody, sitToku } from '../assets/planeta/spad.js';
import { povrch } from '../assets/planeta/prostor.js';
import { pripravMosty } from '../assets/planeta/mosty.js';
import { pohyb } from '../assets/planeta/pohyb.js';

test('Úzké vady pobřeží před interpolací, skutečná nížina, skalní hrana a oceán',()=>{
  const n=32, h=new Float32Array(n*n);
  for (let k=0;k<h.length;k++) h[k]=k%n>14 ? 12 : 0;
  for (let i=0;i<8;i++) h[n*(10+i)+14]=-44-63*i;
  h[10*n+15]=-450;
  assert.equal(opravTrhliny(h,n,n,19),9);
  assert(h.every(v=>v>=0 && v<=12));
  for (const d of [-450,-137,-26]) {
    const kraj=h.map((_,k)=>k%n<12 ? d : 6);
    assert.equal(opravTrhliny(kraj,n,n,19),0);
    const stred=h.map((_,k)=>Math.abs(k%n-16)<8 && Math.abs(Math.floor(k/n)-16)<8 ? d : 4);
    assert.equal(opravTrhliny(stred,n,n,19),0);
  }
  assert.equal(opravTrhliny(h.fill(-500),n,n,12),0);
  const male=new Float32Array([0,5,-440, 2,12,-440, 0,8,-440]);
  assert.equal(opravTrhliny(male,3,3,17),0,'Nepoužijeme protější kraj rastru');
});

function vyrez(vzor) {
  const size=81,step=8;
  const d={size,step,heights:new Float32Array(size**2),cover:new Uint8Array(size**2),waterLevel:0,
    meta:{vectorTiles:2,vectorLoaded:2},trasy:[],domy:[]};
  for(let i=0;i<d.heights.length;i++) {
    const [y,vypln]=vzor(i%size-40,Math.floor(i/size)-40);
    d.heights[i]=y;d.cover[i]=vypln ? 80 : 30;
  }
  voda(d);
  return d;
}

test('Jedna odchylka na břehu velké řeky nezruší vodu v celém výřezu',()=>{
  const d=vyrez((x,z)=>[x===17 && !z ? -31 : x>0 ? 2 : 1,x<=0]);
  assert.equal(d.meta.nerovnostiBrehu,1);
  assert(!d.meta.spad);
  assert.equal(d.waterLevel,1);
  assert.equal(d.heights.filter(h=>h<0).length,41*d.size);
});

test('Vysoká nádrž a řeka se spádem mají vlastní úroveň, údolí se nezatopí',()=>{
  const d=vyrez((x,z)=>x>25 ? [211+Math.cos(z)*.6,z>2] : [x< -12 ? 32 : 101+z*.5,Math.abs(x)<=6]);
  assert(d.meta.spad);
  const h=povrch(d), sucho=h(-200,100);
  pripravSpad(d);
  const voda=hloubkaVody(d);
  const hladina=(x,z)=>h(x,z)+voda(x,z);
  assert.equal(h(-200,100),sucho);
  assert(voda(-200,100)<0 && voda(0,0)>0);
  assert.equal(hladina(264,64),hladina(232,144));
  assert(Math.abs(hladina(0,80)-106)<.02 && Math.abs(hladina(0,-80)-96)<.02);
  const {body,pole}=sitToku(d);
  assert(pole.length<6*80**2 && pole.length>0);
  for (const k of pole) {
    const [x,y,z]=body.subarray(k*3,k*3+3);
    assert(Math.abs(y-hladina(x,z))<.001);
  }
  const plavec=pohyb(d,[0,0],90,()=>{});
  assert(plavec.p.leti && !plavec.p.stoji);
  assert(Math.abs(plavec.p.y-hladina(0,0)-10)<.01);
  plavec.jetpack();
  for(let i=0;i<90;i++) plavec.krok(1/60,0,0,-1,false);
  assert(plavec.p.leti && plavec.p.vyska>=1.399);
  const lavka={p:[[-70,0],[70,0]],w:2.5,trida:'path',most:true};
  d.trasy=[lavka];
  pripravMosty(d.trasy,h,[],voda);
  // Nová scéna má vlastní index cest.
  const chodec=pohyb({...d},[-80,0],90,assert.fail);
  for(let i=0;i<3000;i++) chodec.krok(1/60,0,1,0,true);
  assert(chodec.p.x>77 && chodec.p.stoji && !chodec.p.leti);
});
