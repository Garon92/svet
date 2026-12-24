import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../assets/vendor/three-187/three.module.js';
import { strom } from '../assets/planeta/vegetace.js';
import { korunaZblizka } from '../assets/planeta/koruny-zblizka.js';
import { hloubkaKarty, kartaStromu, kresbaKarty, obrysStromu, PATRA, rozmerStromu, SKLONY, STRAN, UHLY, vrcholKarty } from '../assets/planeta/koruny-zdalky.js';

const druhy = [['listnac', 0], ['prales', 6], ['briza', 0], ['akacie', 0], ['borovice', 0], ['smrk', 1], ['cypris', 1], ['palma', 4], ['baobab', 19], ['ker', 5], ['ker', 20]];
// Trsy listí modelu označí stejně jako krajina: větvičky je na snímku nahradí.
const casti = (druh, typ) => {
  const o = { pas: 'mirne', stromy: [druh, druh], dalsiStromy: { [typ]: druh } }, vzor = strom(typ, true, o), { uv } = vzor.attributes;
  vzor.setAttribute('zblizka', new T.BufferAttribute(Float32Array.from({ length: uv.count }, (_, i) => +!(uv.getX(i) > .5 && uv.getX(i) < .584 && uv.getY(i) > .416 && uv.getY(i) < .5)), 1));
  return [vzor, korunaZblizka(vzor, druh, typ, o)].filter(Boolean);
};

test('Karta obsáhne celý strom i s větvičkami', () => {
  for (const [druh, typ] of druhy) {
    const c = casti(druh, typ), m = rozmerStromu(c), karta = kartaStromu(m, 1), { center, radius } = karta.boundingSphere;
    let kraj = 0;
    for (const { attributes: { position: p } } of c) for (let i = 0; i < p.count; i++) {
      const w = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i) - m.stred;
      assert.ok(w <= m.r && Math.abs(y) <= m.pul, `${druh} ${typ}`);
      assert.ok(Math.hypot(w, p.getY(i) - center.y) <= radius, `${druh} ${typ}: mimo kouli`);
      kraj = Math.max(kraj, w / m.r);
    }
    assert.ok(kraj > .97, `${druh} ${typ}: zbytečně široká`);
    assert.equal(karta.attributes.position.count, 2 * (PATRA + 1));
    assert.ok(karta.attributes.opada.array.every(x => x === 1));
  }
});

test('Oříznuté rohy karty nikde neuříznou strom a u pohledu ze země ušetří čtvrtinu plochy', () => {
  const plocha = new Map();
  for (const [druh, typ] of druhy) for (const bezTrsu of [true, false]) {
    const c = casti(druh, typ), m = rozmerStromu(c), obrys = obrysStromu(c, m, bezTrsu);
    assert.equal(obrys.length, UHLY.length * (PATRA + 1));
    assert.ok(obrys.every(x => x >= 0 && x <= 1));
    for (const stupnu of [0, 5, 12, 30, 47, 75, 90]) {
      const t = stupnu * Math.PI / 180, H = m.pul * Math.cos(t) + m.r * Math.sin(t), dolni = Math.min(UHLY.length - 2, UHLY.findLastIndex(u => u <= stupnu));
      // Stejně jako ve vrcholech karty platí širší ze dvou sousedních úhlů.
      const sirka = patro => Math.max(obrys[dolni * (PATRA + 1) + patro], obrys[(dolni + 1) * (PATRA + 1) + patro]);
      const naKarte = v => { const q = Math.min(PATRA - 1e-6, Math.max(0, (1 - v / H) / 2 * PATRA)), i = Math.floor(q); return sirka(i) + (sirka(i + 1) - sirka(i)) * (q - i); };
      for (const { attributes: { position: p, zblizka } } of c) for (let i = 0; i < p.count; i += 5) for (const azimut of [0, 1.1, 2.7]) {
        if (bezTrsu && zblizka?.getX(i)) continue;
        const x = p.getX(i) * Math.cos(azimut) - p.getZ(i) * Math.sin(azimut), z = p.getX(i) * Math.sin(azimut) + p.getZ(i) * Math.cos(azimut);
        const v = (p.getY(i) - m.stred) * Math.cos(t) - z * Math.sin(t);
        assert.ok(Math.abs(x) / m.r <= naKarte(v) + 1e-4, `${druh} ${typ} ${stupnu}°: ${Math.abs(x) / m.r} > ${naKarte(v)}`);
      }
      if (bezTrsu) for (let i = 0; i < PATRA; i++) plocha.set(stupnu, (plocha.get(stupnu) || 0) + (sirka(i) + sirka(i + 1)) / 2 / PATRA / druhy.length);
    }
  }
  assert.ok(plocha.get(0) < .72 && plocha.get(5) < .72 && plocha.get(90) < .85, JSON.stringify([...plocha]));
});

test('Programy karty jsou úplné a stín čte jen jeden snímek', () => {
  for (const kod of [vrcholKarty(false), vrcholKarty(true), kresbaKarty(false), kresbaKarty(true), hloubkaKarty]) {
    assert.ok(!/undefined|NaN|\$\{/.test(kod));
    for (const [a, b] of ['()', '{}', '[]']) assert.equal(kod.split(a).length, kod.split(b).length);
  }
  assert.ok(vrcholKarty(true).includes('bool zblizka=false') && !vrcholKarty(true).includes('cameraPosition'));
  assert.ok(vrcholKarty(false).includes('cameraPosition'));
  // Mezi holými větvičkami se do hloubky neposouvá.
  assert.ok(kresbaKarty(false).includes('posun') && !kresbaKarty(true).includes('vec2 posun'));
  assert.equal(STRAN, 8);
  assert.ok(SKLONY.every((s, i) => s > (SKLONY[i - 1] ?? 0) && s < 90));
});
