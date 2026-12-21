import test from 'node:test';
import assert from 'node:assert/strict';
import { pripravMosty, konstrukce } from '../assets/planeta/mosty.js';
import { predmosti } from '../assets/planeta/predmosti.js';
import { mostniPole } from '../assets/planeta/mostni-pole.js';
import { profily } from '../assets/planeta/profily.js';
import { povrch } from '../assets/planeta/prostor.js';
import { rozlisChodniky } from '../assets/planeta/chodniky.js';

const most=(a,b,z=0)=>({p:[[a,z],[b,z]],w:7,trida:'primary',most:true,vrstva:1});
const uzel=(t,i)=>t.niveleta[i];
const blizko=(a,b,m=.001)=>assert.ok(Math.abs(a-b)<m,a+' ≠ '+b);
function krajina(roads,h=()=>100) {
  const size=81,step=8;
  const heights=Float32Array.from({length:size**2},(_,i)=>h((i%size-40)*8,(Math.floor(i/size)-40)*8));
  return {roads,meta:{},heights,cover:Uint8Array.from(heights,h=>h>0?30:80),size,step};
}
function overSklon(t,limit) {
  for(let i=1;i<t.p.length;i++){
    const [x,z]=t.p[i],[u,v]=t.p[i-1];
    const d=Math.hypot(u-x,v-z);
    assert.ok(Math.abs(uzel(t,i)-uzel(t,i-1))<d*limit);
  }
}

test('Suché údolí pod 140m estakádou neprohne její střed o 25 metrů',()=>{
  const h=x=>70+30*Math.min(1,Math.max(0,(Math.abs(x)-35)/35));
  const t=most(-70,70);
  pripravMosty([t],h);
  for(const y of t.niveleta)blizko(y,100);
});

test('Spojí protisměrný ořez přes původní zaokrouhlovací hranici i nad hlubokým údolím',()=>{
  const h=x=>Math.abs(x)>219?300+x*.03:18;
  const a=most(-220,.24),b=most(220,.31), druha=most(-220,220,4);
  pripravMosty([b,druha,a],h);
  blizko(a.niveleta.at(-1),b.niveleta.at(-1));
  blizko(a.niveleta.at(-1),300,.1);
  blizko(a.niveleta[0],293.4);blizko(b.niveleta[0],306.6);
  overSklon(a,.031);overSklon(b,.031);
});

test('Mřížka nájezdů řeší i průjezd, nezdvihne křížící komunikaci nebo tunel',()=>{
  const cesta=(p)=>({trida:'primary',w:7,p});
  const t=most(-32,32), dolni=cesta([[0,-180],[0,180]]);
  const d=krajina([t,dolni,cesta([[-180,0],[-32,0]]),cesta([[180,0],[32,0]])]);
  predmosti(d);profily(d);
  const h=povrch(d);
  pripravMosty(d.roads,h);
  assert.equal(d.meta.najezdy,2);
  assert.ok(h(0,0)<100 && h(32,0)>101);
  blizko(h(180,0),100);blizko(h(0,-180),100);
  blizko(t.niveleta[0],h(-32,0));blizko(t.niveleta.at(-1),h(32,0));
  assert.ok(t.niveleta[Math.floor(t.p.length/2)]-h(0,0)-.48>4.5);
  overSklon(t,.082);
  const m=most(-32,32), druha=krajina([m,{...dolni,tunel:true},...d.roads.slice(2)]);
  predmosti(druha);profily(druha);pripravMosty(druha.roads,povrch(druha));
  assert.ok(!druha.meta.najezdy && !m.bezPodper);
  for(const y of m.niveleta)blizko(y,100);
});

test('Na suchu mají pilíře oporu. V průjezdném profilu silnice žádný nestojí',()=>{
  const t=most(-153,153), h=x=>Math.abs(x)>145?28:10;
  const dolni={p:[[0,-50],[0,50]],w:12,trida:'primary'};
  pripravMosty([t,dolni],h);
  let s=0,pilire=0;
  for(let i=1;i<t.p.length;i++) {
    const [x,z]=t.p[i-1],len=t.p[i][0]-x;
    konstrukce({x,z,dx:len,dz:0,len,i,delka:s,trasa:t,w:t.w},h,false,(x,y)=>{
      if(y>11)return;
      assert.ok(Math.abs(x)>6);
      pilire++;
    },c=>c);
    s+=len;
  }
  assert.ok(pilire>=4);
});

test('Deklarovaná podjezdná výška a pořadí vrstev určují překážku',()=>{
  const t=most(-152,152), b=most(-152,152);
  b.p=[[0,-152],[0,152]];b.vrstva=2;
  const niz={p:[[45,-54],[45,54]],w:7,trida:'service',prujezdnaVyska:5.72};
  pripravMosty([t,b,niz],()=>100);
  assert.ok(Math.max(...t.niveleta)>106.2);
  assert.ok(Math.max(...b.niveleta)>Math.max(...t.niveleta));
  overSklon(t,.082);overSklon(b,.082);
});

test('Dvě koleje s opačnou orientací zachovají řešenou výšku přes rokli',()=>{
  const trat=(a,b,z)=>({...most(a,b,z),trida:'rail',koleje:true,w:3.72});
  const a=trat(-160,160,0),b=trat(160,-160,4);
  const h=x=>Math.abs(x)>153?92+.011*x:55;
  pripravMosty([a,b],h);mostniPole([a,b],h);
  for(const [i,y] of a.niveleta.entries()) {
    blizko(y,b.niveleta.at(-1-i));
    assert.ok(y>90);
  }
  overSklon(a,.012);
});

test('Dvě vysoké vozovky nad dlouhým vodním polem sdílejí pylony, nízký most je nedostane',()=>{
  function pokus(h,pocet,sklon=0) {
    const more=x=>Math.abs(x)>600?h:-35;
    const t=most(-650,650,-6),u=most(650,-650,6);
    t.p.splice(1,0,[550,-6]);u.p.splice(1,0,[550,6]);
    t.p[2][1]+=sklon;u.p[0][1]+=sklon;
    const trasy=[t,u].slice(0,pocet);
    pripravMosty(trasy,more);
    const y=[...t.niveleta], kolik=mostniPole(trasy,more);
    assert.deepEqual(t.niveleta,y);
    let vrchol=0,podVodou=0;
    for(const trasa of trasy) {
      let delka=0;
      for(let i=1;i<trasa.p.length;i++){
        const [x,z]=trasa.p[i-1],dx=trasa.p[i][0]-x,dz=trasa.p[i][1]-z,len=Math.hypot(dx,dz);
        konstrukce({x,z,dx,dz,len,i,delka,trasa,w:trasa.w},more,false,(a,b,c)=>{
          assert.ok(Number.isFinite(a+b+c));
          vrchol=Math.max(vrchol,b);
          if(b<-10)podVodou++;
        },c=>c);
        delka+=len;
      }
    }
    return {vrchol,podVodou,kolik};
  }
  for(const zatacka of [0,34]){
    const vysoke=pokus(46,2,zatacka);
    assert.equal(vysoke.kolik,1);
    assert.ok(vysoke.vrchol>150 && vysoke.podVodou>0);
  }
  assert.equal(pokus(46,1).kolik,0);
  assert.equal(pokus(3,2).kolik,0);
});

test('Chodník končí na rozhraní obce a polí, značené strany a parkování mají přednost',()=>{
  const silnice={p:[[-240,0],[240,0]],w:8,trida:'primary'};
  const d=krajina([silnice]);
  d.buildings=[{p:[[-220,8],[-181,9],[-202,23]]}];
  rozlisChodniky(d);
  assert.ok(silnice.p.length>2 && silnice.p.length<7);
  assert.ok(!silnice.kraje[1]);
  assert.deepEqual(silnice.kraje[silnice.p.length-1],[0,0]);
  for(const vlastnost of [{chodnikZMapy:[1,0]},{parkovani:[1,0]}]){
    const t={...vlastnost,p:[[-235,160],[235,160]],w:8,trida:'primary'};
    d.roads=[t];rozlisChodniky(d);
    assert.deepEqual(t.kraje[1],[1.53,0]);
  }
});

test('Pár mapovaných příčných pylonů nahradí odhad. Okolní stavby a osamělá věž zůstanou',()=>{
  const more=x=>Math.abs(x)>605?46:-35;
  const a=most(-650,650,6),b=most(650,-650,-6);
  const opora=x=>({p:[[x-5,-16],[x+5,-16],[x+5,16],[x-5,16]],h:172,omitka:0xb74427});
  const prvni=opora(-288),druha={...opora(318),typ:'service'};
  const sousedni={...opora(-287),typ:'apartments',levels:26},mimo=opora(0);
  mimo.p=mimo.p.map(([x,z])=>[x,z+64]);
  const sloupy=[prvni,druha,sousedni,mimo];
  pripravMosty([a,b],more);
  assert.equal(mostniPole([a,b],more,[prvni,sousedni,mimo]),0);
  assert.ok(!prvni.nosnikMostu && !sousedni.nosnikMostu);
  assert.equal(mostniPole([a,b],more,sloupy),1);
  assert.ok(prvni.nosnikMostu && druha.nosnikMostu);
  assert.ok(!sousedni.nosnikMostu && !mimo.nosnikMostu);
  const pylony=[0,0];
  for(const trasa of [a,b]) {
    let delka=0;
    for(let i=1;i<trasa.p.length;i++){
      const [x,z]=trasa.p[i-1],dx=trasa.p[i][0]-x,len=Math.abs(dx);
      konstrukce({x,z,dx,dz:0,len,i,delka,trasa,w:trasa.w},more,true,(a,b,c,barva)=>{
        if(barva!==0xb74427)return;
        if(Math.abs(c)<6)assert.ok(b<46||b>75);
        if(b>168)for(const [i,s] of [-288,318].entries())if(Math.abs(a-s)<5)pylony[i]++;
      },c=>c);
      delka+=len;
    }
  }
  assert.ok(pylony.every(n=>n>20));
});
