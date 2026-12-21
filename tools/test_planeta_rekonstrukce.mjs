import test from 'node:test';
import assert from 'node:assert/strict';
import { vyberKamery,prekryv } from '../assets/planeta/fotopary.js';
import { paprsek,protni,doKamery,zpresniBod } from '../assets/planeta/fotobody.js';
import { fotovysky } from '../assets/planeta/fotovyska.js';
import { vytvorDlazdici,pripojDlazdici,nactiDlazdici } from '../assets/planeta/fotodlazdice.js';
import { objektiv,obrysy } from './planeta_promitnuti.mjs';
import { obrazKamery,pruzkum } from '../assets/planeta/fotopruskum.js';
import { ramec } from '../assets/planeta/snimky.js';
import { doMapy,zMapy } from '../assets/planeta/prostor.js';

const pramen=n=>({id:'10000000-0000-0000-0000-'+String(n).padStart(12,'0'),
  sada:'12345678-9123-4567-8123-456789012345',licence:'CC-BY-SA-4.0',autor:'Test',rok:'2024'});
function kamera(n,x,z=0,smer=0){
  return {x,z,smer,oko:1.75,zaber:Math.PI/2,pomer:.625,sirka:512,vyska:320,odchylka:1,udaje:pramen(n)};
}
const zdroje=[pramen(1).id,pramen(2).id];

test('Výběr upřednostní různá stanoviště s překryvem a nezávisí na pořadí stažení',()=>{
  const a=kamera(1,-4),b=kamera(2,4),c=kamera(3,.3,1,Math.PI),d=kamera(4,4.6);
  assert.ok(prekryv(a,b)>.1);
  assert.equal(prekryv(a,c),0);
  assert.equal(prekryv(d,b),0);
  const moznosti=[a,c,b,d,{...a,x:54},kamera(6,89)];
  const poradi=vyberKamery(moznosti,2);
  assert.deepEqual(new Set(poradi),new Set([a,b]));
  assert.deepEqual(vyberKamery(moznosti.reverse(),2),poradi);
  assert.equal(vyberKamery([a,a,b,b,d]).length,2);
  assert.deepEqual(vyberKamery([]),[]);
});

test('Průsečík perspektivy a panoramatu vrátí prostorovou polohu i při rozdílném terénu',()=>{
  const a=kamera(1,-5),b={...kamera(2,4),zaber:Math.PI*2,smer:Math.PI};
  const u=doKamery(a,1,6-a.oko,-17),v=doKamery(b,1,6-b.oko-2,-17);
  const p=paprsek(a,u.u,u.v,0),q=paprsek(b,v.u,v.v,2),bod=protni(p,q);
  assert.ok(Math.hypot(bod.x-1,bod.y-6,bod.z+17)<1e-8);
  assert.equal(protni(p,p),undefined);
  assert.equal(protni(p,{...q,y:13}),undefined);
  assert.equal(doKamery(a,1,1,17),undefined);
});

test('Zpětné promítání čtyř měření zmenší chybu nepřesné výchozí polohy',()=>{
  const poz=[-7,-3,1,6].map((x,i)=>{
    const k=kamera(i,x);
    const q=doKamery(k,0,4-k.oko,-19);
    return [k,{...q,u:q.u+(i%2?.5:-.5)/512,paprsek:paprsek(k,q.u,q.v,0)}];
  });
  const a=zpresniBod({x:.45,y:4.7,z:-19.8},poz);
  assert.ok(a.cena<a.puvodni*.1);
  assert.ok(Math.hypot(a.x,a.y-4,a.z+19)<.16);
  assert.ok(a.odchylky.every(d=>d<1));
  assert.deepEqual(zpresniBod({x:.45,y:4.7,z:-19.8},poz),a);
});

function panoramaSteny(x,h,id){
  const k=kamera(id,x);
  k.detail=new Uint8ClampedArray(512*320*4);
  const hranice=Math.round(160-256*(h-k.oko)/24);
  for(let y=0;y<320;y++){
    const odstin=y<hranice?[151,207,250,255]:[119,89,85,255];
    for(let i=0;i<512;i++)k.detail.set(odstin,(i+y*512)*4);
  }
  return k;
}
const pudorys=()=>[[-13,-24],[13,-24],[13,-34],[-13,-34]];
const svet=()=>({origin:[179.99999,32],size:61,step:2,heights:new Float32Array(61*61).fill(40),
  buildings:[{p:pudorys(),h:5}]});
function zmer(h,dom={}){
  const data=svet(),profil={snimky:{}},b=data.buildings[0];
  Object.assign(b,dom);
  fotovysky(data,h.map((v,i)=>panoramaSteny(i*6-6,v,i+1)),profil);
  return {b,profil};
}

test('Silueta se opře o většinu kamer a ignoruje nízkou překážku v jednom pohledu',()=>{
  const {b,profil}=zmer([9.5,9.5,5]);
  assert.ok(Math.abs(b.h-9.5)<.2);
  assert.deepEqual(b.silueta.zdroje,zdroje);
  assert.ok(b.silueta.jistota>.5 && b.silueta.chyba<.75);
  assert.equal(profil.snimky.vysky,1);
});

test('Jedna fotografie, protichůdné odhady a výška známá z mapy mají pojistky',()=>{
  for(const a of [[9],[9,5],[0,0]])assert.equal(zmer(a).b.h,5);
  for(const v of [{levels:2},{dmp:true},{h:12},{mereni:true},{openBuildings:true},{greenhouse:true},
    {spodek:2},{rodic:1},{min_height:3}])assert.equal(zmer([9,9],v).b.fotoVyska,undefined);
});

function balicek(){
  const data=svet(),profil={snimky:{prameny:[pramen(1),pramen(2)]}};
  const b=data.buildings[0];
  b.fotosteny=[{hrana:0,jistota:.57,osy:[2,5,8],roztec:3,sirka:.55,vyska:.51,zdroje,
    rady:[{y:2,vyska:1.5,pocet:3,osy:[2,5,8]}]}];
  b.silueta={h:8,jistota:.72,zdroje};
  data.fotoPorost={objekty:[{x:9,z:8,od:3,vyska:7,polomer:2,druh:'strom',jistota:.6,zdroje}],
    volno:new Map([[-65536-3,zdroje]])};
  return JSON.parse(JSON.stringify(vytvorDlazdici(data,profil)));
}

test('Výpočet lze znovu připojit po posunu středu i přes hranici 180°',()=>{
  const data=svet(),q=balicek(),profil={};
  data.origin=doMapy(q.origin,8,-2);
  data.buildings[0].p=pudorys().map(([x,z])=>zMapy(data.origin,doMapy(q.origin,x,z)));
  assert.ok(pripojDlazdici(data,profil,q));
  assert.equal(data.buildings[0].h,8);
  assert.equal(profil.snimky.fotodomy.osy,3);
  assert.equal(profil.snimky.prameny[0].licence,'CC-BY-SA-4.0');
  assert.equal(data.fotoPorost.objekty.length,1);
  assert.ok(Math.abs(data.fotoPorost.objekty[0].x-1)<.01);
  assert.ok(data.fotoPorost.volno.has(-5*65536-2));
  assert.equal(pripojDlazdici(data,profil,q),false);
  assert.equal(data.fotoPorost.objekty.length,1);
});

test('Jiný půdorys, jiná verze mapy nebo nejednoznačná budova nepřevezme cizí okna',()=>{
  for(const f of [d=>d.buildings[0].p.reverse(),d=>d.buildings[0].p[2][1]++,
    d=>d.buildings.push({p:pudorys(),h:5})]){
    const d=svet();f(d);
    pripojDlazdici(d,{},balicek());
    assert.equal(d.buildings[0].fotosteny,undefined);
  }
  const d=svet();
  d.buildings[0].h=13;
  pripojDlazdici(d,{},balicek());
  assert.equal(d.buildings[0].h,13);
});

test('Poškozené hodnoty, chybějící licence a jediný pohled se nezanesou ani částečně',async()=>{
  for(const f of [q=>q.verze++,q=>q.prameny.pop(),q=>delete q.prameny[0].licence,
    q=>q.porost[0].z=NaN,q=>q.porost[0].zdroje.fill(zdroje[1]),q=>q.porost[0].delka=900,
    q=>q.domy[0].steny[0].osy.reverse(),q=>delete q.domy[0].steny[0].rady[0].osy]){
    const d=svet(),q=balicek();f(q);
    assert.equal(pripojDlazdici(d,{},q),false);
    assert.deepEqual(d,svet());
  }
  assert.equal(await nactiDlazdici([12,90]),undefined);
});

test('Katalog hledá kolem zaokrouhleného středu dost blízko pro měření z ulice',()=>{
  const a=ramec([40.12519,27.3333]),b=ramec([40.12521,27.3334]);
  assert.equal(a.ulice,b.ulice);
  const [x,z,u,v]=a.ulice.split(',').map(Number);
  assert.ok(Math.abs((x+u)*.5-40.125)<.00001);
  assert.ok(Math.abs((z+v)*.5-27.333)<.00001);
  const [w,h]=zMapy([x,z],[u,v]);
  assert.ok(Math.abs(w-210)<2 && Math.abs(h+210)<2);
});

test('V galerii sedí i natočená kontrolní kamera a půdorys zakrývá vzdálenější otvory',()=>{
  const kamera={heading:90,tilt:10,roll:12,ratio:.625,fov:90,id:pramen(3).id};
  const o={kamera,x:0,y:42,z:0,meta:{}};
  const promitni=objektiv(o);
  assert.deepEqual(promitni(10,42+10*Math.tan(Math.PI/18),0),[480,300]);
  assert.equal(promitni(-10,42,0),undefined);
  Object.assign(kamera,{tilt:0,roll:0,heading:0});
  const data=svet(),q=balicek();
  assert.equal(obrysy(o,q,data).filter(p=>p.druh==='okno').length,3);
  assert.throws(()=>obrysy({...o,kamera:{...kamera,id:zdroje[1]}},q,data),/Kontrolní/);
  data.buildings.push({p:[[-12,-11],[12,-11],[12,-16],[-12,-16]]});
  assert.equal(obrysy(o,q,data).length,0);
});

test('Panorama použije celý snímek, oříznutá náhrada ani cizí adresa do hry nepronikne',async t=>{
  const id=zdroje[0],src='https://panoramax.openstreetmap.fr/derivates/12/34/'+id+'/thumb.jpg';
  const p={id,collection:pramen(1).sada,geometry:{type:'Point',coordinates:[1.2,45.2]},
    properties:{'geovisio:producer':'Test',license:pramen(1).licence,datetime:'2025-02-11T11:00:00Z',
      'view:azimuth':0,'pers:interior_orientation':{sensor_array_dimensions:[4096,2048],field_of_view:360}},
    assets:{thumb:{href:src},sd:{href:'https://example.com/nepouzivat'}}};
  assert.deepEqual(obrazKamery({...kamera(1,0),src}),{url:src,limit:145000,pomer:.625});
  const puvodni={fetch,createImageBitmap:globalThis.createImageBitmap,OffscreenCanvas:globalThis.OffscreenCanvas};
  t.after(()=>{for(const [k,v] of Object.entries(puvodni))if(v===undefined)delete globalThis[k];else globalThis[k]=v});
  const zaznam=[];
  globalThis.fetch=async url=>{
    if(url.includes('/api/search?'))return Response.json({features:[p]});
    zaznam.push(url);
    return new Response(new Uint8Array([255,216,255]),{headers:{'content-type':'image/jpeg'}});
  };
  let vyska=300,zavreno=0;
  globalThis.createImageBitmap=async()=>({width:512,height:vyska,close(){zavreno++}});
  globalThis.OffscreenCanvas=class {
    getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(512*320*4)}}}}
  };
  const nacti=()=>pruzkum(ramec([1.2,45.2]),[1.2,45.2]);
  assert.deepEqual(await nacti(),[]);
  vyska=256;
  const [k]=await nacti();
  assert.equal(k.mesic,2);
  assert.equal(k.detail.length,512*320*4);
  assert.equal(zavreno,2);
  assert.deepEqual(zaznam,[src.replace('thumb','sd'),src.replace('thumb','sd')]);
});
