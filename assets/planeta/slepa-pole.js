// Kde ve zdi okno není a kde je jen malé. Mapa to neříká, rozhoduje druh domu, země a to,
// jestli zeď stojí do ulice (odhad). Boční zeď domku nebo hliněný dům v Sahelu mívá oken málo,
// průčelí městského domu má okno v každém poli.
//
// Kód zdi má osm bitů a cestuje v příznacích průčelí nad sedmi bity slohu (sloh.js):
//   0–3  kolik polí z šestnácti nemá okno,
//   4    prázdné jsou celé sloupce přes všechna patra, jinak každé pole zvlášť,
//   5–7  kolik ze zbylých šestnáctin má malé okno (koupelna, spíž, komora).
// Patnáct v prvních čtyřech bitech znamená zeď bez jediného okna, třeba štít nad okapem.
// Geometrie i materiál čtou stejné číslo, proto musí losovat stejně. Počítá se v celých číslech.
import { typ } from './ctvrt.js?v=423d6fd3';
import { omez } from './prostor.js?v=423d6fd3';
import { podilyUlic } from './ulice-kraje.js?v=423d6fd3';

export const BEZNE = 0, MALE = 1, PRAZDNE = 2, BEZ_OKEN = 15;
export const NASOBEK = 128;
// Přízemí domů, kde každé pole losuje zvlášť, má prázdných polí o tři šestnáctiny víc.
const VIC_V_PRIZEMI = 3;

export function druhPole(sloupec, patro, kod) {
  if (!(kod & 15)) return BEZNE;
  if ((kod & 15) === BEZ_OKEN) return PRAZDNE;
  const poSloupcich = kod & 16;
  let h = Math.imul(sloupec + 7, 73856093) ^ Math.imul((poSloupcich ? 97 : patro) + 3, 19349663);
  h = Math.imul(h ^ h >>> 15, 1274126177);
  h ^= h >>> 13;
  if ((h & 15) < (kod & 15) + (!poSloupcich && patro === 0 ? VIC_V_PRIZEMI : 0)) return PRAZDNE;
  return (h >>> 4 & 15) < kod >> 5 ? MALE : BEZNE;
}

// Totéž pro materiál. Celá čísla v shaderu přetékají stejně jako Math.imul.
export const druhPoleGlsl = `
int druhPole(vec2 k,int kod){
  if((kod&15)==${BEZ_OKEN}) return ${PRAZDNE};
  if((kod&15)==0 || k.x<0. || k.y<0.) return 0;
  bool poSloupcich=(kod&16)!=0;
  uint h=(uint(k.x+.5)+7u)*73856093u^((poSloupcich ? 97u : uint(k.y+.5))+3u)*19349663u;
  h=(h^(h>>15))*1274126177u;
  h^=h>>13;
  if(int(h&15u)<(kod&15)+(!poSloupcich && k.y<.5 ? ${VIC_V_PRIZEMI} : 0)) return ${PRAZDNE};
  return int((h>>4)&15u)<(kod>>5) ? ${MALE} : ${BEZNE};
}`;
// Malé okno má horní hranu ve stejné výšce jako ostatní.
export const MALA_SIRKA = .56, MALA_VYSKA = .52;

const kod = (prazdne, poSloupcich, male) => omez(Math.round(prazdne), 0, 12) | (poSloupcich ? 16 : 0) | omez(Math.round(male), 0, 7) << 5;

// Skleněné, veřejné a reprezentační stavby mají okna pravidelně ze všech stran.
const pravidelne = new Set([typ.sklo, typ.hala, typ.chram, typ.obchod, typ.skola, typ.kancelare, typ.ustav, typ.palac, typ.tovarna]);
const mestske = new Set([typ.mestsky, typ.cihla, typ.radovy, typ.okenice, typ.bytovy, typ.novy, typ.letovisko, typ.pavlac]);

// Jak moc se v zemi staví svépomocí: 0 v bohaté zemi, 1 v nejchudší. Odhad podle HDP na obyvatele.
export const svepomoc = stat => { const hdp = podilyUlic(stat)?.[6]; return hdp === undefined ? 0 : omez((.2 - hdp) / .14, 0, 1); };

// zed: {delka, nej, dvur, ulicni, poli, podelCela}
export function kodSteny(d, zed, stat) {
  const a = d.arch;
  if (d.zed || d.kamen || d.clanek || d.hrad || d.pamatka || d.moderni || d.rada || d.obchodniDum || d.hrazdeni ||
      pravidelne.has(a) || (d.patra || d.vyska / 3.1) >= 11) return 0;
  const { delka, nej, dvur, ulicni, poli, podelCela } = zed;
  const chude = svepomoc(stat), protejsi = podelCela || delka > .7 * nej;
  if (a === typ.hlineny) {
    // Hliněný dům se do ulice skoro nedívá. Jemenské věžové domy mají okna v patrech.
    if (stat === 'YEM') return kod(ulicni || dvur ? 1 : 3, false, 2);
    return ulicni ? kod(7, false, 5) : dvur ? kod(5, false, 4) : kod(10, false, 4);
  }
  if (a === typ.dvorec) return dvur ? 0 : ulicni ? kod(8, false, 5) : kod(11, false, 3);
  if (mestske.has(a)) {
    if (ulicni || protejsi && !dvur) return chude > .5 && a !== typ.mestsky ? kod(1, false, 1) : 0;
    return dvur ? kod(2, true, 4) : kod(4 + 2 * chude, true, 3);
  }
  if (a === typ.posuvne) return ulicni ? kod(2, false, 5) : dvur ? kod(1, false, 3) : kod(4, false, 6);
  if (ulicni) return poli < 4 ? 0 : kod(1 + 2 * chude, chude < .5, 1 + chude);
  if (dvur) return kod(2 + chude, chude < .5, 3);
  return protejsi ? kod(3 + 2 * chude, chude < .5, 3) : kod(6 + 2 * chude, chude < .5, 4);
}
