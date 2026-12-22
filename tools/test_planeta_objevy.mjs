import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { ovzdusi, casNaHodinach } from '../assets/planeta/pocasi.js';
import { splneno, rozpoznej, horaVPohledu, vypravaNaBodu, vypravy } from '../assets/planeta/objevy.js';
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

// Oko 100 m nad zemí u počátku se dívá na sever (−z). Obloha je koule o poloměru 4,4 km kolem oka,
// hora stojí za ní; přesně jako ve hře.
const hory = (dalkaHory, druh, vyska = 2400) => {
  const s = new T.Scene(), kamera = new T.PerspectiveCamera(60, 1, .07, 60000);
  kamera.position.set(0, 100, 0);
  const nebe = new T.Mesh(new T.SphereGeometry(4400, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide }));
  nebe.userData.druh = 'nebe';
  nebe.position.copy(kamera.position);
  const hora = new T.Mesh(new T.ConeGeometry(vyska * 1.5, vyska, 48), new T.MeshBasicMaterial());
  hora.userData.druh = druh;
  // Zakřivení Země: vzdálený terén je ve hře posunutý dolů.
  hora.position.set(0, vyska / 2 - dalkaHory ** 2 / 12742000, -dalkaHory);
  s.add(nebe, hora);
  const mir = (x, y) => { kamera.lookAt(x, y, -dalkaHory); s.updateMatrixWorld(true); kamera.updateMatrixWorld(true); };
  const data = { meta: {}, waterLevel: 600, vrcholy: [{ x: 0, z: -dalkaHory, nazev: 'Velký štít', ele: 600 + vyska }] };
  return { s, kamera, mir, data };
};
test('Hora na obzoru za kopulí oblohy se pozná jménem, výškou a vzdáleností', () => {
  const { s, kamera, mir, data } = hory(12000, 'obzor');
  mir(0, 2000);
  const h = rozpoznej(s, kamera, 0, 0, data, {});
  assert.deepEqual([h.id, h.nazev], ['hora', 'Velký štít']);
  assert.match(h.popis, /3\s000 metrů nad mořem a je od tebe asi 12 km/);
  assert.match(h.puvod, /V dálce/);
  // Nebe těsně nad špičkou patří hoře, nebe daleko od ní ne.
  mir(0, 2650);
  assert.equal(rozpoznej(s, kamera, 0, 0, data, {}).id, 'hora');
  mir(4000, 6000);
  assert.equal(rozpoznej(s, kamera, 0, 0, data, {}).id, 'nebe');
  // Úpatí stejné hory dál než pět stupňů od vrcholu už jméno nedostane.
  mir(3000, 200);
  assert.equal(rozpoznej(s, kamera, 0, 0, data, {}).id, 'obzor');
});
test('Horu bez jména, za kopcem ani bez výšky hra nevymýšlí', () => {
  const { s, kamera, mir, data } = hory(12000, 'obzor');
  mir(0, 2000);
  const jmeno = v => rozpoznej(s, kamera, 0, 0, { ...data, vrcholy: v }, {});
  assert.equal(jmeno(undefined).id, 'obzor');
  assert.equal(jmeno([{ ...data.vrcholy[0], nazev: '' }]).id, 'obzor');
  // Jiný vrchol ve stejném směru, ale daleko za místem, kam pohled dopadl.
  assert.equal(jmeno([{ x: 0, z: -30000, nazev: 'Schovaný', ele: 6000 }]).id, 'obzor');
  const bez = jmeno([{ x: 0, z: -12000, nazev: 'Neměřená', ele: null }]);
  assert.equal(bez.id, 'hora');
  assert.ok(/neuvádí/.test(bez.popis) && !/NaN|null|undefined/.test(bez.popis + bez.puvod));
  // Bližší hřeben zakrývá špičku: nebe těsně nad ní pak jméno nedá.
  mir(0, 2650);
  assert.equal(rozpoznej(s, kamera, 0, 0, data, {}).id, 'hora');
  const hreben = new T.Mesh(new T.BoxGeometry(9000, 1100, 60), new T.MeshBasicMaterial());
  hreben.userData.druh = 'obzor';
  hreben.position.set(0, 550, -5000);
  s.add(hreben); s.updateMatrixWorld(true);
  assert.equal(horaVPohledu(kamera, s.position, 0, 0, data)?.nazev, 'Velký štít');
  assert.equal(rozpoznej(s, kamera, 0, 0, data, {}).id, 'nebe');
});
test('Sopku blízko hráče hra popíše i po posunu počátku světa', () => {
  const { s, kamera, mir, data } = hory(900, 'teren', 500);
  Object.assign(data.vrcholy[0], { ele: 1100, sopka: true, nazev: 'Kouřová' });
  data.kod = new Uint8Array(321 * 321).fill(60);
  data.povrch = data.zem = { vyska: () => 0 };
  s.position.set(320, 0, -640);
  kamera.position.add(s.position);
  mir(320, 440); kamera.lookAt(320, 440, -640 - 900); kamera.updateMatrixWorld(true);
  const v = horaVPohledu(kamera, s.position, 0, 0, data, 760);
  assert.equal(v?.nazev, 'Kouřová');
  assert.ok(Math.abs(v.dalka - 900) < 1);
});
