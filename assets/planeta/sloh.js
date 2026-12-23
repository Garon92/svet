// Sloh domu. Rok stavby z úřední evidence, stavivo, účel a místní zvyk vyberou
// průčelí. Bez roku rozhodne tvar zástavby a družicový záznam, odkdy tu město
// stojí. Je to odhad podoby, mapa u většiny domů o oknech nic neříká.
import { generator } from './prostor.js?v=9bdad19e';

// Příznaky putují s každým vrcholem stěny do materiálu.
export const znak=Object.freeze({zabradli:1,okenice:2,oblouky:4,hladky:8,pruhy:16});

export const doba=b=>b.rok || (b.zastavenoOd>=1988 ? b.zastavenoOd : 0);

// Podíl zděných domů z režného zdiva. Ostatní mají omítku.
const cihelne={NLD:.86,GBR:.6,IRL:.55,BEL:.55,DNK:.62,USA:.7,CAN:.5,AUS:.5,NZL:.3,COL:.6,ZAF:.4};
const cinzaky=new Set(['FRA','BEL','LUX','MCO']);
const tropicke=new Set(['atlantik','monzun','tropy']);

// Obytný nebo neurčený dům o víc než dvou podlažích.
export function bytovyDum(typ,b,profil,c,m2,v) {
  const r=profil.region, stat=profil.stat, rok=doba(b), los=generator(['sloh',b.id])();
  const evropa=r==='stred' || cinzaky.has(stat);
  const blok=b.celek?.blok || b.diry?.length && m2>420;
  const patro=b.levels>2 ? v/b.levels : 0;
  const honosny=m2>400 && v>=18 && (patro>3.75 || !patro && los<.3);
  const cihla=los<(cihelne[stat] || 0) && b.zdivo!=='panel' && b.zdivo!=='kamen';
  if (b.zdivo==='panel') return rok>=1996 ? typ.novy : typ.bytovy;
  if (tropicke.has(r) || r==='suche' || r==='vysocina') return rok>=1992 && v>14 && r!=='tropy' ? typ.novy : undefined;
  if (r==='vychod') return rok>=1998 && v>14 ? typ.novy : undefined;
  if (rok>=1992) return cihla && los<.35 && v<24 ? typ.cihla : typ.novy;
  if (r==='stredomori') {
    if (rok>=1961) return los<.2 && v<26 ? typ.prosty : typ.letovisko;
    return rok ? typ.okenice : undefined;
  }
  if (r==='kolonie') return rok>=1955 ? typ.bytovy : undefined;
  if (rok>=1961) return cihla && v<26 ? typ.cihla : v<14 && b.zdivo==='cihla' ? typ.prosty : typ.bytovy;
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
export const staraTovarna=(b,m2,v)=>!!(b.loft || b.rok && b.rok<1946) && v>6 && m2>160;

// Kanceláře, školy a dílny podle doby, kdy se tak stavělo.
export function verejnyDum(typ,b,druh,m2,v) {
  const rok=doba(b), los=generator(['sloh',b.id])();
  if (druh==='vyroba') return staraTovarna(b,m2,v) ? typ.tovarna : undefined;
  if (druh==='kancelar') return rok>=1992 ? los<.62 ? typ.sklo : typ.kancelare :
    b.rok && b.rok<1946 ? v>=9 && m2>240 ? typ.palac : typ.mestsky : undefined;
  if (druh==='skola') return b.rok && b.rok<1946 && v>7 ? typ.ustav : undefined;
}

// Celá řada panelových sekcí má jeden kabát: zateplený, nebo s viditelnými spárami.
export const znakyPanelu=styl=>(styl<.58 ? znak.hladky : 0)+(styl*13%1>.5 ? znak.pruhy : 0);

const zabradli={FRA:.88,MCO:.9,ESP:.92,PRT:.74,ITA:.28,ARG:.7,URY:.7,CHL:.4,PER:.4,MEX:.6,COL:.5,ECU:.5,CUB:.7,PRI:.6,DOM:.5,
  MAR:.3,TUN:.3,DZA:.55,BEL:.35,ROU:.25,GRC:.4,CHE:.3,ISR:.2,LBN:.4};
const okenice={ESP:.1,PRT:.16,GRC:.5,TUR:.12,CYP:.4,FRA:.8,ITA:.85,HRV:.85,CHE:.7,SMR:.85,MLT:.4,LBN:.3};
// Rodinné domy. V Česku, na Slovensku nebo v Polsku jsou okenice vzácné.
const okeniceDomku={FRA:.75,ITA:.8,SMR:.8,CHE:.7,LIE:.6,GRC:.5,HRV:.4,AUT:.4,LUX:.4,SVN:.35,DEU:.28,BEL:.2,NLD:.14,USA:.42,CAN:.25,
  ESP:.25,PRT:.25,HUN:.12,GBR:.03,IRL:.03,AUS:.05,NZL:.03,JPN:0,KOR:0,CHN:.02};
const okeniceKraje={stredomori:.5,atlantik:.5,monzun:.35,kolonie:.3,tropy:.2};
export function znakyPruceli(typ,d,b,profil) {
  const a=d.arch, stat=profil.stat, los=generator(['znaky',b.id]);
  const [p,q,r,s]=[los(),los(),los(),los()];
  let z=0;
  if ([typ.mestsky,typ.palac,typ.okenice].includes(a) && p<(zabradli[stat] || 0)) z|=znak.zabradli;
  const domek=[typ.statek,typ.vila,typ.omitka,typ.veranda,typ.bungalov].includes(a);
  const podil=a===typ.okenice ? okenice[stat] ?? .7 : domek ? okeniceDomku[stat] ?? okeniceKraje[profil.region] ?? .05 :
    a===typ.mestsky && stat==='ITA' ? .6 : 0;
  if (q<podil) z|=znak.okenice;
  if (r<(a===typ.palac ? .42 : a===typ.ustav ? .3 : a===typ.mestsky ? .16 : a===typ.hlineny ? .5 : 0)) z|=znak.oblouky;
  // Zateplený panelák nemá vidět spáry, zato bývá natřený do barevných polí.
  if (a===typ.bytovy && s<.58) z|=znak.hladky;
  if (s>.5) z|=znak.pruhy;
  return z;
}
