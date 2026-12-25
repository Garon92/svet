// Stromy, keře a byliny kolem hráče předává starý svět sousednímu. Oba by je sice osadily
// podle stejné náhody, druh povrchu i koruny ale zpřesňují z letecké fotky, a tu má každý jinak
// oříznutou. Před očima by se tak po přeletu proměnila většina stromů.
import { druhStromu } from './skladba.js?v=12371438';

// Fotka pokrývá 768 m na každou stranu od středu světa. Dál je porost jen odhad a nový svět ho zná líp.
// Přesto mu předáme i odtud všechno, co hráč viděl zblízka.
const S_FOTKOU = 3;
const DRUHU = 23;

// Co o porostu dílu poví svět, ze kterého hráč odchází. Null znamená, že podrobnou podobu teprve
// staví, bez hodnoty si nový svět porost osadí sám.
export function predejPorost(dil, chceme, oblast, x, z, detail) {
  if (!dil?.les || dil.zFotekUlice) return;
  if (detail && !dil.detail && chceme?.detail) return null;
  if (!dil.detail && (Math.min(x, z) < -S_FOTKOU || Math.max(x, z) >= S_FOTKOU)) return;
  return { detail: dil.detail, les: dil.les, zakladnich: dil.zakladnich, byliny: dil.detailZeme,
    druhy: Array.from({ length: DRUHU }, (_, typ) => druhStromu(oblast, typ)) };
}

// Číslo druhu znamená v každém kraji jiný strom. Kdyby se kraje lišily, porost nepřevezmeme.
export const stejneDruhy = ({ les, druhy }, profil) => {
  for (let i = 5; i < les.length; i += 7) if (druhStromu(profil, les[i]) !== druhy[les[i]]) return false;
  return true;
};

// Jak hluboko pod terénem začíná model, aby na svahu nevisel ve vzduchu.
export const zapusteni = (typ, s) => typ >= 20 ? .05 : typ === 5 ? .16 * s : typ === 14 ? .025 * s : .27 * s;

// Vysadí převzaté rostliny na terén nového světa. Vzdálenému dílu stačí základní stromy, ty jsou
// v seznamu první. Vrátí jejich počet.
export function vysadPrevzaty({ les, byliny, zakladnich, detail: podrobny, posun: [dx, dz] }, detail, { teren, strecha, stromy, rostliny, misto }) {
  const zaklad = 7 * zakladnich, konec = podrobny && !detail ? zaklad : les.length;
  let pocet = 0;
  for (let i = 0; i < konec; i += 7) {
    const x = les[i] - dx, z = les[i + 2] - dz, s = les[i + 3], typ = les[i + 5], h = teren(x, z);
    if (strecha(x, z) > h) continue;
    misto?.(x, z, s, typ);
    stromy.push(x, h - zapusteni(typ, s), z, s, les[i + 4], typ, les[i + 6]);
    if (i < zaklad) pocet++;
  }
  if (detail && podrobny) for (let i = 0; i < byliny.length; i += 7) {
    const x = byliny[i] - dx, z = byliny[i + 2] - dz;
    rostliny.push(x, teren(x, z), z, byliny[i + 3], byliny[i + 4], byliny[i + 5], byliny[i + 6]);
  }
  return pocet;
}
