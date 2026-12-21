import test from 'node:test';
import assert from 'node:assert/strict';
import { vyrovnej,vzorkyZeme,paletaZeme,barvaPobliz } from '../assets/planeta/foto-povrch.js';
import { rozlisVrstvy } from '../assets/planeta/vrstvy-zeme.js';
import { nacti } from '../assets/planeta/snimky.js';
import { predCilem } from '../assets/planeta/meritko.js';
import fototest from './planeta_vyhledy.cjs';

test('U nakloněného panoramatu vrátí vzorek skutečný horizont a otočení změní azimut',()=>{
  const k={pano:true,zaber:2*Math.PI,pomer:.5,sirka:360,vyska:180,sklon:Math.PI/18,otoceni:0,
    heading:308,key:'pano',tilt:10,roll:0};
  const obr=new Uint8ClampedArray(360*180*4);
  for(let i=0;i<360*180;i++)obr[i*4]=Math.floor(i/360);
  assert.equal(vyrovnej({...k,sklon:0},obr),obr);
  const a=vyrovnej(k,obr);
  assert.equal(a[(90*360+180)*4],100);
  assert.equal(a[(90*360)*4],80);
  const boky=fototest.boky(k);
  assert.deepEqual(boky.map(a=>a.heading),[38,128,218]);
  assert.ok(boky.every(q=>q.tilt===0 && q.vyrez.sklon===10));
  assert.deepEqual(fototest.boky({...k,pano:false}),[]);
});

test('Dodatečný rozhled otáčí pouze směr hry, panoramata mají vlastní fotografické výřezy',()=>{
  const k={key:'bod',lon:12.34,lat:3.34,fov:66,heading:351.5,tilt:3,roll:-2,height:1.65};
  const pohledy=fototest.rozhled(k);
  assert.deepEqual(pohledy.map(p=>p.heading),[351.5,36.5,81.5,126.5,171.5,216.5,261.5,306.5]);
  assert.equal(new Set(pohledy.map(p=>p.key)).size,8);
  assert.ok(pohledy.every(p=>p.lon===k.lon&&p.lat===k.lat&&p.roll===-2&&p.tilt===3&&p.fov===66&&p.height===1.65));
  assert.deepEqual(fototest.rozhled({...k,pano:true}),[]);
});

test('Odstín vozovky vyžaduje dvě nezávislá místa, nezmění jiný povrch ani vzdálenou ulici',()=>{
  const snimek=(x,r,g,b)=>{
    const detail=new Uint8ClampedArray(512*320*4);
    for(let i=0;i<detail.length;i+=4){detail[i]=r;detail[i+1]=g;detail[i+2]=b;detail[i+3]=255;}
    const k={x,z:1,odchylka:4,detail,sirka:512,vyska:320,zaber:1.6,pomer:.625,smer:0};
    return {x,z:1,udaje:{id:String(x)},vzorky:vzorkyZeme(k)};
  };
  const a=snimek(0,164,132,106),b=snimek(12,172,140,110),m=()=>102,c=()=>true;
  assert.equal(snimek(0,89,172,72).vzorky.length,0);
  assert.deepEqual(paletaZeme([a],m,c,[]),[]);
  assert.deepEqual(paletaZeme([a,snimek(.5,165,133,109)],m,c,[]),[]);
  assert.deepEqual(paletaZeme([a,snimek(10,95,95,95)],m,c,[]),[]);
  const prameny=[],paleta=paletaZeme([a,b],m,c,prameny);
  assert.equal(prameny.length,2);
  const mat=0x9c9c9c;
  assert.equal(barvaPobliz(paleta,5,0,'namesti',mat),mat);
  assert.equal(barvaPobliz(paleta,80,0,'vozovka',mat),mat);
  const barva=barvaPobliz(paleta,5,0,'vozovka',mat);
  assert.ok((barva>>16)>(barva&255)+20);
});

test('Binární odpověď u náhledu musí začínat jako JPEG a nesmí překročit rozpočet',async()=>{
  const dobre='data:application/octet-stream;base64,/9j/AAAA';
  const chyba='data:binary/octet-stream;base64,Zm9v';
  const a=await nacti(dobre,undefined,16,'image/jpeg');
  assert.equal(a.type,'image/jpeg');
  await assert.rejects(()=>nacti(chyba,undefined,16,'image/jpeg'));
  await assert.rejects(()=>nacti(dobre,undefined,2,'image/jpeg'));
  await assert.rejects(()=>nacti(dobre,undefined,16,'image/png'));
});

test('Stejně široké souběžné cesty v různých dílech nemají stejnou hloubku',()=>{
  const ulice=x=>({x,z:-15,dx:1,dz:31,len:Math.hypot(1,31),w:6});
  const t=[ulice(1),ulice(3),ulice(6),ulice(800)];
  const p={typ:'parking',x0:-5,x1:9,z0:0,z1:30};
  const dily=[{cesty:t.slice(0,2)},{cesty:t.slice(2),arealy:[p]}];
  rozlisVrstvy(dily);
  const vrstvy=t.map(s=>s.vrstva);
  assert.equal(new Set([p.vrstva,...vrstvy.slice(0,3)]).size,4);
  assert.equal(vrstvy[3],1);
  rozlisVrstvy(dily.reverse());
  assert.deepEqual(t.map(s=>s.vrstva),vrstvy);
});

test('Přechod k průchodu ověří cestu do vstupu a nesmí vzít bod na střeše či ve vodě',()=>{
  const data={size:3,step:128,heights:Array(9).fill(10)};
  const f={p:{x:-40,z:2},zem:()=>10,strop:()=>Infinity};
  const c={typ:'pruchod',x:10,z:10,dx:0,dz:-1};
  const a=predCilem(data,f,c);
  assert.ok(a && a.z>10 && a.smer===0);
  f.zem.nadVodou=()=>true;
  assert.equal(predCilem(data,f,c),undefined);
  f.zem=()=>22;
  assert.equal(predCilem(data,f,c),undefined);
  f.zem=()=>10;
  f.zem.naraz=(x,z)=>z<10.1;
  assert.equal(predCilem(data,f,c),undefined);
});
