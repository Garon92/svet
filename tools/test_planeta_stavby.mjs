// Známé stavby světa: čtení souborů, přiřazení k půdorysům a podoba průčelí.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ctiStavby, doplnStavbu, pripojStavby, sdilejStavbu } from '../assets/planeta/stavby-mapa.js';
import { uzemi } from '../assets/planeta/stavby-uzemi.js';
import { modelDomu, vyskaVelke } from '../assets/planeta/zastavba.js';
import { stavebniBarva, postavDomy } from '../assets/planeta/domy.js';
import { jeHrazdeny, znak } from '../assets/planeta/sloh.js';
import { podilHrazdeni } from '../assets/planeta/kraje.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { typ } from '../assets/planeta/ctvrt.js';
import { zed } from '../assets/planeta/ucel.js';

const slozka=new URL('../data/planeta/stavby/',import.meta.url);
const soubor=i=>{ const b=readFileSync(new URL(i+'.bin',slozka)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length); };
const blizko=([lon,lat])=>uzemi.flatMap(([a,b,c,d],i)=>a/100<=lon+.018 && c/100>=lon-.018 && b/100<=lat+.012 && d/100>=lat-.012 ? ctiStavby(soubor(i),[lon,lat]) : []);
const nejblizsi=(misto)=>blizko(misto).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];

const obrys=(x,z,a,b)=>[[x,z],[x+a,z],[x+a,z+b],[x,z+b]];
const praha=oblast([14.42,50.08],'online');
const zem=()=>5;
const model=(b={},profil=praha,data={})=>modelDomu({id:42,p:obrys(0,0,50,40),h:20,tvar:'flat',...b},{meta:{},provozovny:[],step:8,...data},profil,zem);
const barva=c=>[c>>16&255,c>>8&255,c&255];

test('Soubory pokryjí svět, nejsou velké a známé stavby v nich leží na svém místě',()=>{
  const soubory=readdirSync(slozka).filter(f=>f.endsWith('.bin'));
  assert.equal(soubory.length,uzemi.length);
  let celkem=0;
  for(let i=0;i<uzemi.length;i++) {
    const b=new Uint8Array(soubor(i));
    assert(b.length<=31000,`${i}.bin má ${b.length} B`);
    assert.deepEqual([b[0],b[1]],[83,49]);
    celkem+=new DataView(b.buffer).getUint32(2,true);
  }
  assert(celkem>300000,`staveb ${celkem}`);
  const nhm=nejblizsi([-.17640,51.49610]);
  assert.deepEqual([nhm.druh,nhm.sloh,nhm.pamatka],['museum','romanika',true],'Natural History Museum');
  const divadlo=nejblizsi([14.41353,50.08117]);
  assert.deepEqual([divadlo.druh,divadlo.rok>1860 && divadlo.rok<1890],['theatre',true]);
  assert(Math.hypot(divadlo.x,divadlo.z)<40);
});

test('Poškozený nebo prázdný soubor nic nepřidá',()=>{
  assert.deepEqual(ctiStavby(new ArrayBuffer(0),[14,50]),[]);
  assert.deepEqual(ctiStavby(new Uint8Array([1,2,3,4,5,6,7]).buffer,[14,50]),[]);
  const cely=soubor(3), [a,b,c,d]=uzemi[3], stred=[(a+c)/200,(b+d)/200];
  assert.doesNotThrow(()=>ctiStavby(cely.slice(0,Math.floor(cely.byteLength/2)),stred));
});

test('Stavbu pozná podle těžiště a plochy, sousední dům nechá být',()=>{
  const muzeum={id:1,p:obrys(0,0,50,40),h:5}, soused={id:2,p:obrys(51,0,50,40),h:12}, maly={id:3,p:obrys(20,15,9,9),h:9};
  const data={buildings:[soused,maly,muzeum]};
  const n=pripojStavby(data,[{x:26,z:21,m2:2050,druh:'museum',rok:1881,sloh:'historismus',vyska:22}]);
  assert.equal(n,1);
  assert.deepEqual([muzeum.typ,muzeum.verejna,muzeum.rok,muzeum.sloh,muzeum.vyskaOSM,muzeum.znama],['museum','museum',1881,'palac',22,true]);
  assert.deepEqual([soused.typ,soused.znama,maly.typ,maly.znama],[undefined,undefined,undefined,undefined]);
  // Tatáž stavba o kus dál nebo s úplně jinou plochou není ona.
  for(const s of [{x:60,z:60,m2:2000,druh:'museum'},{x:38,z:20,m2:2000,druh:'museum'},{x:25,z:20,m2:5200,druh:'museum'}]) {
    const b={id:1,p:obrys(0,0,50,40),h:5};
    assert.equal(pripojStavby({buildings:[b]},[s]),0,JSON.stringify(s));
    assert.equal(b.typ,undefined);
  }
});

test('Skrytý obrys předá rok a účel všem dílům uvnitř, výšku celku ne',()=>{
  const dil=(id,x)=>({id,p:obrys(x,0,20,40),h:14+id}), dily=[dil(1,0),dil(2,20),dil(3,40)], vedle=dil(4,70);
  const data={buildings:[...dily,vedle],obrysyStaveb:[{p:obrys(0,0,60,40)}]};
  assert.equal(pripojStavby(data,[{x:30,z:20,m2:2400,druh:'theatre',rok:1869,vyska:40,patra:6,tvar:'mansard'}]),1);
  for(const b of dily) assert.deepEqual([b.typ,b.rok,b.vyskaOSM,b.levels,b.tvar],['theatre',1869,undefined,undefined,undefined]);
  assert.equal(vedle.typ,undefined);
});

test('Podrobnější údaje hry zůstanou, kostel se nemění',()=>{
  const b={id:1,p:obrys(0,0,40,30),h:18,typ:'hotel',levels:4,tvar:'hipped',material:'brick',barvaStrechy:0x112233};
  doplnStavbu(b,{druh:'office',rok:1905,patra:9,tvar:'flat',material:'concrete',krytina:0x445566,vyska:50});
  assert.deepEqual([b.typ,b.levels,b.tvar,b.material,b.barvaStrechy,b.vyskaOSM,b.rok],['hotel',4,'hipped','brick',0x112233,undefined,1905]);
  const kostel={id:2,p:obrys(0,0,40,20),h:18,typ:'church'};
  doplnStavbu(kostel,{druh:'museum',rok:1300});
  assert.deepEqual(Object.keys(kostel),['id','p','h','typ']);
  const urad={id:3,p:obrys(0,0,40,30),h:18,typ:'office'};
  doplnStavbu(urad,{druh:'townhall'});
  assert.deepEqual([urad.typ,urad.verejna],['townhall','townhall']);
});

test('Rok a účel známé stavby platí i pro díly bez údajů, pro cizí dům ne',()=>{
  const zaklad={id:'a',p:obrys(0,0,40,40),h:20,typ:'museum',rok:1997,znama:true,omitka:0x43884b};
  const stejna={id:'b',p:obrys(40.4,0,20,40),h:30,omitka:0x43884b}, dalsi={id:'c',p:obrys(60.4,0,15,40),h:12,omitka:0x43884b};
  const jina={id:'d',p:obrys(0,40.3,40,20),h:12,omitka:0xeeeeee}, bezBarvy={id:'e',p:obrys(-20,0,20,40),h:12};
  const visi={id:'f',p:obrys(10,10,45,12),h:26,spodek:20}, dum={id:'g',p:obrys(90,0,20,20),h:12,omitka:0x43884b};
  const bydleni={id:'h',p:obrys(0,-20.3,40,20),h:12,omitka:0x43884b,typ:'apartments'};
  sdilejStavbu([dalsi,stejna,jina,bezBarvy,visi,dum,bydleni,zaklad]);
  assert.deepEqual([stejna,dalsi,visi].map(b=>[b.rodicTyp,b.rok]),[['museum',1997],['museum',1997],['museum',1997]]);
  assert.deepEqual([jina,bezBarvy,dum].map(b=>[b.rodicTyp,b.rok]),[[undefined,undefined],[undefined,undefined],[undefined,undefined]]);
  assert.deepEqual([bydleni.typ,bydleni.rodicTyp],['apartments',undefined]);
  // Stejně barevný dům v zákoutí muzea do tvaru L se ho nedotýká.
  const L={...zaklad,id:'l',p:[[0,0],[60,0],[60,10],[10,10],[10,60],[0,60]]}, kout={id:'k',p:obrys(25,25,20,20),h:9,omitka:0x43884b};
  sdilejStavbu([L,kout]);
  assert.equal(kout.rodicTyp,undefined);
  // Díly pod společným obrysem převezmou rok od toho, který ho zná.
  const x={id:'x',p:obrys(0,0,30,30),h:20,typ:'museum',rodic:'r'}, y={id:'y',p:obrys(30,0,30,40),h:20,typ:'museum',rodic:'r',rok:1903,znama:true};
  sdilejStavbu([x,y]);
  assert.deepEqual([x.rok,x.znama],[1903,true]);
});

test('Staré muzeum má okna, nové velké plochy a prosklené přízemí, skleněné sklo',()=>{
  const stare=model({typ:'museum',rok:1881,znama:true}), nove=model({typ:'museum',rok:1997,znama:true}), sklo=model({typ:'museum',rok:1977,material:'glass',znama:true});
  assert.deepEqual([stare.arch,stare.zed],[typ.palac,undefined]);
  assert.equal(nove.zed,zed.galerie);
  assert.deepEqual([sklo.arch,sklo.zed],[typ.sklo,undefined]);
  // Malé městské muzeum bez údajů má okna jako domy kolem.
  assert.equal(model({typ:'museum',p:obrys(0,0,22,18),h:9}).zed,undefined);
  assert.equal(model({typ:'theatre',rok:1974,znama:true}).zed,zed.galerie);
  // Sedm pater v devatenácti metrech je pařížský dům s okny, pět šestimetrových sálů galerie.
  const pruceli=(levels,h,typ)=>model({typ,rok:1996,p:obrys(0,0,24,16),levels,h,znama:true}).zed;
  for(const t of ['museum','theatre','cinema']) assert.equal(pruceli(7,18.9,t),undefined,t);
  assert.equal(pruceli(5,30,'museum'),zed.galerie);
  assert.notEqual(model({typ:'theatre',rok:1905,znama:true,p:obrys(0,0,24,16),h:13}).zed,zed.galerie);
});

test('Stará opera má vysokou střechu a reprezentační patra, novodobá plochou',()=>{
  const opera=model({typ:'theatre',rok:1869,znama:true,h:34,tvar:undefined}), nova=model({typ:'theatre',rok:1974,znama:true,h:34,tvar:undefined});
  assert.equal(opera.arch,typ.palac);
  assert(opera.hreben>5,`střecha ${opera.hreben}`);
  assert(opera.patra<=6,`pater ${opera.patra}`);
  assert(!(nova.hreben>1));
  for(let id=0;id<25;id++) assert(model({id,typ:'theatre',rok:1869,znama:true,h:34,tvar:undefined}).hreben>8,`divadlo ${id}`);
});

test('Výšku velké stavby bez údaje doplní měření z družice, známou nechá',()=>{
  const p=obrys(-60,-40,120,80), box={x0:-60,x1:60,z0:-40,z1:40}, rastr=(x,z)=>Math.hypot(x,z)<200 ? 23 : 0;
  assert.equal(vyskaVelke({p},box,rastr),23);
  assert.equal(vyskaVelke({p},box,()=>0),0);
  // Věž uvnitř měření neovlivní, bere se prostřední hodnota.
  assert.equal(vyskaVelke({p},box,(x,z)=>Math.hypot(x,z)<14 ? 90 : 18),18);
  const urcena=model({typ:'museum',p,h:5},praha,{vyskyDomu:rastr}), znama=model({typ:'museum',p,h:11},praha,{vyskyDomu:rastr});
  assert.deepEqual([Math.round(urcena.vyska+urcena.hreben),urcena.zdroj],[23,'ghsl']);
  assert.equal(Math.round(znama.vyska+znama.hreben),11);
});

test('Tmavě zlatá z mapy je na stěně pískovec, žluté a okrové domy zůstanou',()=>{
  const [r,g,b]=barva(stavebniBarva(0xa8812e));
  assert(r-b<=62,`rozdíl ${r-b}`);
  assert(r>g && g>b);
  for(const c of [0xf0c06a,0xe9d7a8,0x9c4a34,0x43884b]) {
    const puvodni=barva(c), nova=barva(stavebniBarva(c));
    assert(Math.max(...puvodni.map((q,i)=>Math.abs(q-nova[i])))<=70,`${c.toString(16)} → ${nova}`);
  }
  // Jen zlatá, cihlová a růžová s ní nemají nic společného.
  for(const c of [0x9c4a34,0xc97560]) { const [r,,b]=barva(stavebniBarva(c)); assert(r-b>75,`${c.toString(16)}: ${r-b}`); }
  const zluta=barva(stavebniBarva(0xf0c06a));
  assert(zluta[0]-zluta[2]>80,`sytě žlutá zůstala žlutá: ${zluta}`);
});

test('Hrázděné domy jsou z mapy všude, odhadem jen ve svém kraji a starém jádru',()=>{
  const nemecko=oblast([10.18,49.377],'online'), spanelsko=oblast([-3.70,40.41],'online');
  assert(podilHrazdeni([10.18,49.377])>.1);
  for(const misto of [[-3.70,40.41],[14.42,50.08],[13.39,52.51],[2.35,48.86],[139.7,35.68]]) assert.equal(podilHrazdeni(misto),0,String(misto));
  const jadro={stred:true,husta:true,pokryti:.4}, dum=(b={})=>({id:1,p:obrys(0,0,12,10),h:10,...b});
  assert.equal(jeHrazdeny(dum({hrazdeny:true}),spanelsko,null,120,10),true);
  assert.equal(jeHrazdeny(dum({material:'timber_framing'}),spanelsko,null,120,10),true);
  assert.equal(jeHrazdeny(dum({zdivo:'drevo',rok:1780}),nemecko,null,120,10),true);
  assert.equal(jeHrazdeny(dum({zdivo:'drevo',rok:1985}),nemecko,jadro,120,10),false);
  assert.equal(jeHrazdeny(dum({zdivo:'drevo',rok:1780}),spanelsko,jadro,120,10),false);
  const podil=(profil,c,b={})=>Array.from({length:800},(_,id)=>jeHrazdeny(dum({id,...b}),profil,c,120,10)).filter(Boolean).length/800;
  assert(Math.abs(podil(nemecko,jadro)-nemecko.hrazdene)<.06);
  assert.equal(podil(spanelsko,jadro),0);
  assert.equal(podil(nemecko,{pokryti:.05}),0,'okraj města');
  for(const b of [{rok:1965},{typ:'school'},{material:'brick'},{tvar:'flat'},{levels:8}]) assert.equal(podil(nemecko,jadro,b),0,JSON.stringify(b));
  const d=model({hrazdeny:true,p:obrys(0,0,12,10),h:10,tvar:'gabled'},nemecko);
  assert.deepEqual([d.arch,!!(d.znaky&znak.hrazdeni),d.patra],[typ.omitka,true,Math.max(1,Math.round(d.vyska/2.75))]);
  const body=[];
  postavDomy([d],[{x:-3,z:-5,dx:50,dz:0,len:50,w:4}],nemecko,true,(x,y,z)=>{ assert([x,y,z].every(Number.isFinite)); body.push(1); },hex=>hex,zem,{strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30});
  assert(body.length>30);
});
