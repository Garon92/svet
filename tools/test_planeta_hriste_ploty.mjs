// Malé umělé dlaždice a ručně zapsané objekty. Žádné síťové požadavky.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {doMapy,meze} from '../assets/planeta/prostor.js';
import {okrajeOSM,obrys,pripojArealy,staniVT,urlOkraje} from '../assets/planeta/arealy-data.js';
import {povrchoveParkovani,rozmisteni,vykresliArealy} from '../assets/planeta/arealy.js';
import {rozmisteniMist} from '../assets/planeta/mista.js';
import {rozmisteniPlotu,kolizePlotu} from '../assets/planeta/oploceni.js';
import {pripravSport} from '../assets/planeta/sport.js';
import {hracky,dotykHracek} from '../assets/planeta/detska-hriste.js';
import {zarizeni} from '../assets/planeta/mista-data.js';
import {priradProvoz} from '../assets/planeta/provoz.js';

const puvod=[-3.68,40.392];
const ctverec=(l,w=l)=>[[-l,-w],[l,-w],[l,w],[-l,w]];
const uzavri=p=>[...p,p[0]];
const sour=([x,z])=>{const [lon,lat]=doMapy(puvod,x,z);return {lon,lat}};
const cesta=(p,tags)=>({type:'way',tags,geometry:p.map(sour)});
const volno={teren:()=>5,voda:()=>0,okoli:()=>[],strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30};
const trasa={x:-45,z:0,dx:90,dz:0,len:90,w:2,trida:'path'};
function vzorek(vrstva,klic,hodnota,bod=false){
  const pole=(k,a)=>[k*8+2,a.length,...a];
  const text=(k,s)=>pole(k,new TextEncoder().encode(s));
  const geometrie=bod?[9,40,40]:[9,20,20,26,50,0,0,30,49,0,15];
  const prvek=[...pole(2,[0,0]),24,bod?1:3,...pole(4,geometrie)];
  return Uint8Array.from(pole(3,[...text(1,vrstva),...pole(2,prvek),...text(3,klic),
    ...pole(4,text(1,hodnota)),40,100,120,2]));
}
const precti=(...args)=>staniVT(vzorek(...args),(x,z)=>[x*100-20,z*100-20]);
const data=()=>({origin:puvod,meta:{},buildings:[],hriste:[],hranicePozemku:[],parkoviste:[],tribuny:[],pristavy:[]});

test('Plán dotazů dává hřištím i průchodům vlastní místo a nepřekračuje celkový limit',()=>{
  const text=new URL(urlOkraje(puvod)).searchParams.get('data');
  assert.match(text,/building_passage\];out geom qt 118;/);
  assert.match(text,/nw\[playground\];\);out geom qt 115;/);
  const celkem=Array.from(text.matchAll(/qt (\d+);/g),a=>Number(a[1])).reduce((x,y)=>x+y);
  assert(celkem>0 && celkem<=1800);
  assert.equal(okrajeOSM(puvod,{elements:Array(1801).fill({type:'node'})}).length,0);
});

test('Shortbread dodá obrys a samostatný bod. Bod uvnitř obrysu nezdvojí park a přednost má detailní polygon',()=>{
  const [a]=precti('land','kind','playground'),[b]=precti('pois','leisure','playground',true);
  assert(a.vt && a.typ==='playground' && b.druh==='hriste');
  const svet=data();
  const osm=obrys('playground',[ctverec(14,11)],{osm:true});
  pripojArealy(svet,{pole:[a,b,osm,{...b,x:43}]});
  assert.deepEqual(svet.hriste,[osm]);
  assert.deepEqual(svet.bodyHrist,[{x:43,z:0}]);
  pripravSport(svet);
  const dil={arealy:[],oploceni:[],mista:[]};
  rozmisteni(svet,[],volno,()=>dil);
  assert.equal(svet.meta.uzitecnaMista.length,2);
  assert(svet.meta.uzitecnaMista.every(b=>b.odhad && b.typ==='hriste'));
  assert.equal(dil.mista.filter(a=>a.x>20).length,1);
  assert.equal(dil.arealy.filter(b=>b.typ==='playground').length,1);
});

test('Vybavení má přednost, jedno zakreslené pískoviště nepotlačí zbývající atrakce',()=>{
  const svet=data();
  const c=obrys('playground',[ctverec(15,10)]);
  svet.hriste=[c];
  pripravSport(svet);
  for(const n of [1,3]){
    svet.mista=[{x:0,z:0,druh:'pisek'},{x:-6,z:0,druh:'pruzina'},{x:6,z:0,druh:'kladina'}].slice(0,n);
    const dil={mista:[]};
    const cile=rozmisteniMist(svet,[],volno,()=>dil,()=>{});
    assert.equal(cile.length,1);
    assert.equal(cile[0].odhad,false);
    assert.equal(svet.meta.hrackyMapa,n);
    assert.equal(svet.meta.hrackyOdhad,n===3?0:3);
    for(let i=0;i<dil.mista.length;i++){
      const a=dil.mista[i];
      for(const b of dil.mista.slice(0,i))assert(!dotykHracek(a,b));
    }
  }
});

test('Bod hřiště při výpadku obrysu respektuje vozovku, pěšinu, střechu i vodu',()=>{
  for(const ctx of [{voda:()=>1},{okoli:()=>[trasa]},{strecha:()=>9}]){
    const svet=data(),dil={mista:[]};
    svet.bodyHrist=[{x:0,z:0}];
    assert.deepEqual(rozmisteniMist(svet,[],{...volno,...ctx},()=>dil,()=>{}),[]);
    assert.equal(dil.mista.length,0);
  }
});

test('Všech jedenáct druhů hraček má skutečné trojúhelníky v obou úrovních detailu',()=>{
  assert.equal(zarizeni({playground:'spring_rider'}).druh,'pruzina');
  assert.equal(zarizeni({playground:'climbing_net'}).druh,'sit');
  assert.equal(zarizeni({playground:'balancebeam'}).druh,'kladina');
  assert.equal(zarizeni({playground:'trampoline'}).druh,'trampolina');
  const svet=data(),dil={arealy:[],oploceni:[],mista:[],stani:[]};
  svet.mista=Object.keys(hracky).map((druh,i)=>({x:i*9,z:0,druh}));
  rozmisteniMist(svet,[],volno,()=>dil,()=>{});
  assert.equal(dil.mista.length,11);
  for(const detail of [false,true]){
    const predmety=[];
    let n=0;
    vykresliArealy(dil,detail,(...v)=>{n++;assert(v.every(Number.isFinite))},c=>c,volno.teren,predmety,()=>n/3);
    assert.equal(n%3,0);
    assert.equal(predmety.length,11);
    assert(predmety.every(a=>a.do>a.od));
  }
});

test('Zakreslená branka uprostřed hrany je jediným průchodem. Souběžná pěšina plot neodstraní',()=>{
  const svet=data(),useky=[];
  svet.hriste=[obrys('playground',[ctverec(14,9)],{plot:'fence'})];
  svet.branky=[{x:7,z:9,druh:'gate',sirka:2.4}];
  const soubezne={...volno,uCesty:(x,z)=>z< -8,okoli:()=>[{...trasa,z:-9}]};
  rozmisteniPlotu(svet,[],soubezne,(x,z,q)=>useky.push(q));
  const kolize=kolizePlotu(svet.plotoveUseky);
  assert(!kolize(7,9,5,.24,7,8));
  assert(kolize(0,-9,5,.24,0,-8));
  assert(kolize(0,9,5,.24,0,8));
  assert(useky.some(a=>a.brana0) && useky.some(a=>a.brana1));
  assert(svet.meta.plotyMapa>=88 && svet.meta.plotyMapa<=91);
});

test('Na podrobně mapovaném pozemku hra nepřidá vlastní plot a odmítne druhou zeď ve stejné stopě',()=>{
  const p=ctverec(5,4),d={p,...meze(p),vyska:6,stit:true};
  const svet=data();
  const ploty=okrajeOSM(puvod,{elements:[
    cesta([[-20,14],[20,14]],{barrier:'fence',fence_type:'picket','fence:base':'brick'}),
    cesta([[-20,19],[20,19]],{barrier:'wall',name:'Graffiti ukázka'}),
    cesta([[-20,22],[20,22]],{barrier:'fence',fence_type:'chain_link',material:'wood'}),
  ]});
  assert(!JSON.stringify(ploty).includes('ukázka'));
  pripojArealy(svet,{pole:ploty,metriky:{detailyOSM:3}});
  svet.hranicePozemku=[obrys('school',[ctverec(14,12)])];
  const useky=[];
  rozmisteniPlotu(svet,[d],{...volno,okoli:()=>[{...trasa,trida:'minor',trasa:{},z:17,w:5}]},(x,z,q)=>useky.push(q));
  assert(d.bezPlotu);
  assert.equal(svet.meta.plotyOdhad,0);
  assert.equal(svet.meta.plotyMapa,120);
  assert(useky.some(q=>q.druh==='latky' && q.podmurovka==='brick'));
  assert(useky.some(q=>q.druh==='wall' && q.malba));
  assert(useky.some(q=>q.druh==='fence'));
});

test('Podzemní parkoviště potlačí neurčitou značku z druhé vrstvy. Rampu odlišíme od průjezdu',()=>{
  const p=ctverec(57),b=obrys('parking',[p],{vt:true});
  const svet=data();
  pripojArealy(svet,{pole:[b,...okrajeOSM(puvod,{elements:[
    cesta(uzavri(p),{amenity:'parking',parking:'underground'})
  ]})]});
  assert.deepEqual(svet.parkoviste,[]);
  assert(!povrchoveParkovani(b,()=>[trasa]));
  assert(!povrchoveParkovani(b,()=>[{...trasa,z:55,trida:'service'}]));
  assert(povrchoveParkovani(b,()=>[{...trasa,trida:'service'}]));
  assert(povrchoveParkovani({...b,osm:true},()=>[]));
});

test('Areál školy pokryje jen půdorys uvnitř. Školní pavilon si ponechá skutečný počet pater',()=>{
  const svet=data(),a={p:ctverec(8,5),h:13,levels:4},b={p:ctverec(22,9),h:10};
  svet.buildings=[a,b];
  pripojArealy(svet,{pole:precti('sites','kind','school')});
  priradProvoz(svet);
  assert.equal(a.typ,'school');
  assert.equal(a.levels,4);
  assert(a.odhadZony && !b.odhadZony);
});
