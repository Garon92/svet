import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { postoj } from '../assets/planeta/kroky.js';
import { POSTAVA } from '../assets/planeta/meritko.js';
import { smerMobiliaru, mobiliar } from '../assets/planeta/mobiliar.js';
import { zivot } from '../assets/planeta/zivot.js';
import { modelZivota } from '../assets/planeta/zivot-modely.js';
import { postavCloveka } from '../assets/planeta/zivot-lide.js';
import { zastavky } from '../assets/planeta/zivot-linky.js';
import { prostredi, smerZvuku, strana } from '../assets/planeta/zvuk-prostor.js';

const blizko=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance, a+' ≠ '+b);
function ulice(vlevo=false) {
  const size=65;
  return { origin:[14,50], step:8, size, heights:new Float32Array(size**2).fill(3),
    kod:new Uint8Array(size**2).fill(50), domy:[], oblast:{vlevo},
    trasy:[{p:[[-108,0],[-13,0],[0,0],[108,0]],w:7.5,id:1,trida:'secondary'}],
    vybaveni:[{x:0,z:vlevo?-4.7:4.7,druh:'bus',a:vlevo?-1:1,b:0,misto:true,okraj:.95,chodnik:true}] };
}

test('Kotník, koleno a chodidlo při chůzi a běhu oběma směry',()=>{
  for(const oblek of [true,false]) for(const sprint of [0,.5,1]) for(const smer of [1,-1]) {
    const nohy=[{},{}], krok=oblek ? .73+sprint*.36 : .682+sprint*.358;
    const a=oblek ? POSTAVA.stehno : .432, b=oblek ? POSTAVA.holen : .395;
    const bota=oblek ? POSTAVA.chodidlo : .088;
    for(let i=0;i<200;i++) {
      const h=postoj(nohy,i/200,1,sprint,smer,krok,0,oblek);
      for(const n of nohy) {
        const k=n.stehno+n.ohyb;
        assert.ok(n.ohyb<=0);
        blizko(-a*Math.sin(n.stehno)-b*Math.sin(k),n.z);
        blizko(h-a*Math.cos(n.stehno)-b*Math.cos(k),n.y);
        const hrana=n.bota<0 ? (oblek ? -.196 : -.182) : (oblek ? .104 : .081);
        const mezera=n.y-bota*Math.cos(n.bota)-Math.sin(n.bota)*hrana;
        assert.ok(mezera>=-1e-7);
        if(n.opora) blizko(mezera,0);
      }
    }
  }
});

test('Zastávka, otevření dveří do správné strany a pravidelný odjezd',()=>{
  for(const vlevo of [false,true]) {
    const data=ulice(vlevo), scena=new T.Group(), p=new T.Vector3(0,3,0);
    const hra=zivot(T,scena,data,'online',false);
    hra.kontakt();
    const stin=scena.getObjectByName('Kontaktní stíny'), bus=scena.getObjectByName('autobus');
    const mat=new T.Matrix4(), {provozZ,kloub,position}=bus.geometry.attributes;
    const strana=vlevo?-1:1;
    let otevreno=0,stani=0,jizda=0,dvere=0;
    for(let i=0;i<kloub.count;i++) if(Math.abs(kloub.getW(i))===20) {
      assert.equal(Math.sign(position.getX(i)),strana);
      dvere++;
    }
    assert.ok(dvere>0);
    for(let i=0;i<960;i++) {
      hra.krok(i/10,p,14.5);
      assert.equal(bus.count,1);
      bus.getMatrixAt(0,mat);
      const [x,y,z]=mat.elements.slice(12);
      if(provozZ.getZ(0)>.001) {
        blizko(x,-2.51);
        blizko(y,3.054);
        assert.equal(Math.sign(z),strana);
        blizko(-mat.elements[8],1);
        assert.equal(provozZ.getW(0),1);
        assert.ok(stin.count>=1);
        otevreno++;
      }
      if(Math.abs(x+2.51)<.00001 && Math.sign(z)===strana) stani++;
      if(x>30) jizda++;
    }
    assert.ok(otevreno>=49 && otevreno<stani && jizda>0);
    hra.krok(20,p,2);
    assert.equal(bus.count,0);
    hra.zrus();
    assert.equal(scena.children.length,0);
    data.trasy[0].jednosmerka=-1;
    assert.equal(zastavky(data,vlevo).size,0);
    data.trasy[0].jednosmerka=1;
    assert.equal(zastavky(data,vlevo).size,1);
    assert.equal(zastavky(data,null).size,0);
  }
});

test('Natočení kol odpovídá směru zatáčky na obou stranách silnice',()=>{
  const data=ulice(), scena=new T.Group(), p=new T.Vector3(0,3,0);
  data.trasy[0].p=[[-108,0],[-60,0],[0,30],[108,30]];
  data.vybaveni[0].x=-75;
  const hra=zivot(T,scena,data,'online',false);
  const bus=scena.getObjectByName('autobus'), m=new T.Matrix4(), smery=new Set();
  for(let i=0;i<800;i++) {
    hra.krok(i/10,p,14.5);
    bus.getMatrixAt(0,m);
    if(Math.abs(m.elements[12]+60)>3) continue;
    const uhel=bus.geometry.attributes.provozZ.getX(0);
    if(Math.abs(uhel)<.05) continue;
    const smer=Math.sign(m.elements[8]);
    assert.equal(Math.sign(uhel),smer);
    smery.add(smer);
  }
  assert.equal(smery.size,2);
  hra.zrus();
});

test('Mobiliář směřuje k ulici, přístřešek potřebuje volné místo',()=>{
  const cesta={x:0,z:-25,dx:0,dz:57,len:57,w:7};
  for(const druh of ['bus','bench','post_box','bicycle_rental','bicycle_parking','waste_basket',
    'bollard','drinking_water','recycling','telephone','taxi','fountain']) {
    const p={druh,x:-4.7,z:1};
    smerMobiliaru(p,[cesta],()=>0,()=>2);
    assert.equal(p.a,0); assert.equal(p.b,1); assert.ok(p.misto && p.chodnik);
    const vrcholy=[];
    mobiliar(p,2,[cesta],(...v)=>vrcholy.push(v),x=>x);
    assert.ok(vrcholy.length>0 && vrcholy.length%3===0);
    assert.ok(vrcholy.every(v=>v.every(Number.isFinite)));
    if(druh==='bus') {
      smerMobiliaru(p,[cesta],()=>7,()=>2);
      assert.equal(p.misto,false);
    }
  }
});

test('Paprsek encyklopedie zachytí jen otevřený deštník',()=>{
  const sit=modelZivota(T,'cesta',1,{value:0},{value:0});
  sit.setMatrixAt(0,new T.Matrix4());
  sit.count=1;
  const paprsek=new T.Raycaster(new T.Vector3(-.41,2.86,-.23),new T.Vector3(0,-1,0),0,1.05);
  const postava={typ:'cesta',krok:0,barva:0};
  for(const pocasi of [{voda:0},{voda:1},{voda:1,snih:true},{voda:0,zdroj:{teplota:1}}]) {
    postavCloveka(sit,0,postava,0,0,pocasi);
    const zasah=paprsek.intersectObject(sit);
    assert.equal(zasah.length>0,!!pocasi.voda && !pocasi.snih);
    assert.equal(sit.geometry.attributes.postojZ.getZ(0)>.5,!!(pocasi.snih || pocasi.zdroj));
  }
  sit.dispose(); sit.material.dispose(); sit.geometry.dispose(); sit.customDepthMaterial.dispose();
});

test('Pohled, odraz od zdi, pohyb a břeh ve zvukovém prostoru',()=>{
  const p={x:0,y:3,z:0,smer:0}, o={x:11,z:0,y:3,dx:-1,dz:0,auto:true,jizda:9};
  const blizky=smerZvuku(p,o), zaDomem=smerZvuku(p,o,()=>18);
  assert.ok(blizky.pan>.9 && blizky.radialni< -8);
  assert.ok(zaDomem.hlas<blizky.hlas*.4 && zaDomem.mez<900);
  const data=ulice();
  data.heights=data.heights.map((v,i)=>i%data.size>32 ? -1 : v);
  const kraj=prostredi(p,data);
  assert.ok(kraj.sous && strana(kraj.voda,p)>.5 && strana(kraj.mesto,p)<-.5);
  p.smer=Math.PI;
  assert.ok(smerZvuku(p,o).pan<-.9 && strana(kraj.voda,p)<-.5);
  data.heights.fill(-1);
  assert.equal(prostredi(p,data).sous,false);
});
