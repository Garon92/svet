import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../assets/vendor/three-187/three.module.js';
import { strom } from '../assets/planeta/vegetace.js';
import { blizkeKoruny, jeKer, korunaZblizka, kvetouci, vetevKoruny } from '../assets/planeta/koruny-zblizka.js';
import { RADY, SLOUPCE, VETVE } from '../assets/planeta/vetve-atlas.js';
import { druhPalmy } from '../assets/planeta/kraje.js';

const druhy = [['listnac', 0], ['listnac', 8], ['prales', 0], ['prales', 6], ['ovocny', 3], ['briza', 0], ['akacie', 0], ['oliva', 0], ['borovice', 0],
  ['smrk', 0], ['cypris', 0], ['palma', 0], ['palma', 15], ['baobab', 19], ['listnac', 12], ['ker', 5], ['ker', 14], ['ker', 20], ['ker', 21]];
const oblast = (druh, typ, pas = 'mirne', palma) => ({ pas, palma, stromy: [druh, druh], dalsiStromy: { [typ]: druh } });
const dvojice = (druh, typ, pas, palma) => { const o = oblast(druh, typ, pas, palma), vzor = strom(typ, true, o); return [vzor, korunaZblizka(vzor, druh, typ, o), o]; };
const meze = geo => { geo.computeBoundingBox(); return geo.boundingBox; };

test('Koruna zblízka stojí na místě vzdáleného modelu a má omezený počet trojúhelníků', () => {
  for (const [druh, typ] of druhy) for (const pas of ['mirne', 'tropy', 'sucho', 'more']) {
    const [vzor, geo] = dvojice(druh, typ, pas), a = meze(vzor), b = meze(geo), popis = `${druh} ${typ} ${pas}`;
    assert.ok(geo.index.count / 3 <= 3200 && geo.index.count / 3 > 150, `${popis}: ${geo.index.count / 3}`);
    // Větvičky smějí obrys přesáhnout nejvýš o svou délku.
    const presah = jeKer(typ) ? .5 : 1.3;
    assert.ok(b.max.y < a.max.y + presah && b.max.y > a.max.y * .62, `${popis}: vrchol ${b.max.y} místo ${a.max.y}`);
    for (const osa of ['x', 'z']) assert.ok(b.max[osa] < a.max[osa] + presah && b.min[osa] > a.min[osa] - presah, `${popis}: šířka ${osa}`);
    vzor.dispose(); geo.dispose();
  }
});

test('Vrcholy korun jsou konečné, normály jednotkové a obrázek zůstane ve své buňce atlasu', () => {
  for (const [druh, typ] of druhy) {
    const [, geo, o] = dvojice(druh, typ), { position: p, normal: n, uv, color } = geo.attributes, vetev = vetevKoruny(druh, typ, o)[0];
    for (const x of p.array) assert.ok(Number.isFinite(x));
    for (const x of color.array) assert.ok(x >= 0 && x < 1.6);
    const bunky = new Set();
    for (let i = 0; i < n.count; i++) {
      assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-3, `${druh} ${typ}`);
      const x = uv.getX(i) * SLOUPCE, y = (1 - uv.getY(i)) * RADY;
      assert.ok(x > 0 && x < SLOUPCE && y > 0 && y < RADY);
      // Okraj buňky nesmí ležet přímo na hranici, menší úrovně textury by braly souseda.
      if (x > .02 || y > .02) assert.ok(x % 1 > .008 && x % 1 < .992 && y % 1 > .008 && y % 1 < .992, `${druh} ${typ}: ${x} ${y}`);
      bunky.add(Math.floor(y) * SLOUPCE + Math.floor(x));
    }
    assert.ok(bunky.has(VETVE[vetev]), `${druh} ${typ}: chybí ${vetev}`);
    for (const b of bunky) assert.ok(b === VETVE[vetev] || b === VETVE.listnac || b === VETVE.kvety && jeKer(typ), `${druh} ${typ}: cizí buňka ${b}`);
  }
});

test('Stejný strom vyjde pokaždé stejně a místní druhy mají vlastní listy', () => {
  const [, a] = dvojice('listnac', 0), [, b] = dvojice('listnac', 0);
  assert.deepEqual(a.attributes.position.array, b.attributes.position.array);
  assert.equal(vetevKoruny('listnac', 0, { pas: 'tropy' })[0], 'tropy');
  assert.equal(vetevKoruny('listnac', 8, { pas: 'mirne' })[0], 'siroke');
  assert.equal(vetevKoruny('ker', 5, { pas: 'sucho' })[0], 'uzke');
  assert.equal(vetevKoruny('neznamy', 0, { pas: 'mirne' }), null);
  assert.equal(new Set(Object.values(VETVE)).size, Object.keys(VETVE).length);
  assert.ok(Math.max(...Object.values(VETVE)) < SLOUPCE * RADY);
});

test('Palmy mají listy podle kraje: vějíře v Kalifornii a Kambodži, datlovníky v suchu', () => {
  assert.equal(druhPalmy('more', [-118.35, 34.07]), 'vejir');
  assert.equal(druhPalmy('tropy', [103.86, 13.41]), 'vejir');
  assert.equal(druhPalmy('sucho', [55.27, 25.2]), 'datle');
  assert.equal(druhPalmy('more', [7.26, 43.7]), 'datle');
  assert.equal(druhPalmy('tropy', [-43.18, -22.97]), 'kokos');
  const buneky = palma => { const [, geo] = dvojice('palma', 4, 'more', palma), { uv } = geo.attributes, s = new Set(); for (let i = 0; i < uv.count; i++) s.add(Math.floor((1 - uv.getY(i)) * RADY) * SLOUPCE + Math.floor(uv.getX(i) * SLOUPCE)); return s; };
  assert.ok(buneky('vejir').has(VETVE.vejir) && !buneky('vejir').has(VETVE.palma));
  assert.ok(buneky('datle').has(VETVE.palma) && !buneky('datle').has(VETVE.vejir));
  assert.ok(kvetouci('more')[0] > kvetouci('mirne')[0] && kvetouci('sever')[0] < .2);
});

// Les po dvou metrech kolem počátku a řada keřů, jak je ukládá krajina.
function porost(typy) {
  const skupina = new T.Group(), modely = new Map();
  for (const [typ, polohy] of typy) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('opada', new T.Float32BufferAttribute([jeKer(typ) ? -1 : 1], 1));
    const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), polohy.length), mat = new T.Matrix4();
    polohy.forEach(([x, z], i) => { m.setMatrixAt(i, mat.makeTranslation(x, 0, z)); m.setColorAt(i, new T.Color(.5 + i / polohy.length / 2, .5, .5)); });
    m.userData.typ = typ;
    skupina.add(m);
    modely.set(typ, new T.BufferGeometry());
  }
  return { skupina, modely };
}

test('Zblízka se kreslí jen nejbližší stromy a dosah se v hustém lese zkrátí', () => {
  const les = [], kere = [[3, 0], [20, 0], [70, 0]];
  for (let x = -60; x <= 60; x += 4) for (let z = -60; z <= 60; z += 4) les.push([x, z]);
  const { skupina, modely } = porost([[0, les], [5, kere]]), scena = new T.Scene(), blizko = { value: new T.Vector4() };
  const koruny = blizkeKoruny(scena, modely, new T.MeshBasicMaterial(), new T.MeshDepthMaterial(), blizko), dily = [{ detail: 2, skupina }], kde = new T.Vector3(0, 2, 0), pocatek = new T.Vector3();
  koruny.krok(kde, pocatek, dily, 2, 1);
  const stromy = scena.children.find(m => m.count > 5), ker = scena.children.find(m => m !== stromy);
  assert.equal(stromy.count, 54);
  assert.equal(ker.count, 2);
  const mat = new T.Matrix4(), vzdalenosti = [];
  for (let i = 0; i < stromy.count; i++) { stromy.getMatrixAt(i, mat); vzdalenosti.push(Math.hypot(mat.elements[12], mat.elements[14])); }
  const ostatni = les.map(([x, z]) => Math.hypot(x, z)).sort((a, b) => a - b);
  // Za dosahem už stojí vzdálený model. Žádný strom nesmí zůstat bez koruny.
  assert.ok(Math.max(...vzdalenosti) <= ostatni[54] + 1e-6);
  assert.ok(blizko.value.z > 5 && blizko.value.z < ostatni[54], `dosah ${blizko.value.z}`);
  assert.equal(blizko.value.w, 32);
  // Malý krok nic nepřepočítá, úroveň bez detailu koruny vypne.
  const pred = stromy.instanceMatrix.version;
  koruny.krok(kde.set(1, 2, 0), pocatek.set(10, 0, 4), dily, 2, 1);
  assert.equal(stromy.instanceMatrix.version, pred);
  assert.deepEqual([blizko.value.x, blizko.value.y], [-9, -4]);
  koruny.krok(kde, pocatek, dily, 0, 2);
  assert.equal(koruny.pocet(), 0);
  assert.ok(blizko.value.z <= 0 && blizko.value.w <= 0);
  koruny.krok(kde, pocatek, [], 2, 3);
  assert.equal(koruny.pocet(), 0);
  koruny.zrus();
  assert.equal(scena.children.length, 0);
});
