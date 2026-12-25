import test from 'node:test';
import assert from './tvrzeni.mjs';
import { readFile } from 'node:fs/promises';
import { klima, podilOpadu, palmyMesta } from '../assets/planeta/klima.js';
import { zpevneni } from '../assets/planeta/kraje.js';
import { mapaDlazby, druhDvora, spojMapy, ASFALT, HLINA, KOSTKY, CIHLY, ZAMKOVA } from '../assets/planeta/dlazba.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { sezona } from '../assets/planeta/obdobi.js';
import { oblast, atlas, pasPodleSrazek } from '../assets/planeta/oblasti.js';
import { teplotaOkoli } from '../assets/planeta/zivot-teplota.js';
import { doplnDruhy } from '../assets/planeta/skladba.js';

const mrizka=JSON.parse(await readFile(new URL('../data/klima.json',import.meta.url),'utf8'));
const mesta={praha:[14.42,50.09,200],losangeles:[-118.35,34.07,60],havana:[-82.36,23.14,10],lisabon:[-9.13,38.71,30],
  kjoto:[135.78,35,45],sydney:[151.2,-33.87,20],lapaz:[-68.13,-16.5,3650],kahira:[31.26,30.05,20],soul:[126.98,37.58,30],neworleans:[-90.06,29.96,1]};
const pocasi=j=>klima(mrizka,mesta[j].slice(0,2),mesta[j][2]);

test('Mřížka podnebí je úplná a drží měřené teploty měst',()=>{
  for(const k of ['leden','cervenec','srazky']){
    assert.equal(mrizka[k].length,144);
    assert.ok(mrizka[k].every(r=>r.length===360),k);
  }
  // Průměr nejchladnějšího měsíce podle místních meteorologických služeb.
  for(const [j,mereno] of Object.entries({praha:-.5,losangeles:14.5,havana:22.2,lisabon:11.3,kjoto:4.8,sydney:13,kahira:14,soul:-2.4,neworleans:12.4,lapaz:8}))
    assert.ok(Math.abs(pocasi(j).zima-mereno)<2.6,j+' '+pocasi(j).zima.toFixed(1));
  // Jižní polokoule má zimu v červenci a datová hranice nesmí udělat skok.
  assert.ok(pocasi('sydney').cervenec<pocasi('sydney').leden);
  const a=klima(mrizka,[179.99,-17]),b=klima(mrizka,[-179.99,-17]);
  assert.ok(Math.abs(a.leden-b.leden)<.2);
  for(const b of [[0,90],[0,-90],[-180,0],[540,10]])assert.ok(Object.values(klima(mrizka,b)).every(Number.isFinite),b.join());
  assert.equal(klima(null,[0,0]),null);
});

test('Listí opadá podle skutečné zimy a sníh na horách drží zeměpisnou šířku',()=>{
  const zima=j=>sezona(mesta[j][1],'zima',0,'mirne',pocasi(j));
  assert.equal(zima('praha').zima,1);
  assert.equal(zima('soul').zima,1);
  assert.equal(zima('losangeles').zima,0);
  assert.equal(zima('havana').zima,0);
  assert.ok(zima('neworleans').zima>.05 && zima('neworleans').zima<.5);
  assert.ok(zima('lisabon').zima>.05 && zima('lisabon').zima<.6);
  // Nad Los Angeles leží v zimě sníh, i když stromy ve městě zůstanou zelené.
  assert.ok(zima('losangeles').snih>.3);
  assert.equal(sezona(mesta.losangeles[1],'leto',0,'mirne',pocasi('losangeles')).snih,0);
  assert.ok(podilOpadu(20)===0 && podilOpadu(0)===1);
  // Bez dat o podnebí platí odhad podle šířky a krajinného pásu.
  assert.equal(sezona(50,'zima',0).zima,1);
  assert.equal(sezona(9,'zima',0,'tropy').zima,0);
});

test('Palmy ve městech rostou jen v teplé zimě a mimo hory',()=>{
  const palmy=(j,stat,styl)=>palmyMesta(pocasi(j),stat,styl,mesta[j][2]);
  assert.ok(palmy('losangeles','USA','zapad')>.2);
  assert.ok(palmy('havana','CUB','atlantik')>.3);
  assert.ok(palmy('kahira','EGY','suche')>.2);
  assert.equal(palmy('praha','CZE','stred'),0);
  assert.equal(palmy('soul','KOR','vychod'),0);
  assert.equal(palmy('kjoto','JPN','vychod'),0);
  assert.equal(palmy('lapaz','BOL','kolonie'),0);
  assert.equal(palmyMesta(null,'CUB','atlantik'),0);
  // Palma se zapíše mezi druhy i tam, kde ji pás krajiny sám nemá.
  const profil={pas:'more',stromy:['oliva','listnac'],palmyMesta:.3},data={origin:mesta.losangeles};
  doplnDruhy(data,profil,[50]);
  assert.equal(profil.dalsiStromy[4],'palma');
});

test('Teplota bez předpovědi vychází z podnebí místa',()=>{
  const stav=(lat,volba,p)=>({rok:sezona(lat,volba,0,'mirne',p)});
  const v=(j,volba,hodina)=>teplotaOkoli({origin:mesta[j],heights:[mesta[j][2]],waterLevel:0,oblast:{pas:'mirne',podnebi:pocasi(j)}},stav(mesta[j][1],volba,pocasi(j)),hodina);
  assert.ok(v('praha','zima',14)<6 && v('praha','leto',14)>18);
  assert.ok(v('havana','zima',14)>20);
  assert.ok(v('losangeles','zima',14)>12);
  assert.ok(v('praha','leto',3)<v('praha','leto',14)-4);
  // V Sydney je v lednu léto.
  assert.ok(v('sydney','leto',14)>v('sydney','zima',14)+6);
});

test('Povrch dvorů odpovídá kraji, blok má společnou dlažbu a samostatný dům vlastní vjezd',()=>{
  for(const [stat,styl] of [['CZE','stred'],['USA','zapad'],['JPN','vychod'],['MLI','suche'],['ARE','suche'],['IND','monzun'],['BOL','kolonie'],['XXX','neznamy']]){
    const z=zpevneni(stat,styl);
    assert.equal(z.dvory.length,8);
    assert.ok(Math.abs(z.dvory.reduce((a,b)=>a+b)-1)<.011,stat+' '+z.dvory.reduce((a,b)=>a+b));
    assert.equal(z.dvory[z.volno],Math.max(...z.dvory));
    assert.ok(z.namesti>=0 && z.namesti<8);
    assert.ok([0,1,2,6,7].includes(z.chodnik) && z.chodnikBarva>0x606060,stat);
  }
  assert.equal(zpevneni('MLI','suche').volno,HLINA);
  assert.equal(zpevneni('NLD','zapad').volno,CIHLY);
  assert.equal(zpevneni('ARE','suche').namesti,ZAMKOVA);
  assert.equal(zpevneni('CZE','stred').namesti,KOSTKY);
  // Žulové kostky jsou v Americe a v Sahelu mimo.
  assert.equal(zpevneni('USA','zapad').dvory[KOSTKY],0);
  assert.equal(zpevneni('MLI','suche').dvory[KOSTKY],0);

  const dum=(x,z,styl,arch=typ.omitka)=>({x0:x-6,x1:x+6,z0:z-6,z1:z+6,styl,arch,p:[[x-6,z-6],[x+6,z-6],[x+6,z+6],[x-6,z+6]]});
  const domy=[dum(0,0,.5),dum(60,0,.3),dum(300,300,.5,typ.hala)],z=zpevneni('IND','monzun');
  const druhy=mapaDlazby(domy,z,(x,z)=>Math.hypot(x+200,z+200)<20),kde=(x,z)=>druhy[Math.round((x+511)/2)+512*Math.round((z+511)/2)];
  assert.equal(kde(0,9),druhDvora(domy[0],z));
  assert.equal(kde(60,9),druhDvora(domy[1],z));
  // Sousedé v souvislé zástavbě se o dlažbu dělí, jinde ve městě bývá jiná.
  const radek=(arch,krok)=>Array.from({length:60},(_,i)=>druhDvora(dum(10+krok*i,10,(i*.618)%1,arch),z));
  assert.equal(new Set(radek(typ.omitka,0)).size,1);
  assert.equal(new Set([-36,-24,-12,0,12,24,36].map(x=>druhDvora(dum(x,6,x/80+.5),z))).size,1);
  assert.ok(new Set(radek(typ.omitka,90)).size>=3);
  assert.ok(new Set(radek(typ.vila,0)).size>=3);
  assert.equal(kde(-200,-200),z.namesti);
  assert.equal(kde(-400,300),z.volno);
  // Chodník v Los Angeles je z betonových desek, v Praze z dlažby, v Moskvě z asfaltu.
  assert.deepEqual([['USA','zapad'],['CZE','stred'],['RUS','sever'],['PRT','stredomori']].map(a=>zpevneni(...a).chodnik),[1,0,2,0]);
  // Haly stojí častěji na asfaltu a betonu než obytné domy.
  const pocet=arch=>Array.from({length:400},(_,i)=>druhDvora(dum(i%20*90,Math.floor(i/20)*90,i/400,arch),zpevneni('CZE','stred'))).filter(v=>v===ASFALT).length;
  assert.ok(pocet(typ.hala)>pocet(typ.omitka)*1.5);
  // Maska zahrad a druhy leží v jedné textuře, každá ve svém kanálu.
  const spolu=spojMapy(new Uint8Array(512*512).fill(77),druhy);
  assert.equal(spolu.length,2*512*512);
  assert.equal(spolu[0],77);
  assert.equal(spolu[2*(Math.round(511/2)+512*Math.round(520/2))+1],kde(0,9));
  assert.equal(spojMapy(null,druhy)[0],128);
});

test('Krajinu, kterou hrubá mapa spletla, opraví srážky',async()=>{
  const cist=async n=>JSON.parse(await readFile(new URL('../data/'+n+'.json',import.meta.url),'utf8'));
  const vrstvy={biomy:await cist('biomy'),staty:await cist('staty_hruby'),jizda:await cist('jizda'),teploty:mrizka};
  const pas=(lon,lat,vyska=30)=>oblast([lon,lat],'online',vrstvy,vyska);
  // Mogadišo leží v mapě v deštném lese, Manáma v mírném pásu, Káhira v savaně a Washington ve stepi.
  for(const [lon,lat,ma] of [[45.34,2.04,'savana'],[50.58,26.22,'sucho'],[31.24,30.05,'sucho'],[58.4,23.6,'sucho'],[-77.03,38.9,'mirne'],[-87.65,41.85,'mirne'],[-66.9,10.48,'savana']])
    assert.equal(pas(lon,lat).pas,ma,`${lon},${lat}`);
  assert.equal(pas(45.34,2.04).prales,false);
  // Kde mapa souhlasí, zůstane všechno při starém.
  for(const [lon,lat,ma] of [[103.85,1.29,'tropy'],[14.42,50.09,'mirne'],[2.35,48.86,'mirne'],[36.82,-1.29,'tropy'],[-104.99,39.74,'step'],[46.72,24.69,'sucho'],[12.5,41.9,'more'],[24.94,60.17,'sever']])
    assert.equal(pas(lon,lat).pas,ma,`${lon},${lat}`);
  for(const p of ['hory','tundra','led','sever']) assert.equal(pasPodleSrazek(p,{leden:20,cervenec:20,zima:20,srazky:10}),p);
  assert.equal(pasPodleSrazek('tropy',null),'tropy');
});

test('Profil místa nese podnebí, palmy i dlažbu a snese chybějící data',async()=>{
  const cist=async n=>JSON.parse(await readFile(new URL('../data/'+n+'.json',import.meta.url),'utf8'));
  const vrstvy={biomy:await cist('biomy'),staty:await cist('staty_hruby'),jizda:await cist('jizda'),teploty:mrizka};
  const la=oblast(mesta.losangeles.slice(0,2),'online',vrstvy,60);
  assert.ok(la.podnebi.zima>11 && la.palmyMesta>.2);
  assert.equal(la.zpevneni.dvory[KOSTKY],0);
  const bez=oblast(mesta.losangeles.slice(0,2),'online',{...vrstvy,teploty:null},60);
  assert.equal(bez.podnebi,null);
  assert.equal(bez.palmyMesta,0);
  assert.equal(typeof atlas,'function');
});
