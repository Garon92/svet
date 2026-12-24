// Nezávislé na síti a grafické kartě. Stejná kostra, fyzika i kamera jako ve hře.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { vytvorCestovatele } from '../assets/planeta/cestovatel.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { OCI, pohled, vyhled } from '../assets/planeta/meritko.js';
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

test('Nad svah za zády se kamera zvedne a postava zůstane v obraze', () => {
  const kamera = new T.PerspectiveCamera(), p = { x:0, y:10, z:0, smer:0, sklon:-.075, vyska:0 };
  // Úhel bodu nad osou pohledu, dolní okraj obrazu leží 31 stupňů pod ní.
  const uhel = y => (Math.atan2(y-kamera.position.y, kamera.position.z)-p.sklon)*180/Math.PI;
  const zaber = (zem, sklon=-.075) => { p.sklon=sklon; const videt=pohled(kamera,p,zem,p.y,0,false,false); return { videt, y:kamera.position.y-p.y, z:kamera.position.z }; };
  const svah = s => (_x,z) => 10+Math.max(0,z)*s;
  const rovina = zaber(svah(0)), mirny = zaber(svah(.3));
  assert.ok(rovina.videt && mirny.videt);
  // Dokud svah kameře nevadí, nic se nemění.
  blizko(mirny.y,rovina.y);
  blizko(mirny.z,rovina.z);
  for (const s of [.5,.6,.75,.9]) {
    const a = zaber(svah(s));
    assert.ok(a.videt,`svah ${s}`);
    assert.ok(a.z>2.4 && a.y>rovina.y,`svah ${s}: ${JSON.stringify(a)}`);
    // Pod kamerou i cestou k ní zůstává mezera a hlava s rameny jsou v obraze.
    for (let q=.3; q<=1; q+=.1) assert.ok(1.17+(a.y-1.17)*q>svah(s)(0,a.z*q)-10+.15,`svah ${s} v ${q}`);
    assert.ok(uhel(p.y+1.7)>-20.5 && uhel(p.y+1.35)>-31,`svah ${s}: hlava ${uhel(p.y+1.7)}`);
  }
  // Skála ani zeď se nepřelézá, nízkou zídku kamera přehlédne.
  assert.ok(!zaber(svah(1.6)).videt);
  for (const vyska of [1.6,3,12]) assert.ok(!zaber((_x,z)=>z>.8 ? 10+vyska : 10).videt,`zeď ${vyska}`);
  assert.ok(zaber((_x,z)=>z>1.4 ? 11.1 : 10).videt);
  // Dům tři metry za zády kameru jen přitáhne, zvedat ji není proč.
  const dvur = zaber((_x,z)=>z>2.9 ? 19 : 10);
  assert.ok(dvur.videt && dvur.z<2.9 && dvur.y<=rovina.y && dvur.y>rovina.y-.12,JSON.stringify(dvur));
  // Domek níž ve svahu, okap přečnívá zeď o metr. Kamera se buď vejde před zeď, nebo vidí hráče přes okap.
  for (const zed of [2.95,3.2,3.45]) for (const okap of [2.1,2.6,3]) {
    const a = zaber((_x,z)=>z>zed ? 10+okap+(z-zed)*.2 : 10);
    if (!a.videt || a.z<zed) continue;
    const q=(zed-1)/a.z;
    assert.ok(1.5+(a.y-1.5)*q>okap,`zeď ${zed}, okap ${okap}: ${JSON.stringify(a)}`);
  }
  assert.ok(zaber((_x,z)=>z>2.95 ? 12.65 : 10).videt);
  // Kmen ani hradba v seznamu překážek kameru nepustí.
  const les = n => { const zem = () => 10; zem.naraz = (_x,z) => z>n && z<n+.6; return zaber(zem); };
  assert.ok(!les(1).videt && les(2.9).videt && les(2.9).z<2.9);
  // Při pohledu vzhůru by zvednutá kamera hráče ztratila, ve skále nesmí skončit nikdy.
  for (const s of [.4,.6,.9,1.3]) for (const sklon of [-1.1,-.4,.1,.4]) {
    const a = zaber(svah(s),sklon);
    assert.ok(!a.videt || a.y>svah(s)(0,a.z)-10+.15,`svah ${s}, pohled ${sklon}`);
  }
  // Pod mostem ani v tunelu se kamera nesmí zvednout skrz strop.
  const tunel = svah(.6); tunel.strop = () => 11.9;
  const pod = zaber(tunel);
  assert.ok(!pod.videt || pod.y<1.9);
});

test('Za letu ani na rovině se odstup kamery nemění, ať se hráč dívá kamkoli', () => {
  const kamera = new T.PerspectiveCamera(), zem = () => 10;
  for (const vyska of [0,30]) for (let sklon=-1.2; sklon<=1.2; sklon+=.1) {
    const p = { x:0, y:10+vyska, z:0, smer:0, sklon, vyska, leti:vyska>0 }, videt = pohled(kamera,p,zem,p.y,0,false,false);
    const vzlet = vyska ? 1 : 0, rameno = 3.5+2.9*vzlet, vys = OCI-.43*(1-vzlet)*Math.cos(sklon)+(.042-Math.sin(sklon))*rameno;
    if (!vyska && vys<.19) continue;
    assert.ok(videt,`výška ${vyska}, pohled ${sklon.toFixed(1)}`);
    blizko(kamera.position.z,rameno*Math.cos(sklon));
    blizko(kamera.position.y,p.y+vys);
  }
});

test('Volné přistání se otočí tak, aby se kamera vešla za hráče', () => {
  const p = { x:0, y:0, z:0, smer:0, sklon:-.075 };
  // Zeď půl metru za zády, před hráčem volno a ulice podél zdi.
  const zem = (_x,z) => z>.5 ? 8 : 0, s = vyhled(p,zem);
  assert.ok(Math.abs(Math.sin(s))>.6,`směr ${s}`);
  assert.ok(pohled(new T.PerspectiveCamera(),{ ...p, smer:s, vyska:0 },zem,0,0,false,false));
  assert.equal(vyhled(p,(_x,z)=>z>6 ? 8 : 0),0);
  // Na svahu s výhledem do údolí se směr nemění, kamera se zvedne sama.
  assert.equal(vyhled(p,(_x,z)=>z*.6),0);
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
  assert.ok(s.children.some(m=>['cesta','vylet','telefon','nakup'].includes(m.name) && m.count));
  const den = celkem();
  for (let t=0; t<60; t+=.5) {
    hra.krok(t,new T.Vector3(),14.5);
    for (const m of s.children) for (let j=0; j<m.count; j++) {
      const mat = new T.Matrix4();
      m.getMatrixAt(j,mat);
      const [x,,z] = mat.elements.slice(12);
      // Dlažba končí na 84 metrech, při vyhýbání smí chodec přešlápnout o půl kroku.
      assert.ok(Math.max(Math.abs(x),Math.abs(z)) < 84.7);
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
