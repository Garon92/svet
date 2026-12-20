// node --test tools/test_planeta_teren.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terenMesta } from '../assets/planeta/podklad-mesta.js';
import { oblastNED, podrobnosti, zpresniTeren } from '../assets/planeta/podrobnosti.js';
import { povrch } from '../assets/planeta/prostor.js';

const staty=JSON.parse(readFileSync(new URL('../data/staty_hruby.json',import.meta.url)));
const ny=[-73.98513,40.75803], sf=[-122.4141,37.793];

test('Volba terénu NED zahrne Manhattan, pobřeží Brooklynu, San Francisco a ostrovy',()=>{
  for (const p of [ny,[-74.0112,40.7062],[-73.9897,40.6933],sf,[-157.8,21.3],[-66.1,18.3]]) {
    assert.equal(oblastNED(p,staty),true,p.join(', '));
  }
  for (const p of [[-79.38,43.65],[-123.12,49.29],[-100.3,25.7],[-99.15,19.4],[14.4,50.09],[103.85,1.29]]) {
    assert.equal(oblastNED(p,staty),false,p.join(', '));
  }
  assert.equal(oblastNED(ny,null),true);
  assert.equal(oblastNED(sf,null),true);
});

test('V USA zůstane již načtený reliéf Mapzen i při chybě všech doplňků, GEM se nestahuje',async t=>{
  const adresy=[];
  t.mock.method(globalThis,'fetch',async url=>{
    adresy.push(String(url));
    return new Response('nedostupné',{status:503});
  });
  const a=await podrobnosti(ny);
  assert(a.usgs3dep);
  const d=vyrez((x,z)=>15+x*.01);
  const h=d.heights.slice();
  zpresniTeren(d,a);
  assert(d.meta.usgs3dep && !d.meta.gem15 && !d.meta.dmr5g);
  assert.deepEqual(d.heights,h);
  assert(!adresy.some(u=>u.includes('gem-15') || u.includes('prd-tnm')));
});

const silnice={w:9,p:[[-320,0],[320,0]]};
function vyrez(vyska,roads=[silnice]) {
  const size=97,step=8,c=(size-1)/2;
  const heights=Float32Array.from({length:size*size},(_,i)=>vyska((i%size-c)*step,(Math.floor(i/size)-c)*step));
  return {size,step,heights,roads,buildings:[{p:[[0,16],[22,16],[22,35],[0,35]]}],
    cover:new Uint8Array(heights.length).fill(50),meta:{}};
}

test('Výškový zlom od střechy uprostřed ulice zmizí a dlouhé stoupání zůstane',()=>{
  const zem=x=>180+x*.17;
  const d=vyrez((x,z)=>zem(x)+(Math.abs(x)<53&&Math.abs(z)<67?48:0));
  const h=povrch(d);
  assert(h(0,0)>225);
  terenMesta(d);
  assert(Math.abs(h(0,0)-180)<3);
  assert(Math.abs((h(200,0)-h(-200,0))/400-.17)<.005);
  for (let x=-120;x<=120;x+=8) assert(Math.abs(h(x+8,0)-h(x,0))<2.6);
});

test('Přirozený oblý kopec zůstane. Korekce příčného sklonu nemění směr stoupání.',()=>{
  const kopec=vyrez((x,z)=>25+74*Math.exp(-(x*x+z*z)/(220*220)));
  terenMesta(kopec);
  assert(povrch(kopec)(0,0)>95);
  for (const usgs3dep of [true,false]) {
    const d=vyrez((x,z)=>200+x*.18+z*.16);
    d.meta.usgs3dep=usgs3dep;
    terenMesta(d);
    const h=povrch(d);
    assert(Math.abs(h(0,0)-200)<.01);
    assert(Math.abs((h(160,0)-h(-160,0))/320-.18)<.001);
    assert(Math.abs(h(0,4)-h(0,-4))<.8);
    assert(Math.abs(h(0,80)-h(0,72)-1.28)<.01);
  }
});

test('Na mostě, v tunelu ani pod kolejemi nevyrovnáváme terén podle osy ulice',()=>{
  for (const k of ['most','tunel','koleje']) {
    const d=vyrez((x,z)=>100+.12*z,[{...silnice,[k]:true}]);
    terenMesta(d);
    const h=povrch(d);
    assert(Math.abs(h(0,4)-h(0,-4)-.96)<.01);
  }
});

test('Voda a břeh si uchovají polohu, DMR a záloha i všechny původní vzorky',()=>{
  const teren=(x,z)=>x<0 ? -10 : (x>30 && x<80 && Math.abs(z)<20 ? 45 : .44);
  const d=vyrez(teren);
  const puvodni=d.heights.slice();
  terenMesta(d);
  for(let i=0;i<puvodni.length;i++) {
    if(puvodni[i]<=0) assert.equal(d.heights[i],puvodni[i]);
    else assert(d.heights[i]>0);
  }
  for (const k of ['zaloha','dmr5g']) {
    const u=vyrez(teren);
    u.meta[k]=true;
    terenMesta(u);
    assert.deepEqual(u.heights,puvodni);
  }
});
