import test from 'node:test';
import assert from 'node:assert/strict';
import generator from './test_planeta_globus.cjs';
import kontrola from './kontrola_planety.cjs';

const {zmer,souhrn}=kontrola;
const {vyber}=generator;

test('Plán je předem určený seedem a pokrývá obě velikosti sídel i náročné terény',async()=>{
  const plan=await vyber('overeni');
  assert.deepEqual(plan,await vyber('overeni'));
  assert.notDeepEqual(plan,await vyber('dalsi'));
  assert.equal(plan.length,24);
  assert.equal(new Set(plan.map(p=>p.kontinent)).size,6);
  assert.equal(new Set(plan.map(p=>p.bod.join(','))).size,24);
  for(const k of new Set(plan.map(p=>p.kontinent))) {
    const vrstvy=plan.filter(p=>p.kontinent===k).map(p=>p.vrstva);
    assert.equal(vrstvy.length,4);
    for(const v of ['velke','mensi','sous']) assert.ok(vrstvy.includes(v));
  }
  for(const v of ['reka','hory']) assert.equal(plan.filter(p=>p.vrstva===v).length,3);
  for(const p of plan) {
    assert.notEqual(p.statMesta,'CZE');
    assert.notEqual(p.statAtlas,'CZE');
    assert.ok(Math.abs(p.bod[0])<=180 && Math.abs(p.bod[1])<=75);
    assert.equal(plan[p.index],p);
  }
});

const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
function svet(f) {
  const size=201,step=1;
  return {origin:[14,30],size,step,waterLevel:10,meta:{terrainZoom:13,vectorTiles:5,vectorLoaded:5},
    heights:Array.from({length:size*size},(_,i)=>f(i%size-100,Math.floor(i/size)-100)),
    domy:[],trasy:[]};
}
function budova(x,zdroj,navic={}) {
  return {p:box(x,0,6),vyska:12,hreben:1.5,min:1,y:13,zdroj,...navic};
}
test('Rozlišuje údaje o výšce, model, neznámý původ a průchozí části',async()=>{
  const d=svet(x=>x<=0?-1:2);
  d.domy=[budova(-30,'vyska',{vyskaOSM:14}),budova(-10,'model',{podchod:true}),
    budova(20,'patra'),budova(40,'odhad',{vyska:170}),budova(60,'jiny'),budova(110,'odhad')];
  const m=await zmer(d);
  assert.equal(m.stavby.celkem,5);
  assert.equal(m.stavby.primoPct,20);
  assert.equal(m.stavby.odvozenoPct,20);
  assert.equal(m.stavby.odhadPct,40);
  assert.equal(m.stavby.neznamePct,20);
  assert.equal(m.stavby.testVody,4);
  assert.equal(m.varovani.stavbaNaVodePct,1);
  assert.equal(m.priklady.stavbaNaVodePct[0].index,0);
  assert.equal(m.varovani.vysokaStavbaM,1);
  assert.equal(m.relief.minM,9);
  assert.equal(m.relief.maxM,12);
});
test('Voda na nádvoří se nezapočte mezi body v půdorysu',async()=>{
  const d=svet((x,z)=>Math.max(Math.abs(x),Math.abs(z))<38?-2:1);
  d.domy=[budova(0,'okoli',{p:box(0,0,50),diry:[box(0,0,38)]})];
  const m=await zmer(d);
  assert.equal(m.stavby.testVody,1);
  assert.equal(m.varovani.stavbaNaVodePct,undefined);
});
test('Místní hladina řeky se spádem rozpozná ponoření i při kladných výškách',async()=>{
  const d=svet(x=>x+200);
  d.meta.spad=true;
  await assert.rejects(zmer(d),/hloubek/);
  d.hloubky=d.heights.map(y=>y<200?1:-1);
  d.domy=[budova(-30,'model'),budova(20,'odhad')];
  d.trasy=[{p:[[-80,0],[-64,0]],trida:'minor'},{p:[[10,0],[26,0]],trida:'primary'}];
  const m=await zmer(d);
  assert.equal(m.relief.voda,100*d.size);
  assert.equal(m.relief.hladinaM,null);
  assert.equal(m.relief.referencniM,d.waterLevel);
  assert.equal(m.varovani.stavbaNaVodePct,1);
  assert.equal(m.varovani.silniceVeVode,1);
  assert.equal(m.silnice.naSousi,1);
  assert.equal(m.varovani.silniceSklonPct,1);
  assert.equal(m.silnice.maxSklonPct,100);
});
test('Sklon a voda se posuzují po délce vozovky, pouze mimo pěšiny a mosty',async()=>{
  const d=svet(x=>x<0?-1:1+x*.5);
  const a={p:[[-80,0],[-74,0],[-64,0]],trida:'minor'};
  d.trasy=[a,{...a,most:true},{...a,trida:'path'},{...a,niveleta:[2,2,2]},
    {...a,p:[[5,0],[12,0],[37,0]]}];
  const m=await zmer(d);
  assert.equal(m.silnice.useky16m,3);
  assert.equal(m.silnice.naSousi,2);
  assert.equal(m.varovani.silniceVeVode,1);
  assert.equal(m.varovani.silniceSklonPct,2);
  assert.equal(m.silnice.maxSklonPct,50);
  assert.equal(m.stavby.primoPct,null);
});
test('Dominantní shluk, neplatná čísla a extrémní skoky dostanou souřadnice',async()=>{
  const d=svet((x,z)=>x===0 && z===0?300:2);
  d.heights[0]=null;
  d.domy=Array.from({length:75},(_,i)=>budova(i+1,'odhad'));
  d.domy[0].vyska=null;
  const m=await zmer(d);
  assert.equal(m.varovani.uzelNeplatny,1);
  assert.equal(m.varovani.neplatnaVyska,1);
  assert.equal(m.varovani.husteNaHa,1);
  assert.equal(m.varovani.srazPct,4);
  assert.equal(m.priklady.srazPct.length,3);
  assert.equal(m.priklady.srazPct[0].bod.length,2);
});
test('Souhrn ponechá neúspěchy, chybějící údaje a neúplné dlaždice',async()=>{
  const d=svet(()=>1);
  d.meta={zaloha:true,vectorTiles:0,vectorLoaded:0};
  const zaloha=await zmer(d);
  d.meta={terrainZoom:13,vectorTiles:6,vectorLoaded:2,limited:true};
  const cast=await zmer(d);
  const {celkem:s}=souhrn([{mereni:zaloha},{mereni:cast},{chyby:['timeout']}]);
  assert.equal(s.vybrano,3);
  assert.equal(s.zmereno,2);
  assert.equal(s.sChybou,1);
  assert.equal(s.dem.náhradní,1);
  assert.equal(s.vektory.část,1);
  assert.equal(s.omezene,1);
  assert.equal(s.stavby.primoPct,null);
});
