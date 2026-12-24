// Tvrzení pro testy Živé planety. Když neprojde porovnání velkých polí, Node skládá
// rozdíl řádek po řádku a paměť na to roste s druhou mocninou délky. Mapa se sto tisíci
// hodnot si řekne o 80 GB a shodí celý počítač. Velké hodnoty proto ohlásíme samy,
// jen prvním místem, kde se liší. Malé vypíše Node jako vždycky.
import assert from 'node:assert/strict';
import { inspect, isDeepStrictEqual } from 'node:util';

// Rozdíl dvou různých polí po dvou tisících hodnot zabere asi 130 MB.
const NEJVIC = 2000;

// Zabrala by hodnota ve výpisu víc řádků, než je mez?
function velka(hodnota) {
  let zbyva = NEJVIC;
  const cesta = new Set();
  const projdi = x => {
    zbyva--;
    if (typeof x === 'string') { for (let i = x.indexOf('\n'); i >= 0 && zbyva >= 0; i = x.indexOf('\n', i + 1)) zbyva--; return; }
    if (x === null || typeof x !== 'object' || cesta.has(x)) return;
    if (ArrayBuffer.isView(x)) { zbyva -= x.length ?? 1; return; }
    cesta.add(x);
    for (const y of x instanceof Map || x instanceof Set || Array.isArray(x) ? x.values() : Object.values(x)) { if (zbyva < 0) break; projdi(y); }
    cesta.delete(x);
  };
  projdi(hodnota);
  return zbyva < 0;
}

const ukaz = x => inspect(x, { depth: 0, maxArrayLength: 3, maxStringLength: 60, breakLength: Infinity, compact: true });
const slozena = x => x !== null && typeof x === 'object';

// První rozdíl i s cestou k němu, třeba „.mapa[17]: 3 místo 4“.
function rozdil(a, b, cesta = '') {
  if (typeof a === 'string' && typeof b === 'string') {
    let i = 0; while (a[i] === b[i] && i < a.length) i++;
    return `${cesta} od znaku ${i}: ${ukaz(a.slice(i, i + 60))} místo ${ukaz(b.slice(i, i + 60))}`;
  }
  if (slozena(a) && slozena(b)) {
    const rada = x => Array.isArray(x) || ArrayBuffer.isView(x);
    if (rada(a) && rada(b) && a.length !== b.length) return `${cesta}.length: ${a.length} místo ${b.length}`;
    for (const k of rada(a) && rada(b) ? a.keys() : new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!isDeepStrictEqual(a[k], b[k])) return rozdil(a[k], b[k], cesta + (typeof k === 'number' ? `[${k}]` : '.' + k));
    }
    if (isDeepStrictEqual(a, b)) return `${cesta}: stejný obsah, ale jiný objekt`;
  }
  return `${cesta}: ${ukaz(a)} místo ${ukaz(b)}`;
}

const hlidane = Object.assign((...a) => assert(...a), assert);
for (const [jmeno, shoda] of Object.entries({ equal: Object.is, strictEqual: Object.is, deepEqual: isDeepStrictEqual, deepStrictEqual: isDeepStrictEqual })) {
  hlidane[jmeno] = function tvrdi(a, b, zprava) {
    if (arguments.length > 1 && shoda(a, b)) return;
    if (!velka(a) && !velka(b)) assert[jmeno](...arguments);
    throw zprava instanceof Error ? zprava : new assert.AssertionError({
      message: `${zprava ? zprava + ' · ' : ''}hodnota${rozdil(a, b)}`, operator: jmeno, stackStartFn: tvrdi });
  };
}
export default hlidane;
