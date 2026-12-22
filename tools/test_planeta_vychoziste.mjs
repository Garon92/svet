import test from 'node:test';
import assert from 'node:assert/strict';
import { vychoziste, mimoKoleje, naHore, obrysStavby } from '../assets/planeta/vychoziste.js';
import { jmenoMista, jmenaStaveb, jmenoStavby, nejblizsiPopis, polarniNazev } from '../assets/planeta/ulice.js';
import { indexBudov, uvnitr } from '../assets/planeta/prostor.js';

const obdelnik=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const dum=(x0,z0,x1,z1,h,zeme=5)=>({p:obdelnik(x0,z0,x1,z1),x0,x1,z0,z1,y:zeme+h,hreben:0});
function svet(domy,{teren=()=>5,typ=()=>50,trasa=()=>undefined}={}) {
  return {teren,typ,trasa,strecha:indexBudov(domy)};
}
const najdi=(domy,vstup={},mapa)=>vychoziste({domy,dopad:[0,0],sirka:50,...vstup},svet(domy,mapa));
// Jak daleko a pod jakým úhlem vidí hráč střed stavby od směru svého pohledu.
function odchylka(m,x=0,z=0) {
  const k=Math.atan2(x-m.x,m.z-z)-m.smer;
  return Math.abs(Math.atan2(Math.sin(k),Math.cos(k)));
}

test('Z volné země se start nehýbe, ze střechy se přesune před dům', () => {
  assert.equal(najdi([dum(30,30,50,50,8)]),undefined);
  const domy=[dum(-6,-5,6,5,7)], m=najdi(domy);
  assert.ok(m.vzdalenost>=7 && m.vzdalenost<30,`vzdálenost ${m.vzdalenost}`);
  assert.equal(indexBudov(domy)(m.x,m.z),-Infinity);
  assert.ok(odchylka(m)<.2);
  // Na severní polokouli se dívá k severu, aby měla stavba slunce z čela.
  assert.ok(m.z>0 && Math.abs(m.x)<m.z);
  assert.ok(najdi(domy,{sirka:-34}).z<0);
});

test('Vysokou věž ukáže z dálky a zvedne pohled, z nízkého domu neodejde daleko', () => {
  const vez=najdi([dum(-7,-7,7,7,96)]), dumek=najdi([dum(-5,-5,5,5,5)]);
  assert.ok(vez.vzdalenost>70 && vez.vzdalenost<200,`věž ${vez.vzdalenost}`);
  assert.ok(dumek.vzdalenost<25,`dům ${dumek.vzdalenost}`);
  assert.ok(vez.sklon>.05 && vez.sklon<=.24);
  assert.ok(Math.abs(dumek.sklon+.075)<1e-6);
});

test('Z kolejiště přejde na nejbližší chodník, u tramvaje zůstane', () => {
  // Koleje vedou k severu v zářezu hlubokém pět metrů, za zdí je ulice.
  const trasa=podtrida=>(x,z)=>Math.abs(x)<9 ? {koleje:true,podtrida,w:3} : Math.abs(x-19)<2 ? {w:3,trida:'path'} : Math.abs(x+19)<5 ? {w:9} : undefined;
  const mapa={teren:x=>Math.abs(x)<10?5:10,typ:()=>50};
  const m=mimoKoleje([0,0],svet([dum(-40,-40,-26,40,9,10)],{...mapa,trasa:trasa('rail')}));
  assert.ok(Math.abs(m.x-19)<2.5 && Math.abs(m.z)<10,JSON.stringify(m));
  assert.equal(mimoKoleje([0,0],svet([],{...mapa,trasa:trasa('tram')})),undefined);
  assert.equal(mimoKoleje([19,0],svet([],{...mapa,trasa:trasa('rail')})),undefined);
  // Uprostřed vody s železničním mostem není kam ustoupit.
  assert.equal(mimoKoleje([0,0],svet([],{teren:x=>Math.abs(x)<9?5:-3,typ:()=>80,trasa:trasa('rail')})),undefined);
});

test('Kousek pod vrcholem začne na něm, na úbočí ani v mírném svahu ne', () => {
  // Kužel s vrcholem 30 m na východ, sklon 42 stupňů.
  const hora=(sklon=.9)=>(x,z)=>3000-sklon*Math.hypot(x-30,z);
  const m=naHore([0,0],svet([],{teren:hora()}));
  assert.ok(Math.hypot(m.x-30,m.z)<5 && m.vrchol,JSON.stringify(m));
  assert.equal(naHore([0,0],svet([],{teren:hora(.2)})),undefined,'mírný kopec');
  // Pod chatou na vrcholu zůstane start, kde byl.
  assert.ok(!naHore([0,0],svet([dum(20,-9,40,9,8,3000)],{teren:hora()}))?.vrchol);
  // Rovný svah bez vrcholu: 45 stupňů a nikde nic lepšího.
  assert.equal(naHore([0,0],svet([],{teren:x=>2000+x})),undefined);
});

test('Ze skalní stěny přejde na nejbližší římsu, ne do vody ani na trať', () => {
  // Stěna 56 stupňů stoupá k severu, od 24. do 60. metru ji přerušuje rovná římsa.
  const teren=(_x,z)=>{ const d=-z; return 500+1.5*(d<24 ? d : d<60 ? 24 : d-36); };
  const m=naHore([0,0],svet([],{teren}));
  assert.ok(m.z<-26 && m.z>-60 && Math.abs(m.x)<20,JSON.stringify(m));
  assert.equal(naHore([0,0],svet([],{teren,typ:(_x,z)=>z<-20?80:60})),undefined);
  assert.equal(naHore([0,0],svet([],{teren,trasa:(_x,z)=>z<-20?{koleje:true}:undefined})),undefined);
});

test('Místo není v domě, na vodě, za jinou budovou ani v lese', () => {
  const stavba=dum(-15,-15,15,15,20);
  // Na jihu stojí přes ulici vysoký blok, na východě voda, na západě les.
  const domy=[stavba,dum(-90,24,90,60,30)];
  const typ=(x,z)=>x>20?80:x<-20?10:50, teren=x=>x>20?-1:5;
  const m=najdi(domy,{},{typ,teren});
  assert.ok(m.z<-15 && Math.abs(m.x)<=20,JSON.stringify(m));
  assert.ok(odchylka(m)<.2);
});

test('Z úzké uličky nemíří do zdi a mezi domy bez volna zůstane na střeše', () => {
  const uzka=[dum(-10,-10,10,10,12)];
  for(const [a,b,c,d] of [[-60,15,60,60],[-60,-60,60,-15],[-60,-15,-15,15],[15,-15,60,15]])uzka.push(dum(a,b,c,d,12));
  const m=najdi(uzka);
  assert.ok(m && m.smer===undefined && m.sklon===undefined);
  assert.equal(indexBudov(uzka)(m.x,m.z),-Infinity);
  assert.equal(najdi([dum(-500,-500,500,500,12)]),undefined);
});

test('Aréna patří ke stavbě a skrytý obrys platí i mezi jejími díly', () => {
  const prstenec={...dum(-80,-70,80,70,40),diry:[obdelnik(-40,-30,40,30)]};
  const plosina=dum(-30,-20,30,20,1);
  assert.equal(obrysStavby([prstenec,plosina],[],[0,0]),prstenec.p);
  const m=najdi([prstenec,plosina]);
  assert.ok(Math.max(Math.abs(m.x)/80,Math.abs(m.z)/70)>1);
  const dily=[dum(-60,-40,-8,40,30),dum(8,-40,60,40,30)], celek=obdelnik(-65,-45,65,45);
  assert.equal(najdi(dily),undefined);
  const v=najdi(dily,{celky:[celek]});
  assert.ok(!uvnitr(celek,v.x,v.z) && odchylka(v)<.3);
});

test('Nestojí u plotu ani tak, že by mu plot vadil za zády', () => {
  const domy=[dum(-6,-5,6,5,7)], bez=najdi(domy);
  // Plot vede podél místa, které by jinak vybral, metr za zády.
  const plot=(x,z,r)=>Math.abs(z-bez.z-1)<r;
  const s=vychoziste({domy,dopad:[0,0],sirka:50},{...svet(domy),plot});
  assert.ok(!plot(s.x,s.z,1.2),`stojí u plotu ${s.z} a ${bez.z}`);
  for(const d of [2,3.5,5])assert.ok(!plot(s.x-Math.sin(s.smer)*d,s.z+Math.cos(s.smer)*d,.9),'plot za zády');
});

test('Slavnou stavbu ukáže od průčelí a pod jejím jménem, i když dopad mine zdi', () => {
  const obrys=obdelnik(-20,-20,20,20), pamatka={nazev:'Socha',odkud:90,y:5,h:60,obrys,dosah:obdelnik(-65,-65,65,65)};
  const zblizka=vychoziste({domy:[],dopad:[40,40],sirka:50,pamatky:[pamatka]},svet([]));
  assert.equal(zblizka.nazev,'Socha');
  assert.ok(zblizka.x>25 && Math.abs(zblizka.z)<zblizka.x,JSON.stringify(zblizka));
  assert.ok(odchylka(zblizka)<.05);
  assert.ok(zblizka.sklon<=.34);
  assert.equal(vychoziste({domy:[],dopad:[90,40],sirka:50,pamatky:[pamatka]},svet([])),undefined);
  assert.equal(vychoziste({domy:[],dopad:[40,40],sirka:50,pamatky:[{...pamatka,dosah:undefined}]},svet([])),undefined);
  // V soutěsce je dané přesné místo před průčelím.
  const {x,z,smer}=vychoziste({domy:[],dopad:[0,0],sirka:30,pamatky:[{...pamatka,misto:[37,0]}]},svet([]));
  assert.deepEqual([x,z],[37,0]);
  assert.ok(Math.abs(Math.atan2(Math.sin(smer+Math.PI/2),Math.cos(smer+Math.PI/2)))<.01,`směr ${smer}`);
});

const vrstva=prvky=>({length:prvky.length,extent:4096,feature:k=>({type:prvky[k].type||1,properties:prvky[k].t,loadGeometry:()=>[prvky[k].p.map(([x,y])=>({x,y}))]})});
const bod=p=>[p.x,p.y];

test('Jméno místa je česky nebo aspoň latinkou', () => {
  assert.equal(jmenoMista({'name:cs':'katedrála svatého Víta',name:'x'}),'Katedrála svatého Víta');
  assert.equal(jmenoMista({name:'An der Frauenkirche','name:en':'By the church'}),'An der Frauenkirche');
  assert.equal(jmenoMista({name:'ميدان التحرير','name:en':'Tahrir Square'}),'Tahrir Square');
  assert.equal(jmenoMista({name:'芝公園','name:latin':'Shibakōen'}),'Shibakōen');
  assert.equal(jmenoMista({name:'芝公園'}),undefined);
});

test('Tunel ani chodba nedají místu jméno, památka a vrchol ano', () => {
  const ulice=(name,x,t={})=>({type:2,t:{name,class:'minor',...t},p:[[x,-50],[x,50]]});
  const silnice=vrstva([ulice('Commodus passage',3,{layer:-1}),ulice("Officer's Corridor",5,{subclass:'corridor'}),ulice('Hlavní',20)]);
  assert.equal(nejblizsiPopis({transportation_name:silnice},bod).nazev,'Hlavní');
  const poi=vrstva([{t:{name:'Colosseo','name:cs':'Koloseum',class:'attraction'},p:[[16,0]]},{t:{name:'Obchod',class:'shop'},p:[[1,0]]}]);
  assert.equal(nejblizsiPopis({transportation_name:silnice,poi},bod).nazev,'Koloseum');
  const hrad=vrstva([{t:{'name:cs':'svatý Jiří',class:'attraction'},p:[[21,0]]},{t:{'name:cs':'Pražský hrad',class:'castle'},p:[[38,0]]}]);
  assert.equal(nejblizsiPopis({poi:hrad},bod).nazev,'Pražský hrad');
  const peak=vrstva([{t:{name:'Sněžka',class:'peak'},p:[[60,60]]}]);
  assert.equal(nejblizsiPopis({transportation_name:silnice,mountain_peak:peak},bod).nazev,'Sněžka');
  assert.equal(nejblizsiPopis({mountain_peak:vrstva([{t:{name:'Daleko'},p:[[300,0]]}])},bod),undefined);
  const place=vrstva([{t:{name:'三丁目','name:en':'Shiba 3',class:'neighbourhood'},p:[[80,0]]},{t:{name:'芝公園','name:cs':'Park Šiba',class:'quarter'},p:[[120,0]]}]);
  assert.equal(nejblizsiPopis({place},bod).nazev,'Park Šiba');
});

test('Pól a moře kolem něj mají jméno, pevnina a teplejší moře ne', () => {
  const nazev = (lat, naMori) => polarniNazev({ origin: [20, lat], meta: { naMori } });
  assert.equal(nazev(90, true), 'Severní pól');
  assert.equal(nazev(-90, false), 'Jižní pól');
  assert.equal(nazev(83, true), 'Severní ledový oceán');
  assert.equal(nazev(-64, true), 'Jižní oceán');
  assert.equal(nazev(82, false), undefined);
  assert.equal(nazev(50, true), undefined);
  assert.equal(polarniNazev({ origin: [20, -75] }), undefined);
});

test('Stavbu pojmenuje nejznámější bod uvnitř jejího obrysu', () => {
  const poi=vrstva([
    {t:{name:'Joan Sutherland Theatre',class:'theatre',indoor:1},p:[[10,0]]},
    {t:{name:'Midden',class:'restaurant'},p:[[5,0]]},
    {t:{name:'Sydney Opera House','name:cs':'Opera v Sydney',class:'art_gallery',subclass:'arts_centre'},p:[[47,0]]},
    {t:{name:'Divadlo',class:'theatre'},p:[[12,0]]},
    {t:{name:'Vedle','name:cs':'Vedle',class:'castle'},p:[[90,0]]}]);
  const jmena=jmenaStaveb(poi,bod);
  assert.ok(!jmena.some(j=>/Joan|Midden/.test(j.nazev)));
  assert.equal(jmenoStavby(jmena,(x)=>Math.abs(x)<60).nazev,'Opera v Sydney');
  assert.equal(jmenoStavby(jmena,()=>false),undefined);
});
