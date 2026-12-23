import test from 'node:test';
import assert from 'node:assert/strict';
import { rozvrh, rozbor, spojRozvrhy, prekryti, podilZelene } from '../assets/planeta/okenni-rytmus.js';
import { smerSlunce, sezona, rozlisPocasi } from '../assets/planeta/obdobi.js';
import { prechod, obruba } from '../assets/planeta/krizovatka.js';
import { povrchCesty, nejblizsiUlice } from '../assets/planeta/meritko.js';
import { N, obrysOkoli } from '../assets/planeta/horizont.js';
import { trsPodrostu } from '../assets/planeta/podrost.js';
import { zahon } from '../assets/planeta/osev.js';

const priblizne=(a,b,t=.00001)=>assert.ok(Math.abs(a-b)<t,a+' ≠ '+b);

// Dvě nezávislé perspektivní projekce téže fyzické stěny. Kamery se liší
// polohou, vzdáleností i azimutem. Bez využití inverzní projekce hry.
function pohled(x,z,smer) {
  const sirka=512, vyska=320, detail=new Uint8ClampedArray(4*sirka*vyska);
  for(let u=0;u<sirka;u++) for(let v=0;v<vyska;v++) {
    const t=(u+.5-sirka/2)/256;
    const vzd=(14+z)/(Math.cos(smer)-t*Math.sin(smer));
    const a=14+x+vzd*(Math.sin(smer)+t*Math.cos(smer));
    const h=1.6+(vyska/2-v-.5)*vzd/256;
    const okno=a%3.2>.87 && a%3.2<2.33 && h%3.2>.85 && h%3.2<2.65;
    detail.set(okno ? [52,65,84,255] : [207,198,181,255],4*(u+sirka*v));
  }
  return {x,z,smer,sirka,vyska,detail,zaber:Math.PI/2,pomer:vyska/sirka,odchylka:2};
}
test('Vztah dvojice perspektivních snímků k hraně domu a rozteči oken v metrech',()=>{
  const b={p:[[-14,-14],[14,-14],[14,-22],[-14,-22]],levels:4};
  const hrana={od:5,doM:23,hrana:0};
  const a=rozbor(pohled(-3,0,.165),b,hrana), c=rozbor(pohled(3.2,2,-.12),b,hrana);
  const odhad=spojRozvrhy([a]);
  assert.equal(odhad.presne,false);
  assert.equal(odhad.osy,undefined);
  const m=spojRozvrhy([a,c]);
  assert.equal(m.presne,true);
  assert.equal(m.sklo,0x344154);
  priblizne(m.roztec,3.2,.11);
  priblizne(m.sirka,1.46/3.2,.075);
  assert(m.osy.length>=5);
  for(const x of m.osy) priblizne(x%3.2,1.6,.18);
  for(const rozdil of [{x:-3,z:0},{chyba:9},{roztec:0},{hrana:2},{osa:c.osa+1.1},{doM:8}]) {
    assert.equal(prekryti(a,{...c,...rozdil}),undefined);
  }
  assert.equal(rozvrh(new Uint8Array(1600).fill(119),80,20),undefined);
  const zelen=pohled(0,0,0);
  assert.equal(podilZelene(zelen),0);
  for(let i=0;i<zelen.detail.length;i+=4) zelen.detail.set([29,156,73],i);
  assert.equal(podilZelene(zelen),1);
  assert.equal(rozbor(zelen,b,hrana),undefined);
});
test('Na jižní polokouli je obrácené roční období, tropy v lednu neopadají',()=>{
  assert.equal(sezona(50,'ted',11).zima,1);
  assert.equal(sezona(-50,'ted',11).leto,1);
  assert.equal(sezona(-50,'ted',5).zima,1);
  assert.equal(sezona(9,'zima',0,'tropy').zima,0);
  const stav={rok:sezona(49,'leto',0),uhel:Math.PI/2};
  smerSlunce(stav,49);
  const vysoko=stav.slunceY;
  stav.rok=sezona(49,'zima',0);
  smerSlunce(stav,49);
  assert(vysoko>stav.slunceY+.5);
  priblizne(Math.hypot(stav.slunceX,stav.slunceY,stav.slunceZ),1);
});
test('Převod počasí a směru větru nepoužije neplatné údaje',()=>{
  const c={temperature_2m:2,wind_direction_10m:300,wind_speed_10m:12.2,cloud_cover:66};
  for(const [kod,pocasi] of [[0,'jasno'],[2,'oblacno'],[45,'mlha'],[63,'dest'],[85,'snih']]){
    assert.deepEqual(rozlisPocasi({...c,weather_code:kod}),{teplota:2,smer:300,vitr:12.2,pocasi,obloha:.66,sneh:undefined});
  }
  // Výška sněhu je navíc. Chybějící nebo nesmyslná hodnota nezahodí zbytek počasí.
  for(const [mereno,sneh] of [[.07,.07],[0,0],[61,5],[-.1,undefined],[null,undefined],['x',undefined]])
    assert.equal(rozlisPocasi({...c,weather_code:0,snow_depth:mereno}).sneh,sneh);
  assert.equal(rozlisPocasi(c),undefined);
  assert.equal(rozlisPocasi({...c,weather_code:71,wind_speed_10m:null}),undefined);
});
test('Přechod a sjezd z chodníku platí ve fyzice stejně jako při vykreslení',()=>{
  const u={x:0,z:0,dx:38,dz:0,len:38,w:6}, v={x:0,z:-14,dx:0,dz:33,len:33,w:8};
  assert.equal(prechod(u,[u,v],true),undefined);
  assert.equal(prechod({...u,most:true},[v]),undefined);
  const t=prechod(u,[u,v],false);
  priblizne(t,7.1);
  const cesta={p:[[0,0],[38,0]],w:6,zebry:{1:[t]}};
  const h=povrchCesty({trasy:[cesta]});
  priblizne(h(t,0),.048);
  for(const d of [0,.5,1.76,2.4,3.5]) priblizne(h(t+d,-3.6),obruba(t+d,t,.17));
  priblizne(h(14,3.6),.17);
  priblizne(povrchCesty({trasy:[{...cesta,povrch:'unpaved'}]})(14,3.6),0);
});
test('Přesun na chodník míjí domy, vodu, dálnice i vysoké náspy a ponechá původní pozici',()=>{
  const data={size:3,step:60,heights:new Float32Array(9).fill(3),trasy:[{p:[[-50,0],[50,0]],w:6}]};
  const p={x:0,z:10,y:15,smer:Math.PI/2};
  const f={p,zem:(x,z)=>z>0 ? 15 : 3.17,strop:()=>Infinity};
  const cil=nejblizsiUlice(data,f);
  priblizne(cil.z,-3.92); priblizne(cil.smer,Math.PI/2);
  assert.equal(p.y,15);
  data.trasy[0].trida='motorway';
  assert.equal(nejblizsiUlice(data,f),undefined);
  delete data.trasy[0].trida;
  assert.equal(nejblizsiUlice(data,{...f,strop:()=>4}),undefined);
  data.heights.fill(0);
  assert.equal(nejblizsiUlice(data,f),undefined);
});
test('V mapě stínů se zachová výška střech, rozdíl vůči terénu i kužel lampy',()=>{
  const {body,zaklad}=obrysOkoli(()=>-7.5,(x,z)=>Math.abs(x)+Math.abs(z)<2?9.25:-Infinity,[[0,0],[5000,5000]]);
  const i=4*((N*N-1)/2);
  priblizne(zaklad+(body[i]*256+body[i+1])/8,9.25);
  priblizne(body[i+2]/4,16.75);
  assert.equal(body[i+3],255);
  assert(body[i+7]>body[i+11]);
  assert.equal(body[i+27],0);
});
test('Plodiny drží řádky v terénu a trsy včetně kořenů mají konečnou geometrii',()=>{
  for(const tropy of [true,false]){
    for(const x of [-889,-19.2,0,891.6]){
      const a=zahon(x,-42,tropy), b=zahon(x,-42,tropy);
      assert.deepEqual(a,b);
      assert(Math.hypot(a.x-x,a.z+42)<.36);
      if(tropy) assert(a.druh<2);
    }
    for(let i=0;i<8;i++){
      const g=trsPodrostu(i,tropy);
      assert(g.attributes.position.count>0);
      for(const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite));
      g.dispose();
    }
  }
});
