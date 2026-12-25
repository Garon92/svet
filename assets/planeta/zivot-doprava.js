// Jednotky jsou metry a sekundy. Každý vůz dostane vlastní omezení
// rychlosti. Pořadí vyhodnocení sousedů ani pořadí vykreslení nerozhoduje.
import { omez } from './prostor.js?v=0e2abc97';

const tridy = {motorway:6,trunk:5,primary:4,secondary:3,busway:3,tertiary:2,minor:1};
const rozmer = {
  autobus:[4.11,1.14], dodavka:[2.41,1.03], riksa:[1.36,.74],
  kolo:[.89,.32], skutr:[.963,.42], terenni:[2.45,1.02],
};
const osobni=[2.09,.95];

export function pripravVuz(o) {
  const [delka,sirka]=rozmer[o.typ] || osobni;
  o.predni=o.vuz ? .51*o.vuz[0]+.097 : delka;
  o.polovina=o.vuz ? o.vuz[1]/2+.065 : sirka;
  o.hlavni=tridy[o.trasa.trida] || 0;
  o.kolo=o.typ==='kolo';
  const pomaly=o.typ==='autobus'||o.typ==='dodavka'||o.druh==='minibus';
  const rychly=o.motor==='elektro'||o.druh==='kupe';
  o.zrychleni=o.kolo ? 1.28 : (pomaly?1.86:rychly?3.14:2.62)*(1-.006*Math.min(26,o.stari||0));
}

function zpomal(o,v) {
  if(v<o.mez) o.mez=Math.max(0,v);
}

// Rychlost, ze které se dá ještě plynule zastavit. Poslední metr
// přejde ve zpomalování k nule, bez popojíždění tam a zpátky.
function zastav(o,d) {
  if(d<=.045) { o.mez=0; return; }
  zpomal(o,Math.min(1.7*d,Math.sqrt(2*o.brzda*d)));
}

function vZavesu(o,b,d,smer) {
  const v=Math.max(0,b.jizda*smer);
  const mezera=d-o.predni-b.predni-.86;
  if(mezera<0) { zastav(o,mezera); return; }
  const rychlost=Math.sqrt(v*v+2*o.brzda*mezera);
  // Rezerva na reakci řidiče. Na mokré silnici ponechá větší prostor.
  zpomal(o,Math.min(rychlost, .64*v+mezera/o.odstup));
}

// Přednost na úrovňovém křížení. Vůz uvnitř má vyklidit křižovatku.
// V ostatních případech odhadujeme hlavní směr podle třídy cesty.
// Na stejně významných silnicích se rozhodujeme podle strany příjezdu.
// Jde o herní pravidlo, nikoliv určení dopravních předpisů dané země.
function krizeni(a,b,x,z,sinus,vlevo) {
  const k=Math.abs(sinus);
  const d=(x*b.dz-z*b.dx)/sinus, e=(x*a.dz-z*a.dx)/sinus;
  const r=a.predni+(b.polovina+.36)/k, s=b.predni+(a.polovina+.36)/k;
  if(d < -r || e < -s || d>37 || e>37) return;
  const aJeUvnitr=d<r, bJeUvnitr=e<s;
  if(aJeUvnitr && bJeUvnitr) return;
  const v=Math.max(1.15,a.jizda), w=Math.max(1.15,b.jizda);
  if(!aJeUvnitr && !bJeUvnitr) {
    if((d-r)/v>4.5 && (e-s)/w>4.5) return;
    if((d+r)/v+.73 < (e-s)/w || (e+s)/w+.73 < (d-r)/v) return;
  }
  let prednost;
  if(aJeUvnitr || bJeUvnitr) prednost=aJeUvnitr;
  else if(a.ceka>2.65 || b.ceka>2.65) {
    // Rozvázání současného příjezdu ze čtyř stran.
    const rozdil=a.ceka-b.ceka+.33*(a.barva-b.barva);
    prednost=rozdil ? rozdil>0 : a.dx>b.dx || a.dx===b.dx && a.dz>b.dz;
  } else if(a.hlavni!==b.hlavni) prednost=a.hlavni>b.hlavni;
  else prednost=vlevo ? sinus<0 : sinus>0;

  const o=prednost ? b : a, druhy=prednost ? a : b;
  const smer=(prednost ? 1 : -1)*Math.sign(sinus);
  const okraj=Math.max(druhy.polovina,(druhy.pul ?? druhy.trasa.w*.5)+smer*druhy.pruh);
  const dDoStredu=prednost ? e : d;
  zastav(o,dDoStredu-o.predni-okraj/k-.74);
}

function dvojice(a,b,vlevo) {
  if(Math.abs(a.y-b.y)>2.35) return;
  const x=b.x-a.x,z=b.z-a.z;
  if(x*x+z*z>41**2) return;
  const smer=a.dx*b.dx+a.dz*b.dz, sinus=a.dx*b.dz-a.dz*b.dx;
  if(Math.abs(sinus)>.42) {
    krizeni(a,b,x,z,sinus,vlevo);
  } else if(smer>0) {
    const sirka=a.polovina+b.polovina+.17;
    if(Math.abs(a.dx*z-a.dz*x)<sirka && x*a.dx+z*a.dz>0) vZavesu(a,b,x*a.dx+z*a.dz,smer);
    if(Math.abs(b.dx*z-b.dz*x)<sirka && x*b.dx+z*b.dz<0) vZavesu(b,a,-x*b.dx-z*b.dz,smer);
  }
}

// Chodec dává najevo záměr ještě na chodníku, chvíli se rozhlíží.
// Auto, jehož předek už zasahuje do přechodu, nechá nejprve projet.
function presZebru(o,l,zebra) {
  const x=zebra.x-o.x, z=zebra.z-o.z;
  const soubeh=o.dx*zebra.dx+o.dz*zebra.dz;
  if(Math.abs(soubeh)<.79 || Math.abs(o.dx*z-o.dz*x)>zebra.okraj) return;
  const stred=(x*zebra.dx+z*zebra.dz)/soubeh;
  const d=stred-o.predni-1.87;
  if(stred < -o.predni-1.8 || d>37) return;
  if(d<-.08 && l.doPrechodu>-.53) {
    l.mez=0;
    return;
  }
  if(l.doPrechodu>-.37 && o.jizda>1.3 && d<o.jizda**2/11) {
    l.mez=0;
    return;
  }
  if(d>=-.08) zastav(o,d);
}

// Mimo přechod nejprve nechá chodec projet blízké auto.
// Hráče na silnici i člověka přímo v pruhu chrání přímá kontrola.
function pesi(o,l,hrac=false) {
  const x=l.x-o.x, z=l.z-o.z;
  if(x*x+z*z>44**2 || Math.abs(l.y-o.y)>1.8) return;
  if(!hrac && l.prechazi) presZebru(o,l,l.trasa.prechod);
  const dopredu=x*o.dx+z*o.dz, stranou=o.dx*z-o.dz*x;
  const d=dopredu-o.predni, sirka=o.polovina+(hrac ? .38 : .32);
  if(dopredu>0 && Math.abs(stranou)<sirka) {
    zastav(o,d-.82);
    return;
  }
  if(hrac || !l.rychlost || l.prechazi || d< -2*o.predni-.3) return;
  const kriz=l.dx*o.dz-l.dz*o.dx;
  if(Math.abs(kriz)<.5 || stranou*kriz<=0) return;
  const keKraji=(Math.abs(stranou)-sirka)/Math.abs(kriz);
  if(keKraji>4.8 || keKraji<=.05) return;
  const t=(d+keKraji*(o.dx*l.dx+o.dz*l.dz))/Math.max(.5,o.jizda);
  if(t>-.8 && t<Math.min(4.7,(keKraji+2*sirka)/l.rychlost+1.1))
    zastav(l,keKraji-.49);
}

// Předek řízeného či nově odstaveného auta může zasahovat do pruhu,
// přestože jeho střed je už za obrubníkem. Na čtyřech osách obou
// obdélníků hledáme první dotek ve směru pohybu přijíždějícího vozu.
function predVozem(o,p) {
  const x=p.x-o.x,z=p.z-o.z;
  if(x*x+z*z>42**2 || Math.abs(o.y-p.y)>2) return;
  const dx=p.ridi ? Math.sin(p.smer):p.dx,dz=p.ridi ? -Math.cos(p.smer):p.dz;
  const l=(p.delkaVozu||p.vuz?.[0]||4.65)*.5,w=(p.sirkaVozu||p.vuz?.[1]||1.94)*.5;
  const c=Math.abs(o.dx*dx+o.dz*dz),s=Math.abs(o.dx*dz-o.dz*dx);
  const od=o.dx*x+o.dz*z;
  const bok=o.dx*z-o.dz*x;
  if(od<0 || Math.abs(bok)>o.polovina+w*c+l*s+.13) return;
  const dosah=o.predni+l*c+w*s;
  let prvni=od-dosah,posledni=od+dosah;
  function osa(d,r,v) {
    if(Math.abs(v)<1e-5) return Math.abs(d)<=r;
    prvni=Math.max(prvni,(d-Math.sign(v)*r)/v);
    posledni=Math.min(posledni,(d+Math.sign(v)*r)/v);
    return prvni<=posledni;
  }
  if(!osa(x*dx+z*dz,l+o.predni*c+o.polovina*s,o.dx*dx+o.dz*dz) ||
     !osa(z*dx-x*dz,w+o.predni*s+o.polovina*c,o.dz*dx-o.dx*dz)) return;
  zastav(o,prvni-.79);
}

function naPrechodu(o,dt) {
  o.prechazi=false;
  const trasa=o.trasa;
  if(!trasa.prechod) return;
  const d=o.tam===1 ? trasa.s[1]-o.d : o.d-trasa.s[2];
  o.doPrechodu=d;
  o.prechazi=d<=1.35 && d> -2*trasa.prechod.okraj+.52;
  if(!o.prechazi) { o.rozhlizi=0; return; }
  if(d>-.23 && d<.67) {
    o.rozhlizi=(o.rozhlizi || 0)+dt;
    if(o.rozhlizi<.73+o.barva*.36) zastav(o,d-.24);
  }
}

export function doprava(vozy,lide,p,dt,vlevo,mokro=0,odstavene=[]) {
  for(const l of lide) {
    l.brzda=3;
    l.mez=l.rychlost;
    naPrechodu(l,dt);
  }
  for(const o of vozy) {
    o.brzda=(o.kolo ? 2.4 : 3.42)*(1-.18*mokro);
    o.odstup=1.94+.49*mokro;
    o.mez=o.rychlost*(1-.12*mokro);
  }
  for(let i=0;i<vozy.length;i++) {
    const o=vozy[i];
    for(let j=i+1;j<vozy.length;j++) dvojice(o,vozy[j],vlevo);
    for(const l of lide) pesi(o,l);
    if(p.ridi) predVozem(o,p);
    else if(!p.leti) pesi(o,p,true);
    for(const a of odstavene) if(!a.prevzaty) predVozem(o,a);
  }
  for(const o of vozy) {
    const pred=o.jizda, vmax=o.volne;
    const v=Math.min(o.mez,pred+dt*o.zrychleni);
    // Při stání v zastávce běží hodiny dveří dál i při nulové rychlosti.
    o.tempo=vmax>.015 ? omez(v/vmax,0,1) : 1;
    // Při rozjezdu ponecháme získané pořadí až do vjezdu do křižovatky.
    // Okamžitá výměna přednosti by zablokovala čtyři shodné příjezdy.
    if(v<.28 && vmax>.5) {
      o.ceka=(o.ceka||0)+dt;
      o.vyjezd=0;
    } else if(o.ceka>2.65 && (o.vyjezd||0)<4.5 && vmax>.5) {
      o.ceka+=dt;
      o.vyjezd=(o.vyjezd||0)+v*dt;
    } else o.ceka=0;
    o.brzdeni=v<pred-.9*dt || o.tempo<.06;
  }
}
