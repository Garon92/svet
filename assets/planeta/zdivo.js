// Jedna volba průčelí pro obě vzdálenosti i pro stěny nádvoří.
// Ustoupené ostění, pásy a pilíře jsou až druhý krok, nemění typ otvoru.
import { zed, vMetrech } from './ucel.js?v=ee586d93';
import { typ } from './ctvrt.js?v=ee586d93';
import { omez } from './prostor.js?v=ee586d93';
import { hranyStitu } from './strechy.js?v=ee586d93';

export function bezOtvoru(d) {
  if (d.kamen || d.clanek || d.arch===typ.chram) return zed.kamen;
  const podleStaviva={metal:zed.plech,brick:zed.cihla,stone:zed.kamen,concrete:zed.beton,cement_block:zed.beton,wood:zed.drevo,timber:zed.drevo,plaster:zed.omitka}[d.material];
  if (podleStaviva) return podleStaviva;
  if (d.garaz) return zed.omitka;
  if (d.obklad) return zed[d.obklad];
  if (d.hospodarska || d.arch===typ.drevo) return zed.drevo;
  if (d.arch===typ.hala) return zed.plech;
  if ([typ.cihla,typ.radovy,typ.dvorec,typ.tovarna].includes(d.arch)) return zed.cihla;
  if (d.arch===typ.bytovy || d.arch===typ.sklo || d.arch===typ.kancelare) return zed.beton;
  return zed.omitka;
}

// Slepé boky a úskoky patří k domu s jasným průčelím. Zámek, palác nebo budova, které
// obrys skládá hlavně krátké stěny, by podle nich zůstala skoro bez oken.
export function jeClenity(d,nej) {
  if (d.hrad || d.arch===typ.palac) return true;
  let kratke=0, obvod=0;
  for (let i=0,j=d.p.length-1;i<d.p.length;j=i++) {
    const l=Math.hypot(d.p[i][0]-d.p[j][0],d.p[i][1]-d.p[j][1]);
    obvod+=l;
    if (l<nej*.52) kratke+=l;
  }
  return kratke>.42*obvod;
}

// Řadový dům bývá úzký a hluboký. Zadní stěna vede souběžně s průčelím a okna má,
// i když je kratší než boky a nese štít. Slepé jsou jen stěny napříč.
export function smerHrany(p,i) {
  const [x,z]=p[i], [a,b]=p[(i+1)%p.length], l=Math.hypot(a-x,b-z) || 1;
  return [(a-x)/l,(b-z)/l];
}
export const jePodel=(smer,ux,uz)=>!!smer && Math.abs(smer[0]*ux+smer[1]*uz)>.82;

export function rozvrzeniSteny(d,f,osazeni,teren,strecha,typZeme) {
  const {x,z,xx,zz,delka:L,nx,nz,i,hlavni,dvur,nej,clenity}=f;
  const plna=bezOtvoru(d);
  f.kod=d.zed;
  f.min=d.min;
  // Podpěry, atiky a technologické prvky jsou plné po celém obvodu,
  // včetně případných prostupů. Krátká hrana polygonu je často zkosení.
  if (f.kod) {
    if ((L<2.1 || d.vyska<3.21) && [zed.lod,zed.zvonice,zed.oblouk,zed.vez,zed.sal,zed.galerie,zed.svetlik,zed.terminal,zed.sport].includes(f.kod)) f.kod=plna;
    // Vrata hangáru jsou tam, kde před ním leží stojánka.
    else if (d.hangar && f.kod===zed.svetlik && !dvur && L>11 && typZeme && [9,17,26,36].filter(o=>typZeme(.5*(x+xx)+nx*o,.5*(z+zz)+nz*o)===102).length>1) f.kod=zed.hangar;
    return;
  }
  if (d.kamen || d.clanek || d.hospodarska || d.sklenik || L<1.8 || d.y-d.min<2.32 || d.vyska<2.25 ||
      !dvur && d.pruceli?.plne?.includes(i)) {
    f.kod=plna; return;
  }
  const foto=!dvur && (osazeni.foto || i===d.pruceli?.hrana && !!(d.pruceli.roztec || d.pruceli.osy?.length));
  if (d.rada && !dvur && !foto && Math.abs(f.ux*d.rada.sx+f.uz*d.rada.sz)<.21) {
    f.kod=plna;
    return;
  }
  const a=d.arch, prosklena=a===typ.sklo || a===typ.kancelare;
  const stredX=.5*(x+xx), stredZ=.5*(z+zz);
  // Při dotyku sousedních půdorysů bývá i pás vyčnívající nad nižší
  // střechou plným štítem. Přemostění nad ulicí se jako soused nepočítá.
  const spodek=d.podchod ? d.min : d.y-osazeni.patra*osazeni.krok;
  const zem=teren(stredX,stredZ);
  // Věžák, nebo jeho ústupek vysoko nad ulicí. Slepé boky a požární zdi k němu nepatří.
  const vezak=prosklena || osazeni.patra>=18 || d.min-zem>=40;
  if (!hlavni && strecha) {
    const soused=(u,v)=>strecha(u+nx*.39,v+nz*.39,spodek,.95);
    const minimum=Math.max(zem,spodek)+1.4;
    const vyska=soused(stredX,stredZ);
    if(vyska>minimum){
      const bok=L<8?vyska:Math.max(soused(.74*x+.26*xx,.74*z+.26*zz),soused(.26*x+.74*xx,.26*z+.74*zz));
      if(bok>minimum){
        // Podnož může sahat ke stejnému sousedovi, o dvacet pater výš
        // má ale věž znovu volný výhled nad jeho střechou. V některých
        // městech je celý obytný dům zasazen do širšího nízkého soklu.
        // U věžáku rozhoduje nejnižší soused podél stěny. Okna za vyšším nejsou
        // vidět, nad nižším by ale chyběla v celé šířce.
        const kryje=vezak && L>=8 ? Math.min(vyska,...[.08,.26,.74,.92].map(t=>soused(x+(xx-x)*t,z+(zz-z)*t))) :
          Math.max(vyska,bok);
        const n=Math.ceil((kryje-spodek)/osazeni.krok-.05);
        // Pavilon paláce nemá souseda, stojí na střeše vlastní stavby.
        const nadSoklem=d.naTele || (a===typ.letovisko || a===typ.bytovy && L>.55*nej) &&
          osazeni.patra>=8 && n<=Math.min(4,osazeni.patra*.34) && L>=4.8;
        // Dům o pár pater vyšší ukazuje sousedovi holou požární zeď. Věžák má výhled
        // do všech stran, okna mu začnou hned nad sousední střechou nebo ústupkem.
        // Štít činžáku mívá do 17 metrů. Delší stěna je průčelí a nad přízemní přístavbou
        // má okna. Nad vyšším sousedem je to do 28 metrů spíš požární zeď dvorního křídla.
        // Dům aspoň o sedm pater vyšší má nad sousedem výhled na všechny strany,
        // nová veřejná nebo obchodní budova už o dvě. Požární štíty patří k činžákům.
        const vyhled=osazeni.patra>=n+(a===typ.ustav && d.rok>=1960 ? 2 : 7) && L>=6;
        const nadStrechou=(vezak || vyhled) && L>=4.8 || (L>=18 && n<=2 || L>=28) && L>.6*nej && osazeni.patra>=n+2 && !d.rada;
        // Loubí, vstupní síň nebo terasa před průčelím není soused, o kus dál je zase volno.
        // Vídeňská radnice by kvůli podloubí měla místo hlavního průčelí holou zeď.
        const predsin=!vezak && L>=8 && n<=.5*osazeni.patra &&
          [.25,.5,.75].filter(t=>!(strecha(x+(xx-x)*t+nx*11,z+(zz-z)*t+nz*11,spodek,.95)>minimum)).length>1;
        if(!prosklena && !nadSoklem && !nadStrechou && !predsin || n>=osazeni.patra-(d.naTele || vezak ? 0 : 1) || d.pruchod){
          f.kod=plna;
          f.pozarni=plna===zed.omitka || plna===zed.beton;
          return;
        }
        f.min=Math.max(f.min,spodek+n*osazeni.krok);
      }
    }
  }
  if (!hlavni && !foto) {
    // Prodejna má výlohy jen do ulice a sklad okna jen na některých stěnách.
    if (a===typ.obchod && !dvur || a===typ.hala && (d.styl*97+i*.381)%1<.58) { f.kod=plna; return; }
    const stit=!dvur && (d.krov ? hranyStitu(d).has(i) : d.sedlo!=null && (i+d.sedlo)%2===1);
    const kratka=L<nej*(dvur ? .21 : .52);
    const bocni=kratka && !dvur && L<15.5 && !vezak;
    const konecBloku=bocni && (a===typ.bytovy && d.styl<.74 && !clenity || a===typ.radovy || a===typ.dvorec);
    const ustupek=!prosklena && (clenity ? L<2.2 : L<2.54 || !f.podelCela && L<3.8 && nej>1.91*L);
    const slepyStit=stit && (a===typ.statek || a===typ.dvorec ||
      (d.styl<.56 && !prosklena && L<.88*nej));
    if (ustupek || !f.podelCela && (slepyStit || konecBloku || bocni && !prosklena && !clenity && d.styl<.26)) {
      f.kod=plna; return;
    }
  }
  // Zachováme rytmus všech pater. Okna v zemi nepromítneme ani na
  // sousední kus soklu ve svahu a nepřidáváme pohyblivou řadu v suterénu.
  if (!d.podchod) {
    const a=teren(x,z), b=teren(xx,zz), nejvyssi=Math.max(zem,a,b);
    // Nízký násep u jednoho rohu nemá uzavřít přízemí po celé délce.
    // První řadu posoudíme po osách oken, vyšší zářez po celých patrech.
    const spodni=Math.min(zem,a,b);
    const skryto=Math.ceil((spodni-spodek)/osazeni.krok-.43);
    if (skryto>=osazeni.patra || d.y-zem<2.25) f.kod=plna;
    else if (skryto>0) f.min=Math.max(f.min,spodek+skryto*osazeni.krok);
    else if (nejvyssi>spodek+.21*osazeni.krok) f.teren=teren;
  }
  // Výloha patří do ulice, nikoli do průjezdu nebo zadního dvora.
  f.obchod=!!(d.prodejna && hlavni && !f.kod && f.min===d.min);
}

const jeKontejner=k=>k>=zed.kontejnery && k<zed.folie;
function pocet(k,L) {
  if (jeKontejner(k)) return omez(Math.round(L/(k>=zed.kontejnery+5 ? 2.44 : 12.19)),1,96);
  if (k===zed.zvonice || k===zed.vez || k===zed.sloup) return 1;
  const modul=k===zed.lod ? 6.7 : k===zed.pavilon ? 4.29 : k===zed.oblouk ? 4.8 :
    k===zed.sport ? 4.9 : vMetrech(k) ? 6.2 : k===zed.sal ? 5.3 : k===zed.galerie ? 6.4 : 3.35;
  return omez(Math.round(L/modul),1,96);
}

// UV.x kóduje jeden celý úsek, UV.y počet polí a výšku od soklu po římsu.
// Na rozdíl od modulu obytného okna je na celé věži jen jedna zvonice.
export function celaStena(d,f,c,bod,barva,rozpocet,snimek) {
  const {x,z,xx,zz,nx,nz,ux,uz,delka:L,dvur}=f;
  const kod=(f.kod || bezOtvoru(d))+(jeKontejner(f.kod) && L<.8*f.nej ? 5 : 0);
  const min=d.min, y=f.kod ? d.y : f.min;
  if (y-min<.0001) return;
  const n=pocet(kod,L);
  const h=Math.min(y-min,Math.max(.32,d.vyska || y-min-1.5));
  // Hala má v UV metry nad zemí, vrata tak mají skutečnou velikost.
  const metry=vMetrech(kod), v=metry ? 8*n+1.5+.25*Math.min(h,25) : 8*n+5;
  const w=metry ? 8*n+1.5+.25*Math.max(-5.9,h-(y-min)) : v-Math.min(4.98,(y-min)/h);
  const a=-kod-.4, b=-kod+.4, j=dvur ? .77 : 1, k=(d.podchod ? .54 : .69)*j;
  if(!snimek){
    bod(x,min,z,c,a,w,k); bod(x,y,z,c,a,v,j); bod(xx,y,zz,c,b,v,j);
    bod(xx,y,zz,c,b,v,j); bod(xx,min,zz,c,b,w,k); bod(x,min,z,c,a,w,k);
  }
  if (!rozpocet || !f.kod || rozpocet.osobite<28 || dvur || h<3.4 || L<1.6) return;
  const pagoda=kod===zed.pavilon;
  const chram=kod===zed.zvonice || kod===zed.lod || kod===zed.oblouk;
  if (!pagoda && !chram && kod!==zed.sal && kod!==zed.vez) return;
  const cervena=c[0]>2*c[1];
  const rimsa=barva(pagoda ? cervena ? 0x2a594e : 0x4e3f31 : 0xe7d8ba);
  const telo=pagoda && cervena ? barva(0x9d3226) : c;
  const spodek=y-h;
  function vrchol(t,v,r,c,j) {
    bod(x+ux*t+nx*r,v,z+uz*t+nz*r,c,-1,0,j);
  }
  // Obruba se vrací ke skutečnému líci zdi. Krytky nenechávají po stranách
  // tenké otvory viditelné při průletu rovnoběžně s průčelím.
  function profil(l,r,dole,nahore,ven,c,jas) {
    if (rozpocet.osobite<10 || nahore<=dole || r<=l) return;
    const strana=(a,b,u,v,t,q,s,p,j)=>{
      vrchol(a,u,t,c,j); vrchol(b,v,q,c,j); vrchol(a,s,p,c,j);
    };
    const pred=(l,r,u,v,t,q,j)=>{
      strana(l,r,u,u,t,t,v,q,j);
      vrchol(r,u,t,c,j); vrchol(r,v,q,c,j); vrchol(l,v,q,c,j);
    };
    pred(l,r,dole,nahore,ven,ven,jas);
    pred(l,r,dole,dole,0,ven,.46);
    pred(l,r,nahore,nahore,ven,0,1.08);
    for(const t of [l,r]) {
      strana(t,t,dole,dole,0,ven,nahore,0,.68);
      strana(t,t,nahore,nahore,ven,0,dole,ven,.68);
    }
    rozpocet.osobite-=10;
  }
  const presah=pagoda ? .64 : .34;
  profil(0,L,y-.35,y,presah,rimsa,.83);
  if(snimek){
    // Při skutečném rozměření sálu se římsa vrací nad okna.
    // Pilastry smějí růst jen v mezeře mezi sousedními osami.
    const osy=snimek.osy,pul=snimek.roztec*snimek.sirka*.5;
    if(snimek.rady.at(-1).y+.5*snimek.rady.at(-1).vyska<h-1)
      profil(0,L,y-.77,y-.62,.16,c,.88);
    for(let i=0;i<=osy.length;i++){
      const od=i?osy[i-1]+pul:0,doK=i<osy.length?osy[i]-pul:L;
      if(doK-od<.44)continue;
      const t=!i?.19:i===osy.length?L-.19:(od+doK)*.5;
      profil(t-.123,t+.123,Math.max(min,spodek-.38),y-.35,.128,c,1.04);
    }
    return;
  }
  if (kod===zed.zvonice || kod===zed.vez) {
    for (const t of [.66,.931]) profil(0,L,spodek+t*h-.15,spodek+t*h+.071,.24,rimsa,.93);
  }
  if (pagoda) profil(0,L,y-.743,y-.53,.481,barva(0xc4933b),1.08);
  const m=L/n;
  if (m<2.4 || n>20 || h<4.2) return;
  const w2=pagoda ? .196 : kod===zed.lod ? .35 : .218;
  for (let i=0;i<=n && rozpocet.osobite>=10;i++) {
    const t=omez(i*m,w2+.015,L-w2-.015);
    profil(t-w2,t+w2,Math.max(min,spodek-.61),y-.348,pagoda ? .37 : .26,telo,1.02);
    if (chram && h>8) {
      profil(t-w2-.046,t+w2+.046,spodek+h*.64,spodek+h*.64+.27,.31,rimsa,.96);
    }
  }
}
