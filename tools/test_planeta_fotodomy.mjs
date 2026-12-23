// Známá fyzická stěna, přiřazená bez názvu budovy nebo předchozího odhadu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Color, Scene, Mesh, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial,
  DoubleSide, PerspectiveCamera } from '../assets/vendor/three-187/three.core.js';
import { fotodomy, souhrnDomu } from '../assets/planeta/fotodomy.js';
import { pohledyDomu, promitni, jas } from '../assets/planeta/foto-rovina.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu } from '../assets/planeta/zastavba.js';
import { osazeni, osazeniSteny } from '../assets/planeta/ctvrt.js';
import { zed } from '../assets/planeta/ucel.js';
import { postavDomy, stavebniBarva } from '../assets/planeta/domy.js';
import { mezeRad } from '../assets/planeta/pruceli.js';
import { overRozvrh } from '../assets/planeta/foto-shoda.js';
import { konecSalu, horniPas } from '../assets/planeta/foto-rimsa.js';
import { rozpoznej } from '../assets/planeta/objevy.js';

const osy=[1.6,4.6,7.6,10.6,13.6,16.6],rady=[1.62,4.78,7.96,11.19];
function kamera(x,id,pano=false,smer=0,chyba=0,styl='okna'){
  const D=pano?14:22,oko=pano?2.25:1.65;
  const zaber=pano?Math.PI*2:Math.PI*.48,pomer=pano?.5:.625;
  const detail=new Uint8ClampedArray(512*320*4);
  for(let i=0;i<512;i++)for(let j=0;j<320;j++){
    const u=((i+.5)/512-.5),v=.5-(j+.5)/320;
    const h=2*Math.tan(zaber/2);
    const a=smer+(pano?2*Math.PI*u:Math.atan(u*h));
    const dosah=D/Math.cos(a);
    const t=x+Math.sin(a)*dosah;
    const y=oko+dosah*(pano?Math.tan(v*Math.PI):v*h*pomer*Math.cos(a-smer));
    const s=6*(Math.sin(t*5)+Math.cos(y*4)),g=y<3.1?105:188;
    const okno=osy.some(o=>Math.abs(o-t)<.74) && rady.some(r=>Math.abs(r-y)<.84);
    let rgb=okno?[43,54,76]:[g+s,g+s-9,g+s-26];
    if(styl==='plna')rgb=[159+s,151+s,145+s];
    if(styl==='zelen')rgb=[42,166,35];
    if(styl==='sal')rgb=y>7.5?[175,191,222]:
      osy.some(o=>Math.abs(o-t)<.88) && (Math.abs(y-3)<.84 || Math.abs(y-5)<.51)?
        [32,49,66]:[128+s,110+s,100+s];
    if(dosah<=0 || y>12.8 || t<0 || t>18 || y<0)rgb=[142,190,228];
    detail.set([...rgb,255],4*(i+512*j));
  }
  return {x:x+chyba,z:D,sirka:512,vyska:320,zaber,pomer,smer,detail,oko,odchylka:1,udaje:{id,autor:'A',licence:'CC0'}};
}

const dvojice=(styl,pano=false)=>[kamera(4,'a',pano,0,0,styl),kamera(11,'b',pano,pano?Math.PI:0,.42,styl)];
const budova=(navic={})=>({id:1,p:[[0,0],[18,0],[18,-8],[0,-8]],h:12.8,tvar:'flat',...navic});
const data=(b=budova())=>({meta:{},buildings:[b],step:8,origin:[14,50]});
const profil=oblast([14,50],'online');
const teren=()=>5;
const model=b=>modelDomu(b,data(b),profil,teren);
const kamery=dvojice();
for(const pano of [false,true])test('Oprava vzájemného posunu v metrech, '+(pano?'panorama přes šev':'perspektiva'),()=>{
  const f=pano?dvojice('okna',true):kamery;
  const d=data(),p={snimky:{prameny:[f[0].udaje,{id:'jiny'}]}};
  fotodomy(d,f,p,pohledyDomu(d,f));
  const b=d.buildings[0],v=b.fotosteny[0];
  assert.equal(v.hrana,0);
  assert.deepEqual(v.zdroje,['a','b']);
  assert.ok(v.jistota>.62 && v.jistota<=1);
  assert.ok(Math.abs(v.chyba-.42)<.13);
  assert.ok(v.osy.length>=5 && v.osy.every(x=>osy.some(t=>Math.abs(x-t)<.36)));
  assert.equal(v.rady.length,4);
  v.rady.forEach(({y,osy,pocet},i)=>{
    assert.ok(Math.abs(y-rady[i])<(i?.18:.41));
    assert.equal(osy.length,pocet);
    assert.ok(osy.every(x=>v.osy.includes(x)));
  });
  assert.ok(Math.abs(v.krok-3.2)<.15 && Math.abs(v.roztec-3)<.16);
  assert.equal(b.fotoPatra,4);
  assert.ok(jas(v.prizemi.odstin)+37<jas(v.omitka));
  assert.deepEqual(p.snimky.prameny.map(a=>a.id),['a','b','jiny']);
  assert.equal(p.snimky.fotodomy.osy,v.osy.length);
  assert.equal(p.snimky.fotodomy.patra,1);
  assert.ok(JSON.stringify(b.fotosteny).length<1200);
  const druhe=data();
  fotodomy(druhe,[...f].reverse(),{});
  assert.deepEqual(druhe,d);
});

test('Nezávislost pozorování, neplatná data a zelená maska',()=>{
  const [a,b]=kamery;
  for(const f of [[],[a],[a,a],[a,{...b,x:a.x+.9}],[a,{...b,z:-2}],[a,{...b,odchylka:20}],
    [a,{...b,detail:b.detail.slice(4)}],[a,{...b,smer:NaN}],dvojice('zelen'),[a,dvojice('zelen')[1]]]){
    const d=data();
    fotodomy(d,f,{});
    assert.equal(d.buildings[0].fotosteny,undefined);
  }
});

test('I neměřená garáž uprostřed zdi zakryje výhled jen ve své části',()=>{
  const d=data();
  d.buildings.push({p:[[6,5],[9,5],[9,3],[6,3]],typ:'garage'});
  const s=pohledyDomu(d,kamery);
  assert.equal(s.length,1);
  const a=s[0].pohledy[0];
  assert.equal(promitni(a,8),undefined);
  assert.ok(promitni(a,2) && promitni(a,15));
  d.buildings[1].p=[[-8,4],[25,4],[25,2],[-8,2]];
  assert.equal(pohledyDomu(d,kamery).length,0);
});

test('Plná stěna se určí z obou stran a zachová zmapované dveře',()=>{
  const f=dvojice('plna'),d=data();
  fotodomy(d,f,{});
  const b=d.buildings[0],v=b.fotosteny[0];
  assert.ok(v.plna);
  assert.deepEqual(v.osy,[]);
  assert.deepEqual(model(b).pruceli.plne,[0]);
  b.vchody=[{i:0,t:8,typ:'main'}];
  assert.ok(!model(b).pruceli?.plne?.includes(0));
  const druhe=data(budova({vchody:b.vchody}));
  fotodomy(druhe,f,{});
  assert.ok(!druhe.buildings[0].fotosteny?.[0]?.plna);
});

test('Ověřená barva ani údaj o počtu pater se nepřepíše',()=>{
  for(const q of [{levels:3},{rozsahPater:[2,3]},{rsoPatra:true}]){
    const b=budova({...q,omitka:0xbb2244});
    fotodomy(data(b),kamery,{});
    assert.equal(b.fotoPatra,undefined);
    assert.equal(b.omitka,0xbb2244);
    assert.equal(b.fotosteny[0].omitka,undefined);
    if(q.levels)assert.equal(model(b).patra,3);
  }
});

test('Vazba na prostorové body vyžaduje správnou stěnu i zdroje',()=>{
  const d=data(),v={x:7,z:.3,y:4,chyba:.3,jistota:.74,zdroje:['a','b']};
  d.fotobody=[v,{...v,zdroje:['a','c']},{...v,z:-3},{...v,zelen:true},{...v,x:46}];
  fotodomy(d,kamery,{});
  assert.equal(d.buildings[0].fotosteny[0].body3d,1);
});

function vytvor(d,detail){
  const body=[];
  postavDomy([d],[],profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert.ok([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
    body.push({x,y,z,c:c.getHex(),u,v});
  },hex=>new Color(hex),teren,{strecha:()=>-Infinity,uCesty:()=>false,typ:()=>30});
  assert.equal(body.length%3,0);
  return body;
}

test('Rozvrh a barva jsou ve vrcholech blízké i vzdálené sítě na správné stěně',()=>{
  const b=budova();
  fotodomy(data(b),kamery,{});
  const d=model(b),v=d.fotosteny[0],o=osazeni(d);
  assert.equal(d.patra,4);
  assert.equal(osazeniSteny(d,1,o,o),o);
  const m=osazeniSteny(d,0,o,o);
  assert.equal(m.foto,v);
  const t=[...mezeRad(m,false)].sort((a,b)=>a[0]-b[0]).map(([p,q])=>p*m.krok+q);
  assert.ok(t.length>6 && t.every((p,i)=>!i || p>t[i-1]));
  for(const detail of [false,true]){
    const body=vytvor(d,detail).filter(q=>q.u%512>=468.5);
    assert.ok(body.length && body.every(q=>q.z>-.3 && q.z<.01));
    assert.ok(body.some(q=>q.c===stavebniBarva(v.prizemi.odstin)));
    assert.ok(body.some(q=>q.c===stavebniBarva(v.omitka)));
    const spodek=5+v.rady[1].y-v.rady[1].vyska*.5;
    assert.ok(body.some(q=>Math.abs(q.y-spodek)<.01));
    for(const x of v.osy)assert.ok(body.some(q=>Math.abs(q.x-x)<.002));
  }
});

test('Sál používá jen potvrzené otvory bez dalších obytných řad',()=>{
  const b=budova({typ:'museum',material:'concrete',p:[[0,0],[18,0],[18,-70],[0,-70]]});
  fotodomy(data(b),kamery,{});
  const d=model(b);
  assert.equal(d.zed,zed.sal);
  const v=d.fotosteny[0],okna=vytvor(d,false).filter(q=>q.u%512>=468.5);
  assert.equal(okna.length,6*v.rady.reduce((n,r)=>n+r.pocet,0));
  const blizke=vytvor(d,true);
  assert.equal(blizke.filter(q=>q.u%512>=468.5).length,okna.length);
  assert.ok(blizke.some(q=>q.z>.32 && q.y>=d.y-.36 && q.x>=0 && q.x<=18));
  assert.equal(d.fotoPatra,undefined);
});

test('Poznat při zamíření na opačnou stěnu nepřipíše snímky zadní straně',()=>{
  const b=budova();
  fotodomy(data(b),kamery,{});
  const d=model(b);
  const scena=new Scene(),k=new PerspectiveCamera(65,1,.1,80);
  const vrcholy=vytvor(d,false).flatMap(({x,y,z})=>[x,y,z]);
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vrcholy,3));
  const m=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
  m.userData.druh='stavba';
  scena.add(m);
  scena.updateMatrixWorld(true);
  const pohled=z=>{
    k.position.set(7.5,10,z);
    k.lookAt(7.5,10,-4);
    k.updateMatrixWorld(true);
    const p=rozpoznej(scena,k,0,0,{domy:[d],size:9,step:8,waterLevel:0},{});
    assert.equal(p.id,'dum');
    return p.puvod;
  };
  assert.match(pohled(19),/2 snímky této stěny/);
  assert.doesNotMatch(pohled(-19),/této stěny/);
  g.dispose();m.material.dispose();
});

test('Nesourodá výška části řad nepřevrátí plochu sousedního patra',()=>{
  for(let i=0;i<512;i++){
    const patra=3+i%15,krok=2.35+.32*(i%9),vyska=.21+(i%8)/11;
    const rady=Array.from({length:Math.min(5,patra)},(_,j)=>({
      pocet:j%3+1,y:1.55+j*(2.25+.13*(i%17)),vyska:.8+.24*(j%3),
    }));
    const m=mezeRad({foto:{rady},krok,patra,vyska,arch:6},false);
    if(!m)continue;
    const u=[0,patra,...m.keys()];
    for(let j=0;j<patra;j++)u.push(j+(.96-vyska)*.56,j+(.96-vyska)*.56+vyska);
    const l=[...new Set(u)].sort((a,b)=>a-b).map(q=>q*krok+(m.get(q)||0));
    assert.ok(l.every((v,i)=>!i || v>l[i-1]));
  }
});

test('V ulici ve svahu se výška od paty domu liší od výšky nad vozovkou',()=>{
  const d=data();
  d.size=11;d.step=8;
  d.heights=Array.from({length:121},(_,i)=>10+.4*(Math.floor(i/11)-5));
  const p=pohledyDomu(d,kamery)[0].pohledy[0];
  const a=promitni(p,6),b=promitni(p,6,true);
  assert.ok(Math.abs(p.uroven+1.3)<.001);
  assert.ok(Math.abs(a.radek(6-1.3)-b.radek(6))<.001);
});

test('Posun mřížky vyžaduje další hlas a dokládá jeho zdroj',()=>{
  const f=[kamery[0],kamera(9,'b'),kamera(13,'c')];
  const d=data(),s=pohledyDomu(d,f)[0];
  const x=[2.25,5.25,8.25,11.25,14.25];
  const v={osy:x,sirka:.49,roztec:3,rady:[{osy:x,y:4.8,vyska:1.68}],zdroje:['a','b']};
  overRozvrh({...s,pohledy:s.pohledy.slice(0,2)},v);
  assert.equal(v.posun,undefined);
  overRozvrh(s,v);
  assert.ok(v.posun<0);
  assert.deepEqual(v.zdroje,['a','b','c']);
  assert.deepEqual(v.rady[0].osy,v.osy);
  assert.ok(v.osy.every((x,i)=>Math.abs(x-osy[i])<.46));
});

test('Souhrn po připojení dříve zpracovaného domu počítá zdroje jen jednou',()=>{
  const d=data(),profil={};
  fotodomy(d,kamery,profil);
  const a=profil.snimky.fotodomy;
  assert.deepEqual(souhrnDomu([budova(),...d.buildings]),a);
  const dva=souhrnDomu([...d.buildings,...structuredClone(d.buildings)]);
  assert.equal(dva.zdroje,2);
  assert.equal(dva.patra,2);
  assert.equal(dva.osy,a.osy*2);
  assert.equal(dva.jistota,a.jistota);
});

test('Jediná řada velkých oken nesníží sál bez společné horní hrany ve třech pohledech',()=>{
  const f=[2,8,14].map((x,i)=>kamera(x,'abc'[i],false,0,0,'sal'));
  const d=data(budova({typ:'museum',h:5}));
  const s=pohledyDomu(d,f)[0];
  const v={osy,zdroje:['a','b','c'],jistota:.69,roztec:3,sirka:.57,
    rady:[{y:3,vyska:1.6,pocet:osy.length,osy}]};
  assert.equal(konecSalu({...s,pohledy:s.pohledy.slice(0,2)},v),undefined);
  const a=konecSalu(s,v);
  assert.ok(a && a.rimsa && Math.abs(a.h-7.5)<.46);
  assert.deepEqual(a.zdroje,v.zdroje);
  assert.ok(a.jistota>0 && a.jistota<=1);
  horniPas(s,v,a.h);
  assert.equal(v.rady.length,2);
  assert.ok(Math.abs(v.rady[1].y-5)<.21);
  assert.equal(v.rady[1].nadsvetlik,true);
  // Pravé ostění posledního pole už by bylo za hranou stěny.
  assert.deepEqual(v.rady[1].osy,osy.slice(0,-1));
  const b=budova({typ:'museum',h:15,mereni:true});
  fotodomy(data(b),f,{});
  assert.equal(b.h,15);
  assert.equal(b.silueta,undefined);
});
