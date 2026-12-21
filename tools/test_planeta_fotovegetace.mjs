import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { fotovegetace, souhrnPorostu } from '../assets/planeta/fotovegetace.js';
import { pohledNaListi } from '../assets/planeta/foto-listi.js';
import { rozmisteniZFotky, vynechZFotky, vlozZFotky } from '../assets/planeta/foto-porost.js';
import { strom, podStromy, prusvitKorun, sousedniKoruny } from '../assets/planeta/vegetace.js';
import { overKorunu, zpresniKoruny, podrost, patroKorun } from '../assets/planeta/foto-objem.js';
import { zmer } from './mereni_planeta_fotovegetace.mjs';
import { prekazky } from '../assets/planeta/prekazky.js';
import { rozpoznej } from '../assets/planeta/objevy.js';
import { HRISTE } from '../assets/planeta/puda.js';

function mesto() {
  const size=65;
  const data={size,step:4,waterLevel:0,heights:new Float32Array(size**2).fill(5),spawn:[20,20],
    cover:new Uint8Array(size**2).fill(30),uziti:new Uint8Array(size**2),roads:[],buildings:[]};
  const profil=data.oblast={pas:'mirne',hranice:2200,stromy:['smrk','listnac'],snimky:{}};
  return {data,profil};
}

// Střelba paprsků proti známé kouli a kvádru. Vstup nemá mapu výšek
// zeleně, čísla se musí odvodit jen ze souřadnic kamer a pixelů.
function kamera(i,x,z,pano,co,otoc=0) {
  const w=512,h=320,oko=2.2,smer=Math.atan2(-x,z)+otoc,zaber=pano?Math.PI*2:Math.PI*.61;
  const pomer=pano?.5:h/w;
  const detail=new Uint8ClampedArray(w*h*4);
  const k={sirka:w,vyska:h,x,z,oko,smer,zaber,pomer,detail,odchylka:.12,udaje:{id:'s'+i}};
  for(let u=0;u<w;u++){
    const a=(u+.5)/w-.5,t=pano?a*zaber:Math.atan(2*a*Math.tan(zaber/2));
    const ax=Math.sin(smer+t),az=-Math.cos(smer+t);
    const l=(-5-x)/ax,r=(5-x)/ax,q=(-.5-z)/az,f=(.5-z)/az;
    const od=Math.max(0,Math.min(l,r),Math.min(q,f)),doM=Math.min(Math.max(l,r),Math.max(q,f));
    for(let y=0;y<h;y++){
      const b=.5-(y+.5)/h;
      const ay=pano?Math.tan(b*Math.PI):b*2*pomer*Math.tan(zaber/2)*Math.cos(t);
      const d=-(x*ax+z*az+(oko-6.5)*ay)/(1+ay**2);
      const koule=co==='strom' && d>0 && (x+ax*d)**2+(z+az*d)**2+(oko+ay*d-6.5)**2<3.25**2;
      const plot=co==='plot' && doM>od && oko+ay*od>0 && oko+ay*doM<1.6;
      const barva=typeof co==='function' && co(x,z,oko,ax,az,ay);
      detail.set(barva || (koule||plot?[48,119,38,255]:b>0?[125,182,242,255]:[125,119,111,255]),4*(u+y*w));
    }
  }
  return k;
}
const sada=(pano,co)=>[[-10,13],[7,10],[14,9]].map(([x,z],i)=>kamera(i+1,x,z,pano,co));
const snimky=sada(true,'strom'),obloha=sada(true,'obloha');
const priprava={teren:()=>5,strecha:()=>0,uCesty:()=>false,typ:()=>30};

for(const pano of [true,false]){
  const druh=pano?'Panorama':'Perspektiva';
  test(druh+' určí polohu, horní a dolní okraj i objem kulovité koruny',()=>{
    const {data,profil}=mesto();
    const k=pano?snimky:sada(false,'strom');
    profil.snimky.prameny=[{id:'ext'},k[0].udaje];
    const info=fotovegetace(data,k,profil);
    assert.deepEqual([info.stromy,info.merene,info.odhady],[1,1,0]);
    const b=info.objekty[0];
    assert.ok(Math.hypot(b.x,b.z)<.32 && Math.abs(9.75-b.vyska)<.32 && Math.abs(3.25-b.od)<.3);
    assert.ok(Math.abs(3.25-b.polomer)<.3 && Math.abs(b.objem/(4*Math.PI*3.25**3/3)-1)<.18);
    assert.ok(b.jistota>.65 && b.jistota<=1 && b.rozdilVysek<.37 && b.mereno);
    const t=b.koruna3d;
    assert.ok(overKorunu(t) && t.jemnych>32 && t.jemnych<t.bunek);
    assert.ok(t.po>=t.pred && t.protazeni<=1.05 && t.pokryti>.87 && t.hustota>.85);
    assert.ok(t.objem<=b.objem && t.objem>b.objem*.75);
    assert.equal(info.prostorove,1);
    assert.deepEqual(b.zdroje,['s1','s2','s3']);
    assert.deepEqual(profil.snimky.prameny.map(q=>q.id),['ext','s1','s2','s3']);
    assert.doesNotMatch(JSON.stringify(profil.snimky),/detail|pixely/);
    assert.deepEqual(fotovegetace(data,k.slice().reverse(),profil),info);
    assert.equal(profil.snimky.prameny.length,4);
  });
  test(druh+' rozpozná spojitou linii keřů a označí rozměry plotu za odhad',()=>{
    const {data,profil}=mesto();
    const k=sada(pano,'plot');
    const info=fotovegetace(data,k,profil);
    assert.deepEqual([info.stromy,info.ploty,info.odhady],[0,1,1]);
    const b=info.objekty[0];
    assert.ok(Math.abs(b.vyska-1.6)<.25 && Math.abs(b.delka-10)<1.9 && Math.abs(Math.cos(b.uhel))<.08);
    assert.ok(b.objem>12 && b.objem<23 && !b.mereno);
    const dil={};
    rozmisteniZFotky(data,profil,{...priprava,uCesty:x=>x>2},()=>dil);
    assert.equal(info.ploty,0);
    assert.equal(dil.fotoStromy,undefined);
  });
}

test('Přes šev panoramatu zůstávají paprsky a koruna spojité',()=>{
  const {data,profil}=mesto();
  const k=kamera(1,-10,13,true,'strom',Math.PI);
  const m=pohledNaListi(k,()=>5);
  assert.ok(m.plocha(-3,61,3,68)>.9);
  assert.ok(m.paprsek(0,0).u<.1);
  const info=fotovegetace(data,[k,...snimky.slice(1)],profil);
  assert.ok(info.merene===1 && info.objekty[0].zdroje.includes('s1'));
});

test('Jeden snímek, duplicity, společné stanoviště a slepé body nepodloží výsadbu',()=>{
  const {data,profil}=mesto();
  const k=snimky[0];
  const stejny={...k,udaje:{id:'jiny'}};
  for(const druhy of [k,stejny,{...snimky[1],x:NaN},{...snimky[1],odchylka:16},{...snimky[1],detail:null}]){
    assert.equal(fotovegetace(data,[k,druhy],profil),undefined);
    assert.equal(data.fotoPorost,undefined);
  }
  assert.equal(fotovegetace(data,obloha.map(k=>({...k,detail:new Uint8Array(512*320*4)})),profil),undefined);
  assert.equal(profil.snimky.prameny,undefined);
});

test('Průhled k obloze z více směrů zakáže náhodnou výsadbu, snímek musí být platný',()=>{
  const {data,profil}=mesto();
  const info=fotovegetace(data,obloha,profil);
  assert.ok(info.volno>0 && !info.stromy && vynechZFotky(data,0,0));
  assert.deepEqual(data.fotoPorost.volno.get(0),['s1','s2','s3']);
  assert.ok(!vynechZFotky(data,100,100));
  data.koruna=()=>7;
  fotovegetace(data,obloha.slice(0,2),profil);
  assert.ok(!vynechZFotky(data,0,0));
  fotovegetace(data,[],profil);
  assert.equal(profil.snimky.fotovegetace,undefined);
});

test('Rekonstrukci zastaví i překážka před cílem, sklon, hřiště nebo voda',()=>{
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(const uprav of [
    d=>d.heights.fill(-1),d=>d.waterLevel=2500,d=>d.cover.fill(80),d=>d.uziti.fill(HRISTE),
    d=>d.spawn=[0,0],d=>d.bezStromu=[p],d=>d.buildings=[{p,h:24}],
    d=>d.buildings=[{p:[[-22,3],[22,3],[22,6],[-22,6]],h:19}],
    d=>d.heights.fill(19,33*65,34*65),d=>d.roads=[{p:[[-10,0],[10,0]],w:3}]
  ]){
    const {data,profil}=mesto();
    uprav(data);
    assert.equal(fotovegetace(data,snimky,profil)?.stromy||0,0,String(uprav));
  }
});

test('Druhý průchod doplní model, index objevu, stín a překážku jen na volném místě',()=>{
  const {data,profil}=mesto();
  const info=fotovegetace(data,snimky,profil);
  const dil={},les=[];
  rozmisteniZFotky(data,profil,priprava,()=>dil);
  assert.ok(vynechZFotky(data,0,0));
  const id=vlozZFotky(dil,profil,les,()=>true);
  assert.deepEqual(id,[0]);
  assert.ok(les.length===7 && Math.abs(les[3]*12-info.objekty[0].vyska)<.01);
  const kolize=prekazky(data);
  kolize.pridej(1,les);
  assert.ok(kolize.naraz(0,0,5));
  const skupina=new T.Group(),stin=podStromy(data);
  stin.pridej(skupina,les,id);
  assert.equal(skupina.children.length,1);
  assert.ok(Math.abs(skupina.children[0].geometry.attributes.position.getX(0)+info.objekty[0].polomer)<.001);
  stin.zrus();
  const scena=new T.Scene(),kamera=new T.PerspectiveCamera(60,1,.1,80);
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
  m.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-3));
  m.userData={druh:'strom',fotoZelen:[info.objekty[0]]};
  scena.add(m);
  const popis=rozpoznej(scena,kamera,0,0,data,{});
  assert.match(popis.puvod,/průsečíku/);
  assert.match(popis.popis,/3 snímky/);
  rozmisteniZFotky(data,profil,priprava,()=>({lampy:[[0,0]]}));
  assert.equal(info.stromy,0);
});

test('Obě úrovně detailu mají shodnou výšku i u palmy a keře',()=>{
  const {profil}=mesto();
  for(let typ=10;typ<=15;typ++)for(const detail of [true,false]){
    profil.dalsiStromy={[typ]:typ===14?'ker':typ===15?'palma':'listnac'};
    const geo=strom(typ,detail,profil);
    geo.computeBoundingBox();
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    assert.equal(geo.boundingBox.max.y,typ===14?2:12);
    assert.ok(geo.boundingBox.min.y<=0);
    geo.dispose();
  }
});

test('Triangulovaný zelený detail podpoří tutéž korunu a kontrola zůstane oddělená',()=>{
  const {data,profil}=mesto();
  data.fotobody=[{x:.22,z:.25,y:7,chyba:.3,jistota:.9,zelen:true,zdroje:['s1','s2']}];
  const {objekty}=fotovegetace(data,snimky,profil);
  assert.equal(objekty.length,1);
  assert.ok(objekty[0].body && objekty[0].merenaSirka);
  assert.throws(()=>zmer(data,snimky[0],objekty),/Kontrola/);
  const kontrola=kamera(4,5,-12,true,'strom');
  const vysledek=zmer(data,kontrola,objekty);
  assert.equal(vysledek.shodaMerene,1);
  assert.ok(vysledek.prunik/vysledek.sjednoceni>.68);
  assert.equal(zmer(data,kamera(5,5,-12,true,'obloha'),objekty).shoda,0);
});

test('Změna průsvitu náleží konkrétním stromům, ne sdílené geometrii či palmám',()=>{
  const {profil}=mesto(),info=profil.snimky.fotovegetace={};
  const b={druh:'strom',x:3,z:2,prusvit:{jaro:{podil:.98,zdroje:['s1','s2']}}};
  souhrnPorostu(info,[b]);
  assert.equal(info.jaro,0);
  souhrnPorostu(info,[b,{...b,x:-8}]);
  assert.equal(info.jaro,.98);
  const dil={les:[3,5,2,1,1,12,.5, 15,5,1,1,1,0,.4, 151,5,7,1,1,0,.7],fotoStromy:[0]};
  profil.dalsiStromy={12:'listnac',15:'palma'};
  const g=strom(12,true,profil),palma=strom(15,true,profil);
  const n=prusvitKorun(g,info,dil,[0,7,14]);
  assert.equal(g.attributes.opada.itemSize,1);
  assert.equal(n.attributes.opada.itemSize,3);
  assert.ok(n.attributes.opada.getY(0)>.97 && n.attributes.opada.getY(1)>.65);
  assert.equal(n.attributes.opada.getY(2),0);
  assert.equal(n.attributes.opada.getZ(0),0);
  assert.equal(prusvitKorun(palma,info,dil,[0]),undefined);
  g.dispose();n.dispose();palma.dispose();
});

test('Letní a jarní zelená koule bez průhledu nesmí přijít o listí',()=>{
  for(const [lat,mesic] of [[48,3],[-38,9],[48,7]]){
    const {data,profil}=mesto();
    data.origin=[0,lat];
    const info=fotovegetace(data,snimky.map(k=>({...k,mesic})),profil);
    assert.equal(info.stromy,1);
    assert.equal(info.objekty[0].prusvit,undefined);
  }
});

test('Přesné plochy spojí i necelé pixely na obou koncích panoramatu',()=>{
  const k=kamera(1,-10,13,true,'strom',Math.PI);
  const m=pohledNaListi(k,()=>5);
  for(const j of [59,60.87,69.93]){
    const f=m.plocha.presne;
    const vlevo=f(255.3,j,256,j+.65),vpravo=f(0,j,1.12,j+.65);
    const ocekavany=(vlevo*.7+vpravo*1.12)/1.82;
    for(const x of [0,256])assert.ok(Math.abs(f(x-.7,j,x+1.12,j+.65)-ocekavany)<1e-8);
  }
  assert.equal(pohledNaListi({...k,kalibrace:{jenSvazek:true,jistota:.34}},()=>5).jistota,m.jistota);
});

test('Asymetrická koruna se protáhne ve směru pozorované dlouhé osy',()=>{
  function elipsoid(x,z,y,ax,az,ay) {
    const d=-(x*ax/16+z*az/4+(y-6.5)*ay/9)/(ax*ax/16+az*az/4+ay*ay/9);
    if(d>0 && ((x+ax*d)/4)**2+((z+az*d)/2)**2+((y+ay*d-6.5)/3)**2<1)return [46,132,27,255];
    const t=-(x*ax+z*az);
    if(t>0 && (x+ax*t)**2+(z+az*t)**2<.15**2 && y+ay*t>0 && y+ay*t<5)return [34,26,19,255];
  }
  const {data,profil}=mesto();
  const teren=()=>5;
  const fotky=[...sada(false,elipsoid),kamera(4,0,15,false,elipsoid),kamera(5,15,0,false,elipsoid)];
  const kamery=fotky.map(k=>Object.assign(pohledNaListi({...k,
    hd:{sirka:k.sirka,vyska:k.vyska,pixely:k.detail}},teren),{zakryva:()=>false}));
  data.podrobneFoto=true;
  const b={x:.16,z:.13,druh:'strom',vyska:9.6,od:3.34,polomer:3.25,mereno:true,merenaSirka:true,
    rozdilVysek:.31,zdroje:kamery.map(m=>m.id)};
  zpresniKoruny(data,[b],kamery,teren,()=>true);
  const t=b.koruna3d;
  assert.ok(t.hd && t.bunek>500 && t.po>=t.pred && t.kmen>=2);
  assert.ok(Math.hypot(b.x,b.z)<.15);
  assert.ok(t.protazeni>1.08 && Math.abs(Math.sin(t.uhel))>.87);
  assert.ok(t.ton>0 && t.vypln<.9);
  assert.doesNotMatch(JSON.stringify(b),/detail|pixely/);
  const info={objekty:[b]};
  profil.dalsiStromy={11:'listnac'};
  const geo=strom(11,true,profil);
  const kopie=prusvitKorun(geo,info,{les:[0,5,0,1,1,11,.5],fotoStromy:[0]},[0]);
  assert.ok(kopie.attributes.obal.array.every(Number.isFinite));
  assert.ok(Math.abs(kopie.attributes.obal.getW(0)-b.od/b.vyska)<.00001);
  assert.equal(geo.attributes.obal,undefined);
  kopie.dispose();geo.dispose();
});

test('Rastr sám nepřidá keř ani neviditelný strom za zdí',()=>{
  const {data}=mesto();
  data.koruna=()=>9;
  data.orto=()=>0x337228;
  const cil={x:0,z:0};
  const pohledy=(k,blok=false)=>k.map(f=>{
    const m=Object.assign(pohledNaListi(f,()=>5),{zakryva:(_p,y)=>blok || y<5});
    return {m,p:m.paprsek(0,0)};
  });
  assert.equal(patroKorun(data,cil,pohledy(obloha),5,9),undefined);
  assert.equal(patroKorun(data,cil,pohledy(snimky,true),5,9),undefined);
  const a=patroKorun(data,cil,pohledy(snimky),5,9);
  assert.ok(a?.vrstva && !a.mereno && a.chm);
  const kere=sada(false,'plot');
  assert.equal(podrost(data,cil,pohledy(obloha),5,1),undefined);
  assert.equal(podrost(data,cil,pohledy(kere,true),5,1),undefined);
  const b=podrost(data,cil,pohledy(kere),5,1);
  assert.ok(b?.podrost && b.vyska>1 && b.vyska<2);
  const stereo=podrost(data,cil,pohledy(kere),5,undefined,{y:1.41,zdroje:['s1','s2','s3']});
  assert.ok(stereo?.podrost && stereo.body && !stereo.chm);
});

test('Podrobný průchod zpracuje 24 stanovišť, rychlý má omezený rozpočet',()=>{
  const {data,profil}=mesto();
  const k=Array.from({length:24},(_,i)=>{
    const a=2*Math.PI*i/24;
    const m=kamera(i+1,15*Math.cos(a),15*Math.sin(a),true,'strom');
    m.hd={sirka:m.sirka,vyska:m.vyska,pixely:m.detail};
    return m;
  });
  assert.equal(fotovegetace(data,k,profil).pohledy,10);
  data.podrobneFoto=true;
  const info=fotovegetace(data,k,profil);
  assert.equal(info.pohledy,24);
  assert.equal(info.stromy,1);
  const b=info.objekty[0];
  assert.equal(b.zdroje.length,24);
  assert.ok(overKorunu(b.koruna3d) && b.koruna3d.hd>10000);
});

test('V předpočtu zůstanou jen platné číselné charakteristiky koruny',()=>{
  const {data,profil}=mesto();
  const t=fotovegetace(data,snimky,profil).objekty[0].koruna3d;
  for(const chyby of [{vrsek:NaN},{hustota:1.04},{uhel:18},{posunX:3},{ton:-.65},
    {pixely:[1,2]}, {po:-2,pred:1}, {objem:null}, {jemnych:t.bunek+1}]){
    assert.ok(!overKorunu({...t,...chyby}));
  }
  const geo=profil.dalsiStromy={16:'smrk',17:'prales',18:'ovocny'};
  for(const typ of Object.keys(geo).map(Number))for(const detail of [true,false]){
    const g=strom(typ,detail,profil);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.max.y,12);
    assert.ok(g.boundingBox.min.y<=0);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    g.dispose();
  }
});

test('Opadaví sousedé ovlivní jen blízké doplňované smrky',()=>{
  const {profil}=mesto();
  const info=profil.snimky.fotovegetace={podzim:.48,objekty:[]};
  const les=[0,5,0,1,0,0,.4, 45,5,0,1,0,0,.4, 4,5,0,1,0,16,.4];
  for(let i=0;i<3;i++){
    info.objekty.push({x:i*3,z:2,jistota:.86,prusvit:{podzim:{podil:.48}},koruna3d:{pokryti:.85}});
    sousedniKoruny(les,profil);
    assert.equal(les[5],i<2?0:1);
    assert.equal(les[12],0);
    assert.equal(les[19],16);
  }
});
