// Nezávislé na síti a grafické kartě. Stejná kostra, fyzika i kamera jako ve hře.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { vytvorCestovatele } from '../assets/planeta/cestovatel.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { OCI, pohled } from '../assets/planeta/meritko.js';
import { ruch } from '../assets/planeta/zivot-okoli.js';
import { zivot } from '../assets/planeta/zivot.js';

const teren = { origin: [0,0], domy: [], size: 3, step: 400, heights: Array(9).fill(5), oblast: { vlevo:false } };
const blizko = (a,b,eps=1e-5) => assert.ok(Math.abs(a-b) < eps, a+' vs '+b);
const dum = { x0:-8, x1:8, z0:-8, z1:8, y:19, min:8, vyska:11, podchod:true,
  p:[[-8,-8],[8,-8],[8,8],[-8,8]] };

test('Od podrážek k přilbě a v úrovni očí', () => {
  const { model,krok,dispose } = vytvorCestovatele(T);
  const bod = new T.Vector3(), obrys = new T.Box3(), oci = new T.Box3();
  krok(0,0,false,true);
  model.updateMatrixWorld(true);
  model.skeleton.update();
  for (let i=0; i<model.geometry.attributes.position.count; i++) {
    model.getVertexPosition(i,bod);
    obrys.expandByPoint(bod);
    if (bod.z < -.245 && bod.y > 1.53 && Math.abs(bod.x) < .078 && Math.abs(bod.x) > .04) oci.expandByPoint(bod);
  }
  blizko(obrys.min.y,0);
  assert.ok(obrys.max.y > 1.78 && obrys.max.y < 1.81);
  assert.ok(!oci.isEmpty());
  blizko(oci.getCenter(bod).y, OCI, .005);
  dispose();
});

test('Chůze, běh, chodník, výskok a kamera u stěny', () => {
  const { p, zem, krok, skok } = pohyb({ ...teren, trasy:[{p:[[-80,0],[80,0]],w:6}] }, [0,0], 0, assert.fail);
  blizko(zem(0,0),5.048);
  blizko(zem(0,4),5.17);
  blizko(zem(0,6),5);
  krok(1,1,0,0,false);
  blizko(p.x,1.42);
  krok(1,1,0,0,true);
  blizko(p.x,9.82);
  skok();
  krok(.32,0,0,0,false);
  assert.ok(p.vyska>.47 && p.vyska<.52);
  krok(.5,0,0,0,false);
  assert.ok(p.stoji);
  const kamera = new T.PerspectiveCamera();
  assert.ok(pohled(kamera,p,zem,p.y,0,false,false));
  blizko(kamera.position.z,3.5*Math.cos(p.sklon));
  assert.ok(!pohled(kamera,p,()=>20,p.y,0,false,false));
  blizko(kamera.position.y,p.y+OCI);
  assert.ok(!pohled(kamera,p,zem,p.y,0,true,false));
  blizko(kamera.position.y,p.y+OCI);
  pohled(kamera,p,zem,p.y,0,true,true);
  assert.equal(kamera.fov,16);
});

test('Průchozí podchod zastaví jetpack před stropem a umožní přistání', () => {
  const f = pohyb({ ...teren,domy:[dum] }, [-10,0], 90, assert.fail);
  f.krok(3,0,1,0,false);
  assert.ok(f.p.x > -8);
  blizko(f.p.y,5);
  f.jetpack();
  for (let i=0; i<80; i++) {
    f.krok(.05,0,0,1,false);
    assert.ok(f.p.y+1.8 < dum.min);
  }
  assert.ok(f.p.y>6);
  f.jetpack();
  f.krok(2,0,0,0,false);
  assert.ok(f.p.stoji);
  blizko(f.p.y,5);
});

test('Domy a zastávky působí jen v okolí, jednosměrky respektují směr', () => {
  const ulice = { id:4, w:9, p:[[-140,0],[140,0]] };
  const mesto = { ...teren, domy:[dum], trasy:[ulice], vybaveni:[{x:0,z:13,druh:'bus'}] };
  assert.ok(ruch(mesto)(0,0)>ruch(teren)(0,0));
  assert.equal(ruch(mesto)(600,600),0);
  for (const smer of [-1,1]) {
    const s = new T.Group();
    const hra = zivot(T,s,{...mesto,trasy:[{...ulice,jednosmerka:smer,bezPesich:true}]},'online',false);
    let aut = 0;
    for (let i=0; i<60; i++) {
      hra.krok(i,new T.Vector3(),8);
      for (const m of s.children) for (let j=0; j<m.count; j++) {
        if (m.name === 'ceka') continue;
        assert.equal(m.name,'auto');
        const mat = new T.Matrix4();
        m.getMatrixAt(j,mat);
        assert.equal(Math.sign(-mat.elements[8]),smer);
        aut++;
      }
    }
    assert.ok(aut>0);
    hra.zrus();
  }
  const s = new T.Group();
  const hra = zivot(T,s,{...mesto,trasy:[{...ulice,podtrida:'cycleway',w:2}]},'online',false);
  hra.krok(0,new T.Vector3(),8);
  assert.ok(s.children.some(m=>m.name==='kolo' && m.count));
  assert.ok(s.children.every(m=>m.name==='kolo' || m.name==='ceka'));
  hra.zrus();
});

test('Na pěším náměstí se lidé potkají i bez zakreslených tras', () => {
  const size = 33, n = size**2, domy = [];
  for (const x of [-85,-50,0,50,85]) for (const z of [-96,96]) {
    domy.push({ x0:x-14, x1:x+14, z0:z-10, z1:z+10, y:20, vyska:15,
      p:[[x-14,z-10],[x+14,z-10],[x+14,z+10],[x-14,z+10]] });
  }
  const data = { ...teren, domy, size, step:8, heights:Array(n).fill(5), kod:new Uint8Array(n) };
  for (let x=6; x<=26; x++) for (let z=6; z<=26; z++) data.kod[x+z*size]=102;
  const s = new T.Group(), hra = zivot(T,s,data,'online',false);
  const celkem = () => s.children.reduce((n,m)=>n+m.count,0);
  hra.krok(0,new T.Vector3(),14.5);
  assert.ok(s.children.some(m=>m.name==='rozhovor' && m.count>=2));
  assert.ok(s.children.some(m=>m.name==='cesta' && m.count));
  const den = celkem();
  for (let t=0; t<60; t+=.5) {
    hra.krok(t,new T.Vector3(),14.5);
    for (const m of s.children) for (let j=0; j<m.count; j++) {
      const mat = new T.Matrix4();
      m.getMatrixAt(j,mat);
      const [x,,z] = mat.elements.slice(12);
      assert.ok(Math.max(Math.abs(x),Math.abs(z)) < 84);
    }
  }
  hra.krok(60,new T.Vector3(),2);
  assert.ok(celkem() < den);
  hra.zrus();
  const bezDlazby = zivot(T,s,{...data,kod:new Uint8Array(n).fill(50)},'online',false);
  bezDlazby.krok(0,new T.Vector3(),14.5);
  assert.equal(celkem(),0);
  bezDlazby.zrus();
});
