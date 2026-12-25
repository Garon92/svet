// Jednotky jsou metry stejně jako ve workeru. Bez sítě i externích balíčků.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, okoliDomu, plocha } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { indexBudov } from '../assets/planeta/prostor.js';
import { sitStrechy } from '../assets/planeta/strechy.js';
import { osazeni, typ, upravPruceli, rozvrh } from '../assets/planeta/ctvrt.js';
import { zed, zdena, jeSin } from '../assets/planeta/ucel.js';
import { bodyStaveb, doplnUcel } from '../assets/planeta/ucel-map.js';
import { druhStrechy, bridlice, tasky, plech, izolace } from '../assets/planeta/krytina.js';

const obrys=(x=0,z=0,l=18,w=9)=>[[x,z],[x+l,z],[x+l,z+w],[x,z+w]];
const rovina=()=>6;
const profil={...oblast([14.42,50.08],'online'),stat:'CZE',region:'stred',valba:.63};
const data={origin:[14.42,50.08],meta:{}};
const model=(b={},okoli,oblast=profil)=>modelDomu({p:obrys(),id:9,...b},data,oblast,rovina,okoli);
const ulice=[{x:-3,z:-8,dx:25,dz:0,len:25,w:5}];
const volno={strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30};
const blizko=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' ≠ '+y);
function vykresli(d, detail=true, okoli=volno) {
  const body=[];
  postavDomy([d],ulice,profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert.ok([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
    body.push({x,y,z,u,v});
  },hex=>new Color(hex),rovina,okoli);
  assert.equal(body.length%3,0);
  return body;
}

test('Stejný dům v centru města a mezi usedlostmi dostane jiné členění',()=>{
  const venkov=okoliDomu([{p:obrys(),levels:2}]);
  const mesto=okoliDomu(Array.from({length:196},(_,i)=>({
    p:obrys(i%14*24-115,Math.floor(i/14)*22-114,20,16),levels:5,tvar:'hipped',
  })));
  const dum={levels:2};
  const v=model(dum,venkov), m=model(dum,mesto);
  assert.equal(v.arch,typ.statek);
  assert.equal(m.arch,typ.mestsky);
  assert.notEqual(osazeni(v).vyska,osazeni(m).vyska);
  assert.equal(model({...dum,typ:'warehouse'},mesto).arch,typ.hala);
  assert.equal(model({...dum,material:'glass'},venkov).arch,typ.sklo);
  assert.equal(model({...dum,typ:'church'},venkov).arch,typ.chram);
  assert.equal(model(dum,venkov,{...profil,region:'vysocina'}).arch,typ.zdeny);
  assert.equal(model(dum,venkov,{...profil,region:'monzun'}).arch,typ.veranda);
});

const usa={...oblast([-73.98,40.75],'online'),stat:'USA'};
const stareMesto=okoliDomu(Array.from({length:196},(_,i)=>({p:obrys(i%14*24-115,Math.floor(i/14)*22-114,20,16),levels:5,tvar:'hipped'})));
const velke=(b={},oblast=profil,okoli=stareMesto)=>model({p:obrys(0,0,60,40),h:24,...b},okoli,oblast);

test('Béžový, cihlový a světlý věžák je zděný, modrý a tmavě šedý skleněný',()=>{
  const vez=(b={})=>velke({h:90,...b},usa).arch;
  for(const omitka of [0xd9c6a6,0xe6dcc4,0xdcdcd8]) {
    assert.equal(zdena(omitka),true);
    assert.equal(vez({omitka}),typ.bytovy);
    assert.equal(vez({omitka,typ:'office'}),typ.kancelare);
    assert.equal(vez({omitka,material:'glass'}),typ.sklo);
  }
  assert.equal(vez({omitka:0x9c4a34}),typ.cihla);
  for(const omitka of [0x5a81a0,0x4c6a58,0x505256]) {
    assert.equal(zdena(omitka),false);
    assert.equal(vez({omitka}),typ.sklo);
  }
  assert.equal(zdena(undefined),undefined);
});

test('Věžák bez barvy vyjde pokaždé stejně, v New Yorku převažuje zeď a nad 130 metrů přibude skla',()=>{
  const vezaky=(h,oblast=usa)=>Array.from({length:400},(_,id)=>velke({id,h},oblast).arch);
  const sklo=a=>a.filter(t=>t===typ.sklo).length/a.length;
  const nizsi=vezaky(90), vyssi=vezaky(180), kanada=vezaky(90,{...usa,stat:'CAN'});
  assert.deepEqual(nizsi,vezaky(90));
  assert(sklo(nizsi)>.2 && sklo(nizsi)<.4,`sklo ${sklo(nizsi)}`);
  assert(sklo(vyssi)>sklo(nizsi)+.15,`nad 130 m ${sklo(vyssi)}`);
  assert(sklo(kanada)>sklo(nizsi)+.12,`Kanada ${sklo(kanada)}`);
});

test('Velké muzeum, divadlo a radnice jsou v Evropě palác s okny, novostavba galerie',()=>{
  for(const t of ['museum','theatre','townhall','courthouse']) {
    const d=velke({typ:t});
    assert.deepEqual([d.arch,d.zed],[typ.palac,undefined],t);
  }
  // Národní divadlo má 1 177 m². Malé městské muzeum není palác, ale okna má jako domy kolem.
  assert.equal(velke({typ:'theatre',p:obrys(0,0,40,29),h:30}).arch,typ.palac);
  const male=velke({typ:'museum',p:obrys(0,0,25,20),h:14});
  assert.equal(male.zed,undefined);
  assert.notEqual(male.arch,typ.palac);
  // Maďarské národní muzeum má v mapě jen necelých dvanáct metrů.
  assert.equal(velke({typ:'museum',h:11.5}).arch,typ.palac);
  // Opera v Oslu a Guggenheim v Bilbau stojí na nábřeží mimo starou zástavbu.
  assert.equal(velke({typ:'theatre'},profil,null).zed,zed.sal);
  for(const b of [{novostavba:true},{rok:1974},{sloh:'moderni'}]) assert.equal(velke({typ:'theatre',...b}).zed,zed.galerie,JSON.stringify(b));
  assert.equal(velke({typ:'theatre',sloh:'palac'},profil,null).arch,typ.palac);
  assert.equal(velke({typ:'museum',material:'sandstone'},profil,null).arch,typ.palac);
  for(const b of [{material:'glass'},{material:'concrete'},{omitka:0x5a81a0},{h:80}])
    assert.equal(velke({typ:'museum',...b}).zed,zed.sal,JSON.stringify(b));
  // O nízkém nebo asijském muzeu nevíme nic zvláštního, má okna jako jiná veřejná budova.
  for(const d of [velke({typ:'museum',h:9}),velke({typ:'museum',h:19},{...profil,stat:'IND',region:'monzun'})]) assert.deepEqual([d.zed,d.arch],[undefined,typ.ustav]);
  assert.equal(velke({typ:'museum'},usa).zed,zed.sal);
  assert.equal(velke({typ:'courthouse'},usa).arch,typ.palac);
});

test('Poválečný úřad a nádraží v Asii nemají římsy ani oblouky, stará radnice ano',()=>{
  const kraj=(stat,region)=>({...profil,stat,region});
  const ustav=(b={},oblast=profil)=>{ const d=model({typ:'train_station',p:obrys(0,0,60,18),h:17.5,...b},null,oblast); return [d.arch,!!d.moderni]; };
  assert.deepEqual(ustav(),[typ.ustav,false],'evropské nádraží bez údajů');
  assert.deepEqual(ustav({rok:1968}),[typ.ustav,true]);
  assert.deepEqual(ustav({rok:1905}),[typ.ustav,false]);
  // Socialistický realismus v Porubě nebo v Nové Huti zdobil úřady i bytové domy.
  for(const [rok,stat,moderni] of [[1953,'CZE',false],[1964,'CZE',true],[1948,'CZE',true],[1948,'UKR',false],[1953,'NLD',true]])
    assert.equal(ustav({rok},kraj(stat,'stred'))[1],moderni,rok+' '+stat);
  const byty=(rok,stat='CZE')=>model({typ:'apartments',p:obrys(0,0,40,12),h:15,levels:4,rok},null,kraj(stat,'stred')).arch;
  assert.deepEqual([byty(1954),byty(1965),byty(1954,'NLD')===typ.mestsky],[typ.mestsky,typ.bytovy,false]);
  assert.deepEqual(ustav({tvar:'flat'}),[typ.ustav,true],'plochá střecha z mapy');
  for(const [stat,region] of [['JPN','vychod'],['KOR','vychod'],['IND','monzun'],['KEN','vysocina']]) {
    assert.deepEqual(ustav({},kraj(stat,region)),[typ.ustav,true],stat);
    assert.equal(ustav({rok:1914},kraj(stat,region))[1],false,stat+' 1914');
    assert.equal(ustav({pamatka:true},kraj(stat,region))[1],false,stat+' památka');
  }
});

test('Velké muzeum, u kterého mapa nezná výšku, není nižší než domy kolem',()=>{
  // Britské muzeum mělo ve hře pět metrů a holé stěny.
  const kolem=(h,n=196)=>okoliDomu(Array.from({length:n},(_,i)=>({id:i,p:obrys(i%14*24-115,Math.floor(i/14)*22-114,20,16),h:h+i%3,levels:5,tvar:'hipped'})));
  const muzeum=(b={},okoli=kolem(14))=>{ const d=model({typ:'museum',p:obrys(0,0,90,75),h:5,...b},okoli); return [Math.round(d.vyska),d.zdroj,d.arch]; };
  assert.deepEqual(muzeum(),[15,'okoli',typ.palac]);
  assert.deepEqual(muzeum({},kolem(33)),[21,'okoli',typ.palac],'mrakodrapy muzeum nezvednou');
  assert.equal(muzeum({},kolem(4))[0],5,'mezi přízemními domy zůstane nízké');
  const male=model({typ:'museum',p:obrys(0,0,22,18),h:5},kolem(14));
  assert.equal(Math.round(male.vyska+male.hreben),5,'malé muzeum');
  assert.equal(muzeum({typ:'retail'})[0],5,'obchod');
  assert.equal(muzeum({h:7})[0],7,'známá výška');
  assert.deepEqual(muzeum({h:2}),[15,'okoli',typ.palac],'Britské muzeum má v mapě dva metry');
  assert.equal(Math.round(model({typ:'museum',p:obrys(0,0,90,75),h:3.66},kolem(14)).vyska*100),366,'přízemní muzeum');
});

test('Muzeum vedené v mapě jako kancelář pozná bod, který zastupuje celou budovu',()=>{
  const dum=()=>({id:'77/1/1/0',p:obrys(-60,-60,120,75),h:40,typ:'office',omitka:0xd9bf91});
  const bod=(id,t='museum')=>{ const b=dum(); doplnUcel([b],[{x:0,z:0,id,typ:t}],[]); return b; };
  assert.equal(velke(dum()).arch,typ.kancelare);
  // Trojka na konci čísla je celá budova, jednička jen bod uvnitř domu.
  assert.equal(bod(123).verejna,'museum');
  assert.equal(velke(bod(123)).arch,typ.palac);
  assert.equal(bod(121).verejna,undefined);
  const jmeno=(name,id=123,klic='novostavba')=>{ const cile=[]; bodyStaveb({length:1,extent:4096,feature:()=>({type:1,id,properties:{class:'museum',name},loadGeometry:()=>[[{x:5,y:5}]]})},()=>[0,0],[-9,-9,9,9],cile); const b={...dum(),p:obrys(-40,-40,80,75)}; doplnUcel([b],cile,[]); return !!b[klic]; };
  assert.deepEqual(['BMW Welt','Centre Pompidou','Ciutat de la Justícia','Museu d’Art Contemporani'].map(j=>jmeno(j)),[true,true,true,true]);
  assert.deepEqual(['Národní muzeum','Kunsthistorisches Museum','Palazzo di Giustizia',undefined].map(j=>jmeno(j)),[false,false,false,false]);
  assert.equal(jmeno('BMW Welt',121),false,'obchod s auty v přízemí');
  const palac=name=>jmeno(name,121,'palac');
  for(const j of ['Petit Palais','Museo del Palacio de Bellas Artes','Palác Kinských','Palazzo Madama','Palácio Nacional','Palace Theatre']) assert.equal(palac(j),true,j);
  for(const j of ['Palacio de Congresos','Palais des Sports','Palác kultury','Palacio de Cristal','Palacio de los Deportes','Národní muzeum']) assert.equal(palac(j),false,j);
  // Petit Palais stojí v parku a mapa mu dává osm metrů. V Číně je palác něco jiného.
  assert.equal(velke({typ:'museum',palac:true,h:8},profil,null).arch,typ.palac);
  assert.deepEqual((d=>[d.arch,d.vyska,d.zdroj])(velke({typ:'museum',palac:true,h:5},profil,null)),[typ.palac,15,'odhad']);
  assert.equal(velke({typ:'museum',palac:true,h:14},{...profil,stat:'CHN',region:'zapad'},null).arch,typ.ustav);
  assert.equal(bod(123,'hotel').verejna,undefined);
});

test('DMP i Open Buildings ponechají 5 m a nezaloží z těchto údajů další výškový odhad',()=>{
  for (const zdroj of ['openBuildings','dmp']) {
    const vzorek=Array.from({length:35},(_,i)=>({p:obrys(),[zdroj]:true,h:i<6 ? 14 : 5}));
    const okoli=okoliDomu(vzorek);
    assert.equal(okoli(0,0).vyska,0);
    assert.equal(okoli(0,0).jednotne,false);
    const d=model({...vzorek.at(-1),tvar:'gabled',levels:2},okoli);
    blizko(d.y+d.hreben,11);
    assert.equal(d.zdroj,zdroj);
    assert.equal(d.vyskaOSM,0);
  }
});

test('Uliční pozorování použije správnou stěnu, potlačí chybné hodnoty a drží osy v obou detailech',()=>{
  const pruceli={hrana:0,osy:[15.1,11.3,-1,3.8,7.4,7.47,20,NaN],presne:true,
    roztec:3.72,sirka:.55,vyska:.71,sklo:0x547881,zelena:.16};
  const d=model({h:14,pruceli,tvar:'flat'});
  assert.deepEqual(d.pruceli.osy,[3.8,7.4,11.3,15.1]);
  assert.equal(osazeni(d).modul,3.72);
  assert.ok(osazeni(d).posun>4096);
  assert.equal(upravPruceli({hrana:-1,roztec:0,sirka:2,vyska:null,sklo:-100,zelena:Infinity},d.p),undefined);
  assert.equal(upravPruceli({...pruceli,okoli:true},d.p).osy,undefined);
  assert.equal(upravPruceli({...pruceli,presne:false},d.p).osy,undefined);
  assert.deepEqual(rozvrh(18,3,[3,9,15]).osy,[3,6,9,12,15]);
  for(const detail of [true,false]) {
    const body=vykresli(d,detail);
    for(const osa of d.pruceli.osy) {
      assert.ok(body.some(b=>Math.abs(b.x-osa)<1e-6 && b.z>=0 && b.z<.24 && b.v>4096));
    }
    assert.ok(!body.some(b=>b.z===9 && b.v>4096));
    assert.equal(body.some(b=>b.u>0 && b.z>.04 && b.z<.23),detail);
  }
});

test('Předzahrádka nechává volný chodník, vodu, vchod i sousední půdorys',()=>{
  const d=model({h:4,tvar:'flat',typ:'house'});
  const plot=b=>b.u< -19.5 && b.u> -20.5;
  const prkna=vykresli(d).filter(plot);
  assert.ok(prkna.length);
  assert.ok(prkna.every(b=>b.z< -1.4 && b.z>= -3.51));
  for (const zakaz of [{uCesty:()=>true},{strecha:()=>10},{typ:()=>80},{typ:()=>102}]) {
    assert.equal(vykresli(d,true,{...volno,...zakaz}).some(plot),false);
  }
  assert.equal(vykresli(d,false).some(plot),false);
  assert.deepEqual(vykresli(d),vykresli(d));
});

test('Kolize a obrys přesně odpovídají valbě, pultu, mansardě a vystouplým vikýřům',()=>{
  // Část stavby, která začíná nad zemí, si nechává jednoduchou střechu bez krovu.
  for(const [tvar,nazev,vic] of [['hipped','valba',{spodek:3}],['skillion','pult'],['mansard','mansardaHreben',{spodek:3}],['gabled','vikyre',{spodek:3}]]) {
    for(const p of [obrys(),obrys().reverse(),obrys(0,0,9,18)]) {
      let d;
      for(let id=10;id<70 && d?.modelStrechy!==nazev;id++) d=model({id,p,h:14,vyskaStrechy:4,tvar,...vic});
      assert.equal(d.modelStrechy,nazev);
      const f=indexBudov([d]);
      let obsah=0, nejvyssi=0;
      for (const t of sitStrechy(d)) {
        const [x,z,v]=[0,1,2].map(i=>t.reduce((s,p)=>s+p[i]/3,0));
        blizko(f(x,z),d.y+v);
        for (const p of t) nejvyssi=Math.max(nejvyssi,d.y+p[2]);
        obsah+=plocha(t);
      }
      blizko(obsah,plocha(p));
      blizko(nejvyssi,20);
      for (const detail of [true,false]) {
        const body=vyberStrechu(vykresli(d,detail),d.y);
        assert.equal(body.length,sitStrechy(d).length*3);
        for(let i=0;i<body.length;i+=3) {
          const [x,z,v]=['x','z','y'].map(k=>body.slice(i,i+3).reduce((s,p)=>s+p[k]/3,0));
          blizko(f(x,z),v);
        }
      }
    }
  }
  function vyberStrechu(body,y) {
    const vysledek=[];
    for (let i=0;i<body.length;i+=3) {
      const t=body.slice(i,i+3);
      if (t.some(b=>b.y>y+.001) && plocha(t.map(b=>[b.x,b.z]))>1e-8) vysledek.push(...t);
    }
    return vysledek;
  }
});

test('Výslovná krytina přebije místní paletu a odhad tvaru',()=>{
  for (const [materialStrechy, kod] of [['metal',plech],['slate',bridlice],['roof_tiles',tasky],['bitumen',izolace]]) {
    assert.equal(druhStrechy(model({h:8,tvar:'gabled',materialStrechy}),profil),kod);
  }
});

test('Články úzké podpěry navazují na svahu a prostor pod překladem zůstává průchozí',()=>{
  const soucasti=[
    {p:obrys(0,0,.68,.67),h:3.5},
    {p:obrys(4.3,0,.68,.67),h:3.5},
    {p:obrys(0,0,5,.67),spodek:3.5,h:4.15},
    {p:obrys(2.2,0,.54,.67),spodek:4.15,h:13},
    {p:obrys(2,0,1,.67),spodek:13,h:13.6},
  ].map((b,id)=>({...b,id,rodic:'operna-konstrukce',material:'stone',mereni:true}));
  const okoli=okoliDomu(soucasti);
  const domy=soucasti.map(b=>modelDomu(b,data,profil,x=>6+.14*x,okoli));
  assert.ok(domy.every(d=>d.clanek));
  blizko(domy[0].y,domy[2].min);
  blizko(domy[1].y,domy[2].min);
  blizko(domy[2].y,domy[3].min);
  blizko(domy[3].y,domy[4].min);
  const f=indexBudov(domy);
  assert.equal(f(2.4,.4,6.33),-Infinity);
  blizko(f.strop(2.4,.4,6.33),domy[2].min);
  assert.equal(f(.21,.32,6.03),domy[0].y);
  assert.ok(domy.every(d=>!vykresli(d).some(b=>b.u>=0)));
});

test('Detailní mapa malých jehlanů nahradí ozdobné věžičky kolem hlavní věže',()=>{
  const p=Array.from({length:8},(_,i)=>[4*Math.cos(i*Math.PI/4),4*Math.sin(i*Math.PI/4)]);
  const kostel={p,id:22,rodic:'kostel',h:80,vyskaStrechy:22,tvar:'pyramidal'};
  const spicka={p:obrys(3.2,0,1.1,1.1),id:23,rodic:'kostel',h:67,spodek:53,vyskaStrechy:8,tvar:'pyramidal'};
  const okoli=okoliDomu([kostel,spicka]);
  assert.ok(!model(kostel,okoli).fialy);
  const f=model(spicka,okoli);
  assert.ok(f.stit && f.clanek);
  blizko(f.hreben,8);
  blizko(f.y+f.hreben,73);
});

test('Stovky domů v jednom dílu zachovají prostorový rozpočet i poslední vchody',()=>{
  const domy=Array.from({length:270},(_,i)=>model({
    id:i,p:obrys(i%15*15,Math.floor(i/15)*13,12,10),tvar:'flat',h:21,typ:'apartments',
  }));
  function spocti(detail) {
    let vrcholy=0;
    const dvere=new Set();
    postavDomy(domy,[],profil,detail,(x,y,z,c,u)=>{
      if(!Number.isFinite(x+y+z)) assert.fail('Nečíselný vrchol');
      vrcholy++;
      if(u<=-20.8 && u>=-22.21) dvere.add(Math.floor(x/15)+15*Math.floor(z/13));
    },hex=>new Color(hex),rovina,volno);
    return {trojuhelniky:vrcholy/3,vchody:dvere.size};
  }
  const blizke=spocti(true), vzdalene=spocti(false);
  assert.ok(blizke.vchody>=175);
  assert.equal(vzdalene.vchody,0);
  assert.ok(blizke.trojuhelniky-vzdalene.trojuhelniky<22500);
});

test('Rozestavěný mrakodrap, kino ve věžáku ani garáž pod domem nejsou slepé stěny',()=>{
  const vez=velke({typ:'construction',h:145,levels:39});
  assert.equal(vez.zed,undefined);
  assert.equal(vez.arch,velke({h:145,levels:39}).arch,'jako dům bez účelu');
  for(const b of [{typ:'cinema',h:40,levels:10},{typ:'cinema',h:30},{typ:'theatre',h:43,levels:10},{typ:'theatre',h:52}]) assert.equal(velke(b,usa).zed,undefined,JSON.stringify(b));
  for(const b of [{typ:'cinema',h:14},{typ:'theatre',h:24}]) assert(jeSin(velke(b,usa).zed),JSON.stringify(b));
  assert(jeSin(velke({typ:'museum',h:50,rok:2015},usa).zed),'vysoké nové muzeum');
  assert.equal(velke({typ:'parking',h:20}).zed,zed.parkovani);
  assert.equal(velke({typ:'parking',h:54}).zed,undefined);
});

test('Kamenné díly staré radnice mají okna, podezdívka chrámu ne',()=>{
  const kanada={...usa,stat:'CAN'}, dil=b=>velke({rodic:'r',material:'stone',h:40,...b},kanada);
  const radnice=dil({typ:'townhall',rok:1899,znama:true});
  assert.deepEqual([radnice.zed,radnice.arch],[undefined,typ.palac]);
  assert.equal(dil({typ:'townhall',h:2.8}).zed,zed.podstavec);
  assert.equal(dil({}).zed,zed.podstavec);
});

test('Nové divadlo v barvě skla je prosklené, zděné a staré ne',()=>{
  const d=velke({typ:'theatre',rok:2009,sloh:'moderni',novostavba:true,h:30,omitka:0x5a81a0},usa);
  assert.deepEqual([d.zed,d.arch],[undefined,typ.sklo]);
  assert.equal(velke({typ:'theatre',rok:2009,h:30,omitka:0xd9bf91},usa).zed,zed.galerie);
  assert.equal(velke({typ:'theatre',rok:2009,h:30},usa).zed,zed.galerie);
  assert.notEqual(velke({typ:'theatre',rok:1911,h:18,omitka:0x5a81a0}).arch,typ.sklo);
});
