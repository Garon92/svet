import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { lode, rozmisteniLodi } from '../assets/planeta/zivot-lode.js';
import { navrhStani } from '../assets/planeta/zivot-stani.js';
import { mistaStani } from '../assets/planeta/zivot-parkovani.js';
import { teplotaProOdev, postavCloveka } from '../assets/planeta/zivot-lide.js';
import { vozy, vyberVozu, vozidloUlice } from '../assets/planeta/zivot-vozy.js';
import { modelZivota } from '../assets/planeta/zivot-modely.js';
import { meze, vBudove } from '../assets/planeta/prostor.js';

const obrys=(x,z)=>[[-x,-z],[x,-z],[x,z],[-x,z]];
function krajina() {
  const size=101, step=2;
  const pristavy=[{typ:'molo',p:[[-70,0],[70,0]],plocha:false},
    {typ:'marina',p:obrys(78,36),plocha:true}];
  return {origin:[35,-10],size,step,heights:new Float32Array(size**2).fill(-3),domy:[],pristavy};
}

test('Kotviště bez vody či mapa bez přístavu nevytvoří žádná plavidla',()=>{
  const data=krajina();
  assert.deepEqual(rozmisteniLodi({...data,pristavy:[]}),[]);
  data.heights.fill(12);
  assert.deepEqual(rozmisteniLodi(data),[]);
  // Místní hladina ve výšce 14 m. Přístav je na kladném terénu.
  data.hloubky=new Float32Array(data.size**2).fill(2);
  const a=rozmisteniLodi(data);
  assert.ok(a.length>=15);
  assert.deepEqual(rozmisteniLodi(data),a);
  for(const [i,o] of a.entries()) {
    assert.equal(o.y,14);
    assert.ok(Math.abs(o.z)-o.l>1.5);
    for(const b of a.slice(0,i)) {
      assert.ok(Math.abs(o.x-b.x)>o.w+b.w || Math.abs(o.z-b.z)>o.l+b.l);
    }
  }
});

test('Plavidla nekříží most, přívoz vyžaduje místo na délku a paprsek má původ',()=>{
  const d=krajina();
  d.trasy=[{p:[[0,-90],[0,90]],w:13,most:true}];
  d.pristavy.push({typ:'trajekt',p:[[42,0]]});
  const vysledek=rozmisteniLodi(d);
  assert.ok(vysledek.some(o=>o.typ==='trajekt'));
  for(const o of vysledek) assert.ok(Math.abs(o.x)>6.5+Math.abs(o.dx)*o.l+Math.abs(o.dz)*o.w);
  const scena=new T.Group(),p={x:0,y:4,z:0};
  const provoz=lode(T,scena,d,false);
  provoz.krok(17,p);
  assert.ok(scena.children.some(m=>m.visible));
  for(const sit of scena.children) {
    assert.equal(sit.userData.objev.id,'lod');
    if(!sit.visible) {assert.equal(sit.count,0);continue;}
    assert.match(sit.userData.objev.puvod,/odhadla/);
    assert.ok(sit.count>0);
    assert.ok(sit.instanceMatrix.array.every(Number.isFinite));
  }
  provoz.zrus();
  assert.equal(scena.children.length,0);
});

test('Parkování respektuje obrys, vnitřní ostrovy a průjezd v obou směrech',()=>{
  const p=obrys(45,23),plocha={p,diry:[obrys(6,13)],...meze(p)};
  const trasa={p:[[-44,0],[44,0]],w:5.8,podtrida:'parking_aisle'};
  const stani=navrhStani([plocha],[trasa]);
  assert.ok(stani.length>=26);
  for(const [i,s] of stani.entries()) {
    assert.ok(Math.abs(s.z)>=5.5);
    for(const a of [-2.6,2.6]) for(const b of [-1.32,1.32]) {
      assert.ok(vBudove(plocha,s.x+s.dx*a-s.dz*b,s.z+s.dz*a+s.dx*b));
    }
    for(const t of stani.slice(0,i)) assert.ok(Math.hypot(s.x-t.x,s.z-t.z)>2.63);
  }
  assert.ok(navrhStani([plocha],[]).length>0);
  const auta=mistaStani({origin:[0,0],stani},()=>2,()=>-Infinity,null,()=>.83).flatMap(u=>u.auta());
  assert.ok(auta.length>10 && auta.length<stani.length);
  for(const a of auta) assert.ok(stani.some(t=>Math.hypot(t.x-a.x,t.z-a.z)<.061 && Math.abs(a.dx*t.dx+a.dz*t.dz)>.999));
  assert.deepEqual(mistaStani({origin:[0,0],stani},()=>2,()=>25,null,()=>1).flatMap(u=>u.auta()),[]);
});

test('Karoserie používají vlastní profily i rozvory. Směs závisí na okolí',()=>{
  const vyrad=(w,ruch)=>Array.from({length:100},(_,j)=>vyberVozu({pas:'step'},w,ruch,j/100,false));
  const sidliste=vyrad(5.5,.9),venkov=vyrad(9,.08);
  const pocet=(a,t)=>a.filter(x=>x===t).length;
  assert.ok(pocet(venkov,'pickup')>pocet(sidliste,'pickup'));
  assert.ok(pocet(venkov,'male')<pocet(sidliste,'male'));
  assert.equal(vozidloUlice({pas:'tropy'},7,.86,'minor',.89),'skutr');
  assert.equal(vozidloUlice({pas:'tropy'},11,.86,'motorway',.89),'auto');
  for(const [druh,[l,w,h,r,rozvor]] of Object.entries(vozy)) {
    const m=modelZivota(T,'auto',1,{value:0},{value:0},false,druh);
    const {position,kloub}=m.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    m.geometry.computeBoundingBox();
    const velikost=m.geometry.boundingBox.getSize(new T.Vector3());
    assert.ok(Math.abs(velikost.x-w)<.36 && Math.abs(velikost.z-l)<.28 && Math.abs(velikost.y-h)<.15);
    const osy={};
    for(let i=0;i<kloub.count;i++) if([6,19].includes(kloub.getW(i))) {
      assert.ok(Math.abs(kloub.getY(i)-r)<.001);
      osy[kloub.getW(i)]=kloub.getZ(i);
    }
    assert.ok(Math.abs(osy[6]-osy[19]-rozvor)<.001);
  }
});

test('Teplota a činnost mění oblečení, postava má stále stejné proporce a účes',()=>{
  const d=krajina();
  d.oblast={pas:'tropy'};
  const teplo=teplotaProOdev(d,{},14);
  d.oblast={pas:'mirne'};
  const zima=teplotaProOdev(d,{rok:{zima:1}},14);
  assert.ok(teplo>24 && zima<4);
  assert.equal(teplotaProOdev(d,{zdroj:{teplota:23.1}},8),23.1);
  const m=modelZivota(T,'cesta',2,{value:0},{value:0});
  const o={typ:'cesta',barva:.423,krok:.8};
  postavCloveka(m,0,o,.8,2,{},teplo);
  postavCloveka(m,1,o,.8,2,{},zima);
  const {vzhledZ}=m.geometry.attributes;
  assert.ok(vzhledZ.getZ(0)>.72 && vzhledZ.getZ(1)<.25);
  for(const f of ['getX','getY','getW']) assert.equal(vzhledZ[f](0),vzhledZ[f](1));
});

test('Na pobřeží lze odhadnout stranu jízdy, při více státech ani na volném moři ji netipujeme',async()=>{
  const {oblast}=await import('../assets/planeta/oblasti.js');
  const {readFileSync}=await import('node:fs');
  const data=s=>JSON.parse(readFileSync(new URL('../data/'+s+'.json',import.meta.url)));
  const mapy={staty:data('staty_hruby'),jizda:data('jizda')};
  const m=oblast([72.826,18.9225],'online',mapy);
  assert.equal(m.stat,null);
  assert.equal(m.odhadJizdy,'IND');
  assert.equal(m.vlevo,true);
  assert.equal(oblast([0,0],'online',mapy).vlevo,null);
  function polygon(id,x) {
    return {properties:{id},geometry:{type:'Polygon',coordinates:[obrys(.004,.012).map(([a,b])=>[a+x,b])]}};
  }
  mapy.staty={features:[polygon('IND',.011)]};
  assert.equal(oblast([0,0],'online',mapy).vlevo,true);
  mapy.staty.features.push(polygon('FRA',-.087));
  const hranice=oblast([0,0],'online',mapy);
  assert.equal(hranice.odhadJizdy,null);
  assert.equal(hranice.vlevo,null);
});
