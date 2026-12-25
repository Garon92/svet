// Balkony bytových domů podle země. Mapa je nezná, tabulka je ruční odhad podle toho,
// jak se kde staví. Aténský činžák má balkon přes celé průčelí v každém patře a k němu
// markýzu, korejský zasklenou lodžii, dillíský mříž. V New Yorku dům balkon většinou nemá.
// Jak se balkon nakreslí, je v balkony.js.
import { typ } from './ctvrt.js?v=ee586d93';
import { omez, generator } from './prostor.js?v=ee586d93';

// [domů s balkony, z nich průběžné, zasklené, s mříží, s markýzou nebo závěsem], v procentech.
export const ZEME = {
  GRC:[92,88,4,0,55], CYP:[90,80,6,0,30], ISR:[85,45,35,0,10], LBN:[90,70,25,0,40], SYR:[75,50,28,0,32], EGY:[80,35,25,0,16], TUR:[85,48,34,0,10],
  JOR:[50,20,12,0,3], PSE:[55,25,12,0,3], DZA:[72,30,20,30,6], TUN:[60,25,10,20,6], MAR:[50,20,10,18,6], LBY:[60,30,10,10,5],
  ESP:[80,45,20,0,40], PRT:[65,35,35,0,10], ITA:[85,50,8,0,40], MLT:[80,20,55,0,5], ALB:[90,60,20,0,30], MKD:[85,50,25,0,10], MNE:[80,45,22,0,15],
  HRV:[70,38,15,0,14], SVN:[70,40,12,0,8], BIH:[72,40,25,0,6], SRB:[72,40,30,0,5], KOS:[80,50,20,0,5], BGR:[90,50,50,0,5], ROU:[90,45,65,0,2],
  MDA:[88,38,62,0,0], UKR:[88,34,60,0,0], RUS:[85,30,64,0,0], BLR:[86,32,62,0,0], KAZ:[85,32,64,0,0], KGZ:[84,34,60,0,0], UZB:[84,40,55,0,2],
  TJK:[84,42,50,0,2], TKM:[80,40,45,0,2], GEO:[95,60,34,0,2], ARM:[85,42,50,0,2], AZE:[86,46,54,0,2], MNG:[80,30,70,0,0],
  HUN:[62,28,10,0,3], CZE:[58,25,20,0,2], SVK:[70,32,32,0,1], POL:[72,30,14,0,1], DEU:[58,18,5,0,9], AUT:[62,30,8,0,8], CHE:[78,52,10,0,26], LIE:[78,52,10,0,20],
  FRA:[55,40,5,0,14], BEL:[45,40,4,0,4], LUX:[55,38,4,0,4], NLD:[82,76,3,0,10], GBR:[32,34,2,0,0], IRL:[45,30,3,0,0], DNK:[60,36,10,0,0],
  SWE:[80,30,26,0,2], NOR:[85,42,22,0,3], FIN:[90,40,62,0,0], ISL:[72,36,15,0,0], EST:[72,30,46,0,0], LVA:[72,30,50,0,0], LTU:[78,32,54,0,0],
  USA:[26,26,0,0,0], CAN:[60,58,4,0,0], MEX:[32,24,4,8,2], GTM:[35,25,2,20,0], CRI:[40,30,2,20,0], PAN:[78,60,6,8,0], CUB:[80,60,8,20,3], DOM:[80,52,2,36,2], PRI:[80,62,2,32,2],
  BRA:[72,38,20,4,0], ARG:[85,66,5,0,14], URY:[84,64,8,0,12], CHL:[70,42,8,0,2], PRY:[80,60,2,6,2], PER:[35,20,5,6,0], COL:[48,26,4,8,0], VEN:[62,46,10,36,0], ECU:[40,22,4,10,0], BOL:[32,22,5,2,0],
  IND:[90,46,10,55,2], BGD:[95,50,5,85,2], PAK:[75,42,5,38,3], LKA:[80,52,2,28,2], NPL:[75,42,3,10,0], AFG:[40,50,8,0,0], IRN:[60,42,10,0,8], IRQ:[52,42,8,14,4],
  THA:[80,52,5,44,8], VNM:[90,56,8,60,5], KHM:[90,72,2,58,5], LAO:[84,64,2,34,3], MMR:[85,60,5,58,4], MYS:[60,32,8,48,3], SGP:[38,30,8,10,0], IDN:[55,34,2,10,2], PHL:[50,32,5,44,3],
  CHN:[90,36,74,26,0], HKG:[26,24,30,10,0], MAC:[60,40,20,70,0], TWN:[85,52,32,52,2], KOR:[90,90,92,0,0], PRK:[90,52,60,0,0], JPN:[90,95,0,0,0],
  NGA:[65,52,0,30,0], GHA:[72,54,0,22,0], KEN:[80,42,0,30,0], ETH:[70,42,3,8,0], TZA:[75,44,0,42,0], UGA:[75,48,0,28,0], RWA:[62,42,0,8,0], SEN:[70,52,0,22,0], CIV:[75,54,2,24,0],
  CMR:[70,52,0,30,0], COD:[62,48,0,30,0], AGO:[85,52,14,34,0], MOZ:[85,54,5,36,0], MDG:[70,56,0,10,0], ZAF:[52,40,3,10,0], NAM:[45,36,2,10,0], ZWE:[60,46,2,14,0], ZMB:[60,46,0,18,0],
  ARE:[55,40,10,0,0], SAU:[35,18,12,10,0], QAT:[45,34,10,0,0], KWT:[50,32,18,0,0], BHR:[50,32,12,0,0], OMN:[42,26,6,6,0], YEM:[10,20,0,0,0],
  AUS:[75,42,4,0,0], NZL:[62,34,4,0,0],
};
ZEME.PSX = ZEME.PSE;
// Kde země v tabulce chybí, stačí odhad kraje.
export const KRAJE = { stred:[60,28,12,0,3], stredomori:[78,46,14,0,20], sever:[72,34,22,0,1], vychod:[85,45,45,15,0], monzun:[78,48,4,38,2], tropy:[72,50,1,24,0], suche:[52,32,10,8,3], kolonie:[52,36,5,12,2], atlantik:[74,52,4,20,1], vysocina:[45,30,5,4,0] };
const zeme = profil => profil.stat || profil.odhadJizdy;
const podily = profil => ZEME[zeme(profil)] || KRAJE[profil.region] || [45,34,5,4,0];

// Podíl balkonů s plným parapetem místo zábradlí, v procentech (odhad).
export const plnyParapet = Object.fromEntries(('JPN75 KOR45 TWN60 CHN50 HKG70 MAC60 IND45 PAK50 BGD35 NPL40 LKA40 IDN30 PHL35 VNM30 THA30 MYS40 KHM30 MMR35 EGY55 JOR50 SYR60 LBN40 ' +
  'IRQ60 IRN35 MAR50 DZA60 TUN50 LBY60 TUR35 GRC35 CYP40 ISR60 PSX55 SAU60 ARE45 YEM50 BRA45 MEX40 GTM35 HND35 COL35 ECU40 PER40 BOL40 VEN40 NGA45 GHA40 KEN40 ' +
  'UGA40 TZA40 ETH35 COD45 AGO45 MOZ40 SEN45 CIV45 CMR45 ESP30 PRT30 ITA18').split(' ').map(v => [v.slice(0,3), v.slice(3) / 100]));

const byty = new Set([typ.bytovy, typ.novy, typ.prosty, typ.letovisko, typ.omitka, typ.veranda]);
// Domy, které v Evropě a v Americe bývají starší než zvyk stavět balkony. V Řecku, Turecku, Egyptě,
// Bangladéši nebo Koreji stojí ve stejném slohu i poválečné činžáky.
const starsi = new Set([typ.okenice, typ.mestsky, typ.cihla, typ.pavlac]);
const PODIL_STARSICH = { GRC:1, CYP:1, ISR:1, LBN:1, SYR:.9, EGY:1, TUR:.95, JOR:.9, PSE:.9, ALB:1, MKD:1, KOS:1, BGR:.9, MNE:.7, BIH:.8, SRB:.6, GEO:1, ARM:.9, AZE:.9, MLT:1,
  DZA:.9, TUN:.8, LBY:.9, MAR:.7, IRN:.9, IRQ:.9, BGD:1, IND:1, PAK:1, LKA:1, NPL:1, KOR:1, CHN:1, TWN:1, PRK:1, JPN:1, VNM:1, THA:1, KHM:1, BRA:.8, COL:.9, VEN:.8, ARG:.4, URY:.4, GBR:.1, IRL:.1, USA:.12, FRA:.12 };

// Vlastnosti balkonů jednoho domu, nebo null. Druh: 0 otevřený, 1 zasklený, 2 mříž, 3 markýzy.
export function balkonyDomu(d, profil, patra) {
  const stat = zeme(profil), stary = starsi.has(d.arch);
  if (!(patra >= 3) || d.arch !== typ.posuvne && !stary && !byty.has(d.arch)) return null;
  if (d.zed || d.kamen || d.clanek || d.hrad || d.pamatka || d.moderni || d.obchodniDum || d.hrazdeni || d.hospodarska || d.sportovniHala) return null;
  const los = generator(['balkony', d.stylSekce ?? d.id ?? d.styl]), [dum, prubezne, sklo, mriz, markyza] = podily(profil).map(p => p / 100);
  // Ve východní Asii patří nižší domy s obchody v přízemí firmám, balkony mívají málokdy.
  const firemni = profil.region === 'vychod' && patra < 9 && (d.prodejna || d.obchody?.length) ? .45 : 1;
  if (los() >= omez(dum * firemni * (d.arch === typ.posuvne ? .6 : stary ? PODIL_STARSICH[stat] ?? .25 : 1), 0, .97)) return null;
  const r = los(), vcelku = los() < prubezne * (stary && (PODIL_STARSICH[stat] ?? 0) < .5 ? .1 : 1);
  return { vcelku, druh:r < sklo ? 1 : r < sklo + mriz ? 2 : r < sklo + mriz + markyza ? 3 : 0, byt:7 + 4 * los(), plny:d.styl * 29 % 1 < (plnyParapet[stat] ?? .06) };
}

// Balkony na jedné zdi: {druh, poli, vcelku, plny, posun}, nebo null. Do ulice a na opačnou stranu
// je dům mívá, na boky a do světlíků ne. Průběžný balkon se dělí mezi byty po dvou až pěti polích
// tak, aby na konci zdi nezbyl kus. Když to nevyjde, je o pole užší hned první byt (posun).
export function balkonySteny(b, { poli, delka, ulicni, podelCela, dvur }) {
  if (!b || poli < 1 || delka < 3.2 || !(dvur ? b.vcelku && delka > 9 : ulicni || podelCela)) return null;
  const chci = omez(Math.round(b.byt * poli / delka), 2, b.vcelku ? 5 : 3);
  let nej = { poli:chci, posun:false }, cena = b.vcelku ? Infinity : 0;
  if (b.vcelku) for (let p = 2; p <= 5; p++) for (const posun of [false, true]) {
    if ((poli + posun) % p) continue;
    const c = Math.abs(p - chci) + (posun ? .4 : 0);
    if (c < cena) { cena = c; nej = { poli:p, posun }; }
  }
  if (!b.vcelku && poli < 2) return null;
  return { ...nej, druh:b.druh, vcelku:b.vcelku, plny:b.plny };
}
