// Chrámy, mešity a pagody světa: správný sloh podle víry a země, co patří do areálu a co už je obyčejný dům.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.core.js';
import { podoba, rozdelSvatyne, osadSvatyne, postavSvatyne, rozloz, obdelnik, kMekce } from '../assets/planeta/svatyne.js';
import { vezovaPagoda, pagodaZDilu } from '../assets/planeta/svatyne-pagody.js';
import { oSvatyni, puvodSvatyne } from '../assets/planeta/svatyne-popisy.js';
import { meze } from '../assets/planeta/prostor.js';
import { zed } from '../assets/planeta/ucel.js';

const ctverec=(x,z,w,l)=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
const mnoho=(x,z,r,n)=>Array.from({length:n},(_,i)=>{ const u=(i+.5)*2*Math.PI/n; return [x+r*Math.sin(u),z+r*Math.cos(u)]; });
let cislo=0;
const stavba=(p,b={},d={})=>{ const v=d.vyska??6, min=d.min??10; return {b:{id:++cislo+'/1/2/3',p,...b},d:{p,...meze(p),zdroj:'ghsl',hreben:0,...d,min,vyska:v,y:d.y??min+v}}; };
const rozdel=(stavby,stat,bod=[135.7,35],cesty=[])=>rozdelSvatyne(stavby.map(s=>s.d),stavby.map(s=>s.b),{stat},bod,cesty);
const ulice=(p,trida='minor')=>({trida,w:5,p});
const chram=(p,vira='buddhist',b={},d={})=>stavba(p,{typ:'temple',vira,...b},d);
const slohy=v=>v.filter(d=>d.svatyne).map(d=>d.svatyne.stavitel);
const pole=stavby=>stavby.reduce((s,q)=>s+(q.d.x1-q.d.x0)*(q.d.z1-q.d.z0),0);

test('Každá víra má v každém kraji svůj sloh',()=>{
  const jak=(stat,vira,lon,lat,x={})=>podoba({vira,typ:'temple',stat,bod:[lon,lat],los:.5,m2:300,...x});
  for(const [stat,vira,lon,lat,sloh] of [
    ['JPN','buddhist',135.8,35,'japonsko'],['JPN','shinto',135.8,35,'sinto'],['KOR','buddhist',127,37.5,'korea'],['CHN','buddhist',116.4,39.9,'cina'],['CHN','buddhist',91.1,29.6,'tibet'],
    ['VNM','buddhist',105.8,21,'vietnam'],['THA','buddhist',100.5,13.7,'vat'],['LAO','buddhist',102.1,19.9,'vat'],['MMR','buddhist',96.1,16.8,'vat'],['MMR','buddhist',94.87,21.17,'bagan'],
    ['KHM','hindu',103.87,13.41,'prasat'],['IDN','hindu',110.49,-7.75,'candi'],['IDN','hindu',115.26,-8.5,'bali'],['IND','hindu',83,25.3,'nagara'],['IND','hindu',78.1,9.9,'dravida'],['IND','hindu',76.3,9.9,'kerala'],
    ['NPL','hindu',85.3,27.7,'nepal'],['IND','sikh',74.9,31.6,'gurudvara'],['LKA','buddhist',79.86,6.9,'cejlon'],['TWN','taoist',121.5,25,'cina'],['SGP','hindu',103.8,1.3,'dravida'],
  ]) assert.equal(jak(stat,vira,lon,lat)?.stavitel,sloh,`${stat} ${vira} ${lon}`);
  const kraj=(stat,lon,lat,los=.5)=>jak(stat,'muslim',lon,lat,{typ:'mosque',los})?.kraj;
  for(const [stat,lon,lat,k] of [['TUR',29,41,'osman'],['EGY',31.2,30,'egypt'],['MAR',-8,31.6,'maghreb'],['IRN',51.7,32.7,'persie'],['PAK',74.3,31.6,'mughal'],['IDN',106.8,-6.1,'nusantara']]) assert.equal(kraj(stat,lon,lat),k,stat);
  assert.equal(kraj('MLI',-4.5,13.9,.05),'sahel');
  // V Evropě se z domu, u kterého mapa jen tuší modlitebnu, chrám nestane.
  assert.equal(jak('CZE','buddhist',14.4,50,{zBodu:true}),null);
  assert.equal(jak('CZE','muslim',14.4,50,{typ:undefined,zBodu:true}),null);
  assert.equal(jak('FRA','christian',2.3,48.8),null);
});

// Stavitelé s rozměry, jaké v mapě opravdu mají
const vzorky=[
  ...['japonsko','cina','korea','vietnam','kerala','cejlon'].flatMap(s=>[[s,8,7],[s,22,14],[s,46,30],[s,34,6]]),
  ['cina',9,24,{minnan:true}],['sinto',6,5],['sinto',16,11,{cervena:true}],['jagura',12,10],['jagura',34,6],['vat',11,24],['vat',20,34],['stupa',12,12,{stat:'THA'}],['stupa',60,60,{stat:'MMR'}],['stupa',40,40,{stat:'LKA'}],['stupa',20,20,{stat:'NPL'}],
  ['nagara',9,16],['nagara',26,40,{mramor:true}],['dravida',22,40],['gopura',26,18,{h:42}],['candi',14,14],['bagan',18,18],['prasat',10,10],['nepal',5,5],['nepal',12,12],['tibet',30,18],['bali',4,4],
  ['korea',39,30,{dvojita:true,znama:27}],['japonsko',20,10,{brana:true,volna:true,svetla:3.4}],['korea',40,5,{otevrena:true}],
  ['tensu',26,23,{nula:0,patra:[{k:1,od:14,do:20},{k:.8,od:20,do:26},{k:.6,od:26,do:32}]}],
  ...['osman','egypt','maghreb','zaliv','jemen','persie','mughal','nusantara','afrika','sahel'].map(kraj=>['mesita',24,22,{kraj}]),['gurudvara',30,30],['gurudvara',12,12,{zlaty:true}],
  ...[['drevo','JPN',4,5,15,32],['drevo','JPN',4,3,9,14],['drevo','KOR',4,5,11,22],['drevo','JPN',4,13,8,17],['cihla','CHN',8,13,11,44],['cihla','CHN',4,7,27,63],['okapy','CHN',8,7,16,46],['okapy','VNM',6,7,4.6,15],['kamen','KOR',4,3,3.6,7.4],['kamen','KOR',8,5,2.6,5]]
    .map(([druh,stat,hran,patra,m,vez])=>['pagoda',m,m,{druh,stat,hran,patra,vez}]),
];
const postav=(stavitel,w,l,x={},detail=true)=>{
  const s={stavitel,nazev:'x',w,l,los:.4,los2:.3,h:6,pred:7,dolu:1,cely:true,hlavni:true,stat:'JPN',y:0,x:0,z:0,fx:0,fz:1,...x};
  return postavSvatyne(T,[{svatyne:s}],detail);
};
test('Každý model jde postavit celý, blízko podrobně a dál úsporně',()=>{
  for(const [stavitel,w,l,x] of vzorky) for(const los of [.05,.4,.95]) {
    const kde=`${stavitel} ${x?.kraj||x?.druh||''} ${w}×${l} ${los}`, blizko=postav(stavitel,w,l,{...x,los,los2:1-los}), daleko=postav(stavitel,w,l,{...x,los,los2:1-los},false);
    for(const q of [blizko,daleko]) {
      assert.ok(q && q.pozice.length>200,kde);
      assert.ok(q.pozice.every(Number.isFinite) && q.barvy.every(v=>v>=0 && v<=1) && q.vzor.every(Number.isFinite),kde+' neplatné číslo');
      let y1=-1e9, y0=1e9, ven=0;
      for(let i=0;i<q.pozice.length;i+=3) {
        assert.ok(Math.abs(Math.hypot(q.normaly[i],q.normaly[i+1],q.normaly[i+2])-1)<.02,kde+' normála');
        y1=Math.max(y1,q.pozice[i+1]); y0=Math.min(y0,q.pozice[i+1]);
        ven=Math.max(ven,Math.abs(q.pozice[i])-w/2,-q.pozice[i+2]-l/2);
      }
      assert.ok(y0>=-1.7 && y1>2.2 && y1<90,`${kde} výšky ${y0} ${y1}`);
      // Do stran a dozadu smí přečnívat jen okap, věnec minaretů nebo nároží.
      assert.ok(ven<2.2+.12*Math.max(w,l),`${kde} přečnívá o ${ven}`);
    }
    assert.ok(blizko.pozice.length/9<16000,kde+' trojúhelníků '+blizko.pozice.length/9);
    assert.ok(daleko.pozice.length<=blizko.pozice.length,kde+' dálka není úspornější');
  }
});

test('Pagoda dorůstá právě do výšky z mapy',()=>{
  for(const [,m,,x] of vzorky.filter(v=>v[0]==='pagoda')) { const q=postav('pagoda',m,m,x); let y=0; for(let i=1;i<q.pozice.length;i+=3) y=Math.max(y,q.pozice[i]); assert.ok(Math.abs(y-x.vez)<.04*x.vez,`${x.druh} ${x.patra} ${y} ${x.vez}`); }
});

test('Pagodu prozradí značka nebo štíhlý tvar uvnitř areálu, věžák ani obelisk ne',()=>{
  const zkus=(stat,p,b,d,x={})=>{ const s=stavba(p,b,d), o=obdelnik(p); let m2=0; for(let i=0,j=p.length-1;i<p.length;j=i++) m2+=p[j][0]*p[i][1]-p[i][0]*p[j][1]; return vezovaPagoda(s.d,s.b,{stat,lat:35,los:.5,m2:Math.abs(m2)/2,o,klid:()=>30,...x}); };
  const m=(vyska,zdroj='vyska')=>({vyska,zdroj});
  const hordzi=zkus('JPN',ctverec(0,0,15,16),{typ:'pagoda',levels:5},m(32));
  assert.deepEqual([hordzi.druh,hordzi.patra,hordzi.vez,hordzi.hran],['drevo',5,32,4]);
  assert.equal(zkus('JPN',ctverec(0,0,20,20),{typ:'monument',levels:5},m(50)).patra,5);
  assert.equal(zkus('CHN',ctverec(0,0,3.6,3.6),{typ:'monument'},m(38)),null,'pomník bez pater');
  // Výška 19 m je jen pět pater po 3,66 m. Skutečná pagoda je vyšší.
  const ueno=zkus('JPN',ctverec(0,0,10,10),{typ:'temple',vira:'buddhist'},m(19,'model'));
  assert.ok(ueno.patra===5 && ueno.vez>24);
  assert.equal(zkus('JPN',ctverec(0,0,10,10),{typ:'temple',vira:'buddhist'},m(19,'model'),{klid:()=>3}),null,'chrám v činžáku u ulice');
  const sian=zkus('CHN',mnoho(0,0,6.2,8),{typ:'attraction',levels:13},m(44));
  assert.deepEqual([sian.druh,sian.hran,sian.patra],['cihla',8,13]);
  assert.equal(zkus('CHN',mnoho(0,0,16,8),{typ:'pagoda',levels:13},m(59),{lat:30}).druh,'okapy');
  assert.equal(zkus('VNM',ctverec(0,0,12,12),{typ:'pagoda'},m(5,'odhad')),null,'nízká „pagoda“ ve Vietnamu je síň');
  assert.equal(zkus('THA',ctverec(0,0,12,12),{typ:'pagoda'},m(30)),null,'thajská pagoda je stúpa');
  assert.equal(zkus('VNM',mnoho(0,0,2.5,6),{},m(15),{clen:true}).hran,6);
  assert.equal(zkus('VNM',mnoho(0,0,2.5,6),{},m(15)),null);
  assert.equal(zkus('JPN',ctverec(0,0,21,21),{},m(55,'model'),{clen:true}).patra,5);
  assert.equal(zkus('JPN',ctverec(0,0,21,21),{},m(55,'model')),null,'věžák mimo areál');
  assert.equal(zkus('JPN',ctverec(0,0,30,12),{typ:'pagoda'},m(30)),null,'dlouhá budova');
});

test('Pagodu poskládanou z pater nahradí jeden model, ustupující mrakodrap ne',()=>{
  const patro=(i,w,od,h)=>stavba(ctverec(0,0,w,w),{rodic:'omt/1/2/3/4',spodek:od},{min:100+od,vyska:h,zdroj:'model'}).d;
  const dily=[]; for(let i=0;i<7;i++) { dily.push(patro(i,25-2*i,i*8.5,7)); if(i<6) dily.push(patro(i,26.2-2*i,i*8.5+7,1.5)); }
  const obsah=p=>Math.abs((p[2][0]-p[0][0])*(p[2][1]-p[0][1])), nastav={stat:'CHN',lat:34,los:.5,obdelnik,obsah}, q=pagodaZDilu(dily,nastav);
  assert.ok(q && q.volby.patra===7 && Math.abs(q.volby.vez-58)<.1,JSON.stringify(q?.volby));
  assert.equal(pagodaZDilu(dily,{...nastav,stat:'USA'}),null);
  const mrakodrap=[]; for(let i=0;i<9;i++) mrakodrap.push(patro(i,30-3*i,i*8,8));
  assert.equal(pagodaZDilu(mrakodrap,nastav),null);
  const stavby=dily.map((d,i)=>({d,b:{id:'9'+i,p:d.p,rodic:'omt/1/2/3/4',spodek:d.min-100||undefined}})), v=rozdel(stavby,'CHN',[108.96,34.2]);
  assert.equal(v.length,1); assert.equal(v[0].svatyne.stavitel,'pagoda');
});

test('Do areálu patří chodba a síň za zdí, dům z ulice ani řada krámků ne',()=>{
  const hlavni=()=>chram(ctverec(0,0,24,18)), chodba=ctverec(0,30,40,4), sin=ctverec(0,-32,16,11);
  let v=rozdel([hlavni(),stavba(chodba),stavba(sin)],'JPN');
  assert.deepEqual(slohy(v),['japonsko','japonsko','japonsko']);
  assert.ok(v[1].svatyne.chodba && v[1].svatyne.nazev==='Krytá chodba'); assert.ok(!v[2].svatyne.chodba);
  // Tatáž síň, ale dvanáct metrů od ní vede ulice pro auta: dům má vchod z ulice.
  v=rozdel([hlavni(),stavba(sin)],'JPN',undefined,[ulice([[-200,-42],[200,-42]])]); assert.deepEqual(slohy(v),['japonsko']);
  // Za ulicí už areál nepokračuje, i když je dům od ní daleko.
  v=rozdel([hlavni(),stavba(ctverec(0,-44,16,11))],'JPN',undefined,[ulice([[-200,-24],[200,-24]])]); assert.deepEqual(slohy(v),['japonsko']);
  // Pěšina nevadí.
  v=rozdel([hlavni(),stavba(ctverec(0,-44,16,11))],'JPN',undefined,[ulice([[-200,-24],[200,-24]],'path')]); assert.equal(slohy(v).length,2);
  // Krámek přilepený k chrámu má vchod z ulice, komora na stejném místě v klidném dvoře k chrámu patří.
  const vedle=()=>stavba(ctverec(17,0,8,9)); v=rozdel([hlavni(),vedle()],'JPN',undefined,[ulice([[26,-200],[26,200]])]); assert.deepEqual(slohy(v),['japonsko']);
  assert.equal(slohy(rozdel([hlavni(),vedle()],'JPN')).length,2);
  // Palácový okrsek sahá dál, silnice mezi stavbami ho ale také ukončí.
  const palac=()=>[stavba(ctverec(0,0,40,24),{typ:'palace'}),stavba(ctverec(0,-62,24,14))], pek=[116.39,39.91];
  assert.equal(slohy(rozdel(palac(),'CHN',pek)).length,2); assert.equal(slohy(rozdel(palac(),'CHN',pek,[ulice([[-200,-33.5],[200,-33.5]])])).length,1);
  // Krámky v řadě vedle sebe
  const radka=Array.from({length:7},(_,i)=>stavba(ctverec(-18+i*6.2,-30,6,10)));
  assert.deepEqual(slohy(rozdel([hlavni(),...radka],'JPN')),['japonsko']);
  // Domy s jiným účelem zůstanou domy.
  assert.deepEqual(slohy(rozdel([hlavni(),stavba(sin,{typ:'retail'}),stavba(chodba,{levels:6})],'JPN')),['japonsko']);
  // Ve Vietnamu stojí svatyně mezi domy, patří k ní jen přilehlá chodba.
  assert.deepEqual(slohy(rozdel([hlavni(),stavba(sin),stavba(ctverec(14.2,0,4,30))],'VNM',[105.8,21])),['vietnam','vietnam']);
  // Jinde na světě se nic nepřidává.
  assert.deepEqual(slohy(rozdel([hlavni(),stavba(sin)],'IND',[83,25.3])),[]);
});

test('Okruh bez napojení na ulice areál nerozdělí, skutečná ulice ano',()=>{
  const okruh=[[-32,70],[-32,-50],[32,-50],[32,70],[-32,70]], stavby=()=>[chram(ctverec(0,0,24,18)),stavba(ctverec(-24,0,11,42)),stavba(ctverec(-52,0,14,40))];
  assert.equal(slohy(rozdel(stavby(),'CHN',[108.96,34.2],[ulice(okruh)])).length,3);
  assert.equal(slohy(rozdel(stavby(),'CHN',[108.96,34.2],[ulice(okruh),ulice([[32,70],[90,70],[300,70]])])).length,1);
});

test('Areál má jeden sloh, společné barvy a jedinou hlavní síň',()=>{
  const v=rozdel([chram(ctverec(0,0,30,24)),stavba(ctverec(40,0,7,6),{typ:'shrine',vira:'shinto'}),stavba(ctverec(0,-36,18,12)),stavba(ctverec(0,34,20,14)),stavba(ctverec(-40,0,4,40))],'JPN');
  assert.deepEqual(slohy(v),['japonsko','sinto','japonsko','japonsko','japonsko'],'neoznačené síně se řídí velkým chrámem, ne malou svatyní');
  assert.equal(new Set(v.map(d=>d.svatyne.los)).size,1,'barva střech je společná');
  assert.equal(v.filter(d=>d.svatyne.clenem && !d.svatyne.clen).length,0,'hlavní je označený chrám');
  // Když mapa chrám uvádí jen u malé stavby, vede největší síň.
  const w=rozdel([chram(ctverec(0,0,9,9)),stavba(ctverec(0,-32,34,32)),stavba(ctverec(30,0,14,10))],'JPN');
  assert.deepEqual(w.map(d=>!!d.svatyne.clen),[false,false,true]);
});

test('Střecha na sloupech kolem nádvoří je otevřená chodba, široký přístřešek zůstane',()=>{
  const v=rozdel([chram(ctverec(0,0,24,18)),stavba(ctverec(0,14,44,5),{typ:'roof'},{podchod:true}),stavba(ctverec(30,0,20,16),{typ:'roof'},{podchod:true})],'JPN');
  assert.ok(v[1].svatyne.otevrena && v[1].svatyne.nazev==='Krytá chodba'); assert.equal(v[2].svatyne,undefined);
  osadSvatyne(v,[135.7,35],{teren:()=>10,strecha:()=>-1e9,uCesty:()=>false});
  assert.ok(v[1].min-10>1.9,'pod střechou se dá projít');
  assert.ok(v[0].min<10,'síň stojí na zemi');
});

test('Hrady a paláce poskládané po patrech dostanou jeden model',()=>{
  const dil=(w,l,od,h,b)=>stavba(ctverec(0,0,w,l),{rodic:'tensu/7',spodek:od||undefined,...b},{min:50+od,vyska:h,zdroj:'model'});
  const v=rozdel([dil(28,25,0,14,{typ:'pedestal'}),dil(26,23,14,6,{typ:'mixed_use'}),dil(27,24,20,1,{typ:'roof'}),dil(20,17,21,6,{typ:'mixed_use'}),dil(21,18,27,2,{typ:'roof'})],'JPN');
  assert.equal(v.length,1); const s=v[0].svatyne;
  assert.equal(s.stavitel,'tensu'); assert.equal(s.nula,50); assert.deepEqual(s.patra.map(p=>[p.od,p.do]),[[14,20],[21,27]]); assert.ok(s.patra[1].k<.85);
  // Korejský trůnní sál: podstavec, tělo a několik střech nad sebou
  const sal=[[36,27,0,3],[31,22,3,3],[36,27,6,1],[30,20,7,4],[37,29,11,12]].map(([w,l,od,h])=>stavba(ctverec(0,0,w,l),{typ:'palace',rodic:'omt/5/6/7/8',spodek:od||undefined},{min:35+od,vyska:h,zdroj:'model'}));
  const k=rozdel(sal,'KOR',[126.98,37.58]); assert.equal(k.length,1); assert.ok(k[0].svatyne.dvojita && k[0].svatyne.palac && Math.abs(k[0].svatyne.znama-23)<.01);
  // Bílá věž na hradbách
  assert.equal(rozdel([stavba(ctverec(0,0,12,10),{hrad:'hrad'})],'JPN')[0].svatyne.stavitel,'jagura');
  assert.equal(rozdel([stavba(ctverec(0,0,12,10),{hrad:'hrad'})],'CZE')[0].svatyne,undefined);
});

test('Brána je průchozí a podezdívka palácové brány nemá okna',()=>{
  const v=rozdel([stavba(ctverec(0,0,40,24),{typ:'palace'}),stavba(ctverec(0,40,30,12),{typ:'gate'},{podchod:true,pruchod:{},min:13,vyska:6}),stavba(ctverec(0,80,120,40),{omitka:0xb22222},{vyska:17,zdroj:'model',podchod:true,pruchod:{}}),stavba(ctverec(-45,40,20,20),{omitka:0xb22222},{vyska:17,zdroj:'ghsl',podchod:true,pruchod:{}})],'CHN',[116.39,39.91]);
  assert.ok(v[1].svatyne.brana && v[1].svatyne.volna); assert.equal(v[1].svatyne.nazev,'Brána');
  assert.equal(v.find(d=>d.x1-d.x0===120).zed,zed.hradba);
  assert.notEqual(v.find(d=>d.x1-d.x0===20)?.zed,zed.hradba,'výška z odhadu na podezdívku nestačí');
});

test('Věž nad branou jihoindického chrámu se pozná podle výšky, činžák vedle ne',()=>{
  const hlavni=chram(ctverec(0,0,40,60),'hindu'), vez=stavba(ctverec(0,60,28,18),{},{vyska:44,zdroj:'vyska'}), dum=stavba(ctverec(60,0,12,12),{},{vyska:40,zdroj:'podobne'}), blok=stavba(ctverec(-80,0,60,40),{},{vyska:40,zdroj:'vyska'}), deska=stavba(ctverec(0,-70,48,12),{},{vyska:40,zdroj:'vyska'});
  const v=rozdel([hlavni,vez,dum,blok,deska],'IND',[78.12,9.92]), najdi=q=>v.find(d=>d.p===q.d.p);
  assert.equal(najdi(vez).svatyne.stavitel,'gopura'); assert.ok(najdi(vez).svatyne.smer[1]>.9,'dívá se od chrámu ven');
  assert.equal(najdi(dum).svatyne,undefined); assert.equal(najdi(dum).vyska,5,'soused výšku jen převzal od věže'); assert.equal(najdi(blok).svatyne,undefined); assert.equal(najdi(deska).svatyne,undefined,'dlouhý panelák není věž'); assert.equal(najdi(blok).vyska,40);
});

test('Členitý půdorys se rozloží na síně a nádvoří zůstane volné',()=>{
  const L=[[0,0],[40,0],[40,12],[12,12],[12,36],[0,36]], r=rozloz(L);
  assert.ok(r.dily.length>=2 && r.podil>.93); assert.ok(r.dily.every(d=>Math.min(d.a,d.c)>9));
  const dvur=rozloz(ctverec(0,0,50,40),[ctverec(0,0,34,24)],16);
  assert.ok(dvur.dily.length===4 && dvur.dily.every(d=>Math.hypot(d.x,d.z)>10));
  // Chrám z jediného dílu je pro mapu také rodina, přesto dostane model. Skutečně složený ne.
  const b={typ:'temple',vira:'buddhist',rodicTyp:'temple'}, sam=stavba(ctverec(0,0,16,12),b); sam.b.rodic='omt/'+sam.b.id;
  assert.equal(slohy(rozdel([sam],'THA',[100.5,13.7])).length,1);
  const a=stavba(ctverec(0,0,16,12),{...b,rodic:'omt/8/8/8/8'}), c=stavba(ctverec(0,0,8,6),{...b,rodic:'omt/8/8/8/8'});
  assert.equal(slohy(rozdel([a,c],'THA',[100.5,13.7])).length,0);
});

test('Průčelí se dívá do volna, podlaha leží nad svahem a mihráb míří k Mekce',()=>{
  const teren=(x,z)=>20+.1*x, zadna=()=>-1e9, usad=(q,okoli={},stat='CHN',bod=[116.4,39.9])=>{ const v=rozdel([q],stat,bod); osadSvatyne(v,bod,{teren,strecha:zadna,uCesty:()=>false,...okoli}); return v[0]; };
  const d=usad(chram(ctverec(0,0,24,14))), s=d.svatyne;
  assert.ok(Math.abs(s.y-21.24)<.01 && s.y-s.dolu<18.8,'základ sahá pod nejnižší roh'); assert.deepEqual([s.fx,s.fz].map(v=>Math.round(v)+0),[0,1]);
  assert.ok(Math.abs(d.y-(s.y+d.vyska))<1e-9 && d.min<18.9);
  // Jižní strana je zastavěná: vchod se otočí na druhou stranu.
  const o=usad(chram(ctverec(0,0,24,14)),{strecha:(x,z)=>z>7.5 ? 40 : -1e9}); assert.equal(Math.round(o.svatyne.fz),-1);
  // Do uličky v čínské čtvrti
  const u=usad(chram(ctverec(0,0,12,12),'taoist'),{uCesty:(x)=>x>10},'TWN',[121.5,25]); assert.equal(Math.round(u.svatyne.fx),1);
  const [ex,ez]=kMekce([29,41]); assert.ok(ex>.3 && ez>.7,'z Istanbulu na jihovýchod'); const [jx,jz]=kMekce([106.8,-6.1]); assert.ok(jx<-.85 && jz<0,'z Jakarty na severozápad');
});

test('Karta řekne, co je z mapy a co odhad',()=>{
  for(const [stavitel,,,x] of vzorky) assert.ok(oSvatyni({stavitel,...x}).length>30,stavitel);
  // Čínská mešita má střechu jako chrám, ale nepálí se před ní vonné tyčinky.
  const mesita=podoba({vira:'muslim',typ:'mosque',stat:'CHN',bod:[108.94,34.26],los:.5,m2:500}); assert.equal(mesita.stavitel,'cina');
  assert.match(oSvatyni(mesita),/muslimové.*Číně/); assert.doesNotMatch(oSvatyni(mesita),/tyčinky/); assert.match(oSvatyni({stavitel:'cina'}),/tyčinky/);
  const bodu=x=>postav('cina',24,14,x).pozice.length; assert.ok(bodu({modlitebna:true})<bodu({}),'bez nádoby na vonné tyčinky');
  assert.equal(podoba({vira:'caodaism',typ:'temple',stat:'VNM',bod:[106.1,11.3],los:.5,m2:500}).nazev,'Kaodaistický chrám');
  assert.equal(podoba({vira:'tenrikyo',typ:'temple',stat:'JPN',bod:[135.8,34.6],los:.5,m2:500}).nazev,'Chrám tenrikjó');
  assert.match(oSvatyni({stavitel:'pagoda'}),/lichý/); assert.match(puvodSvatyne({clen:true}),/odhadla hra podle cest/); assert.doesNotMatch(puvodSvatyne({palac:true}),/víru/);
});
