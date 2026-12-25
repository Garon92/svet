// Pro každou mapovou zastávku hledáme jedinou vhodnou ulici a správný
// směr jízdy podél nástupiště. Doba stání a pohyb autobusu jsou herní.
import { omez } from './prostor.js?v=0e2abc97';

export function zastavky(data,vlevo) {
  const linky=new Map(), bunky=new Map();
  if(typeof vlevo!=='boolean') return linky;
  const bunka=v=>Math.floor(v/64);
  for(const p of data.vybaveni || []) {
    if(p.druh!=='bus') continue;
    const k=bunka(p.x)*65536+bunka(p.z);
    if(!bunky.has(k)) bunky.set(k,[]);
    bunky.get(k).push({p,nej:Infinity});
  }
  if(!bunky.size) return linky;
  for(const usek of data.trasy || []) {
    const {p,trida,zakaz,bezPesich,jednosmerka}=usek;
    if(trida==='rail' || usek.koleje || zakaz || bezPesich || usek.w<(jednosmerka ? 3.3 : 5.8) ||
        ['path','motorway','trunk','track','service'].includes(trida)) continue;
    const delka=p.reduce((l,[x,z],i)=>i ? l+Math.hypot(x-p[i-1][0],z-p[i-1][1]) : 0,0);
    if(delka<74) continue;
    let od=0;
    for(let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], [xx,zz]=p[i], dx=xx-x, dz=zz-z, w=usek.sirky?.[i] ?? usek.w;
      const len=Math.hypot(dx,dz), r=w/2+5.25;
      if(len<.002) continue;
      for(let a=bunka(Math.min(x,xx)-r); a<=bunka(Math.max(x,xx)+r); a++)
        for(let b=bunka(Math.min(z,zz)-r); b<=bunka(Math.max(z,zz)+r); b++) {
          const okoli=bunky.get(a*65536+b);
          if(!okoli) continue;
          for(const stojan of okoli) {
            const u=stojan.p.x-x, v=stojan.p.z-z;
            const d=omez((u*dx+v*dz)/len,0,len), s=od+d;
            if(s<29 || delka-s<29) continue;
            const strana=(dx*v-dz*u)/len;
            const smer=(vlevo ? -1 : 1)*(Math.sign(strana) || 1);
            if(jednosmerka && Math.abs(strana)>.3 && smer!==jednosmerka) continue;
            const dalka=Math.hypot(u-d*dx/len,v-d*dz/len);
            if(dalka>r) continue;
            // Boční ulička dostane zastávku, jen když žádná větší ulice nevyhovuje podobně dobře.
            const chyba=Math.abs(dalka-w/2-1)+(trida==='busway' ? -1.6 : trida==='minor' ? .9 : 0);
            if(chyba>=stojan.nej) continue;
            stojan.nej=chyba;
            stojan.usek=usek;
            stojan.bod={smer:jednosmerka || smer,d:s-2.51*(jednosmerka||smer),misto:stojan.p};
          }
        }
      od+=len;
    }
  }
  for(const okoli of bunky.values()) for(const {usek,bod} of okoli) {
    if(!usek) continue;
    if(!linky.has(usek)) linky.set(usek,[]);
    linky.get(usek).push(bod);
  }
  return linky;
}

export function linka(trasa,lide,stanice,nahoda) {
  const auta=lide.filter(a=>a.auto && a.typ!=='kolo');
  if(!auta.length) {
    const bus={ trasa, typ:'autobus', auto:true, start:0, velikost:1, barva:nahoda() };
    auta.push(bus);
    lide.push(bus);
  }
  auta[0].typ='autobus';
  auta[0].rozvrh=.01;
  trasa.stanice=stanice;
  trasa.pocetAut=auta.length;
  trasa.fazeLinky=nahoda();
  const v=6.7+nahoda()*1.8;
  auta.forEach((o,i)=>{o.poradi=i; o.rychlost=v;});
  return auta[0];
}

// Celý okruh popisuje jediná spojitá funkce dráhy. Před zastávkou
// plynule klesá její derivace k nule, po zavření dveří naopak roste.
// Následující auta jedou po časově posunuté křivce s rezervou na délku vozu.
function rozpis(trasa,rychlost,okraj,pul,navic) {
  const {stanice,jednosmerka,delka,pocetAut}=trasa;
  const celkem=pul*(jednosmerka ? 1 : 2);
  const cile=stanice.map(({smer,d,misto})=>({misto,
    cil:(smer>0 ? d : delka-d)-okraj+navic*.5+(smer<0 && !jednosmerka ? pul : 0)
  })).sort((a,b)=>a.cil-b.cil);
  const brzda=14, doba=5.8*rychlost;
  let navyseni=0, posledni=-Infinity;
  const zastavky=[];
  for(const {cil,misto} of cile) {
    if(cil-posledni<40) continue;
    zastavky.push({zacatek:cil+navyseni-brzda,misto});
    navyseni+=2*brzda+doba;
    posledni=cil;
  }
  const odstup=Math.min(11.6,celkem/pocetAut*.73);
  return {zastavky,brzda,doba,cyklus:celkem+navyseni,celkem,odstup,zpozdeni:celkem/pocetAut-odstup};
}

export function jizdaLinky(o,cas,okraj,pul,navic) {
  const {trasa,rychlost,poradi}=o;
  trasa.rozpis ||= rozpis(trasa,rychlost,okraj,pul,navic);
  const {cyklus,brzda,doba,celkem,odstup,zpozdeni,zastavky}=trasa.rozpis;
  const t=trasa.fazeLinky*cyklus+cas*rychlost-poradi*zpozdeni;
  const u=t-cyklus*Math.floor(t/cyklus);
  let d=u-poradi*odstup;
  o.tah=1;
  o.dvere=0;
  o.brzdi=0;
  o.nastupiste=null;
  for(const {zacatek,misto} of zastavky) {
    const v=u-zacatek;
    if(v<=0) break;
    if(v>=4*brzda+doba) {
      d-=2*brzda+doba;
      continue;
    }
    const stani=v-2*brzda;
    if(stani<0) {
      o.brzdi=1;
      o.tah=1-v/(2*brzda);
      d-=v*v/(4*brzda);
    } else if(stani<doba) {
      o.brzdi=1;
      o.tah=0;
      if(poradi===0) {
        o.dvere=omez((Math.min(stani,doba-stani)/rychlost-.29)*1.62,0,1);
        o.nastupiste=misto;
        o.stani=stani/rychlost;
      }
      d-=v-brzda;
    } else {
      o.tah=(stani-doba)/(2*brzda);
      d-=v-brzda*(1+o.tah*o.tah);
    }
    break;
  }
  return d-celkem*Math.floor(d/celkem);
}

function vyskaPrahu(k) {
  const u=omez((1.72-k)/.43,0,1);
  return .381*u*u*(3-2*u);
}

// Přední dveře jsou 3,176 m před středem vozidla. Cestující se k nim
// srovná ještě na chodníku, překročí práh a zůstane uvnitř do zavření.
export function nastup(o,t,vlevo) {
  const bus=o.spoj;
  o.schudek=o.vstupuje=0;
  if(o.odjel) return false;
  if(bus.posledni!==t || bus.nastupiste!==o.oznacnik || bus.stani<.96) {
    if(o.veVoze) o.odjel=true;
    return !o.odjel;
  }
  const s=vlevo ? -1 : 1;
  const x=bus.x+bus.dx*3.176,z=bus.z+bus.dz*3.176;
  const a=(o.x-x)*bus.dx+(o.z-z)*bus.dz;
  const b=((o.z-z)*bus.dx-(o.x-x)*bus.dz)*s;
  if(b<1.53 || b>5.28 || Math.abs(a)>2.05) return true;
  const delka=Math.hypot(b-.36,a);
  const u=omez((bus.stani-.96)/Math.min(3.83,delka*.79+.21),0,1);
  const bok=b+(.36-b)*u;
  // Při jízdě vlevo stojí cestující na druhé straně označníku.
  // Nejprve jej mine a až potom se stočí do středu dveří.
  const stranou=vlevo ? Math.min(b-1.43,1.08) : 0;
  const srovnani=Math.max(.51,b-stranou-1.49);
  const v=omez((b-bok-stranou)/srovnani,0,1);
  const dopredu=a*(1-v*v*(3-2*v));
  const smer=-6*a*v*(1-v)/srovnani, k=1/Math.hypot(1,smer);
  o.x=x+bus.dx*dopredu-bus.dz*s*bok;
  o.z=z+bus.dz*dopredu+bus.dx*s*bok;
  o.dx=(smer*bus.dx+bus.dz*s)*k;
  o.dz=(smer*bus.dz-bus.dx*s)*k;
  o.ujeto=delka*u;
  o.krok=Math.min(1,12*u,7*(1-u));
  o.vstupuje=Math.min(1,6*u);
  o.schudek=vyskaPrahu(bok);
  o.odDveri=bok;
  // Kotníky překročí práh postupně. Výšku určujeme pod každou
  // nohou zvlášť, ještě před výpočtem úhlů kyčlí a kolen.
  o.podlaha ||= z=>(vyskaPrahu(o.odDveri+z*o.velikost)-o.schudek)/o.velikost;
  if(u===1) o.veVoze=true;
  return !o.odjel;
}

// Zadní dveře jsou 0,749 m za středem. Výstup dovolíme jen tam,
// kde ke skutečnému chodníku navazuje dostatečně dlouhá volná trasa.
// Po vystoupení už pokračuje jeden a týž člověk v běžném pěším provozu.
export function vystup(o,t,vlevo,zem,budova,dlazba,cesta) {
  const {spoj:bus,oznacnik:p}=o.vystup;
  if(!o.vychod) {
    if(bus.posledni!==t || bus.nastupiste!==p || bus.stani<.958 || bus.stani>1.58 || bus.most) return false;
    const {dx,dz}=bus;
    const x=bus.x-dx*.749,z=bus.z-dz*.749;
    const nx=vlevo?dz:-dz,nz=vlevo?-dx:dx;
    const bok=(p.x-x)*nx+(p.z-z)*nz;
    if(bok<1.67 || bok>5.33) return false;
    const U=x+nx*bok,V=z+nz*bok, h=zem(U,V);
    if(!(h>.1) || dlazba(U,V)<.065) return false;
    let delka=0;
    for(let d=0;d<23;d+=.67) {
      const a=U-dx*d,b=V-dz*d,y=zem(a,b);
      if(dlazba(a,b)<.06 || !(y>.1) || Math.abs(y-h)>.29+.081*d || budova(a,b,y)>y) break;
      delka=d;
    }
    if(delka<7.3) return false;
    const trasa=cesta([[U,V],[U-dx*delka,V-dz*delka]],0,true);
    trasa.vozovka=true;
    o.vychod={x,z,dx,dz,nx,nz,bok,od:t-bus.stani+.958,trasa};
  }
  const {x,z,dx,dz,nx,nz,bok,od,trasa}=o.vychod;
  const s=omez((t-od)*1.22,0,bok-.39);
  const u=.39+s, otoc=omez((u-bok+.44)/.44,0,1)*Math.PI/2;
  o.x=x+nx*u; o.z=z+nz*u;
  o.dx=nx*Math.cos(otoc)-dx*Math.sin(otoc);
  o.dz=nz*Math.cos(otoc)-dz*Math.sin(otoc);
  o.ujeto=s;
  o.krok=Math.min(1,s*5);
  o.schudek=vyskaPrahu(u);
  o.vstupuje=u<=1.91 ? 1:0;
  o.odDveri=u;
  o.podlaha ||= z=>(vyskaPrahu(o.odDveri-z*o.velikost)-o.schudek)/o.velikost;
  if(u>=bok-.00001) {
    o.trasa=trasa;
    o.vychod=o.vystup=o.podlaha=null;
    o.schudek=o.vstupuje=0;
    o.rychlost=o.pruchod=1.16+.2*o.barva;
    o.rozvrh=.127+.364*o.barva;
    o.zdrzeni=t;
    o.posunKroku=s;
  }
  return true;
}
