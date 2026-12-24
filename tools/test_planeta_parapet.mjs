// Parapety v přízemí: shader a modely domu musí počítat stejnou výšku a okno musí začínat nad chodníkem.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { typ, rozmery } from '../assets/planeta/ctvrt.js';
import { spodekOkna, parapetKod } from '../assets/planeta/parapet.js';

// Vložka shaderu převedená na JavaScript, vrátí spodek a horní hranu okna.
const shader = new Function('druhOken', 'vyska', 'krok', 'parter', 'vyloha', 'const max=Math.max,min=Math.min,miraZdi={y:krok};' +
  parapetKod.replace(/\b(float|bool)\b/g, 'let') + 'return [spodek,vrsek];');
const NIZKO = ['sklo', 'hala', 'chram', 'posuvne', 'letovisko', 'kancelare'];

test('Shader i modely kreslí okno ve stejné výšce', () => {
  for (const arch of Object.values(typ)) for (const vyska of [.21, .39, .57, .75, .846]) for (const krok of [2.35, 2.9, 3.3, 4.4, 7])
    for (const prizemi of [false, true]) {
      const [s, v] = shader(arch, vyska, krok, prizemi, false), t = spodekOkna(arch, vyska, krok, prizemi);
      assert.ok(Math.abs(s - t) < 1e-9, `typ ${arch}, okno ${vyska}, patro ${krok} m: ${s} a ${t}`);
      assert.ok(Math.abs(v - spodekOkna(arch, vyska, krok) - vyska) < 1e-9);
    }
  assert.deepEqual(shader(typ.omitka, .5, 3, true, true).map(v => +v.toFixed(3)), [.105, .79]);
});

test('Obyčejné okno v přízemí začíná metr nad chodníkem a horní hranu si nechá', () => {
  for (const [jmeno, arch] of Object.entries(typ)) {
    const [, , vyska, krok] = rozmery[arch], [dole, nahore] = shader(arch, vyska, krok, true, false), [patro, horni] = shader(arch, vyska, krok, false, false);
    assert.equal(nahore, horni);
    if (NIZKO.includes(jmeno)) { assert.equal(dole, patro); continue; }
    assert.ok(dole * krok > 1.04, `${jmeno}: parapet ${(dole * krok).toFixed(2)} m`);
    assert.ok((nahore - dole) * krok > .84, `${jmeno}: okno jen ${((nahore - dole) * krok).toFixed(2)} m`);
  }
});

test('V nízkém patře zbude na okno aspoň 85 centimetrů a parapet se nikdy nesníží', () => {
  for (const vyska of [.21, .3, .48, .66, .84]) for (const krok of [2.35, 2.6, 3, 3.6]) {
    const s = spodekOkna(typ.omitka, vyska, krok, true), puvodni = spodekOkna(typ.omitka, vyska, krok);
    assert.ok(s >= puvodni);
    assert.ok(s === puvodni || (puvodni + vyska - s) * krok > .849);
    assert.ok(s === puvodni || s * krok < 1.0501);
  }
});
