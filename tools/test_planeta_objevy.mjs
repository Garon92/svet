import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { ovzdusi, casNaHodinach } from '../assets/planeta/pocasi.js';
import { splneno, rozpoznej, vypravaNaBodu, vypravy } from '../assets/planeta/objevy.js';
import { obzor } from '../assets/planeta/obzor.js';

test('Úkoly jsou navázané na polohu, také bez vstupu z menu', () => {
  assert.equal(vypravy.length, 7);
  for (const v of vypravy) assert.equal(vypravaNaBodu(v.origin), v);
  assert.equal(vypravaNaBodu([0, 0]), undefined);
});
test('Denní cyklus, ruční počasí a zastavení hodin', () => {
  const den = ovzdusi(), stav = den.stav;
  stav.hodina = 23.99;
  den.krok(1, {}, {});
  assert.equal(casNaHodinach(stav.hodina), '00:00');
  assert.equal(stav.den, 0);
  stav.plyne = false; stav.hodina = 18;
  stav.volba = 'snih';
  den.krok(12, {}, {});
  assert.equal(stav.hodina, 18);
  assert.ok(stav.soumrak > .9 && stav.voda > .98 && stav.snih);
  stav.volba = 'jasno';
  den.krok(12, {}, {});
  assert.ok(stav.voda < .01);
  stav.plyne = true;
  stav.volba = 'auto';
  den.krok(70, { origin: [14, 50] }, {});
  assert.equal(stav.pocasi, 'oblacno');
});
const misto = () => {
  const s = new T.Scene(), kamera = new T.PerspectiveCamera(60, 1, .07, 6100);
  const predmet = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial());
  predmet.position.z = -5;
  s.add(predmet);
  s.updateMatrixWorld(true);
  return { s, kamera, predmet };
};
test('Člun při pohledu jinam a za bližší překážkou se nepočítá', () => {
  const { s, kamera, predmet } = misto();
  predmet.userData.objev = { id: 'lod' };
  const hodnot = () => splneno(vypravy[1], {}, {}, s, kamera);
  assert.ok(hodnot());
  assert.equal(rozpoznej(s, kamera, 0, 0, {}, {}).id, 'lod');
  kamera.rotation.y = Math.PI;
  kamera.updateMatrixWorld();
  assert.ok(!hodnot());
  kamera.rotation.y = 0;
  kamera.updateMatrixWorld();
  const prekazka = predmet.clone();
  prekazka.userData = { druh: 'stavba' };
  prekazka.position.z = -2;
  s.add(prekazka); s.updateMatrixWorld(true);
  assert.ok(!hodnot());
});
test('Západ bez viditelné hory a výška pod 80 m v Riu nestačí', () => {
  const { s, kamera, predmet } = misto();
  const hory = vypravy.find((v) => v.klic === 'everest');
  const snimek = (v, vyska, hodina) => splneno(v, { vyska }, { hodina }, s, kamera);
  assert.ok(!snimek(hory, 200, 18));
  predmet.userData.druh = 'teren';
  assert.ok(!snimek(hory, 200, 12));
  assert.ok(snimek(hory, 200, 18));
  assert.ok(!snimek(vypravy[0], 79, 10));
  assert.ok(snimek(vypravy[0], 80, 10));
});
test('Vzdálený terén těsně naváže na všechny strany i bez dalších dlaždic', () => {
  const size = 321, pole = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) pole.set([i % size * 8 - 1280, i % 23, Math.floor(i / size) * 8 - 1280], i * 3);
  for (const dalka of [undefined, new Float32Array(161 ** 2).fill(NaN), new Float32Array(161 ** 2).fill(246)]) {
    const m = obzor(T, { size, step: 8, dalka, waterLevel: 0 }, { body: pole, barvy: pole }, false);
    const v = m.geometry.getAttribute('position');
    assert.ok(v.array.every(Number.isFinite));
    for (let i = 0; i < 1280; i++) {
      const [x, z] = [v.getX(i), v.getZ(i)];
      assert.equal(Math.max(Math.abs(x), Math.abs(z)), 1280);
      assert.equal(v.getY(i), ((x + 1280 + (z + 1280) * size) / 8) % 23);
    }
    assert.ok(m.geometry.getAttribute('normal').getY(32) > 0);
    m.material.dispose(); m.geometry.dispose();
  }
});

test('Bílá solná pláň pokračuje až k obzoru, ledovec ani tráva ne', () => {
  const size = 321, body = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) body.set([i % size * 8 - 1280, 10, Math.floor(i / size) * 8 - 1280], i * 3);
  const pohori = { n: 257, krok: 320, pole: new Float32Array(257 * 257).fill(10) };
  const dal = (rgb, oblast) => {
    const barvy = Float32Array.from(body, (_, i) => rgb[i % 3]);
    // Uvnitř výřezu je jezero, rozhoduje jen okraj.
    for (let z = 100; z < 220; z++) for (let x = 100; x < 220; x++) barvy.fill(.05, 3 * (z * size + x), 3 * (z * size + x) + 3);
    const m = obzor(T, { size, step: 8, pohori, waterLevel: 0, oblast }, { body, barvy }, false), c = m.geometry.attributes.color;
    // Zcela na konci mizí obzor v oparu, bod uprostřed má barvu krajiny.
    let k = 0;
    for (let i = 0; i < c.count; i++) if (Math.abs(m.geometry.attributes.position.getX(i) - 8000) < Math.abs(m.geometry.attributes.position.getX(k) - 8000)) k = i;
    const barva = [c.getX(k), c.getY(k), c.getZ(k)];
    m.geometry.dispose(); m.material.dispose();
    return barva;
  };
  const sul = [.82, .8, .75], vsude = dal(sul, { pas: 'sucho', region: 'suche' });
  assert.ok(vsude.every((v, i) => Math.abs(v - sul[i]) < .12), 'sůl ' + vsude);
  // Jinde má obzor barvu své krajiny, i kdyby byl okraj výřezu jiný.
  const poust = dal([.3, .48, .3], { pas: 'sucho', region: 'suche' }), led = dal([.9, .85, .7], { pas: 'led' });
  assert.ok(poust[0] > poust[1] + .1 && poust[1] > poust[2] + .08, 'poušť ' + poust);
  assert.ok(led[2] > led[0] + .08, 'ledovec ' + led);
});

test('Poloha vzdáleného hřebene, zakřivení a spojitost terénu platí i na telefonu', () => {
  const size=321, body=new Float32Array(size*size*3);
  for(let i=0;i<size*size;i++) body.set([i%size*8-1280,10,Math.floor(i/size)*8-1280],i*3);
  const n=257,krok=320;
  const pole=Float32Array.from({length:n*n},(_,i)=>
    410+Math.max(0,3200-Math.hypot((i%n-128)*krok-14080,(Math.floor(i/n)-128)*krok)));
  for(const uspora of [true,false]){
    const m=obzor(T,{size,step:8,pohori:{n,krok,pole},waterLevel:400},{body,barvy:body},uspora);
    const v=m.geometry.attributes.position, index=m.geometry.index.array;
    assert.ok(v.array.every(Number.isFinite) && index.every(i=>i<v.count));
    assert.ok(index.length<480000 && index.length%3===0);
    let vrchol=0,dosah=0;
    for(let i=0;i<v.count;i++){
      if(v.getY(i)>v.getY(vrchol)) vrchol=i;
      dosah=Math.max(dosah,v.getX(i));
      if(v.getX(i)===40960 && !v.getZ(i)) assert.ok(Math.abs(v.getY(i)-(10-40960**2/12742000))<.01);
    }
    assert.equal(dosah,40960);
    assert.ok(Math.abs(v.getX(vrchol)-14080)<690 && Math.abs(v.getZ(vrchol))<240);
    assert.ok(v.getY(vrchol)>2460 && v.getY(vrchol)<=3210);
    for(let k=0;k<index.length;k+=3){
      const a=index[k],b=index[k+1],c=index[k+2];
      const u=(v.getZ(b)-v.getZ(a))*(v.getX(c)-v.getX(a));
      const w=(v.getX(b)-v.getX(a))*(v.getZ(c)-v.getZ(a));
      assert.ok(u>w);
    }
    m.geometry.dispose(); m.material.dispose();
  }
});
