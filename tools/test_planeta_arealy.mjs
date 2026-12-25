// Jednotky jsou místní metry. Žádný ze zdrojů se při testu nekontaktuje.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import {
  obrys, urlSport, urlOkraje, dlazdiceStani, staniVT, zDlazdice, sportEsri,
  okrajeOSM, podrobneArealy, pripojArealy, SERVERY_OSM
} from '../assets/planeta/arealy-data.js';
import { mola, rozmisteni, vykresliArealy } from '../assets/planeta/arealy.js';
import { rozmisteniPlotu, kolizePlotu } from '../assets/planeta/oploceni.js';
import { rozlisChodniky, zkratSchody, povrchArealu } from '../assets/planeta/chodniky.js';
import { rozmerHriste, pripravSport, srovnejHriste, lajny, misto, kurty, drahy } from '../assets/planeta/sport.js';
import { doMapy, metry, meze, vBudove } from '../assets/planeta/prostor.js';
import { povrchCesty } from '../assets/planeta/meritko.js';
import { pohyb } from '../assets/planeta/pohyb.js';

const puvod=[14.421032,50.087246];
const blizko=(x,y,e=.00001)=>assert.ok(Math.abs(x-y)<e,x+' ≠ '+y);
function obdelnik(l,w,x=0,z=0,uhel=0){
  const osa={x,z,dx:Math.cos(uhel),dz:Math.sin(uhel)};
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>misto(osa,l*u/2,w*v/2));
}
const uzavri=p=>[...p,p[0]];
const gps=p=>doMapy(puvod,...p);
const sour=p=>{ const [lon,lat]=gps(p); return {lon,lat}; };
const cesta=(p,tags)=>({type:'way',geometry:p.map(sour),tags});
const uzel=(p,tags)=>({type:'node',...sour(p),tags});
const hriste=(l,w,navic)=>obrys('pitch',[obdelnik(l,w)],navic);
const svet=()=>({meta:{},hriste:[],parkoviste:[],hranicePozemku:[],buildings:[],domy:[],
  trasy:[],stani:[],tribuny:[],size:41,step:4,heights:new Float32Array(41**2).fill(5)});
const volno={teren:()=>5,voda:()=>0,uCesty:()=>false,strecha:()=>-Infinity,okoli:()=>[],typ:()=>30};

test('Vodopád z mapy najdeme v celém výřezu a jméno dítě přečte',()=>{
  const dotaz=new URL(urlOkraje(puvod)).searchParams.get('data');
  const [,jih,zapad,sever,vychod]=dotaz.match(/nw\[waterway=waterfall\]\(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\);out geom qt 20;$/).map(Number);
  blizko((sever-jih)*111320,2300,3);
  blizko((vychod-zapad)*metry(puvod[1]),2300,3);
  const vodopad={waterway:'waterfall'};
  const pole=okrajeOSM(puvod,{elements:[
    uzel([900,-300],{...vodopad,name:'那智滝','name:en':'Nachi Falls',height:'133 m',width:'13'}),
    cesta([[10,0],[14,0],[18,0]],{...vodopad,name:'Slap'}),
    uzel([1900,0],vodopad),uzel([5,5],{waterway:'river'})]});
  assert.deepEqual(pole.map(({typ,nazev,vyska,sirka})=>({typ,nazev,vyska,sirka})),
    [{typ:'vodopad',nazev:'Nachi Falls',vyska:133,sirka:13},{typ:'vodopad',nazev:'Slap',vyska:0,sirka:0}]);
  blizko(pole[0].x,900,1); blizko(pole[1].x,14,1);
  const data=svet();
  pripojArealy(data,{pole});
  assert.equal(data.vodopadyMapy.length,2);
});

test('Výřezy používají společné zaokrouhlení, nepřekročí datovou hranici ani polární mez',()=>{
  const blizky=[14.421202,50.087478];
  for(const url of [urlSport,urlOkraje]){
    assert.equal(url(puvod),url(blizky));
    assert.notEqual(url(puvod),url([14.429,50.088]));
    assert.equal(new URL(url(puvod)).protocol,'https:');
    assert.equal(url([179.99999,0]),undefined);
    assert.equal(url([-179.99999,0]),undefined);
    assert.equal(url([0,86]),undefined);
  }
  const dotaz=new URL(urlSport(puvod)).searchParams;
  const [x,z,u,v]=dotaz.get('geometry').split(',').map(Number);
  blizko((x+u)/2,14.42);
  blizko((z+v)/2,50.088);
  blizko((u-x)*metry(50.088),2200,2);
  blizko((v-z)*111320,2200,2);
  assert(!/name|address|phone|email/i.test(dotaz.get('outFields')));
  assert.deepEqual(dlazdiceStani(blizky).map(d=>d.url),dlazdiceStani(puvod).map(d=>d.url));
  assert.deepEqual(dlazdiceStani([0,-88]),[]);
});

test('Podrobnosti ulic a parkovišť se načtou pro celý výřez a dlaždice se nepřekrývají',()=>{
  for(const [lon,lat] of [puvod,[139.65,35.646],[18.07,59.33],[36.825,-1.284],[179.9995,-17.8],[-179.9995,66]]) {
    const dlazdice=dlazdiceStani([lon,lat]);
    assert(dlazdice.length>=1 && dlazdice.length<=9,String(dlazdice.length));
    assert.equal(new Set(dlazdice.map(d=>d.url)).size,dlazdice.length);
    assert(dlazdice.every(d=>/\/14\/\d+\/\d+$/.test(d.url)));
    // Místo přistání leží v první dlaždici, každý další bod výřezu právě v jedné.
    const v=(d,x,z)=>x>=d.box[0] && z>=d.box[1] && x<d.box[2] && z<d.box[3];
    assert(v(dlazdice[0],0,0));
    const dosah=lat>62 ? 900 : 1150;
    for(let x=-1140;x<1150;x+=190) for(let z=-1140;z<1150;z+=190) {
      const kolik=dlazdice.filter(d=>v(d,x,z)).length;
      assert(kolik===1 || !kolik && Math.max(Math.abs(x),Math.abs(z))>dosah,[lat,x,z,kolik].join(' '));
    }
  }
});

test('Esri zachová pootočené obrysy i otvory, odliší halu a zahodí jiné vlastnosti',()=>{
  const geo=p=>uzavri(p).map(gps);
  const stadion={properties:{leisure:'stadium',building:'yes',name:'Nepřenášet'},
    geometry:{type:'Polygon',coordinates:[geo(obdelnik(165,114)),geo(obdelnik(120,76))]}};
  const haly={properties:{leisure:'sports_hall',sport:'tennis;basketball',surface:'wood',building:'yes'},
    geometry:{type:'MultiPolygon',coordinates:[[geo(obdelnik(28,16,130,0,.4))],[geo(obdelnik(28,16,130,30))]]}};
  const pole=sportEsri(puvod,{features:[stadion,haly,{...stadion,properties:{leisure:'park'}}]});
  assert.equal(pole.length,3);
  assert(!JSON.stringify(pole).includes('Nepřenášet'));
  assert.equal(pole[0].p.length,4);
  assert(!vBudove(pole[0],0,0) && vBudove(pole[0],69,0));
  assert.equal(pole[1].sport,'tennis');
  assert.equal(pole[1].povrch,'wood');
  blizko(rozmerHriste(pole[1]).l,28);
  const data=svet();
  pripojArealy(data,{pole});
  assert.equal(data.haly.length,2);
  assert.equal(data.hriste.length,1);
  assert.equal(data.hriste[0].typ,'stadium');
  assert.deepEqual(sportEsri(puvod,{features:Array(551).fill(stadion)}),[]);
});

test('OSM rozliší hlavní vstup, branku, zeď, nábřeží, chodníky a jejich parametry',()=>{
  const p=[[-10,0],[10,0]];
  const elements=[uzel([0,0],{barrier:'gate'}),uzel([1,1],{entrance:'main',name:'Nepřenášet'}),
    uzel([3,5],{entrance:'emergency'}),uzel([6,0],{entrance:'exit'}),uzel([9,0],{entrance:'yes',indoor:'yes'}),
    cesta(p,{barrier:'wall',height:'1.85'}),cesta(p,{man_made:'quay'}),cesta(p,{barrier:'wall',tunnel:'yes'}),
    cesta(p,{highway:'residential',sidewalk:'right'}),cesta(p,{footway:'sidewalk',width:'2.25',surface:'asphalt'})];
  const pole=okrajeOSM(puvod,{elements});
  assert(!JSON.stringify(pole).includes('Nepřenášet'));
  const d=svet();
  pripojArealy(d,{pole});
  assert.equal(d.ploty.length,2);
  assert.equal(d.ploty.find(p=>p.druh==='wall').h,1.85);
  assert.equal(d.branky.length,1);
  assert.equal(d.vstupy.length,1);
  assert.equal(d.vstupy[0].typ,'main');
  blizko(d.vstupy[0].x,1);
  assert.equal(d.chodniky.find(q=>q.typ==='strana').strana,'right');
  assert.equal(d.chodniky.find(q=>q.typ==='chodnik').sirka,2.25);
  assert.deepEqual(okrajeOSM(puvod,{elements,remark:'timeout'}),[]);
});

test('Plošné parkoviště dovolí výslovné no, vynechá garáž, otevřenou linii a patro',()=>{
  const p=obdelnik(24,16), parking={amenity:'parking',parking:'surface',indoor:'no',tunnel:'no'};
  const elements=[cesta(uzavri(p),{...parking,covered:'no',building:'no'}),cesta(p,parking),
    cesta(uzavri(p),{...parking,building:'yes'}),cesta(uzavri(p),{...parking,covered:'yes'}),
    cesta(uzavri(p),{...parking,parking:'multi-storey'})];
  const vyloucene=okrajeOSM(puvod,{elements:elements.slice(1)});
  assert.equal(vyloucene.length,3);
  assert(vyloucene.every(a=>a.typ==='garaz'));
  const pole=okrajeOSM(puvod,{elements:[elements[0]]});
  assert.equal(pole.length,1);
  assert.equal(pole[0].typ,'parking');
  assert.equal(pole[0].p.length,4);
  const data=svet();
  pripojArealy(data,{pole:[...pole,obrys('parking',[p],{vt:true})]});
  assert.equal(data.parkoviste.length,1);
  assert(data.parkoviste[0].osm);
});

// Nejmenší vlastní dlaždice MVT s polygonem [10,10] až [35,25].
// Všechna použitá čísla v tomto vzorku se vejdou do jednoho varintu.
function vzorekVT(druh){
  const pole=(k,a)=>[k*8+2,a.length,...a];
  const text=(k,s)=>pole(k,new TextEncoder().encode(s));
  const geometrie=[9,20,20,26,50,0,0,30,49,0,15];
  const prvek=[...pole(2,[0,0]),24,3,...pole(4,geometrie)];
  return Uint8Array.from(pole(3,[...text(1,'sites'),...pole(2,prvek),...text(3,'kind'),
    ...pole(4,text(1,druh)),40,100,120,2]));
}

test('Shortbread odliší parkování od školního areálu a zachová osy i měřítko',()=>{
  const prevod=(a,b)=>[a*100-20,b*100-30];
  const [b]=staniVT(vzorekVT('parking'),prevod);
  assert(b.vt);
  assert.deepEqual(meze(b.p),{x0:-10,z0:-20,x1:15,z1:-5});
  const [a]=staniVT(vzorekVT('school'),prevod);
  assert.equal(a.typ,'instituce');
  assert.equal(a.druh,'school');
  assert.deepEqual(staniVT(vzorekVT('other'),prevod),[]);
});

test('Každá dlaždice přispěje jen tím, co leží uvnitř ní',()=>{
  const prevod=(a,b)=>[a*100-20,b*100-30];
  const [a]=staniVT(vzorekVT('parking'),prevod,[-1280,-1280,5,1280]),[b]=staniVT(vzorekVT('parking'),prevod,[5,-1280,1280,1280]);
  assert.deepEqual([meze(a.p),meze(b.p)],[{x0:-10,z0:-20,x1:5,z1:-5},{x0:5,z0:-20,x1:15,z1:-5}]);
  assert.deepEqual(staniVT(vzorekVT('parking'),prevod,[40,-1280,1280,1280]),[]);
});

test('Chyba dvou podkladů nevyřadí třetí a žádný dotaz neposílá cookies',async t=>{
  const volani=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    volani.push({url,options});
    if(url===urlSport(puvod)) return Response.json({features:[{properties:{leisure:'pitch',sport:'soccer'},
      geometry:{type:'Polygon',coordinates:[uzavri(obdelnik(100,67)).map(gps)]}}]});
    if(url===dlazdiceStani(puvod)[0].url) return new Response('nečitelná dlaždice',{status:503});
    throw new Error('Zkušební výpadek');
  });
  const a=await podrobneArealy(puvod,Promise.resolve({}));
  assert.equal(a.pole.length,1);
  assert.equal(a.pole[0].sport,'soccer');
  assert.equal(volani.length,new Set(volani.map(t=>t.url)).size);
  assert(volani.every(t=>t.options.credentials==='omit'));
});

test('Při výpadku mapového serveru se hra zeptá dalšího, jinak stačí jediný dotaz',async t=>{
  const plot=JSON.stringify({elements:[{id:1,...cesta([[-5,20],[5,20]],{barrier:'fence'})}]}), ok=()=>new Response(plot,{headers:{'content-type':'application/json'}});
  const html=()=>new Response('<html>Error: runtime error</html>',{headers:{'content-type':'text/html'}});
  const mlci=(_,{signal})=>new Promise((_,ne)=>signal.addEventListener('abort',()=>ne(signal.reason)));
  for(const [jmeno,odpovedi,dotazu] of [['vše v pořádku',[ok],1],['první selže',[()=>{throw new TypeError('Failed to fetch');},ok],2],
    ['první mlčí, druhý vrátí chybu',[mlci,html,ok],3],['nikdo neodpoví',[mlci,html,()=>new Response('',{status:502})],3]]){
    const osloveni=[];
    t.mock.method(globalThis,'fetch',async(url,volby)=>{
      const i=SERVERY_OSM.indexOf(new URL(url).hostname);
      if(i<0) throw new Error('Jiná služba');
      osloveni.push(i);
      return odpovedi[i](url,volby);
    });
    const a=await podrobneArealy(puvod,Promise.resolve({}));
    assert.deepEqual(osloveni,[...Array(dotazu).keys()],jmeno);
    assert.equal(a.pole.length,odpovedi.includes(ok)?1:0,jmeno);
  }
});

test('Výřez omezuje geometrii na vlastní dlaždici a nepřebije přesnější druh sportu',()=>{
  const vrstva=prvky=>({length:prvky.length,feature:i=>prvky[i],extent:100});
  const prvek=(typ,trida,p)=>({type:typ,properties:{class:trida},loadGeometry:()=>[p.map(([x,y])=>({x,y}))]});
  const vrstvy={
    landuse:vrstva([prvek(3,'pitch',uzavri(obdelnik(30,18)))]),
    transportation:vrstva([prvek(2,'pier',[[-30,4],[30,4]])]),
    poi:vrstva([prvek(1,'ferry_terminal',[[0,0]]),prvek(1,'marina',[[10,2]])])
  };
  const pozemky=zDlazdice(vrstvy,p=>[p.x,p.y],[-10,-10,10,10]);
  assert.equal(pozemky.length,3);
  assert.equal(pozemky.find(t=>t.typ==='pitch').x1,10);
  assert.deepEqual(pozemky.find(t=>t.typ==='molo').p,[[-10,4],[10,4]]);
  const data={...svet(),pozemky};
  pripojArealy(data,{pole:[hriste(30,18,{esri:true,sport:'futsal'})]});
  assert.equal(data.hriste.length,1);
  assert.equal(data.hriste[0].sport,'futsal');
  assert.equal(data.pristavy.length,2);
});

const ulice=(p=[[-65,0],[65,0]])=>({p,w:6,trida:'minor'});
const pesi=(p,podtrida='footway')=>({p,w:1.55,trida:'path',podtrida});

test('Chodník má stejnou světovou stranu i při opačném směru mapové čáry, včetně výšky obruby',()=>{
  const sever=[[-35,0],[35,0]];
  for(const p of [sever,sever.slice().reverse()]){
    const t=ulice(p);
    rozlisChodniky({roads:[t],chodniky:[{typ:'strana',strana:'left',p:sever}]});
    const vyska=povrchCesty({...svet(),trasy:[t]});
    assert(vyska(0,-4)>.12);
    assert.equal(vyska(0,4),0);
    blizko(vyska(0,0),.048);
  }
  for(const t of [{...ulice(),trida:'motorway'},{...ulice(),bezPesich:true},{...ulice(),podtrida:'parking_aisle'}]){
    rozlisChodniky({roads:[t]});
    assert.deepEqual(t.kraje[1],[0,0]);
  }
});

test('Schody končí u kraje ulice, ne uprostřed vozovky',()=>{
  const schody=p=>({p,w:2,trida:'path',podtrida:'steps'}), silnice=ulice([[-35,0],[35,0]]);
  silnice.w=6; silnice.kraje=[,[1.53,0]];
  // Na severní straně je chodník, na jižní ne. Směr čáry schodů na výsledku nic nemění.
  for(const [z,mez] of [[-9,-4.53],[9,3]]) for(const obratit of [false,true]) {
    const p=[[2,0],[2,z]], s=schody(obratit ? p.reverse() : p);
    zkratSchody([silnice,s]);
    const konec=s.p.map(b=>b[1]).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
    assert(Math.abs(konec)>=Math.abs(mez) && Math.abs(konec)<Math.abs(mez)+.3,`konec ${konec}, okraj ${mez}`);
    blizko(Math.max(...s.p.map(b=>Math.abs(b[1]))),9);
  }
  // Schody mimo ulici, na mostě nad ní ani krátký kousek se nemění na kvádr.
  const mimo=schody([[2,-20],[2,-9]]), nad={...schody([[2,0],[2,-9]]),vrstva:1}, kousek=schody([[2,0],[2,-4.7]]);
  zkratSchody([silnice,mimo,nad,kousek]);
  assert.deepEqual(mimo.p,[[2,-20],[2,-9]]);
  assert.deepEqual(nad.p,[[2,0],[2,-9]]);
  assert.equal(kousek.podtrida,'footway');
});

test('Souběžná pěší cesta nahradí chodník na své straně, cyklostezka ani krátký překryv jej nesmažou',()=>{
  for(const p of [[[-35,-4],[35,-4]],[[35,-4],[-35,-4]]]){
    const t=ulice(),chodnik=pesi(p);
    rozlisChodniky({roads:[t,chodnik],chodniky:[{typ:'chodnik',p,sirka:2.36,povrch:'asphalt'}]});
    assert.deepEqual(t.kraje[1],[0,1.53]);
    assert(chodnik.chodnik);
    assert.equal(chodnik.w,2.36);
    assert.equal(chodnik.dlazdeni,'asphalt');
    const vyska=povrchCesty({...svet(),trasy:[t,chodnik]});
    blizko(vyska(0,-4),.115);
    // Měřená šířka má na obou stranách 9,5 cm široký sklon obruby.
    // Samostatný chodník zůstává pochozí i nad mapovanou dlažbou.
    const chod=povrchCesty({...svet(),trasy:[chodnik],kod:new Uint8Array(41**2).fill(102)});
    for(const s of [-1,1]){
      const okraj=-4+s*chodnik.w/2;
      blizko(chod(0,okraj-s*.095),.115);
      blizko(chod(0,okraj-s*.0475),(.115+.026)/2);
      blizko(chod(0,okraj-s*.000001),.026);
      assert.equal(chod(0,okraj+s*.01),0);
    }
    assert(vyska(0,4)>.12);
  }
  const t=ulice(),rovnobezne=[[-30,-4],[30,-4]];
  rozlisChodniky({roads:[t,pesi(rovnobezne,'cycleway'),{...pesi(rovnobezne),most:true},pesi([[0,-12],[0,12]]),
    ...Array.from({length:10},()=>pesi([[-1.2,-4],[1.2,-4]]))]});
  const vyska=povrchCesty({...svet(),trasy:[t]});
  assert(vyska(30,-4)>.12 && vyska(-40,4)>.12);
});

test('Průchozí branka, pevný plot a únik od zdi odpovídají výšce hráče při skutečném pohybu',()=>{
  const d=svet(),casti=[];
  d.ploty=[{p:[[-22,0],[22,0]],druh:'fence',material:'wood',h:2.1}];
  d.branky=[{x:0,z:0}];
  rozmisteniPlotu(d,[],volno,(x,z,b)=>casti.push(b));
  assert(casti.length>2 && casti.every(b=>b.druh==='latky' && !b.odhad));
  assert(d.meta.plotyMapa>34 && d.meta.plotyMapa<44);
  assert.equal(d.meta.plotyOdhad,0);
  const naraz=kolizePlotu(d.plotoveUseky);
  assert(!naraz(0,0,5,.25));
  assert(naraz(8,.1,5,.25));
  assert(!naraz(8,.1,7.2,.25));
  assert(!naraz(8,.2,5,.25,8,.1));
  assert(naraz(8,.1,5,.25,8,.2));
  for(const x of [0,8]){
    const f=pohyb(d,[x,3],0,assert.fail);
    f.krok(2,0,1,0,true);
    assert(f.p.stoji && (x===0 ? f.p.z< -2 : f.p.z>.2 && f.p.z<.4));
  }
});

test('Odhadovaná hranice areálu není mezi zakreslenými ploty ani nekopíruje šev dlaždice',()=>{
  const d=svet(),useky=[];
  d.hranicePozemku=[obrys('school',[obdelnik(32,20)],{box:[-16,-100,100,100]})];
  rozmisteniPlotu(d,[],{...volno,uCesty:(x,z)=>Math.abs(z)<2},(x,z,b)=>useky.push(b));
  assert(d.meta.plotyOdhad>35 && d.meta.plotyMapa===0);
  assert(useky.length>0 && useky.every(b=>b.odhad));
  assert(!useky.some(b=>b.a[0]===-16 && b.b[0]===-16));
  assert(!useky.some(b=>b.a[1]*b.b[1]<0));
  assert.equal(d.plotoveUseky.length,0);
  assert(!kolizePlotu(d.plotoveUseky)?.(16,6,5,.25));
});

test('Odhadnutý plot nestojí u místa přistání, zakreslený v mapě zůstane',()=>{
  const spawn=[0,34], daleko=b=>Math.hypot((b.a[0]+b.b[0])/2-spawn[0],(b.a[1]+b.b[1])/2-spawn[1]);
  const odhad=svet(),mapa=svet(),a=[],b=[];
  odhad.spawn=mapa.spawn=spawn;
  odhad.hranicePozemku=[obrys('school',[obdelnik(120,60)])];
  rozmisteniPlotu(odhad,[],volno,(x,z,q)=>a.push(q));
  assert(a.length>10 && a.every(q=>q.odhad && daleko(q)>10),'odhadnutý plot stojí hráči před očima');
  mapa.ploty=[{p:[[-60,30],[60,30]],druh:'fence'}];
  rozmisteniPlotu(mapa,[],volno,(x,z,q)=>b.push(q));
  assert(b.some(q=>!q.odhad && daleko(q)<8));
});

test('Molo leží na hladině, výšku paluby při pohybu neovlivní hloubka vody',()=>{
  const pristav=[{typ:'molo',p:[[0,0],[20,0]]}];
  const more=mola(pristav,x=>-8-x,()=>0);
  assert(more.length===1 && more[0].y>0);
  const d={...svet(),mola:more};
  d.heights.fill(-25);
  const pohybPoMole=pohyb(d,[4,0],90,assert.fail);
  pohybPoMole.krok(1,0,1,0,true);
  assert(pohybPoMole.p.stoji && !pohybPoMole.p.leti);
  blizko(pohybPoMole.p.y,more[0].y);
  const jezero=mola(pristav,x=>12-x*.5,x=>5+x*.5);
  blizko(jezero[0].y,17+more[0].y);
  const povrch=povrchArealu({mola:jezero});
  blizko(povrch(12,0),jezero[0].y);
  assert.equal(povrch(12,1.8),-Infinity);
  assert.equal(mola(pristav,()=>9,()=>0).length,0);
});

function vybaveni(b,detail=true){
  const cary=[],tyce=[],site=[];
  lajny(b,detail,{cara:(...q)=>cary.push(q),tyc:(...q)=>tyce.push(q),sit:(...q)=>site.push(q)});
  return {cary,tyce,site};
}

test('Rozměry pootočeného hřiště, fotbalové branky a výslovný druh sportu',()=>{
  const d=svet(),b=obrys('pitch',[obdelnik(106,68,6,-12,.74)]);
  d.hriste=[b];
  pripravSport(d);
  blizko(b.osa.x,6);
  blizko(b.osa.z,-12);
  blizko(b.osa.l,106);
  blizko(b.osa.w,68);
  assert.equal(b.osa.sport,'soccer');
  assert.equal(d.tribuny.length,0);
  const {cary,tyce,site}=vybaveni(b);
  assert(cary.length>30 && tyce.length===4 && site.length>=4);
  assert(tyce.every(([p])=>vBudove(b,...p)));
  assert.equal(vybaveni(b,false).tyce.length,0);
  assert.equal(rozmerHriste({...b,sport:'rugby'}).sport,'rugby');
  assert.equal(rozmerHriste({...b,diry:[obdelnik(30,18)]}).sport,undefined);
  assert.equal(rozmerHriste(hriste(28,15)).sport,'basketball');
});

test('Více tenisových kurtů se vejde do společného obrysu včetně otočené řady',()=>{
  for(const [l,w,n] of [[35,52.5,3],[70,35,4]]){
    const b=obrys('pitch',[obdelnik(l,w,14,-3,.61)],{sport:'tennis'});
    b.osa=rozmerHriste(b);
    const pole=kurty(b.osa);
    assert.equal(pole.length,n);
    assert(pole.every(a=>vBudove(b,a.x,a.z)));
    assert.equal(vybaveni(b).site.length,n);
  }
  assert(!kurty(rozmerHriste(hriste(35,52.5,{sport:'multi'}))));
});

test('Ovál kreslí dráhy uvnitř obou okrajů i při opačném pořadí vrcholů',()=>{
  const oval=(a,b)=>Array.from({length:48},(_,i)=>[a*Math.cos(i*Math.PI/24),b*Math.sin(i*Math.PI/24)]);
  for(const p of [oval(85,45),oval(85,45).reverse()]){
    const b=obrys('track',[p,oval(75,35)]);
    b.osa=rozmerHriste(b);
    const cary=[];
    drahy(b,(a,c)=>cary.push(a,c));
    const vnitrni=cary.slice((p.length+b.diry[0].length)*2);
    assert(vnitrni.length>p.length && vnitrni.every(p=>vBudove(b,...p)));
  }
});

test('Hřiště vyrovná drobné zvlnění, ponechá vodu i velký svah',()=>{
  const d=svet();
  d.hriste=[hriste(90,60)];
  pripravSport(d);
  const k=(d.heights.length-1)/2;
  d.heights[k]=8.6;
  d.heights[k+1]=7;
  d.heights[k+2]=-1;
  d.heights[k+14]=7;
  d.cover=new Uint8Array(d.heights.length);
  d.cover[k+1]=80;
  srovnejHriste(d);
  blizko(d.heights[k],5.8);
  assert.equal(d.heights[k+1],7);
  assert.equal(d.heights[k+2],-1);
  assert.equal(d.heights[k+14],7);
  d.heights[k]=18;
  srovnejHriste(d);
  assert.equal(d.heights[k],18);
});

function sestav(d,ctx=volno){
  const dil={arealy:[],oploceni:[],stani:[]};
  pripravSport(d);
  const zabira=rozmisteni(d,[],ctx,()=>dil);
  return {dil,zabira};
}
function sit(dil,detail=true){
  let n=0;
  const predmety=[];
  vykresliArealy(dil,detail,(x,y,z,c,u=-1,v=0)=>{
    assert([x,y,z,c,u,v].every(Number.isFinite));
    n++;
  },c=>c,volno.teren,predmety,()=>n/3);
  assert.equal(n%3,0);
  assert(n>0 && n<600000);
  for(const p of predmety) assert(Number.isInteger(p.od) && p.od>=0 && p.od<p.do && p.do<=n/3);
  return {predmety,n};
}

test('Prstenec stadionu vytvoří pochozí tribuny s průchody a ponechá volný střed',()=>{
  const d=svet();
  d.hriste=[hriste(105,68),obrys('stadium',[obdelnik(184,134)])];
  const kruh=obrys('stadium',[obdelnik(180,130),obdelnik(120,84)]);
  d.buildings=[kruh];
  const {dil,zabira}=sestav(d);
  assert(kruh.prstenec && d.hriste[0].stadion);
  assert.equal(d.tribuny.length,1);
  assert(zabira(0,0));
  const vyska=povrchArealu(d),t=d.tribuny[0],n=Math.ceil(t.sirka/.86);
  assert.equal(vyska(0,0),-Infinity);
  const bod=(i,k)=>{
    const [[a,b],[c,e]]=[t.hrany[i],t.hrany[i+1]];
    return a.map((v,j)=>.5*((v+c[j])*(1-k)+(b[j]+e[j])*k));
  };
  blizko(vyska(...bod(1,1.5/n)),t.zaklad+t.vyska/n);
  const kroku=Math.ceil(t.vyska/.18);
  let minule=volno.teren();
  for(let j=0;j<kroku;j++){
    const stupen=vyska(...bod(0,(j+.5)/kroku));
    assert(stupen>minule && stupen-minule<=.181);
    minule=stupen;
  }
  assert.equal(vyska(...bod(4,1.5/n)),-Infinity);
  assert(vyska(...bod(4,.74))>t.zaklad);
  t.strecha=t.zaklad+t.vyska+7;
  const blizka=sit(dil),daleka=sit(dil,false);
  assert(blizka.n>daleka.n);
  for(const s of [blizka,daleka]){
    assert(s.predmety.some(p=>p.typ==='tribuna'));
    assert(s.predmety.some(p=>p.typ==='pitch' && !p.zapsano && p.sport==='soccer'));
  }
});

test('Sestavení vynechá sport pod střechou i ve vodě, zachová doložený účel a otvor parkoviště',()=>{
  const d=svet();
  d.hriste=[hriste(24,11,{sport:'tennis',povrch:'clay'}),obrys('pitch',[obdelnik(34,17,50,0)]),
    obrys('pitch',[obdelnik(34,17,-50,0)])];
  d.parkoviste=[obrys('parking',[obdelnik(42,22,0,31),obdelnik(8,8,0,31)])];
  d.stani=[{x:12,z:31,dx:1,dz:0}];
  const {dil,zabira}=sestav(d,{...volno,voda:x=>x>29?2:0,strecha:x=>x< -29?12:-Infinity});
  assert.equal(d.meta.sportoviste,1);
  assert(zabira(0,0) && !zabira(0,31) && zabira(12,31));
  assert(!zabira(50,0) && !zabira(-50,0));
  const {predmety}=sit(dil);
  assert(predmety.some(p=>p.typ==='pitch' && p.sport==='tennis' && p.zapsano));
  assert(predmety.some(p=>p.typ==='parking'));
});


test('Plocha míří lícem vzhůru, ať ji mapa obkreslila kterýmkoli směrem',()=>{
  const otoc=b=>({...b,p:[...b.p].reverse(),diry:b.diry.map(r=>[...r].reverse())});
  for(const smer of [b=>b,otoc]){
    const d=svet();
    d.pozemky=[obrys('molo',[obdelnik(30,18,-100,0),obdelnik(12,10,-100,0)],{plocha:true})].map(smer);
    pripojArealy(d);
    d.hriste=[hriste(105,68),obrys('playground',[obdelnik(20,14,90,0)]),obrys('track',[obdelnik(60,30,0,-70),obdelnik(40,14,0,-70)])].map(smer);
    d.parkoviste=[obrys('parking',[obdelnik(42,22,0,71),obdelnik(8,8,0,71)])].map(smer);
    const {dil}=sestav(d,{...volno,voda:x=>x< -80?2:0});
    for(const detail of [true,false]){
      const body=[];
      vykresliArealy(dil,detail,(x,y,z)=>body.push([x,y,z]),c=>c,volno.teren,[],()=>body.length/3);
      let vzhuru=0,dolu=0;
      for(let i=0;i<body.length;i+=3){
        const [[a,h,b],[x,y,z],[u,v,w]]=body.slice(i,i+3),n=(z-b)*(u-a)-(x-a)*(w-b);
        if(h!==y || h!==v || h>5.1 && h!==d.mola[0].y)continue;
        // Desky prolézaček jsou malé a mají i spodní stranu.
        if(n>0)vzhuru+=n/2; else if(n< -10)dolu-=n/2;
      }
      // Hřiště, pískoviště, dráha, parkoviště a molo i bez svých otvorů.
      assert(vzhuru>.99*(105*68+20*14+60*30-40*14+42*22-64+30*18-120),`${vzhuru}`);
      assert.equal(dolu,0);
    }
  }
});

test('Vnitřní bazén plošného mola zůstává vodou i v kolizích a trojúhelnících paluby',()=>{
  const d=svet();
  d.pozemky=[obrys('molo',[obdelnik(30,18),obdelnik(12,10)],{plocha:true})];
  pripojArealy(d);
  const {dil}=sestav(d,{...volno,voda:()=>2});
  const vyska=povrchArealu(d);
  assert.equal(vyska(0,0),-Infinity);
  assert(vyska(10,0)>7);
  for(const detail of [true,false]){
    const body=[];
    vykresliArealy(dil,detail,(x,y,z)=>body.push([x,y,z]),c=>c,volno.teren,[],()=>body.length/3);
    let plocha=0;
    for(let i=0;i<body.length;i+=3){
      const [[a,h,b],[x,y,z],[u,v,w]]=body.slice(i,i+3);
      if(h===y && h===v && h===d.mola[0].y) plocha+=Math.abs((x-a)*(w-b)-(z-b)*(u-a))/2;
    }
    blizko(plocha,30*18-12*10);
  }
});

test('Dělicí pás mezi dvěma směry široké silnice není dvojitý chodník',()=>{
  const sever=()=>({...ulice([[0,40],[0,-40]]),trida:'primary',jednosmerka:1});
  const jih=()=>({...ulice([[-9,-40],[-9,40]]),trida:'primary',jednosmerka:1});
  const a=sever(),b=jih();
  rozlisChodniky({roads:[a,b]});
  assert.deepEqual(a.kraje[1],[0,1.53]);
  assert.deepEqual(b.kraje[1],[0,1.53]);
  assert.equal(a.delici[1].mezera,3);
  for(const kopie of [{jednosmerka:-1},{vrstva:1},{p:[[-9,-40],[-9,-25]]},{most:true}]){
    const t=sever();
    rozlisChodniky({roads:[t,{...jih(),...kopie}]});
    assert.equal(t.kraje,undefined);
  }
  const t={...sever(),chodnikZMapy:[1,-1]};
  rozlisChodniky({roads:[t,jih()]});
  assert.deepEqual(t.kraje[1],[1.53,0]);
});

test('Díly stadionu nemají byty, odříznutý kus k němu patří a visící prstenec nesou sloupy',()=>{
  const elipsa=(a,b,x=0,n=36)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(i*2*Math.PI/n),b*Math.sin(i*2*Math.PI/n)]);
  // Hranice mapové dlaždice na x = -80 odřízla západní konec.
  const vychod=elipsa(110,130).filter(([x])=>x>-80), z=130*Math.sqrt(1-(80/110)**2);
  const od=vychod.findIndex(([x],i)=>Math.abs(x+80)<25 && vychod[i][1]>0 && vychod[(i+1)%vychod.length][1]<0);
  vychod.splice(od+1,0,[-80,z],[-80,-z]);
  const zapad=[[-80,z],...elipsa(110,130).filter(([x])=>x<-80),[-80,-z]];
  const d=svet();
  d.hriste=[hriste(68,105)];
  d.buildings=[
    {id:'plast',p:vychod,h:40,diry:[elipsa(50,70)],typ:'stadium'},
    {id:'kus',p:zapad,h:40},
    {id:'schody',p:obdelnik(8,20,70,0),h:38,spodek:25},
    {id:'v kuse',p:obdelnik(8,20,-94,0),h:38,spodek:25},
    {id:'obchod',p:obdelnik(9,9,60,40),h:6,typ:'retail'},
    {id:'soused',p:obdelnik(40,20,-150,30),h:12},
    {id:'roh',p:obdelnik(30,30,130,-60),h:12},
  ];
  pripravSport(d);
  const typ=Object.fromEntries(d.buildings.map(b=>[b.id,b.typ]));
  assert.deepEqual(typ,{plast:'stadium',kus:'grandstand',schody:'grandstand','v kuse':'grandstand',obchod:'retail',soused:undefined,roh:undefined});
  // Vnější prstenec visí nad zemí, vnitřní tribuny na ní stojí.
  const p=svet();
  p.hriste=[hriste(68,105)];
  p.buildings=[
    {id:'ochoz',p:elipsa(130,150),h:20,spodek:14,diry:[elipsa(95,115)],typ:'stadium'},
    {id:'tribuna',p:elipsa(95,115),h:18,diry:[elipsa(50,70)],typ:'stadium'},
  ];
  pripravSport(p);
  const sloupy=p.buildings.filter(b=>b.typ==='pillar');
  assert(sloupy.length>60 && sloupy.length<95,sloupy.length+' sloupů');
  assert(sloupy.every(b=>b.h===14 && b.p.every(q=>vBudove({p:elipsa(130,150)},...q))));
  assert(!sloupy.some(b=>vBudove({p:elipsa(95,115)},...b.p[0])));
  assert(!d.buildings.some(b=>b.typ==='pillar'),'plášť až k zemi sloupy nemá');
});
