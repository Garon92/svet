// node --test tools/test_planeta_registr.mjs
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { ceskeDomy, strechaCZ } from '../assets/planeta/domy-cz.js';
import { ceskeBudovy, priradRSO, rozmeziRSO, tridaRSO } from '../assets/planeta/rso.js';
import { ctiOSM, doplnOSM, dotazOSM, regionOSM } from '../assets/planeta/osm-budovy.js';
import { doplnRodice, podrobneDomy, spojDomy, vlastnosti } from '../assets/planeta/overture.js';
import { dokonciPodrobnosti, zpresniTeren, odhadStrechy } from '../assets/planeta/podrobnosti.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { PARK } from '../assets/planeta/puda.js';

const obrys=(x=0,z=0,w=20,d=w)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const dum=(x,attr)=>({id:String(x),h:5,p:obrys(x),...attr});
const bod=(x=10,n=3)=>({x,z:10,typ:'apartments',rozsah:rozmeziRSO(n)});
const data=(...buildings)=>({buildings,meta:{dmr5g:true},origin:[14,50]});
const zmer=(d,...rso)=>ceskeDomy(d,{teren:()=>126,krok:2,nadZemi:()=>11.1,rso});
const model=(b,d)=>modelDomu(b,d,{stat:'CZE',region:'stred',valba:.5},()=>0);

test('ČSÚ rozlišuje přesné počty nadzemních podlaží, rozmezí a neznámý údaj',()=>{
  for(let i=1;i<=5;i++) assert.deepEqual(rozmeziRSO('0'+i),[i,i]);
  for (const [k,v] of Object.entries({6:[6,8],7:[9,12],8:[13,60],51:[1,2],52:[3,4],53:[5,60]})) {
    assert.deepEqual(rozmeziRSO(k),v);
  }
  for(const k of ['88','99',0,1.5,null,undefined]) assert.equal(rozmeziRSO(k),undefined);
  assert.equal(tridaRSO({ksd_cz_cc:'112215',zpvybu:'07'}),'apartments');
  assert.equal(tridaRSO({ksd_cz_cc:'111012'}),'house');
  assert.equal(tridaRSO({zpvybu:'14'}),'office');
  assert.equal(tridaRSO({ksd_cz_cc:'127311'}),'castle');
  assert.equal(tridaRSO({ksd_cz_cc:'112291'}),undefined);
  assert.equal(tridaRSO({ksd_cz_cc:'999999'}),undefined);
});

test('ČSÚ žádá jen čtyři stavební údaje pro obálku, filtruje kvalitu a zahazuje osobní údaje',async t=>{
  const feature=(kvalita,x)=>({geometry:{x,y:50},attributes:{kvalita,jppodla:'03',zpvybu:'06',adresa:'nepřevzít'}});
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const q=new URL(url).searchParams;
    assert.equal(q.get('outFields'),'jppodla,zpvybu,ksd_cz_cc,kvalita');
    assert.equal(q.get('geometryType'),'esriGeometryEnvelope');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    return Response.json({geometryType:'esriGeometryPoint',spatialReference:{wkid:4326},
      features:[feature(1,14),feature(3,14),feature(2,15)]});
  });
  const {rso}=await ceskeBudovy([14,50]);
  assert.deepEqual(rso,[{x:0,z:0,typ:'apartments',rozsah:[3,3]}]);
});

test('Tři podlaží z registru nahradí chybné jediné, model zachová výšku z DMP',()=>{
  const b=dum(0,{...vlastnosti({id:'b',num_floors:1,class:'residential',height:5}),tvar:'flat'});
  const d=data(b);
  zmer(d,bod());
  assert.equal(b.typ,'apartments');
  assert.equal(b.levels,3);
  assert.equal(b.rsoPatra,true);
  assert(Math.abs(b.h-11.1)<1e-8);
  assert.equal(b.sklonDmp,0);
  assert.equal(d.meta.rsoPatra,1);
  assert.equal(d.meta.dmpDomy,1);
  const m=model(b,d);
  assert.equal(m.zdroj,'dmp');
  assert.equal(m.patra,3);
  assert.equal(m.rsoPatra,true);
});

test('Bez výškopisu použijeme i rozmezí. Přímo zadanou výšku ponecháme.',()=>{
  const b=dum(0), c=dum(24,{h:32,mereni:true}), d=data(b,c);
  ceskeDomy(d,{rso:[bod(10,6),bod(34,3)]});
  assert.deepEqual(b.rozsahPater,[6,8]);
  assert.equal(b.levels,undefined);
  const m=model(b,d);
  assert(m.patra>=6 && m.patra<=8);
  assert.deepEqual(m.rozsahPater,[6,8]);
  assert.equal(d.meta.rsoRozsah,1);
  assert.equal(c.h,32);
  assert.equal(c.levels,undefined);
  assert.equal(c.dmp,undefined);
});

test('Výšková kontrola počítá s vyššími stropy školy a s obytným podkrovím',()=>{
  const skola=dum(0,{typ:'school'}), nizky=dum(24), vysoky=dum(48);
  const d=data(skola,nizky,vysoky);
  ceskeDomy(d,{teren:()=>100,nadZemi:x=>x>20 && x<44?5.5:21.8,krok:2,
    rso:[bod(10),bod(34),bod(58)]});
  assert.equal(skola.levels,3);
  assert.equal(nizky.levels,undefined);
  assert.equal(vysoky.levels,undefined);
});

test('Bod v nádvoří neplatí. Každý bod patří jedné budově, rozpor u vchodů vyžaduje většinu.',()=>{
  const b=dum(0,{diry:[obrys(8,8,4)]}), c=dum(0,{p:obrys(0,0,6,20)});
  assert.equal(priradRSO([b],[bod(10)]).size,0);
  const shoda=priradRSO([b,c],[bod(3),bod(5,2)]);
  assert.equal(shoda.has(c),false);
  assert.equal(shoda.get(b).rozsah,undefined);
  assert.equal(shoda.get(b).typ,'apartments');
  assert.deepEqual(priradRSO([b],[bod(3),bod(7,2),bod(19)]).get(b).rozsah,[3,3]);
});

test('Při výběru výšky střechy rozlišíme svah, šikmou střechu, výstupek a chybějící data',()=>{
  const b=dum(0);
  const teren=x=>200+x*.14;
  const rovna=strechaCZ(b,{teren,nadZemi:x=>213-teren(x),krok:2});
  assert(rovna.vyska>11 && rovna.vyska<13);
  assert(rovna.sklon<.01);
  const sikma=strechaCZ(b,{teren:()=>200,nadZemi:x=>15-.5*Math.abs(x-10),krok:2});
  assert(sikma.sklon>1.5);
  const komin=strechaCZ(b,{teren:()=>200,nadZemi:(x,z)=>x<6&&z<6?29:11,krok:2});
  assert.equal(komin.vyska,11);
  assert.equal(strechaCZ(b,{teren,nadZemi:x=>x>10?11:undefined,krok:2}),undefined);
});

test('Hrad změří jen laser ČÚZK, kostel, věž a údaj z mapy zůstanou',()=>{
  const hrad=dum(0,{typ:'castle'}), palac=dum(40,{typ:'castle',levels:6,h:22}), dil=dum(80,{rodic:'omt/1',rodicTyp:'castle'}),
    znama=dum(120,{typ:'castle',h:30,vyskaOSM:true}), vez=dum(160,{typ:'tower'}), kostel=dum(200,{typ:'church'}), vezDil=dum(240,{h:33,rodic:'omt/1',rodicTyp:'castle'});
  const domy=[hrad,palac,dil,znama,vez,kostel,vezDil];
  ceskeDomy(data(...domy),{teren:()=>126,krok:2,nadZemi:()=>27.5,rso:[]});
  for(const b of [hrad,palac,dil]) { assert.equal(b.dmp,true,b.id); assert(Math.abs(b.h-27.5)<.01,`${b.id} ${b.h}`); }
  assert.deepEqual([znama,vez,kostel,vezDil].map(b=>[b.h,!!b.dmp]),[[30,false],[5,false],[5,false],[33,false]]);
  // Velká věž Karlštejna: mapa má osm pater, laser kvůli strmé střeše jen o deset centimetrů víc.
  const velkaVez=dum(0,{typ:'castle',levels:8,h:30}), kridlo={id:'k',h:30,typ:'castle',levels:8,p:obrys(60,0,60,20)};
  ceskeDomy(data(velkaVez,kridlo),{teren:()=>126,krok:2,nadZemi:()=>30.1,rso:[]});
  assert.deepEqual([velkaVez.h,!!velkaVez.dmp,Math.round(kridlo.h*10),!!kridlo.dmp],[30,false,301,true]);
  // Hrubší družicový odhad hrad nemění.
  for(const b of [dum(0,{typ:'castle'}),dum(0,{rodic:'omt/1',rodicTyp:'castle'})]) assert.equal(odhadStrechy(b,()=>9,4),undefined);
  assert.equal(odhadStrechy(dum(0),()=>9,4),9);
  // Zřícenina: víc než půlka půdorysu je bez zdí, výška se neurčí.
  const zbytky=dum(0,{typ:'castle'});
  ceskeDomy(data(zbytky),{teren:()=>126,krok:2,nadZemi:x=>x<8 ? 12 : .3,rso:[]});
  assert.equal(zbytky.h,5);
});

test('U hradu má laser přednost před zjevně chybnou výškou z mapy',()=>{
  // Bouzov: ohrazení 3 m, hlavní budova s nádvořím 9 m a obytné předhradí 6 m, všechno zapsané rukou.
  const zapsana=(p,h,attr)=>({id:'b'+h,h,mereni:true,p,...attr});
  const ohrada=zapsana(obrys(0,0,60,50),3,{typ:'castle'}), hlavni=zapsana(obrys(5,5,48,40),9,{diry:[obrys(18,18,18,12)]}),
    predhradi=zapsana(obrys(-10,58,45,24),6,{typ:'residential'}), presna=zapsana(obrys(70,0,30,20),22), hala=zapsana(obrys(400,0,40,30),7);
  const domy=[ohrada,hlavni,predhradi,presna,hala];
  ceskeDomy(data(...domy),{teren:()=>400,krok:2,nadZemi:()=>25,rso:[]});
  assert.deepEqual(domy.map(b=>[Math.round(b.h),!!b.dmp,!!b.mereni]),
    [[3,false,true],[25,true,false],[25,true,false],[22,false,true],[7,false,true]]);
});

test('Části stejného obrysu Overture na hraně dlaždic sdílejí podlaží jen se shodným ID',()=>{
  const prvni=dum(0,{id:'jeden',overture:true,okraj:true});
  const druhy=dum(20,{...prvni,p:obrys(20,0,4,20)});
  const treti=dum(25,{overture:true,okraj:true});
  zmer(data(prvni,druhy,treti),bod());
  assert.equal(prvni.levels,3);
  assert.equal(druhy.levels,3);
  assert.equal(treti.levels,undefined);
});

test('Věž, nadzemní arkáda, výška přímo v mapě i členité stavby odolají náhradním výškám',()=>{
  const cast=vlastnosti({id:'vez',building_id:'kostel',height:55,roof_direction:0,roof_orientation:'across'});
  doplnRodice([cast],new Map([['kostel',{typ:'church',subtype:'religious'}]]));
  assert.equal(cast.rodicTyp,'church');
  assert.equal(cast.rodicSubtype,'religious');
  assert.equal(cast.levels,0);
  assert.equal(cast.smerStrechy,0);
  assert.equal(cast.orientaceStrechy,'across');
  for(const pripad of [cast,{typ:'tower'},{rodicTyp:'church'},{rodic:'a',h:23},{spodek:4,h:20},
      {mereni:true},{vyskaOSM:5},{subtype:'religious'}]) {
    const b=dum(0,pripad), h=b.h;
    zmer(data(b),bod());
    assert.equal(b.h,h);
    assert.equal(b.dmp,undefined);
    assert.equal(odhadStrechy(b,()=>14,4),undefined);
    if(!b.mereni && !b.vyskaOSM) assert(!b.rsoPatra);
  }
});

// Nejmenší vlastní zpráva podle FeatureCollectionPBuffer, EPSG:4326.
// Prostorový prstenec je kódovaný rozdíly souřadnic v miliontinách stupně.
function pbf(sr=4326) {
  function cislo(n) {
    return n<128 ? [n] : [(n&127)|128,...cislo(Math.floor(n/128))];
  }
  const msg=(k,...t)=>{const a=t.flat();return [8*k+2,...cislo(a.length),...a];};
  const text=(k,s)=>msg(k,...Buffer.from(s));
  const double=(k,n)=>{const a=Buffer.alloc(8);a.writeDoubleLE(n);return [8*k+1,...a];};
  const xy=msg(12,msg(2,double(1,1e-6),double(2,1e-6)),msg(3,double(1,14),double(2,50)));
  const pole=['building','building_levels','height','roof_shape','roof_direction','roof_colour'];
  const hodnoty=['apartments','3','12 m','gabled','0','#aa7733'];
  const body=[0,0,280,0,0,180,-280,0,0,-180].flatMap(n=>cislo(n<0?-2*n-1:2*n));
  const polygon=msg(2,msg(2,[5]),msg(3,body));
  const prvek=msg(15,...hodnoty.map(h=>msg(1,text(1,h))),polygon);
  return new Uint8Array(msg(2,msg(1,[7*8,3],msg(8,[8,...cislo(sr)]),xy,...pole.map(k=>msg(13,text(1,k))),prvek)));
}

test('Esri PBF doplní shodný obrys bez změny geometrie a nezamění blízký dům nebo věž',()=>{
  const bod=[14,50], prvky=ctiOSM(pbf(),bod);
  assert.equal(ctiOSM(pbf(3857),bod).length,0);
  assert.equal(prvky.length,1);
  const b=dum(0), c=dum(9), f=dum(0,{rodic:'chram',h:35}), d=dum(0,{mereni:true,h:13});
  assert.equal(doplnOSM([b,c,f,d],prvky),2);
  assert.equal(b.typ,'apartments');
  assert.equal(b.h,12);
  assert.equal(b.levels,3);
  assert.equal(b.smerStrechy,0);
  assert.equal(b.barvaStrechy,0xaa7733);
  assert.equal(b.mereni,true);
  assert.deepEqual(b.p,obrys());
  assert.equal(c.osmBudova,undefined);
  assert.equal(d.h,13);
  assert.equal(f.h,35);
});

test('VIDA šetří stávající obrysy. Souseda ořízne, duplicitu, hladinu i silnici vynechá.',()=>{
  const d=data(dum(0));
  d.step=8; d.size=41;
  d.heights=new Float32Array(41**2).fill(10);
  d.cover=new Uint8Array(41**2);
  d.cover[840+10+41]=80;
  d.roads=[{p:[[46,-12],[46,50]],w:6}];
  const vida=[0,18,36,70,100,101].map(x=>dum(x,{vida:true}));
  spojDomy(d,[{doplnky:true,vida}]);
  // Dům, který do zmapovaného zasahuje jen o kousek, se u jeho zdi odřízne.
  assert.equal(d.meta.vida,2);
  assert.deepEqual(d.buildings.map(b=>b.id).sort(),['0','100','18']);
  assert.deepEqual(d.buildings.find(b=>b.id==='0').p,dum(0).p);
  assert.equal(Math.min(...d.buildings.find(b=>b.id==='18').p.map(p=>p[0])),Math.max(...dum(0).p.map(p=>p[0])));
  const e=data();
  e.meta.zaloha=true;
  spojDomy(e,[{doplnky:true,vida}]);
  assert.equal(e.buildings.length,0);
  const f=data({p:obrys(0,0,60,5)});
  spojDomy(f,[{doplnky:true,vida:[{p:obrys(4,-10,5,50),vida:true}]}]);
  assert.equal(f.buildings.length,1);
});

test('Veřejná aplikace nepoužívá vývojový archiv Overture, zpracuje výpadek i úsporu dat',async t=>{
  const stary=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  t.after(()=>stary ? Object.defineProperty(globalThis,'navigator',stary) : delete globalThis.navigator);
  const adresy=[];
  t.mock.method(globalThis,'fetch',async url=>{
    adresy.push(new URL(url));
    return new Response('nedostupné',{status:503});
  });
  const praha=[14.42,50.08], bali=[115.272,-8.45];
  assert.equal(regionOSM(praha),'EU');
  assert.equal(regionOSM([36.817,-1.286]),'AF');
  assert.equal(regionOSM(bali),'AS');
  assert.equal(regionOSM([-89.1,17.1],{kont:'severni_amerika',id:'MEX'}),'NA');
  assert.equal(regionOSM([-89.1,17.1],{kont:'severni_amerika',id:'BLZ'}),'CA');
  assert.equal(regionOSM([10.18,36.8],{kont:'afrika'}),'AF');
  assert(!/address|name|addr|owner/.test(new URL(dotazOSM(praha)).searchParams.get('outFields')));
  // Bez atlasu hra neví, že je v zemi s úplným katastrem, a ptá se i na doplňkové půdorysy.
  const cesko={staty:{features:[{properties:{id:'CZE',kont:'evropa'},geometry:{type:'Polygon',coordinates:[[[12,48],[19,48],[19,51],[12,51],[12,48]]]}}]}};
  assert.deepEqual(await podrobneDomy(praha,false,Promise.resolve(cesko)),[]);
  assert.equal(adresy.length,1);
  assert(adresy[0].hostname.endsWith('.arcgis.com'));
  assert.deepEqual(await podrobneDomy(bali),[]);
  assert(adresy.some(a=>a.pathname.includes('goog_msft_osm')));
  assert(!adresy.some(a=>a.href.includes('overture')));
  const pocet=adresy.length;
  for(const value of [{onLine:false},{connection:{saveData:true}}]) {
    Object.defineProperty(globalThis,'navigator',{value,configurable:true});
    assert.deepEqual(await podrobneDomy(bali),[]);
  }
  assert.equal(adresy.length,pocet);
});

test('Český DMP rozliší ve městě střechu od vrcholku koruny a zachová CHM v mezeře',()=>{
  const d=data();
  d.size=21; d.step=8;
  d.cover=new Uint8Array(441).fill(50);
  d.uziti=new Uint8Array(441);
  d.heights=new Float32Array(441);
  const nadZemi=(x,z)=>x<-4 ? undefined : x>20 ? 0 : x>4 && x<12 ? 14-Math.hypot(x-8,z) : 11;
  zpresniTeren(d,{teren:()=>200,nadZemi,krok:2,koruna:x=>x>4 && x<20 ? 0 : 9});
  dokonciPodrobnosti(d);
  assert.equal(d.koruna(-8,0),9);
  assert.equal(d.koruna(0,0),11);
  assert.equal(d.koruna(8,0),0);
  d.uziti.fill(PARK);
  assert.equal(d.koruna(8,0),14);
  assert.equal(d.koruna(16,0),0);
  assert.equal(d.koruna(24,0),0);
});
