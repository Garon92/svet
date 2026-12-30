// Dlouhá práce rozdělená na kousky (generátor). Další svět díky ní za letu vzniká mezi snímky
// a obraz se nezastaví. Kdo na výsledek čeká, dostane ho i najednou.
export function najednou(prace) {
  for (;;) {
    const { done, value } = prace.next();
    if (done) return value;
  }
}

// Pracuje zhruba zadaný počet milisekund. Vrátí true, až je všechno hotové.
export function chvili(prace, ms) {
  const konec = performance.now() + ms;
  do if (prace.next().done) return true;
  while (performance.now() < konec);
  return false;
}
