// node --test tools/test_planeta_rozplyn.mjs – kopie obrazu položená přes hru zmizí i tam, kde jsou animace
// vypnuté. V úsporném režimu dřív zůstala ležet a hlavní obraz stál až do obnovení stránky.
import { test, mock } from 'node:test';
import assert from './tvrzeni.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { rozplyn } from '../assets/planeta/rozplyn.js';

test('Kopie obrazu zmizí po animaci, a když animace neběží, nejpozději za vteřinu', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const prvek = finished => ({ pryc: false, remove() { this.pryc = true; }, ...(finished && { animate(kroky, { duration }) { this.ms = duration; return { finished }; } }) });
    const prvky = [Promise.resolve(), Promise.reject(new Error('zrušeno')), new Promise(() => {}), undefined].map(prvek);
    for (const p of prvky) rozplyn(p, 380);
    for (let i = 0; i < 4; i++) await Promise.resolve();
    assert.deepEqual(prvky.map(p => p.pryc), [true, true, false, false]);
    assert.equal(prvky[0].ms, 380);
    mock.timers.tick(1000);
    assert.ok(prvky.every(p => p.pryc));
  } finally { mock.timers.reset(); }
});

test('Hra nikde nespoléhá jen na konec animace nebo přechodu ze stylů', () => {
  assert.match(readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8'), /\.uspora \*[^{]*\{ animation: none !important; transition: none !important; \}/);
  const slozka = new URL('../assets/planeta/', import.meta.url);
  for (const f of readdirSync(slozka).filter(f => f.endsWith('.js'))) {
    const t = readFileSync(new URL(f, slozka), 'utf8');
    assert.ok(!t.includes('animationend'), f);
    for (const [, co] of t.matchAll(/(\w+)\.addEventListener\('transitionend'/g)) assert.ok(t.includes(`setTimeout(() => ${co}.remove()`), `${f}: ${co}`);
  }
});
