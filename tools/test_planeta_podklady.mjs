import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { meze } from '../assets/planeta/prostor.js';
import { rozpoznej } from '../assets/planeta/objevy.js';
import { popisDomu, puvodVysky, stavPodkladu, vyskyPobliz } from '../assets/planeta/podklady.js';
import { mapaPuvodu } from '../assets/planeta/puvod.js';

test('Plné pokrytí neslibuje přesnost. Mezera, omezení výkonu a záloha mají vlastní popis',()=>{
  const text=meta=>stavPodkladu({meta}).text;
  assert.equal(text(),'Mapa a odhady');
  assert.equal(text({vectorTiles:4,vectorLoaded:4}),text());
  assert.equal(text({vectorTiles:4,vectorLoaded:2,limited:true}),'V mapě jsou mezery');
  assert.equal(text({vectorTiles:4,vectorLoaded:0}),'Chybí podrobná mapa');
  assert.equal(text({zaloha:true,limited:true}),'Jen hrubá mapa');
  assert.equal(text({limited:true}),'Zjednodušená mapa');
  assert.equal(text({domy:{vynechano:1}}),'Zjednodušená mapa');
});

test('Počítáme jen stavby v dosahu, včetně dlouhé zdi, bez budov za rohem a velkého dvora',()=>{
  const dum=(p,zdroj)=>({p,...meze(p),zdroj});
  const p=[[145,-80],[200,-80],[200,100],[145,100]];
  const domy=[{...dum(p,'vyska'),vyskaOSM:22},dum(p,'patra'),dum(p,'dmp'),dum(p,'openBuildings'),
    dum(p,'snimky'),dum(p,'podobne'),dum(p,'model'),dum(p,'ghsl'),dum(p,'odhad'),
    dum([[120,120],[120,170],[180,120]],'vyska'),
    {...dum([[-200,-200],[200,-200],[200,200],[-200,200]],'odhad'),diry:[[[-180,-180],[180,-180],[180,180],[-180,180]]]}];
  assert.deepEqual(vyskyPobliz(domy,{x:0,z:0}),{zapis:1,odvozeno:4,odhad:4});
  assert.deepEqual(vyskyPobliz(domy,{x:401,z:0}),{zapis:0,odvozeno:0,odhad:0});
  assert.equal(puvodVysky({zdroj:'model',vyskaOSM:11}),'odhad');
  assert.match(popisDomu({zdroj:'podobne',vzorky:6}),/podobných.*6/);
  assert.match(popisDomu({zdroj:'odhad',odvozenyTvar:true}),/odhadla.*věž/);
});

test('Fialová patra, oranžový odhad z okolí a zvýraznění po mostovce nad řekou',()=>{
  const scena=new T.Scene();
  const data={size:3,step:16,heights:new Float32Array(9).fill(-10),
    domy:['patra','podobne'].map((zdroj,i)=>({zdroj,p:[[0,1],[5,1],[5,7],[0,7]],y:5+i})),
    trasy:[{p:[[-12,0],[12,0]],w:3,niveleta:[7,9]}]};
  const vrstva=mapaPuvodu(T,scena,data,false);
  const {color,position}=scena.children[0].children[0].geometry.attributes;
  assert.equal(new T.Color().fromBufferAttribute(color,0).getHex(),0xa6a1ff);
  assert.equal(new T.Color().fromBufferAttribute(color,4).getHex(),0xffad43);
  for(let i=8;i<position.count;i++) assert(Math.abs(position.getY(i)-8.21-position.getX(i)/12)<.001);
  vrstva.zrus();
});

test('Průzkum mostu rozlišuje mapovou osu a odhadnuté části konstrukce',()=>{
  const scena=new T.Scene(), kamera=new T.PerspectiveCamera(60,1,.1,100);
  const sit=new T.Mesh(new T.PlaneGeometry(10,10),new T.MeshBasicMaterial());
  sit.position.z=-5;
  const most={od:0,do:2,druh:'most',koleje:true,zakaz:true,prihrada:true};
  sit.userData={druh:'stavba',predmety:[most]};
  scena.add(sit);
  scena.updateMatrixWorld(true);
  const cti=()=>rozpoznej(scena,kamera,0,0,{domy:[],size:3,step:8,waterLevel:0},{});
  assert.equal(cti().nazev,'Železniční most');
  assert.match(cti().puvod,/příhrady doplnila hra/);
  Object.assign(most,{koleje:false,prihrada:false,zObrysu:true,zavesy:true});
  assert.match(cti().puvod,/obrysem.*lana doplnila hra/);
  most.od=2;
  assert.equal(cti().id,'cesta');
});
