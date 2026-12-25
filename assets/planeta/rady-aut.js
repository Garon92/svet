import { generator, omez } from './prostor.js?v=0e2abc97';
import { podilyUlic } from './ulice-kraje.js?v=0e2abc97';

// Řady stojících aut u obrubníku. Kolik jich v ulici bývá, vyšlo z 253 úseků ulic v 84 čtvrtích
// spočítaných na leteckých snímcích (docs/planeta-ulice.md): rozhoduje šířka vozovky, hustota
// obyvatel, bohatství země a druh ulice. Ve které ulici auta stojí doopravdy, hra neví.
const PODEL = 2.05, KOLMO = 4.8;
// Místo, které musí zbýt na jízdu: v obousměrné a v jednosměrné ulici.
const JIZDA = { minor:[3.6, 3], tertiary:[5, 3.2], secondary:[5.8, 3.4] };
const tabulka = s => new Map(s.split(',').flatMap(r => { const [n, ...staty] = r.split(' '); return staty.map(k => [k, +n]); }));
// Kde bývá u obrubníku plněji a kde prázdněji než v zemích se stejnou hustotou a bohatstvím.
const PLNOST = tabulka('.7 YEM CHN GBR,.6 SYR,.5 ESP PRT,.4 DEU AUT IRL,.3 PER CZE SVK KEN IRN,.2 SVN TUR BGR HRV HUN GRC MLT,.1 MAR ROU POL USA KAZ AUS NZL FRA BEL CHE MEX,' +
  '-.2 THA KHM LAO,-.3 KOS PRI PHL BRA COG MYS ARE IND BGD,-.4 RUS ZAF KOR COL MLI NER TCD BFA TWN,-.5 VNM,-.6 BHR KWT QAT OMN,-.7 SAU JPN');
// Jak často stojí auta v široké ulici kolmo nebo šikmo k obrubníku.
const NAPRIC = tabulka('.7 POL,.6 CZE SVK SVN BGR,.4 HRV HUN ROU SRB BIH MKD MNE LTU KEN,.3 ALB LVA EST UKR BLR RUS THA MYS YEM SAU,.25 ESP ITA PRT AUS NZL,.2 FRA GRC KAZ CHN TUR,.02 USA CAN DEU GBR IRL ARE JPN KOR');

// Podíl obsazených míst na plnější straně ulice.
export function obsazenost({ w, trida, jednosmerka, mezi, lide = -1, stat }) {
  const hdp = Math.max(1, (podilyUlic(stat)?.[6] ?? .2) * 100);
  const u = -1.35 + 1.39 * Math.log(Math.min(14, w) / 8) + .36 * Math.log(omez(lide < 0 ? 6000 : lide, 300, 40000) / 8000) + .55 * Math.log(hdp / 30) +
    (trida === 'secondary' ? -.69 : trida === 'tertiary' ? -.2 : 0) + (mezi && mezi < 24 ? .44 : 0) + (jednosmerka ? .69 : 0) + (PLNOST.get(stat) || 0);
  return 1 / (1 + Math.exp(-u));
}

// Hloubka řady a podíl obsazených míst vlevo a vpravo od osy: [hloubka, podíl, hloubka, podíl].
export function radyUlice(t, { mezi, lide, stat, vlevo }) {
  const { w, trida, jednosmerka, parkovani = [0, 0], pruhy } = t, jizda = JIZDA[trida];
  if (!jizda || w < 5 || t.most || t.tunel || t.zakaz || t.bezPesich || ['parking_aisle', 'driveway', 'alley', 'pedestrian'].includes(t.podtrida)) return;
  const nahoda = generator(['řady', t.id, ...(t.kotva || t.p[0])]), p = obsazenost({ w, trida, jednosmerka, mezi, lide, stat });
  const [a, b, c, d, e] = [nahoda(), nahoda(), nahoda(), nahoda(), nahoda()];
  const misto = w - Math.max(jizda[jednosmerka ? 1 : 0], (pruhy > 1 ? pruhy : 0) * 2.8), smi = [parkovani[0] >= 0, parkovani[1] >= 0];
  const dolozeno = [parkovani[0] > 0, parkovani[1] > 0];
  if (misto < 1.85 || !smi[0] && !smi[1]) return;
  // Část ulic bývá bez aut i tam, kde by se vešla. Čím plnější čtvrť, tím je jich míň.
  const prazdna = .78 * Math.exp(-4 * p), stred = Math.min(.95, p / (1 - prazdna));
  let plna = a < prazdna ? 0 : omez(stred + (b - .5) * 1.7 * Math.sqrt(stred * (1 - stred)), .06, .97);
  if (dolozeno[0] || dolozeno[1]) plna = Math.max(plna, .3 + .4 * b);
  if (!plna) return;
  const napric = c < (NAPRIC.get(stat) ?? .08) && w >= (jednosmerka ? 8.5 : 9.5) && misto >= KOLMO;
  const prvni = napric ? KOLMO : Math.min(PODEL, misto), zbyva = misto - prvni;
  const druha = zbyva < 1.85 ? 0 : d < omez(.6 - .09 * (w - 7.5), .15, .6) ? 0 : plna * (.25 + .75 * e);
  // Jednosměrná ulice má auta po směru jízdy u kraje. Jinde rozhodne světová strana, takže
  // řada nepřeskakuje mezi navazujícími kusy téže ulice.
  const [x, z] = t.p[0], [u, v] = t.p.at(-1), kompas = -(v - z) * .77 + (u - x) * .64 > 0 ? 1 : 0;
  let strana = dolozeno[0] !== dolozeno[1] ? +dolozeno[1] : jednosmerka ? +(jednosmerka > 0 !== !!vlevo) : kompas;
  if (!smi[strana]) strana = 1 - strana;
  const ven = [0, 0, 0, 0];
  ven[2 * strana] = prvni; ven[2 * strana + 1] = napric ? plna * .8 : plna;
  if (smi[1 - strana] && (druha || dolozeno[1 - strana] && zbyva >= 1.85)) { ven[2 - 2 * strana] = Math.min(PODEL, zbyva); ven[3 - 2 * strana] = druha || .3; }
  return ven;
}

// Kolik z vozovky zbývá na jízdu a o kolik je ten pruh posunutý doprava od osy ulice.
export const jizdniPas = ({ w, rady }) => rady ? [w - rady[0] - rady[2], (rady[0] - rady[2]) / 2] : [w, 0];

// Doplní řady ulicím, které znají své okolí ze sirkyUlic().
export function radyAut(zaznam, stat, vlevo) {
  let ulic = 0;
  if (typeof vlevo === 'boolean') for (const [t, u] of zaznam) {
    if (!u.obec) continue;
    const rady = radyUlice(t, { mezi:u.mezi, lide:u.lide, stat, vlevo });
    if (rady) { t.rady = rady; ulic++; }
  }
  return ulic;
}
