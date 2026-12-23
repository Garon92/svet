// Evidence budov, stáří zástavby, bloky a sloh domů. Bez sítě, odpovědi jsou zkrácené vzory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evidence, evidenceMista, evidenceBudov, overZaznam, pouzijEvidenci, bodUvnitr } from '../assets/planeta/evidence.js';
import { rokBarvy, stariMesta } from '../assets/planeta/stari-mesta.js';
import { oznacBloky } from '../assets/planeta/bloky.js';
import { bytovyDum, verejnyDum, znakyPruceli, znakyPanelu, staraTovarna, doba, znak } from '../assets/planeta/sloh.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { zed } from '../assets/planeta/ucel.js';
import { rozvrzeniSteny } from '../assets/planeta/zdivo.js';
import { uvnitr } from '../assets/planeta/prostor.js';

const obdelnik=(x,z,l,w)=>[[x,z],[x+l,z],[x+l,z+w],[x,z+w]];
const zdroj=id=>evidence.find(z=>z.id===id);
const cti=(id,odpoved)=>zdroj(id).cti(odpoved).map(([m,f])=>[m,overZaznam(f)]);
const bod=(x,y)=>({type:'Point',coordinates:[x,y]});
const ctverecek=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+2,y],[x+2,y+2],[x,y+2],[x,y]]]});

test('Každé místo má nejvýš jednu evidenci a dotaz prozradí jen zaokrouhlený výřez',()=>{
  assert.equal(evidenceMista([14.42,50.08],'CZE').id,'ruian');
  assert.equal(evidenceMista([2.35,48.86],'FRA').id,'bdtopo');
  assert.equal(evidenceMista([16.37,48.21],'AUT').id,'viden');
  assert.equal(evidenceMista([-73.98,40.75],'USA').id,'pluto');
  for(const [m,s] of [[[-.13,51.51],'GBR'],[[13.4,52.5],'DEU'],[[15.44,47.07],'AUT'],[[-87.63,41.88],'USA'],[[0,0],undefined]])
    assert.equal(evidenceMista(m,s),undefined);
  for(const z of evidence) {
    const adresy=z.adresy(['14.12000','50.34000','14.13000','50.35000']);
    assert.ok(adresy.length && adresy.every(u=>u.startsWith('https://') && u.includes('14.1')),z.id);
    assert.ok(z.kredit && z.nazev && z.licence && z.odkaz.startsWith('https://') && z.limit<=4200000,z.id);
  }
});

test('Dotaz na evidenci neobsahuje přesnou polohu hráče a výpadek ani nesmysl hru nezastaví',async t=>{
  const puvodni=globalThis.fetch, adresy=[];
  let odpoved=()=>new Response('{"features":[]}',{headers:{'content-type':'application/json'}});
  globalThis.fetch=async u=>{ adresy.push(String(u)); return odpoved(); };
  t.after(()=>{ globalThis.fetch=puvodni; });
  assert.equal(await evidenceBudov([14.4234567,50.0876543],undefined,'CZE'),undefined);
  assert.equal(adresy.length,1);
  assert.ok(!/14\.42345|50\.08765/.test(adresy[0]));
  // Střed výřezu leží na mřížce po 0,004 stupně.
  const [w,s,e,n]=new URL(adresy[0]).searchParams.get('geometry').split(',').map(Number);
  assert.ok(Math.abs((w+e)/2-14.424)<1e-4 && Math.abs((s+n)/2-50.088)<1e-4);
  for(const chyba of [()=>new Response('nic',{status:503}),()=>new Response('<html>',{headers:{'content-type':'text/html'}}),
    ()=>new Response('{',{headers:{'content-type':'application/json'}}),()=>{ throw new TypeError('síť'); }]) {
    odpoved=chyba;
    assert.equal(await evidenceBudov([14.42,50.08],undefined,'CZE'),undefined);
  }
  assert.equal(await evidenceBudov([0,0],undefined,undefined),undefined);
  odpoved=()=>Response.json({features:[{geometry:{x:14.4201,y:50.0801},attributes:{dokonceni:Date.UTC(1908,5,1),pocetpodlazi:5}},
    {geometry:{x:15.9,y:50.08},attributes:{pocetpodlazi:3}}]});
  const v=await evidenceBudov([14.42,50.08],undefined,'CZE');
  assert.equal(v.evidence.length,1,'dům o sto kilometrů dál do výřezu nepatří');
  assert.deepEqual([v.evidence[0].rok,v.evidence[0].patra,v.evidenceZdroj.id],[1908,5,'ruian']);
  assert.ok(Math.abs(v.evidence[0].x-7.1)<.3 && Math.abs(v.evidence[0].z+11.1)<.3);
});

test('Osm evidencí převede svá pole na společný zápis',()=>{
  assert.deepEqual(cti('ruian',{features:[{geometry:{x:14,y:50},attributes:{dokonceni:Date.UTC(1974,0,1),druhkonstrukcekod:4,pocetpodlazi:8,pocetbytu:32,zpusobvyuzitikod:6}}]}),
    [[[14,50],{rok:1974,patra:8,bytu:32,typ:'apartments',zdivo:'panel'}]]);
  assert.equal(cti('ruian',{features:[{geometry:{x:14,y:50},attributes:{dokonceni:null,zpusobvyuzitikod:19}}]})[0][1].rok,undefined);
  assert.deepEqual(cti('bdtopo',{features:[{geometry:ctverecek(2,48),properties:{usage_1:'Résidentiel',usage_2:'Commercial et services',nombre_d_etages:6,
    nombre_de_logements:14,date_d_apparition:'1890-01-01Z',materiaux_des_murs:'10',hauteur:18.4}}]}),
  [[[3,49],{rok:1890,patra:6,bytu:14,okap:18.4,typ:'apartments',zdivo:'kamen',obchod:true}]]);
  assert.equal(cti('bdtopo',{features:[{geometry:ctverecek(2,48),properties:{usage_1:'Annexe',hauteur:2.6}}]})[0][1].typ,'shed');
  assert.deepEqual(cti('bag',{features:[{geometry:ctverecek(4,52),properties:{bouwjaar:1671,gebruiksdoel:'woonfunctie,winkelfunctie',aantal_verblijfsobjecten:4}},
    {geometry:ctverecek(4,52),properties:{bouwjaar:9999,gebruiksdoel:'kantoorfunctie',aantal_verblijfsobjecten:1}}]}),
  [[[5,53],{rok:1671,bytu:4,typ:'apartments',obchod:true}],[[5,53],{typ:'office'}]]);
  const svycarsko=cti('gwr',{results:[{geometry:bod(7,47),properties:{gstat:1004,gbaup:8012,gastw:4,ganzwhg:7,gklas:1122}},
    {geometry:bod(7,47),properties:{gstat:1007,gbauj:1950}}]});
  assert.equal(svycarsko.length,1,'zbouraný dům');
  assert.deepEqual([svycarsko[0][1].rok,svycarsko[0][1].patra,svycarsko[0][1].bytu],[1932,4,7]);
  assert.deepEqual(cti('viden',{features:[{geometry:bod(16,48),properties:{L_BAUJ:'1848-1918',GESCH_ANZ:5,L_NUTZUNG:'Wohnen',L_BAUTYP:'2.1 Paläste'}}]}),
    [[[16,48],{rok:1883,patra:5,typ:'apartments',palac:true}]]);
  assert.deepEqual(cti('pluto',[{longitude:'-73.99',latitude:'40.72',yearbuilt:'1900',bldgclass:'C7',numfloors:'6.00',unitsres:'24'},
    {longitude:'-74',latitude:'40.72',yearbuilt:'0',bldgclass:'L1',numfloors:'5',unitsres:'0'}]),
  [[[-73.99,40.72],{rok:1900,patra:6,bytu:24,typ:'apartments',obchod:true}],[[-74,40.72],{patra:5,typ:'industrial',loft:true}]]);
  assert.deepEqual(cti('sf',[{the_geom:bod(-122,37),year_property_built:'1906',number_of_stories:'3',number_of_units:'3',use_definition:'Multi-Family Residential'}]),
    [[[-122,37],{rok:1906,patra:3,bytu:3,typ:'apartments'}]]);
  assert.deepEqual(cti('melbourne',[{location:{lon:144.96,lat:-37.81},construction_year:'2004',number_of_floors_above_ground:'38',predominant_space_use:'Office'},{construction_year:'1990'}]),
    [[[144.96,-37.81],{rok:2004,patra:38,typ:'office'}],[undefined,{rok:1990}]]);
});

test('Nesmyslná hodnota vypadne sama, zbytek záznamu zůstane',()=>{
  assert.deepEqual(overZaznam({rok:19,patra:4}),{patra:4});
  assert.deepEqual(overZaznam({rok:1890,patra:900,bytu:-2,okap:.4}),{rok:1890});
  assert.equal(overZaznam({rok:0,patra:0,bytu:0}),undefined);
  // Těžiště domu do U padne na dvůr, bod musí ležet v křídle.
  const u=[[0,0],[30,0],[30,40],[22,40],[22,8],[8,8],[8,40],[0,40]], b=bodUvnitr(u);
  assert.ok(uvnitr(u,...b),String(b));
  assert.equal(bodUvnitr([[0,0],[1,1],[2,2]]),undefined);
});

test('Evidence doplní rok a podlaží, změřenou výšku nechá být a přístavek není dům',()=>{
  const buildings=[
    {id:1,p:obdelnik(0,0,18,14),h:9},
    {id:2,p:obdelnik(30,0,18,14),h:21.7,mereni:true,levels:6},
    {id:3,p:obdelnik(60,0,6,5),h:7},
    {id:4,p:obdelnik(90,0,18,14),h:9},
    {id:5,p:obdelnik(2,2,5,5),h:12,rodic:1},
    {id:6,p:obdelnik(130,0,18,14),h:9,levels:3},
  ], meta={};
  pouzijEvidenci({buildings,meta},{evidenceZdroj:zdroj('ruian'),evidence:[
    {x:9,z:7,rok:1901,patra:5,bytu:9,zdivo:'cihla',typ:'apartments'},{x:12,z:7,rok:1905,patra:5,typ:'apartments'},
    {x:39,z:7,rok:1935,patra:4},{x:63,z:2.5,vedlejsi:true},{x:500,z:500,rok:1800},{x:139,z:7,patra:7},
  ]});
  const [a,b,c,d,e,f]=buildings;
  assert.deepEqual([a.rok,a.levels,a.evidencePatra,a.bytu,a.zdivo,a.h],[1905,5,true,9,'cihla',0]);
  assert.deepEqual([b.rok,b.h],[1935,21.7]);
  assert.equal(c.typ,'shed');
  assert.deepEqual([d.evidence,d.rok],[undefined,undefined]);
  assert.deepEqual([e.rok,e.zdivo],[1905,'cihla'],'věž zakreslená zvlášť patří k domu');
  assert.deepEqual([f.levels,f.evidencePatra],[3,undefined],'podlaží zapsaná v mapě mají přednost');
  assert.deepEqual(meta.evidence,{zdroj:'ruian',domy:4,roky:2,patra:1});
  const prazdne={buildings:[{id:1,p:obdelnik(0,0,9,9)}],meta:{}};
  pouzijEvidenci(prazdne,{});
  assert.deepEqual(prazdne.meta,{});
});

test('Barva družicové mapy dá správný rok a dům na rozhraní patří ke staršímu',async t=>{
  assert.deepEqual([rokBarvy(0xd5,0,0),rokBarvy(0,0xbe,0),rokBarvy(0x7e,0,0x8e)],[1985,2000,2015]);
  assert.deepEqual([rokBarvy(0,0,0),rokBarvy(255,255,255),rokBarvy(128,128,128)],[0,0,0]);
  assert.equal(rokBarvy(0xd4,3,2),1985);
  const puvodni=globalThis.fetch, adresy=[];
  globalThis.fetch=async u=>{ adresy.push(String(u)); return new Response(new Uint8Array(400),{headers:{'content-type':'image/png'}}); };
  t.after(()=>{ globalThis.fetch=puvodni; });
  // Levá polovina stojí od roku 1985, pravá od 2005, spodní čtvrtina je prázdná.
  const body=()=>{ const d=new Uint8Array(96*96*4);
    for(let j=0;j<72;j++) for(let i=0;i<96;i++) d.set(i<48 ? [0xd5,0,0,255] : [0,0xa8,0xaf,255],4*(j*96+i));
    return d; };
  const m=await stariMesta([14.4234567,50.0876543],undefined,body);
  assert.ok(!/14\.42345|50\.08765/.test(adresy[0]));
  assert.equal(m.bajty,400);
  assert.deepEqual([m.zastaveno(-500,-500),m.zastaveno(700,-500),m.zastaveno(-500,1100)],[1985,2005,0]);
  assert.equal(m.zastaveno(9000,0),0);
  const pres=[...Array(60)].map((_,i)=>m.zastaveno(-120+i*4,-500));
  assert.ok(pres.every((v,i)=>v===1985 || v===2005 && pres.slice(i).every(w=>w===2005)));
  assert.equal(await stariMesta([0,-70],undefined,body),undefined);
  assert.equal(await stariMesta([14,50],undefined,()=>undefined),undefined);
});

// Blok 90 × 70 metrů s domy kolem dvora, panelová řada a osamělý dům.
function mesto() {
  const domy=[];
  let id=1;
  const d=(...a)=>{ domy.push({id:id++,p:obdelnik(...a)}); return domy.at(-1); };
  const blok=[...Array(6)].flatMap((_,i)=>[d(i*15,0,15,14),d(i*15,56,15,14)]).concat([0,1,2].flatMap(i=>[d(0,14+i*14,14,14),d(76,14+i*14,14,14)]));
  const panel=[0,1,2,3,4].map(i=>d(300+i*22,0,22,12));
  const sam=d(500,0,20,16), s1=d(600,0,12,10), kulna=d(612,0,4,5), s2=d(616,0,12,10);
  return {domy,blok,panel,sam,s1,s2,kulna};
}
test('Uzavřený blok, panelová řada a osamělý dům se poznají z půdorysů',()=>{
  const m=mesto();
  oznacBloky(m.domy);
  assert.ok(m.blok.every(b=>b.celek?.blok && !b.celek.rada && b.celek.n===18),JSON.stringify(m.blok[0].celek));
  assert.ok(m.panel.every(b=>b.celek && !b.celek.blok && b.celek.rada && Math.abs(b.celek.sirka-12)<.1));
  assert.ok(m.panel[2].dotyk>.3 && m.panel[0].dotyk<m.panel[2].dotyk);
  assert.deepEqual([m.sam.celek,m.sam.dotyk],[undefined,0]);
  assert.deepEqual([m.s1.celek,m.s2.celek],[undefined,undefined],'kůlna dva domy nespojí');
});

const cr={region:'stred',stat:'CZE'}, los=(f,n=400)=>{ const p={}; for(let i=0;i<n;i++) { const v=f(i); p[v]=(p[v]||0)+1; } return k=>(p[k]||0)/n; };
test('Rok stavby a stavivo rozhodnou o podobě obytného domu',()=>{
  const dum=(b,profil=cr,v=18,m2=300)=>los(id=>bytovyDum(typ,{id,levels:Math.round(v/3.1),...b},profil,{},m2,v));
  assert.equal(dum({rok:1974,zdivo:'panel'})(typ.bytovy),1);
  assert.equal(dum({rok:2001,zdivo:'panel'})(typ.novy),1);
  assert.equal(dum({rok:2012})(typ.novy),1);
  assert.equal(dum({rok:1900})(typ.mestsky),1,'pražský činžák');
  assert.equal(dum({rok:1948})(typ.prosty),1);
  assert.equal(dum({rok:1955})(typ.mestsky),1,'socialistický realismus');
  assert.equal(dum({rok:1955},cr,8)(typ.prosty),1,'nízký dům se nezdobil');
  const mezivalecny=dum({rok:1932});
  assert.ok(mezivalecny(typ.prosty)>.5 && mezivalecny(typ.mestsky)>.2 && mezivalecny(typ.bytovy)===0);
  const amsterdam=dum({rok:1900},{region:'atlantik',stat:'NLD'});
  assert.ok([typ.cihla,typ.radovy].reduce((s,k)=>s+amsterdam(k),0)===0,'tropický Atlantik nemá cihlové domy');
  const holandsko=dum({rok:1900},{region:'zapad',stat:'NLD'},12);
  assert.ok(holandsko(typ.cihla)+holandsko(typ.radovy)>.78);
  assert.equal(dum({rok:1890,zdivo:'kamen'},{region:'zapad',stat:'FRA'})(typ.mestsky),1);
  // Bez roku rozhodne tvar zástavby: blok není sídliště a vysoký solitér není činžák.
  const blok=dum({celek:{blok:true}});
  assert.ok(blok(typ.mestsky)+blok(typ.palac)>.68 && blok(typ.bytovy)===0);
  assert.equal(dum({},cr,36,420)('undefined'),1);
  assert.equal(doba({zastavenoOd:1985}),0,'rok 1985 znamená jen „tehdy už stálo“');
  assert.equal(doba({zastavenoOd:2004}),2004);
  assert.equal(doba({rok:1890,zastavenoOd:2004}),1890);
});

test('Prosklené jsou jen novější kanceláře, stará továrna má okna a sál školy ne',()=>{
  const kde=(druh,b,m2=900,v=20)=>los(id=>verejnyDum(typ,{id,...b},druh,m2,v));
  const nove=kde('kancelar',{rok:2006});
  assert.ok(nove(typ.sklo)>.5 && nove(typ.kancelare)>.25 && nove(typ.sklo)+nove(typ.kancelare)===1);
  assert.equal(kde('kancelar',{rok:1912})(typ.palac),1);
  assert.equal(kde('kancelar',{})('undefined'),1);
  assert.equal(kde('skola',{rok:1888})(typ.ustav),1);
  assert.equal(kde('skola',{rok:1975})('undefined'),1);
  assert.equal(kde('vyroba',{rok:1905})(typ.tovarna),1);
  assert.equal(staraTovarna({rok:1988},900,12),false);
  assert.equal(staraTovarna({loft:true},900,16),true);
});

test('Francouzská okna mají zábradlí, česká skoro nikdy, a dům vypadá pokaždé stejně',()=>{
  const podil=(stat,region,z,arch=typ.mestsky)=>los(id=>!!(znakyPruceli(typ,{arch},{id},{stat,region}) & z))(true);
  assert.ok(podil('FRA','zapad',znak.zabradli)>.82);
  assert.equal(podil('CZE','stred',znak.zabradli),0);
  assert.ok(podil('ITA','stredomori',znak.okenice)>.5);
  assert.equal(podil('CZE','stred',znak.okenice),0);
  assert.ok(podil('CZE','stred',znak.okenice,typ.statek)<.1 && podil('CZE','stred',znak.okenice,typ.bungalov)<.1,'český domek okenice většinou nemá');
  assert.ok(podil('FRA','zapad',znak.okenice,typ.vila)>.65 && podil('CHE','stred',znak.okenice,typ.statek)>.6);
  assert.equal(podil('CZE','stred',znak.hladky),0,'hladký kabát patří panelákům');
  assert.equal(znakyPruceli(typ,{arch:typ.mestsky},{id:77},cr),znakyPruceli(typ,{arch:typ.mestsky},{id:77},cr));
  assert.equal(znakyPanelu(.1,'CZE')&znak.hladky,znak.hladky);
  assert.equal(znakyPanelu(.9,'CZE')&znak.hladky,0);
  // Barevná pole a spáry patří k panelákům u nás a na východ od nás, ne do Seattlu.
  assert.ok(podil('CZE','stred',znak.pruhy,typ.bytovy)>.4 && podil('RUS','vychod',znak.pruhy,typ.bytovy)>.4);
  for(const [stat,region] of [['USA','zapad'],['FRA','zapad'],['BRA','tropy']]) {
    assert.deepEqual([podil(stat,region,znak.pruhy,typ.bytovy),podil(stat,region,znak.hladky,typ.bytovy)],[0,1],stat);
    for(const styl of [.04,.3,.62,.9]) assert.equal(znakyPanelu(styl,stat),znak.hladky);
  }
  assert.ok(podil('USA','zapad',znak.pruhy)>.3,'ostatní průčelí se nemění');
});

test('Dlouhé průčelí nad přízemní přístavbou okna má, štít činžáku zůstane slepý',()=>{
  const stena=(delka,sousedPatra,navic={},nej=delka)=>{
    const f={x:0,z:0,xx:delka,zz:0,ux:1,uz:0,nx:0,nz:-1,i:0,delka,nej};
    rozvrzeniSteny({arch:typ.mestsky,vyska:18,min:0,y:18,styl:.9,...navic},f,{patra:6,krok:3},()=>0,()=>sousedPatra*3);
    return f;
  };
  for(const [f,min] of [[stena(26,1),3],[stena(40,3),9]]) assert.ok(!f.kod && Math.abs(f.min-min)<.01,String(f.min));
  for(const f of [stena(15,1),stena(26,3),stena(40,5),stena(19,1,{},40),stena(26,1,{rada:{sx:1,sz:0}})]) {
    assert.equal(f.kod,zed.omitka);
    assert.equal(f.pozarni,true);
  }
  // Nový obchodní dům má výhled i nad o něco nižším sousedem, starý úřad v bloku ne.
  const dum=(rok,sousedPatra,delka=16)=>stena(delka,sousedPatra,{arch:typ.ustav,rok},40);
  assert.ok(!dum(2007,3).kod && Math.abs(dum(2007,3).min-9)<.01);
  for(const f of [dum(2007,5),dum(1908,3),dum(undefined,3),dum(2007,3,4)]) assert.ok(f.kod);
});
