// Sloh domu. Rok stavby z úřední evidence, stavivo, účel a místní zvyk vyberou
// průčelí. Bez roku rozhodne tvar zástavby a družicový záznam, odkdy tu město
// stojí. Je to odhad podoby, mapa u většiny domů o oknech nic neříká.
import { generator } from './prostor.js?v=5211a755';

// Příznaky putují s každým vrcholem stěny do materiálu.
export const znak=Object.freeze({zabradli:1,okenice:2,oblouky:4,hladky:8,pruhy:16,hrazdeni:32,kostra:64});
export const OBKLADY=Object.freeze({cihla:1,drevo:2,kamen:3});

// Památkově chráněný dům bez roku a slohu je skoro vždy z doby před první světovou válkou.
export const doba=b=>b.rok || (b.pamatka ? b.sloh==='moderni' ? 1965 : 1900 : b.zastavenoOd>=1988 ? b.zastavenoOd : 0);
// Stavba, o které víme, že je stará: podle roku, slohu nebo památkové ochrany.
export const stara=b=>b.rok ? b.rok<1932 && b.sloh!=='moderni' : ['palac','klasicismus','secese'].includes(b.sloh) || !!b.pamatka && b.sloh!=='moderni' && b.sloh!=='artdeco';

// Podíl zděných domů z režného zdiva. Ostatní mají omítku.
const cihelne={NLD:.86,GBR:.6,IRL:.55,BEL:.55,DNK:.62,USA:.7,CAN:.5,AUS:.5,NZL:.3,COL:.6,ZAF:.4};
const cinzaky=new Set(['FRA','BEL','LUX','MCO']);
const tropicke=new Set(['atlantik','monzun','tropy']);

// Moderní stavba podle roku nebo slohu.
export const nova=b=>b.sloh==='moderni' || !!b.novostavba || b.rok>=1946;

// Radnice, divadla, nádraží a podobné stavby známe podle roku, slohu a ochrany (stavby-mapa.js).
const verejnost=new Set(['museum','theatre','opera','townhall','city_hall','courthouse','government','palace','parliament',
  'library','train_station','arts_centre','bank','cinema','concert_hall']);
const skoly=new Set(['university','college','school','hospital']);
const zapad=new Set(['stred','sever','stredomori','zapad','kolonie']);
const domky=new Set(['house','detached','semidetached_house','bungalow','farm','cabin']);
// Socialistický realismus: do roku 1957 se ve východním bloku stavělo s římsami, šambránami
// a sedlovou střechou, třeba v Porubě, v Nové Huti nebo ve varšavském MDM. V Sovětském svazu hned po válce.
const sorelaOd={RUS:1946,UKR:1946,BLR:1946,EST:1946,LVA:1946,LTU:1946,MDA:1946,GEO:1946,ARM:1946,AZE:1946,KAZ:1946,UZB:1946,KGZ:1946,
  TJK:1946,TKM:1946,CZE:1950,SVK:1950,POL:1950,HUN:1950,ROU:1950,BGR:1950,ALB:1950};
export const sorela=(b,stat)=>b.rok>=sorelaOd[stat] && b.rok<=1957 && b.sloh!=='moderni' && b.zdivo!=='panel';

// Úřad, škola nebo nádraží z poválečné doby má rovná okna bez říms a oblouků. Bez známého roku
// to platí tam, kde se evropsky zdobená průčelí stavěla vzácně, a pro domy s plochou střechou.
const bezOzdob=new Set(['vychod','monzun','tropy','vysocina']);
export const prostyUstav=(b,profil,c)=>nova(b) && !sorela(b,profil.stat) ||
  !b.rok && !b.sloh && !b.pamatka && !b.palac && (bezOzdob.has(profil.region) || b.tvar==='flat' || !!c?.bloky);
export function znamaStavba(typ,b,profil,druh,m2,v) {
  if(!b.znama || b.material==='wood' || b.material==='timber' || domky.has(druh) || v<7 || m2<90) return;
  const evropska=zapad.has(profil.region) || cinzaky.has(profil.stat);
  if(stara(b)) {
    if(b.sloh==='secese') return m2>340 && v>=18 ? typ.palac : typ.mestsky;
    if(!evropska) return;
    // Ve Spojených státech a Británii bývá i stará radnice z cihel.
    if(b.material==='brick') return typ.cihla;
    if(verejnost.has(druh)) return m2>300 ? typ.palac : typ.mestsky;
    if(skoly.has(druh)) return typ.ustav;
    return;
  }
  if(!nova(b) || b.material==='brick' || b.material==='glass') return;
  const los=generator(['sloh',b.id])();
  if(verejnost.has(druh) || skoly.has(druh)) return b.rok>=1990 || b.novostavba ? los<.5 ? typ.sklo : typ.kancelare : m2>220 ? typ.ustav : undefined;
}

// Barva z mapy napoví i materiál: béžová, cihlová a světlá je zeď s okny,
// modrá, zelená a tmavě šedá sklo. Bez barvy nevíme nic.
export function zdena(barva) {
  if (!Number.isInteger(barva)) return;
  const r=barva>>16, g=barva>>8&255, m=barva&255;
  if (r-m>=16 && r>=g-2) return true;
  if (m-r>=8 || g-r>=10) return false;
  return .3*r+.59*g+.11*m>150;
}
// Tmavší modrá je barva skla. Světle modrá bývá i omítka, na panelovém domě skoro vždycky.
export function barvaSkla(barva) {
  if (!Number.isInteger(barva)) return false;
  const r=barva>>16, g=barva>>8&255, m=barva&255;
  return m-r>=24 && m>=g-8 && .3*r+.59*g+.11*m<150;
}

// Hrázděný dům z mapy, jinak odhad podle kraje (kraje.js). Jen menší dům ve starém
// jádru města nebo vesnice, u kterého nic neříká, že je mladší nebo z jiného staviva.
const jineho=new Set(['garage','garages','shed','industrial','warehouse','factory','supermarket','office','school','hospital','train_station','greenhouse',
  'church','chapel','cathedral','castle','tower','hangar','kindergarten','university','museum','theatre']);
export function jeHrazdeny(b,profil,c,m2,v) {
  // Dřevěné zdi starého domu znamenají ve francouzské evidenci v těchto krajích hrázdění.
  if(b.hrazdeny || b.material==='timber_framing' || profil.hrazdene && b.zdivo==='drevo' && !(b.rok>=1900)) return v>=3.4 && v<27;
  if(!profil.hrazdene || v<4.4 || v>16.5 || m2<42 || m2>460 || b.levels>5 || b.tvar==='flat' || b.material || b.zdivo || b.sloh || b.hrad ||
     jineho.has(b.typ) || b.rodic || b.spodek) return false;
  if(b.rok ? b.rok>=1880 : b.zastavenoOd>=1988 || !(c?.stred || c?.husta || c?.pokryti>.17)) return false;
  return generator(['hrazdeni',b.id])()<profil.hrazdene;
}

// Obytný nebo neurčený dům o víc než dvou podlažích.
export function bytovyDum(typ,b,profil,c,m2,v) {
  const r=profil.region, stat=profil.stat, rok=doba(b), los=generator(['sloh',b.id])();
  const evropa=r==='stred' || cinzaky.has(stat);
  const blok=b.celek?.blok || b.diry?.length && m2>420;
  const patro=b.levels>2 ? v/b.levels : 0;
  const honosny=m2>400 && v>=18 && (patro>3.75 || !patro && los<.3);
  // Režná cihla je odhad podle země. Známé jiné stavivo nebo modrá a zelená barva ho vylučují.
  const nater=b.omitka ?? b.barva;
  // Ve Skotsku nebo v Britské Kolumbii se z cihel nestaví ani činžáky.
  const kraj=['USA','COL'].includes(stat) ? 1 : 1.3*(profil.obklad?.cihla ?? 1);
  const cihla=los<Math.min(cihelne[stat] || 0,kraj) && b.zdivo!=='panel' && b.zdivo!=='kamen' && !b.material && zdena(nater)!==false;
  if (!b.material && !b.zdivo && !stara(b) && !(b.rok<1970) && barvaSkla(nater)) {
    if (v>34) return typ.sklo;
    if (v>14 && !evropa) return typ.novy;
  }
  if (b.material==='concrete' && !stara(b) && (evropa || r==='zapad' || r==='sever')) return rok>=1992 ? typ.novy : v>14 ? typ.bytovy : typ.prosty;
  if (b.zdivo==='panel' || b.material==='panels') return rok>=1996 ? typ.novy : typ.bytovy;
  if (tropicke.has(r) || r==='suche' || r==='vysocina') return rok>=1992 && v>14 && r!=='tropy' ? typ.novy : undefined;
  if (r==='vychod') return rok>=1998 && v>14 ? typ.novy : undefined;
  if (rok>=1992) return cihla && los<.35 && v<24 ? typ.cihla : typ.novy;
  if (r==='stredomori') {
    if (rok>=1961) return los<.2 && v<26 ? typ.prosty : typ.letovisko;
    return rok ? typ.okenice : undefined;
  }
  if (r==='kolonie') return rok>=1955 ? typ.bytovy : undefined;
  if (rok>=1961) return cihla && v<26 ? typ.cihla : v<14 && b.zdivo==='cihla' ? typ.prosty : typ.bytovy;
  if (sorela(b,stat) && v>=10.5 && m2>230) return honosny && patro>3.75 ? typ.palac : typ.mestsky;
  if (rok>=1946) return cihla ? typ.cihla : typ.prosty;
  if (rok>=1921) return cihla ? typ.cihla : evropa && los<.34 ? typ.mestsky : typ.prosty;
  if (rok) return cihla ? v<=13 && stat!=='USA' ? typ.radovy : typ.cihla :
    evropa || v>8 && ['GBR','IRL','DNK','NLD','SWE','NOR','FIN'].includes(stat) ? honosny ? typ.palac : typ.mestsky : undefined;
  // Rok neznáme. V uzavřeném bloku stojí většinou činžáky, občas proluka
  // s mladším domem. Samostatný vysoký dům s plochou střechou je sídliště.
  if (evropa && blok && v<34) return los<.74 ? honosny ? typ.palac : typ.mestsky : los<.92 ? typ.prosty : typ.novy;
  if (evropa && !blok && v>8.6 && v<15 && !c?.stred && !c?.bloky && m2>150 && !(m2<325 && !c?.husta && v<10)) return typ.prosty;
  if (cihla && v>8.6 && v<60 && (blok || c?.stred || c?.husta || v>13) && !(stat==='USA' && r!=='zapad'))
    return v<=13 && !['USA','CAN','COL','DNK'].includes(stat) ? typ.radovy : typ.cihla;
}

// Cihlová tovární hala o více patrech. Mladší haly mají plech a pás oken pod střechou.
export const staraTovarna=(b,m2,v)=>!!(b.loft || b.rok && b.rok<1946 || b.material==='brick' && !nova(b)) && v>6 && m2>160;

// Kanceláře, školy a dílny podle doby, kdy se tak stavělo.
export function verejnyDum(typ,b,druh,m2,v) {
  const rok=doba(b), los=generator(['sloh',b.id])();
  if (druh==='vyroba') return staraTovarna(b,m2,v) ? typ.tovarna : undefined;
  if (druh==='kancelar') return rok>=1992 ? los<.62 ? typ.sklo : typ.kancelare :
    b.rok && b.rok<1946 ? v>=9 && m2>240 ? typ.palac : typ.mestsky : undefined;
  if (druh==='skola') return b.rok && b.rok<1946 && v>7 ? typ.ustav : undefined;
}

// Barevná pole a spáry mezi panely patří k sídlištím střední a východní Evropy a bývalého
// Sovětského svazu. Věžák v Seattlu nebo v Paříži má jednobarevnou hladkou zeď.
const panely=new Set(['CZE','SVK','POL','HUN','DEU','ROU','BGR','ALB','SRB','HRV','BIH','MKD','MNE','XKX','SVN','EST','LVA','LTU',
  'UKR','BLR','RUS','MDA','KAZ','GEO','ARM','AZE','UZB','KGZ','TKM','TJK','MNG']);
// Celá řada panelových sekcí má jeden kabát: zateplený, nebo s viditelnými spárami.
export const znakyPanelu=(styl,stat)=>panely.has(stat) ? (styl<.58 ? znak.hladky : 0)+(styl*13%1>.5 ? znak.pruhy : 0) : znak.hladky;

const zabradli={FRA:.88,MCO:.9,ESP:.92,PRT:.74,ITA:.28,ARG:.7,URY:.7,CHL:.4,PER:.4,MEX:.6,COL:.5,ECU:.5,CUB:.7,PRI:.6,DOM:.5,
  MAR:.3,TUN:.3,DZA:.55,BEL:.35,ROU:.25,GRC:.4,CHE:.3,ISR:.2,LBN:.4};
const okenice={ESP:.1,PRT:.16,GRC:.5,TUR:.12,CYP:.4,FRA:.8,ITA:.85,HRV:.85,CHE:.7,SMR:.85,MLT:.4,LBN:.3};
// Rodinné domy. V Česku, na Slovensku nebo v Polsku jsou okenice vzácné.
const okeniceDomku={FRA:.75,ITA:.8,SMR:.8,CHE:.7,LIE:.6,GRC:.5,HRV:.4,AUT:.4,LUX:.4,SVN:.35,DEU:.28,BEL:.2,NLD:.14,USA:.42,CAN:.25,
  ESP:.25,PRT:.25,HUN:.12,GBR:.03,IRL:.03,AUS:.05,NZL:.03,JPN:0,KOR:0,CHN:.02};
// Klenutá okna hliněných domů. V Jemenu mají nad oknem ještě bílý vlys.
const hlineneOblouky={YEM:.85,IRN:.5,MAR:.35,TUN:.35,DZA:.3,UZB:.35,EGY:.15,USA:0};
const okeniceKraje={stredomori:.5,atlantik:.5,monzun:.35,kolonie:.3,tropy:.2};
export function znakyPruceli(typ,d,b,profil) {
  const a=d.arch, stat=profil.stat, los=generator(['znaky',b.id]);
  const [p,q,r,s]=[los(),los(),los(),los()];
  if(d.hrazdeni) return znak.hrazdeni+(q<.14 ? znak.okenice : 0);
  if(d.kostra) return znak.kostra;
  let z=0;
  if ([typ.mestsky,typ.palac,typ.okenice].includes(a) && p<(zabradli[stat] || 0)) z|=znak.zabradli;
  const domek=[typ.statek,typ.vila,typ.omitka,typ.veranda,typ.bungalov].includes(a);
  const podil=a===typ.okenice ? okenice[stat] ?? .7 : domek ? okeniceDomku[stat] ?? okeniceKraje[profil.region] ?? .05 :
    a===typ.mestsky && stat==='ITA' ? .6 : 0;
  if (q<podil) z|=znak.okenice;
  if (r<(a===typ.palac ? .42 : a===typ.ustav ? .3 : a===typ.mestsky ? .16 : a===typ.hlineny ? hlineneOblouky[stat] ?? .1 : 0)) z|=znak.oblouky;
  // Zateplený panelák nemá vidět spáry, zato bývá natřený do barevných polí.
  const panel=a===typ.bytovy, natrene=panely.has(stat);
  // Nejvyšší příznak s nenulovým číslem na místě oblouků a hladké zdi znamená obklad místo omítky.
  if (d.obklad) return znak.kostra+4*OBKLADY[d.obklad]+(z&(znak.zabradli|znak.okenice));
  if (panel && (s<.58 || !natrene)) z|=znak.hladky;
  if (a===typ.hlineny ? stat==='YEM' : s>.5 && (!panel || natrene)) z|=znak.pruhy;
  return z;
}
