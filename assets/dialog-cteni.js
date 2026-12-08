import { akceSCtenim } from './hlas.js?v=3d079553';

// Akce i čtení jejího názvu mají vlastní tlačítko.
export function sCtenimDialogu(prvek, nazev) {
  const roh = prvek.matches('.tlacitko-start, .tlacitko-sekundarni, .tlacitko-stahnout, .vyprava-karta, .kviz-volba, .mapa-nahled, .tisk-volba, .napoveda-prepinac');
  return akceSCtenim(prvek, nazev, 'dialog-volba-s-hlasem', { tridaHlasu: roh ? 'hlas-v-rohu' : null });
}
