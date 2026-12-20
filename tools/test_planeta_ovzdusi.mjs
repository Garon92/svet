// node --test tools/test_planeta_ovzdusi.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { ovzdusi } from '../assets/planeta/ovzdusi.js';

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
