import {test} from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import {spojTrasy} from '../assets/planeta/zivot-trasy.js';
import {doprava,pripravVuz} from '../assets/planeta/zivot-doprava.js';
import {zivot} from '../assets/planeta/zivot.js';

const size=65;
const ulice={w:7.5,id:1,trida:'secondary',p:[[-108,0],[108,0]]};
const hrac={x:-11,y:3,z:12,leti:false};
function mesto(trasy) {
  return {origin:[14,50],step:8,size,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
    domy:[],oblast:{vlevo:false,stat:'CZE',biom:4,pas:'mirne'},populace:new Float32Array(32*32).fill(6200),trasy};
}

test('Průběžná ulice přes šev mapy zachová polohu zebry a směr provozu',()=>{
  const levou={...ulice,p:[[-75,0],[0,0]],jednosmerka:1};
  const pravou={...ulice,p:[[90,0],[0,0]],jednosmerka:-1,zebry:{1:[21]}};
  const odbocka={...ulice,p:[[0,0],[0,65]]};
  const spojene=spojTrasy([levou,pravou,odbocka]);
  assert.equal(spojene.length,2);
  assert.deepEqual(spojene[0].p,[[-75,0],[0,0],[90,0]]);
  assert.equal(spojene[0].jednosmerka,1);
  assert.deepEqual(spojene[0].zebry,{2:[69]});
  assert.deepEqual(pravou.zebry,{1:[21]});
  assert.equal(spojTrasy([levou,{...pravou,jednosmerka:1}]).length,2);
  assert.equal(spojTrasy([levou,{...pravou,zakaz:true}]).length,2);
});

function vuz(x,z,dx,dz,trida='minor',typ='auto') {
  const o={typ,x,z,y:3,dx,dz,trasa:{trida,w:6},barva:.38,pruh:1.41,rychlost:8,volne:8,jizda:8,ceka:0};
  pripravVuz(o);
  return o;
}

test('Vůz dává přednost na rovnocenných i hlavních silnicích, pod mostem se nezastaví',()=>{
  const p={...hrac,leti:true};
  for(const vlevo of [false,true]) {
    const a=vuz(-10,0,1,0),b=vuz(0,10,0,-1);
    doprava([a,b],[],p,.04,vlevo);
    assert.ok((vlevo?b:a).tempo<1);
    assert.equal((vlevo?a:b).tempo,1);
    const hlavni=vuz(-10,0,1,0,'primary');
    doprava([b,hlavni],[],p,.04,vlevo);
    assert.equal(hlavni.tempo,1);
    assert.ok(b.tempo<1);
    b.y=9;
    doprava([hlavni,b],[],p,.04,vlevo);
    assert.equal(hlavni.tempo,1);
    assert.equal(b.tempo,1);
  }
});

test('Vozidla drží odstup od stojícího autobusu, kola i hráče',()=>{
  const p={x:0,y:3,z:0};
  const a=vuz(-5,0,1,0),b=vuz(-15,0,1,0),k=vuz(0,-6,0,1,'minor','kolo');
  doprava([b,a,k],[],p,.04,false);
  assert.ok(a.brzdeni && k.brzdeni);
  const bus=vuz(-6,0,1,0,'minor','autobus');
  bus.jizda=bus.volne=0;
  doprava([b,bus],[],{...p,leti:true},.04,false);
  assert.ok(b.tempo<.25 && b.brzdeni);
  assert.equal(bus.tempo,1);
  doprava([b],[],p,.04,false);
  assert.equal(b.tempo,1);
  doprava([b],[],p,.04,false,1);
  assert.ok(b.tempo<1);
});

const matice=new T.Matrix4();
function projdi(scena,navsteva) {
  for(const m of scena.children) for(let i=0;i<m.count;i++) {
    m.getMatrixAt(i,matice);
    assert.ok(matice.elements.every(Number.isFinite));
    navsteva(m.name,matice.elements[12],matice.elements[13],matice.elements[14],m.geometry.attributes,i);
  }
}

test('Člověk se rozhlédne a přejde po pruzích, řidiči ho nechají přejít',()=>{
  const d=mesto([{...ulice,zebry:{1:[108]}},{...ulice,trida:'minor',id:2,p:[[15,-104],[15,108]]}]);
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  let uprostred=0, rozhled=0, brzdi=0, prujezd=0, poloha=0, zmen=0;
  for(let i=0;i<1800;i++) {
    hra.krok(i/25,hrac,8);
    let prechazi=false, vuzNaZebre=false;
    projdi(s,(typ,x,y,z,a,j)=>{
      if(a.gestoZ) {
        if(Math.abs(x)<.75 && Math.abs(z)<3.15) {
          prechazi=true;
          uprostred++;
          if(Math.abs(z)>2.35) {
            if(poloha && Math.sign(z)!==poloha) zmen++;
            poloha=Math.sign(z);
          }
        }
        if(Math.abs(x)<1.15 && Math.abs(z)>3.75 && Math.abs(a.gestoZ.getX(j))>.32) rozhled++;
      } else if(typ==='auto'||typ==='kolo'||typ==='dodavka') {
        if(Math.abs(x)<2.06) vuzNaZebre=true;
        if(Math.abs(x)<16 && a.provozZ.getW(j)===1) brzdi++;
        if(Math.abs(x-15)<3 && Math.abs(z)<3) prujezd++;
      }
    });
    assert.ok(!prechazi || !vuzNaZebre,'Auto a chodec ve stejném průřezu přechodu');
  }
  assert.ok(uprostred>85 && rozhled>6 && zmen>=2 && brzdi>25 && prujezd>5);
  hra.zrus();
});

test('I na úzké cestě se lidé minou s hráčem i se sebou navzájem',()=>{
  const d=mesto([{p:[[-66,0],[66,0]],w:1.55,trida:'path'}]);
  d.vybaveni=[{x:1,z:0,druh:'bollard'}];
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  const p={x:15,y:3,z:0};
  let minuti=0, nej=10, lide=10, sloupek=10;
  for(let i=0;i<1900;i++) {
    hra.krok(i/25,p,8);
    const body=[];
    projdi(s,(typ,x,y,z)=>{
      nej=Math.min(nej,Math.hypot(x-p.x,z));
      sloupek=Math.min(sloupek,Math.hypot(x-1,z));
      for(const [a,b] of body) lide=Math.min(lide,Math.hypot(x-a,z-b));
      body.push([x,z]);
      if(Math.abs(x-p.x)<.14) minuti++;
    });
  }
  assert.ok(minuti>=4 && nej>.63 && lide>.53 && sloupek>.32,JSON.stringify({minuti,nej,lide,sloupek}));
  hra.zrus();
});

test('Na mostě jezdí provoz po mostovce i v místě, kde je pod ní voda',()=>{
  const d=mesto([{...ulice,most:true,niveleta:[9,9]}]);
  d.heights.fill(-7);
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  let vozidel=0;
  for(let i=0;i<65;i++) {
    hra.krok(i/15,hrac,8);
    projdi(s,(typ,x,y,z)=>{
      if(typ==='auto') {
        assert.ok(Math.abs(y-9.054)<.001);
        vozidel++;
      }
    });
  }
  assert.ok(vozidel>60);
  hra.zrus();
});

test('Při současném příjezdu ze čtyř stran nezůstanou všichni stát',()=>{
  for(const dt of [.016,.04,.083]) for(const vlevo of [false,true]) {
    const k=vlevo ? -1.41 : 1.41;
    const vozy=[vuz(-13,k,1,0),vuz(k,13,0,-1),vuz(13,-k,-1,0),vuz(-k,-13,0,1)];
    for(const o of vozy) o.pruh=k;
    for(let t=0;t<20;t+=dt) {
      doprava(vozy,[],{leti:true},dt,vlevo);
      for(const o of vozy) {
        o.jizda=o.tempo*8;
        o.x+=o.dx*o.jizda*dt;
        o.z+=o.dz*o.jizda*dt;
      }
      for(let i=0;i<4;i++) {
        const a=vozy[i], b=vozy[(i+1)%4];
        assert.ok(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))>3.1);
      }
    }
    for(const o of vozy) assert.ok(o.dx*o.x+o.dz*o.z>10);
  }
});

test('Široký pěší most drží lidi uvnitř zábradlí a nepouští auta',()=>{
  const d=mesto([{...ulice,trida:'path',podtrida:'pedestrian',w:9.35,most:true,niveleta:[9,9]}]);
  d.heights.fill(-7);
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  let lide=0;
  for(let i=0;i<220;i++) {
    hra.krok(i/25,{x:0,y:9,z:0},8);
    projdi(s,(typ,x,y,z,a)=>{
      assert.ok(a.gestoZ);
      assert.ok(Math.abs(y-9.048)<.15 && Math.abs(z)<4.33);
      lide++;
    });
  }
  assert.ok(lide>500);
  hra.zrus();
});

test('U neprůchozí zdi se chodec zastaví a vrátí stejnou cestou',()=>{
  const d=mesto([{p:[[-66,0],[66,0]],w:1.55,trida:'path'}]);
  d.domy=[{x0:-25,x1:-22,z0:-3,z1:3,y:9,p:[[-25,-3],[-25,3],[-22,3],[-22,-3]]}];
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  const blizko=new Map();
  let obraceni=0;
  for(let i=0;i<1900;i++) {
    hra.krok(i/25,hrac,8);
    projdi(s,(typ,x,y,z,a,j)=>{
      const id=a.zivot.getZ(j);
      if(Math.abs(x+23.5)<2.45) blizko.set(id,Math.sign(x+23.5));
      if(blizko.has(id) && Math.abs(x+23.5)>6) {
        assert.equal(Math.sign(x+23.5),blizko.get(id));
        blizko.delete(id);
        obraceni++;
      }
    });
  }
  assert.ok(obraceni>=1);
  hra.zrus();
});

test('Cestující nastoupí otevřenými dveřmi na straně chodníku, i vlevo',()=>{
  for(const strana of [-1,1]) {
    const d=mesto([ulice]);
    d.oblast.vlevo=strana<0;
    d.vybaveni=[{x:0,z:strana*4.7,druh:'bus',a:strana,b:0,misto:true,okraj:.95,chodnik:true}];
    const s=new T.Group(), hra=zivot(T,s,d,'online',false);
    let uvnitr=0,stoupa=0,zavreno=0;
    for(let i=0;i<2000;i++) {
      hra.krok(i/20,hrac,14.5);
      const bus=s.getObjectByName('autobus'), cestujici=s.getObjectByName('ceka');
      if(!bus?.count || !cestujici?.count) {
        if(uvnitr && bus?.count) zavreno++;
        continue;
      }
      bus.getMatrixAt(0,matice);
      const x=matice.elements[12],z=matice.elements[14];
      cestujici.getMatrixAt(0,matice);
      const napric=(matice.elements[14]-z)*strana;
      assert.ok(Math.hypot(matice.elements[12],matice.elements[14]-strana*4.7)>.31);
      if(Math.abs(x+2.51)>.01 || napric>1.4) continue;
      assert.ok(Math.abs(matice.elements[12]-x-3.176)<.018);
      if(napric>1.1) {
        assert.ok(bus.geometry.attributes.provozZ.getZ(0)>.95);
        stoupa++;
      } else {
        assert.ok(matice.elements[13]>3.32 && napric>.35, JSON.stringify({napric,y:matice.elements[13],i}));
        if(napric<.361) assert.ok(Math.abs(matice.elements[13]-3.429)<.01);
        uvnitr++;
      }
    }
    assert.ok(stoupa>2 && uvnitr>10 && zavreno>20);
    hra.zrus();
  }
});

test('Volný výhled na přechod zůstane i mezi zaparkovanými auty',()=>{
  const d=mesto([{...ulice,w:9,rady:[2.05,.9,2.05,.9],p:[[-108,0],[-1,0],[108,0]],zebry:{2:[1]}}]);
  d.domy=Array.from({length:11},(_,i)=>{
    const x=i*20-104;
    return {x0:x,x1:x+12,z0:13,z1:28,y:14,p:[[x,13],[x,28],[x+12,28],[x+12,13]]};
  });
  const s=new T.Group(), hra=zivot(T,s,d,'online',false);
  let stoji=0;
  hra.krok(4,hrac,12);
  projdi(s,(typ,x)=>{
    if(typ!=='stani') return;
    assert.ok(Math.abs(x)>=5.6);
    stoji++;
  });
  assert.ok(stoji>2);
  hra.zrus();
});

test('Po stejné cyklostezce jezdí více kol u místních stojanů',()=>{
  function jizdy(stojany) {
    const d=mesto([{...ulice,trida:'path',podtrida:'cycleway',w:2.5}]);
    if(stojany) d.vybaveni=[-40,-10,10,40,58].map(x=>({x,z:4,druh:'bicycle_parking'}));
    const s=new T.Group(), hra=zivot(T,s,d,'online',false);
    hra.krok(0,hrac,8);
    const kola=s.getObjectByName('kolo'), k=kola.count;
    assert.ok(k>0);
    const barva=kola.geometry.attributes.zivot.getZ(0);
    const otocka=kola.geometry.attributes.zivot.getX(0);
    hra.krok(.1,hrac,8);
    const attr=kola.geometry.attributes.zivot;
    const i=Array.from({length:kola.count},(_,i)=>i).find(i=>attr.getZ(i)===barva);
    assert.ok(Math.abs(attr.getX(i)-otocka)>.3);
    hra.zrus();
    return k;
  }
  assert.ok(jizdy(true)>jizdy(false));
});
