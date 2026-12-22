// Rozlišení obrazu podle plynulosti. Základ 1 odpovídá 2,25 milionu bodů.
// Pod ním se obraz zmenší, když počítač nestíhá. Nad něj se na jemném
// displeji zvětší, jen když hra běží bez zaváhání, a při poklesu se vrátí.
const NEJMENE = .58, KROK = .11, KLID = 3, PAUZA = 25;
export const JEMNE = 1.43;

export function rozliseni(strop = 1) {
  let meritko = 1, klid = 0, pomalu = 0, pauza = 0;
  return {
    get meritko() { return meritko; },
    // Volá se jednou za vteřinu. Vrací, jestli se má velikost změnit.
    vterina(fps) {
      const minule = meritko;
      pauza = Math.max(0, pauza - 1);
      klid = fps >= 57 ? klid + 1 : 0;
      pomalu = fps < 55 ? pomalu + 1 : 0;
      if (fps < 26) meritko = Math.max(NEJMENE, Math.min(1, meritko) - .12);
      else if (meritko < 1) { if (fps > 53) meritko = Math.min(1, meritko + .04); }
      else if (meritko > 1 && pomalu > 1) {
        meritko = Math.max(1, meritko - KROK);
        pauza = PAUZA;
        pomalu = 0;
      } else if (meritko < strop && klid >= KLID && !pauza) {
        meritko = Math.min(strop, meritko + KROK);
        klid = 0;
      }
      return meritko !== minule;
    },
  };
}
