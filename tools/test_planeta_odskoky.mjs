// Mrakodrap rozdělený v mapě na jádro, úzké odskoky a klíny v rozích. Bez sítě, v metrech.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { doplnUcel, mrakodrap } from '../assets/planeta/ucel-map.js';
import { doplnVrsky } from '../assets/planeta/vrsky.js';
import { zed } from '../assets/planeta/ucel.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { barvyCelku } from '../assets/planeta/odskoky.js';

const kvadr=(w,l,x=0,z=0)=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
const usa={...oblast([-73.98,40.75],'online'),stat:'USA'}, cesko={...oblast([14.42,50.08],'online'),stat:'CZE',region:'stred'};
const zem=()=>10;
// Stará zástavba kolem náměstí: pětipatrové domy v rozestupech 24 × 22 metrů.
const ctvrt=Array.from({length:360},(_,i)=>[i%18*24-204,Math.floor(i/18)*22-198]).filter(([x,z])=>Math.abs(x)>70 || Math.abs(z)>66)
  .map(([x,z],i)=>({id:'c/'+i,p:kvadr(20,16,x,z),h:18,levels:5,tvar:'hipped'}));
function mesto(budovy,profil=usa,kolem=[]) {
  const okoli=okoliDomu([...budovy,...kolem]);
  return budovy.map(b=>modelDomu(b,{origin:[-73.98,40.75],meta:{},step:8},profil,zem,okoli));
}
const dil=(id,p,h,navic={})=>({id,p,h,...navic});

test('Odskoky a rohy mrakodrapu mají okna i styl jádra, ne stěnu kamenné věže', () => {
  // Jádro 26 × 30 m, kolem něj pruhy silné 1,2 až 2 m a klín v rohu.
  const casti=[dil('a/1',kvadr(26,30),180,{omitka:0x5a81a0}),dil('b/1',kvadr(1.2,30,13.6),150),dil('b/2',kvadr(2,30,-14),162),
    dil('b/3',kvadr(26,2,0,16),158),dil('c/1',[[13,-15],[20,-15],[13,-22]],176),dil('d/1',kvadr(3,4,14.5,17),158)].map(b=>({...b,rodic:'omt/3'}));
  const samy=casti.map(b=>modelDomu(b,{origin:[0,0],meta:{},step:8},usa,zem));
  assert(samy.slice(1).every(d=>d.zed || d.clanek),'bez jádra jsou to věže a sloupy');
  const [jadro,...pruhy]=mesto(casti);
  assert.equal(jadro.zed,undefined);
  assert.equal(jadro.arch,typ.sklo);
  for(const d of pruhy) {
    assert.equal(d.zed,undefined);
    assert(!d.clanek);
    assert.equal(d.arch,jadro.arch);
    assert.equal(d.styl,jadro.styl);
  }
});

test('Pruh patří k jádru i přes jiný odskok a v budově z více hmot rozhoduje ta největší', () => {
  const rodic='omt/5', casti=[dil(1,kvadr(24,24),200,{rodic}),dil(2,kvadr(40,30,0,27),120,{rodic}),
    dil(3,kvadr(2,24,13),180,{rodic}),dil(4,kvadr(2,24,15),160,{rodic})];
  const d=mesto(casti);
  assert(d.every(q=>!q.zed && q.styl===d[1].styl && q.arch===d[1].arch));
  // Cizí dům o ulici dál má svůj styl i druh.
  const [,cizi]=mesto([dil(1,kvadr(24,24),200),dil(9,kvadr(24,24,60),60)]);
  assert.notEqual(cizi.styl,d[1].styl);
});

test('Věž, která nad střechu vyčnívá, zůstane věží. Stejně tak samotný komín a zvonice', () => {
  const vez=(h,navic)=>dil(2,kvadr(7,7,0,14),h,navic), dum=h=>dil(1,kvadr(50,20),h);
  assert.equal(mesto([dum(28),vez(62,{rodic:'omt/1'})],cesko)[1].zed,zed.vez);
  assert.equal(mesto([dum(46),vez(62,{rodic:'omt/1'})],cesko)[1].zed,zed.vez);
  assert.equal(mesto([{...dum(46),rodic:'omt/1'},vez(62,{rodic:'omt/1'})],cesko)[1].zed,zed.vez,'věž o třetinu vyšší než vlastní dům');
  assert.equal(mesto([{...dum(60),rodic:'omt/1'},vez(62,{rodic:'omt/1'})],cesko)[1].zed,undefined);
  assert.equal(mesto([dum(60),vez(62,{rodic:'omt/1'})],cesko)[1].zed,zed.vez,'cizí dům pod šedesát metrů vzhled nepředepisuje');
  // Těsně u stejně vysokého domu, ale s účelem v mapě.
  assert.equal(mesto([dum(60),vez(62,{typ:'tower'})],cesko)[1].zed,zed.vez);
  assert.equal(mesto([dum(60),vez(62,{typ:'bell_tower'})],cesko)[1].zed,zed.zvonice);
  assert.equal(mesto([dil(3,kvadr(4,4),70)],cesko)[0].zed,zed.sloup);
  // Kostelní loď není věžák, její přístavek okna bytového domu nedostane.
  const [,pristavek]=mesto([dil(1,kvadr(50,20),40,{typ:'church'}),dil(2,kvadr(3,5,0,12),38,{rodicTyp:'church'})],cesko);
  assert(pristavek.zed);
});

test('Pod šedesát metrů sdílí vzhled jen velká budova s vlastními díly', () => {
  // Nárožní pavilony Národního muzea patří k paláci, věž Saint-Sulpice stojí na malé patce.
  const muzeum={rodic:'omt/2',typ:'museum',omitka:0xd9bf91};
  const [palac,pavilon]=mesto([dil(1,kvadr(90,84),34,muzeum),dil(2,kvadr(10,9,50),38,{rodic:'omt/2',omitka:0xd9bf91})],cesko,ctvrt);
  assert.equal(palac.arch,typ.palac);
  assert.deepEqual([palac.zed,pavilon.zed,pavilon.arch,pavilon.styl],[undefined,undefined,typ.palac,palac.styl]);
  // Věž zakreslená bez vazby k budově patří k ní, když stojí v jejím půdorysu, vedle něj ne.
  const nahore=(x,h=38)=>mesto([dil(1,kvadr(90,84),34,muzeum),dil(2,kvadr(10,9,x,30),h,{omitka:0xd9bf91})],cesko,ctvrt)[1];
  assert.deepEqual([nahore(38).zed,nahore(38).arch],[undefined,typ.palac]);
  assert.equal(nahore(38,60).zed,zed.vez,'vysoká věž uprostřed paláce');
  assert.equal(nahore(51).zed,zed.vez,'věž vedle paláce');
  const kosteln=mesto([dil(1,kvadr(14,12.3),59,{rodic:'omt/4'}),dil(2,kvadr(8.2,8.2,0,10.3),68,{rodic:'omt/4'})],{...cesko,stat:'FRA'});
  assert.equal(kosteln[1].zed,zed.vez);
  // Úzký pařížský dům vedle většího bloku má dál svůj styl.
  const uzky=dil(2,kvadr(8,12,30),26), [,sam]=mesto([dil(1,kvadr(8,12,400),12),uzky],{...cesko,stat:'FRA'});
  const [,vedle]=mesto([dil(1,kvadr(50,20),28),uzky],{...cesko,stat:'FRA'});
  assert.equal(vedle.styl,sam.styl);
  assert.equal(vedle.arch,sam.arch);
});

test('Osmiboký hotel vysoký dvě stě metrů má okna, osmiboká městská věž ne', () => {
  const osm=(r,h)=>dil(4,Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4)]),h);
  assert.equal(mesto([osm(7.5,193)])[0].zed,undefined);
  assert.equal(mesto([osm(7.5,60)],cesko)[0].zed,zed.vez);
});

test('Kaple nebo muzeum v přízemí neudělá z mrakodrapu kostel ani výstavní síň', () => {
  const cast=(m2,h,spodek)=>({m2,b:{h,...(spodek ? {spodek} : {})}});
  assert(mrakodrap([cast(720,176),cast(260,190),cast(400,14)]));
  assert(!mrakodrap([cast(900,120),cast(2000,33)]),'věž Riverside Church');
  assert(!mrakodrap([cast(600,157),cast(600,157),cast(6800,44)]),'Kolín nad Rýnem');
  assert(!mrakodrap([cast(700,20),cast(700,90,60)]),'díl ve vzduchu se nepočítá');
  const muzeum=(b,id)=>{ doplnUcel([b],[{x:0,z:0,id,typ:'museum'}],[]); return b.typ; };
  // Jednička na konci čísla značí bod v domě, dvojka celou budovu (Vídeňská opera).
  assert.equal(muzeum(dil('77/1/1/0',kvadr(40,40),52),121),undefined);
  assert.equal(muzeum(dil('77/1/1/0',kvadr(40,40),52),122),'museum');
  assert.equal(muzeum(dil('77/1/1/0',kvadr(40,40),24),121),'museum');
  const kaple=(h,hlavni,id=121,typ='church')=>{ const b=dil('77/1/1/0',kvadr(40,40),h); doplnUcel([b],[{x:0,z:0,id,typ,kostel:true,hlavni}],[]); return b.typ; };
  assert.equal(kaple(120),undefined);
  assert.equal(kaple(30),'church');
  assert.equal(kaple(120,true),'church');
  assert.equal(kaple(84,false,122),'church');
  // Mrakodrap v Los Angeles má modlitebnu zapsanou u celé budovy, ale bez víry.
  assert.equal(kaple(213,false,122,'religious'),undefined);
  assert.equal(kaple(30,false,122,'religious'),'religious');
});

test('Mrakodrap vedle malého kostela se k němu nepřilepí', () => {
  const kostel={rodic:'omt/1',rodicTyp:'church',typ:'church'}, bez={rodic:'omt/9'};
  const zkus=h=>{ const domy=[dil('1/0',kvadr(24,40),16,kostel),dil('9/0',kvadr(24,20,24),h,bez),dil('9/1',kvadr(6,20,15,20),h,bez),dil('9/2',kvadr(20,12,24,16),h+8,bez)];
    doplnVrsky(domy,{region:'zapad',stat:'USA'},{}); return domy.slice(1).map(b=>b.rodicTyp); };
  assert.deepEqual(zkus(176),[undefined,undefined,undefined]);
  assert.deepEqual(zkus(30),['church','church','church']);
  // Průčelní věže katedrály jsou vysoké taky, ale loď vedle nich není přízemní.
  kostel.rodicTyp='cathedral';
  const remes=[dil('1/0',kvadr(24,40),38,{...kostel,typ:'cathedral'}),dil('9/0',kvadr(16,16,20,-8),81,bez),dil('9/1',kvadr(16,16,20,12),81,bez),dil('9/2',kvadr(6,20,15),40,bez)];
  doplnVrsky(remes,{region:'zapad',stat:'FRA'},{});
  assert(remes.every(b=>b.rodicTyp==='cathedral'));
});

test('Věže a boční lodě kolem kostela patří k němu, palác kolem kaple ne', () => {
  // Saint-Sulpice: loď s účelem, kolem ní jiný obrys s věžemi, sloupy a bočními loděmi.
  const kostel={rodic:'omt/1',rodicTyp:'church',typ:'church'}, bez={rodic:'omt/9'};
  const okoli=[dil('9/0',kvadr(14,14,-40,-18),60,bez),dil('9/1',kvadr(14,14,-40,18),68,bez),dil('9/2',kvadr(60,12,0,-20),21,bez),dil('9/3',kvadr(60,12,0,20),21,bez),
    dil('9/4',kvadr(20,8,42,-18),14,bez),dil('9/5',kvadr(20,8,42,18),14,bez),...Array.from({length:14},(_,i)=>dil('9/s'+i,kvadr(1.5,1.5,-52,-13+2*i),20,bez))];
  const zkus=(lod,skupina)=>{ const domy=[dil('1/0',lod,30,{...kostel}),...skupina.map(b=>({...b}))]; doplnVrsky(domy,{region:'stred',stat:'FRA'},{}); return domy.slice(1).filter(b=>!b.kamen); };
  const casti=zkus(kvadr(76,28),okoli);
  assert(casti.length>=20 && casti.every(b=>b.rodicTyp==='church'));
  // Zámek o rozměrech 120 × 100 metrů s kaplí 700 m² na nádvoří zůstane zámkem.
  const kridla=[dil('9/0',kvadr(120,16,0,-42),20,bez),dil('9/1',kvadr(120,16,0,42),20,bez),dil('9/2',kvadr(16,68,-52),20,bez),dil('9/3',kvadr(16,68,52),20,bez),
    ...[-15,-5,5,15].map((x,i)=>dil('9/p'+i,kvadr(6,20,x,-24),12,bez)),...Array.from({length:9},(_,i)=>dil('9/s'+i,kvadr(3,3,-40+10*i,52),24,bez))];
  assert(zkus(kvadr(36,28),kridla).every(b=>b.rodicTyp===undefined));
});

test('Díly jedné budovy bez vlastní barvy mají společnou, cizí dům ji nepřevezme', () => {
  const bezova=0xd9bf91, modra=0x5a81a0, rodic='omt/8';
  const domy=[dil(1,kvadr(40,30),30,{rodic,omitka:bezova}),dil(2,kvadr(20,30,30),24,{rodic}),dil(3,kvadr(6,6,0,18),36,{rodic,omitka:modra}),dil(4,kvadr(30,30,90),24)];
  assert.deepEqual(mesto(domy,cesko).map(d=>d.omitka),[bezova,bezova,modra,undefined]);
  // Skleněný nástavek na barvu celé budovy nestačí. Stejný odstín dostanou díly i tak.
  const [a,b,c,cizi]=mesto([dil(1,kvadr(40,30),30,{rodic}),dil(2,kvadr(9,9,30),24,{rodic}),dil(3,kvadr(6,6,0,18),36,{rodic,omitka:modra}),domy[3]],cesko);
  assert.deepEqual([a.omitka,b.omitka,c.omitka],[undefined,undefined,modra]);
  assert(a.odstin>=0 && a.odstin<1 && b.odstin===a.odstin);
  assert.equal(cizi.odstin,undefined);
  assert.equal(barvyCelku([domy[1]])(domy[1]),undefined,'jediný díl nemá od koho barvu převzít');
});

test('Ozdobné špičky na vrcholu mrakodrapu z něj neudělají chrám', () => {
  const rodic='omt/7', spicky=[dil(2,kvadr(1.5,1.5,-9,-9),190,{rodic,spodek:180,tvar:'pyramidal',vyskaStrechy:9})];
  const veza=(h,s)=>[dil(1,kvadr(s,s),h,{rodic}),...spicky,dil(3,kvadr(12,12),h+20,{rodic,spodek:h,tvar:'pyramidal',vyskaStrechy:18})];
  assert.equal(mesto(veza(180,24))[0].zed,undefined);
  assert.equal(mesto(veza(50,24))[0].zed,zed.lod);
});
