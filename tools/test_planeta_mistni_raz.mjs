import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mistniRaz, zemeRazu, druhDomu, bezOmitky, barvyVyplne, podilObchodu, uniformyRazu } from '../assets/planeta/mistni-raz.js';
import { napisyMista, jazyky, podSebe, atlasNapisu } from '../assets/planeta/napisy.js';
import { vystrojStrechy } from '../assets/planeta/vybaveni-strech.js';
import { typ } from '../assets/planeta/ctvrt.js';

test('Každá země z tabulky má úplné a rozumné hodnoty',()=>{
  assert.ok(zemeRazu.length>150);
  for(const stat of zemeRazu) {
    const r=mistniRaz(stat,'zapad',{leto:29,srazky:900},[0,0]);
    for(const k of ['ac','mriz','mrizV','spina','cedule','svisle','nadrz','talir','draty','prach','vystup','zelezo']) assert.ok(r[k]>=0 && r[k]<=1,stat+' '+k+' '+r[k]);
    assert.ok(r.mrizV<=r.mriz && r.obchod>=.4 && r.obchod<=3.2,stat);
    assert.match(r.druh,/^[cmbnosd]$/);
    const u=uniformyRazu(r);
    assert.equal([...u.okna,...u.obchody].filter(Number.isFinite).length,8);
    if(r.neomitka) assert.ok(Object.values(r.neomitka).some(d=>barvyVyplne[d]),stat);
  }
  // Klimatizace na domech chybí tam, kde nebývá horko, i když ji země jinak má.
  assert.equal(mistniRaz('CHN','vychod',{leto:15,srazky:400}).ac,0);
  assert.ok(mistniRaz('CHN','vychod',{leto:28,srazky:1200}).ac>.4);
  assert.ok(mistniRaz('EGY','suche',{leto:29,srazky:20}).prach>.95 && mistniRaz('IND','monzun',{leto:30,srazky:2200}).prach===0);
  // Dřevěné nádrže má New York, ne Los Angeles.
  assert.ok(mistniRaz('USA','zapad',null,[-73.99,40.73]).vez>.1 && mistniRaz('USA','zapad',null,[-118.3,34]).vez===0);
  assert.ok(podilObchodu(.22,mistniRaz('VNM','monzun'))>2*podilObchodu(.22,mistniRaz('CZE','stred')));
  assert.ok(podilObchodu(.8,{obchod:3})<=.93);
});

test('Nápisy jsou v jazyce země a v každém jazyce je jich šestnáct',()=>{
  assert.ok(jazyky.length>60);
  for(const stat of zemeRazu) {
    const s=napisyMista(stat);
    assert.equal(s.length,16,stat);
    assert.ok(s.every(v=>v && v.trim()===v && v.length<=26),stat+' '+s.join());
    assert.ok(new Set(s).size>=14,stat+' '+s.join());
  }
  const anglicke=napisyMista('XXX').join();
  for(const stat of ['JPN','CHN','KOR','THA','VNM','IND','BGD','NPL','IRN','EGY','MAR','ETH','GRC','RUS','ISR','GEO','ARM','MEX','BRA','CZE','POL','FRA','DEU','TUR','IDN','KEN','SEN'])
    assert.notEqual(napisyMista(stat).join(),anglicke,stat);
  const pismo={ml:/[\u0d00-\u0d7f]/,ta:/[\u0b80-\u0bff]/,kn:/[\u0c80-\u0cff]/,te:/[\u0c00-\u0c7f]/,gu:/[\u0a80-\u0aff]/,pa:/[\u0a00-\u0a7f]/,bn:/[\u0980-\u09ff]/,hi:/[\u0900-\u097f]/,
    ja:/[\u3040-\u30ff\u4e00-\u9fff]/,ko:/[\uac00-\ud7af]/,th:/[\u0e00-\u0e7f]/,ar:/[\u0600-\u06ff]/,el:/[\u0370-\u03ff]/,ru:/[\u0400-\u04ff]/,am:/[\u1200-\u137f]/};
  for(const [stat,bod,druh] of [['IND',[76.27,9.97],'ml'],['IND',[80.27,13.08],'ta'],['IND',[76.96,11.01],'ta'],['IND',[77.59,12.97],'kn'],['IND',[78.48,17.38],'te'],
    ['IND',[72.58,23.03],'gu'],['IND',[88.36,22.57],'bn'],['IND',[74.87,31.63],'pa'],['IND',[77.23,28.65],'hi'],['IND',[72.83,18.95],'hi'],['JPN',[139.7,35.7],'ja'],['KOR',[127,37.5],'ko'],
    ['THA',[100.5,13.7],'th'],['EGY',[31.2,30],'ar'],['GRC',[23.7,38],'el'],['RUS',[37.6,55.7],'ru'],['ETH',[38.7,9],'am'],['LKA',[80,9.67],'ta']]) {
    const s=napisyMista(stat,bod);
    assert.ok(s.filter(v=>pismo[druh].test(v)).length>=7,stat+' '+druh+' '+s.join());
    for(const [k,r] of Object.entries(pismo)) if(k!==druh && !(druh==='ja')) assert.equal(s.filter(v=>r.test(v)).length,0,stat+' '+k);
  }
  const kraj=(stat,bod)=>napisyMista(stat,bod).join();
  assert.equal(kraj('CHE',[6.14,46.2]),napisyMista('FRA').join());
  assert.notEqual(kraj('CHE',[8.54,47.37]),kraj('CHE',[6.14,46.2]));
  assert.notEqual(kraj('CHE',[8.95,46.0]),kraj('CHE',[8.54,47.37]));
  assert.notEqual(kraj('BEL',[4.4,51.22]),kraj('BEL',[5.57,50.63]));
  assert.notEqual(kraj('CAN',[-73.57,45.5]),kraj('CAN',[-79.38,43.65]));
  assert.ok(podSebe('薬局') && podSebe('약국') && !podSebe('SWEETS') && !podSebe('मिठाई'));
  // Bez plátna (v testu) vznikne prázdný atlas, hra kvůli nápisům nespadne.
  const {body,delky}=atlasNapisu('JPN',[139,35],null);
  assert.equal(body.length,1024*1024); assert.equal(delky.length,32);
});

test('Průčelí a holé zdivo podle kraje',()=>{
  const losy=Array.from({length:200},(_,i)=>(i+.5)/200), podil=(p,c,m2,v,t)=>losy.filter(l=>druhDomu(typ,p,c,m2,v,l)===t).length/200;
  for(const region of ['suche','monzun','tropy','atlantik','vychod','kolonie','vysocina']) for(const stat of ['JPN','CHN','KOR','TWN','MLI','EGY','IND','MEX','BOL'])
    for(const c of [undefined,{stred:true},{husta:true,male:true}]) for(const v of [3,7,12,25]) for(const l of [0,.5,.999])
      assert.ok(Number.isInteger(druhDomu(typ,{region,stat},c,120,v,l)),region+stat+v);
  // Hliněný je Sahel, ne Káhira. Panelák není každý vysoký dům v Japonsku.
  assert.ok(podil({region:'suche',stat:'MLI'},{},90,4,typ.hlineny)>.9);
  assert.ok(podil({region:'suche',stat:'EGY'},{},90,12,typ.hlineny)<.15);
  assert.ok(podil({region:'vychod',stat:'JPN'},{},300,20,typ.bytovy)<.5);

  const raz=mistniRaz('EGY','suche',{leto:29,srazky:20},[31.2,30]), b={}, holych=(c,arch=typ.prosty,o={})=>losy.filter(l=>bezOmitky(typ,raz,{...b,...o},arch,c,12,l)).length;
  assert.ok(holych({})>40,'v Káhiře je holé zdivo běžné: '+holych({}));
  assert.ok(holych({stred:true})<holych({})*.35);
  for(const arch of [typ.sklo,typ.chram,typ.hala]) assert.equal(holych({},arch),0);
  assert.equal(bezOmitky(typ,mistniRaz('CHE','stred',{leto:18,srazky:1100},[8.5,47.4]),b,typ.omitka,{},9,.0001),undefined);
});

test('Nádrže, talíře a výlezy stojí na střeše a rozpočet dostanou nejbližší domy',()=>{
  const dum=(x,z,a=14,vyska=9)=>({x0:x-a/2,x1:x+a/2,z0:z-a/2,z1:z+a/2,y:vyska,min:0,vyska,arch:typ.prosty,styl:.4,p:[[x-a/2,z-a/2],[x+a/2,z-a/2],[x+a/2,z+a/2],[x-a/2,z+a/2]]});
  const vse=domy=>(x,z)=>{ const d=domy.find(d=>x>=d.x0 && x<=d.x1 && z>=d.z0 && z<=d.z1); return d ? d.y : -Infinity; };
  const profil={stat:'EGY',raz:mistniRaz('EGY','suche',{leto:29,srazky:20},[31.2,30])}, domy=[];
  for(let i=0;i<56;i++) for(let j=0;j<56;j++) domy.push(dum((i-28)*32+9,(j-28)*32+9));
  const mrizka=new Map(domy.map(d=>[Math.floor(d.x0/32)+','+Math.floor(d.z0/32),d])), strecha=(x,z)=>{ const d=mrizka.get(Math.floor(x/32)+','+Math.floor(z/32)); return d && x>=d.x0 && x<=d.x1 && z>=d.z0 && z<=d.z1 ? d.y : -Infinity; };
  const meta={nadrze:7}, promichane=domy.slice().sort((a,b)=>(a.x0*7919+a.z0*104729)%1009-(b.x0*7919+b.z0*104729)%1009);
  vystrojStrechy(promichane,profil,strecha,meta,30);
  assert.equal(meta.nadrze,7,'počet vodních nádrží z mapy se nesmí přepsat');
  assert.ok(meta.nadrzeStrech>300 && meta.talire>300 && meta.vylezy>100,JSON.stringify(meta));
  let kusu=0;
  for(const d of domy) for(const o of d.nastavby || []) {
    kusu++;
    assert.ok(o.vrch>=d.y && o.vrch<d.y+6,o.druh+' '+o.vrch);
    assert.ok(o.x>=d.x0 && o.x<=d.x1 && o.z>=d.z0 && o.z<=d.z1,o.druh);
  }
  assert.ok(kusu<=5700);
  const vybaveno=(od,do_)=>{ const v=domy.filter(d=>{ const r=Math.hypot(d.x0+7,d.z0+7); return r>=od && r<do_; }); return v.filter(d=>d.nastavby?.length).length/v.length; };
  assert.ok(vybaveno(0,250)>.75,'u hráče '+vybaveno(0,250));
  assert.ok(kusu>=5600,'rozpočet se má vyčerpat: '+kusu);
  assert.ok(vybaveno(0,250)>vybaveno(800,1200)+.3,vybaveno(0,250)+' '+vybaveno(800,1200));
  const prazdny=dum(0,0); vystrojStrechy([prazdny],{stat:'NOR',raz:{nadrz:0,talir:0}},vse([prazdny]),{},60);
  assert.equal(prazdny.nastavby,undefined);
});
