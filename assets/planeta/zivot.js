// Mapa určuje cesty a břehy. Veškerý život ve scéně je herní odhad.
// Pohyb počítáme z místního času výpravy a ujeté dráhy, nezávisle na FPS.
import { generator, indexBudov, omez, povrch, klicMista } from './prostor.js?v=fd36928f';
import { namesti, ruch } from './zivot-okoli.js?v=fd36928f';
import { uVyloh, spolecnost, doprovod } from './zivot-setkani.js?v=fd36928f';
import { riditelnaAuta } from './zivot-ridic.js?v=fd36928f';
import { lode } from './zivot-lode.js?v=fd36928f';
import { motorizace } from './ulice-kraje.js?v=fd36928f';
import { vozy, vyberVozu, vozidloUlice, vlastnostiVozu, puvodVozu } from './zivot-vozy.js?v=fd36928f';
import { povrchArealu } from './chodniky.js?v=fd36928f';
import { hloubkaVody } from './spad.js?v=fd36928f';
import { mistaStani } from './zivot-parkovani.js?v=fd36928f';
import { stojiciAuta } from './zivot-stojici.js?v=fd36928f';
import { zvukovaScena, poslouchej } from './zvuk-prostor.js?v=fd36928f';
import { lideNaPlazi, popisPlaze, koupani, vlnky, naMole } from './zivot-plaz.js?v=fd36928f';
import { postavCloveka, teplotaProOdev, paletaMista } from './zivot-lide.js?v=fd36928f';
import { zastavky, linka, jizdaLinky, nastup, vystup } from './zivot-linky.js?v=fd36928f';
import { pohybUlice } from './zivot-chodci.js?v=fd36928f';
import { spojTrasy, prujezdnost, poChodniku, presUlici, kZastavce, vyhlidky, pasUlice, vPasu, pasChodce } from './zivot-trasy.js?v=fd36928f';
import { prirodaKolem, popisZvirete, polohaZvirete } from './zivot-zvirata.js?v=fd36928f';
import { vyskaTrasy, pokryv, povrchCesty } from './meritko.js?v=fd36928f';
import { kontaktniStiny } from './zivot-stiny.js?v=fd36928f';
import { modelZivota } from './zivot-modely.js?v=fd36928f';
import { vetve } from './zivot-vetve.js?v=fd36928f';
import { venci, prochazka } from './zivot-pes.js?v=fd36928f';
import { nahrada, povoleno } from './zivot-nahrada.js?v=fd36928f';
import * as vozyModely from './zivot-vozy-modely.js?v=fd36928f';
import * as lideModely from './zivot-lide-modely.js?v=fd36928f';
import { najednou } from './po-kouscich.js?v=fd36928f';
import { osvetli as svetloUlice } from './zivot-svetlo.js?v=fd36928f';
import { letadla } from './letadla.js?v=fd36928f';

const popisy = {
  cesta: ['chodec', 'Pěšky s batohem', 'Kam asi míří? Sleduj chodník a zjisti, kam až vede.'],
  beh: ['chodec', 'Běžec na tréninku', 'Ráno a k večeru potkáš na cestách víc běžců. Při běhu se paže pohybují proti nohám.'],
  rozhovor: ['chodec', 'Setkání na náměstí', 'Všimni si, jak lidé při vyprávění zapojují i ruce. Kde se s kamarády potkáváš ty?'],
  nakup: ['chodec', 'Cesta z nákupu', 'V plátěné tašce je místo i na zeleninu. Takovou tašku lze používat znovu a znovu.'],
  foto: ['chodec', 'Fotografování krajiny', 'Zkus najít stejné místo pro fotku. Co se vejde do záběru z výšky očí?'],
  kolo: ['chodec', 'Jízda na kole', 'Při šlapání opisují chodidla kružnici. Sleduj, kolikrát se otočí zadní kolo na jedno otočení pedálů.'],
  ceka: ['chodec', 'Na zastávce', 'Někdo tu čeká na spoj. Zkus najít označník zastávky.'],
  cestujici: ['chodec','Cesta se zavazadlem','Kufr má malá kolečka. Jaký povrch se pro ně hodí lépe než štěrk?'],
  vyloha: ['chodec','U výlohy','Zkus podle průčelí domu odhadnout, co si tu můžeš koupit.'],
  dite: ['chodec','Rodinná procházka','Všimni si, kolik kroků udělá dítě vedle dospělého na stejné cestě.'],
  spolu: ['chodec','Společně na cestě','Když je na chodníku málo místa, lidé se zařadí za sebe.'],
  stani: ['auto', 'Zaparkované auto', 'Kolik aut by se vešlo za sebe do délky autobusu? Osobní auta tu mají různé délky i výšky.'],
  autobus: ['auto', 'Městský autobus', 'Autobus brzdí už před zastávkou. Podívej se, na které straně se otevřou dveře.'],
  dodavka: ['auto', 'Rozvoz zboží', 'Za řidičem je prostor pro náklad. Kolik krabic by se tam vešlo?'],
  vylet: ['chodec', 'Na výletě', 'Sluneční brýle a kšiltovka chrání oči před sluncem. Co máš při výletě v batohu ty?'],
  telefon: ['chodec', 'Hledání cesty', 'Zkus najít záchytný bod v okolí, podle kterého se dá zorientovat i bez telefonu.'],
  lavicka: ['chodec', 'Chvilka na lavičce', 'Odkud je lepší výhled na ulici, vsedě, nebo vestoje?'],
  auto: ['auto', 'Osobní auto', 'Zkus sledovat dvě auta, která se míjejí.'],
  skutr: ['auto','Skútr','Malé vozidlo na dvou kolech. Všimni si, jak jezdec v zatáčce naklání celý stroj.'],
  riksa: ['auto', 'Motorová rikša', 'Vepředu má jedno kolo a vzadu dvě. Krátká rikša se vejde i do úzkých ulic.'],
  terenni: ['auto', 'Terénní vůz', 'Mezi podvozkem a zemí má víc místa. Lépe tak překoná nerovnosti.'],
  racek: ['zvire', 'Racek jižní', 'Na tmavých křídlech vyniká bílá hlava. Na pláži hledá potravu i mezi tím, co přinesly vlny.'],
  volavka: ['zvire', 'Volavka stříbřitá', 'Má tmavé nohy a žluté prsty. V mělké vodě vyhlíží drobné ryby.'],
  hroch: ['zvire', 'Hroch obojživelný', 'Oči, uši i nozdry má vysoko na hlavě. Pod hladinou se tak může schovat skoro celý.'],
  zebra: ['zvire', 'Zebra stepní', 'Každá zebra má trochu jiné pruhy. Všimni si, jak se na nohách stáčejí napříč.'],
};

function popis(typ, vlevo) {
  const priroda=popisZvirete(typ)||popisPlaze(typ);
  if(priroda) return priroda;
  const [id, nazev, text] = popisy[typ];
  const popis = id === 'auto' && typeof vlevo==='boolean' ? text + (vlevo ? ' Tady se jezdí vlevo.' : ' Tady se jezdí vpravo.') : text;
  const puvod = typ === 'stani' ? 'Z mapy známe průběh ulice a okolní domy. Hra odhadla, kde by se dalo stát i kolik aut tam je.' :
    typ === 'autobus' ? 'Poloha zastávky a ulice je z mapy. Průjezd autobusu a čas zastavení jsou vymyšlené.' :
    typ === 'lavicka' ? 'Mapa zaznamenala lavičku nebo zastávku. Sedícího člověka sem přidala hra.' :
    typ === 'rozhovor' ? 'Pěší plochu známe z mapy. Skupinku a její rozhovor vymyslela hra.' :
    typ === 'ceka' || typ==='cestujici' ? 'Poloha zastávky pochází z mapy. Cestující a čas čekání vytvořila hra.' :
    typ==='vyloha' ? 'V mapě je u tohoto domu provozovna. Místo výlohy i návštěvníka odhadla hra.' :
    id === 'zvire' ? 'Druh žije v této oblasti. Konkrétní zvíře i jeho pohyb vytvořila hra.' :
    id === 'auto' ? 'Trasu a stranu jízdy známe z map. Auta i hustotu provozu odhaduje hra.' :
      'Postavu, její cestu a denní program vymyslela hra.';
  return { id, nazev, popis, puvod };
}

// Do průvodce patří jen zvířata, která hra v okamžiku otevření nabídky
// opravdu vykresluje. Neprozrazujeme neaktivní ani teprve plánované cíle.
export function tipNaZvire(data,p) {
  const scena=poslouchej(data);
  if(!scena || !p) return null;
  const teren=povrch(data);
  let nej=Infinity, tip=null;
  for(const o of scena.zdroje) {
    const nazev=popisy[o.typ]?.[0]==='zvire' ? popisy[o.typ][1] : popisZvirete(o.typ)?.nazev;
    if(!nazev) continue;
    const x=o.x-p.x,z=o.z-p.z,dy=o.y+.26-p.y-1.59;
    const d=Math.hypot(x,z,dy);
    const maly=o.typ==='motyl'||o.typ==='morfo'||o.typ==='pevec';
    const dosah=maly ? 16 : o.typ==='holub' || o.typ==='kachna' ? 39 : 64;
    if(d>dosah) continue;
    const azimut=Math.atan2(x,-z);
    const cena=d*(1.3-.3*Math.cos(azimut-(p.smer||0)))*(maly ? 1.65 : 1);
    if(cena>=nej) continue;
    let videt=true;
    for(let i=1,n=Math.ceil(d);i<n;i++) {
      const t=i/n,a=p.x+x*t,b=p.z+z*t,y=p.y+1.59+dy*t;
      if(teren(a,b)>y || scena.budova(a,b,y,.08)>y) { videt=false; break; }
    }
    if(!videt) continue;
    const smer=['sever','severovýchod','východ','jihovýchod','jih','jihozápad','západ','severozápad'];
    const kam=smer[(Math.round(azimut*4/Math.PI)+8)%8];
    const poloha=dy>3 ? ', podívej se výš' : dy< -5 ? ', podívej se dolů' : '';
    tip=nazev+' · asi '+Math.max(1,Math.round(d))+' m na '+kam+poloha+'.';
    nej=cena;
  }
  return tip;
}

// Trasa se stejnou parametrizací v obou směrech. Nezáleží na hustotě bodů v mapě.
function cesta(p, w, plaz = false) {
  const s = [0];
  for (let i = 1; i < p.length; i++) {
    s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  }
  return { p, w, plaz, s, delka: s[s.length - 1] };
}

function bod({ p, s }, d, cil) {
  let a = 0, b = p.length - 1;
  while (b > a + 1) {
    const m = (a + b) >> 1;
    if (s[m] < d) a = m;
    else b = m;
  }
  const u = omez((d - s[a]) / (s[b] - s[a] || 1), 0, 1);
  cil.usek=b;
  cil.x = p[a][0] * (1 - u) + p[b][0] * u;
  cil.z = p[a][1] * (1 - u) + p[b][1] * u;
}

// Na konci obousměrného úseku auto opíše půlkruh a vrací se druhým pruhem.
// Kolmice doprava v osách východ–jih je (-dz, dx).
const pred = {}, za = {}, vPruhu = [0,0];
// Jak daleko od středu volného pásu se jezdí. V úzké ulici mezi stojícími auty se vozy minou jen těsně.
const odStredu = (o, volno) => o.typ === 'kolo' ? Math.max(.32,volno/2-.53) : omez(volno*.235, Math.min(.93,o.trasa.w/4), 2.5);
function poloha(o, cas, vlevo) {
  const { trasa, auto, rychlost, start } = o;
  const { w, delka, plaz, pas } = trasa;
  const jednosmerka = auto && trasa.jednosmerka;
  // Obrat na konci má pro celou trasu jediný poloměr, jinak by dráha poskočila.
  const r = auto && !jednosmerka ? odStredu(o, pas ? pas.nejuz : w) : 0;
  const okraj = auto ? r + (trasa.stanice ? 4.4 : 2.4) : 0;
  const prujezd=auto && o.typ!=='kolo' && o.typ!=='autobus' && trasa.poUzel!=null;
  const od=prujezd ? trasa.odUzlu : 0;
  const primka = (prujezd ? trasa.poUzel-od : delka) - okraj * 2;
  // Do obratu vjíždějí vozy pomaleji než po rovince. Délka brzdění
  // a rozjezdu je shodná v obou směrech, poloha závisí jen na čase.
  const pomer = r ? Math.min(1,2.4/rychlost) : 1;
  const obrat = auto ? Math.PI * r / pomer : rychlost * (trasa.pauza || .74);
  const brzda = r ? Math.min(12,primka*.3) : 0;
  const navic = brzda*(1-pomer);
  const rovne = primka + navic, pul = rovne + obrat;
  const draha = o.poradi!=null ? jizdaLinky(o,cas,okraj,pul,navic) :
    (start * 2 * pul + rychlost * cas) % (2 * pul);
  const tam = jednosmerka || (draha < pul ? 1 : -1);
  const u = draha % pul, postup = Math.min(rovne, u);
  const v = Math.min(postup, rovne-postup);
  const posun = v >= brzda ? v-navic*.5 : v*(pomer+(1-pomer)*v/(2*brzda));
  const t = postup <= rovne/2 ? posun : primka-posun;
  const d = od + okraj + (tam === 1 ? t : primka - t);
  if(auto && o.poradi==null) o.brzdi=0;
  o.jizda=(o.tah ?? 1)*rychlost*(v>=brzda ? 1 : pomer+(1-pomer)*v/brzda);
  o.ujeto = t + (u-postup)*pomer + (draha < pul ? 0 : primka+Math.PI*r) + (o.posunKroku||0);
  const rozpeti = auto ? 1.86 : .43;
  bod(trasa, d, o);
  bod(trasa, d - rozpeti, pred);
  bod(trasa, d + rozpeti, za);
  const l = Math.hypot(za.x - pred.x, za.z - pred.z);
  if (l < .001) return false;
  const dx = (za.x - pred.x) / l, dz = (za.z - pred.z) / l;
  const otocka=trasa.pauza ? Math.min(obrat,.8*rychlost) : obrat;
  const a = otocka ? Math.PI * Math.min(1,(u - postup) / otocka) : 0, c = Math.cos(a), s = Math.sin(a);
  o.krok = auto || !rychlost ? 0 : Math.min(1, rychlost, Math.min(t, primka - t) / (rychlost * .26));
  // Dva směry chůze se na širším chodníku míjejí po pravé, případně levé straně.
  const strana = (vlevo ? -1 : 1)*tam*c;
  let bok=0, sikmo=0;
  if(auto) {
    const napric=u=>{ vPasu(pas,u,vPruhu); return (r ? strana*odStredu(o,vPruhu[0]) : 0)+vPruhu[1]; };
    bok=pas ? napric(d) : strana*r;
    // Kde se jízdní pás posouvá k jednomu kraji, natočí se tam i vůz.
    if(pas?.body) sikmo=napric(d+.5)-napric(d-.5);
    o.pul=(trasa.sirky?.[o.usek] ?? w)/2;
  } else if(!plaz) {
    const podelUlice=!trasa.pesi && (trasa.silnice || w>=5 || trasa.jednosmerka);
    bok=trasa.pesi ? o.strana*w*(.065+.252*o.barva) : podelUlice ? o.strana*pasChodce(trasa,o.usek,d,o.strana,o) : o.strana*w*.21;
    if(w>=5) bok+=strana*(podelUlice ? Math.min(.294,.22*(o.meze[1]-o.meze[0])) : .294);
  }
  const zatacka = auto ? ((o.x-pred.x)*(za.z-o.z)-(o.z-pred.z)*(za.x-o.x))/rozpeti**2 : 0;
  o.x += dx * tam * r * s - dz * bok;
  o.z += dz * tam * r * s + dx * bok;
  const otoceni = vlevo ? -1 : 1, n = Math.hypot(1,sikmo), hx = (dx-dz*sikmo)/n, hz = (dz+dx*sikmo)/n;
  o.dx = tam * (hx * c + hz * s * otoceni);
  o.dz = tam * (hz * c - hx * s * otoceni);
  if(o.obchod && rychlost) {
    // Před prodejnou půlobrat rozdělíme. Nejprve se člověk otočí
    // k výloze, chvíli se dívá a až potom zamíří zpět.
    const uhel=Math.PI*.5*omez((u-postup)/(.62*rychlost),0,1);
    const konec=Math.PI*.5*omez((pul-u)/(.62*rychlost),0,1);
    if(tam===1 && u>postup) {
      const zpet=uhel>konec, q=zpet?konec:uhel;
      o.dx=(zpet?-dx:dx)*Math.cos(q)+o.obchod.dx*Math.sin(q);
      o.dz=(zpet?-dz:dz)*Math.cos(q)+o.obchod.dz*Math.sin(q);
    }
  }
  o.pruh=bok*tam;
  o.tam=tam;
  o.d=d;
  o.most=!!(trasa.usekyMostu ? trasa.usekyMostu[o.usek] : trasa.most);
  if(!auto && o.bok) {
    let krok=omez(v/.82,0,1)*o.bok;
    if(trasa.pesi && (o.most || trasa.molo)) {
      const mez=Math.max(.025,w/2-.37);
      krok=omez(krok,-mez-o.pruh,mez-o.pruh);
    }
    o.x-=o.dz*krok;
    o.z+=o.dx*krok;
  }
  if(auto) {
    const smer = vlevo ? -1 : 1;
    const otaci = r && u > rovne-9;
    if(v<brzda && postup>rovne/2) o.brzdi=1;
    o.blinkr=otaci ? -smer : o.typ==='autobus' && o.tah<.75 ? smer : 0;
    // Přibližná křivost osy mezi nápravami. Totéž místo silnice se
    // v opačném směru zatáčí na druhou stranu.
    const rozvor=o.vuz?.[4] || (o.typ==='autobus' ? 4.3 : o.typ==='riksa' ? 1.65 : o.typ==='skutr' ? 1.31 : 2.56);
    const konec=r ? omez((u-rovne+1.6)*.3,0,.49)*smer*omez((pul-u)/1.4,0,1) : 0;
    o.rizeni=omez(konec-tam*zatacka*rozvor/rozpeti,-.49,.49);
  }
  return true;
}

function* provoz(data, vlevo, budova, teren, areal, hloubka, intenzita, motory) {
  const ulice = [];
  const dlazba=povrchCesty(data);
  // Kolejový most slouží vlakům. Nezapojujeme ho ani do hledání
  // nejbližší vozovky k zastávce, ani do pokračování cesty přes šev.
  const sit={...data,trasy:spojTrasy((data.trasy||[]).filter(t=>t.trida!=='rail' && !t.koleje))};
  const prujezd=prujezdnost(sit.trasy);
  const stanice = zastavky(sit,vlevo), spoje=new Map();
  let poradi=0;
  for (const usek of sit.trasy) {
    if(!(poradi++%12)) yield;
    const { p, w, id, trida, podtrida, zakaz, bezPesich } = usek;
    if (zakaz && !usek.chuzePovolena || trida === 'busway' && !stanice.has(usek)) continue;
    const trasa = cesta(p, w);
    trasa.jednosmerka = usek.jednosmerka || 0;
    trasa.trida=trida;
    trasa.schody=podtrida==='steps';
    trasa.sirky=usek.sirky;
    trasa.kraje=usek.kraje;
    trasa.pas=pasUlice(usek,trasa.s);
    const {volno}=trasa.pas;
    const jenPesky = zakaz || trida === 'path' || trida==='pedestrian' || ['pedestrian','footway','steps','cycleway'].includes(podtrida);
    trasa.silnice=!jenPesky && w>=3 && trida && trida!=='track';
    trasa.pesi=jenPesky && (w>=3 || usek.most);
    trasa.most=usek.most;
    trasa.usekyMostu=usek.usekyMostu;
    const l = trasa.delka;
    if (!(l > 22 || usek.zebry && l>8)) continue;
    const nahoda = generator(['zivot', usek.los ?? [id, p[0]]]);
    const lide = [];
    const stred = {};
    bod(trasa, l*.5, stred);
    const lavka = trasa.pesi && usek.most && w>5;
    const okoli = Math.max(intenzita(stred.x,stred.z),
      lavka ? .43*(intenzita(...p[0])+intenzita(...p[p.length-1])) : 0);
    trasa.ruch=okoli;
    const les=pokryv(data,stred.x,stred.z);
    const prales=les===10 && data.oblast?.pas==='tropy' && okoli<.16;
    const krajina=okoli<.2 && [10,20,30,40,60,70,95,100].includes(les);
    const dalnice = trida === 'motorway' || trida === 'trunk';
    function skupina(auto,pesiTrasa=trasa,jenStrana=0) {
      // Nezaokrouhlujeme každou uličku nahoru na jednoho chodce.
      // Místa mezi účastníky ubývá v zastavěných ulicích a u zastávek.
      const provoz=auto ? prujezd(usek,trasa) : 1;
      const vzdalenost=trasa.poUzel==null ? l : trasa.poUzel-trasa.odUzlu;
      const pocet = auto ? provoz*vzdalenost*(.36+1.35*okoli)*omez(volno/6,.7,1.65)/74*(motory+(1-motory)*.7*okoli) :
        pesiTrasa.delka*(.13+2.25*okoli)*(w<3 ? 1.17 : trasa.pesi ? omez(w*.31,1,3.8) : 1)/47*(1.5-.5*motory);
      const mimoObec=prales && !dalnice && !['primary','secondary'].includes(trida);
      const n = Math.floor(pocet*(mimoObec ? (auto ? .26 : .16) : 1) + nahoda()), faze = nahoda();
      const tempo = auto ? (dalnice ? 18 : provoz<.4 ? 3.8 : volno>=8 && trida!=='minor' ? 10 : 6) + 2.5*nahoda() - okoli*1.6 : 1.22;
      for (let i = 0; i < n; i++) {
        const znak = nahoda();
        // U neklasifikovaného průjezdu se zákazem chodců neodhadujeme účel.
        const typ = auto ? (!trida && bezPesich ? 'auto' : vozidloUlice(data.oblast,w,okoli,trida,znak)) :
          znak < .18 ? 'beh' : znak < .31+.21*okoli ? 'nakup' :
          znak > .893 ? 'telefon' : znak>.716 ? 'vylet' : 'cesta';
        const rychlost = auto ? tempo : typ === 'beh' ? 2.42+nahoda()*.76 : 1.08+nahoda()*.51;
        const velikost = auto ? 1 : .9+.16*nahoda();
        const zacatek=lavka ? .14+.72*nahoda() : faze;
        lide.push({ trasa:pesiTrasa, typ:!auto && (mimoObec || krajina && typ==='nakup') ? 'vylet' : typ, auto, start: (i+zacatek)/n/(auto && trasa.jednosmerka ? 2 : 1),
          strana: jenStrana || (nahoda()<.5 ? 1 : -1), rychlost, velikost, barva: nahoda(), rozvrh: nahoda() });
      }
    }
    if (!jenPesky && podtrida!=='parking_aisle' && trida!=='busway' && volno >= (trasa.jednosmerka ? 2.8 : w<5 ? 5 : 3.5) && l > 35 && typeof vlevo === 'boolean') skupina(true);
    if (!dalnice && !bezPesich && podtrida !== 'cycleway' && trida!=='busway') {
      poChodniku(usek,trasa,cesta,skupina);
      if(lavka) vyhlidky(trasa,lide,cesta,dlazba,budova,okoli,nahoda);
      if(!jenPesky) presUlici(data,usek,lide,cesta,teren,budova,intenzita);
    }
    if(!jenPesky && stanice.has(usek)) {
      const zastavuje=stanice.get(usek);
      const spoj=linka(trasa,lide,zastavuje,nahoda);
      for(const stanice of zastavuje) spoje.set(stanice.misto,spoj);
    }
    const cyklostezka = podtrida === 'cycleway';
    const uliceProKola = ['tertiary','secondary'].includes(trida) && volno>=4.8 && w<=15 && !jenPesky && !bezPesich && !trasa.jednosmerka && !trasa.stanice;
    if (!zakaz && !dalnice && typeof vlevo === 'boolean' && l > 35 && (cyklostezka || uliceProKola)) {
      const cyklo=(['NLD','DNK'].includes(data.oblast.stat || data.oblast.odhadJizdy) ? 1.65 : 1)+intenzita.kola(stred.x,stred.z);
      const n = Math.floor(nahoda() + l*cyklo*(.12+okoli)/(cyklostezka ? 37 : 109));
      const faze = nahoda(), tempo = 3.65 + 1.8*nahoda();
      for (let i=0; i<n; i++) lide.push({ trasa, typ:'kolo', auto:true,
        start:(i+faze)/n/(trasa.jednosmerka ? 2 : 1), rychlost:tempo, velikost:1, barva:nahoda(), rozvrh:nahoda() });
    }
    if (!lide.length) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of p) {
      x0 = Math.min(x0, x); z0 = Math.min(z0, z);
      x1 = Math.max(x1, x); z1 = Math.max(z1, z);
    }
    ulice.push({ x0, x1, z0, z1, lide });
  }
  // Lidé na lavičkách mají stejnou orientaci jako příslušný model
  // vygenerovaný ve workeru. Vzájemný odstup a obsazenost jsou odhady.
  for (const p of data.vybaveni || []) {
    const {x,z,druh,a=1,b=0}=p;
    if (druh!=='bus' && druh!=='bench') continue;
    const nahoda = generator(['zastavka',klicMista(data,x,z)]), lide = [];
    function pridej(typ,u,k,limit) {
      const px=x+a*u-b*k, pz=z+b*u+a*k;
      lide.push({trasa:cesta([[px,pz],[px+b,pz-a]],0,true), typ,
        rychlost:0, start:0, velikost:typ==='lavicka' ? 1 : .926+.119*nahoda(),
        barva:nahoda(), rozvrh:nahoda()*limit, chodnik:p.chodnik,
        sedadlo:typ==='lavicka' ? teren(x,z)+(p.chodnik ? .17 : 0) : undefined});
    }
    const okolni=intenzita(x,z);
    if(druh==='bench') {
      if(p.a!=null && p.okraj>.14) pridej('lavicka',.32-.64*nahoda(),-.04,1.22-.72*okolni);
    } else {
      const pocet = 1+Math.round(okolni*2);
      for(let i=0;i<pocet;i++) {
        const typ = !i || p.a==null ? 'ceka' : i===1 ? 'cestujici' : 'nakup';
        pridej(typ,.82+i*.9,.21+.58*nahoda(),.83);
        if(!i && p.a!=null && spoje.has(p)) {
          lide[0].spoj=spoje.get(p);
          lide[0].oznacnik=p;
          lide[0].rozvrh*=.63;
        }
      }
      if(p.misto && p.okraj>.2 && p.okraj<3.6) pridej('lavicka',-1.6,.47,1.05-.46*okolni);
      kZastavce(p,lide,cesta,teren,budova,nahoda,dlazba);
      if(p.chodnik && spoje.has(p)) {
        const trasa=cesta([[x,z],[x+a,z+b]],0,true);
        trasa.vozovka=true;
        lide.push({typ:'cesta',trasa,vystup:{spoj:spoje.get(p),oznacnik:p},
          rychlost:0,barva:nahoda(),start:0,rozvrh:0,velikost:.916+.14*nahoda()});
      }
    }
    if(lide.length) ulice.push({x0:x-26, x1:x+26, z0:z-26, z1:z+26, lide});
  }
  const plaz=lideNaPlazi(data,teren,budova,areal,cesta,hloubka,intenzita);
  const mola=naMole(data,teren,budova,areal,cesta,hloubka);
  return ulice.concat(plaz,mola,namesti(data,intenzita,budova,teren,cesta),
    uVyloh(data,cesta,budova,teren,intenzita));
}

// Malé příběhy poblíž nástupních bodů. Postavy se pohybují i mimo vozovky.
// Souřadnice zde měříme od nástupního bodu ve směru výhledu a doprava.
function uVody(data, lokalita) {
  if (!['rio', 'kochi', 'naivasha'].includes(lokalita)) return [];
  const smer = { rio: 60, kochi: 30, naivasha: 235 }[lokalita] * Math.PI / 180;
  const c = Math.cos(smer), s = Math.sin(smer), lidi = [];
  const misto = (u, v) => [data.spawn[0] + s * u + c * v, data.spawn[1] - c * u + s * v];
  const nahoda = generator('u vody ' + lokalita);
  function putuje(typ, a, b, rychlost, start, velikost = 1, rozvrh = 0) {
    const trasa=cesta([misto(...a), misto(...b)],0,true);
    trasa.pisek=lokalita!=='naivasha';
    lidi.push({ trasa, typ, start, rychlost, velikost, barva: nahoda(), rozvrh });
  }
  if (lokalita === 'naivasha') {
    putuje('zebra', [8, -8.5], [10, -3.2], .32, .1);
    putuje('zebra', [11.4, -5], [12, -12], .24, .24, .77);
    putuje('zebra', [9, 6], [7, 11], .41, .67, .92);
    putuje('hroch', [39, -5], [35, 10], .34, .18);
    putuje('hroch', [40, 14], [41, 5], .28, .68, .71);
    putuje('hroch', [50, -30], [49, -19], .28, .23);
    putuje('foto', [10, 3.8], [48, 1], 0, 0, .94, .36);
  } else if (lokalita === 'kochi') {
    putuje('volavka', [10, -6.4], [17, -10], .36, .12);
    putuje('volavka', [18, -10], [22, -15], .32, .66);
    putuje('volavka', [25, -13], [14, -17], .24, .1);
    putuje('foto', [14, 6], [33, -16], 0, 0, 1, .34);
    putuje('cesta', [4, 4], [57, 8], 1.24, .21, .94);
    putuje('nakup', [2, 9], [63, 13], 1.38, .79, .98, .28);
    putuje('beh', [-18, -9], [28, -5], 2.77, .31, .97, .44);
  } else {
    putuje('racek', [7.6, 3.8], [10.5, 6.5], .32, .1);
    putuje('racek', [12, 4.2], [9, 8.3], .29, .67, 1.07);
    putuje('racek', [12.4, 10], [17, 7.4], .27, .16, .86);
    putuje('racek', [18, 8], [27, -4], .39, .87);
    putuje('foto', [11, -6.7], [30, 2], 0, 0, .95, .19);
    putuje('cesta', [28, -15], [2, 18], 1.21, .35, 1);
    putuje('beh', [29, -17], [-2, 26], 2.72, .62, .99, .28);
    putuje('cesta', [1, 21], [24, -23], 1.1, .71, .87, .4);
  }
  return lidi;
}

function hustota(typ, hodina, noc) {
  const spicka = Math.max(0, 1 - Math.min(Math.abs(hodina-8), Math.abs(hodina-17))/2.5);
  if (typ === 'rozhovor') return noc ? .06 : hodina < 8 ? .22 : .91;
  if (typ === 'lavicka') return noc ? .018 : hodina<8 ? .12 : .53;
  if (typ === 'vylet') return noc ? 0 : hodina<8 ? .2 : .95;
  if (typ === 'telefon') return noc ? .092 : .68+.32*spicka;
  if (typ === 'autobus') return hodina>=.5 && hodina<4.8 ? 0 : 1;
  if (typ === 'dodavka') return noc ? .07 : .89;
  if (typ === 'kolo') return noc ? .06 : .72+.28*spicka;
  if (typ === 'ceka') return noc ? .045 : .57+.43*spicka;
  if (typ === 'cestujici') return noc ? .048 : .421+.452*spicka;
  if (typ === 'vyloha') return hodina>=8 && hodina<19 ? .739 : 0;
  if (typ === 'cesta') return noc ? .06 : .69+.31*spicka;
  if (typ === 'nakup') return hodina >= 8 && hodina < 19 ? .86 : 0;
  if (typ === 'beh') return noc ? 0 : hodina < 9 || hodina > 16 ? .93 : .32;
  if (typ === 'foto') return noc ? 0 : 1;
  return noc ? .23 : .8+.2*spicka;
}

export const zivot=(...vstup)=>najednou(zivotPoKouscich(...vstup));

// Mezi kousky běží hra dál. Nový svět do ní ale vstoupí, až když je celý hotový.
export function* zivotPoKouscich(T, scena, data, lokalita, uspora) {
  const teren = povrch(data), budova = indexBudov(data.domy || []);
  yield;
  const zvuky = zvukovaScena(data,budova,teren);
  // Stejná mostovka, paluba mola a stupně tribun jako pod nohama hráče.
  // Cesta položená na dně nevytváří nad vodou pochozí plochu.
  const vozovka=vyskaTrasy(data), hloubka=hloubkaVody(data);
  const areal=data.mola?.length||data.tribuny?.length||data.terasy?.length ? povrchArealu(data) : null;
  const naCeste=areal ? (x,z,most)=>Math.max(areal(x,z),vozovka(x,z,most)) : vozovka;
  const naZemi=areal||hloubka ? (x,z)=>{
    const y=teren(x,z);
    return Math.max(areal ? areal(x,z) : -Infinity,hloubka?.(x,z)>0 ? 0 : y);
  } : teren;
  const pohyb=pohybUlice(data,naZemi,naCeste,budova);
  const dlazba=povrchCesty(data);
  const vlevo = data.oblast?.vlevo;
  const paleta=paletaMista(data);
  const stat=data.oblast?.stat || data.oblast?.odhadJizdy, intenzita=ruch(data), motory=motorizace(stat);
  yield;
  const ulice = yield* provoz(data, vlevo, budova, teren, areal, hloubka, intenzita, motory), pobrezi = uVody(data, lokalita);
  yield;
  const pristav=lode(T,scena,data,uspora);
  yield;
  const fauna=prirodaKolem(data,teren,budova,lokalita);
  yield;
  const cas = { value: 0 }, noc = { value: 0 }, matice = new T.Object3D();
  const dosah = uspora ? 125 : 188, limit = uspora ? 9 : 25;
  const site = new Map(), pobliz = [], viditelni = [];
  const typy = new Set(pobrezi.map((o) => o.typ));
  for(const druh of fauna.typy) typy.add(druh);
  const obec=lokalita==='online' && data.oblast?.stat && data.domy?.length>=3;
  function pripravVuz(o) {
    const uzitkovy=o.typ==='dodavka'||o.typ==='terenni';
    if(o.typ==='auto' || o.stoji || uzitkovy) {
      Object.assign(o,vlastnostiVozu(data.oblast,o.barva,uzitkovy),{vlevo,stat:data.oblast?.stat});
    }
    if(o.typ==='auto' || o.stoji) {
      const druh=vyberVozu(data.oblast,o.trasa.w,o.trasa.ruch||0,o.barva*23.87%1,o.stoji,o.stari,o.motor);
      o.vuz=vozy[druh];
      o.druh=druh;
      o.sit=o.typ+':'+druh;
    }
  }
  for (const { lide } of ulice) for (const o of lide) {
    pripravVuz(o);
    typy.add(o.sit||o.typ);
    if(obec && venci(o)) {
      o.venci=true;
      typy.add('pes');
    }
    if(lokalita==='online' && data.domy?.length>=3 && !o.auto && (o.vyprava=spolecnost(o))) {
      for(const q of o.vyprava) typy.add(q.typ);
      o.rychlost=Math.min(o.rychlost,1.08+.28*(o.barva*17%1));
    }
  }
  // Kreslená auta a lidi po přistání vystřídají skutečné tvary. Trasy, stání, výběr
  // vozu, barvy, řízení i denní program zůstávají stejné, mění se jen sítě.
  let vozyZModelu=null, postavy=null, svetla, stojanka;
  const skladVozu=new Map(), mistaAut=mistaStani(data,teren,budova,vlevo,intenzita,motory);
  const nove=nahrada(T,scena,{auta:{
    nacti:async()=>{ await vozyModely.nactiVozy(); return vozyModely; },
    tvary:(m,volno)=>m.pripravTvary([...vozidla(),...vzorekAut()].map(o=>({...o,druh:o.druh||o.typ})),stat,volno),
    vzory:m=>[m.vzorVozu(T,{cas,noc,svetla})],
    vymen:vymenAuta,
  },lide:{
    nacti:async()=>{ await lideModely.nactiLidi(); return lideModely; },
    tvary:(m,volno)=>m.pripravLidi(volno),
    vzory:m=>m.vzoryLidi(T,svetla),
    nahraj:(m,grafika,volno)=>m.nahraj(grafika,volno,T),
    vymen:vymenLidi,
  }});
  function vozidla() {
    return ulice.flatMap(({lide})=>lide.filter(o=>o.vuz || o.typ==='dodavka' || o.typ==='terenni'));
  }
  // Stojící auta vznikají až cestou. Jejich tvary rozbalíme předem podle vzorku, aby se pak hra nezasekla.
  function vzorekAut() {
    if(!mistaAut.length) return [];
    return Array.from({length:240},(_,i)=>{
      const o={typ:'stani',stoji:true,trasa:{w:5+i%5,ruch:.3+.1*(i%6)},barva:(i+.5)/240};
      pripravVuz(o);
      return o;
    });
  }
  function klicVozu(o) {
    const druh=o.druh||o.typ;
    return o.typ+':'+druh+':'+vozyZModelu.podobaVozu(druh,o.barva,o.stari);
  }
  function vymenAuta(m) {
    vozyZModelu=m;
    for(const [klic,sit] of site) {
      if(!/^(auto|dodavka|terenni)\b/.test(klic)) continue;
      uklid(sit);
      site.delete(klic);
    }
    for(const o of vozidla()) {
      o.sit=klicVozu(o);
      if(!site.has(o.sit)) pridejSit(o.sit);
    }
    stojici.prekresli();
  }
  // Skutečné postavy sdílejí sítě podle člověka, ne podle činnosti. Skupina činnosti
  // proto jen počítá a popisuje, kreslení převezme krajina postav.
  function vymenLidi(m) {
    postavy=m.postavyKrajiny(T,scena,{uspora,paletaMista:paleta,svetla,popisDruhu:popis('cesta')});
    for(const [klic,sit] of [...site]) {
      const typ=klic.split('/')[0];
      if(!m.cinnosti.has(typ)) continue;
      uklid(sit);
      site.delete(klic);
      if(typ===klic) site.set(typ,{skutecni:true,count:0,userData:{objev:sit.userData.objev},
        geometry:{attributes:{zivot:{setXYZ(){}}}},setMatrixAt:(i,matice)=>postavy.umisti(matice)});
    }
  }
  for (const klic of typy) {
    pridejSit(klic);
    yield;
  }
  function pridejSit(klic,zdalky=false) {
    const sit=vyrobSit(klic,zdalky,limit);
    site.set(zdalky ? klic+'/zdalky' : klic, sit);
    scena.add(sit);
    return sit;
  }
  function vyrobSit(klic,zdalky,pocet) {
    const [typ,druh,podoba]=klic.split(':');
    const nocVozu=typ==='stani' ? {value:0} : noc;
    const sit = podoba ? vozyZModelu.vuzZModelu(T,{typ,druh,podoba,pocet,cas,noc:nocVozu,vlevo,stat,daleko:zdalky,dohled:dosah,svetla,sklad:skladVozu}) :
      modelZivota(T,typ,pocet,cas,nocVozu,vlevo,druh,paleta,stat,zdalky);
    if(druh) sit.userData.karoserie=druh;
    sit.userData.objev = popis(typ, data.oblast?.odhadJizdy ? null : vlevo);
    if(vozy[druh]) {
      const o=sit.userData.objev;
      const nazev={male:'Malé městské auto',kombi:'Kombi',sedan:'Sedan',suv:'SUV',pickup:'Pick-up',kupe:'Kupé',mpv:'Víceúčelový vůz',
        klasik:'Starší sedan',mikro:'Městský minivůz',minibus:'Minibus',fastback:'Fastback'}[druh];
      if(typ==='auto') o.nazev=nazev;
      o.popis+=' Tento model měří přibližně '+vozy[druh][0].toFixed(1).replace('.',',')+' m.';
      o.puvod=typ==='auto' ? 'Z mapy známe průběh silnice. Hra odhadla typy a počty projíždějících vozů podle ulice a okolí.' :
        'Z mapy známe ulici, parkoviště nebo dům. Jednotlivá stání, jejich obsazení i druh auta doplnila hra.';
    }
    if(data.oblast?.odhadJizdy && typeof vlevo==='boolean' && (sit.userData.objev.id==='auto'||typ==='kolo')) {
      const o=sit.userData.objev;
      o.puvod='Hra odhadla stranu jízdy podle blízkého pobřeží. Hranice atlasu tu nejsou přesné. Typy a počty vozidel doplnila hra.';
      o.popis+=' Ve hře se tu jezdí '+(vlevo?'vlevo.':'vpravo.');
    }
    if(vozy[druh]) sit.userData.objev.puvod+=' '+puvodVozu(data.oblast);
    sit.name = typ;
    if(zdalky) {
      sit.userData.zdalky=true;
      sit.castShadow=false;
    } else {
      const osobni=!!(vozy[druh]||podoba);
      const chodec=!!sit.geometry.attributes.gestoZ && !['plaz','odpocinek','plavec','brodeni','ceka'].includes(typ);
      if(osobni || chodec) sit.userData.detail=osobni ? uspora?28:51 : uspora?18:34;
    }
    return sit;
  }
  const hrady=fauna.vetve ? vetve(T,scena,limit*2):null;
  const stopy=site.has('plavec')||site.has('brodeni') ? vlnky(T,scena,2*limit,cas) : null;
  let stiny, x0 = Infinity, z0 = Infinity;
  const odstavena=new WeakMap();
  const auta=riditelnaAuta((o,vuz)=>{
    if(odstavena.has(vuz)) stojici.vyrad(odstavena.get(vuz));
    odstavena.set(vuz,o);
    o.most=o.vyskaStani>teren(o.x,o.z)+.31;
    stojici.vloz(o);
  });
  const podVodou=(x,z,y)=>{
    const d=hloubka?.(x,z);
    return (d!=null ? d>0 : y<.22 && teren(x,z)<=0) && !(areal && areal(x,z)>(d ? teren(x,z)+d : 0));
  };
  const stojici=stojiciAuta(T,scena,{ukoly:mistaAut,dosah,uspora,uklid,vyrob:vyrobSit,
    zem:(o,x,z)=>!o.trasa?.plaz || o.trasa.vozovka ? naCeste(x,z,o.most) : naZemi(x,z),
    smi:(o,y)=>budova(o.x,o.z,y,2.1)<=y && (o.most || !podVodou(o.x,o.z,y)),
    priprav(o) {
      if(!o.druh) pripravVuz(o);
      o.sit=vozyZModelu ? klicVozu(o) : 'stani:'+o.druh;
    }});
  // Dlouhé ulice mají v seznamu i lidi a auta daleko za dohledem, v New Yorku přes dvanáct
  // tisíc. Kdo je o kus dál, nemůže se objevit dřív, než tu dálku ujde on nebo hráč.
  // Do té doby se jeho poloha nepočítá.
  let ujito=0, minulyX=NaN, minulyZ=NaN;
  const uspi=(o,t)=>{
    o.klid=ujito+Math.sqrt(o.dalka)-dosah-3;
    o.klidOd=t;
    o.klidRychlost=o.poradi!=null ? 3*o.rychlost+4 : 1.5*o.rychlost+1;
  };
  // Kdo je dál a mimo záběr, nepotřebuje výšku země, stín ani pózu. Zůstává v provozu
  // i ve zvucích a počítá se do limitu, aby se při otáčení neměnilo, kdo se vejde.
  // Stačí boční roviny záběru, na výšce v kopcích pak skoro nezáleží.
  const zaber=new T.Frustum(), promitani=new T.Matrix4(), OKRAJ=16;
  const mimoZaber=(o,y)=>{
    for(let i=0;i<2;i++) { const {normal:n,constant:c}=zaber.planes[i]; if(n.x*o.x+n.y*y+n.z*o.z+c<-OKRAJ) return true; }
    return false;
  };
  function krok(t, p, hodina = 14.5, pocasi, klid=false, kamera=null) {
    if(kamera) {
      kamera.updateMatrixWorld();
      zaber.setFromProjectionMatrix(promitani.multiplyMatrices(kamera.projectionMatrix,kamera.matrixWorldInverse));
    }
    nove.krok(klid);
    svetloUlice(svetla);
    const teplota=teplotaProOdev(data,pocasi,hodina,teren(p.x,p.z));
    cas.value = t;
    const zamrzlo=pocasi?.led?.[data.meta?.more ? 'more' : 'jezera'] || 0;
    pristav?.krok(t,p,zamrzlo);
    stojanka?.krok(p);
    pohyb.krok(t,p,pocasi);
    stiny?.zacni();
    stopy?.zacni();
    hrady?.zacni();
    auta.zacni();
    stojici.krok(p,kamera,auta,pohyb);
    const tma = hodina < 5.5 || hodina >= 20;
    noc.value = pocasi?.den == null ? Number(tma) :
      omez(Math.max(.68*pocasi.mlha || 0, .48*pocasi.voda || 0, 1.24-1.42*pocasi.den),0,1);
    for (const sit of site.values()) sit.count = sit.userData.mimo = 0;
    postavy?.zacni(t);
    if (Math.abs(x0 - p.x) > 40 || Math.abs(z0 - p.z) > 40) {
      x0 = p.x; z0 = p.z;
      pobliz.length = 0;
      pobliz.push(...pobrezi);
      fauna.pobliz(x0,z0,pobliz,p.smer);
      for (const u of ulice) {
        const r = dosah + 54;
        if (u.x0 <= x0 + r && u.z0 <= z0 + r && u.x1 >= x0 - r && u.z1 >= z0 - r) pobliz.push(...u.lide);
      }
    }
    viditelni.length = 0;
    zvuky.zdroje.length = 0;
    if(minulyX===minulyX) ujito+=Math.hypot(p.x-minulyX,p.z-minulyZ);
    minulyX=p.x; minulyZ=p.z;
    const hustoty={};
    for (const o of pobliz) {
      if(o.prevzaty || o.klid>ujito+Math.abs(t-o.klidOd)*o.klidRychlost) continue;
      const sit = site.get(o.sit||o.typ);
      const zvire = sit.userData.objev.id === 'zvire';
      if(o.tvor) {
        const dosahTvora=o.dohled+(o.typ==='ara'||o.typ==='racekMorsky' ? 36 : 14);
        if((o.tvor.x-p.x)**2+(o.tvor.z-p.z)**2>dosahTvora**2) continue;
        if(!polohaZvirete(o,t,p,hodina,pocasi,teren)) continue;
      } else if(o.vystup) {
        pohyb.cas(o,t);
        if(!vystup(o,t,vlevo,naCeste,budova,dlazba,cesta)) continue;
      } else {
        if(o.plaz ? !koupani(o,hodina,pocasi,teplota) : !zvire && o.rozvrh>=(hustoty[o.typ]??=hustota(o.typ,hodina,tma))) continue;
        if (!poloha(o,zvire ? t : pohyb.cas(o,t),vlevo)) continue;
        if(o.spoj && !nastup(o,t,vlevo)) continue;
      }
      o.dalka = (o.x-p.x)**2 + (o.z-p.z)**2;
      if (o.dalka <= dosah**2 && (!o.tvor || o.dalka<=o.dohled**2)) viditelni.push(o);
      else if(!o.tvor && !o.vystup && o.dalka>dosah**2) uspi(o,t);
    }
    // Na přeplněné ulici mají přednost blízké postavy bez ohledu na pořadí stažení mapy.
    viditelni.sort((a,b) => a.dalka-b.dalka);
    let jedou=0;
    for (let poradi=0; poradi<viditelni.length; poradi++) {
      const o=viditelni[poradi];
      const klic=o.sit||o.typ,blizko=site.get(klic);
      const mez=blizko.userData.detail;
      const daleko=mez && (blizko.userData.dvojce ??= site.get(klic+'/zdalky'));
      if (blizko.count+(daleko?.count||0)+blizko.userData.mimo >= limit || o.typ==='auto' && jedou>=limit) continue;
      // Vzdálená síť má stejné osy pohybu a vlastní instance. Počtem
      // ani rozvrhem se dvě úrovně nikdy nesčítají. Malý rozptyl vzdálenosti
      // zabrání hromadnému přepnutí celé řady při vzletu.
      // Po dobu viditelnosti vodítka ponecháme jeho úchop v plném detailu.
      const zaves=o.venci && o.dalka<=68**2;
      if(kamera && o.kresleny && o.dalka>46**2 && !o.tvor && mimoZaber(o,o.y)) {
        blizko.userData.mimo++;
        if(o.typ==='auto') jedou++;
        if(o.typ!=='plavec' && o.typ!=='brodeni' && blizko.userData.objev.id!=='zvire') {
          if(o.dalka<137**2) pohyb.zarad(o);
          if(o.dalka<106**2) zvuky.zdroje.push(o);
        }
        continue;
      }
      o.kresleny=false;
      const sit=mez && !zaves && o.dalka>(mez+o.barva*4)**2 ? daleko||pridejSit(klic,true) : blizko;
      const zvire = sit.userData.objev.id === 'zvire';
      const cesta=!o.trasa.plaz || o.trasa.vozovka || o.chodnik!=null || o.typ==='ceka';
      const plave=o.typ==='plavec', brodi=o.typ==='brodeni', koupel=plave||brodi;
      const povrch=cesta ? naCeste : zvire||koupel ? teren : naZemi;
      let y = o.vyskaLetu || povrch(o.x,o.z,o.most);
      const hroch = o.typ === 'hroch', bus=o.typ==='autobus';
      if(koupel) {
        const d=hloubka ? hloubka(o.x,o.z) : -y;
        if(d<=0) continue;
        stopy?.pridej(o,y+d);
        if(plave) y+=d-.185+.036*Math.cos((t+o.barva*13.7)*4.26);
      }
      if ((!hroch && !koupel && y < .02 && o.typ!=='kachna') || budova(o.x, o.z, y, bus ? 3 : o.auto ? 2.1 : 1.85) > y || p.y - y > dosah * 1.4) continue;
      if(!o.most && !zvire && !koupel && !o.vstupuje && podVodou(o.x,o.z,y)) continue;
      const osuska=o.typ==='odpocinek';
      const delka = osuska ? 1 : bus ? 2.3 : o.vuz ? o.vuz[4]/2 : o.typ==='skutr' ? .657 : o.auto ? 1.25 : hroch || o.typ === 'zebra' ? .61 : .17;
      const vpredu = povrch(o.x + delka * o.dx, o.z + delka * o.dz,o.most);
      const vzadu = povrch(o.x - delka * o.dx, o.z - delka * o.dz,o.most);
      if (o.auto && (Math.min(vpredu, vzadu) <= 0 || Math.abs(vpredu - vzadu) > .84)) continue;
      if(o.auto && !o.kolo) {
        const r=o.vuz ? o.vuz[1]*.429 : .705;
        const bok=povrch(o.x-o.dz*r,o.z+o.dx*r,o.most)-povrch(o.x+o.dz*r,o.z-o.dx*r,o.most);
        if(Math.abs(bok)<.32) o.pricny=Math.atan2(bok,2*r);
        const stred=(vpredu+vzadu)*.5;
        if(Math.abs(stred-y)<.135) y=stred;
      }
      if(o.schudek) y+=o.schudek;
      else if(o.sedadlo!=null) y=Math.max(y,o.sedadlo);
      if(!zvire && !koupel && o.dalka<137**2) pohyb.zarad(o);
      if(osuska) {
        const bok=teren(o.x-.48*o.dz,o.z+.48*o.dx)-teren(o.x+.48*o.dz,o.z-.48*o.dx);
        o.pricny=Math.atan2(bok,.96);
        y+=.009;
      }
      const sklon = plave ? -1.353 : o.vyskaLetu ? o.sklon : osuska || hroch || o.auto || o.typ === 'zebra' || o.tvor ?
        Math.atan2(vpredu - vzadu, 2 * delka) : 0;
      const polomer = o.vuz ? o.vuz[3] : o.typ==='skutr' ? .231 : bus ? .416 : o.typ==='dodavka' ? .353 : o.typ === 'kolo' ? .34 : o.typ === 'riksa' ? .255 : o.typ === 'terenni' ? .365 : .319;
      const faze = o.tvor ? o.faze : o.auto ? o.ujeto/polomer+o.barva*6.28 :
        zvire ? o.rychlost*t/(.18*o.velikost)+o.barva*6.28 :
        o.ujeto/((o.typ==='beh' ? 2.08 : 1.364)*o.velikost)+o.barva;
      if(sit.skutecni) {
        // Na koho nezbylo místo, po tom nesmí na zemi zůstat ani stín.
        o.meritko=postavy.postav(o,{t,y,povrch,pocasi,teplota,objev:sit.userData.objev});
        if(!o.meritko) continue;
      }
      if(!o.vyskaLetu && !koupel && !o.schudek) stiny?.pridej(o,y,vpredu,vzadu,delka,o.velikost,noc.value);
      if (!zvire && !o.auto && !sit.skutecni) {
        o.fazeKroku=faze;
        // Na schodech, obrubnících a svazích nemusí mít obě nohy
        // stejnou oporu. V modelu míří špičky směrem k zápornému Z.
        const doslap=o.krok>0 && !koupel && !o.schudek && o.dalka<44**2 ? z=>{
          const d=z*o.velikost;
          const h=povrch(o.x-d*o.dx,o.z-d*o.dz,o.most);
          return Math.abs(h-y)<.27 ? (h-y)/o.velikost : 0;
        } : null;
        y+=postavCloveka(sit,sit.count,o,faze,t,pocasi,teplota,doslap)*o.velikost;
      }
      if (hroch) y = Math.max(-1.11 * o.velikost, y);
      o.y = y;
      if(o.dalka<106**2) zvuky.zdroje.push(o);
      matice.position.set(o.x, y + (o.auto ? .006 : o.poskoceni || 0), o.z);
      const naklon=plave ? .193*Math.sin((t+o.barva*13.7)*4.26) : o.kolo || o.typ==='skutr' ? -o.rizeni*.19*Math.min(1,o.jizda*.42) : o.pricny || 0;
      matice.rotation.set(sklon, Math.atan2(-o.dx, -o.dz)-(o.uhyb || 0), naklon, 'YXZ');
      if(o.typ==='auto') jedou++;
      if(o.vuz) matice.scale.set(.987+.026*((o.barva*7)%1),1,.982+.036*((o.barva*13)%1));
      else matice.scale.setScalar(sit.skutecni ? o.meritko : o.velikost);
      matice.updateMatrix();
      sit.setMatrixAt(sit.count, matice.matrix);
      o.kresleny=true;
      const attr=sit.geometry.attributes;
      attr.zivot.setXYZ(sit.count, faze, o.stari??o.krok, o.barva);
      if(attr.provozZ) {
        if(o.tvor?.s.vetev) hrady.pridej(o.tvor.s.vetev);
        // U skutečných tvarů aut sem patří rychlost, podle ní se rozmaže disk.
        const stani=o.kolo ? omez(1-o.jizda*1.54,0,1) : sit.userData.podoba ? o.jizda : o.dvere || 0;
        attr.provozZ.setXYZW(sit.count,o.rizeni || 0,o.vyskaLetu && !o.sedi ? 1 : o.blinkr || 0,stani,o.brzdi || 0);
      }
      if(o.auto) auta.pridej(o,sit,sit.count,sklon);
      sit.count++;
      if(o.venci) prochazka(o,p,t,site.get('pes'),matice,stiny,naCeste,budova,pohyb.prujezdPsa,zvuky);
      if(o.vyprava && !o.destnik && hodina>=7 && hodina<19.85 && o.dalka<98**2) {
        // Děti a kamarádi jdou na řadu hned po svém vedoucím. Skutečných postav se
        // kreslí jen určitý počet a na konci pořadí by na ně v davu nezbylo místo.
        const spolu=[];
        doprovod(o,p,t,povrch,budova,pohyb.prujezdPsa,spolu);
        viditelni.splice(poradi+1,0,...spolu);
      }
    }
    postavy?.hotovo();
    stiny?.hotovo();
    stopy?.hotovo();
    hrady?.hotovo();
    for (const sit of site.values()) {
      if(sit.skutecni) continue;
      sit.visible = sit.count > 0;
      if (!sit.visible) continue;
      sit.instanceMatrix.needsUpdate = true;
      sit.geometry.attributes.zivot.needsUpdate = true;
      if(sit.geometry.attributes.provozZ) sit.geometry.attributes.provozZ.needsUpdate=true;
      if(sit.geometry.attributes.levaZ) {
        const a=sit.geometry.attributes;
        a.vzhledZ.needsUpdate=a.levaZ.needsUpdate=a.pravaZ.needsUpdate=a.postojZ.needsUpdate=a.gestoZ.needsUpdate=true;
      }
      sit.computeBoundingSphere(); // stejný aktuální objem pro kameru i paprsek encyklopedie
    }
  }
  function uklid(sit) {
    if(sit.skutecni) return;
    sit.removeFromParent();
    sit.dispose();
    sit.geometry.dispose();
    sit.material.dispose();
    sit.customDepthMaterial?.dispose();
  }
  // Po jednom od každého druhu shaderu, i když tady nikdo takový není. Hráč ho potká jinde.
  function vzory() {
    return [...['cesta','auto:sedan','kolo','kachna'].map(klic=>vyrobSit(klic,false,2)),
      ...(uspora || !povoleno() ? [] : [vozyModely.vzorVozu(T,{cas,noc,svetla}),...lideModely.vzoryLidi(T,svetla)])];
  }
  function zrus() {
    nove.zrus();
    postavy?.zrus();
    auta.zrus();
    zvuky.zrus();
    pristav?.zrus();
    stojanka?.zrus();
    stojici.zrus();
    stiny?.zrus();
    stopy?.zrus();
    hrady?.zrus();
    for (const sit of site.values()) uklid(sit);
    site.clear();
  }
  function kontakt() {
    if(site.size) stiny ||= kontaktniStiny(T,scena,naCeste,uspora);
    stojici.kontakt();
  }
  // Stejná mapa obrysů, slunce a lampy, které osvětlují domy.
  function osvetli(uniformy,nocKrajiny,slunecni) {
    svetla={...uniformy,noc:nocKrajiny};
    stojanka=letadla(T,scena,data,uspora,svetla,slunecni);
  }
  // Auta na dvorech přicházejí s dílem krajiny a zůstanou, i když se díl překreslí v jiném detailu.
  function dvur(id,d) {
    if(!stojici.dvur(id,d)) return;
    for(let i=0;i<d.auta.length;i+=6) {
      const [x,z,dx,dz,barva,pricny]=d.auta.subarray(i,i+6);
      stojici.vloz({typ:'stani',stoji:true,auto:true,dvur:true,trasa:{plaz:true,vozovka:true,w:6.7,ruch:0},x,z,dx,dz,ujeto:0,krok:0,velikost:1,barva,pricny});
    }
  }
  return { krok, zrus, vzory, uklid, kontakt, uhniPlotu:stojici.uhniPlotu, dvur, osvetli, predem:nove.predem, auta:auta.api, modely:nove.stav };
}
