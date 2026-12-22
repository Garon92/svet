// Nezávislé na síti. Souřadnice i výšky jsou v metrech.
import test from 'node:test';
import assert from 'node:assert/strict';
import { voda } from '../assets/planeta/online.js';
import { pripravSpad, hloubkaVody } from '../assets/planeta/spad.js';
import { terenMesta } from '../assets/planeta/podklad-mesta.js';
import { pripravPobrezi, upravPlaze } from '../assets/planeta/prirodni-breh.js';
import { orezNabrezi, zaznamenejBreh, upravBreh } from '../assets/planeta/brehy.js';
import { pristavniRampy, vyskaMola } from '../assets/planeta/nalodeni.js';
import { profily } from '../assets/planeta/profily.js';
import { predmosti } from '../assets/planeta/predmosti.js';
import { pripravMosty } from '../assets/planeta/mosty.js';
import { povrch } from '../assets/planeta/prostor.js';
import { povrchCesty } from '../assets/planeta/meritko.js';
import { obrys } from '../assets/planeta/arealy-data.js';
import { BYDLENI } from '../assets/planeta/puda.js';
import { pripravSport, srovnejHriste, misto } from '../assets/planeta/sport.js';
import { rozmisteni, vykresliArealy } from '../assets/planeta/arealy.js';
import { povrchArealu, rozlisChodniky } from '../assets/planeta/chodniky.js';

const size=81,step=8;
const index=(x,z)=>size*(40+z/step)+40+x/step;
const blizko=(x,y,t=.001)=>assert.ok(Math.abs(x-y)<t,x+' ≠ '+y+', tolerance '+t);
const sit=(T,f)=>T.from({length:size**2},(_,i)=>f((i%size-40)*step,(Math.floor(i/size)-40)*step));
function krajina(h,kod=()=>30) {
  return {size,step,heights:sit(Float32Array,h),cover:sit(Uint8Array,kod),waterLevel:0,
    meta:{vectorTiles:4,vectorLoaded:4},roads:[],buildings:[],hriste:[],parkoviste:[],pristavy:[],
    tribuny:[],stani:[],trasy:[],hranicePozemku:[]};
}

test('Silnice na horském hřebeni není velká střecha, otevřené sedlo nezmizí',()=>{
  const d=krajina((x,z)=>520+.22*x+97*Math.exp(-((z/41)**2)));
  d.roads=[{p:[[-270,0],[270,0]],w:7}];
  d.buildings=[{p:[[200,208],[213,208],[212,216],[200,216]]}];
  terenMesta(d);
  const h=povrch(d);
  assert.ok(h(0,0)>610);
  blizko(h(136,0)-h(-136,0),272*.22,.15);
  blizko(h(0,248),520);
});

test('Serpentiny zachovají stoupání, přitom se v příčném směru oddělí obě větve',()=>{
  const d=krajina((x,z)=>180+.42*z+.10*x);
  d.roads=[{p:[[-220,-22],[54,-22],[80,-16],[86,0],[80,16],[54,22],[-220,22]],w:7.5}];
  profily(d);
  const h=povrch(d);
  for(const z of [-22,22]){
    blizko(h(0,z)-h(-160,z),16,.22);
    for(let x=-160;x<=0;x+=3)blizko(h(x,z-2),h(x,z+2),.15);
  }
  blizko(h(-100,22)-h(-100,-22),44*.42,.55);
  blizko(h(-100,120),180-10+.42*120,.001);
  assert.ok(d.heights.every(Number.isFinite));
});

test('Pěší stezka ve výpravě bez online metadat, tunel a schody',()=>{
  const d=krajina((x,z)=>208+.47*z-.136*x);
  delete d.meta;
  d.roads=[{p:[[-160,3],[160,3]],w:1.75,trida:'path'},
    {p:[[-160,-136],[160,-136]],w:9,tunel:true},
    {p:[[-160,136],[160,136]],w:2,podtrida:'steps'}];
  profily(d);
  const h=povrch(d);
  blizko(h(100,3)-h(0,3),-13.6,.19);
  blizko(h(0,4),h(0,2),.15);
  for(const z of [-136,136])blizko(h(0,z+1)-h(0,z-1),.94);
});

test('Série prudkých propadů pod útesem se zmenší a ustálené šikmé nivelety zůstanou',()=>{
  const t={p:[[-292,0],[292,0]],w:8.5,trida:'primary'};
  const d=krajina((x,z)=>124+.054*x+.12*z-49*Math.exp(-((x/45)**2)));
  d.roads=[t];
  profily(d);
  const h=povrch(d);
  assert.ok(h(0,0)>101);
  for(let x=-131;x<=131;x+=4)assert.ok(Math.abs(h(x,0)-h(x+4,0))<1.3);
  const stoupani=krajina((x,z)=>154+.26*x+.11*z);
  stoupani.roads=[t];
  profily(stoupani);
  const cesta=povrch(stoupani);
  for(let x=-208;x<=208;x+=8)blizko(cesta(x,0),154+.26*x,.06);
});

test('Horský tok vlévající se do moře si ponechá spád i pod značkou obecné vodní plochy',()=>{
  const d=krajina((x,z)=>x< -220?-.5:.14*(x+224)+Math.max(0,Math.abs(z)-16)*.22,
    (x,z)=>x< -220?81:Math.abs(z)<=16?82:30);
  voda(d);
  assert.equal(d.meta.spad,true);
  pripravSpad(d);
  const h=povrch(d),v=hloubkaVody(d),hladina=x=>h(x,0)+v(x,0);
  blizko(hladina(-280),0);
  blizko(hladina(200),.14*424,.55);
  assert.ok(v(200,24)<0 && v(200,0)>0);
  for(let x=-208;x<280;x+=8)assert.ok(hladina(x)<hladina(x+8));
});

test('Písek, skála a suchý týl pobřeží dostanou různý profil, i vedle cesty',()=>{
  const d=krajina((x,z)=>x<0?-.75:z<-40?4+.06*x+2*Math.cos(.38*z):9+.55*x,x=>x<0?80:30);
  d.druhBrehu=sit(Uint8Array,(x,z)=>x<64?(z<-40?1:z>40?3:0):0);
  d.roads=[{p:[[32,-220],[32,-64]],w:2,trida:'path'}];
  const profil={};
  pripravPobrezi(d,profil);
  upravPlaze(d);
  profily(d);
  const h=povrch(d);
  assert.equal(profil.pobrezi,true);
  assert.equal(d.cover[index(8,-80)],101);
  assert.equal(d.cover[index(8,80)],60);
  assert.equal(d.cover[index(168,-80)],30);
  blizko(h(24,80),9+.55*24);
  blizko(h(-8,80),-.75);
  for(let z=-176;z<-72;z+=8) {
    assert.ok(h(0,z)>0 && h(0,z)<.71);
    for(let x=0;x<48;x+=8)assert.ok(h(x+8,z)>h(x,z) && h(x+8,z)-h(x,z)<.9);
  }
  // Strmější kraj solné nebo bahnité pláně není skalní útes, louka vedle ano.
  const slanisko=krajina((x,z)=>x<0?-.75:4+.5*x,(x,z)=>x<0?80:z<0?103:30);
  slanisko.roads=[];
  pripravPobrezi(slanisko,{});
  assert.equal(slanisko.cover[index(40,-80)],103);
  assert.equal(slanisko.cover[index(40,80)],60);
  const jezero=krajina(x=>x<0?-2:4,x=>x<0?80:30);
  jezero.waterLevel=475;
  pripravPobrezi(jezero,{});
  assert.equal(jezero.pasBrehu,undefined);
});

test('Čelo lávky dosedne na pokračující chodník, nespojí se s příčnou trasou',()=>{
  const d=krajina((x,z)=>Math.abs(x)<20?-.7:6+.14*z+.03*x,
    x=>Math.abs(x)<20?80:30);
  const most={p:[[-40,0],[30,0]],most:true,w:2.5,trida:'path'};
  d.trasy=d.roads=[most,{p:[[32,0],[168,0]],trida:'path',w:2.5},
    {p:[[-40,1.3],[-40,64]],trida:'path',w:2},
    {p:[[-41,0],[-132,0]],trida:'minor',w:6}];
  predmosti(d);
  assert.deepEqual(most.doseda,[false,true]);
  assert.deepEqual(most.p.at(-1),[32,0]);
  assert.deepEqual(most.p[0],[-40,0]);
  profily(d);
  const h=povrch(d);
  pripravMosty(d.roads,h);
  blizko(most.niveleta.at(-1),h(32,0));
  const cesta=povrchCesty(d);
  blizko(cesta.most(32,0),h(32,0)+cesta(32,0));
  assert.ok(cesta.most(0,0)>h(0,0)+2);
});

test('Úzký přístavní pás je zpevněný. Asfalt končí u hrany, nespadá po stěně',()=>{
  const d=krajina(x=>x<0?-.6:4,x=>x<0?80:x===0?0:50);
  zaznamenejBreh(d,[[[-4,-320],[-4,320]]],[]);
  pripravPobrezi(d,{});
  assert.equal(d.cover[index(0,0)],50);
  upravBreh(d,d.cover);
  const h=povrch(d);
  blizko(h(-3.8,0),4,.05);
  assert.ok(h(-4.2,0)<0);
  const cast=[[-7,0,1,1,.05],[0,0,2,2,.05],[-7,5,3,3,.05]];
  const usek=orezNabrezi(d)(cast);
  assert.equal(usek.length,3);
  for(const [x,z,u,v] of usek){
    assert.ok(x>=-4 && u>=1 && u<=3 && u===v);
    blizko(h(x,z),4,.05);
  }
});

test('Trajekt rozpozná skutečný spoj s cestou a vytvoří sjízdný nájezd nad moře',()=>{
  const d=krajina(x=>x<0?-.6:5.4,x=>x<0?80:50);
  d.roads=[{p:[[-8,0],[12,0]],w:3.5,trida:'service'}];
  d.pristavy=[{typ:'linka',p:[[-8,0],[-260,70]]}];
  zaznamenejBreh(d,[[[-4,-320],[-4,320]]],[]);
  pripravPobrezi(d,{});
  upravBreh(d,d.cover);
  profily(d);
  const pred=d.heights.slice();
  for(const pristavy of [[],[{typ:'linka',p:[[-8,20],[-200,0]]}],
    [...d.pristavy,{typ:'molo',p:[[-16,0],[6,0]]}]]) {
    const kopie={...d,pristavy};
    pristavniRampy(kopie);
    assert.equal(kopie.rampy,undefined);
    assert.deepEqual(kopie.heights,pred);
  }
  pristavniRampy(d);
  assert.equal(d.rampy.length,1);
  const m=d.rampy[0],h=povrch(d),areal=povrchArealu({mola:[m]});
  assert.ok(m.sklon>.04 && m.sklon<=.15);
  assert.ok(areal(-8,0)>.5 && h(-8,0)<0);
  for(let x=-8;x<=4;x+=.5) {
    blizko(areal(x,0),vyskaMola(m,x,0));
    assert.ok(Math.abs(areal(x,0)-areal(x+.5,0))<.08);
  }
  const [x,z]=m.p[2];
  blizko(vyskaMola(m,x,z),h(x,0)+.048,.025);
  blizko(h(128,0),5.4);
});

test('Mimoměstská krajnice, doložené chodníky, osídlení a příjezd na most',()=>{
  const d=krajina(()=>10);
  const usek=(z,navic)=>({p:[[-20,z],[20,z]],w:7,trida:'secondary',...navic});
  const mimo=usek(-240),dolozene=usek(-160,{chodnikZMapy:[1,-1]});
  const park=usek(-80,{parkovani:[0,1]}),obec=usek(0),prijezd=usek(208);
  d.uziti=sit(Uint8Array,(x,z)=>x>0 && Math.abs(z)<24?BYDLENI:0);
  d.trasy=d.roads=[mimo,dolozene,park,obec,prijezd,{p:[[20,208],[90,208]],w:7,most:true}];
  rozlisChodniky(d);
  assert.deepEqual(mimo.kraje[1],[0,0]);
  assert.deepEqual(dolozene.kraje[1],[1.53,0]);
  assert.deepEqual(park.kraje[1],[0,1.53]);
  assert.equal(obec.kraje,undefined);
  assert.equal(prijezd.kraje,undefined);
  const cesta=povrchCesty(d);
  blizko(cesta(0,-244),0);
  blizko(cesta(0,-164),.17);
  blizko(cesta(0,4),.17);
});

test('Pootočené kurty na sklonu 24 % mají ploché rohy i pochozí vyšší terasu',()=>{
  const a=.43,dx=Math.cos(a),dz=Math.sin(a);
  const d=krajina((x,z)=>100+.24*(z*dx-x*dz));
  for(const v of [-10,10]) {
    const stred={x:-v*dz,z:v*dx,dx,dz};
    const p=[[-17,-8],[17,-8],[17,8],[-17,8]].map(([u,v])=>misto(stred,u,v));
    d.hriste.push(obrys('pitch',[p],{sport:'tennis'}));
  }
  pripravSport(d);
  srovnejHriste(d);
  const teren=povrch(d);
  const vysky=d.hriste.map(b=>{
    const v=b.terasa??teren(b.osa.x,b.osa.z);
    for(const bod of b.p) blizko(b.terasa??teren(...bod),v,.02);
    return v;
  });
  assert.ok(vysky[1]>vysky[0]+3);
  assert.ok(Number.isFinite(d.hriste[1].terasa));
  const dil={arealy:[],stani:[],oploceni:[],mista:[]};
  const ctx={teren,voda:()=>0,strecha:()=>-Infinity,uCesty:()=>false,okoli:()=>[],typ:()=>30};
  rozmisteni(d,[],ctx,()=>dil);
  const b=d.hriste[1],y=b.terasa+.056,plocha=povrchArealu(d);
  blizko(plocha(b.osa.x,b.osa.z),y);
  assert.equal(plocha(100,100),-Infinity);
  for(const detail of [false,true]) {
    const body=[];
    vykresliArealy(dil,detail,(x,y,z)=>body.push([x,y,z]),c=>c,teren,[],()=>body.length);
    assert.ok(body.length>6 && body.flat().every(Number.isFinite));
    assert.ok(body.some(p=>Math.abs(p[1]-y)<.003));
  }
  blizko(teren(-100,100),100+.24*100*(dx+dz));
});
