// Další svět za letu vzniká po kouscích mezi snímky a karta dostane všechno předem. Dřív se při
// tom obraz zastavil i na několik sekund.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { najednou, chvili } from '../assets/planeta/po-kouscich.js';
import { shadery } from '../assets/planeta/shadery.js';
import { bezUpravySvetel, stejneShadery } from '../assets/planeta/opar.js';

function* prace(kousku, ms, deni) {
  for (let i = 0; i < kousku; i++) {
    for (const od = performance.now(); performance.now() - od < ms;);
    deni.push(i);
    yield;
  }
  return 'svět';
}
test('Práci jde udělat najednou i po kouscích mezi snímky', () => {
  const deni = [];
  assert.equal(najednou(prace(5, 0, deni)), 'svět');
  assert.deepEqual(deni, [0, 1, 2, 3, 4]);
  deni.length = 0;
  const p = prace(40, 1, deni);
  assert.equal(chvili(p, 5), false);
  assert.ok(deni.length >= 1 && deni.length <= 6, `za pět milisekund ${deni.length} kousků`);
  let snimku = 1;
  while (!chvili(p, 5)) assert.ok(++snimku < 60);
  assert.equal(deni.length, 40);
  assert.ok(snimku > 5, `${snimku} snímků`);
  // Dlouhý kousek se nepřeruší, ale další už ten samý snímek nezačne.
  deni.length = 0;
  chvili(prace(9, 12, deni), 4);
  assert.deepEqual(deni, [0]);
  assert.throws(() => najednou((function* () { yield; throw new Error('vada'); })()), /vada/);
});

function karta() {
  const deni = [], cil = { cil: null };
  const programy = [['MeshLambertMaterial', 1], ['ShaderMaterial', 1], ['MeshPhongMaterial', 2]]
    .map(([type, usedTimes]) => ({ type, usedTimes, hotov: false, isReady() { return this.hotov; } }));
  return { deni, programy, grafika: {
    info: { programs: programy, autoReset: true }, shadowMap: { autoUpdate: true }, outputColorSpace: 'srgb', toneMappingExposure: 1.2,
    getRenderTarget: () => cil.cil, setRenderTarget(c) { cil.cil = c; },
    compile(cast, kamera, scena) { deni.push(['preklad', cast, scena]); },
    render(scena, kamera) {
      deni.push(['kresba', cil.cil, kamera, scena.children[0].children.filter(c => c.visible).map(c => c.name).join(), this.shadowMap.autoUpdate, this.info.autoReset]);
      if (this.vada) throw new Error('vada');
    },
  } };
}
test('Přeložené shadery přežijí opuštěný svět a na nehotové se čeká', () => {
  const { grafika, programy, deni } = karta(), s = shadery(grafika, new T.PerspectiveCamera());
  s.podrz(); s.podrz();
  assert.deepEqual(programy.map(p => p.usedTimes), [2, 1, 3], 'každý se podrží jednou a vlastní shader vůbec');
  assert.equal(s.hotovo(), false);
  for (const p of programy) p.hotov = true;
  assert.ok(s.hotovo());
  const scena = new T.Scene();
  s.svetla(scena);
  assert.ok(deni[0][1].isGroup && !deni[0][1].children.length && deni[0][2] === scena);
});
test('Nahrání do karty kreslí stranou jen jednu část se světly a nic po sobě nenechá', () => {
  const { grafika, deni } = karta(), s = shadery(grafika, new T.PerspectiveCamera());
  const scena = new T.Scene(), svet = new T.Group(), sit = jmeno => Object.assign(new T.Mesh(), { name: jmeno });
  const [dum, strom, skryty] = ['dum', 'strom', 'skryty'].map(sit), slunce = Object.assign(new T.DirectionalLight(), { name: 'slunce' });
  skryty.visible = false;
  svet.add(slunce, dum, strom, skryty);
  scena.add(svet);
  const po = () => {
    assert.deepEqual(svet.children.map(c => c.visible), [true, true, true, false]);
    assert.ok(grafika.shadowMap.autoUpdate && grafika.info.autoReset && grafika.getRenderTarget() === null);
  };
  s.nahraj(strom, scena);
  const [, cil, kamera, videt, stiny, pocitadla] = deni[0];
  assert.equal(videt, 'slunce,strom');
  assert.ok(cil.isWebGLRenderTarget && cil.width === 1 && cil.isXRRenderTarget, 'stejné shadery jako na obrazovce');
  assert.ok(!kamera.isPerspectiveCamera && !stiny && !pocitadla);
  po();
  grafika.vada = true;
  assert.throws(() => s.nahraj(dum, scena), /vada/);
  po();
  // Díl, který mezitím zmizel, se přeskočí.
  strom.removeFromParent();
  s.nahraj(strom, scena);
  assert.equal(deni.length, 2);
});
test('Odraz na vodě má shadery obrazovky a jas hry po něm zůstane', () => {
  const grafika = { outputColorSpace: 'srgb', toneMappingExposure: 1.3 }, cil = stejneShadery({ texture: {} }, grafika);
  assert.ok(cil.isXRRenderTarget && cil.texture.colorSpace === 'srgb' && cil.texture.internalFormat === 'RGBA8');
  let jas;
  bezUpravySvetel(grafika, () => { jas = grafika.toneMappingExposure; });
  assert.ok(jas < 0);
  assert.equal(grafika.toneMappingExposure, 1.3);
  assert.throws(() => bezUpravySvetel(grafika, () => { throw new Error('vada'); }), /vada/);
  assert.equal(grafika.toneMappingExposure, 1.3);
});
