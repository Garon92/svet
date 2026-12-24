import assert from './tvrzeni.mjs';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

// Pole mají jen tolik hodnot, aby i test s vypnutou ochranou vzal nejvýš pár set MB.
const N = 5000, rada = () => Float32Array.from({ length: N }, (_, i) => i);
const chyba = f => { try { f(); } catch (e) { return e; } return null; };

test('Neúspěšné porovnání velkých hodnot ohlásí jen první rozdíl', () => {
  const jina = rada(); jina[1234] = -7;
  const mesto = () => ({ domy: Array.from({ length: N }, (_, i) => ({ id: i })) }), prestavene = mesto(); prestavene.domy[42].id = 'x';
  for (const [f, cekam] of [
    [() => assert.equal({ mapa: rada() }, null), 'místo null'],
    [() => assert.equal(rada(), rada()), 'stejný obsah, ale jiný objekt'],
    [() => assert.deepEqual(rada(), jina), '[1234]: 1234 místo -7'],
    [() => assert.deepEqual(rada(), rada().subarray(1)), '.length: 5000 místo 4999'],
    [() => assert.deepEqual(mesto(), prestavene), ".domy[42].id: 42 místo 'x'"],
    [() => assert.deepEqual(rada(), jina, 'výšky'), 'výšky · hodnota[1234]'],
    [() => assert.equal('a\n'.repeat(N) + 'b', 'a\n'.repeat(N) + 'c'), `od znaku ${2 * N}: 'b' místo 'c'`],
  ]) {
    const e = chyba(f);
    assert.equal(e?.name, 'AssertionError', String(f));
    assert.ok(e.message.includes(cekam), `${f}: ${e.message.slice(0, 200)}`);
    assert.ok(e.message.length < 300 && !e.message.includes('\n'), String(f));
  }
});

test('Shodné velké hodnoty projdou a malé se porovnávají jako vždycky', () => {
  const pole = rada(), kruh = {}; kruh.sam = kruh;
  assert.equal(pole, pole);
  assert.deepEqual(rada(), rada());
  assert.equal(NaN, NaN);
  assert(true);
  const e = chyba(() => assert.deepEqual([1, 2], [1, 3]));
  assert.ok(e.message.includes('+   2') && e.message.includes('-   3'), e.message);
  assert.equal(chyba(() => assert.equal(1, 2, 'zpráva')).message.split('\n')[0], 'zpráva');
  assert.equal(chyba(() => assert.equal(kruh, null)).name, 'AssertionError');
  assert.equal(chyba(() => assert.equal(rada(), null, new TypeError('vlastní'))).message, 'vlastní');
  assert.equal(chyba(() => assert.equal(undefined)).code, 'ERR_MISSING_ARGS');
});

test('Všechny testy planety používají hlídané porovnání', async () => {
  const slozka = new URL('./', import.meta.url), testy = (await readdir(slozka)).filter(f => /^test_planeta.*\.mjs$/.test(f));
  assert.ok(testy.length > 100);
  for (const f of testy) assert.doesNotMatch(await readFile(new URL(f, slozka), 'utf8'), /from ['"](node:)?assert/, `${f}: import assert from './tvrzeni.mjs'`);
});
