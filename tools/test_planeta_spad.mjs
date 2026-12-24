import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { voda, opravTrhliny, opravJehly } from '../assets/planeta/online.js';
import { pripravSpad, hloubkaVody, sitToku, naBreh } from '../assets/planeta/spad.js';
import { zaznamenejBreh } from '../assets/planeta/brehy.js';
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

test('Jehly z přehledu výškopisu zmizí, štíty, homole i strmé pobřeží zůstanou',()=>{
  const n=32, h=new Float32Array(n*n).fill(20);
  // Skutečná vada u Bora Bory, krok 73 metrů. Laguna kolem má nejvýš 35 metrů.
  [[13,18,18,-43,-133,82,120,-375,-622,-360,-58,76,33,32,30,28],
    [11,16,20,23,26,29,30,-370,-573,-345,-62,71,21,-21,29,27],
    [8,13,17,21,24,26,28,29,30,1149,203,-217,-54,81,27,26],
    [4,9,14,18,21,23,25,27,28,2850,663,-534,-144,190,25,24],
    [0,6,10,14,17,20,22,24,25,25,987,-603,-170,206,23,21],
    [-4,1,6,10,13,16,18,20,21,22,755,-329,-93,114,20,18],
    [-9,-3,1,5,9,12,14,16,17,18,18,18,18,17,16,15]].forEach((r,j)=>h.set(r,(j+10)*n+8));
  assert(opravJehly(h,n,n,73)>15);
  assert(Math.max(...h)<=120 && Math.min(...h)>-150,`${Math.min(...h)} až ${Math.max(...h)}`);
  // Osmitisícovka v hrubém kroku, homole v Riu a útes vysoký 140 metrů.
  for (const [krok,tvar] of [[496,r=>Math.max(4900,8611-1.7*r)],[70,r=>Math.max(3,396-2.3*Math.max(0,r-50))],[71,r=>r<40 ? 140 : 2]]) {
    const hora=h.map((_,k)=>tvar(Math.hypot(k%n-16,Math.floor(k/n)-16)*krok)), pred=hora.slice();
    assert.equal(opravJehly(hora,n,n,krok),0);
    assert.deepEqual(hora,pred);
  }
  // Na strmém pobřeží Réunionu se smí změnit jen chybný bod.
  const svah=h.map((_,k)=>420-120*(k%n-12)), pred=svah.slice();
  svah[16*n+16]=3249;
  assert.equal(opravJehly(svah,n,n,570),1);
  assert(Math.abs(svah[16*n+16]-pred[16*n+16])<130);
  svah[16*n+16]=pred[16*n+16];
  assert.deepEqual(svah,pred);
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

// Kde hladina protne terén, v metrech od skutečné čáry.
function odchylkyBrehu(sousede, obrys, vzdalenost) {
  const size=81, uzly=Array.from({length:size**2},(_,i)=>[8*(i%size-40),8*(Math.floor(i/size)-40)]), mokro=uzly.map(p=>vzdalenost(...p)<0);
  const d={size,step:8,heights:Float32Array.from(uzly,(p,i)=>mokro[i] ? 100 : 100+sousede(...p)),cover:Uint8Array.from(mokro,m=>m ? 80 : 30),meta:{spad:true}};
  if(obrys) zaznamenejBreh(d,[obrys],[-2000,-2000,2000,2000]);
  pripravSpad(d);
  const {size:n,heights:h,hloubky:v}=d, c=(n-1)/2, chyby=[];
  for(let k=n+1;k<n*(n-1);k++) if(v[k]>0) for(const s of [1,-1,n,-n,n-1,1-n]) {
    const j=k+s;
    if(v[j]>=0 || Math.abs(j%n-k%n)>1) continue;
    const t=v[k]/(v[k]-v[j]), bod=[k%n+(j%n-k%n)*t,Math.floor(k/n)+(Math.floor(j/n)-Math.floor(k/n))*t].map(a=>8*(a-c));
    chyby.push(vzdalenost(...bod));
  }
  return chyby.map(Math.abs).sort((a,b)=>a-b);
}

test('Břeh rybníka i řeky vede po mapované čáře, ne po uzlech sítě',()=>{
  const kruh=(x,z)=>Math.hypot(x-3,z-1)-37, obrysKruhu=Array.from({length:60},(_,i)=>[3+37*Math.cos(i*Math.PI/30),1+37*Math.sin(i*Math.PI/30)]);
  const smer=[.8,.6], reka=(x,z)=>Math.abs(x*smer[1]-z*smer[0]+1.5)-14, obrysReky=[[-1,-14],[1,-14],[1,14],[-1,14]].map(([a,b])=>[a*900*smer[0]+(b-1.5)*smer[1],a*900*smer[1]-(b-1.5)*smer[0]]);
  for(const [nazev,okoli] of [['rovina',()=>.02],['svah',(x,z)=>Math.max(.02,.3*Math.max(0,kruh(x,z)))]]) {
    const r=odchylkyBrehu(okoli,obrysKruhu,kruh);
    assert.ok(r[Math.floor(r.length*.9)]<1 && r.at(-1)<2.2,`${nazev} ${r[Math.floor(r.length*.9)]} ${r.at(-1)}`);
  }
  const r=odchylkyBrehu(()=>.02,obrysReky,reka);
  assert.ok(r[Math.floor(r.length*.9)]<1 && r.at(-1)<2.2,`řeka ${r[Math.floor(r.length*.9)]} ${r.at(-1)}`);
  // Bez vektorové mapy obrys aspoň nekopíruje schody uzlů.
  const z=odchylkyBrehu(()=>.02,null,reka);
  assert.ok(z[Math.floor(z.length*.9)]<3.1,`z družice ${z[Math.floor(z.length*.9)]}`);
});

test('Kmen stromu s korunou nad vodou stojí na nejbližším břehu', () => {
  const reka = x => 3 - Math.abs(x) * .5;
  assert.deepEqual(naBreh(reka, 9, 2), [9, 2]);
  const [x, z] = naBreh(reka, 4, 2);
  assert.ok(reka(x) <= .05 && Math.hypot(x - 4, z - 2) < 3.1, `${x}`);
  // Uprostřed široké řeky strom není a bez vody se nic neposouvá.
  assert.equal(naBreh(reka, 0, 0), undefined);
  assert.deepEqual(naBreh(undefined, 1, 2), [1, 2]);
});
