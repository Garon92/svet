import test from 'node:test';
import assert from 'node:assert/strict';
import { vychoziste, vychozisteSidla, obrysSidla, mimoKoleje, naHore, odZdi, obrysStavby } from '../assets/planeta/vychoziste.js';
import { jmenoMista, jmenaStaveb, jmenoStavby, nejblizsiPopis, polarniNazev } from '../assets/planeta/ulice.js';
import { indexBudov, uvnitr } from '../assets/planeta/prostor.js';

const obdelnik=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const dum=(x0,z0,x1,z1,h,zeme=5)=>({p:obdelnik(x0,z0,x1,z1),x0,x1,z0,z1,y:zeme+h,hreben:0});
function svet(domy,{teren=()=>5,typ=()=>50,trasa=()=>undefined,koruna,voda}={}) {
  return {teren,typ,trasa,koruna,voda,strecha:indexBudov(domy)};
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

test('Od mrakodrapu poodejde dál, aby se vešel do obrazu', () => {
  const dalsi=[dum(60,60,90,90,20),dum(-90,60,-60,90,20)];
  const vysoky=najdi([dum(-30,-30,30,30,500),...dalsi]), nizsi=najdi([dum(-30,-30,30,30,300),...dalsi]);
  assert.ok(vysoky.vzdalenost>nizsi.vzdalenost+60,`${vysoky.vzdalenost} × ${nizsi.vzdalenost}`);
  // Šanghajská věž a Burdž Chalífa se do obrazu nevejdou odnikud, i tak je lepší odstup.
  for(const h of [632,828]) { const m=najdi([dum(-30,-30,30,30,h),...dalsi]); assert.ok(m.vzdalenost>330,`${h} m vysoká: ${m.vzdalenost} m`); }
});

test('Z nádvoří hradu vyjde ven a ukáže celé sídlo i s věžemi', () => {
  // Čtyři křídla kolem dvora 40 × 40 metrů, vysoká věž vzadu na severu
  const kridlo=(...p)=>({...dum(...p),hrad:'hrad',sidlo:'s'});
  const hrad=[kridlo(-30,-30,30,-20,14),kridlo(-30,20,30,30,14),kridlo(-30,-20,-20,20,14),kridlo(20,-20,30,20,14),{...dum(-6,-44,6,-32,45),hrad:'vez',sidlo:'s'}];
  const zkus=(domy,dopad=[0,25],vic={})=>vychozisteSidla({domy,dopad,sirka:50,...vic},svet(domy));
  const m=zkus(hrad), obrys=obrysSidla(hrad);
  assert.ok(m.sidlo && !uvnitr(obrys,m.x,m.z),'stojí venku');
  assert.ok(m.vzdalenost>15 && m.vzdalenost<220,String(m.vzdalenost));
  // Vršek věže je vidět nad křídly a není nad horním okrajem obrazu.
  const r=Math.hypot(m.x,m.z+38), vyska=Math.atan((50-6.6)/r);
  assert.ok(vyska<.75 && odchylka(m,0,-38)<.64);
  assert.ok(m.z<0 || Math.hypot(m.x,m.z)>45,'přední křídlo věž nezakrývá');
  // Kdo trefí severní křídlo, běžně by stál na nádvoří a věž za zády neviděl.
  const bezne=vychoziste({domy:hrad,dopad:[0,-25],sirka:50},svet(hrad)), ven=zkus(hrad,[0,-25]);
  assert.ok(uvnitr(obrys,bezne.x,bezne.z) && !uvnitr(obrys,ven.x,ven.z),`${ven.x} ${ven.z}`);
  // Samotný dům bez hradu, palác v ulici ani daleký hrad nic nemění.
  const domek=[dum(-6,-5,6,5,7)], bezny=vychoziste({domy:domek,dopad:[0,0],sirka:50},svet(domek));
  assert.deepEqual(zkus(domek,[0,0]),bezny);
  const palac=[{...dum(-20,-10,20,10,18),hrad:'palac'}];
  assert.equal(zkus(palac,[0,0]).sidlo,undefined);
  assert.equal(zkus([...domek,...hrad.map(d=>({...d,p:d.p.map(([x,z])=>[x+300,z]),x0:d.x0+300,x1:d.x1+300}))],[0,0]).sidlo,undefined);
});

test('Bod hradu vedle hradu, hrad na skále a hrad za řadou domů', () => {
  const kridlo=(...p)=>({...dum(...p),hrad:'hrad',sidlo:'s'}), kvadry=[kridlo(-20,-12,0,12,16),kridlo(4,-12,24,12,16)];
  const zkus=(domy,dopad,mapa)=>vychozisteSidla({domy,dopad,sirka:50},svet(domy,mapa));
  // Atlas má bod 60 metrů od zdi, hráč se stejně podívá na hrad. Ze 150 metrů už ne.
  const vedle=zkus(kvadry,[2,72]);
  assert.ok(vedle?.sidlo && odchylka(vedle,2,0)<.35,JSON.stringify(vedle));
  assert.equal(zkus(kvadry,[2,165]),undefined);
  // Díly jednoho hradu patří k sobě i přes velkou mezeru, dvě věže na skalách vidí hráč obě.
  const veze=[[-60,-6,-50,4,20],[50,-4,60,6,20]].map(p=>({...dum(...p),hrad:'zricenina',sidlo:'trosky'})), obe=zkus(veze,[0,0]);
  assert.ok(obe?.sidlo && odchylka(obe,-55,0)<.6 && odchylka(obe,55,0)<.6,JSON.stringify(obe));
  // Z okraje úzké skály je vidět jen nejbližší zeď, zdola z údolí celý hrad i s věží.
  const naSkale=[[-30,-30,30,-20,14],[-30,20,30,30,14],[-30,-20,-20,20,14],[20,-20,30,20,14],[-6,-14,6,-2,45]].map(p=>kridlo(...p));
  const skala=(x,z)=>Math.hypot(x,z)<48 ? 45 : Math.max(5,45-(Math.hypot(x,z)-48)*1.6);
  const rovina=zkus(naSkale,[0,10]), zdola=zkus(naSkale.map(d=>({...d,y:d.y+40})),[0,10],{teren:skala});
  assert.ok(skala(zdola.x,zdola.z)===5 && zdola.vzdalenost>rovina.vzdalenost+40,`${rovina.vzdalenost} × ${zdola.vzdalenost}`);
  // Na úzkém ostrohu mezi dvěma řekami se hráč postaví k věži, ne k dlouhému nízkému křídlu.
  const ostroh=[{...dum(-100,-5,-40,5,14),hrad:'hrad',sidlo:'s'},{...dum(60,-5,70,5,30),hrad:'vez',sidlo:'s'}];
  assert.ok(zkus(ostroh,[10,0],{typ:(x,z)=>Math.abs(z)>6 ? 80 : 50}).x>70);
  // Řada domů na jihu by hrad zakryla, začne se z volné strany.
  const domy=[...kvadry,...[-90,-60,-30,0,30,60].map(x=>dum(x,34,x+28,46,15)),...[-90,-60,-30,0,30,60].map(x=>dum(x,70,x+28,82,15))];
  const volne=zkus(domy,[2,0]);
  assert.ok(volne.z<34,`z ${volne.z}`);
});

test('Hrad v lese ukáže z paseky, skrz les ani pod horním okrajem obrazu ho vidět není', () => {
  const hrad=[dum(-20,-12,0,12,16),dum(4,-12,24,12,16),dum(-6,-8,6,4,34)].map((d,i)=>({...d,hrad:i>1 ? 'vez' : 'hrad',sidlo:'s'}));
  const zkus=(koruna,dopad=[2,0],domy=hrad,teren)=>vychozisteSidla({domy,dopad,sirka:50},svet(domy,{koruna,teren}));
  // Na jihu je les hluboký sto metrů, na severu paseka. Slunce by jinak vedlo na jih.
  const bezLesa=zkus(()=>0), les=zkus((x,z)=>z>18 && z<230 && Math.abs(x)<240 ? 19 : 0);
  assert.ok(bezLesa.z>0,`bez lesa ${bezLesa.x} ${bezLesa.z}`);
  assert.ok(les.z<18,`les ${les.x} ${les.z}`);
  // Výšky stromů nedorazily, víme jen, kde les je. Hráč ani tak nezačne mezi kmeny.
  const vLese=(x,z)=>z>18 && z<230 && Math.abs(x)<240;
  const poslepu=vychozisteSidla({domy:hrad,dopad:[2,0],sirka:50},svet(hrad,{typ:(x,z)=>vLese(x,z) ? 10 : 30}));
  assert.ok(poslepu.z<18,`bez výšek ${poslepu.x} ${poslepu.z}`);
  // Změřená paseka má přednost před hrubou mapou lesa.
  const paseka=vychozisteSidla({domy:hrad,dopad:[2,0],sirka:50},svet(hrad,{typ:()=>10,koruna:(x,z)=>z<-14 ? 0 : 19}));
  assert.ok(paseka.z<-14,`paseka ${paseka.x} ${paseka.z}`);
  // Jeden strom v zahradě výhled nezkazí.
  const strom=zkus((x,z)=>Math.hypot(x-bezLesa.x*.5,z-bezLesa.z*.5)<3 ? 14 : 0);
  assert.ok(strom.z>0,`strom ${strom.x} ${strom.z}`);
  // Hrad na skále uprostřed vysokého lesa. Kdo přistál dole, zůstane, kde je.
  const od=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-25),Math.max(0,Math.abs(z)-13));
  const skala=(x,z)=>Math.max(5,45-1.2*od(x,z)), naSkale=hrad.map(d=>({...d,y:d.y+40}));
  assert.equal(zkus((x,z)=>od(x,z)>24 ? 34 : 0,[2,72],naSkale,skala),undefined);
  assert.ok(zkus(()=>0,[2,72],naSkale,skala)?.sidlo);
  // Vršek vysoké věže se vejde do obrazu i s rezervou na horní tlačítka.
  const vez=[{...dum(-7,-7,7,7,44),hrad:'zricenina',sidlo:'v'}], m=zkus(()=>0,[0,40],vez);
  assert.ok((49-6.6)/Math.hypot(m.x,m.z)<.7,`${m.x} ${m.z}`);
});

test('Nad rybníkem ani řekou hráč nezačne, ani od nádraží a ze svahu', () => {
  // Zámek u rybníka: hladina leží stejně vysoko jako břeh, v typu povrchu je to pořád tráva.
  const rybnik=(x,z)=>z>16 && z<150 && Math.abs(x)<130 ? 2 : 0, typ=()=>30;
  const zamek=[dum(-30,-12,30,12,16)], hrad=zamek.map(d=>({...d,hrad:'zamek',sidlo:'s'}));
  const sucho=najdi(zamek), mokro=najdi(zamek,{},{typ,voda:rybnik}), sidlo=vychozisteSidla({domy:hrad,dopad:[0,0],sirka:50},svet(hrad,{typ,voda:rybnik}));
  assert.ok(rybnik(sucho.x,sucho.z)>0,'bez vody by začal na jihu');
  for(const m of [mokro,sidlo]) assert.equal(rybnik(m.x,m.z),0,`${m.x} ${m.z}`);
  const kolej=(x,z)=>Math.abs(x)<4 ? {koleje:true,podtrida:'rail',w:3} : undefined, m=mimoKoleje([0,0],svet([],{trasa:kolej,voda:x=>x>0 ? 1 : 0}));
  assert.ok(m.x<-4,`${m.x}`);
  // Pod srázem je jediné rovné místo jezero. Bez vody by tam hráč sešel.
  const teren=x=>Math.max(18,60-1.4*x), dolu=voda=>naHore([22,0],svet([],{teren,typ,voda}));
  assert.ok(dolu()?.x>=26,JSON.stringify(dolu()));
  assert.ok(!(dolu(x=>x>25 ? 3 : 0)?.x>25));
});

test('Vypuklý obrys sídla obejme všechny díly a příliš velký neplatí', () => {
  const o=obrysSidla([dum(0,0,10,10,5),dum(30,5,40,8,5),dum(12,20,14,22,5)]);
  for(const [x,z] of [[5,5],[35,6],[13,20],[20,8]]) assert.ok(uvnitr(o,x,z),`${x} ${z}`);
  assert.ok(!uvnitr(o,38,18) && o.length<=8);
  assert.equal(obrysSidla([dum(0,0,300,300,5)]),undefined);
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

test('Z kouta u zdi poodejde pár kroků, jinde se nehne', () => {
  // Kout ze dvou domů, dvůr je otevřený k jihovýchodu.
  const kout=[dum(-12,-12,-.4,12,9),dum(-12,-12,12,-.4,9)], jdi=(domy,mapa,bod=[0,0])=>odZdi(bod,{...svet(domy,mapa),...mapa});
  const m=jdi(kout);
  assert.ok(m && m.x>1.5 && m.z>1.5 && Math.hypot(m.x,m.z)<7,JSON.stringify(m));
  assert.equal(jdi(kout,{},[4,4]),undefined);
  assert.equal(jdi(kout,{},[1.8,4]),undefined,'dva metry od zdi stačí');
  assert.equal(jdi([]),undefined);
  assert.equal(jdi([],{teren:()=>-3}),undefined);
  // Úzká ulička 2,4 m široká nemá kam ustoupit, hráč v ní zůstane uprostřed nebo na místě.
  const u=jdi([dum(-12,-60,-.4,60,9),dum(2,-60,12,60,9)]);
  assert.ok(!u || Math.abs(u.x-.8)<.6 && Math.abs(u.z)<8,JSON.stringify(u));
  // Za zeď, plot ani na koleje ho nic nepřesune.
  const zed=[dum(-12,-.9,12,-.4,3),dum(-12,1.6,12,9,9),dum(-12,-.9,-3,9,9),dum(3,-.9,12,9,9)];
  const v=jdi(zed);
  assert.ok(!v || v.z>-.4 && Math.abs(v.x)<3,JSON.stringify(v));
  const plot=(x,z,r)=>Math.abs(z-3)<r, p=jdi(kout,{plot});
  assert.ok(p && p.z<3,JSON.stringify(p));
  for(const jaka of [{koleje:true},{most:true}]) {
    const k=jdi(kout,{trasa:(x,z)=>x+z>1.6 ? jaka : undefined});
    assert.ok(!k || k.x+k.z<=1.6,JSON.stringify(k));
  }
  assert.equal(jdi(kout,{typ:(x,z)=>x>.3||z>.3 ? 80 : 50}),undefined);
});

test('Skála ani sráz za zády kameru nepustí, vybere se jiné místo', () => {
  // Jižně od domu se šest metrů za nejlepším místem zvedá svislá skála.
  const domy=[dum(-9,-5,9,5,9)], volne=najdi(domy), hrana=volne.z+2.5;
  const skala=(_x,z)=>z>hrana ? 5+Math.min(14,(z-hrana)*6) : 5;
  const m=najdi(domy,{},{teren:skala});
  assert.ok(m,'místo se najde');
  for(const d of [2,3.5]) assert.ok(skala(0,m.z+Math.cos(m.smer)*d)<=skala(0,m.z)+1.9,JSON.stringify(m));
  // Mírný svah nevadí, kamera se nad něj zvedne.
  const svah=(_x,z)=>5+Math.max(0,z-volne.z+3)*.35, s=najdi(domy,{},{teren:svah});
  assert.ok(Math.hypot(s.x-volne.x,s.z-volne.z)<4,JSON.stringify([volne,s]));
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
