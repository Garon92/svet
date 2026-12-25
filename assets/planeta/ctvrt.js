// Jediný výběr typu domu pro půdorys, střechu, výzdobu i vzdálené průčelí.
// Prvních šest hodnot odpovídá původním materiálům. Číslo není údaj z mapy.
import { omez, generator } from './prostor.js?v=0e2abc97';
import { zed, trida, zdena, honosna, jeSin, jeSklo } from './ucel.js?v=0e2abc97';
import { bytovyDum, verejnyDum, znamaStavba, jeHrazdeny, doba, znak } from './sloh.js?v=0e2abc97';
import { podilObchodu, druhDomu } from './mistni-raz.js?v=0e2abc97';
import { radovaCihla } from './stavivo-kraje.js?v=0e2abc97';

export const typ = Object.freeze({
  omitka:0, sklo:1, cihla:2, drevo:3, hala:4, chram:5, mestsky:6, bytovy:7,
  veranda:8, hlineny:9, posuvne:10, radovy:11, vila:12, okenice:13, obchod:14, letovisko:15, statek:16, zdeny:17,
  skola:18, kancelare:19, ustav:20, dvorec:21, pavlac:22, palac:23, bungalov:24,
  novy:25, prosty:26, tovarna:27,
});

const prumysl = new Set(['warehouse','hangar','manufacture','industrial','garage','garages','shed','barn','stable']);
const sluzby = new Set(['retail','commercial','supermarket','shop','kiosk','restaurant','hotel','marketplace']);
const rodinne = new Set(['bungalow','house','detached','semidetached_house','farm','cabin','villa']);
const obytne = new Set(['apartments','residential','dormitory','terrace','flats']);
const vez = new Set(['church','chapel','cathedral','temple','mosque','synagogue','religious','tower']);
const holy = new Set(['garage','garages','shed','barn','hut']);
const verejne=new Set(['government','administrative','civic','public','court','courthouse','city_hall',
  'train_station','transportation','townhall','library']);
const velkaVerejna=new Set(['museum','exhibition_hall','arts_centre','theatre']);
const vyuka=new Set(['school','education','college','university','kindergarten','hospital','medical','clinic']);
const kovove=new Set(['metal','steel','tin','metal_plates','aluminium']);
const hlinene=new Set(['mud','clay','adobe','loam']);
const cihlove=new Set(['GBR','IRL','NLD','BEL','DNK']), cinzovni=new Set(['FRA','BEL','LUX','MCO']);

// Statistika se skládá po stejných buňkách jako odhad výšky v zastavba.js.
// Plochu velkých hal omezíme, protože by vyplnily celý sousední blok.
// Zvýšené části nepočítá ani odhad výšky.
export function secti(c, b, m2) {
  c.n++;
  c.plocha += Math.min(5400, Math.max(0,m2));
  if (b.tvar) { c.strechy++; if (b.tvar==='flat') c.ploche++; }
  if (m2<135) c.male++;
  if (b.levels>=5 || (!b.openBuildings && !b.dmp && b.h>=17)) c.vysoke++;
  if (prumysl.has(b.typ)) c.haly++;
  if (sluzby.has(b.typ)) c.obchody++;
  if (b.diry?.length) c.dvory++;
}
export const statistika = () => ({n:0,plocha:0,strechy:0,ploche:0,male:0,vysoke:0,haly:0,obchody:0,dvory:0});
export function ctvrt(s) {
  const n=s.n;
  const pokryti=omez(s.plocha/(384*384),0,1);
  const husta=pokryti>.28 || n>265;
  const stred=husta && (s.dvory>=3 || s.vysoke>=n*.19 || s.obchody>=n*.13);
  return {
    husta, stred, pokryti,
    bloky:n>=12 && s.vysoke/n>.26 && s.dvory<3,
    dvory:s.dvory>=3 && s.dvory>n*.055,
    male:n>=8 && s.male/n>.58,
    obchodni:n>=8 && s.obchody/n>.22,
    haly:n>=5 && s.haly/n>.38,
    sklon:s.strechy>=6 ? 1-s.ploche/s.strechy : null,
  };
}

// Jaký podíl věžáků má zeď s okny, když mapa neuvádí barvu ani materiál. V New Yorku
// jsou podle známých barev zděné tři čtvrtiny, v čínských městech převažují obytné věže.
const zdenych={USA:.7,CHN:.75,SGP:.7,CAN:.45,ARE:.45};
function vezak(b,profil,c,m2,v) {
  const zdivo=zdena(b.omitka ?? b.barva), los=generator(['zdivo',b.id])();
  if (zdivo===false) return typ.sklo;
  if ((profil.region==='stred' || ['FRA','BEL'].includes(profil.stat)) && v<36 && (c?.stred || c?.dvory || b.diry?.length))
    return m2>340 && v>=20 ? typ.palac : typ.mestsky;
  const podil=(zdenych[profil.stat] ?? .6)-(v>130 ? .3 : 0)-(c?.obchodni ? .15 : 0);
  if (!zdivo && los>=podil) return typ.sklo;
  if (zdivo) {
    const o=b.omitka ?? b.barva, r=o>>16, g=o>>8&255;
    if (r>g*1.28 && r<205) return typ.cihla;
  }
  // Americké věže z první poloviny století jsou z cihel, panelové spáry nemají.
  if (['USA','CAN'].includes(profil.stat) && !zdivo && los<podil*.72) return typ.cihla;
  return b.typ==='office' ? typ.kancelare : doba(b)>=1992 ? typ.novy : typ.bytovy;
}

// Známá funkce a stavební materiál mají přednost před typem čtvrti.
// V ostatních případech rozhoduje měřítko domu vůči sousedům, hustota
// zástavby a region. Stejná ulice tak nemá přízemí obchodu v každé garáži.
export function architektura(b,profil,c,m2,v,rozpeti,ucel) {
  const r=profil.region, stat=profil.stat;
  if (b.greenhouse || b.kamen) return typ.omitka;
  const druh=trida(b);
  if ([zed.lod,zed.zvonice,zed.vez,zed.pavilon,zed.oblouk].includes(ucel) ||
      vez.has(druh) || b.rodicSubtype==='religious' || b.subtype==='religious') return typ.chram;
  if (ucel===zed.svetlik || ucel===zed.terminal) return typ.hala;
  if (ucel!=null) return typ.omitka;
  if (b.hrad) return b.hrad!=='hrad' ? v>=7 && m2>110 ? typ.palac : typ.mestsky :
    b.material==='brick' ? typ.cihla : b.material==='stone' ? typ.zdeny : typ.omitka;
  if (jeHrazdeny(b,profil,c,m2,v)) return typ.omitka;
  // Plechová bývá hala nebo přístřešek. Vyšší dům z kovu má obklad a okna, domek prkna z plechu.
  const kov=kovove.has(b.material), domov=rodinne.has(druh) || obytne.has(druh);
  if (prumysl.has(b.typ) || b.loft || kov && v<=12 && !vyuka.has(druh) && (!domov || r==='tropy' || r==='monzun' || r==='suche'))
    return !holy.has(b.typ) && !kov && verejnyDum(typ,b,'vyroba',m2,v) || typ.hala;
  if ((b.sloh==='klasicismus' || b.sloh==='palac') && v>=7 && m2>110)return typ.palac;
  if (honosna(b,profil,m2,v,c)) return typ.palac;
  const znama=znamaStavba(typ,b,profil,druh,m2,v);
  if (znama!=null) return znama;
  if (b.sloh==='moderni' && !jeSklo(b) && !rodinne.has(b.typ) && !obytne.has(b.typ) && m2>220)return typ.ustav;
  if (b.material==='wood' || b.material==='timber' || b.zdivo==='drevo' && v<11) return typ.drevo;
  if (b.material==='brick' || b.material==='bricks')
    return cihlove.has(stat) && v<=13 && (rodinne.has(druh) || druh==='terrace' || (!druh || obytne.has(druh)) && (c?.husta || c?.male)) ? typ.radovy : typ.cihla;
  if (jeSklo(b)) return typ.sklo;
  if (hlinene.has(b.material) && v<14) return typ.hlineny;
  if (kov && !vyuka.has(druh)) return domov ? v>12 ? typ.novy : typ.drevo : typ.kancelare;
  // Kamenný venkovský dům má malá okna. Vysoký dům s kamenným obkladem je hladký, bez spár panelů.
  if (b.material==='stone' && !vyuka.has(druh) && !verejne.has(druh) && !velkaVerejna.has(druh)) {
    if (v<8.6 && m2<600 && !sluzby.has(druh) && r!=='stredomori' && !['FRA','USA','CAN','AUS','NZL'].includes(stat)) return typ.zdeny;
    if (v>17 && r!=='stred' && !cinzovni.has(stat) && !(b.rok>=1961)) return typ.prosty;
  }
  if (druh==='office' || druh==='commercial' && v>=10 && b.rok) {
    const sloh=verejnyDum(typ,b,'kancelar',m2,v);
    if (sloh) return sloh;
  }
  if (!b.material && b.typ==='office' && (v>17 || r!=='stred')) return vezak(b,profil,c,m2,v);
  if (vyuka.has(druh) || vyuka.has(b.subtype)) return verejnyDum(typ,b,'skola',m2,v) || typ.skola;
  if (verejne.has(druh) && m2>90 || velkaVerejna.has(druh) && m2>1200) return typ.ustav;
  if (druh==='office' || (druh==='commercial' && v>=10)) return typ.kancelare;
  const rodinny=rodinne.has(druh), sluzba=sluzby.has(druh);
  if (!rodinny && !sluzba && c?.haly && m2>510 && v<13) return typ.hala;
  if (sluzba && v<=9 && m2>60 && !['hotel','restaurant'].includes(b.typ)) return typ.obchod;
  if (!rodinny && v>8.6 && (!druh || obytne.has(druh) || druh==='hotel')) {
    const sloh=bytovyDum(typ,b,profil,c,m2,v);
    if (sloh!==undefined) return sloh;
  }
  // Čtyři až šest vysokých pater v souvislém bloku se dvory odpovídají
  // zpravidla městskému domu. Celková výška sama nerozlišuje panelový dům.
  if ((r==='stred' || stat==='FRA' || stat==='BEL') && !rodinny && b.tvar!=='flat' &&
      v>=16 && v<36 && m2>147 && (b.diry?.length || c?.dvory && (v<30 || b.levels<=7))) {
    return (m2>340 && v>=20 || b.levels>2 && v/b.levels>3.8) ? typ.palac : typ.mestsky;
  }
  if (v>34 && rozpeti>15 && !obytne.has(b.typ) && !b.material && r!=='atlantik' &&
      (c?.obchodni || v>70 || ['USA','ARE','CHN','CAN','SGP'].includes(stat))) return vezak(b,profil,c,m2,v);
  if (v>30 || (b.typ==='apartments' && (v>=19 || b.tvar==='flat' && r!=='stred'))) {
    return r==='atlantik' || r==='monzun' || r==='stredomori' ? typ.letovisko : typ.bytovy;
  }
  const smes=()=>druhDomu(typ,profil,c,m2,v,generator(['kraj',b.id])());
  if (stat==='CHN' && r!=='suche' && v<=9 && m2<590 && !sluzba) return smes();
  if (stat==='CHN' && v>9 && !rodinny) return typ.bytovy;
  if (v>8 && b.diry?.length && m2>480 && (r==='stredomori' || r==='monzun' || r==='atlantik')) return typ.pavlac;
  if (r==='suche') return smes();
  if (r==='monzun' || r==='tropy' || r==='atlantik') {
    if (v>11) return smes();
    if (!sluzba && (v<5.4 && m2>52 || rodinny && v<7.7 || m2<65 && v<7.4)) return typ.bungalov;
    return typ.veranda;
  }
  if (r==='vychod') return v>11 && !rodinny || stat==='KOR' && v>7 && m2>90 ? smes() : stat==='CHN' ? smes() : typ.posuvne;
  // Latinská Amerika: omítka, dvůr s pavlačí, v centru zdobené průčelí.
  if (r==='kolonie') {
    if (v>6 && v<=18 && b.diry?.length && m2>420) return typ.pavlac;
    return smes();
  }
  if (r==='stredomori') return v>15 && !c?.stred ? typ.letovisko : typ.okenice;
  if (r==='sever' && v<=13 && !rodinny && !sluzba && !obytne.has(druh) && m2>660 && b.p.length>=8)
    return typ.ustav;
  if (r==='sever' && v<=10 && !c?.stred && (m2<480 || rodinny) && !b.material && generator(['prkna',b.id])()<(profil.obklad?.drevo ?? 1)) return typ.drevo;
  if (r==='vysocina') return smes();
  if (b.typ==='terrace' || (['GBR','IRL','NLD','BEL'].includes(stat) && v<=13 && (c?.husta || c?.male))) return b.material || !radovaCihla(profil,b) ? c?.stred && v>8 ? typ.mestsky : typ.vila : typ.radovy;
  if (r==='stred' && !c?.husta && v<10 && !sluzba && !obytne.has(b.typ) &&
      (b.typ==='farm' || m2>75 && (c?.pokryti || 0)<.24)) return typ.statek;
  if (rodinny || (v<10 && m2<325 && !c?.husta)) return typ.vila;
  if (v>11 && (b.tvar==='flat' || c?.bloky && m2>540 && !b.diry?.length)) return typ.bytovy;
  if (r==='stred' || ['FRA','BEL','NLD','GBR'].includes(stat)) {
    if (v<25 && (c?.stred || b.diry?.length || c?.husta || sluzba)) return typ.mestsky;
  }
  if (v>13 && m2>215) return typ.bytovy;
  if (c?.obchodni && m2>130) return typ.obchod;
  return typ.omitka;
}

// Kde mají vyšší domy obyčejně plochou střechu, i když se nízké kryjí taškou.
const plocheKraje=new Set(['monzun','tropy','atlantik','vychod','kolonie','vysocina','suche']);
export function sklonStrechy(arch, lokalni, profil, v, kostra) {
  if(arch===typ.ustav && profil.region==='sever' && v<13)return .08;
  let s=profil.region==='stred' && v<22 ? .92 : profil.valba;
  if (arch===typ.statek) return .96;
  if (arch===typ.palac) return .87;
  if (arch===typ.bungalov) return profil.valba<.2 ? .15 : .8;
  if (arch===typ.zdeny) return .83;
  if (arch===typ.sklo) return 0;
  if (arch===typ.hala) return .5;
  if (arch===typ.dvorec) return .85;
  if (arch===typ.kancelare || arch===typ.skola || arch===typ.pavlac) s*=.31;
  if (arch===typ.bytovy || arch===typ.letovisko || arch===typ.obchod) s*=.18;
  if (arch===typ.novy) s*=.12;
  if (kostra || arch===typ.prosty && v>8 && plocheKraje.has(profil.region)) s*=.28;
  if (arch===typ.tovarna) s*=.45;
  if (arch===typ.vila) s=Math.max(.86,s);
  if (arch===typ.radovy || arch===typ.mestsky && profil.region!=='kolonie' || arch===typ.drevo) s=Math.max(.82,s);
  if (arch===typ.posuvne && v>8) s*=.51;
  if (lokalni?.sklon!=null) s=.47*s+.53*lokalni.sklon;
  return s;
}

export function upravPruceli(p,obrys) {
  if (!p || typeof p!=='object') return;
  const vysledek={};
  for (const [k,min,max] of [['roztec',1.1,7.5],['sirka',.14,.96],['vyska',.16,.94],['zelena',0,1]]) {
    if (Number.isFinite(p[k]) && p[k]>=min && p[k]<=max) vysledek[k]=p[k];
  }
  if (Number.isInteger(p.sklo) && p.sklo>=0 && p.sklo<=0xffffff) vysledek.sklo=p.sklo;
  if (!p.okoli && Array.isArray(p.plne)) {
    const plne=[...new Set(p.plne.filter(i=>Number.isInteger(i) && i>=0 && i<obrys.length && i!==p.hrana))];
    if(plne.length) vysledek.plne=plne;
  }
  if (p.odhad===true) vysledek.odhad=true;
  if (p.okoli===true) vysledek.okoli=true;
  else if (Number.isInteger(p.hrana) && p.hrana>=0 && p.hrana<obrys.length) {
    const [x,z]=obrys[p.hrana], [a,b]=obrys[(p.hrana+1)%obrys.length];
    const d=Math.hypot(a-x,b-z);
    vysledek.hrana=p.hrana;
    if (p.presne===true && Array.isArray(p.osy)) {
      const osy=[];
      for (const t of p.osy.filter(Number.isFinite).sort((a,b)=>a-b)) {
        if (t>=.48 && d-t>=.48 && (!osy.length || t-osy.at(-1)>=.95)) osy.push(t);
        if (osy.length===64) break;
      }
      if (osy.length) vysledek.osy=osy;
    }
  }
  if (Object.keys(vysledek).length) return {...vysledek,presne:p.presne===true && !p.okoli};
}

export function obnovSteny(d,b) {
  // Sál nemá bytové moduly. Lze na něm samostatně vykreslit jen
  // skutečně pozorované řady bez domýšlení dalších pater.
  if(jeSin(d.zed) && !d.podchod && !d.clanek && b.fotosteny?.length)d.fotosteny=b.fotosteny;
  if (d.zed || d.podchod || d.kamen || d.sklenik || d.hospodarska || d.vyska<2.8) return;
  if(b.fotosteny?.length && !b.zvoniceLod && !b.zvoniceVez){
    d.fotosteny=b.fotosteny.map(v=>v.plna && b.vchody?.some(q=>q.i===v.hrana)?
      {...v,plna:false}:v);
    // Přiřazení vchodů může následovat až po práci se snímky. Vstup
    // z mapy má před odhadem prázdné zdi přednost.
    const plne=new Set(d.pruceli?.plne||[]);
    for(const v of d.fotosteny){
      if(v.plna)plne.add(v.hrana);
      if(v.osy.length || b.vchody?.some(q=>q.i===v.hrana))plne.delete(v.hrana);
    }
    if(plne.size || d.pruceli?.plne)d.pruceli={...d.pruceli,plne:[...plne]};
    if(!b.levels && Number.isInteger(b.fotoPatra) && d.vyska/b.fotoPatra>=2.44 &&
       d.vyska/b.fotoPatra<=4.85 && !b.obchodniDum && !d.rsoPatra){
      d.fotoPatra=d.patra=b.fotoPatra;
    }
  }
}

export function vlastnostiPruceli(d,b,arch,c,raz) {
  d.arch=arch;
  if (arch>0 && arch<=5) d.povrch=arch;
  // Rytmus na sousedním průčelí není důvodem pro okna v nosném pilíři.
  const pruceli=d.zed ? undefined : upravPruceli(b.pruceli,b.p);
  if (pruceli) d.pruceli=pruceli;
  if (holy.has(b.typ)) d.hospodarska=true;
  obnovSteny(d,b);
  if (d.zed || d.podchod || d.kamen || d.sklenik || d.hospodarska || d.vyska<2.8) return;
  const druh=trida(b);
  const sluzba=sluzby.has(druh) || arch===typ.obchod;
  const klid=rodinne.has(druh) || arch===typ.hala || arch===typ.chram || arch===typ.drevo ||
    arch===typ.vila || arch===typ.statek || arch>=typ.skola || vyuka.has(druh) || verejne.has(druh);
  // V Asii, Africe a Latinské Americe bývá krámek i v obyčejném obytném domě u ulice.
  const kramky=(raz?.obchod ?? 1)>=1.4 && (c?.obchodni || c?.stred || c?.husta) && !vyuka.has(druh) && !verejne.has(druh) &&
    ([typ.dvorec,typ.pavlac,typ.bungalov,typ.novy,typ.prosty,typ.vila].includes(arch) || rodinne.has(druh) && arch<typ.skola);
  const podil=podilObchodu(c?.obchodni ? .8 : c?.stred ? .55 : c?.husta ? .22 : .055,raz);
  if (sluzba || (!klid || kramky) && d.styl < podil) d.prodejna=true;
  // Krámky zabírají všechny stěny do ulice, ne jen tu s hlavními dveřmi.
  if (d.prodejna && kramky || sluzba && (raz?.obchod ?? 1)>=1.4) d.ulicniObchody=true;
}

// Střed rozteče, typická šířka a výška otvoru vyjádřená v násobku modulu,
// typické patro. Hodnoty se mění pozvolna podle domu, okna lícují napříč patry.
export const rozmery=[
  [3.15,.42,.55,3.15], [1.68,.92,.78,3.64], [2.78,.44,.55,3.14], [2.92,.47,.54,2.95],
  [5.66,.58,.24,5.4], [4.57,.32,.61,7.3], [3.05,.42,.62,3.52], [3.46,.65,.49,3.04],
  [3.35,.49,.59,3.29], [3.4,.3,.4,3.4], [2.68,.68,.56,2.93], [2.55,.47,.61,3.19],
  [3.26,.51,.51,3.06], [2.95,.36,.61,3.22], [3.7,.74,.66,3.75], [3.47,.66,.68,3.15],
  [3.08,.38,.48,3.43], [3.42,.34,.39,3.05],
  [3.62,.76,.55,3.64], [2.28,.88,.62,3.67], [3.83,.41,.61,4.42],
  [3.27,.53,.44,3.41], [3.43,.58,.67,3.18],
  [3.62,.39,.66,4.18], [3.92,.47,.42,3.29],
  [3.34,.61,.71,3.02], [3.06,.53,.5,3.12], [4.24,.69,.6,4.35],
];

// Převod odstínu na malou paletu odrazů udržuje dvě původní UV složky.
// Hodnota 0 vyhrazuje sklu barvu získanou jen z odrazu okolí.
export const skla=[0,0x263344,0x52667c,0x7d99b7,0xaac0d2,0x4d817f,0x97aaa4,0x66696c,
  0x46433c,0x928779,0xc0ad92,0xb7bdbe];
function sklo(rgb) {
  if (rgb==null) return 0;
  let cislo=0, nej=Infinity;
  for (let i=1;i<skla.length;i++) {
    const d=(rgb>>16)-(skla[i]>>16), e=(rgb>>8&255)-(skla[i]>>8&255), f=(rgb&255)-(skla[i]&255);
    const vzd=d*d+e*e+f*f;
    if (vzd<nej) { nej=vzd; cislo=i; }
  }
  return cislo;
}

// O kolik se liší šířka a výška otvoru podle druhu okna (okna-zeme.js), v podílech pole a patra:
// posuvné bývá širší, výsuvné vyšší, okno s plechovou okenicí malé.
export const DRUHU_OKEN=9;
const upravaOkna=[[0,0],[.11,-.05],[-.07,.05],[-.04,.07],[.05,-.03],[.03,-.04],[0,0],[0,0],[-.06,-.03]];
export function osazeni(d, p=d.pruceli) {
  const arch=d.arch ?? d.povrch ?? 0;
  const [m,s,v0,patro]=rozmery[arch];
  // Francouzské okno se zábradlím sahá skoro k podlaze.
  const [ds,dv]=upravaOkna[(d.stylOken || 0)%DRUHU_OKEN];
  const v=d.znaky&znak.zabradli ? Math.max(v0,.75) : v0+dv;
  const w=p?.presne ? 1 : p?.okoli ? .45 : .78;
  const smes=(a,b)=> b==null ? a : a+(b-a)*w;
  const k=d.styl-.5;
  const modul=smes(m*(1+.233*k),p?.roztec);
  const sirka=smes((d.moderni?.77:ds>0?Math.max(s,Math.min(.74,s+ds)):s+ds)-.109*k,p?.sirka);
  const vyska=smes((d.moderni?.69:v)+.091*k,p?.vyska);
  const patra=d.patra || Math.max(1,Math.round((d.vyska || d.y-d.min-1.5)/(d.moderni?3.72:patro)));
  // Osm pásem na každou osu. 64 jednotek stačí pro okna až do 54. patra
  // a zápornou rezervu soklu. Vyšší stavby používají výchozí podíly typu.
  const qs=omez(Math.round((sirka-.21)*10),0,7), qv=omez(Math.round((vyska-.21)*11),0,7);
  const kod=qs+8*qv+64*sklo(p?.sklo);
  const krok=Math.max(2.35,d.rada?.krok ?? (d.vyska || d.y-d.min-1.5)/patra);
  const posun=patra<=54 && d.y-d.min<krok*(patra+8) ? 520+64*kod : 0;
  return {arch,modul,patra,krok,posun,sirka:posun ? .21+.1*qs : s,vyska:posun ? .21+qv/11 : v};
}

// Všechny části modelu používají tutéž polohu oken, včetně přiřazení
// vchodu. Záznam o sousední stěně nikdy neurčuje polohu na této hraně.
export function osazeniSteny(d,i,zaklad,zFotky) {
  const v=d.fotosteny?.find(v=>v.hrana===i);
  const puvodni=d.pruceli?.hrana===i?zFotky:zaklad;
  if(!v?.osy.length || !v.roztec)return puvodni;
  const a=osazeni(d,{...v,presne:true});
  a.foto=v;
  return a;
}

// Úsek je popsaný v metrech od prvního vrcholu mapového obrysu.
// U potvrzených čel držíme přesné rozestupy namísto opakování jediné osy.
// V mezerách větších než půldruhý modul může být detail zakrytý třeba stromem.
export function rozvrh(delka,modul,osy) {
  if (!Number.isFinite(modul) || modul<1) modul=3;
  if (!osy?.length || delka>240) {
    const n=Math.max(1,Math.min(275,Math.round(delka/modul)));
    return {n,m:delka/n};
  }
  const prvni=osy[0], posledni=osy.at(-1);
  const a=[];
  for (let t=prvni-modul;t>modul*.37;t-=modul) a.unshift(t);
  for (let i=0;i<osy.length;i++) {
    if (i) {
      const mezera=osy[i]-osy[i-1];
      const n=Math.max(1,Math.round(mezera/modul));
      for (let j=1;j<n;j++) a.push(osy[i-1]+mezera*j/n);
    }
    a.push(osy[i]);
  }
  for (let t=posledni+modul;t<delka-modul*.37;t+=modul) a.push(t);
  return {n:a.length,m:delka/a.length,osy:a};
}
export function stredOkna(osy,i) { return osy.osy ? osy.osy[i] : (i+.5)*osy.m; }
export function krajOkna(osy,i) {
  return !osy.osy || i===0 || i===osy.n ? i*osy.m : (osy.osy[i-1]+osy.osy[i])*.5;
}
