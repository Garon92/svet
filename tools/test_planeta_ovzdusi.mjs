// node --test tools/test_planeta_ovzdusi.mjs
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { ovzdusi } from '../assets/planeta/ovzdusi.js';
import { podilOparu, sOparem, mekkaSvetla, okrajStinu, stinLicem } from '../assets/planeta/opar.js';

function vyrez(sous = false) {
  const scena = new T.Scene(), cas = { value: 0 };
  const kamera = new T.PerspectiveCamera(60, 16 / 9, .075, 6000);
  kamera.position.set(1, 21, 4);
  const data = { size: 3, step: 8, origin: [36.4185, -.772], waterLevel: 1884 };
  const vzduch = ovzdusi(scena, cas, new Uint8Array(9).fill(sous ? 100 : 150), data, true);
  const voda = scena.children.find(m => m.userData.druh === 'voda');
  const nebe = scena.children.find(m => m.userData.druh === 'nebe');
  const grafika = {
    info: { autoReset: true }, shadowMap: { enabled: true, autoUpdate: true }, cil: null,
    getRenderTarget() { return this.cil; },
    setRenderTarget(cil) { this.cil = cil; },
    render(s, zrcadlo) {
      assert.equal(s, scena);
      assert.equal(zrcadlo.position.y, -kamera.position.y);
      assert.equal(voda.visible, false);
      assert.equal(this.shadowMap.autoUpdate, false);
      assert.ok(zrcadlo.projectionMatrix.elements.every(Number.isFinite));
    },
  };
  function krok(dt, nastaveni) {
    cas.value += dt;
    vzduch.krok(new T.Vector3(), kamera.position, new T.Vector3(512, 0, -256), {
      uhel: 1, den: 1, soumrak: 0, mraky: .14, mlha: 0, vitr: .35, ...nastaveni,
    });
    voda.onBeforeRender(grafika, scena, kamera);
  }
  return { krok, grafika, scena, voda, nebe, kamera, vzduch, u: voda.material.uniforms };
}

test('Obloha a voda sdílejí čas, počasí a směr světla', () => {
  const { krok, scena, nebe, u, vzduch } = vyrez(true);
  krok(.016);
  assert.equal(nebe.material.uniforms, u);
  assert.equal(u.zrcadlo.value, null);
  const hustota = scena.fog.density;
  krok(.016, { uhel: 4.5, den: 0, mlha: 1 });
  assert.equal(u.den.value, 0);
  assert.ok(u.sun.value.y < 0 && scena.fog.density > hustota);
  vzduch.zrus();
});

test('Odraz nezasáhne do hlavního pohledu, ořízne dno a uvolní své textury', () => {
  const { krok, grafika, nebe, voda, kamera, vzduch, u } = vyrez();
  let zasobnik;
  const kresli = grafika.render;
  grafika.render = function (...args) { zasobnik = this.cil; kresli.apply(this, args); };
  krok(.016);
  assert.equal(grafika.cil, null);
  assert.equal(grafika.info.autoReset, true);
  assert.equal(grafika.shadowMap.autoUpdate, true);
  assert.equal(nebe.position.y, kamera.position.y);
  assert.ok(voda.visible && u.zrcadlit.value > 0);
  // Bod nad vodou je za blízkou rovinou odrazu, bod na dně je před ní.
  const hloubka = y => new T.Vector3(513, y, -300).applyMatrix4(u.promitni.value).z;
  assert.ok(hloubka(1) > -1 && hloubka(-1) < -1);
  let uvolneno = 0;
  for (const zdroj of [u.poleSumu.value, u.hloubka.value, zasobnik]) {
    zdroj.addEventListener('dispose', () => uvolneno++);
  }
  vzduch.zrus();
  assert.equal(uvolneno, 3);
});

test('V úsporném režimu odraz naběhne až po ustálení a při zátěži ustoupí', () => {
  const { krok, grafika, u, vzduch } = vyrez();
  grafika.shadowMap.enabled = false;
  krok(.016);
  assert.equal(u.zrcadlo.value, null);
  for (let i = 0; i < 120; i++) krok(.016);
  assert.equal(u.zrcadlit.value, 1);
  for (let i = 0; i < 40; i++) krok(.065);
  assert.equal(u.zrcadlit.value, 0);
  vzduch.zrus();
});

// Dohlednost, světlo a barva oparu.
const jasno = { uhel: Math.asin(.82), den: 1, soumrak: 0, mraky: .14, mlha: 0, vitr: .3 };
function denniOvzdusi(nastaveni = jasno, data = {}) {
  const s = new T.Scene(), v = ovzdusi(s, { value: 0 }, new Uint8Array(9), { size: 3, step: 8, origin: [15, 49], waterLevel: 500, pohori: {}, ...data }, true);
  v.krok(new T.Vector3(), new T.Vector3(0, 2, 0), new T.Vector3(), nastaveni);
  return { v, s, slunce: s.children.find(o => o.isDirectionalLight), nebe: s.children.find(o => o.isHemisphereLight) };
}

// Three.js bere směr světla oblohy z jeho polohy ve světě. Hra celou scénu
// posouvá po 256 metrech, aby souřadnice u hráče zůstaly malé a přesné.
test('Světlo oblohy svítí shora i daleko od místa přistání', () => {
  const { v, s, nebe } = denniOvzdusi();
  for (const misto of [[0, 0, 0], [256, 0, 0], [-1024, 0, 768]]) {
    const pocatek = new T.Vector3(...misto);
    v.krok(pocatek.clone(), pocatek.clone().setY(2), pocatek, jasno);
    s.position.copy(pocatek).negate();
    s.updateMatrixWorld(true);
    const smer = new T.Vector3().setFromMatrixPosition(nebe.matrixWorld).normalize();
    assert.ok(smer.y > .9999, `Počátek ${misto} · směr ${smer.toArray().map(q => q.toFixed(2))}`);
  }
  v.zrus();
});

test('Za jasného dne je vidět na kilometry, déšť a mlha krajinu skryjí', () => {
  const podily = Object.entries({
    jasno, zatazeno: { ...jasno, mraky: .95 }, dest: { ...jasno, mraky: .95, mlha: .12 }, mlha: { ...jasno, mraky: .8, mlha: 1 },
  }).map(([nazev, n]) => {
    const { v } = denniOvzdusi(n), hustota = v.uniformy.o_vzduch.value.x;
    v.zrus();
    return [nazev, [500, 1280, 5000, 20000].map(d => podilOparu(d, hustota))];
  });
  const [, dJasno] = podily[0];
  assert.ok(dJasno[0] <= .02 && dJasno[1] <= .08, 'zblízka ' + dJasno);
  const { v } = denniOvzdusi(), hustota = v.uniformy.o_vzduch.value.x;
  v.zrus();
  let pul = 0;
  while (podilOparu(pul, hustota) < .5) pul += 10;
  assert.ok(pul >= 4000 && pul <= 6500, 'polovina oparu je v ' + pul + ' m');
  assert.ok(dJasno[3] > .85 && dJasno[3] < .995, 'vzdálené hory: ' + dJasno[3]);
  for (const [nazev, d] of podily) for (let i = 1; i < 4; i++) assert.ok(d[i] >= d[i - 1], nazev);
  for (let i = 1; i < 4; i++) for (let j = 0; j < 3; j++) assert.ok(podily[i][1][j] >= podily[i - 1][1][j], podily[i][0] + ' má být hustší než ' + podily[i - 1][0]);
  assert.ok(podily[3][1][0] > .9, 'v mlze není na půl kilometru nic vidět');
});

test('Pod korunami pralesa je opar zelený od listí, nad nimi a ve městě ne', () => {
  const zeme = kod => ({ oblast: { prales: true }, size: 9, kod: new Uint8Array(81).fill(kod) });
  const sila = (kod, nadZemi) => {
    const { v } = denniOvzdusi(jasno, zeme(kod)), o = new T.Vector3();
    for (let i = 0; i < 40; i++) v.krok(o, new T.Vector3(0, 2, 0), o, jasno, nadZemi, .1);
    const { x, y, z, w } = v.uniformy.o_les.value;
    v.zrus();
    assert.ok(y > x && y > z, 'odstín listí');
    return w;
  };
  assert.ok(sila(10, 0) > .6 && sila(10, 0) <= .64);
  assert.ok(sila(10, 45) < .01, 'nad korunami');
  assert.ok(sila(50, 0) < .01, 've městě');
});

test('Opar na okraji výřezu navazuje a ve výšce řídne', () => {
  // Výřez i krajina za ním počítají stejnou funkcí. Zlom ve dvou kilometrech je hladký.
  for (const h of [.000187, .0004, .0067]) {
    for (const d of [1280, 2000]) assert.ok(Math.abs(podilOparu(d + 1, h) - podilOparu(d - 1, h)) < .03);
    const pred = podilOparu(2000, h) - podilOparu(1999, h), po = podilOparu(2001, h) - podilOparu(2000, h);
    assert.ok(Math.abs(pred - po) < 1e-4);
  }
  assert.ok(podilOparu(8000, .000187, 2500, 2500) < podilOparu(8000, .000187) * .45);
  assert.ok(podilOparu(8000, .000187, 0, 3000) < podilOparu(8000, .000187));
});

test('Slunce a stín mají v poledne skutečný poměr, noc se neztmaví', () => {
  const jas = c => .2126 * c.r + .7152 * c.g + .0722 * c.b;
  const svetla = n => {
    const { v, slunce, nebe } = denniOvzdusi(n);
    const smer = v.sun.clone();
    if (smer.y < 0) smer.negate();
    // Vodorovná plocha: přímé světlo a obloha, ve stínu zbude tři setiny přímého.
    const prime = jas(slunce.color) * slunce.intensity * smer.y, okoli = jas(nebe.color) * nebe.intensity;
    v.zrus();
    return { slunce: prime + okoli, stin: prime * .03 + okoli };
  };
  const den = svetla(jasno), pomer = den.slunce / den.stin;
  assert.ok(pomer > 3 && pomer < 6, 'poměr v poledne ' + pomer.toFixed(2));
  // Šedá plocha s odrazivostí jedna polovina nemá být přepálená ani tmavá.
  const seda = .5 * den.slunce / Math.PI, srgb = 255 * (1.055 * seda ** (1 / 2.4) - .055);
  assert.ok(srgb > 150 && srgb < 215, 'šedá na slunci ' + srgb.toFixed(0));
  const zatazeno = svetla({ ...jasno, mraky: .95 });
  assert.ok(zatazeno.slunce / zatazeno.stin < 2, 'pod mrakem jsou stíny měkké');
  // Měsíční noc: tmavší než den, ale zem je vidět.
  const noc = svetla({ ...jasno, uhel: -1, den: 0 });
  assert.ok(noc.slunce > .3 && noc.slunce < .16 * den.slunce, `noc ${noc.slunce.toFixed(2)}, den ${den.slunce.toFixed(2)}`);
});

test('Opar, voda a obloha sdílejí jednu barvu a rudá krajina ji oteplí', () => {
  const { v } = denniOvzdusi();
  const material = { uniforms: {}, fragmentShader: '#include <tonemapping_fragment>\n#include <fog_fragment>' };
  sOparem(material, v.uniformy);
  assert.equal(material.uniforms.o_opar, v.uniformy.opar);
  assert.equal(material.uniforms.o_sun, v.uniformy.sun);
  assert.ok(!material.fragmentShader.includes('fog_fragment'), 'stará mlha by se přičetla podruhé');
  assert.ok(material.fragmentShader.indexOf('podilOparu(cameraPosition') < material.fragmentShader.indexOf('tonemapping_fragment'));
  const krok = () => v.krok(new T.Vector3(), new T.Vector3(0, 2, 0), new T.Vector3(), jasno);
  const pred = v.opar.clone();
  v.krajina([.16, .17, .12]); krok();
  assert.ok(Math.abs(v.opar.r - pred.r) + Math.abs(v.opar.b - pred.b) < .02, 'zelená krajina opar nemění');
  v.krajina([.5, .22, .1]); krok();
  assert.ok(v.opar.r - v.opar.b > pred.r - pred.b + .05, 'rudá krajina opar oteplí');
  v.zrus();
});

test('Vlastní stín se odsazuje k té straně plochy, na kterou se hráč dívá', () => {
  const kusy = { ShaderChunk: { shadowmap_vertex: T.ShaderChunk.shadowmap_vertex } };
  stinLicem(kusy);
  const kod = kusy.ShaderChunk.shadowmap_vertex, otoc = kod.indexOf('shadowWorldNormal = - shadowWorldNormal');
  // Až po výpočtu normály, před jejím prvním použitím a jen u oboustranných ploch.
  assert.ok(otoc > kod.lastIndexOf('vec3 shadowWorldNormal = '));
  assert.ok(otoc < kod.indexOf('shadowWorldPosition = '));
  const podminka = kod.slice(kod.lastIndexOf('#if', otoc), kod.indexOf('#endif', otoc));
  assert.match(podminka, /defined\( HAS_NORMAL \) && defined\( DOUBLE_SIDED \)/);
  assert.match(podminka, /dot\( transformedNormal, mvPosition\.xyz \) > 0\./);
  assert.equal(kod.split('#if').length, kod.split('#endif').length);
});

test('Země za dosahem stínové mapy není ve stínu, stíny u okraje a z výšky zeslábnou', () => {
  const kusy = { ShaderChunk: { shadowmap_pars_fragment: T.ShaderChunk.shadowmap_pars_fragment } };
  okrajStinu(kusy);
  const kod = kusy.ShaderChunk.shadowmap_pars_fragment, stin = kod.slice(0, kod.indexOf('float getSunShadow('));
  assert.equal((stin.match(/float getShadow\(/g) || []).length, 3);
  assert.equal((stin.match(/inFrustum && shadowCoord\.z >= 0\.0 && shadowCoord\.z <= 1\.0/g) || []).length, 3);
  assert.equal((stin.match(/smoothstep\( 0\.0, \.14, min\( okraj\.x, okraj\.y \) \)/g) || []).length, 3);
  assert.ok(!/return mix\( 1\.0, shadow, shadowIntensity \);/.test(stin));
  // Druhé otevření hry už nic nepřidá.
  okrajStinu(kusy);
  assert.equal(kusy.ShaderChunk.shadowmap_pars_fragment, kod);
  const scena = new T.Group(), v = ovzdusi(scena, { value: 0 }, new Uint8Array(81).fill(128), { size: 9, step: 8, waterLevel: 0, heights: new Float32Array(81) }, false);
  let svetlo;
  scena.traverse(o => { if (o.isDirectionalLight) svetlo = o; });
  const sila = vyska => { v.krok(new T.Vector3(0, vyska, 0), new T.Vector3(0, vyska, 5), new T.Vector3(), { uhel: 1, den: 1, soumrak: 0, mraky: 0, mlha: 0, vitr: 0 }, vyska); return svetlo.shadow.intensity; };
  assert.equal(sila(0), 1);
  assert.equal(sila(40), 1);
  assert.ok(sila(85) > .2 && sila(85) < .8);
  assert.equal(sila(150), 0);
  v.zrus();
});

test('Přepálená místa se stáčejí k bílé, běžné barvy zůstanou podle snímku', () => {
  // Stejný výpočet jako v mekkaSvetla, přečtený přímo z upraveného shaderu.
  const kusy = { ShaderChunk: { tonemapping_pars_fragment: T.ShaderChunk.tonemapping_pars_fragment }, CustomToneMapping: T.CustomToneMapping }, grafika = {};
  mekkaSvetla(kusy, grafika);
  assert.equal(grafika.toneMapping, T.CustomToneMapping);
  const kod = kusy.ShaderChunk.tonemapping_pars_fragment;
  assert.ok(kod.includes('if(v>.7)'), 'křivka se do shaderu nevložila');
  assert.equal((kod.match(/vec3 CustomToneMapping\(/g) || []).length, 1);
  const krivka = c => { const v = Math.max(...c); if (v <= .7) return c; const n = 1 - .09 / (v - .4), k = 1 / (1 + .12 * (v - n)); return c.map(a => n + (a * n / v - n) * k); };
  assert.deepEqual(krivka([.4, .69, .1]), [.4, .69, .1]);
  let pred = .7;
  for (let v = .7; v < 8; v += .05) { const [r] = krivka([v, v, v]); assert.ok(r >= pred - 1e-6 && r < 1, v + ' → ' + r); pred = r; }
  const [r, g, b] = krivka([3, 1.5, .6]);
  assert.ok(r > g && g > b && r <= 1 && b > .2, 'odstín zůstává, jen světlá');
});
