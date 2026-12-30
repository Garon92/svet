// Rozlišení obrazu podle plynulosti. Základ 1 odpovídá 2,25 milionu bodů. Pod ním se obraz zmenší,
// když počítač nestíhá. Nad něj se na jemném displeji zvětší, když hra běží bez zaváhání.
// Každá změna velikosti obraz na několik snímků zastaví. Hra proto začne tam, kde to zařízení
// zvládlo minule, zvětšuje po velkých krocích a nejraději, když hráč zrovna stojí.
const NEJMENE = .58, KROK = .215, KLID = 3, ZA_LETU = 30, PAUZA = 25;
export const JEMNE = 1.43;

// Úsporný režim kreslí nejvýš třicetkrát za vteřinu. Bez přepočtu by hra i rychlý počítač měla za pomalý,
// obraz i podrobnosti by pořád ubírala a už nikdy nevrátila.
export const plynulost = (fps, uspora) => !uspora ? fps : fps >= 27 ? 60 : fps >= 20 ? 40 : fps;

export function rozliseni(strop = 1, minule = 1) {
  let meritko = Math.min(strop, Math.max(NEJMENE, minule || 1)), overeno = meritko;
  let klid = 0, pomalu = 0, stoji = 0, pauza = 0;
  return {
    get meritko() { return meritko; },
    // Co zařízení opravdu zvládlo. Odtud začne příští výprava.
    get overeno() { return overeno; },
    // Volá se jednou za vteřinu. Vrací, jestli se má velikost změnit.
    vterina(fps, naMiste = true) {
      const pred = meritko;
      pauza = Math.max(0, pauza - 1);
      klid = fps >= (meritko < 1 ? 54 : 57) ? klid + 1 : 0;
      pomalu = fps < 55 ? pomalu + 1 : 0;
      stoji = fps < 26 ? stoji + 1 : 0;
      // Jediná pomalá vteřina bývá stavba krajiny. Menší obraz by ji nezrychlil.
      if (stoji > 1) meritko = Math.max(NEJMENE, Math.min(1, meritko) - KROK);
      else if (meritko > 1 && pomalu > 1) meritko = Math.max(1, meritko - KROK);
      if (meritko < pred) {
        overeno = meritko;
        pauza = PAUZA;
        pomalu = stoji = 0;
        return true;
      }
      if (klid < KLID) return false;
      overeno = meritko;
      if (meritko >= strop || pauza || klid < (naMiste ? KLID : ZA_LETU)) return false;
      meritko = Math.min(meritko < 1 ? 1 : strop, meritko + KROK);
      klid = 0;
      return true;
    },
  };
}
