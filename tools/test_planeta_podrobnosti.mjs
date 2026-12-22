// node --test tools/test_planeta_podrobnosti.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateSync, gunzipSync } from 'node:zlib';
import { rozbalBlok } from '../assets/planeta/komprese.js';
import { planCHM } from '../assets/planeta/chm.js';
import { oblastCZ, rozbalCZ } from '../assets/planeta/cz-vyskopis.js';
import { cestaGEM } from '../assets/planeta/gem.js';
import { bunkaS2, utm, poleF32 } from '../assets/planeta/open-buildings.js';
import { podrobnosti, zpresniTeren, vynechOsamele, srazTrny, odhadStrechy, dokonciPodrobnosti, dokonciVypravu } from '../assets/planeta/podrobnosti.js';
import { vyrezSouboru } from '../assets/planeta/vyrezy.js';
import { porost } from '../assets/planeta/porost.js';

const data=s=>readFileSync(new URL('../data/'+s,import.meta.url));
const maska=s=>gunzipSync(data('planeta/'+s+'.bin'));

test('Souřadnice UTM a S2 v obou polokoulích souhlasí s veřejnými manifesty',()=>{
  const soubory=maska('open-buildings/v1-2023');
  assert.equal(soubory.length,13988*10);
  const skupiny=new Set();
  for(let i=0;i<soubory.length;i+=10) {
    skupiny.add(soubory.readUIntLE(i+2,3));
    assert(soubory.readUInt16LE(i+8)>0);
  }
  for(const [bod,s2,x,y] of [
    [[-43.18,-22.95],0x00994,686606.996212,7460859.277365],
    [[76.26,9.97],0x3b084,638113.52377,1102358.545775],
    [[31.13,29.99],0x14584,319608.606,3319149.046],
    [[36.817,-1.286],0x182f4,257088.416,9857754.227],
  ]) {
    assert.equal(bunkaS2(bod),s2);
    assert(skupiny.has(s2));
    const [u,v]=utm(bod);
    assert(Math.hypot(u-x,v-y)<.01);
  }
});

test('CHMv2 vybírá jen existující soubory včetně okrajů a datové hranice',()=>{
  const pokryti=maska('chm-v2');
  assert.equal(pokryti.length,1024*128);
  let pocet=0;
  for(let v of pokryti) for(;v;v&=v-1) pocet++;
  assert.equal(pocet,213109);
  for(const [bod,klic] of [[[2.294,48.857],'1202200110'],[[36.817,-1.286],'3001101022']]) {
    const plan=planCHM(bod,pokryti);
    assert.equal(plan.blizko,0);
    assert.equal(planCHM(bod,pokryti,true).blizko,1);
    assert.equal(plan.soubory.length,1);
    assert(plan.soubory[0].url.endsWith('/'+klic+'.tif'));
  }
  assert.equal(planCHM([179.999,0],pokryti).soubory.length,0);
  const s=planCHM([179.999,0],pokryti.fill(255)).soubory;
  assert.equal(s.length,4);
  assert.deepEqual(new Set(s.map(v=>v.x)),new Set([1023,0]));
  for(const soubor of s) for(const r of soubor.radky.values()) {
    assert(r.bloky.every(b=>b.idx>=0 && b.idx<(64>>r.uroven)**2));
  }
});

test('Dostupnost GEM-15 a obálka českého výškopisu',()=>{
  const zony=maska('gem-15-v1.1');
  assert.equal(zony.length,360*180);
  assert.equal(zony.filter(Boolean).length,13485);
  assert.equal(zony[180-44+(90-23)*360],123);
  assert(decodeURIComponent(cestaGEM(-44,-23)).includes('gem-15_v1.1.0/m30_m50/wm44sm23/dtm/zall/mosaic.tif'));
  const cesko=JSON.parse(data('staty_hruby.json')).features.find(f=>f.properties.id==='CZE');
  assert(cesko.geometry.coordinates[0].every(oblastCZ));
  assert.equal(oblastCZ([16.37,48.21]),false);
  assert.throws(()=>rozbalCZ(new ArrayBuffer(16),384,'F32',[]));
});

test('TIFF Predictor 3 na přechodu řádků, zkrácené a příliš velké výstupy',async()=>{
  const a=new Uint8Array(512*2048);
  for(let i=0;i<a.length;i+=2048) {
    a.fill(0x40,i,i+512);
    a.fill(0xf0,i+512,i+1024);
    if(i===2048) a[i+512]=0x20;
    for(let j=i+2047;j>i;j--) a[j]-=a[j-1];
  }
  const b=deflateSync(a), vysky=await poleF32(b);
  assert.equal(vysky[0],7.5);
  assert.equal(vysky[512],2.5);
  assert.equal(vysky.at(-1),7.5);
  assert.equal(await rozbalBlok(b,20),undefined);
  assert.equal(await rozbalBlok(b,a.length+1),undefined);
});

const dum=()=>({p:[[0,0],[20,0],[20,20],[0,20]],h:5});
const scena=()=>({size:21,step:8,heights:new Float32Array(441).fill(100),
  buildings:[dum(),{...dum(),mereni:true}],cover:new Uint8Array(441).fill(10),meta:{}});
test('Střecha respektuje přímé údaje, průchody, nádvoří i slabou shodu',()=>{
  for(const k of ['mereni','vyskaOSM','spodek','levels','greenhouse','fotoVyska','kamen']) {
    assert.equal(odhadStrechy({...dum(),[k]:1},()=>18,2),undefined);
  }
  assert.equal(odhadStrechy(dum(),(x)=>x>10 ? 20 : 6,2),undefined);
  assert.equal(odhadStrechy(dum(),(x)=>x>10 ? 20 : undefined,2),undefined);
  const b={...dum(),diry:[[[2,2],[18,2],[18,18],[2,18]]]};
  assert.equal(odhadStrechy(b,(x,z)=>x>2&&x<18&&z>2&&z<18 ? 6 : 20,2),20);
});

test('Přechod z DMR do základní výšky a mezery mezi CHM a českým DMP',()=>{
  const d=scena();
  zpresniTeren(d,{teren:x=>x>0 ? 108 : undefined,nadZemi:()=>14,krok:2,koruna:x=>x===8 ? 0 : undefined});
  assert.deepEqual([...d.heights.slice(220,230)],[100,101,102,103,104,105,106,107,108,108]);
  dokonciPodrobnosti(d);
  assert.equal(d.meta.dmpDomy,1);
  assert.equal(d.buildings[0].h,14);
  assert.equal(d.buildings[1].h,5);
  assert.equal(d.koruna(8,0),0);
  assert.equal(d.koruna(16,0),14);
  d.cover[222]=50;
  assert.equal(d.koruna(16,0),undefined);
});

test('Google vyplní chybějící údaje, výprava si ponechá vlastní podklad',()=>{
  const d=scena();
  zpresniTeren(d,{gem:true,teren:()=>-23,budova:()=>16});
  dokonciPodrobnosti(d);
  assert.equal(d.heights[220],-23);
  assert.equal(d.meta.gem15,true);
  assert.equal(d.meta.openBuildings,1);
  assert(d.buildings[0].openBuildings);
  const e=scena();
  dokonciVypravu(e,e.meta,{koruna:()=>22,teren:()=>43,budova:()=>40});
  assert.equal(e.koruna(0,0),22);
  assert.equal(e.heights[220],100);
  assert.equal(e.buildings[0].h,5);
});

test('Osamělé body mezi dírami se nepoužijí, souvislá plocha ano',()=>{
  const n=41, ok=new Uint8Array(n*n);
  // Levá půlka je platná. Vpravo zbyl jediný bod a pruh široký tři body.
  for(let i=0;i<ok.length;i++) if(i%n<20 || i%n>29 && i%n<33 || i===5*n+26) ok[i]=8;
  const male=ok.slice(), velke=ok.slice();
  vynechOsamele(male,n,3);
  vynechOsamele(velke,n,8);
  assert.equal(male[5*n+26],0);
  assert.equal(velke[20*n+31],0,'úzký pruh ve velehorách');
  for(const o of [male,velke]) for(let y=0;y<n;y++) for(let x=0;x<20;x++) assert.equal(o[y*n+x],8,'rovný okraj '+[x,y]);
  const cele=new Uint8Array(n*n).fill(8);
  vynechOsamele(cele,n,8);
  assert(cele.every(v=>v===8),'bez děr se nic nemění');
});

test('Trn u okraje díry klesne k okolí, skutečná skála dál od ní zůstane',()=>{
  const n=31, h=Float32Array.from({length:n*n},(_,i)=>100+i%n), ok=new Uint8Array(n*n).fill(8);
  const u=8*n+8, dal=22*n+22;
  h[u]=180;h[dal]=180;ok[8*n+10]=0;
  srazTrny(h,ok,n);
  // Tři body od trnu je terén ve výšce 111 m.
  assert.equal(h[u],115);
  assert.equal(h[dal],180);
  assert.equal(h[8*n+7],107);
});

test('Ve velehorách s většinou děr zůstane základní výškopis',()=>{
  const hory=strme=>{ const d=scena(); d.heights=Float32Array.from({length:441},(_,i)=>i%21*strme); return d; };
  const teren=podil=>x=>x<-80+160*podil ? 5000 : undefined;
  const d=hory(40), pred=[...d.heights];
  zpresniTeren(d,{gem:true,teren:teren(.3)});
  assert.deepEqual([...d.heights],pred);
  assert(!d.meta.gem15,'zdroj se neuvede');
  // Většina bodů platí, nebo je krajina nízká: podrobnější model se použije.
  const e=hory(40);
  zpresniTeren(e,{gem:true,teren:teren(.8)});
  const f=hory(4);
  zpresniTeren(f,{gem:true,teren:teren(.3)});
  for(const v of [e,f]) { assert.equal(v.heights[210],5000); assert(v.meta.gem15); }
});

test('Při úspoře dat a offline neproběhne ani místní dotaz', async t=>{
  const stary=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  t.after(()=>stary ? Object.defineProperty(globalThis,'navigator',stary) : delete globalThis.navigator);
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response('chyba'));
  for(const value of [{onLine:false},{connection:{saveData:true}}]) {
    Object.defineProperty(globalThis,'navigator',{value,configurable:true});
    assert.equal(await podrobnosti([14.42,50.08]),undefined);
  }
  assert.equal(fetch.mock.callCount(),0);
});

test('Zamítnutí celé klonované odpovědi nečeká na zpracování druhé větve', {timeout:1000}, async t=>{
  const r=new Response('chybná odpověď');
  t.mock.method(globalThis,'fetch',async()=>r.clone());
  await assert.rejects(vyrezSouboru('https://example.invalid/a?alt=media',0,10),/část archivu/);
  assert.equal(await r.text(),'chybná odpověď');
});

test('Úsporný režim vynechá oba zdroje Googlu a použije menší český rastr', async t=>{
  const stary=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  t.after(()=>stary ? Object.defineProperty(globalThis,'navigator',stary) : delete globalThis.navigator);
  Object.defineProperty(globalThis,'navigator',{value:{deviceMemory:2},configurable:true});
  const adresy=[];
  t.mock.method(globalThis,'fetch',async url=>{
    adresy.push(new URL(url));
    return new Response('',{status:404});
  });
  assert.equal(await podrobnosti([36.817,-1.286]),undefined);
  assert.equal(adresy.length,1);
  assert(adresy[0].pathname.endsWith('/chm-v2.bin'));
  assert.equal(await podrobnosti([14.42,50.08]),undefined);
  assert.equal(adresy.find(u=>u.pathname.includes('/dmp/')).searchParams.get('size'),'768,768');
});

test('GLAD lze vynechat jedině s úplnými korunami a souvislým WorldCover', async t=>{
  const rgba=new Uint8ClampedArray(384*384*4);
  for(let i=0;i<rgba.length;i+=4) { rgba[i+1]=100; rgba[i+3]=255; }
  const puvodni={createImageBitmap:globalThis.createImageBitmap, OffscreenCanvas:globalThis.OffscreenCanvas};
  t.after(()=>{for(const [k,v] of Object.entries(puvodni)) {
    if (v===undefined) delete globalThis[k];
    else globalThis[k]=v;
  }});
  globalThis.createImageBitmap=async()=>({width:384,height:384,close(){}});
  globalThis.OffscreenCanvas=class {
    getContext() { return {drawImage(){},getImageData(){return {data:rgba};}}; }
  };
  let glad=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(String(url).includes('terrascope')) return new Response('png',{headers:{'content-type':'image/png'}});
    glad++;
    return new Response('',{status:404});
  });
  const d={size:321,step:8,origin:[14.42,50.08],heights:new Float32Array(321*321).fill(10),
    cover:new Uint8Array(321*321),meta:{plnaCHM:true}};
  await porost(d);
  assert.equal(glad,0);
  assert(d.cover.every(v=>v===10));
  d.meta.plnaCHM=false;
  await porost(d);
  assert(glad>0);
  glad=0;
  d.meta.plnaCHM=true;
  rgba[(192*384+192)*4+3]=0;
  await porost(d);
  assert(glad>0);
});
