// Hrady a zámky: věže z obrysu, výšky zdí, střechy podle kraje a hranice souboru.
import test from 'node:test';
import assert from 'node:assert/strict';
import { druhHradu, hradZeJmena, jeHradem, slohHradu, vezeZObrysu, upravHrady } from '../assets/planeta/hrady.js';
import { japonskeHrady, obdelnik, vyskaVeze } from '../assets/planeta/tensu.js';
import { dilVzoru, vymalujVasila } from '../assets/planeta/vasil.js';
import { bodyStaveb, doplnUcel } from '../assets/planeta/ucel-map.js';
import { cimburi } from '../assets/planeta/cimburi.js';
import { popisDomu } from '../assets/planeta/podklady.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';
import { doplnVrsky } from '../assets/planeta/vrsky.js';

let cislo=0;
const kvadr=(a,b,x=0,z=0)=>[[x-a/2,z-b/2],[x+a/2,z-b/2],[x+a/2,z+b/2],[x-a/2,z+b/2]];
const dum=(p,h=5,vic={})=>({id:'h'+cislo++,p,h,...vic});
const zaklad=oblast([14.42,50.08],'online',{},200), CZ={...zaklad,region:'stred',stat:'CZE'}, GB={...zaklad,region:'zapad',stat:'GBR'}, ES={...zaklad,region:'stredomori',stat:'ESP'};
const uprav=(domy,druh='hrad',profil=CZ,bod={x:0,z:0})=>{ const meta={}; upravHrady(domy,profil,[{...bod,hrad:druh}],meta); return meta.hrady; };
const model=(b,profil=CZ)=>modelDomu(b,{meta:{},step:8},profil,()=>0);

// Obdélník 60 × 40 m se čtyřmi oblými baštami na rozích jako Konopiště
function sBastami(r=4,otocit=false) {
  const p=[];
  for(const [x,z,od] of [[-30,-20,90],[30,-20,180],[30,20,270],[-30,20,0]])
    for(let k=0;k<=9;k++) { const a=(od+k*30)*Math.PI/180; p.push([x+r*Math.cos(a),z+r*Math.sin(a)]); }
  return otocit ? p.reverse() : p;
}

test('Druh sídla se pozná ze jména', () => {
  const druhy={hrad:['Karlštejn','Hrad Bouzov','Burg Eltz','Castello Sforzesco','Windsor Castle','Blejski grad',undefined],
    zamek:['Zámek Hluboká','zámek Lednice','Zámecké jízdárny Lednice','Schloss Neuschwanstein','Château de Chambord','Bojnický zámok','Frederiksborg Slot'],
    palac:['Palazzo Ducale','Věžníkovský palác','palác Pánů z Hradce','Buckingham Palace','Palais du Louvre','Palacio Real']};
  for(const [druh,jmena] of Object.entries(druhy)) for(const j of jmena) assert.equal(druhHradu(j),druh,String(j));
});

test('Jméno samo říká, že jde o hrad nebo zámek', () => {
  for(const j of ['Hrad Špilberk','Zámek Slavkov – Austerlitz','zámek Sychrov','Schloss Neuschwanstein','Linzer Schloss','Bratislavský hrad','Edinburgh Castle','Château de Chambord']) assert.ok(jeHradem(j),j);
  // Pevnosti slovo hrad ve jméně nemají, městské domy vedené v mapě jako hrad také ne.
  for(const j of ['Tower of London','Gravensteen','Kaiserburg','Alhambra','Festung Hohensalzburg','Akershus festning','Egri vár','Московский Кремль','Budavári Palota','Hrádek','Conciergerie']) assert.ok(jeHradem(j),j);
  for(const j of ['Vár','Casa Ágreda','Goldenes Kreuz','Tyršův dům','Dům U Kamenného zvonu',"Hotel d'Hane-Steenhuyse",'Edelsheim-Gyulai-palota','Tour Jeanne d\'Arc','Ministerstvo školství']) assert.ok(!jeHradem(j),j);
  for(const j of ['Karlštejn','Antigo Paço Episcopal Bracarense','Palatul Bragadiru','Reședința Patriarhului','Palazzo Ducale','de golden ram','Vyhlídka na hrad','Zámecká vyhlídka','',null,undefined]) assert.ok(!jeHradem(j),String(j));
  for(const j of ['Antigo Paço Episcopal Bracarense','Reședința Patriarhului']) assert.equal(druhHradu(j),'palac',j);
});

test('Hrad zapsaný v mapě jako muzeum se pozná, podnik v podhradí ani vyhlídka ne', () => {
  const ano={hrad:['Alcázar de Segovia','Hrad Veveří','大阪城天守閣','Edinburgh Castle','Castillo de Coca'],
    zamek:['Zamek Królewski na Wawelu','Kronborg Slot','Château de Versailles'],palac:['Palacio Real de Madrid','Palazzo Reale','Royal Palace']};
  for(const [druh,jmena] of Object.entries(ano)) for(const j of jmena) assert.equal(hradZeJmena(j),druh,j);
  for(const j of ['Elephant & Castle','Castle Viewpoint','Mirador del Alcázar','Palazzo Lombardia','Pałac Kultury i Nauki','Hradní muzeum','York Castle Museum','Gresham-palota','',undefined])
    assert.equal(hradZeJmena(j),undefined,String(j));
});

test('Vítězný oblouk a brána mají kamenné zdi bez oken, dům se jménem oblouku ne', () => {
  const bod=(jmeno,trida='monument')=>{
    const cile=[];
    bodyStaveb({length:1,extent:4096,feature:()=>({type:1,id:7,properties:{class:trida,subclass:trida,name:jmeno},loadGeometry:()=>[[{x:0,y:0}]]})},p=>[p.x,p.y],[-9,-9,9,9],cile);
    return cile[0];
  };
  for(const j of ['Arc de Triomphe','Puerta de Alcalá','Porta Nigra','Brandenburger Tor','Wellington Arch','Prašná brána']) assert.equal(bod(j)?.oblouk,true,j);
  for(const j of ['Pomník Arcibiskupa','Torre','Architekt','Socha u brány']) assert.equal(bod(j)?.oblouk,undefined,j);
  // Dva pilíře a horní díl leží ve skrytém obrysu, bod ve volném průchodu.
  const sestav=oblouk=>{
    const domy=[dum(kvadr(14,20,-15,0),29),dum(kvadr(14,20,15,0),29),dum(kvadr(44,22),49,{spodek:29})], obrys=dum(kvadr(45,22),49);
    doplnUcel(domy,[{x:0,z:0,id:7,typ:'monument',...(oblouk ? {oblouk} : {})}],[obrys]);
    return domy;
  };
  for(const b of sestav(true)) {
    assert.equal(b.rodicTyp,'monument');
    assert.ok(b.omitka!=null && b.dilOMT);
    const d=model(b,{...zaklad,region:'zapad',stat:'FRA'});
    assert.ok(![0,2,5,6,17,23].includes(d.arch) || d.zed,'zeď bez obytných oken');
  }
  assert.ok(sestav(false).every(b=>b.omitka==null),'obyčejný pomník beze změny');
});

test('Zámek s kaplí, radnicí nebo knihovnou zůstane zámkem, katedrála na hradě katedrálou', () => {
  // Špilberk: bod hradu leží na nádvoří, bod kaple v křídle.
  const spilberk=()=>dum(kvadr(90,70),5,{diry:[kvadr(50,30)]}), zkus=(b,body)=>{ doplnUcel([b],body,[]); return b.typ; };
  const hrad={x:0,z:0,id:1,typ:'castle',hrad:'hrad',jmenem:true}, kaple={x:38,z:0,id:2,typ:'church',kostel:true};
  assert.equal(zkus(spilberk(),[kaple,hrad]),'castle');
  assert.equal(zkus(spilberk(),[kaple]),'church');
  for(const typ of ['townhall','library','school']) {
    assert.equal(zkus(dum(kvadr(80,30)),[{x:20,z:0,id:3,typ},{x:0,z:0,id:4,typ:'castle',hrad:'zamek',jmenem:true}]),'castle',typ);
    assert.equal(zkus(dum(kvadr(80,30)),[{x:20,z:0,id:3,typ}]),typ);
  }
  assert.equal(zkus(dum(kvadr(80,30)),[{...kaple,x:20,typ:'cathedral',hlavni:true},hrad]),'cathedral');
  // Bezejmenný bod přednost nemá, může to být radnice s věží (Bologna).
  assert.equal(zkus(dum(kvadr(80,30)),[{x:20,z:0,id:3,typ:'library'},{...hrad,jmenem:undefined}]),'library');
});

test('Osamělé věže na skalách jsou zřícenina, chalupa pod nimi ani dům na rovině ne', () => {
  // Trosky: dvě věže asi 10 × 7 metrů, mezi nimi sedlo a dole chalupa
  const teren=(x,z)=>Math.max(0,40-2.2*Math.hypot(x+30,z),55-2.2*Math.hypot(x-30,z));
  const sestav=()=>[dum(kvadr(10,7,-30,0),2,{dmp:true,sklonDmp:1}),dum(kvadr(10,7,30,0),8),dum(kvadr(10,9,20,70),5),dum(kvadr(14,10,-10,-80),6)];
  const domy=sestav(), meta={};
  upravHrady(domy,CZ,[{x:-8,z:4,hrad:'hrad'}],meta,teren);
  const [baba,panna,...dole]=domy;
  for(const v of [baba,panna]) {
    assert.ok(v.zricenina && v.hradVyska>=12 && v.hradVyska<=22 && v.tvar==='flat',JSON.stringify(v));
    const d=model(v);
    assert.equal(d.hrad,'zricenina');
    assert.ok(d.hreben===0 && !d.stit);
    assert.ok(!v.dmp && /zříceniny vychází z mapy/.test(popisDomu(d)));
  }
  assert.ok(baba.sidlo && baba.sidlo===panna.sidlo && model(baba).sidlo===baba.sidlo);
  assert.ok(dole.every(b=>!b.sidlo && !b.typ && !b.hradVyska));
  // Podrobná mapa je vede jako věž, na Házmburku i s výškou. Kostelík ani chata na skále věží nebudou.
  for(const [typ,h,mereni] of [['tower',25,true],['castle',2,false],['historic',2,false]]) {
    const d=sestav(); Object.assign(d[1],{typ,h,mereni});
    upravHrady(d,CZ,[{x:-8,z:4,hrad:'zricenina'}],{},teren);
    assert.ok(d[1].zricenina && d[1].sidlo && d[1].sidlo===d[0].sidlo,typ);
    assert.equal(model(d[1]).hrad,'zricenina',typ);
    if(mereni) assert.ok(Math.abs(model(d[1]).vyska-25)<.6,String(model(d[1]).vyska));
  }
  // Kulatá věž zříceniny nedostane kuželovou střechu, stejná věž mimo hrad ano.
  const kulata=()=>({...dum(Array.from({length:12},(_,i)=>[30+4.4*Math.cos(i*Math.PI/6),4.4*Math.sin(i*Math.PI/6)]),25),typ:'tower',mereni:true});
  const vez=kulata(), jina=kulata();
  upravHrady([sestav()[0],vez],CZ,[{x:-8,z:4,hrad:'zricenina'}],{},teren);
  doplnVrsky([vez],CZ,{}); doplnVrsky([jina],CZ,{});
  assert.ok(vez.zricenina && !vez.vrsek && model(vez).hreben===0);
  assert.equal(jina.vrsek,'spice');
  for(const typ of ['church','hotel','public']) {
    const d=sestav(); d[1].typ=typ;
    upravHrady(d,CZ,[{x:-8,z:4,hrad:'zricenina'}],{},teren);
    assert.ok(d[0].zricenina && !d[1].zricenina && !d[1].sidlo,typ);
  }
  // Bez výškopisu a na rovině se nic nemění.
  for(const h of [undefined,()=>5]) { const d=sestav(), pred=JSON.stringify(d); upravHrady(d,CZ,[{x:-8,z:4,hrad:'hrad'}],{},h); assert.equal(JSON.stringify(d),pred); }
  // Bod zříceniny vedle velké budovy z ní zříceninu neudělá (Sázavský klášter).
  const klaster=dum(kvadr(50,24,30,0)), pred=JSON.stringify(klaster);
  uprav([klaster],'zricenina');
  assert.equal(JSON.stringify(klaster),pred);
});

test('Dům v husté zástavbě je hradem, jen když se tak jmenuje nebo stojí u pojmenovaného hradu', () => {
  // Dům U Kamenného zvonu má mapa jako hrad. Hráč na Staroměstském náměstí kvůli němu uhýbat nemá.
  const ulice=()=>Array.from({length:18},(_,i)=>dum(kvadr(24,22,(i%9)*26-104,i<9 ? 62 : -62),14));
  const zkus=(body,okoli=ulice())=>{ const d=dum(kvadr(24,20),18); upravHrady([d,...okoli],CZ,body,{}); return [d.hrad,!!d.sidlo]; };
  assert.deepEqual(zkus([{x:0,z:0,hrad:'hrad'}]),['palac',false]);
  assert.deepEqual(zkus([{x:0,z:0,hrad:'hrad',jmenem:true}]),['hrad',true]);
  assert.deepEqual(zkus([{x:0,z:0,hrad:'hrad'},{x:60,z:20,hrad:'zamek',jmenem:true}]),['hrad',true]);
  assert.deepEqual(zkus([{x:0,z:0,hrad:'hrad'},{x:160,z:20,hrad:'zamek',jmenem:true}]),['palac',false]);
  // O samotě stačí bod v mapě, Karlštejn se hradem také nejmenuje.
  assert.deepEqual(zkus([{x:0,z:0,hrad:'hrad'}],ulice().slice(0,4)),['hrad',true]);
});

test('Díly hradu mají společnou značku a malé jádro ve městě připojí hlavní budovu', () => {
  // Jindřichův Hradec: bod leží v křídle 330 m², vedle stojí hlavní zámek.
  const ulice=Array.from({length:16},(_,i)=>dum(kvadr(24,22,(i%8)*26-90,i<8 ? 70 : -80),12));
  const jadro=dum(kvadr(22,15),8), zamek=dum(kvadr(70,34,46,0),14), dalsi=dum(kvadr(20,30,92,0),12), domy=[jadro,zamek,dalsi,...ulice];
  uprav(domy,'zamek');
  assert.ok(jadro.sidlo && jadro.sidlo===zamek.sidlo && zamek.hrad==='zamek');
  assert.ok(!dalsi.sidlo && ulice.every(b=>!b.sidlo));
  // Palác v ulici značku nemá, hráč u něj začne jako u jiného domu.
  const palac=[dum(kvadr(40,30)),...ulice.map(b=>({...b}))];
  uprav(palac,'palac');
  assert.ok(palac[0].hrad==='palac' && !palac[0].sidlo);
});

test('Bod v mapě nese druh sídla a zříceninu', () => {
  const druhy=[['castle','castle','Karlštejn','hrad'],['castle','ruins','Hrad Rabí','zricenina'],['castle','castle','Zámek Hluboká','zamek'],['museum','museum','Muzeum hradu',undefined],
    ['museum','museum','Alcázar de Segovia','hrad'],['shop','gift','Castillo de Coca',undefined]];
  const jmenem={'Zámek Hluboká':true,'Alcázar de Segovia':true};
  for(const [trida,podtrida,jmeno,hrad] of druhy) {
    const cile=[];
    bodyStaveb({length:1,extent:4096,feature:()=>({type:1,id:1,properties:{class:trida,subclass:podtrida,name:jmeno},loadGeometry:()=>[[{x:0,y:0}]]})},p=>[p.x,p.y],[-9,-9,9,9],cile);
    assert.equal(cile[0]?.hrad,hrad,jmeno);
    assert.equal(cile[0]?.jmenem,jmenem[jmeno],jmeno);
  }
});

test('Oblé bašty v obrysu se stanou věžemi, ať jde obrys kterýmkoli směrem', () => {
  for(const otocit of [false,true]) {
    const p=sBastami(4,otocit), v=vezeZObrysu(p,false,plocha(p));
    assert.equal(v.length,4);
    for(const q of v) {
      assert.ok(Math.abs(Math.abs(q.x)-30)<.6 && Math.abs(Math.abs(q.z)-20)<.6,`${q.x} ${q.z}`);
      assert.ok(Math.abs(q.r-4)<.3 && q.obla);
    }
  }
  // Schodišťová věž ve dvoře se najde také, díra v obrysu jde opačně.
  const dvur=[[-10,-8],[10,-8],...Array.from({length:7},(_,k)=>[10-3*Math.sin((k+.0)*Math.PI/6),-3*Math.cos(k*Math.PI/6)]),[10,8],[-10,8]];
  for(const d of [dvur,[...dvur].reverse()]) assert.equal(vezeZObrysu(d,true,2000).length,1);
});

test('Hranatá věž na nároží ano, prostý dům, křídlo ani oblá bašta sama ne', () => {
  const narozi=[[-20,-15],[14,-15],[14,-18],[21,-18],[21,-11],[20,-11],[20,15],[-20,15]];
  const [v,...dalsi]=vezeZObrysu(narozi,false,plocha(narozi));
  assert.ok(v && !dalsi.length && Math.abs(v.x-17.5)<.1 && Math.abs(v.z+14.5)<.1);
  const L=[[-20,-15],[20,-15],[20,-3],[-6,-3],[-6,15],[-20,15]], kruh=Array.from({length:24},(_,k)=>[6*Math.cos(k*Math.PI/12),6*Math.sin(k*Math.PI/12)]);
  for(const p of [kvadr(40,30),L,kruh]) assert.equal(vezeZObrysu(p,false,plocha(p)).length,0);
});

test('Český hrad bez výšky dostane zdi, strmou střechu, okna a věže', () => {
  const b=dum(sBastami(),5,{diry:[kvadr(24,12)]}), domy=[b], n=uprav(domy);
  assert.deepEqual([n.hrady,n.strechy,n.veze,n.vysky],[1,1,4,1]);
  const d=model(b);
  assert.ok(d.stit && d.zed===undefined && d.hrad==='hrad' && d.zdroj==='odhad');
  assert.ok(d.vyska>12 && d.vyska<16,String(d.vyska));
  assert.ok(d.hreben>7,String(d.hreben));
  for(const v of domy.slice(1)) {
    const m=model(v);
    assert.equal(m.hrad,'vez');
    assert.ok(m.sidlo && m.sidlo===d.sidlo,'věž patří ke stejnému hradu');
    assert.ok(m.y>d.y+2,'věž přesahuje okap');
    assert.ok(m.y+m.hreben>d.y+d.hreben,'a její špička i hřeben');
  }
  assert.match(popisDomu(d),/hrad/);
});

test('Čtyřmetrový zámek je chyba v mapě, změřená výška ne', () => {
  // Konopiště má v mapě jedno patro, tedy 4 metry.
  const zamek=dum(kvadr(60,50),4), zmereny=dum(kvadr(60,50),4,{vyskaOSM:4}), patra=dum(kvadr(30,20),15);
  uprav([zamek],'zamek'); uprav([zmereny],'zamek'); uprav([patra],'zamek');
  assert.ok(zamek.hradVyska>=8.5);
  assert.equal(zmereny.hradVyska,undefined);
  assert.ok(patra.hradVyska>15 && patra.hradVyska<19,'čtyři zámecká patra a střecha nad nimi');
  assert.ok(model(patra).y>15);
});

test('Podnož pod hradem zůstane nízká a rovná', () => {
  // Bouzov: terasa do 3 metrů a na ní hrad do 9 metrů.
  const terasa=dum(kvadr(60,50),3), hrad=dum(kvadr(48,42),9);
  uprav([terasa,hrad]);
  assert.equal(terasa.hradVyska,undefined);
  assert.equal(model(terasa).stit,false);
  assert.ok(model(hrad).stit);
});

test('Předhradí osamělého hradu patří k hradu, i když v něm mapa vede byty a kancelář', () => {
  const hrad=()=>dum(kvadr(60,50),20,{typ:'castle'}), predhradi=typ=>dum(kvadr(50,30,-10,56),6,{typ,mereni:true}), // za příkopem širokým 16 metrů
    zapis=typ=>{ const h=hrad(), p=predhradi(typ); return {h,p}; };
  for(const typ of ['residential','office','civic']) {
    const {h,p}=zapis(typ); uprav([h,p]);
    assert.equal(p.typ,'castle',typ);
    assert.ok(p.hrad && p.sidlo===h.sidlo,typ);
  }
  // Malý obytný dům u hradu, škola ani předhradí uprostřed města k hradu nepatří.
  const {h,p}=zapis('school'), domek=dum(kvadr(16,12,46,0),6,{typ:'house'});
  uprav([h,p,domek]);
  assert.deepEqual([p.typ,p.sidlo,domek.typ,domek.sidlo],['school',undefined,'house',undefined]);
  const mesto=zapis('residential'), rady=Array.from({length:40},(_,i)=>dum(kvadr(18,12,-110+(i%10)*20,-60-Math.floor(i/10)*14),12,{typ:'house'}));
  const cinzak=dum(kvadr(40,30,51,0),18,{typ:'residential'}); // stojí hradu přímo u zdi
  uprav([mesto.h,mesto.p,cinzak,...rady]);
  assert.deepEqual([mesto.p.typ,mesto.p.sidlo,cinzak.typ,cinzak.sidlo],['residential',undefined,'residential',undefined]);
});

test('Zřícenina zůstane bez střechy a bez oken', () => {
  const b=dum(kvadr(20,14)), n=uprav([b],'zricenina');
  assert.equal(n.strechy+n.veze+n.vysky,0);
  const d=model(b);
  // Vlastní označení má kvůli textu a místu startu, hradní střechu ani cimbuří nedostane.
  assert.ok(!d.stit && !d.cimburi && d.zed!==undefined && !b.hrad && d.hrad==='zricenina' && d.sidlo);
});

test('Anglický hrad má cimbuří, španělský je má jen na věži', () => {
  const vsechny=()=>[dum(kvadr(40,16)),dum(kvadr(8,8,24,0),18)];
  const en=vsechny(); uprav(en,'hrad',GB);
  for(const b of en) { const d=model(b,GB); assert.ok(d.cimburi && !d.stit); }
  assert.equal(model(en[0],GB).zed,undefined,'křídlo má okna');
  const es=vsechny(); uprav(es,'hrad',ES);
  assert.ok(model(es[0],ES).stit && !es[0].cimburi && es[1].cimburi);
  assert.ok(model(es[0],ES).hreben<5,'nízká jižní střecha');
});

test('Hradba není dům a čínská pagoda zůstane pagodou', () => {
  const zed=dum(kvadr(60,1.6,0,30)), hrad=dum(kvadr(40,58));
  uprav([hrad,zed]);
  const d=model(zed);
  assert.ok(d.cimburi && !d.stit && d.zed!==undefined && d.y<6.5);
  const jp=dum(kvadr(20,20)), pred=JSON.stringify(jp);
  assert.equal(uprav([jp],'hrad',{...zaklad,region:'vychod',stat:'JPN'}),undefined);
  assert.equal(JSON.stringify(jp),pred);
  assert.equal(slohHradu({region:'zapad',stat:null,odhadJizdy:'GBR'}).hrad,0,'Caernarfon leží na okraji hrubé mapy');
});

test('Řada domů u hradu ve městě zůstane řadou domů, na samotě patří k hradu vše', () => {
  const hrad=()=>dum(kvadr(40,20)), rada=()=>Array.from({length:9},(_,i)=>dum(kvadr(12,14,26+12*i,0)));
  const h1=hrad(), r1=rada();
  uprav([h1,...r1]);
  assert.ok(r1.slice(0,5).every(b=>b.hrad),'samota');
  const h2=hrad(), r2=rada(), mesto=Array.from({length:60},(_,i)=>dum(kvadr(12,14,-110+(i%15)*14,40+Math.floor(i/15)*20)));
  uprav([h2,...r2,...mesto]);
  assert.ok(h2.hrad && !r2.slice(1).some(b=>b.hrad),'město');
  assert.ok(!mesto.some(b=>b.hrad));
});

test('Palác v ulici nezmění sousedy a kostel v hradu zůstane kostelem', () => {
  const palac=dum(kvadr(30,20),18), soused=dum(kvadr(20,20,25,0),15);
  uprav([palac,soused],'palac');
  assert.equal(palac.hrad,'palac');
  assert.equal(model(palac).zed,undefined,'má okna, ne holou zeď');
  assert.deepEqual([soused.hrad,soused.tvar,soused.omitka],[undefined,undefined,undefined]);
  const hrad=dum(kvadr(40,20)), kostel=dum(kvadr(10,20,25,0),20,{typ:'church'});
  uprav([hrad,kostel]);
  assert.deepEqual([kostel.typ,kostel.hrad,kostel.tvar],['church',undefined,undefined]);
});

test('Výsledek je pokaždé stejný a chybějící podklady nevadí', () => {
  const p=sBastami(), pokus=()=>{ const domy=[{id:'a',p,h:5},{id:'b',p:kvadr(9,9,0,28),h:5}]; uprav(domy); return JSON.stringify(domy); };
  assert.equal(pokus(),pokus());
  const domy=[dum(kvadr(12,12))];
  upravHrady(domy,CZ,undefined,undefined); upravHrady([],CZ,[{x:0,z:0,hrad:'hrad'}],{});
  assert.equal(domy[0].hrad,undefined);
});

test('Cimbuří drží na hraně zdi a nesahá přes lem střechy', () => {
  for(const detail of [true,false]) {
    const body=[], d={p:kvadr(20,12),y:15};
    cimburi(d,1,(x,y,z,c,u,v,jas)=>body.push([x,y,z,jas]),{},detail);
    assert.ok(body.length%3===0 && body.length>200);
    for(const [x,y,z,jas] of body) {
      assert.ok([x,y,z,jas].every(Number.isFinite));
      assert.ok(y>=14.97 && y<=16.23,String(y));
      const od=Math.max(Math.abs(x)-10,Math.abs(z)-6);
      assert.ok(od>-.6 && od<.6,String(od));
    }
  }
});

// Japonsko: stejný obdélník jako hlavní věž v Himedži, natočený o 20 stupňů
const JP={...zaklad,region:'vychod',stat:'JPN'};
const natoc=(p,u)=>p.map(([x,z])=>[x*Math.cos(u)-z*Math.sin(u),x*Math.sin(u)+z*Math.cos(u)]);

test('Jedno patro z mapy nedá změřenému zámku kostelní okna', () => {
  const zamek=levels=>dum(kvadr(60,30),20,{typ:'castle',levels,dmp:true,hrad:'zamek',tvar:'hipped',vyskaStrechy:7});
  const model=b=>modelDomu(b,{buildings:[b],meta:{},origin:[14.6,49.8]},{stat:'CZE',region:'stred',valba:.5},()=>0);
  assert.notEqual(model(zamek(1)).patra,1);
  assert.equal(model(zamek(3)).patra,3);
  assert.equal(model({...zamek(1),hrad:undefined,typ:'house',h:9,vyskaStrechy:3}).patra,1);
});

test('Japonský hrad má kamennou podezdívku a zužující se patra se střechami', () => {
  const vez=dum(natoc(kvadr(28,21),.35),47,{typ:'castle'}), brana=dum(kvadr(12,8,50,0),6), domy=[vez,brana];
  assert.equal(uprav(domy,'hrad',JP).veze,1);
  const patra=domy.filter(b=>String(b.id).includes('/patro')), strechy=domy.filter(b=>String(b.id).includes('/strecha'));
  assert.ok(patra.length>=4 && patra.length===strechy.length,`${patra.length} pater`);
  assert.ok(vez.h>13 && vez.h<16 && vez.material==='stone',`podezdívka ${vez.h}`);
  // Celá věž zůstane vysoká jako v mapě a každé patro stojí na předchozím.
  const vrch=Math.max(...domy.map(b=>b.h));
  assert.ok(Math.abs(vrch-47)<.8,`vrchol ${vrch}`);
  for(let i=0;i<patra.length;i++) {
    assert.ok(Math.abs(patra[i].spodek-(i ? patra[i-1].h : vez.h))<1e-6);
    if(i) assert.ok(plocha(patra[i].p)<.95*plocha(patra[i-1].p));
    assert.ok(plocha(strechy[i].p)>plocha(patra[i].p),'střecha přečnívá');
    assert.ok(strechy[i].spodek<patra[i].h && strechy[i].h>patra[i].h);
    assert.equal(patra[i].rodic,vez.rodic,'díly sdílejí patu');
  }
  // Směr stěn zůstal podle obrysu.
  const o=obdelnik(patra[0].p);
  assert.ok(Math.abs(Math.abs(o.c*Math.cos(.35)+o.s*Math.sin(.35))-1)<1e-6 || Math.abs(o.c*Math.cos(.35)+o.s*Math.sin(.35))<1e-6);
  assert.equal(brana.hrad,'hrad');
  assert.ok(vez.sidlo && domy.every(b=>b.sidlo===vez.sidlo),'věž, její patra i brána patří k sobě');
  assert.ok(brana.tvar && brana.vyskaStrechy>0);
  for(const b of domy) assert.ok(b.h>(b.spodek || 0) && b.p.every(q=>q.every(Number.isFinite)));
});

test('Výška japonské věže: změřená platí, počet pater se přepočte', () => {
  assert.equal(vyskaVeze(47,600,0),47);
  assert.equal(vyskaVeze(43.5,600,0),43.5);
  // Pět podlaží po 3,66 metru je 19 metrů, hradní patro je ale vyšší a stojí na podezdívce.
  assert.ok(vyskaVeze(19,500,0)>30);
  assert.ok(vyskaVeze(5,400,0)>=14 && vyskaVeze(undefined,400,0)<=24);
});

test('Vnořené obrysy ósacké věže splynou a podezdívka z mapy se použije', () => {
  const osaka=[dum(kvadr(30,28),19),dum(kvadr(25,23),23),dum(kvadr(20,18),26),dum(kvadr(14,12),30)];
  uprav(osaka,'hrad',JP);
  assert.equal(osaka.filter(b=>!String(b.id).startsWith('h') || /patro|strecha/.test(b.id)).length+1,osaka.length,'zůstal jeden obrys a jeho patra');
  const hirosima=[dum(kvadr(24,18),39,{spodek:12})];
  uprav(hirosima,'hrad',JP);
  assert.equal(hirosima[0].h,12);
  assert.equal(hirosima[0].spodek,undefined);
  assert.ok(Math.abs(Math.max(...hirosima.map(b=>b.h))-39)<.8);
});

test('Palác, řadový dům ani dům mezi věžáky v Japonsku hradní věž nedostane', () => {
  const zkus=(domy,druh='hrad')=>{ const pred=JSON.stringify(domy), meta={}; japonskeHrady(domy,[{x:0,z:0,hrad:druh}],meta); assert.equal(meta.hrady,undefined); assert.equal(JSON.stringify(domy),pred); };
  zkus([dum(kvadr(28,21),20)],'palac');
  zkus([dum(kvadr(28,21),20)],'zricenina');
  zkus([dum(kvadr(28,21),9)]);
  zkus([dum(kvadr(60,20),24)]);
  zkus([dum(kvadr(28,21),20),dum(kvadr(20,20,42,0),30),dum(kvadr(20,20,-42,0),30)]);
  zkus([dum(kvadr(28,21),20,{typ:'hospital'})]);
  japonskeHrady([],[],undefined);
});

test('Mrakodrap se jménem paláce nedostane střechu', () => {
  const veza=dum(kvadr(60,60),237), palac=dum(kvadr(60,40),22);
  uprav([veza],'palac');
  assert.equal(veza.tvar,undefined);
  assert.equal(veza.h,237);
  uprav([palac],'palac');
  assert.ok(palac.tvar && palac.vyskaStrechy>0);
});

test('Katedrála uvnitř hradu zůstane katedrálou, i když ji mapa kreslí po dílech', () => {
  const hrad=dum(kvadr(40,16),5,{typ:'castle'}), lod=dum(kvadr(18,40,45,0),24,{rodic:'omt/1',rodicTyp:'cathedral'}), pred=JSON.stringify(lod);
  uprav([hrad,lod]);
  assert.ok(hrad.hrad);
  assert.equal(JSON.stringify(lod),pred);
});

test('Vasil Blažený má osm barevných kopulí ve dvou barvách a jinde se nic nezmění', () => {
  const kruh=(r,x=0,z=0,n=8)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
  const origin=[37.623066,55.752485], kostel={typ:'church',rodic:'omt/9',rodicTyp:'church'};
  const domy=[...Array.from({length:62},(_,i)=>dum(kruh(3+i%7,i%9-4,i%5-2),12+i%30,{...kostel,spodek:i%11})),
    // Plátek kopule, kříž nad ní a zděný dřík pod ní na severním místě
    dum(kruh(4.2,-5.8,-12.1),32,{...kostel,spodek:30}),dum(kruh(.4,-5.8,-12.1,4),39,{...kostel,spodek:36.6}),dum(kruh(3.4,-5.8,-12.1),28,{...kostel,spodek:6})];
  const [platek,kriz,drik]=domy.slice(-3), jinde=JSON.parse(JSON.stringify(domy));
  vymalujVasila(domy,origin);
  const kopule=domy.filter(b=>b.vzor);
  assert.equal(kopule.length,9,'osm malovaných a zlatá nad prostřední věží');
  assert.ok(!domy.includes(platek) && domy.includes(kriz) && domy.includes(drik));
  assert.equal(kriz.omitka,0xd6a53c);
  for(const k of kopule) {
    assert.ok(k.h>k.spodek && k.vrsek==='malovana' && k.vzor.barvy.length===2);
    const dily=[0,0];
    for(let i=0;i<48;i++) for(let j=0;j<12;j++) dily[dilVzoru(k.vzor.druh,(i+.5)/48,(j+.5)/12)]++;
    assert.ok(Math.min(...dily)>.2*(dily[0]+dily[1]),`${k.vzor.druh} ${dily}`);
    // Kopule se dá postavit a drží výšku.
    const d=model(k,{...zaklad,stat:'RUS'});
    assert.ok(Math.abs(d.y+d.hreben-k.h)<.05,`${d.y+d.hreben} × ${k.h}`);
    assert.deepEqual(d.vzor,k.vzor);
  }
  const pred=JSON.stringify(jinde);
  vymalujVasila(jinde,[14.42,50.08]);
  assert.equal(JSON.stringify(jinde),pred);
  const malo=jinde.slice(0,20), predMalo=JSON.stringify(malo);
  vymalujVasila(malo,origin);
  assert.equal(JSON.stringify(malo),predMalo,'bez podrobných dílů není co malovat');
});
