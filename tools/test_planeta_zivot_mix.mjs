import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { modelZivota } from '../assets/planeta/zivot-modely.js';
import { stupnice } from '../assets/planeta/kabina.js';
import { postavCloveka } from '../assets/planeta/zivot-lide.js';
import { flotila } from '../assets/planeta/zivot-flotila.js';
import { vozy, vlastnostiVozu, vyberVozu, puvodVozu } from '../assets/planeta/zivot-vozy.js';
import { spolecnost, uVyloh, doprovod } from '../assets/planeta/zivot-setkani.js';
import { parkovani } from '../assets/planeta/zivot-parkovani.js';
import { navrhStani } from '../assets/planeta/zivot-stani.js';
import { vystup } from '../assets/planeta/zivot-linky.js';
import { meze } from '../assets/planeta/prostor.js';
import { rozdeleni } from './mereni_planeta_zivot.mjs';

const size=65;
const dum=(a,b,c,d)=>{
  const p=[[a,b],[c,b],[c,d],[a,d]];
  return {p,...meze(p),y:11,vyska:8};
};
const mesto=(trasy=[])=>({origin:[14,50],size,step:8,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
  oblast:{stat:'CZE',pas:'mirne',vlevo:false},populace:new Float32Array(32*32).fill(14300),trasy,
  domy:[dum(-40,11,-14,22),dum(-11,11,12,22),dum(15,11,39,22)]});
const hrac={x:0,y:3,z:0,smer:1,leti:true};
const silnice={p:[[-113,0],[113,0]],w:7.5,id:1,trida:'secondary'};
const cesta=(p,w,plaz)=>({p,w,plaz,delka:Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])});

test('Věková pásma i pohon se ve velkém vzorku blíží příslušným dostupným podílům za stát',()=>{
  assert.equal(Object.keys(flotila).length,31);
  assert.equal(flotila.CZE[0][3],null);
  for(const [stat,[vek,nafta,elektro]] of Object.entries(flotila)) {
    const {osobni,n}=rozdeleni(stat,'mirne',20000);
    const blizko=(p,pocet)=>assert.ok(Math.abs(p/10000-pocet/n)<.003,stat+' '+p+' '+pocet);
    for(const [i,p] of (vek||[]).entries()) if(p!=null) blizko(p,osobni.skupiny.slice(0,i+1).reduce((a,b)=>a+b));
    if(nafta!=null) blizko(nafta,osobni.motory.nafta);
    blizko(elektro,osobni.motory.elektro);
    assert.match(puvodVozu({stat}),/2024/);
  }
  assert.doesNotMatch(puvodVozu({odhadJizdy:'CZE'}),/Eurostat/);
  assert.equal(rozdeleni('KEN','savana').podklady.rok,null);
  assert.equal(rozdeleni('GRC','more').podklady.nafta,false);
  assert.deepEqual(vlastnostiVozu({stat:'FRA'},.482),vlastnostiVozu({stat:'FRA'},.482));
});

test('Ulice ovlivňuje mix aut, starší vůz nemá novou karoserii a neobsadí příliš krátké místo',()=>{
  const slozeni=(s,p)=>rozdeleni(s,p,9000).osobni.druhy;
  assert.ok(slozeni('JPN','mirne').mikro>4*slozeni('USA','mirne').mikro);
  assert.ok(slozeni('KEN','savana').minibus>2*slozeni('CZE','mirne').minibus);
  assert.ok(slozeni('USA','mirne').pickup>slozeni('FRA','mirne').pickup);
  const druhy=new Set();
  for(let i=0;i<6000;i++) {
    const znak=(i+.5)/6000;
    const {stari,motor}=vlastnostiVozu({stat:'CZE'},znak);
    assert.ok(stari>=0 && stari<34 && (motor!=='elektro'||stari<10));
    for(const stoji of [true,false]) {
      const typ=vyberVozu({stat:'CZE'},8,.67,znak*23.87%1,stoji,stari,motor);
      if(stoji) assert.ok(vozy[typ][0]<4.8);
      if(typ==='klasik') assert.ok(stari>=20);
      if(typ==='fastback') assert.ok(stari<=9);
      druhy.add(typ);
    }
  }
  assert.equal(druhy.size,Object.keys(vozy).length);
});

test('Vykreslené auto i po vystoupení předá stejné rozměry, stáří a pohon. Ukazatel čte skutečný převod a otáčky',()=>{
  const d=mesto([silnice]);
  d.stani=Array.from({length:11},(_,i)=>({x:i*3-18,z:-9,dx:0,dz:1}));
  const s=new T.Group(),hra=zivot(T,s,d,'online',false);
  hra.krok(1,hrac,9);
  const auta=hra.auta.okoli(hrac,160);
  assert.ok(auta.length>5);
  for(const v of auta) {
    assert.ok(v.hmotnost>725 && v.hmotnost<2600);
    assert.ok(v.rozvor>2.27 && v.rozvor<3.27 && v.polomerKola>.26);
    assert.ok(v.stari>=0 && v.stari<34 && ['elektro','nafta','benzin'].includes(v.motor));
  }
  const prvni=auta[0];
  const puvod={...prvni};
  assert.ok(hra.auta.prevez(prvni));
  const q={x:1,y:3,z:31,smer:1};
  assert.ok(hra.auta.zaparkuj(prvni,q));
  hra.krok(2,q,9);
  const [v]=hra.auta.okoli(q,1);
  for(const k of ['id','druh','barva','hmotnost','stari','motor','rozvor','polomerKola']) assert.equal(v[k],puvod[k]);
  assert.deepEqual(stupnice(v,{otacky:1352,stupen:'R',motor:'nafta'},-5),{otacky:1350,stupen:'R',rychlost:18,max:5000});
  assert.equal(stupnice({motor:'elektro'},{stupen:'D'},0).max,12000);
  hra.zrus();
});

test('Úzké parkoviště u silnice má kolmou či podélnou řadu. Izolovaná plocha takovou řadu nedostane',()=>{
  const trasa={...silnice,w:4.3};
  for(const w of [2.91,5.63]) {
    const plocha=dum(-19,2.55,20,2.55+w);
    const stani=navrhStani([plocha],[trasa]);
    assert.ok(stani.length>=(w>5 ? 13:5));
    assert.deepEqual(navrhStani([plocha],[]),[]);
    for(const s of stani) {
      assert.equal(Math.abs(s.dx),w>5?0:1);
      assert.ok(s.z>2.55 && s.z<2.55+w);
    }
  }
});

test('Souběžná samostatná pěší osa nezruší řadu aut. Kolmá pěší cesta zůstává volná',()=>{
  const sil={...silnice,zebry:{1:[113]},parkovani:[1,-1]};
  const data=mesto([sil,{trida:'path',p:[[-118,-5.75],[118,-5.75]],w:1.65},
    {trida:'path',p:[[-24,-10],[-24,0]],w:1.65}]);
  const lide=[{typ:'kolo'}],trasa={s:[0,226],delka:226};
  parkovani(data,()=>3,()=>-Infinity,false,()=>1)(sil,trasa,lide);
  assert.ok(lide.length>8);
  assert.equal(trasa.prujezd,5.34);
  assert.ok(lide.slice(1).every(o=>o.stoji && o.z<0 && Math.abs(o.z)<3 &&
    Math.abs(o.x)>6.4 && Math.abs(o.x+24)>3.92));
});

test('Rodina při průchodu městem neztrácí kontakt. V noci ani na vozovce nezůstane dítě samo',()=>{
  const data=mesto(Array.from({length:5},(_,i)=>({trida:'path',podtrida:'pedestrian',w:6.4,id:i+1,p:[[-125,-40+i*9],[125,-40+i*9]]})));
  const scena=new T.Group(), hra=zivot(T,scena,data,'online',false), matice=new T.Matrix4();
  let setkani=0;
  for(let j=0;j<90;j++) {
    hra.krok(j/20,hrac,14);
    const deti=[],dospeli=[];
    for(const m of scena.children) {
      if(!['dite','cesta','vylet','nakup'].includes(m.name)) continue;
      for(let i=0;i<m.count;i++) {
        m.getMatrixAt(i,matice);
        const [x,,z]=matice.elements.slice(12);
        (m.name==='dite'?deti:dospeli).push({x,z});
      }
    }
    for(const d of deti) {
      assert.ok(dospeli.some(o=>Math.hypot(d.x-o.x,d.z-o.z)<1.32));
      setkani++;
    }
  }
  assert.ok(setkani>80);
  hra.krok(6,hrac,23);
  assert.equal(scena.getObjectByName('dite').count,0);
  hra.zrus();
  const o={typ:'cesta',trasa:{silnice:true,w:7.5,p:[[0,0],[16,0]],s:[0,16]},rychlost:1.2};
  for(let i=0;i<100 && !o.vyprava;i++) {o.barva=i/100;o.vyprava=spolecnost(o);}
  Object.assign(o,{x:6,z:4.25,dx:1,dz:0,pruh:4.25,strana:1,usek:1,krok:1,ujeto:3,tempo:1});
  const vysledek=[];
  doprovod(o,hrac,1,()=>3,()=>-Infinity,()=>true,vysledek);
  assert.ok(vysledek.length && vysledek.every(a=>a.z>3.97 && a.z<5.19));
  const blokace=[];
  doprovod(o,hrac,2,()=>3,()=>10,()=>true,blokace);
  assert.deepEqual(blokace,[]);
});

test('Výloha navazuje na pěší prostor před domem, ne na koleje, vozovku nebo vnitřek domu',()=>{
  const domy=Array.from({length:12},(_,i)=>{
    const x=-86+i*14;
    return {...dum(x,3,x+11,14),obchody:[{x:x+5,z:6,typ:'obchod'}],vchody:[{i:0,s:5,typ:'main'}]};
  });
  const zakaznik=(trida,w)=>uVyloh({...mesto(),domy,trasy:[{trida,w,p:[[-120,0],[120,0]],koleje:trida==='rail'}]},
    cesta,()=>-Infinity,()=>3,()=>1);
  const skupiny=zakaznik('path',1.8);
  assert.ok(skupiny.length>=6);
  assert.ok(skupiny.some(s=>s.lide[0].rychlost>0));
  for(const {lide:[o]} of skupiny) assert.ok(o.trasa.p.every(([,z])=>z<3.1));
  assert.equal(zakaznik('secondary',6).length,0);
  assert.equal(zakaznik('rail',6).length,0);
});

test('Cestující vystoupí zadními dveřmi, překročí práh a pokračuje po chodníku, i při jízdě vlevo',()=>{
  for(const s of [-1,1]) {
    const p={x:0,z:s*4.62},bus={x:-2.51,z:s*1.72,dx:1,dz:0,nastupiste:p};
    const o={typ:'cesta',vystup:{spoj:bus,oznacnik:p},barva:.45,velikost:.97};
    const dalsi=(t,chodnik)=>{
      Object.assign(bus,{stani:t,posledni:t});
      return vystup(o,t,s<0,()=>3,()=>-Infinity,()=>chodnik,cesta);
    };
    assert.equal(dalsi(.38,.17),false);
    assert.equal(dalsi(1,.048),false);
    assert.equal(dalsi(1,.17),true);
    assert.ok(o.schudek>.35 && Math.abs(o.x+3.259)<.01 && o.dz*s>.99);
    for(let i=21;i<70 && o.vystup;i++) assert.ok(dalsi(i/20,.17));
    assert.ok(o.rychlost>1 && !o.vystup);
    assert.equal(o.schudek,0);
    assert.ok(Math.abs(o.z-p.z)<.001 && o.trasa.p[1][0]<-10);
  }
});

test('Dětský model má vlastní proporce, oděv, batoh a prsty. Kufr se pohybuje po zemi nezávisle na chůzi',()=>{
  for(const typ of ['dite','cestujici']) {
    const m=modelZivota(T,typ,2,{value:0},{value:0});
    const {kloub,vzhledZ,gestoZ,povrchZ}=m.geometry.attributes;
    const o={typ,krok:1,barva:.234};
    let prsty=0;
    for(let i=0;i<kloub.count;i++) if(Math.abs(kloub.getW(i))===19) prsty++;
    assert.ok(prsty>190);
    const h=postavCloveka(m,0,o,.125,12,{},18,()=>0);
    if(typ==='dite') {
      assert.ok(vzhledZ.getW(0)>=1);
      assert.ok(!povrchZ.array.some(n=>[44,48,49].includes(n)));
    } else assert.ok(Math.abs(h+gestoZ.getW(0))<.0001);
    m.dispose();m.geometry.dispose();m.material.dispose();m.customDepthMaterial.dispose();
  }
});

test('Lidé a auta mimo záběr se nekreslí, v záběru zůstanou všichni a po otočení se vrátí',()=>{
  const d=mesto([silnice]);
  d.stani=Array.from({length:60},(_,i)=>({x:i*5-150,z:-12,dx:0,dz:1}));
  const scena=new T.Group(), hra=zivot(T,scena,d,'online',false), p={...hrac,x:0,z:0,y:1.7};
  const kamera=new T.PerspectiveCamera(60,16/9,.1,900);
  kamera.position.set(0,1.7,0);
  // Kreslená auta podle strany, na které stojí.
  const kresli=(t,smer)=>{
    if(smer) kamera.lookAt(smer*100,1.7,0);
    hra.krok(t,p,9,undefined,false,smer ? kamera : null);
    const x=[], q=new T.Matrix4();
    for(const m of scena.children) if(m.isInstancedMesh && m.name==='stani') for(let i=0;i<m.count;i++) { m.getMatrixAt(i,q); x.push(Math.round(q.elements[12])); }
    return x.sort((a,b)=>a-b);
  };
  const vsude=kresli(1,0), vpravo=kresli(1.02,1), vlevo=kresli(1.04,-1);
  assert.ok(vsude.some(x=>x>80) && vsude.some(x=>x<-80));
  assert.deepEqual(vpravo.filter(x=>x>30),vsude.filter(x=>x>30),'v záběru nikdo nechybí');
  assert.ok(vpravo.every(x=>x>-66),'daleko za zády se nic nekreslí');
  assert.deepEqual(vpravo.filter(x=>Math.abs(x)<45),vsude.filter(x=>Math.abs(x)<45),'nablízku zůstanou všichni');
  assert.deepEqual(vlevo.filter(x=>x<-30),vsude.filter(x=>x<-30),'po otočení se vrátí');
  assert.deepEqual(kresli(1.06,0),vsude);
  hra.zrus();
});

test('Kdo je daleko za dohledem, spí jen do chvíle, kdy se k němu hráč přiblíží',()=>{
  const d=mesto([silnice]);
  d.stani=Array.from({length:80},(_,i)=>({x:i*10-400,z:-12,dx:0,dz:1}));
  const scena=new T.Group(), hra=zivot(T,scena,d,'online',false), cerstva=zivot(T,new T.Group(),d,'online',false);
  // Pochod po jednom metru, potom skok. Nová hra na stejném místě musí vidět totéž.
  let t=1;
  const p={...hrac,x:-300,z:0};
  for(;p.x<-180;p.x++) hra.krok(t+=.05,p,9);
  const stani=(h,q)=>h.auta.okoli(q,170).filter(o=>o.stoji).map(o=>o.x).sort((a,b)=>a-b);
  cerstva.krok(t,p,9);
  assert.ok(stani(hra,p).length>8);
  assert.deepEqual(stani(hra,p),stani(cerstva,p));
  p.x=260; hra.krok(t+=.05,p,9); cerstva.krok(t,p,9);
  assert.ok(stani(hra,p).length>8);
  assert.deepEqual(stani(hra,p),stani(cerstva,p));
  hra.zrus(); cerstva.zrus();
});

test('Změna úrovně detailu zachová rozměry, správné osy, převzetí auta a společný limit',()=>{
  for(const druh of Object.keys(vozy)) {
    const [delka,sirka,H,r,rozvor]=vozy[druh];
    const m=modelZivota(T,'auto',1,{value:0},{value:0},false,druh,.5,'CZE',true);
    const {position,kloub}=m.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    m.geometry.computeBoundingBox();
    const velikost=m.geometry.boundingBox.getSize(new T.Vector3());
    assert.ok(Math.abs(velikost.x-sirka)<.36 && Math.abs(velikost.z-delka)<.28 && Math.abs(velikost.y-H)<.15);
    const osy={};
    for(let i=0;i<kloub.count;i++) if([6,19].includes(kloub.getW(i))) {
      assert.ok(Math.abs(kloub.getY(i)-r)<.001);
      osy[kloub.getW(i)]=kloub.getZ(i);
    }
    assert.ok(Math.abs(osy[6]-osy[19]-rozvor)<.001);
    m.dispose();m.geometry.dispose();m.material.dispose();m.customDepthMaterial.dispose();
  }
  for(const uspora of [true,false]) {
    const d=mesto([silnice]);
    d.stani=Array.from({length:42},(_,i)=>({x:i*3-64,z:-12,dx:0,dz:1}));
    const scena=new T.Group(), hra=zivot(T,scena,d,'online',uspora);
    const p={...hrac,x:0,z:58};
    hra.krok(1,p,9);
    const auta=hra.auta.okoli(p,140).filter(o=>o.stoji);
    assert.ok(auta.length>9);
    assert.ok(auta.length<=(uspora?18:50));
    const vuz=auta[0];
    const zobrazeni=zdalky=>scena.children.find(m=>m.name==='stani'&&m.userData.karoserie===vuz.druh&&
      !!m.userData.zdalky===zdalky);
    const najdi=m=>Array.from({length:m.count},(_,i)=>Math.abs(m.geometry.attributes.zivot.getZ(i)-vuz.barva)<1e-6).some(Boolean);
    assert.ok(najdi(zobrazeni(true)));
    assert.ok(zobrazeni(true).geometry.index.count<.29*zobrazeni(false).geometry.index.count);
    hra.krok(1.05,vuz,9);
    assert.ok(najdi(zobrazeni(false))&&!najdi(zobrazeni(true)));
    assert.ok(hra.auta.prevez(vuz));
    assert.ok(!najdi(zobrazeni(false)));
    hra.zrus();
    assert.equal(scena.children.length,0);
  }
});

test('V noci se na vozovce rozsvítí krátké kužely jen u vozidel se zapnutým motorem',()=>{
  const data=mesto(Array.from({length:8},(_,id)=>({...silnice,id,p:[[-120,id*7-24],[120,id*7-24]]})));
  const scena=new T.Group(),hra=zivot(T,scena,data,'online',false);
  hra.kontakt();
  const stin=scena.getObjectByName('Kontaktní stíny');
  const svetla=()=>Array.from({length:stin.count},(_,i)=>stin.instanceColor.getY(i)).filter(n=>n>0);
  hra.krok(1,hrac,12);
  assert.equal(svetla().length,0);
  let sviti=0;
  for(let i=0;i<9;i++) {
    hra.krok(1+2*i,hrac,23);
    const n=svetla().length;
    sviti+=n;
    const pohyb=scena.children.filter(m=>m.userData.objev?.id==='auto'&&m.name!=='stani'&&m.name!=='zaliv');
    assert.ok(n<=pohyb.reduce((a,m)=>a+m.count,0));
  }
  assert.ok(sviti>0);
  hra.zrus();
});
