// Načtení dat bodových vrstev a dlaždic Objevuj v Node (pro nástroje kontrola_vrstev.mjs a prehled.mjs).
// Moduly webu počítají s prohlížečem – pro čtení dat stačí prázdné náhražky okna, dokumentu a úložiště.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const KOREN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function nactiVrstvy() {
  const tridy = { add() {}, remove() {}, toggle() {}, contains: () => false };
  globalThis.window ??= globalThis;
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  globalThis.document ??= {
    documentElement: { classList: tridy, style: {} }, body: { classList: tridy, style: {} }, addEventListener() {},
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {} }),
  };
  const imp = (m) => import(pathToFileURL(path.join(KOREN, 'assets', m)).href);
  const [{ SADY }, { SADY2 }, { OBJEVUJ, NA_GLOBU, STARE_POLOZKY, VZHLED }] = await Promise.all([imp('body-vrstvy.js'), imp('sady2.js'), imp('objevuj.js')]);
  return { SADY, SADY2, OBJEVUJ, NA_GLOBU, STARE_POLOZKY, VZHLED };
}
