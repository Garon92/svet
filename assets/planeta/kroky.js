// Jednotkou fáze je celý cyklus (došlap stejné nohy). Během opory
// se kotník vrací stejnou rychlostí, jakou se postava pohybuje vpřed.
import { POSTAVA } from './meritko.js?v=a71cfc10';

const sat = x => Math.max(0, Math.min(1, x));
const hladce = x => (3-2*x)*x*x;
export const beh = rychlost => hladce(sat((rychlost-1.6)/(3.2-1.6)));
export const delkaKroku = v => .73*Math.min(1, .52+v*.39) + .36*beh(v) + .72*sat((v-3.2)/(POSTAVA.beh-3.2));

function chodidlo(noha, faze, sila, beh, smer, krok, pata, delka, vyskaBoty) {
  const opora = .51 - .17*beh - .14*sat((krok-1.09)/.72);
  const u = faze - Math.floor(faze);
  const t = sat((u-opora)/(1-opora)), v = sat(u/opora);
  const rozkrok = krok * opora * sila;
  const z = rozkrok * (2*v-1-2*hladce(t));
  const zdvih = Math.sin(Math.PI*t);
  // Převalení od paty ke špičce. Při běhu se pata vrací výš pod pánev.
  const spicka = smer * sila * (.15*Math.cos(v*Math.PI/2)**6 -
    (1+beh*.48)*.29*hladce(sat((v-.67)*3)) + (.44+.1392*beh)*hladce(t) -
    (.17+.41*beh)*zdvih*zdvih);
  const hrana = spicka<0 ? -delka : pata;
  noha.z = smer*z + Math.sin(spicka)*vyskaBoty + hrana*(1-Math.cos(spicka));
  noha.y = vyskaBoty*Math.cos(spicka) + Math.sin(spicka)*hrana +
    sila*zdvih*zdvih*(.082+.156*beh);
  noha.bota = spicka;
  noha.opora = u<=opora;
}

function koleno(noha,vyska,a,b) {
  const y = vyska-noha.y;
  const l = Math.min(a+b,Math.hypot(y,noha.z));
  const uhel = Math.atan2(-noha.z,y);
  noha.stehno = uhel + Math.acos(sat((a*a+l*l-b*b)/(2*a*l)));
  noha.ohyb = -Math.acos(Math.max(-1, Math.min(1,(l*l-a*a-b*b)/(2*a*b))));
}

// Dvě stejně dlouhé fáze. Nejvýše smí být pánev tam, kam dosáhnou
// obě nohy. Z dané polohy chodidla dopočítáme ohyb kolene kosinovou větou.
export function postoj(nohy, faze, sila, sprint, smer, krok, stlaceni = 0, oblek = false, podlaha) {
  const a = oblek ? POSTAVA.stehno : .432, b = oblek ? POSTAVA.holen : .395;
  const bota = oblek ? POSTAVA.chodidlo : .088;
  const dech = Math.cos(faze*4*Math.PI);
  let vyska = a+b+bota - stlaceni - sila*(.03+.017*dech + sprint*(.028+.028*dech));
  for (let i=0; i<2; i++) {
    const n = nohy[i];
    chodidlo(n, faze+.5*i, sila, sprint, smer, krok, oblek ? .104 : .081, oblek ? .196 : .182, bota);
    if(podlaha) n.y+=podlaha(n.z);
    vyska = Math.min(vyska,n.y + Math.sqrt(Math.max(0,(a+b)**2-n.z**2)) - .0015*sila);
  }
  for (const n of nohy) koleno(n,vyska,a,b);
  return vyska;
}
