import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zarustani } from '../assets/planeta/nalety.js';
import { stromoradi } from '../assets/planeta/aleje.js';
import { rozdelPatra, dosahPatra, podrobnyDil } from '../assets/planeta/patro-lesa.js';
import { roztridByliny, detaily, dosahBylin } from '../assets/planeta/podrost.js';
import { HRISTE, PARK, ZAHRADA } from '../assets/planeta/puda.js';
import { strom } from '../assets/planeta/vegetace.js';

const profil={pas:'mirne',hranice:1400};
function vyrez(size=11,povrch=30) {
  const n=size*size;
  return {size,step:8,waterLevel:0,origin:[0,0],spawn:[0,0],meta:{},
    heights:new Float32Array(n).fill(2),kod:new Uint8Array(n).fill(povrch),
    uziti:new Uint8Array(n),porostMapy:new Uint8Array(n),rgb:new Uint32Array(n)};
}

test('Louka zůstane volná, křoví a skupiny nízkých korun doplní nálet',()=>{
  const d=vyrez();
  const stred=()=>zarustani(d,profil,d.kod)[60];
  assert.equal(stred(),0);
  d.porostMapy[60]=1;
  assert.equal(stred(),0);
  d.porostMapy[60]=2;
  assert.ok(stred()>120);
  d.porostMapy.fill(0);
  d.nizkaKoruna=(x,z)=>x===0 && z===0?2:0;
  assert.equal(stred(),0);
  d.nizkaKoruna=()=>2;
  assert.ok(stred()>90);
  for(const u of [HRISTE,ZAHRADA,PARK]){d.uziti[60]=u;assert.equal(stred(),0);}
  d.uziti[60]=0;
  for(const k of [40,41,50,80,101,102]){d.kod[60]=k;assert.equal(stred(),0);}
  d.kod[60]=30;
  d.heights[60]=-.1;assert.equal(stred(),0);
  d.heights[60]=5;d.waterLevel=1398;assert.equal(stred(),0);
});

test('Opuštěná parcela dostane keře až s dokladem zeleně',()=>{
  const d=vyrez(11,50);
  d.porostMapy[60]=3;
  d.rgb[60]=0xaaaaaa;
  assert.equal(zarustani(d,profil,d.kod)[60],0);
  d.rgb[60]=0x46aa21;
  assert.ok(zarustani(d,profil,d.kod)[60]>80);
  d.rgb[60]=0xaaaaaa;
  d.nizkaKoruna=()=>2;
  assert.ok(zarustani(d,profil,d.kod)[60]>160);
  assert.equal(zarustani(d,{...profil,pas:'tundra'},d.kod)[60],0);
});

function dreviny(d,omezeni={}) {
  const body=[];
  const podklad={teren:()=>2,strecha:()=>0,uCesty:()=>false,typ:()=>d.kod[0],...omezeni};
  stromoradi(d,{...profil},podklad,(...p)=>body.push(p));
  return body;
}

test('Dvě řady venkovských stromů sledují výšku korun a vynechají kolize',()=>{
  const d=vyrez(81);
  d.roads=[{p:[[-210,0],[210,0]],w:8,trida:'primary'}];
  d.koruna=()=>0;
  assert.equal(dreviny(d).length,0);
  d.koruna=(x,z)=>Math.abs(z)>=12 && Math.abs(z)<=19 && Math.abs(x)<211?11:0;
  const omezeni={uCesty:(x,z)=>Math.abs(z)<5||Math.abs(x)<11,strecha:x=>x>185?5:0,
    obsazeno:x=>x<-169};
  const body=dreviny(d,omezeni);
  assert.deepEqual(body,dreviny(d,omezeni));
  for(const str of [-1,1])assert.ok(body.filter(p=>p[2]*str>12).length>=19);
  for(const [x,y,z,v] of body){
    assert.ok(x>=-169 && x<=185 && Math.abs(x)>=11 && y===2);
    assert.ok(v>=11 && v<=13 && d.koruna(x,z)===11);
  }
  assert.equal(d.meta.alejeKoruny,body.length);
});

test('Dlážděná plocha bez os cesty vyžaduje několik sousedních vzorků koruny',()=>{
  const d=vyrez(11,102);
  d.koruna=(x,z)=>x===10 && z===10?8:0;
  assert.equal(dreviny(d).length,0);
  d.koruna=(x,z)=>Math.abs(x-10)<4 && Math.abs(z-10)<4?8:0;
  assert.ok(dreviny(d).length>0);
  d.uziti.fill(HRISTE);
  assert.equal(dreviny(d).length,0);
});

test('Nízké patro má malé samostatné buňky a zachovává polohu i při změně detailu',()=>{
  const les=[-70,2,0,1,0,5,.3, -4,2,0,1,0,5,.3, 92,2,0,1,0,5,.6, -2,2,0,1,0,0,.2];
  const blizko=Array.from(rozdelPatra(les,true,true));
  assert.deepEqual(blizko.map(s=>s.typ),[9,9,5,0]);
  assert.deepEqual(blizko.map(s=>s.male),[true,true,true,false]);
  assert.deepEqual(Array.from(rozdelPatra(les,true,false)).flatMap(s=>s.indexy),[0,7,14,21]);
  for(let u=0;u<=2;u++) assert.ok(dosahPatra(u)>=3*dosahBylin(u,true));
  const oblast={pas:'tropy',dalsiStromy:{5:'ker',8:'listnac'},stromy:['prales','palma'],kapradi:true};
  for(const u of [false,true])for(const i of [5,8]){
    const g=strom(i,u,oblast);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.index.count<=3*(i===5?22:200));
    g.dispose();
  }
});

test('Detail dorazí i při příchodu k rohu, před hranicí prolnutí, bez trvalého načtení sousedů',()=>{
  for(let u=0;u<=2;u++){
    for(let i=0;i<200;i++){
      const x=-dosahPatra(u)*Math.cos(i*.0079);
      const z=-dosahPatra(u)*Math.sin(i*.0079);
      assert.ok(podrobnyDil(0,0,x,z,256,u,false));
    }
    assert.ok(!podrobnyDil(0,0,-235,0,256,u,true));
  }
});

test('Detail rostlin zůstává na místě, po naplnění rozpočtu se zkrátí pouze dosah',()=>{
  const scena=new T.Group();
  const d=detaily(scena,{pas:'tropy',prales:true});
  const zlomek=[-2,3,-4,2,0,5,.5, 1,3,118,2,0,5,.6];
  assert.equal(roztridByliny(zlomek).size,2);
  const dily=new Map([[1,{detailZeme:Float32Array.from(zlomek)}]]);
  d.krok(new T.Vector3(),dily,0,2);
  const sit=scena.children[0],m=new T.Matrix4(),n=new T.Matrix4();
  sit.getMatrixAt(0,m);
  d.krok(new T.Vector3(8,0,3),dily,0,2);
  sit.getMatrixAt(0,n);
  assert.equal(sit.count,1);assert.deepEqual(m,n);
  const davka=[];
  for(let i=0;i<620;i++)davka.push(i*.065,2,0,1,0,5,.6);
  dily.set(1,{detailZeme:Float32Array.from(davka)});
  d.obnov();d.krok(new T.Vector3(),dily,0,2);
  assert.equal(sit.count,sit.instanceMatrix.count);
  const dosah=sit.geometry.attributes.dosahDruhu;
  assert.equal(dosah.meshPerAttribute,sit.instanceMatrix.count);
  assert.ok(dosah.getX(0)>20 && dosah.getX(0)<35);
  d.krok(new T.Vector3(0,200,0),dily,200,2);
  assert.equal(sit.visible,false);
  d.zrus();assert.equal(scena.children.length,0);
});
