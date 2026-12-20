// Pro každou mapovou zastávku hledáme jedinou vhodnou ulici a správný
// směr jízdy podél nástupiště. Doba stání a pohyb autobusu jsou herní.
import { omez } from './prostor.js?v=8a021b73';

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
    const {w,p,trida,zakaz,bezPesich,jednosmerka}=usek;
    if(zakaz || bezPesich || w<(jednosmerka ? 3.3 : 5.8) ||
        ['path','motorway','trunk','track','service'].includes(trida)) continue;
    const delka=p.reduce((l,[x,z],i)=>i ? l+Math.hypot(x-p[i-1][0],z-p[i-1][1]) : 0,0);
    if(delka<74) continue;
    let od=0;
    for(let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], [xx,zz]=p[i], dx=xx-x, dz=zz-z;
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
            const chyba=Math.abs(dalka-w/2-1)+(trida==='busway' ? -1.6 : 0);
            if(chyba>=stojan.nej) continue;
            stojan.nej=chyba;
            stojan.usek=usek;
            stojan.bod={smer:jednosmerka || smer,d:s-2.51*(jednosmerka||smer)};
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
  const auta=lide.filter(a=>a.auto && !a.stoji && a.typ!=='kolo');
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
}

// Celý okruh popisuje jediná spojitá funkce dráhy. Před zastávkou
// plynule klesá její derivace k nule, po zavření dveří naopak roste.
// Následující auta jedou po časově posunuté křivce s rezervou na délku vozu.
function rozpis(trasa,rychlost,okraj,pul,navic) {
  const {stanice,jednosmerka,delka,pocetAut}=trasa;
  const celkem=pul*(jednosmerka ? 1 : 2);
  const cile=stanice.map(({smer,d})=>(smer>0 ? d : delka-d)-okraj+navic*.5+
    (smer<0 && !jednosmerka ? pul : 0)).sort((a,b)=>a-b);
  const brzda=14, doba=5.8*rychlost;
  let navyseni=0, posledni=-Infinity;
  const zastavky=[];
  for(const cil of cile) {
    if(cil-posledni<40) continue;
    zastavky.push(cil+navyseni-brzda);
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
  for(const zacatek of zastavky) {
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
      if(poradi===0) o.dvere=omez((Math.min(stani,doba-stani)/rychlost-.29)*1.62,0,1);
      d-=v-brzda;
    } else {
      o.tah=(stani-doba)/(2*brzda);
      d-=v-brzda*(1+o.tah*o.tah);
    }
    break;
  }
  return d-celkem*Math.floor(d/celkem);
}
