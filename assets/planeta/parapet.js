// Kde v poli patra začíná okno. Stejný výpočet má shader (parapetKod) i modely říms, ostění
// a míst, kde stěna mizí v kopci (spodekOkna). Obyčejné okno v přízemí začíná aspoň metr nad
// chodníkem a horní hranu nechá v řadě s okny nad ním. Prosklené stěny, vrata hal, posuvné
// dveře na zahradu a okna apartmánů na terasu sahají níž. Výška je odhad.
import { typ } from './ctvrt.js?v=27da7ac0';

const NAD_ZEMI = 1.05, NEJMENSI = .85;
const NIZKO = [typ.sklo, typ.hala, typ.chram, typ.posuvne, typ.letovisko, typ.kancelare];

export function spodekOkna(arch, vyska, krok, prizemi) {
  const s = arch === typ.hala ? .59 : (.96 - vyska) * .56;
  return prizemi && !NIZKO.includes(arch) ? Math.max(s, Math.min(NAD_ZEMI / krok, s + vyska - NEJMENSI / krok)) : s;
}

// Vložka do shaderu stěny (fasada.js), kde jsou druhOken, vyska, parter, vyloha a míra zdi v metrech.
export const parapetKod = `
  float spodekRady=druhOken==${typ.hala}. ? .59 : (.96-vyska)*.56, vrsek=vyloha ? .79 : spodekRady+vyska;
  bool nizkoOkno=${NIZKO.map(d => `druhOken==${d}.`).join(' || ')};
  float spodek=vyloha ? .105 : parter && !nizkoOkno ? max(spodekRady,min(${NAD_ZEMI}/miraZdi.y,vrsek-${NEJMENSI}/miraZdi.y)) : spodekRady;`;
