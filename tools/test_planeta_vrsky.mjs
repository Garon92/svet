// Kupole a špice, které vrstva budov neuvádí. Rozměry jsou z mapy: svatý Pavel,
// Invalidovna, Florencie, Kapitol, Kolín, Turku a Bělehrad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { doplnVrsky, uhladOblouky } from '../assets/planeta/vrsky.js';
import { strechyLodi } from '../assets/planeta/lode.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';
import { sitStrechy, vyskaStrechy } from '../assets/planeta/strechy.js';
import { zed } from '../assets/planeta/ucel.js';

let cislo=0;
const kruh=(D,n=16,x=0,z=0)=>{
  // Průměr kruhu se stejnou plochou, stejně jako ho měří hra.
  const r=D/2*Math.sqrt(Math.PI/(n/2*Math.sin(2*Math.PI/n)));
  return Array.from({length:n},(_,i)=>[x+r*Math.cos((i+.5)*2*Math.PI/n),z+r*Math.sin((i+.5)*2*Math.PI/n)]);
};
const kvadr=(a,b,x=0,z=0)=>[[x-a/2,z-b/2],[x+a/2,z-b/2],[x+a/2,z+b/2],[x-a/2,z+b/2]];
const dil=(p,h,spodek,vic={})=>({id:'t'+cislo++,p,h,...(spodek ? {spodek} : {}),...vic});
const kostel={rodic:'omt/1',rodicTyp:'church'}, mesita={rodic:'omt/2',rodicTyp:'mosque'};
const vedro=(domy,stat='DEU')=>{ const meta={}; doplnVrsky(domy,{stat},meta); return meta.vrsky; };
const profil=oblast([14.42,50.08],'online',{},200);
const model=b=>modelDomu(b,{meta:{},step:8},profil,()=>0);

test('Kulatý vršek chrámu dostane kupoli, výška ani půdorys se nezmění', () => {
  const buben=dil(kruh(33,18),66,41,kostel), ban=dil(kruh(31.7,18),85,66,kostel);
  const lucerna=dil(kruh(3.9,8),102,95,kostel), lod=dil(kvadr(50,45),42,0,{...kostel,typ:'church'});
  const obrys=JSON.stringify(ban.p);
  // Mezi bání do 85 metrů a lucernou od 95 mapa nic nemá, dřík se doplní.
  const domy=[lod,buben,ban,lucerna];
  assert.deepEqual(vedro(domy,'GBR'),{kupole:1,spice:1,driky:0,dosedlo:1});
  assert.deepEqual([domy.length,domy[4].spodek,domy[4].h,domy[4].p],[5,85,95,lucerna.p]);
  assert.equal(ban.tvar,'dome');
  assert.equal(ban.h,85);
  assert.equal(JSON.stringify(ban.p),obrys);
  assert.ok(ban.vyskaStrechy>17 && ban.vyskaStrechy<=19,String(ban.vyskaStrechy));
  assert.equal(buben.tambur,true,'zeď pod kupolí má oblouková okna');
  assert.equal(buben.tvar,undefined);
  assert.equal(lucerna.tvar,'pyramidal');
  assert.equal(lod.tvar,undefined);
  const d=model(ban);
  assert.equal(d.modelStrechy,'dome');
  assert.equal(d.bane,'kupole');
  assert.ok(Math.abs(d.y+d.hreben-85)<.01,'vrchol zůstal v 85 metrech');
  assert.equal(model(buben).zed,zed.oblouk);
});

test('Úzká věž ze země uvnitř báně je lucerna, široká stavba kupoli zruší', () => {
  const ban=dil(kruh(28.2,20),72,48,kostel), jadro=dil(kruh(8.8,10),78,0,kostel);
  vedro([dil(kruh(43,18),36,0,kostel),ban,jadro],'FRA');
  assert.equal(ban.tvar,'dome');
  const spodni=dil(kruh(28,20),30,0,kostel), nahore=dil(kvadr(24,24),52,0,kostel);
  vedro([spodni,nahore],'FRA');
  assert.equal(spodni.tvar,undefined);
});

test('Kupole zakreslená až od země se oddělí nad střechou lodi', () => {
  const okt=dil(kruh(54,8),115,0,kostel), lod=dil(kvadr(60,80,0,60),45,0,kostel);
  const domy=[okt,lod];
  assert.deepEqual(vedro(domy,'ITA'),{kupole:1,spice:0,driky:0});
  assert.equal(domy.length,3);
  const pod=domy[2];
  assert.equal(okt.spodek,45);
  assert.equal(pod.h,45);
  assert.equal(pod.tvar,'flat');
  assert.equal(pod.vrsek,undefined);
  assert.equal(pod.spodek,undefined);
  assert.equal(plocha(pod.p),plocha(okt.p));
  assert.equal(okt.vrsek,'lucerna');
  assert.ok(Math.abs(okt.vyskaStrechy-1.04*54)<.5);
  // Florencie: báň s lucernou začíná asi 59 metrů nad zemí.
  assert.ok(okt.h-okt.vyskaStrechy>55 && okt.h-okt.vyskaStrechy<62);
});

test('Nízká a široká báň nad rotundou zůstane plochá', () => {
  const ban=dil(kruh(36.2,19),79,0,kostel), okt=dil(kruh(43,8),70,0,kostel);
  vedro([okt,ban],'SRB');
  assert.equal(ban.tvar,'dome');
  assert.ok(ban.vyskaStrechy<.4*36.2 && ban.vyskaStrechy>9);
});

test('Osmiboký hrot vysoko na věži je špice, i když ho mapa kreslí jako válec', () => {
  const veze=[dil(kruh(19,8),158,71,kostel),dil(kruh(6,8,60),75,48,{rodic:'omt/9'})];
  assert.deepEqual(vedro([dil(kvadr(20,20),71,0,kostel),dil(kvadr(8,8,60),48,0),...veze]),{kupole:0,spice:2,driky:0});
  for(const b of veze) {
    assert.equal(b.tvar,'pyramidal');
    assert.ok(b.vyskaStrechy>.8*(b.h-b.spodek) && b.vyskaStrechy<b.h-b.spodek);
  }
});

test('Kapitol složený ze zužujících se kotoučů dostane bílou kupoli', () => {
  const k=[dil(kruh(44,16),27,21),dil(kruh(37.4,16),40,27),dil(kruh(32.3,16),50,39),dil(kruh(29.2,16),52,49),dil(kruh(26.4,16),68,51)];
  assert.deepEqual(vedro([dil(kvadr(106,68),21,0),...k],'USA'),{kupole:1,spice:0,driky:0});
  assert.equal(k[4].tvar,'dome');
  assert.equal(k[4].barvaBane,0xe7e3d9);
  assert.equal(model(k[2]).zed,zed.sal,'pod kupolí stojí řada sloupů, ne skleněná kancelář');
  assert.ok(k.slice(0,4).every(b=>!b.tvar));
});

test('Kupole na katedrále se pozná i bez společného označení dílů', () => {
  // Vatikán: díly nevědí o obrysu a bod v mapě z kupole dělá jen vyhlídku.
  const obrys=dil(kvadr(110,180),54,0,{typ:'cathedral'}), patro=dil(kruh(67,8),60,46);
  const ban=dil(kruh(61,19),110,60,{typ:'attraction'}), lucerna=dil(kruh(12.3,11),134,110);
  const skryta=dil(kruh(20,12,30,60),54,46);
  assert.deepEqual(vedro([obrys,patro,ban,lucerna,skryta],'VAT'),{kupole:1,spice:1,driky:0});
  assert.equal(ban.vrsek,'kupole');
  assert.equal(ban.rodicTyp,'cathedral');
  assert.equal(patro.tambur,true);
  assert.equal(obrys.h,54);
  assert.equal(skryta.vrsek,undefined,'báň stejně vysoká jako střecha kolem ní není vidět');
});

test('Obrys chrámu s celkovou výškou neschová vlastní loď a věže', () => {
  // Katedrála v Mexiku: obrys 67 m, loď 40 m, věže a křížení 55 m.
  const obrys=dil(kvadr(70,115),67,0,{typ:'cathedral'}), lod=dil(kvadr(35,90),40,0), pricna=dil(kvadr(62,20),40,0);
  const veze=[dil(kvadr(12,12,-26,50),55,0),dil(kvadr(12,12,26,50),55,0)];
  const pudorys=JSON.stringify(obrys.p);
  vedro([obrys,lod,pricna,...veze],'MEX');
  assert.ok(Math.abs(obrys.h-24.8)<.01,String(obrys.h));
  assert.equal(JSON.stringify(obrys.p),pudorys);
  assert.deepEqual([lod.h,...veze.map(b=>b.h)],[40,55,55]);
  assert.equal(lod.rodicTyp,'cathedral');
  assert.equal(veze[0].tvar,'pyramidal');
  // V mapě bývá obrys i dvakrát, pokaždé s jinou výškou.
  const dvakrat=[dil(kvadr(70,115),8,0,{typ:'cathedral'}),dil(kvadr(70,115),67,0,{typ:'cathedral'}),dil(kvadr(35,90),40,0),dil(kvadr(62,20),40,0)];
  vedro(dvakrat,'MEX');
  assert.ok(Math.max(...dvakrat.slice(0,2).map(b=>b.h))<25);
  // Malá kaple ani jediný nízký přístavek uvnitř výšku chrámu nezmění.
  const maly=dil(kvadr(70,115),67,0,{typ:'cathedral'});
  vedro([maly,dil(kvadr(8,8),12,0),dil(kvadr(6,6,20,20),4,0)],'MEX');
  assert.equal(maly.h,67);
  // Dům, který chrámem není, zůstane, jak je v mapě.
  const trznice=dil(kvadr(70,115),30,0,{typ:'retail'});
  vedro([trznice,dil(kvadr(35,90),14,0),dil(kvadr(20,20,20,30),14,0)],'MEX');
  assert.equal(trznice.h,30);
});

test('Díly jedné stavby se poznají podle překryvu a společného dotyku', () => {
  // Svatý Izák: čtyři nárožní věže a dva portály nemají v mapě ani účel, ani odkaz na chrám.
  let c=0;
  const skupina=(id,h,...pudorysy)=>pudorysy.map(p=>({id:id+'/9/4/'+c++,p,h}));
  const lod=dil(kvadr(60,60),50,0,{...kostel,typ:'church'}), buben=dil(kruh(37.5,32),75,50,kostel), ban=dil(kruh(33.8,21),96,75,kostel);
  const veze=skupina('v',60,...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>kvadr(14,14,a*37,b*20)));
  const portaly=skupina('p',45,kvadr(30,10,0,-35),kvadr(30,10,0,35));
  // Dvě stejně vysoké budovy v okolí, z nich jen jedna u zdi chrámu.
  const domy=skupina('d',45,kvadr(20,20,-54,20),kvadr(20,20,-120,90)), sam=skupina('s',22,kvadr(12,12,0,46));
  vedro([lod,buben,ban,...veze,...portaly,...domy,...sam],'RUS');
  for(const b of [...veze,...portaly]) assert.equal(b.rodicTyp,'church',b.id);
  for(const b of [...domy,...sam]) assert.equal(b.rodic,undefined,b.id);
  assert.equal(ban.vrsek,'kupole');

  // Kapitol: křídla se kupole nedotýkají, drží jen na střední budově.
  const stred=dil(kvadr(70,60),22,0), disky=[[36,49,27],[32,58,49],[26,68,51]].map(([D,h,s])=>dil(kruh(D,16),h,s));
  const kridla=skupina('k',25,kvadr(60,50,65),kvadr(60,50,-65)), hotel=skupina('h',25,kvadr(30,30,140));
  assert.equal(vedro([stred,...disky,...kridla,...hotel],'USA').kupole,1);
  for(const b of [stred,...disky,...kridla]) { assert.equal(b.rodicTyp,'government',b.id); assert.equal(b.omitka,0xe9e6de); }
  assert.equal(hotel[0].omitka,undefined);
});

test('Prstence schované uvnitř špice ji neruší', () => {
  // Jižní věž v Kolíně má v mapě i vnitřní konstrukci: dřík do 101 m a prstence.
  const spice=dil(kruh(18.5,8),148,71,kostel), drik=dil(kvadr(12,12),101,0,kostel), prstenec=dil(kruh(11.5,8),119,117,kostel);
  // Žebra jsou v mapě tenké klíny přes celou věž, bez sklonu by z nich byly desky.
  const zebra=[0,1].map(i=>dil([[-9,-9+i],[9,8+i],[9,9+i]],156,71,kostel)), kriz=dil(kvadr(1,1),158,150,kostel);
  const domy=[dil(kvadr(20,20),71,0,kostel),drik,prstenec,spice,...zebra,kriz];
  assert.deepEqual(vedro(domy),{kupole:0,spice:1,driky:0});
  assert.ok(!domy.includes(zebra[0]) && !domy.includes(zebra[1]) && domy.includes(kriz) && domy.includes(prstenec) && domy.length===5);
  assert.equal(spice.tvar,'pyramidal');
  assert.ok(spice.vyskaStrechy>60);
  assert.equal(prstenec.tvar,undefined);
});

test('Malé kulaté díly mešity jsou báně, štíhlý minaret zůstane věží', () => {
  // Zayed: 82 bání stojí v mapě od země, střecha mešity je ve 33 metrech.
  const telo=dil(kvadr(200,150),33,0,{...mesita,typ:'mosque'}), odhad={tvar:'pyramidal',odhadTvaru:true};
  const bane=[0,20,40].map(x=>dil(kruh(9.7,9,x,30),43,0,{...mesita,...odhad,vyskaStrechy:13.2}));
  const minaret=dil(kruh(6,8,-104,-79),106,0,{...mesita,...odhad,vyskaStrechy:32.5});
  assert.equal(vedro([telo,...bane,minaret],'ARE').kupole,3);
  for(const b of bane) { assert.equal(b.tvar,'dome'); assert.equal(b.barvaStrechy,0xf0ece1); assert.ok(b.vyskaStrechy<=10); }
  assert.equal(minaret.tvar,'pyramidal');
});

test('Vršek zvonice bez dříku stojí na zemi, lávka a převis se nezmění', () => {
  // Florencie: v mapě jsou z Giottovy zvonice jen metry 80 až 85.
  const zvon=dil(kvadr(12.7,12.7,60),85,80), domy=[dil(kvadr(30,30),20,0),zvon];
  assert.deepEqual(vedro(domy,'ITA'),{kupole:0,spice:0,driky:1});
  const drik=domy.at(-1);
  assert.equal(drik.h,80);
  assert.equal(drik.spodek,undefined);
  assert.equal(drik.p,zvon.p);
  assert.equal(drik.drik,true);
  for(const [co,sada] of Object.entries({
    'spojovací lávka':[dil(kvadr(20,20),90,0),dil(kvadr(20,20,50),90,0),dil(kvadr(30,4,25),64,60)],
    'převis nad nižší částí':[dil(kvadr(30,30),60,0),dil(kvadr(14,12,21),60,30)],
    'zvonové patro na věži':[dil(kvadr(10,10),40,0),dil(kvadr(10,10),52,40)],
    'střecha na sloupech':[dil(kvadr(20,20),9,5)],
    'velká střecha nádraží':[dil(kvadr(60,90),22,15)],
  })) {
    const pred=JSON.stringify(sada);
    vedro(sada,'ITA');
    assert.equal(JSON.stringify(sada),pred,co);
  }
});

test('Patro bez domu pod sebou dosedne na zem, stojí-li už na něčem, nezmění se', () => {
  // Vratislav: z domu ve tvaru L zná mapa jen poslední patro ve 27 metrech.
  const L=[[0,0],[80,0],[80,14],[14,14],[14,80],[0,80]], patro=dil(L,31,27);
  assert.equal(vedro([patro],'POL').dosedlo,1);
  assert.deepEqual([patro.spodek,patro.h],[undefined,31]);
  // S domem pod sebou klesne jen na jeho střechu.
  const vyssi=dil(L,31,27), dum=dil(L,20,0);
  assert.equal(vedro([dum,vyssi],'POL').dosedlo,1);
  assert.deepEqual([vyssi.spodek,dum.h],[20,20]);
  const stoji=dil(L,31,27);
  assert.equal(vedro([dil(L,27,0),stoji],'POL'),undefined);
  assert.equal(stoji.spodek,27);
  // Londýnské oko: malá kabina nad zemí zůstane viset.
  const kabina=dil(kvadr(2.5,4),60,57);
  assert.equal(vedro([kabina],'GBR'),undefined);
  assert.equal(kabina.spodek,57);
});

test('Štíhlá kulatá věž není panelák a ve střední Evropě má kužel', () => {
  // Krumlovská věž je v mapě jen turistický cíl, malostranská zvonice nemá účel žádný.
  const stred={...profil,region:'stred',stat:'CZE'}, jinde={...profil,region:'stredomori',stat:'ESP'};
  const krumlov=()=>dil(kruh(11.7,15),54.5,0,{typ:'attraction'});
  const veze=[krumlov(),krumlov()];
  doplnVrsky([veze[0]],stred,{});
  doplnVrsky([veze[1]],jinde,{});
  assert.equal(veze[0].tvar,'pyramidal');
  assert.ok(veze[0].vyskaStrechy>8 && veze[0].vyskaStrechy<14);
  assert.equal(veze[1].tvar,undefined);
  for(const [b,pr] of [[veze[0],stred],[veze[1],jinde]]) assert.equal(modelDomu(b,{meta:{},step:8},pr,()=>0).zed,zed.vez);
  const drik=dil(kvadr(12.5,12),38,0,{tvar:'flat',drik:true,typ:'tower',rodic:'omt/7'});
  const vrsek=dil(kvadr(10.5,10.2),66,38,{rodic:'omt/7',rodicTyp:'tower'});
  doplnVrsky([drik,vrsek],stred,{});
  assert.equal(vrsek.tvar,'pyramidal');
  assert.equal(modelDomu(vrsek,{meta:{},step:8},stred,()=>0).zed,zed.vez);
  // Bytový dům s patry, čtverhranný věžák ani široký kulatý dům věž nejsou.
  for(const b of [dil(kruh(16,16),60,0,{levels:18}),dil(kvadr(14,14),60,0),dil(kruh(40,24),60,0)]) {
    doplnVrsky([b],stred,{});
    assert.equal(b.tvar,undefined);
    assert.notEqual(modelDomu(b,{meta:{},step:8},stred,()=>0).zed,zed.vez);
  }
});

test('Báň zakreslená dvakrát se spustí k patě a loď pod ní dostane jehlan', () => {
  // Drážďanská Frauenkirche: osmiboká loď, dva válce téže báně a nepřesná lucerna.
  const lod=dil(kruh(42.2,8),47,0,kostel), dvojnik=dil(kruh(28,16),59,0,kostel), ban=dil(kruh(26.6,16),62,34,kostel);
  const lucerna=dil(kruh(11.3,12),65,58,kostel), domy=[lod,dvojnik,ban,lucerna], meta={};
  doplnVrsky(domy,{region:'stred',stat:'DEU'},meta);
  assert.equal(ban.tvar,'dome');
  assert.ok(Math.abs(ban.vyskaStrechy-15)<.2,String(ban.vyskaStrechy));
  assert.equal(dvojnik.h,47,'druhý válec báň neschová');
  assert.equal(lod.tambur,undefined);
  strechyLodi(domy,{region:'stred'},meta);
  assert.equal(lod.tvar,'pyramidal');
  assert.equal(ban.tvar,'dome');
});

test('Lucerna nad středem členité lodi znamená kupoli', () => {
  // Vídeňský Karlskirche je v mapě jediný díl vysoký 55 metrů a nad ním lucerna.
  const obrys=Array.from({length:40},(_,i)=>{ const u=i/20*Math.PI, r=i%4<2 ? 1 : .84; return [18*r*Math.cos(u),13.5*r*Math.sin(u)]; });
  const zkus=(lucerna,p=obrys)=>{ const lod=dil(p,55,0,kostel), domy=[lod,...lucerna]; vedro(domy,'AUT'); return [lod,domy.find(b=>b.id===lod.id+'/kupole')]; };
  const hrot=(x=0,z=0)=>dil(kruh(4.6,8,x,z),70,0,{...kostel,tvar:'pyramidal',vyskaStrechy:21});
  const [lod,ban]=zkus([hrot()]);
  assert.equal(ban.tvar,'dome');
  assert.equal(ban.h,55);
  assert.ok(ban.spodek>25 && ban.spodek<42 && Math.abs(lod.h-ban.spodek)<1);
  assert.ok(ban.p.every(([x,z])=>Math.hypot(x/18,z/13.5)<.9),'kupole zůstane uvnitř půdorysu');
  assert.ok(Math.max(...ban.p.map(([x])=>x))>Math.max(...ban.p.map(([,z])=>z)),'elipsa leží podél lodi');
  // Bez lucerny, s věžičkou stranou nebo na dlouhé lodi kupole nevznikne.
  for(const [q,p] of [[[]],[[hrot(12,0)]],[[hrot()],obrys.map(([x,z])=>[x*1.9,z*.8])]]) {
    const [l,k]=zkus(q,p);
    assert.equal(k,undefined);
    assert.equal(l.h,55);
  }
});

test('Druhý obrys katedrály bez účelu se připojí, sousední palác ne', () => {
  // Remeš: věže a nárožní věže patří ke skupině, u které mapa účel neuvádí.
  const bez={rodic:'omt/9'};
  const sestava=()=>[dil(kvadr(20,90),58,0,{...kostel,tvar:'gabled',vyskaStrechy:18}),
    dil(kvadr(11.4,11.4,-8,-50),78,42,bez),dil(kvadr(11.4,11.4,8,-50),78,42,bez),dil(kvadr(34,14,0,-50),42,0,bez)];
  const domy=sestava();
  vedro(domy,'FRA');
  assert.ok(domy.every(b=>b.rodicTyp==='church' && b.rodic==='omt/1'));
  assert.equal(modelDomu(domy[1],{meta:{},step:8},profil,()=>0).zed,zed.zvonice);
  const palac=sestava().map((b,i)=>i ? {...b,p:b.p.map(([x,z])=>[x+60,z])} : b);
  vedro(palac,'FRA');
  assert.ok(palac.slice(1).every(b=>b.rodicTyp===undefined));
});

test('Nízká kaple u závěru katedrály má jehlan, vysoká osmiboká báň zůstane', () => {
  const lod=dil(kvadr(24,90),58,0,kostel), kaple=dil(kruh(11.5,6,14,45),20,0,kostel), kupole=dil(kruh(24,8,0,-60),52,0,kostel);
  const vetsi=dil(kvadr(40,30,0,-60),30,0,kostel), ochoz=dil(kvadr(40,12,0,40),12,0,kostel);
  doplnVrsky([lod,kaple,kupole,vetsi,ochoz],{region:'zapad',stat:'FRA'},{});
  assert.equal(kaple.tvar,'pyramidal');
  assert.ok(kaple.vyskaStrechy<7.1);
  assert.equal(kupole.tvar,'dome');
});

test('Pozlacený vršek je báň i bez účelu, okrová věž ne', () => {
  // Zvonice svaté Sofie v Kyjevě: bílé články a zlatý vršek do 70 metrů.
  const zkus=barva=>{ const c=[dil(kruh(18.9,10),38,27,{omitka:0xffffff}),dil(kruh(16.2,10),51,37,{omitka:0xffffff}),dil(kruh(17.2,8),70,50,{omitka:barva})]; vedro(c,'UKR'); return c[2]; };
  const zlata=zkus(0xe5c100);
  assert.equal(zlata.tvar,'dome');
  assert.equal(zlata.barvaStrechy,0xe5c100);
  assert.ok(zlata.vyskaStrechy>17);
  for(const barva of [0xffffff,0xd0a050,0xd0d000,undefined]) assert.equal(zkus(barva).tvar,undefined);
});

test('Osmiboká stříška na gotické věži není kupole, na mešitě ano', () => {
  const zkus=(region,stat,rod)=>{ const c=[dil(kvadr(12,13),69,0,rod),dil(kruh(10.3,8),73,69,rod)], meta={}; doplnVrsky(c,{region,stat},meta); return c[1].tvar; };
  assert.equal(zkus('zapad','FRA',kostel),'pyramidal');
  assert.equal(zkus('stredomori','TUR',mesita),'dome');
});

test('Kulaté stavby bez kupole se nezmění', () => {
  const sady={
    'hradní věž u zdi':[dil(kruh(10,16),20,0,{typ:'castle'}),dil(kvadr(40,4,24),10,0,{typ:'castle'})],
    'silo':[dil(kruh(9,16),24,0,{typ:'silo'})],
    'mrakodrap':[dil(kruh(40,24),180,0,{levels:45}),dil(kruh(38,24),210,180,{levels:8})],
    'válcová věž ze stejných pater':[0,1,2,3].map(i=>dil(kruh(30,20),20*i+20,20*i)),
    'kulatý dům':[dil(kruh(20,20),12,0,{typ:'house'})],
    'plynojem':[dil(kruh(60,32),45,0,{typ:'gasometer'})],
    'samostatná rotunda':[dil(kruh(12,16),9,0,{typ:'chapel'})],
    'vysílač':[dil(kruh(12,16),200,0,{typ:'tower'}),dil(kruh(26,20),230,200,{typ:'tower'})],
    'hranatá loď':[dil(kvadr(20,50),25,0,{...kostel,typ:'church'})],
    'zadaný tvar':[dil(kruh(20,16),30,20,{...kostel,tvar:'flat'}),dil(kvadr(30,30),20,0,kostel)],
  };
  for(const [co,domy] of Object.entries(sady)) {
    const pred=JSON.stringify(domy);
    assert.equal(vedro(domy),undefined,co);
    assert.equal(JSON.stringify(domy),pred,co);
  }
});

test('Závěr lodi dostane stan, kupole na něj nepatří', () => {
  const zaver=dil(kruh(20,9,0,0),40,30,kostel), lod=dil(kvadr(22,60,0,40),42,0,{...kostel,tvar:'gabled',vyskaStrechy:9});
  const spodek=dil(kruh(20,9,0,0),30,0,kostel);
  vedro([lod,zaver,spodek],'FIN');
  assert.equal(zaver.tvar,'pyramidal');
  assert.ok(zaver.vyskaStrechy<=10);
  assert.equal(zaver.vrsek,undefined);
  const odZeme=dil(kruh(17,10,0,0),58,0,kostel);
  vedro([dil(kvadr(20,60,0,38),58,0,kostel),dil(kvadr(40,40,0,40),13,0,kostel),odZeme],'FRA');
  assert.equal(odZeme.tvar,undefined);
});

test('Tvar a barva se řídí zemí a vírou, barva z mapy má přednost', () => {
  const nova=(D,stat,celek,vic={})=>{
    const b=dil(kruh(D,16),30+D,30,{...celek,...vic});
    vedro([dil(kvadr(50,50),30,0,celek),b],stat);
    return b;
  };
  assert.equal(nova(8,'RUS',kostel).vrsek,'cibule');
  assert.equal(nova(26,'RUS',kostel).barvaBane,0xd9a93a);
  assert.equal(nova(26,'RUS',kostel).tvar,'dome');
  assert.equal(nova(18,'IND',mesita).vrsek,'cibule');
  assert.equal(nova(14,'UZB',mesita).barvaStrechy,0x3f9ea6);
  const istanbul=nova(30,'TUR',mesita);
  assert.equal(istanbul.vrsek,'kupole');
  assert.ok(istanbul.vyskaStrechy<15.01,'osmanská báň je nízká');
  const gruzie=nova(14,'GEO',kostel);
  assert.equal(gruzie.tvar,'pyramidal');
  assert.equal(gruzie.vrsek,'spice');
  assert.equal(nova(12,'FRA',kostel,{barvaStrechy:0x123456}).barvaStrechy,0x123456);
  const velka=nova(30,'FRA',kostel);
  assert.equal(velka.barvaStrechy,undefined,'velkou báň může obarvit snímek');
  assert.ok(velka.barvaBane>0);
});

test('Připravené výpravy bez mapových dlaždic zůstanou beze změny', () => {
  const domy=[dil(kvadr(50,45),42,0,kostel),dil(kruh(31,18),85,66,kostel)], pred=JSON.stringify(domy);
  doplnVrsky(domy,{stat:'BRA'},undefined);
  assert.equal(JSON.stringify(domy),pred);
});

test('Síť báně drží výšku i obrys a po cibuli se dá chodit', () => {
  for(const [bane,presah] of [['kupole',1],['kupoleLucerna',1],['cibule',1.13]]) {
    const p=kruh(20,16), d={p,modelStrechy:'dome',bane,hreben:14,x0:-10.2,x1:10.2,z0:-10.2,z1:10.2};
    const r=Math.max(...p.map(q=>Math.hypot(...q)));
    let nej=0, vys=0;
    for(const t of sitStrechy(d)) for(const [x,z,h] of t) { nej=Math.max(nej,Math.hypot(x,z)); vys=Math.max(vys,h); assert.ok(h>=0); }
    assert.ok(nej<=r*presah+.001,bane);
    assert.ok(Math.abs(vys-14)<1e-9);
    assert.ok(Math.abs(vyskaStrechy(d,0,0)-14)<.01,bane);
    // Stěny lucerny nesmí chybět, jinak by špička visela nad kupolí.
    let kam=0;
    for(const [od,az] of sitStrechy(d).map(t=>[Math.min(...t.map(q=>q[2])),Math.max(...t.map(q=>q[2]))]).sort((a,b)=>a[0]-b[0])) {
      assert.ok(od<=kam+1e-6,bane+': mezera od '+kam.toFixed(2)+' do '+od.toFixed(2));
      kam=Math.max(kam,az);
    }
    let pred=Infinity;
    for(let x=.3;x<9.5;x+=.4) { const h=vyskaStrechy(d,x,.01); assert.ok(h<=pred+.6 && h>=0,bane+' '+x); pred=h; }
  }
});

test('Báň je hladká, hrany osmibokého stanu a říms zůstanou ostré', () => {
  const rozdil=(n)=>{
    const p=kruh(20,n), d={p,modelStrechy:'dome',bane:'kupole',hreben:12,x0:-10.4,x1:10.4,z0:-10.4,z1:10.4};
    const pozice=[], normaly=[];
    for(const t of sitStrechy(d)) {
      const [a,b,c]=t.map(([x,z,h])=>[x,h,z]), u=b.map((v,i)=>v-a[i]), w=c.map((v,i)=>v-a[i]);
      const q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], l=Math.hypot(...q);
      for(const v of [a,b,c]) { pozice.push(...v); normaly.push(...q.map(s=>s/l)); }
    }
    const N=new Float32Array(normaly);
    uhladOblouky(new Float32Array(pozice),N,[[0,pozice.length/3]]);
    // Největší rozdíl normál v témže bodě.
    const mista=new Map(); let nej=0;
    for(let i=0;i<pozice.length;i+=3) {
      const id=pozice.slice(i,i+3).map(v=>v.toFixed(3)).join();
      if(!mista.has(id)) mista.set(id,[]);
      mista.get(id).push([N[i],N[i+1],N[i+2]]);
      assert.ok(Math.abs(Math.hypot(N[i],N[i+1],N[i+2])-1)<1e-4);
    }
    for(const [id,m] of mista) if(Number(id.split(',')[1])<11) for(const a of m) for(const b of m) nej=Math.max(nej,1-(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]));
    return nej;
  };
  assert.ok(rozdil(20)<.12,'dvacetiboká báň: '+rozdil(20));
  assert.ok(rozdil(8)>.2,'osmiboká: '+rozdil(8));
});
