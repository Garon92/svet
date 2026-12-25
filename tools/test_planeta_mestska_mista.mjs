// Místní metry a uměle sestavené značky, bez dotazů na mapové služby.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { okrajeOSM, obrys, pripojArealy, zDlazdice, urlOkraje } from '../assets/planeta/arealy-data.js';
import { doMapy, vBudove, meze } from '../assets/planeta/prostor.js';
import { zarizeni, pripojMista } from '../assets/planeta/mista-data.js';
import { rozlisObrysy } from '../assets/planeta/obrysy-mist.js';
import { rozmisteniMist } from '../assets/planeta/mista.js';
import { vykresliArealy } from '../assets/planeta/arealy.js';
import { osy } from '../assets/planeta/sport.js';
import { rozmisteniPlotu, kolizePlotu } from '../assets/planeta/oploceni.js';
import { priradVozovky, podrobnostCesty, barvaUlice } from '../assets/planeta/ulice-data.js';
import { mistaStani } from '../assets/planeta/zivot-parkovani.js';
import { radyUlice } from '../assets/planeta/rady-aut.js';

const origin=[-58.38,-34.608], teren=()=>6;
const obdelnik=(a,b,x=0,z=0)=>[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]];
const sour=p=>{const [lon,lat]=doMapy(origin,...p);return {lon,lat};};
const node=(p,tags)=>({type:'node',...sour(p),tags});
const way=(p,tags)=>({type:'way',geometry:p.map(sour),tags});
const volno={teren,strecha:()=>-Infinity,voda:()=>0,okoli:()=>[],uCesty:()=>false,typ:()=>30};
const zde=(druh,x=0,z=0)=>({druh,x,z,typ:'misto'});
function vykresli(mista,detail=true,oploceni=[]){
  const body=[],predmety=[];
  vykresliArealy({mista,arealy:[],stani:[],oploceni},detail,(...v)=>{
    assert(v.every(Number.isFinite),'vrcholy a barvy musí být konečné');
    body.push(v);
  },c=>c,teren,predmety,()=>body.length/3);
  assert.equal(body.length%3,0);
  assert.equal(predmety.at(-1)?.do||0,body.length/3);
  return {body,predmety};
}
function rozmistit(mista,hriste=[],domy=[],okoli=volno){
  const dil={},data={meta:{},mista,hriste},blokace=[];
  rozmisteniMist(data,domy,okoli,()=>dil,b=>blokace.push(b));
  const vysledek=dil.mista||[];
  assert.equal(data.meta.mistaMapa+data.meta.mistaOdhad,vysledek.length);
  assert.equal(blokace.length,vysledek.length);
  return vysledek;
}

test('Jeden malý výřez má samostatné rozpočty. Nevezme názvy, sklepy ani soukromý průchod.',()=>{
  const text=new URL(urlOkraje(origin)).searchParams.get('data');
  const pocty=[...text.matchAll(/out (?:geom )?qt (\d+);/g)].map(m=>+m[1]);
  assert(pocty.length>=4 && pocty.reduce((a,b)=>a+b,0)<=1800);
  const p=[[0,0],[6,0]];
  const tags={highway:'footway',tunnel:'building_passage',width:'2.8'};
  const elements=[
    node([1,1],{railway:'subway_entrance',name:'X_PRIVATE_X',entrance:'main'}),
    node([2,4],{railway:'subway_entrance',level:-1}),node([3,5],{railway:'subway_entrance',indoor:'yes'}),
    node([8,3],{highway:'street_lamp',height:'6,5 m'}), node([40,40],{amenity:'waste_disposal'}),
    node([10,15],{amenity:'recycling',recycling_type:'centre'}),
    way(p,tags),way(p,{...tags,access:'private'}),way(p,{...tags,foot:'no'}),
    way(p,{barrier:'fence','fence:type':'wood','fence:base':'brick'})
  ];
  const d={meta:{}};
  pripojArealy(d,{pole:okrajeOSM(origin,{elements})});
  assert.equal(d.lampy.length,1);
  assert.equal(d.lampy[0].h,6.5);
  assert.equal(d.vstupy.length,1);
  assert.equal(d.tunely.length,1);
  assert(d.tunely[0].primo);
  assert.equal(d.tunely[0].w,2.8);
  assert.equal(d.ploty[0].material,'wood');
  assert.equal(d.ploty[0].podmurovka,'brick');
  assert.deepEqual(d.mista.map(a=>a.druh),['metro','odpad']);
  assert(!JSON.stringify(d).includes('X_PRIVATE_X'));
  assert.equal(zarizeni({class:'attraction',attraction:'big_wheel'}).druh,'kolo');
  assert.equal(zarizeni({class:'constructor'}),undefined);
  assert.equal(zarizeni({amenity:'fuel',disused:'yes'}),undefined);
});

test('Vektorové body vyplní chybějící údaje, zachovají trajekty a nezdvojí stejný vstup',()=>{
  const prvek=(properties,p,type=1)=>({type,properties,loadGeometry:()=>[p]});
  const vrstva=prvky=>({length:prvky.length,feature:i=>prvky[i]});
  const poi=vrstva([prvek({class:'entrance',subclass:'subway_entrance'},[[0,0]]),
    prvek({class:'shop',subclass:'kiosk'},[[17,0]]),prvek({class:'fuel'},[[38,38]]),
    prvek({class:'attraction',subclass:'lighthouse'},[[89,40]])]);
  const transportation=vrstva([prvek({class:'ferry'},[[-70,9],[32,9]],2)]);
  const pozemky=zDlazdice({poi,transportation},p=>p,[-41,-41,41,41]);
  const data={pozemky,meta:{}};
  pripojArealy(data,{pole:[zde('metro',.2,.3)]});
  assert.equal(data.mista.length,3);
  assert.equal(data.mista[0].x,.2);
  assert.equal(data.pristavy[0].typ,'linka');
  assert.equal(data.pristavy[0].plocha,false);
  assert.equal(data.pristavy[0].p[0][0],-41);
});

test('Dvě vrstvy téhož parkoviště respektují uzavření podle podrobnější mapy',()=>{
  const p=obdelnik(15,9);
  for(const t of [{amenity:'parking',disused:'yes'},{amenity:'parking',access:'no'},{'disused:amenity':'parking'}]){
    const pole=okrajeOSM(origin,{elements:[way([...p,p[0]],t)]});
    const d={meta:{}};
    pripojArealy(d,{pole:[obrys('parking',[p],{vt:true}),...pole]});
    assert.equal(d.parkoviste.length,0);
  }
});

test('Obrácená osa obrátí strany parkování i chodníky, křížení a souběžná cyklostezka údaje nepřevezmou',()=>{
  const p=[[-18,1],[18,1]];
  const znacky={highway:'residential',surface:'sett',width:'5,7 m',lanes:2,lit:'no',
    'sidewalk:left:surface':'brick','sidewalk:right':'separate','parking:right':'street_side','parking:left:restriction':'no_parking'};
  const a={...podrobnostCesty(znacky),p:[...p].reverse()};
  const b={...podrobnostCesty({highway:'residential',surface:'asphalt',lanes:4}),p,vt:true};
  const ulice={trida:'minor',p,w:6},d={meta:{},roads:[ulice,{...ulice,p:[[0,-19],[0,19]]},
    {...ulice,trida:'path',podtrida:'cycleway'},{...ulice,most:true},{...ulice,sirkaZMapy:true}]};
  priradVozovky(d,[a,b]);
  assert.equal(ulice.w,5.7);
  assert.deepEqual(ulice.parkovani,[2,-1]);
  assert.deepEqual(ulice.chodnikZMapy,[-1,1]);
  assert.deepEqual(ulice.chodnikPovrch,[undefined,'brick']);
  assert.equal(ulice.dlazdeni,'sett');
  assert.equal(ulice.lit,'no');
  assert.equal(barvaUlice(ulice.dlazdeni)[0],-77);
  for(const t of d.roads.slice(1,4))assert.equal(t.dlazdeni,undefined);
  assert.equal(d.roads.at(-1).w,6);
  assert.deepEqual(barvaUlice('constructor',12,-3),[-3,12]);
  assert.equal(podrobnostCesty({...znacky,bridge:'yes'}),undefined);
});

test('Parkování na ulici patří jen na povolenou stranu včetně omezení u obslužné silnice',()=>{
  function auta(park,navic={}){
    const t={trida:'minor',w:9.1,p:[[-38,0],[38,0]],parkovani:park,...navic};
    t.rady=radyUlice(t,{mezi:24,lide:20000,stat:'CZE',vlevo:false});
    const data={origin,domy:[{x0:-20,z0:15,x1:20,z1:25}],trasy:[t],size:41,step:4,kod:new Uint8Array(41**2).fill(50)};
    return mistaStani(data,teren,()=>-Infinity,false,()=>2).flatMap(u=>u.auta());
  }
  assert.equal(auta([-1,-1]).length,0);
  assert.equal(auta([1,1],{zakaz:true}).length,0);
  assert.equal(auta([1,1],{trida:'service',podtrida:'driveway'}).length,0);
  for(const s of [-1,1]){
    const vozy=auta(s===1?[-1,1]:[1,-1]);
    assert(vozy.length>2 && vozy.every(a=>a.z*s>1));
  }
});

test('Doložený plot nerušíme kvůli souběhu s pěšinou. Branka uprostřed hrany nezdvojí vstup.',()=>{
  const d={meta:{},ploty:[{p:[[-21,0],[21,0]],druh:'fence',material:'wood',podmurovka:'stone',h:1.55}],
    branky:[{x:6,z:0,sirka:3}],hriste:[],hranicePozemku:[]};
  const ploty=[];
  const pesi={x:-21,z:1.3,dx:42,dz:0,len:42,w:2.26,trida:'path'};
  rozmisteniPlotu(d,[],{...volno,uCesty:()=>true,okoli:()=>[pesi]},(x,z,q)=>ploty.push(q));
  assert(d.meta.plotyMapa>34);
  assert(ploty.every(p=>p.druh==='latky' && p.podmurovka==='stone' && p.h===1.55));
  const telo=kolizePlotu(d.plotoveUseky);
  assert(!telo(6,0,6,.24));
  assert(telo(-5,0,6,.24));
  const {body}=vykresli([],true,ploty);
  assert(body.some(v=>v[4]===-71));
  assert(body.some(v=>v[4]===-6));
  const pes=obrys('garden',[obdelnik(21,8)],{plot:'wall'});
  const g={meta:{},hriste:[],hranicePozemku:[pes],branky:[{x:9,z:8,sirka:3}]};
  rozmisteniPlotu(g,[],volno,()=>{});
  const blok=kolizePlotu(g.plotoveUseky);
  assert(!blok(9,8,6,.24));
  assert(blok(0,-8,6,.24));
});

test('Ruské kolo má rozměr v metrech a nahradí jen části konstrukce. Maják tmavý útes nepohltí.',()=>{
  const p=obdelnik(24,2);
  const k={...zde('kolo'),p,h:52};
  const byt={p:obdelnik(4,5,0,7),levels:2,h:7};
  const data={mista:[k],buildings:[{p,spodek:25,h:27},byt],meta:{}};
  rozlisObrysy(data);
  assert.deepEqual(data.buildings,[byt]);
  assert(Math.abs(k.l-48)<.1);
  const m=rozmistit(data.mista);
  assert.equal(m[0].vyska,52);
  for(const detail of [true,false]){
    const {predmety,body}=vykresli(m,detail);
    assert.equal(predmety[0].typ,'kolo');
    assert(Math.max(...body.map(v=>v[1]))>55);
  }
  const q=obdelnik(9,8);
  const vez=rozmistit([{...zde('majak'),h:20}],[],[{p:q,...meze(q),y:22,vyska:5}]);
  assert.equal(vez[0].y,17);
  assert(vykresli(vez).body.some(v=>v[1]<=6));
  assert(vykresli(vez).body.some(v=>v[4]===-93));
  const omyl={mista:[zde('atrakce')],buildings:[byt]};
  rozlisObrysy(omyl);
  assert.deepEqual(omyl.buildings,[byt]);
  assert.equal(rozmistit(omyl.mista).length,0);
});

test('Výdejní stojany a přístřešek nahradí malou stavbu, sousední obytný dům zůstane',()=>{
  const byt={p:obdelnik(7,4,0,-13),h:8,levels:2};
  const data={mista:[zde('benzin')],buildings:[byt,{p:obdelnik(11,6),h:5}]};
  rozlisObrysy(data);
  assert.deepEqual(data.buildings,[byt]);
  assert(data.mista[0].pudorys);
  const m=rozmistit(data.mista);
  const {body}=vykresli(m);
  assert(body.some(v=>v[1]>11));
  assert(body.some(v=>v[1]<7 && v[1]>6));
  assert(body.every(v=>Math.abs(v[0])<11.1 && Math.abs(v[2])<6.1));
});

test('U celistvého obrysu ruského kola nevznikne uvnitř další stejně vysoká budova',()=>{
  const k={...zde('kolo'),p:obdelnik(28,11),h:112};
  const b={typ:'attraction',p:obdelnik(27,10),h:112};
  for(const [navic,n] of [[{},0],[{levels:12},1],[{h:38},1],[{typ:'office'},1]]){
    const data={buildings:[{...b,...navic}],mista:[{...k}]};
    rozlisObrysy(data);
    assert.equal(data.buildings.length,n);
  }
});

test('Odhad doplní volná místa uvnitř obrysu hřiště, mapované prvky nezastíní',()=>{
  const p=obdelnik(13,7),b=obrys('playground',[p],{osa:osy(p)});
  const m=rozmistit([],[b]);
  assert(m.length>=5);
  assert(m.every(a=>a.odhad && vBudove(b,a.x,a.z)));
  const mix=rozmistit([zde('pisek')],[b]);
  assert.equal(mix.filter(a=>!a.odhad).length,1);
  assert(mix.some(a=>a.odhad) && mix[0].druh==='pisek');
  assert(mix.slice(1).every(a=>Math.hypot(a.x,a.z)>2.25 && a.druh!=='pisek'));
  assert.equal(rozmistit([],[{...b,uvnitr:true}]).length,0);
  assert.equal(rozmistit([],[b],[],{...volno,voda:()=>2}).length,0);
  const odhad=rozmistit([{...zde('trh'),p}]);
  assert(odhad.length>4 && odhad.every(a=>a.odhad));
});

test('Jedna síť má konečné souřadnice pro každé vybavení a drží při přepnutí detailu',()=>{
  const druhy=['houpacka','skluzavka','pisek','domecek','vahadlo','prolezacka','tocidlo',
    'stanek','stolky','zavora','zabrana','zahony','metro','majak','benzin','odpad','kolotoc','volnyPad','pout','trh'];
  for(const druh of druhy){
    const data={};
    pripojMista(data,[zde(druh),zde(druh,.05,.05)]);
    assert.equal(data.mista.length,1);
    const m=rozmistit(data.mista);
    const detail=vykresli(m),daleko=vykresli(m,false);
    assert(detail.body.length>=30,druh);
    assert(detail.predmety.every(a=>a.typ===druh));
    assert(daleko.body.length<=detail.body.length);
    if(druh==='metro')assert(detail.body.some(v=>v[4]<-84.5 && v[4]>-85.5));
  }
});

test('Závora přeruší obslužnou komunikaci pro auta a nechá chodcům přístup po kraji',()=>{
  const dil={},data={meta:{},mista:[zde('zavora')],plotoveUseky:[]};
  const t={trida:'service',w:4},s={x:-12,z:0,dx:24,dz:0,len:24,w:4,trida:'service',trasa:t};
  rozmisteniMist(data,[],{...volno,okoli:()=>[s]},()=>dil,()=>{});
  assert(t.zakaz && t.chuzePovolena);
  const naraz=kolizePlotu(data.plotoveUseky);
  assert(naraz(0,0,6,.22));
  assert(!naraz(0,2.7,6,.22));
  assert(!naraz(0,0,7.22,.22));
});

test('Kolem stojanů se dá projet a od středu věže lze po přistání odejít',()=>{
  const dil={},data={meta:{},plotoveUseky:[],mista:[
    {...zde('majak'),pudorys:true,h:18,w:6,l:6,dx:1,dz:0},
    {...zde('benzin',30),pudorys:true,w:9,l:12,dx:1,dz:0}
  ]};
  rozmisteniMist(data,[],volno,()=>dil,()=>{});
  const naraz=kolizePlotu(data.plotoveUseky);
  assert(naraz(.1,0,6,.22));
  assert(!naraz(.1,0,6,.22,0,0));
  assert(naraz(27,0,6,.26));
  assert(!naraz(30,0,6,.26));
});
