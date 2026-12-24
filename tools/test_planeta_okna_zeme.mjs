// Okna, dveře a slepé zdi podle zemí. Geometrie i materiál losují pole zdi zvlášť, proto musí dojít ke stejnému výsledku.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { typ, osazeni, rozmery, DRUHU_OKEN } from '../assets/planeta/ctvrt.js';
import { druhPole, druhPoleGlsl, kodSteny, svepomoc, BEZNE, MALE, PRAZDNE, NASOBEK } from '../assets/planeta/slepa-pole.js';
import { kodOken, zemeOken, POSUVNE, VYSUVNE, OKENICE, PRICKY } from '../assets/planeta/okna-zeme.js';
import { dvereDomu, kodDveri, zemeDveri, KRIDLO, HLADKE, PRKENNE, PLECHOVE, PANCEROVE, OTEVRENE } from '../assets/planeta/dvere.js';
import { zemeRazu, mistniRaz } from '../assets/planeta/mistni-raz.js';
import { druhStrechy, plech, vlnovka, tasky, bridlice, izolace, terasa } from '../assets/planeta/krytina.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';

// Překlad shaderu do JavaScriptu: celá čísla bez znaménka přetékají jako v GLSL.
const zGlsl=new Function('kx','ky','kod',druhPoleGlsl.replace(/^\s*int druhPole\(vec2 k,int kod\)\{/,'').replace(/\}\s*$/,'')
  .replace(/k\.x/g,'kx').replace(/k\.y/g,'ky').replace(/bool |uint h/g,m=>m==='uint h' ? 'let h' : 'const ')
  .replace(/h=\(uint\((.*?)\)\+7u\)\*(\d+)u\^\(\((.*?) \? 97u : uint\((.*?)\)\)\+3u\)\*(\d+)u;/,'h=(Math.imul(Math.floor($1)+7,$2)^Math.imul(($3?97:Math.floor($4))+3,$5))>>>0;')
  .replace(/h=\(h\^\(h>>15\)\)\*(\d+)u;/,'h=Math.imul(h^h>>>15,$1)>>>0;').replace(/h\^=h>>13;/,'h=(h^h>>>13)>>>0;')
  .replace(/int\(h&15u\)/,'(h&15)').replace(/int\(\(h>>4\)&15u\)/,'(h>>>4&15)'));

test('Materiál i geometrie losují pole zdi stejně a podíly sedí s kódem',()=>{
  for(const kod of [0,1,3|16,7|5<<5,12|7<<5,2|16|4<<5,10|4<<5]) {
    const n=[0,0,0]; let celkem=0;
    for(let k=0;k<468;k++) for(let j=0;j<24;j++) {
      const v=druhPole(k,j,kod); assert.equal(zGlsl(k,j,kod),v,`${k} ${j} ${kod}`);
      if(j){ n[v]++; celkem++; }
      // Prázdný sloupec je prázdný ve všech patrech.
      if(kod&16) assert.equal(v,druhPole(k,0,kod));
    }
    assert.ok(Math.abs(n[PRAZDNE]/celkem-(kod&15)/16)<.045,kod+' prázdných '+n[PRAZDNE]/celkem);
    if(!(kod&15)) assert.equal(n[BEZNE],celkem);
    else assert.ok(Math.abs(n[MALE]/celkem-(1-(kod&15)/16)*(kod>>5)/16)<.045,kod+' malých '+n[MALE]/celkem);
  }
});

test('Do ulice se dívá evropské průčelí celé, hliněný dům v Mali skoro vůbec',()=>{
  const zdi=[{delka:12,nej:12,ulicni:true,poli:4},{delka:8,nej:12,ulicni:false,poli:3},{delka:12,nej:12,dvur:true,poli:4}];
  for(const a of Object.values(typ)) for(const stat of ['CZE','MLI','JPN','CHN','USA','YEM','IND','XXX',undefined]) for(const zed of zdi) {
    const k=kodSteny({arch:a,vyska:6,styl:.4},zed,stat);
    assert.ok(Number.isInteger(k) && k>=0 && k<256,a+' '+stat+' '+k);
    // Do Int16 se vejde i s bity slohu.
    assert.ok(127+k*NASOBEK<=32767);
  }
  const k=(a,stat,zed=zdi[0],d={})=>kodSteny({arch:a,vyska:9,styl:.4,...d},zed,stat)&15;
  for(const a of [typ.mestsky,typ.palac,typ.sklo,typ.skola,typ.kancelare]) assert.equal(k(a,'CZE'),0,String(a));
  assert.ok(k(typ.hlineny,'MLI')>=6 && k(typ.hlineny,'MLI',zdi[1])>k(typ.hlineny,'MLI'));
  assert.ok(k(typ.hlineny,'YEM')<=2,'jemenský věžový dům okna má');
  assert.ok(k(typ.omitka,'CZE',zdi[1])>=3,'boční zeď domku');
  // Památky, řady a vysoké domy se nemění.
  for(const d of [{pamatka:true},{rada:{}},{patra:14},{moderni:true},{zed:3}]) assert.equal(kodSteny({arch:typ.omitka,vyska:9,styl:.4,...d},zdi[1],'CZE'),0);
  assert.ok(svepomoc('MLI')>.9 && svepomoc('CHE')===0 && svepomoc('CZE')===0 && svepomoc(undefined)===0);
});

const okna=(stat,a=typ.omitka,b={},p={})=>Array.from({length:900},(_,id)=>kodOken({arch:a,styl:.5},{id,...b},{stat,region:'zapad',...p}));
const podil=(v,druh)=>v.filter(k=>k%DRUHU_OKEN===druh).length/v.length;
test('Každá země má své okno a dveře, součet podílů je sto',()=>{
  for(const [zeme,kde] of [[zemeOken,'okna'],[zemeDveri,'dveře']]) {
    assert.equal(new Set(zeme).size,zeme.length,kde+': dvakrát tatáž země');
    const chybi=zemeRazu.filter(z=>!zeme.includes(z));
    assert.ok(chybi.length<=12,kde+' bez řádku: '+chybi.join());
  }
  for(const stat of [...zemeRazu,'XXX']) for(const k of okna(stat).slice(0,60)) assert.ok(k>=0 && k<DRUHU_OKEN*5,stat+' '+k);
  assert.ok(podil(okna('JPN'),POSUVNE)>.8 && podil(okna('GBR'),VYSUVNE)>.35 && podil(okna('MLI'),OKENICE)>.5);
  assert.ok(podil(okna('CZE'),POSUVNE)===0 && podil(okna('CZE'),OKENICE)===0);
  // Los Angeles má okna posuvná, Boston výsuvná.
  assert.ok(podil(okna('USA',typ.omitka,{},{bod:[-118.3,34]}),POSUVNE)>.5 && podil(okna('USA',typ.omitka,{},{bod:[-71,42.3]}),VYSUVNE)>.5);
  for(const d of [{arch:typ.sklo},{arch:typ.hala},{arch:typ.omitka,zed:3},{arch:typ.ustav,moderni:true}]) assert.equal(kodOken(d,{id:1},{stat:'JPN'}),0);
  assert.ok(Array.from({length:50},(_,id)=>kodOken({arch:typ.omitka,hrazdeni:true},{id},{stat:'DEU'})).every(k=>k%DRUHU_OKEN===PRICKY));
});

test('Druh okna mění rozměr otvoru jen v mezích, které zeď unese',()=>{
  for(const a of Object.values(typ)) for(let s=0;s<DRUHU_OKEN*5;s++) {
    const d={arch:a,styl:.5,vyska:9,patra:3,y:9,min:0,znaky:0,stylOken:s}, o=osazeni(d), zaklad=osazeni({...d,stylOken:0});
    assert.ok(o.sirka>.15 && o.sirka<=.96 && o.vyska>.15 && o.vyska<.95,`${a} ${s} ${o.sirka} ${o.vyska}`);
    assert.ok(Math.abs(o.sirka-zaklad.sirka)<.21 && Math.abs(o.vyska-zaklad.vyska)<.1);
    // Posun musí při čtení ve hře dát stejný druh okna i náhodné číslo domu.
    const los=617+1000*(s>31 ? s-64 : s); assert.ok(los>=-32768 && los<=32767);
    const l=Math.fround(los*.01)*.1, k=Math.floor(l+.0004), zpet=k<-.5 ? k+64 : k;
    assert.equal(zpet,s); assert.equal(Math.floor((l-k)*1000+.5),617);
  }
});

const dvere=(stat,a=typ.omitka,p={},prodej=false,d={})=>Array.from({length:600},(_,i)=>dvereDomu({arch:a,styl:(i+.37)/600,vyska:6,patra:2,...d},{stat,region:'zapad',...p},prodej));
test('Dveře odpovídají zemi, domu i krámku',()=>{
  const cast=(v,...druhy)=>v.filter(x=>x && druhy.includes(x.druh)).length/v.length;
  assert.ok(cast(dvere('JPN'),HLADKE)>.9 && cast(dvere('GBR'),KRIDLO)>.8 && cast(dvere('CHN'),PANCEROVE)>.55);
  assert.ok(cast(dvere('MLI',typ.hlineny),PRKENNE,PLECHOVE)>.9 && cast(dvere('CZE'),PLECHOVE,PRKENNE,PANCEROVE)===0);
  // Český činžák si nechává dvoukřídlé kazetové dveře, prosklený vchod paneláku také.
  assert.ok(dvere('CZE',typ.mestsky).filter(v=>!v).length>450);
  assert.ok(dvere('CZE',typ.bytovy).every(v=>!v) && dvere('MLI',typ.chram).every(v=>!v));
  const krame=stat=>dvere(stat,typ.omitka,{raz:mistniRaz(stat,'suche',{leto:30,srazky:300})},true);
  assert.ok(cast(krame('MLI'),OTEVRENE)>.7 && cast(krame('CZE'),OTEVRENE)<.05);
  for(const stat of ['JPN','GBR','USA','MLI','CHN','EGY','IND','MEX','XXX']) for(const v of dvere(stat)) if(v) {
    assert.ok(v.pul>=.45 && v.pul<=.9 && v.vyska>=1.9 && v.vyska<=2.4 && Number.isInteger(v.barva),JSON.stringify(v));
    const [a,b]=kodDveri(v,v.pul,v.vyska); assert.ok(a>0 && a<32767 && b>0 && b<32767);
    assert.equal(a%10,v.druh); assert.ok(Math.abs(Math.floor(a/10)*.05-v.vyska)<.026 && Math.abs(b%200*.01-v.pul)<.006 && Math.floor(b/200)/150<1);
  }
});

test('Střecha v Kampale je plechová, v Kalifornii ji prozradí barva na snímku',()=>{
  const d=(o={})=>({arch:typ.omitka,styl:.31,stit:true,hreben:2,...o}), p=(stat,region)=>({stat,region});
  assert.equal(druhStrechy(d(),p('UGA','vysocina')),vlnovka); assert.equal(druhStrechy(d(),p('GHA','tropy')),vlnovka);
  assert.equal(druhStrechy(d(),p('ITA','stredomori')),tasky);
  assert.equal(druhStrechy(d({krytina:0xb0623f}),p('USA','kolonie')),tasky);
  assert.equal(druhStrechy(d({krytina:0x8a8780}),p('USA','kolonie')),bridlice);
  assert.equal(druhStrechy(d({materialStrechy:'tile'}),p('GHA','tropy')),tasky,'známá krytina má přednost');
  assert.equal(druhStrechy(d({materialStrechy:'corrugated_metal'}),p('CZE','stred')),vlnovka);
  assert.equal(druhStrechy(d({materialStrechy:'metal'}),p('CZE','stred')),plech);
});

test('Rovná střecha v teplých krajích je z betonu, na severu z lepenky',()=>{
  const rovna={arch:typ.omitka,styl:.31,stit:false,hreben:0}, na=(stat,region)=>druhStrechy(rovna,{stat,region});
  for(const [stat,region] of [['EGY','suche'],['GRC','stredomori'],['IND','monzun']]) assert.equal(na(stat,region),terasa,stat);
  for(const [stat,region] of [['CZE','stred'],['FIN','sever'],['USA','kolonie']]) assert.equal(na(stat,region),izolace,stat);
});

// Dům na rovině. Zaznamenáme sloupec oken, kód zdi a údaje dveří.
function postav(stat,bod,detail,prvky={}) {
  const profil={...oblast(bod,'online'),stat}, zem=()=>6;
  const d=modelDomu({p:[[0,0],[19,0],[19,11],[0,11]],id:prvky.id??9,levels:2,...prvky},{origin:bod,meta:{}},profil,zem), zdi=new Map(), vchody=[];
  let kod=0, vstup=[0,0];
  postavDomy([d],[{x:-3,z:-8,dx:25,dz:0,len:25,w:5}],profil,detail,(x,y,z,c,u=-1)=>{
    if(u>=0) { const zed=[z<.2 && z>-.2 ? 'j' : z>10.8 ? 's' : x<.2 ? 'z' : 'v']+(Math.floor(u/512)); const v=zdi.get(zed)||{min:1e9,kody:new Set()}; v.min=Math.min(v.min,Math.floor(u%512+1e-6)); v.max=Math.max(v.max||0,u%512); v.kody.add(kod); zdi.set(zed,v); }
    else if(u<-20.5 && u>-24.6 && vstup[0]) vchody.push([...vstup]);
  },h=>new Color(h),zem,{strecha:()=>-Infinity,uCesty:(x,z)=>z<-3,typ:()=>30,pole:k=>{kod=k;},dvere:(...v)=>{vstup=v;}});
  assert.equal(kod,0); assert.deepEqual(vstup,[0,0],'údaj dveří se po vykreslení smaže');
  return {d,zdi,vchody};
}
test('Zblízka i zdálky má zeď stejná okna a nad dveřmi žádné nechybí',()=>{
  let kodu=0, dveri=0;
  for(const [stat,bod] of [['MLI',[-3,16.77]],['JPN',[139.65,35.65]],['USA',[-97.6,38.84]],['EGY',[31.26,30.05]],['CZE',[14.3,48.8]]]) for(let id=1;id<14;id++) {
    const a=postav(stat,bod,true,{id}), b=postav(stat,bod,false,{id});
    for(const [k,v] of b.zdi) {
      const u=a.zdi.get(k); assert.ok(u,stat+' '+k);
      assert.equal(u.min,v.min,`${stat} ${id} ${k}: začátek sloupců`); assert.deepEqual([...u.kody],[...v.kody],`${stat} ${id} ${k}: kód zdi`);
      assert.ok(v.max<512); if([...v.kody][0]) kodu++;
    }
    if(a.vchody.length) dveri++;
  }
  assert.ok(kodu>60,'stěn se slepými poli '+kodu); assert.ok(dveri>20,'domů s místními dveřmi '+dveri);
});

test('Sloupec nade dveřmi se posune na běžná okna a dlouhá zeď nepřeteče',()=>{
  // Kód 7|5<<5 má skoro polovinu polí prázdnou, náhodný sloupec by okna měl jen zřídka.
  let bez=0; for(let k=0;k<193;k++) if([1,2].every(j=>druhPole(k,j,7|5<<5)===BEZNE)) bez++;
  assert.ok(bez<60);
  for(let id=1;id<30;id++) for(const delka of [9,19,260]) {
    const profil={...oblast([-3,16.77],'online'),stat:'MLI'}, zem=()=>6;
    const d=modelDomu({p:[[0,0],[delka,0],[delka,11],[0,11]],id,levels:3,material:'mud'},{origin:[-3,16.77],meta:{}},profil,zem); let kod=0, vstup=null; const sloupce=[];
    postavDomy([d],[{x:-3,z:-8,dx:delka+6,dz:0,len:delka+6,w:5}],profil,true,(x,y,z,c,u=-1)=>{ if(u>=0) { const m=u%512; assert.ok(m<512); if(kod && z<.3) sloupce.push([m,kod,x]); } else if(u<-20.5 && u>-24.6) vstup??=x; },
      h=>new Color(h),zem,{strecha:()=>-Infinity,uCesty:(x,z)=>z<-3,typ:()=>30,pole:k=>{kod=k;},dvere:()=>{}});
    if(vstup==null || !sloupce.length || delka>200) continue;
    const [m,k,x]=sloupce.reduce((a,b)=>Math.abs(b[2]-vstup)<Math.abs(a[2]-vstup) ? b : a);
    const kandidati=[Math.floor(m-.01),Math.floor(m+.01)];
    assert.ok(kandidati.some(s=>[1,2].every(j=>druhPole(s,j,k)===BEZNE)),`dům ${id}, zeď ${delka} m`);
  }
});
