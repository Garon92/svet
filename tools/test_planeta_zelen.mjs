import test from 'node:test';
import assert from 'node:assert/strict';
import { vyberKmen, cetnost, druhKoruny } from '../assets/planeta/koruny.js';
import { upravPokryv, maskaZahrad, BYDLENI, LES, HRISTE, AREAL, ZAHRADA } from '../assets/planeta/puda.js';

function podklady(size=21) {
  const n=size*size;
  return {size,step:8,heights:new Float32Array(n).fill(5),uziti:new Uint8Array(n),
    rgb:new Uint32Array(n).fill(0x747474),meta:{},roads:[]};
}
const volno=()=>-Infinity, profil={pas:'mirne'};

test('Mezera v korunách mezi domy potřebuje platné výšky i barvu, mapový les zůstane',()=>{
  const d=podklady(),k=new Uint8Array(d.heights.length).fill(10),c=(k.length-1)/2;
  d.uziti.fill(BYDLENI);
  d.uziti[c+1]=LES;
  d.rgb[c-1]=0x4c7732;
  d.rgb[c+2]=0xffffff;
  d.koruna=(x,z)=>x===27 ? undefined : x===35 ? 9 : 0;
  upravPokryv(d,k,volno,profil);
  assert.deepEqual([...k.slice(c-1,c+5)],[30,50,10,10,10,10]);
  assert.ok(d.meta.mezeryKorun>0);
  d.uziti.fill(0);
  k.fill(10);
  upravPokryv(d,k,volno,profil);
  assert.ok(k.every(t=>t===10));
});

test('Ve smíšeném pixelu podpoří odhad zeleně dvě sousední koruny, tyrkys ani písek nestačí',()=>{
  const d=podklady(), k=new Uint8Array(d.rgb.length).fill(50),c=(k.length-1)/2;
  d.rgb.set([0x697362,0x697362,0x697362,0x367b82,0xe6bf73,0x648146,0x324123],c);
  d.koruna=(x,z)=>x<6 || x===8 && z===0 ? 11 : 0;
  upravPokryv(d,k,volno,profil);
  assert.deepEqual([...k.slice(c,c+7)],[30,50,50,50,50,30,30]);
  assert.equal(d.meta.travniky,3);
  assert.equal(d.meta.ortofoto,false);
});

test('Družicová maska respektuje půdorys, hřiště, vodu a chodníky, pod mostem smí růst tráva',()=>{
  const d=podklady(321), k=new Uint8Array(d.rgb.length).fill(50),c=(k.length-1)/2;
  d.rgb.fill(0x649451);
  d.uziti[c-4]=AREAL;
  d.uziti[c-3]=HRISTE;
  d.uziti[c-2]=ZAHRADA;
  k.set([102,80,40,101],c+4);
  d.roads=[{p:[[-80,0],[80,0]],w:6},{p:[[-80,24],[80,24]],w:6,most:true},
    {p:[[900,900],[-900,-900]],w:7},{p:[[90,-180],[90,300]],w:6}];
  upravPokryv(d,k,(x,z)=>x===16 && z===0 ? 14 : -Infinity,profil);
  const a=maskaZahrad(d,k);
  const hodnota=(x,z)=>a[(256+z/2)*512+256+x/2];
  assert.ok(hodnota(0,8)>180 && hodnota(0,24)>180);
  assert.equal(hodnota(0,0),128);
  assert.equal(hodnota(-320,-320),128);
  assert.ok(hodnota(-320,-310)>180);
  assert.equal(hodnota(90,60),128);
  assert.equal(k[c-4],50);
  assert.equal(k[c+2],50);
  assert.equal(k[c-2],30);
  assert.deepEqual([...k.slice(c+4,c+8)],[102,80,40,101]);
  d.roads=[];
  upravPokryv(d,k,(x,z)=>x===16 && z===0 ? 14 : -Infinity,profil);
  const b=maskaZahrad(d,k);
  for(const x of [-32,-24,16,32,40,48,56]) assert.equal(b[256*512+256+x/2],128);
});

test('Bez snímku se nevyrábí jemná maska a bez měření nevznikají mezery v lese',()=>{
  const d=podklady(), k=new Uint8Array(d.rgb.length).fill(10);
  d.uziti.fill(BYDLENI);
  upravPokryv(d,k,volno,profil);
  assert.ok(k.every(t=>t===10));
  d.rgb=undefined;
  d.koruna=()=>0;
  upravPokryv(d,k,volno,profil);
  assert.ok(k.every(t=>t===10));
  assert.equal(maskaZahrad(d,k),undefined);
});

test('Úzká koruna u cesty dovolí vedlejší kandidát jen uvnitř koruny a vlastního dílu',()=>{
  const kmen=(vyska,typ=()=>50,ulice=()=>false,dum=volno)=>
    vyberKmen(1,1,0,0,vyska,typ,()=>3,dum,ulice);
  const rada=(x,z)=>z===1 ? (x>3 ? 9 : x<0 ? 17 : 0) : 0;
  assert.deepEqual(kmen(rada),[3.8,1]);
  assert.deepEqual(kmen(rada,undefined,x=>x>3),[1,1]);
  assert.deepEqual(kmen(rada,undefined,undefined,x=>x>5?9:-Infinity),[1,1]);
  assert.deepEqual(kmen(rada,x=>x>3 ? 102 : 30),[1,1]);
  assert.deepEqual(kmen(x=>x===1 ? undefined : 13),[1,1]);
  assert.deepEqual(kmen(()=>0),[1,1]);
  assert.deepEqual(kmen(()=>12),[1,1]);
});

test('Hustota aleje závisí na podpoře sousedních vzorků a nemění nuly ani zákaz na hřišti',()=>{
  const pocet=(soused,h=13,u)=>cetnost(50,u,h,false,.02,()=>soused,0,0);
  assert.ok(pocet(13)>.6);
  assert.ok(pocet(0)<pocet(13)*.5);
  assert.ok(pocet(13)>pocet(22));
  assert.equal(pocet(13,0),0);
  assert.equal(pocet(13,13,HRISTE),0);
  assert.equal(pocet(13,null),.009);
});

test('Vysoká koruna vymění keř za strom, vysoký smrk zůstane smrkem',()=>{
  // Druh, výška koruny, výšky obou modelů a jejich druhy
  assert.equal(druhKoruny(0,12,[2.4,9],['ker','briza']),1);
  assert.equal(druhKoruny(0,4,[2.4,9],['ker','briza']),0);
  assert.equal(druhKoruny(1,30,[14,9],['listnac','borovice']),0);
  assert.equal(druhKoruny(1,30,[9,14],['listnac','borovice']),1);
  assert.equal(druhKoruny(0,27,[9,12],['smrk','briza']),0);
  assert.equal(druhKoruny(1,27,[12,9],['briza','smrk']),1);
  assert.equal(druhKoruny(0,undefined,[2.4,9],['ker','briza']),0);
});
