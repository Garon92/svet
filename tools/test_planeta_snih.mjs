import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { klima, caraSnehu, teplotaMesice } from '../assets/planeta/klima.js';
import { pokryvka, lezi, muzeSnezit, zamrzlo, uMore, lezici, PRECHOD } from '../assets/planeta/snih.js';
import { sezona } from '../assets/planeta/obdobi.js';
import { ovzdusi } from '../assets/planeta/pocasi.js';
import { teplotaOkoli } from '../assets/planeta/zivot-teplota.js';
import { rozlisHladiny } from '../assets/planeta/vodni-plochy.js';
import { pohyb } from '../assets/planeta/pohyb.js';

const mrizka=JSON.parse(await readFile(new URL('../data/klima.json',import.meta.url),'utf8'));
const mesta={moskva:[37.62,55.75,150],sapporo:[141.35,43.06,20],montreal:[-73.57,45.5,30],jakutsk:[129.73,62.03,100],kiruna:[20.23,67.86,530],
  helsinky:[24.95,60.17,10],minneapolis:[-93.27,44.98,250],astana:[71.43,51.13,350],zermatt:[7.75,46.02,1610],
  praha:[14.42,50.09,200],londyn:[-.12,51.51,10],pariz:[2.35,48.86,35],lisabon:[-9.13,38.71,30],tokio:[139.7,35.68,20],losangeles:[-118.35,34.07,60],
  peking:[116.4,39.9,45],kahira:[31.26,30.05,20],istanbul:[28.98,41.01,40],vancouver:[-123.1,49.28,10],dublin:[-6.26,53.35,10],
  murmansk:[33.08,68.97,20],lulea:[22.15,65.58,5],churchill:[-94.17,58.77,10],tiksi:[128.87,71.64,10],ushuaia:[-68.3,-54.8,20],harbin:[126.63,45.76,120]};
const data=(j,meta)=>{ const [lon,lat,vyska]=mesta[j]; return {origin:[lon,lat],waterLevel:vyska,meta,oblast:{podnebi:klima(mrizka,[lon,lat],vyska)}}; };
const rok=(j,volba,mesic=0)=>sezona(mesta[j][1],volba,mesic,'mirne',data(j).oblast.podnebi);
const sneh=(j,volba='ted',mesic=0,mereni)=>lezi(pokryvka(data(j),rok(j,volba,mesic),volba,mereni),0);

test('V lednu leží sníh tam, kde opravdu bývá, v červenci nikde ve městě',()=>{
  for(const j of ['moskva','sapporo','montreal','jakutsk','kiruna','helsinky','minneapolis','astana','zermatt','harbin'])assert.ok(sneh(j)>.6,j+' '+sneh(j).toFixed(2));
  for(const j of ['londyn','pariz','lisabon','tokio','losangeles','peking','kahira','istanbul','vancouver','dublin'])assert.ok(sneh(j)<.1,j+' '+sneh(j).toFixed(2));
  for(const j of Object.keys(mesta))if(j!=='ushuaia')assert.equal(sneh(j,'ted',6),0,j);
  assert.equal(sneh('ushuaia','ted',0),0);
  // Bez dat o podnebí hra nic netvrdí.
  assert.equal(lezi(pokryvka({origin:[14,50],waterLevel:0,oblast:{}},rok('praha','ted'),'ted'),0),0);
  assert.equal(caraSnehu(null,rok('praha','ted'),50),Infinity);
});

test('Nad zeleným údolím je v zimě bílý kopec a přechod je plynulý',()=>{
  const p=pokryvka(data('vancouver'),rok('vancouver','ted'),'ted');
  assert.ok(lezi(p,0)<.1 && lezi(p,1200)===1);
  let minule=0;
  for(let y=-400;y<1500;y+=10){const l=lezi(p,y);assert.ok(l>=minule && l-minule<.09);minule=l;}
  // Kdo si zimu vybere sám, dostane sníh o něco níž než v průměrném lednu.
  const volena=pokryvka(data('praha'),rok('praha','zima'),'zima'), prumerna=pokryvka(data('praha'),rok('praha','ted'),'ted');
  assert.ok(volena.cara<prumerna.cara-200);
  assert.equal(lezi({cara:0,mira:0},5000),0);
  assert.equal(lezi(undefined,10),0);
});

test('Naměřená výška sněhu má přednost před odhadem, hory zůstanou bílé',()=>{
  const vyska=mesta.praha[2];
  assert.ok(sneh('praha','ted',0,{sneh:.12,vyska})>.95);
  assert.ok(sneh('praha','ted',0,{sneh:.02,vyska})>.5 && sneh('praha','ted',0,{sneh:.02,vyska})<.75);
  assert.equal(sneh('moskva','ted',0,{sneh:0,vyska:mesta.moskva[2]}),0);
  assert.equal(sneh('moskva','ted',0,{sneh:.01,vyska:mesta.moskva[2]}),0);
  const bez=pokryvka(data('zermatt'),rok('zermatt','ted'),'ted',{sneh:0,vyska:1610});
  assert.equal(lezi(bez,0),0);
  assert.equal(lezi(bez,900),1);
  // Měření platí jen pro dnešek, vybrané roční období ho nepoužije.
  assert.deepEqual(pokryvka(data('praha'),rok('praha','zima'),'zima',{sneh:0,vyska}),pokryvka(data('praha'),rok('praha','zima'),'zima'));
  assert.equal(PRECHOD,130);
  assert.ok(lezici('pole').includes('smoothstep(pole.z-130.,pole.z+130.,y)'));
});

test('Na sníh se hra ptá jen tam, kde může ležet',()=>{
  assert.ok(muzeSnezit(50,'zima') && muzeSnezit(-54,'zima') && muzeSnezit(35,'jaro') && muzeSnezit(62,'podzim'));
  assert.ok(!muzeSnezit(50,'leto') && !muzeSnezit(13,'zima') && !muzeSnezit(-22,'zima') && !muzeSnezit(50,undefined));
});

test('Jezera zamrzají dřív než řeky a slané moře až v Arktidě',()=>{
  const led=(j,volba,mesic,meta)=>zamrzlo(data(j,meta),rok(j,volba,mesic),volba,mesic);
  for(const j of ['jakutsk','harbin','minneapolis','kiruna','astana','moskva'])assert.equal(led(j,'ted',1).jezera,1,j);
  for(const j of ['londyn','lisabon','tokio','losangeles','istanbul','dublin','vancouver'])assert.equal(led(j,'ted',1).jezera,0,j);
  assert.ok(led('praha','ted',1).jezera<.3);
  // Moskva: rybníky zamrzly, řeka v prosinci ještě ne.
  assert.ok(led('moskva','ted',11).jezera>.7);
  assert.ok(led('moskva','ted',11,{reka:1}).jezera<.35);
  assert.ok(led('moskva','ted',1,{reka:1}).jezera>led('moskva','ted',11,{reka:1}).jezera);
  assert.equal(led('jakutsk','ted',11,{reka:1}).jezera,1);
  // Led taje později, než se oteplí. V březnu v Helsinkách ještě drží, v květnu už ne.
  assert.ok(led('helsinky','ted',2).jezera>.4 && led('helsinky','ted',4).jezera===0);
  assert.ok(led('helsinky','ted',2).jezera>led('helsinky','ted',11).jezera);
  // Murmansk je nezamrzající přístav, Luleå v málo slaném Baltu zamrzá.
  assert.equal(led('murmansk','ted',1).more,0);
  assert.equal(led('lulea','ted',1).more,1);
  assert.equal(led('tiksi','ted',1).more,1);
  assert.equal(led('churchill','ted',1).more,1);
  for(const j of Object.keys(mesta))if(j!=='ushuaia'){const l=led(j,'ted',6);assert.deepEqual([l.jezera,l.more,l.mraz],[0,0,0],j);}
  assert.ok(led('jakutsk','ted',0).mraz===1 && led('praha','ted',0).mraz===0);
  assert.deepEqual(zamrzlo({origin:[0,0]},null,'ted',0),{jezera:0,more:0,mraz:0});
});

test('Podíl tekoucí vody pozná mapa',()=>{
  const n=9,d=()=>({size:n,step:10,cover:new Uint8Array(n*n),heights:new Float32Array(n*n).fill(30),meta:{vectorLoaded:4},origin:[37,55]});
  const a=d();for(let i=0;i<n;i++){a.cover[i]=83;a.cover[n+i]=82;}
  rozlisHladiny(a);
  assert.equal(a.meta.reka,.5);
  const b=d();for(let i=0;i<n;i++)b.cover[i]=82;
  rozlisHladiny(b);
  assert.equal(b.meta.reka,undefined);
  assert.ok(uMore({meta:{more:true},waterLevel:0}) && !uMore({meta:{},waterLevel:0}) && uMore({waterLevel:0}) && !uMore({waterLevel:200}));
});

test('Pozdní zpráva o sněhu ho nechá plynule přibýt, změna období platí hned',()=>{
  const den=ovzdusi(),s=den.stav,d={...data('praha'),heights:[5],size:1,step:1},p={x:0,z:0,y:5,vyska:0};
  s.obdobi='zima';
  den.krok(1/60,d,p);
  const zimni=s.pokryvka.cara;
  s.obdobi='leto';
  den.krok(1/60,d,p);
  assert.ok(s.pokryvka.cara>zimni+1000);
  assert.equal(s.lezi,0);
  s.obdobi='ted';
  den.krok(1/60,d,p);
  s.mereni={sneh:.3};
  den.krok(1/60,d,p);
  assert.equal(s.mereni.vyska,d.waterLevel+5);
  const minule=s.lezi;
  assert.ok(minule<.7,'skok '+minule);
  let l=minule;
  for(let i=0;i<360;i++){den.krok(1/60,d,p);assert.ok(s.lezi>=l-1e-9 && s.lezi-l<.09);l=s.lezi;}
  assert.ok(l>.95);
  assert.deepEqual(Object.keys(s.led),['jezera','more','mraz']);
});

test('Po silném ledu se dá jít, tenký nebo roztátý neunese',()=>{
  const n=65,step=4,jezero=()=>{const h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[j*n+i]=i<30?1:-2;
    return {origin:[37,55],size:n,step,heights:h,domy:[],waterLevel:120,meta:{}};};
  const zpravy=[],pocasi={led:{jezera:1,more:0}};
  const hra=pohyb(jezero(),[-20,0],90,z=>zpravy.push(z),pocasi);
  for(let i=0;i<60*20;i++)hra.krok(1/60,0,1,0,false);
  assert.ok(hra.p.x>4 && hra.p.stoji && !hra.p.leti && Math.abs(hra.p.y)<1e-6,JSON.stringify(hra.p));
  assert.equal(zpravy.length,1);
  assert.match(zpravy[0],/jen s dospělým/);
  assert.equal(hra.zem.nadVodou(30,0,0),false);
  // Led pod nohama roztaje, když hráč přepne na léto.
  pocasi.led={jezera:.4,more:1};
  assert.equal(hra.zem.nadVodou(30,0,0),true);
  for(let i=0;i<90;i++)hra.krok(1/60,0,0,0,false);
  assert.ok(hra.p.leti && hra.p.y>1.3);
  // Na moři rozhoduje led na moři a bez údajů o počasí se nic nemění.
  const more={...jezero(),waterLevel:0,meta:{more:true}};
  assert.equal(pohyb(more,[-20,0],90,()=>{},{led:{jezera:1,more:0}}).zem.nadVodou(30,0,0),true);
  assert.equal(pohyb(more,[-20,0],90,()=>{},{led:{jezera:0,more:1}}).zem.nadVodou(30,0,0),false);
  assert.equal(pohyb(jezero(),[-20,0],90,()=>{}).zem.nadVodou(30,0,0),true);
});

test('Teplota i čára sněhu počítají se stejným průměrem měsíce',()=>{
  const d={...data('moskva'),heights:[0]},r=rok('moskva','ted',0),{podnebi}=d.oblast;
  assert.ok(Math.abs(teplotaMesice(podnebi,r)-podnebi.leden)<.6);
  const o=teplotaOkoli(d,{rok:r},14.5,0);
  assert.ok(Math.abs(o-(teplotaMesice(podnebi,r)+3.8))<.7,o+'');
});
