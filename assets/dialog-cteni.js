import { akceSCtenim } from './hlas.js?v=5ebfca0b';

// Akce i čtení mají vlastní tlačítko. Předčítání tak neodešle formulář,
// nevybere odpověď ani nezmění nastavení. Text může vycházet z aktuální volby.
export function sCtenimDialogu(prvek, popis = prvek.getAttribute('aria-label') || prvek.textContent.trim(), cteni) {
  const pole = prvek.matches('input, select') ? prvek : prvek.querySelector('input, select');
  const precti = cteni || (() => {
    if (pole?.matches('select')) return `${popis}. ${pole.selectedOptions[0]?.textContent || ''}`;
    if (pole?.matches('input[type="checkbox"]')) return `${popis}. ${pole.checked ? 'Zapnuto.' : 'Vypnuto.'}`;
    if (pole?.matches('input[type="radio"]')) return `${popis}. ${pole.checked ? 'Vybráno.' : 'Nevybráno.'}`;
    if (prvek.matches('[role="radio"]')) return `${popis}. ${prvek.getAttribute('aria-checked') === 'true' ? 'Vybráno.' : 'Nevybráno.'}`;
    return popis;
  });
  return akceSCtenim(prvek, popis, precti, 'dialog-volba-s-hlasem');
}
