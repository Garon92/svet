import { akceSCtenim } from './hlas.js?v=ade2004f';

// Akce i čtení jejího názvu mají vlastní tlačítko.
export function sCtenimDialogu(prvek, nazev) {
  return akceSCtenim(prvek, nazev, 'dialog-volba-s-hlasem');
}
