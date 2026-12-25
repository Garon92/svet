// Krátký výhled na chodník. Všechny odhady směru vycházejí ze stavu
// předchozího snímku, takže se chodci při míjení rozhodují zároveň.
import { omez } from './prostor.js?v=bfd31c0c';
import { doprava, pripravVuz } from './zivot-doprava.js?v=bfd31c0c';
import { prekazky as prekazkyMapy } from './prekazky.js?v=bfd31c0c';

const bunka=x=>Math.floor(x/6);
const id=(a,b)=>a*65536+b;
const polomery={waste_basket:.24,bollard:.098,recycling:.49,bus:.105,taxi:.11,
  post_box:.275,telephone:.415,drinking_water:.24,fountain:.94};

function vloz(mapa,o) {
  const k=id(bunka(o.x),bunka(o.z));
  let skupina=mapa.get(k);
  if(!skupina) mapa.set(k,skupina=[]);
  skupina.push(o);
}

function okoli(mapa,o,pobliz) {
  const a=bunka(o.x),b=bunka(o.z);
  for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++) {
    const skupina=mapa.get(id(i,j));
    if(!skupina) continue;
    for(const q of skupina) if(q!==o && (o.x-q.x)**2+(o.z-q.z)**2<27) pobliz.push(q);
  }
}

// Lavička zabírá mnohem víc místa podél ulice než kolmo k ní.
function vybaveniUlice(data,vyska) {
  const mapa=new Map();
  for(const p of data.vybaveni || []) {
    const {druh,okraj,a=1,b=0}=p;
    const pridej=(u,k,r)=>{
      const x=p.x+a*u-b*k,z=p.z+b*u+a*k;
      vloz(mapa,{x,z,y:vyska(x,z),r,pevny:true});
    };
    if(druh==='bench' || druh==='bus' && p.misto && okraj>.2 && okraj<3.6) {
      const od=druh==='bus' ? -1.6 : 0;
      for(const u of [-.7,0,.7]) pridej(od+u,od ? .45 : 0,.36);
    }
    if(druh==='bicycle_parking'||druh==='bicycle_rental') {
      pridej(0,.15,.41);
      if(p.misto && okraj>.92) {pridej(.12,.77,.34);pridej(.12,-.77,.34);}
    }
    if(polomery[druh]) pridej(0,0,polomery[druh]);
  }
  return mapa;
}

const varianty=[0, .35,-.35, .68,-.68, 1.03,-1.03,1.43,-1.43];
function kudy(o,p,sousedi,prekazky,teren,budova,vlevo) {
  const {dx,dz,bok,trasa}=o;
  const x=o.x+dz*bok,z=o.z-dx*bok;
  const sirka=o.destnik ? .51 : .317;
  const d= Math.min(3.1,.88+1.07*o.rychlost);
  const mojeStrana=vlevo ? -1 : 1;
  let min=-1.24,max=1.24;
  if(o.prechazi) { min=-.85; max=.85; }
  else if(trasa.pesi) {
    const mez=Math.max(.08,trasa.w*.5-.34);
    min=-mez-o.pruh; max=mez-o.pruh;
  } else if(!trasa.plaz && (trasa.silnice || trasa.w>=5)) {
    const stred=(trasa.w/2+.83)*Math.sign(o.pruh)-o.pruh;
    min=stred-.635; max=stred+.71;
    if(stred<0) { min-=.075; max-=.075; }
  } else if(!trasa.plaz && trasa.w<3) {
    min=-trasa.w*.5-o.pruh; max=trasa.w*.5-o.pruh;
  }

  sousedi.length=0;
  if(!p.leti && Math.abs(o.y-p.y)<1.76 && o.dalka<28) sousedi.push(p);
  okoli(prekazky.lide,o,sousedi);
  okoli(prekazky.ulice,o,sousedi);
  let nej=Infinity, kam=0, doKolize=d, zed=false;
  const vzorky=o.most ? 0 : o.dalka<36**2 ? 5 : 3;
  // Pokud je přímá cesta volná, nemusíme zkoušet žádnou okliku.
  for(const varianta of varianty) {
    const k=varianta*mojeStrana;
    const mimo=Math.max(0,min-k,k-max);
    let cena=.46*Math.abs(k)+.18*Math.abs(k-bok)+(varianta<0 ? .086 : 0)+mimo*8.2;
    if(cena>=nej) continue;
    let volno=d, stena=false;
    for(const q of sousedi) {
      if(q.pruvodce===o) continue;
      if(Math.abs(o.y-q.y)>1.85) continue;
      const ux=q.x-x,uz=q.z-z, dopredu=ux*dx+uz*dz, stranou=dx*uz-dz*ux;
      const r=sirka+(q===p ? .49 : q.r || (q.destnik ? .52 : .338));
      if(dopredu< -r) continue;
      // Zvolenou stranu držíme, dokud není bezpečné se vrátit.
      // Jinak by šlo i po minutí hráče přešlápnout přes jeho místo.
      if(Math.abs(dopredu)<r*1.21 && (stranou-k)*(stranou-bok)<0) cena+=65;
      if(dopredu<=0) continue;
      const v=q.tempo*q.rychlost || 0;
      const blizi=o.rychlost-v*(dx*q.dx+dz*q.dz || 0);
      if(blizi<.01 && dopredu>r) continue;
      const t=omez(dopredu/Math.max(.38,blizi),0,1.48);
      const u=dopredu-blizi*t;
      if(u>r || dopredu>d+1.65) continue;
      const bokem=stranou+v*t*(dx*q.dz-dz*q.dx || 0);
      const mezera=Math.hypot(u,bokem-k);
      if(mezera<r+.21) cena+=.34*(r+.21-mezera);
      if(mezera<r) {
        cena+=(1.1+24*(r-mezera))/(1+.38*t);
        const kde=Math.max(0,dopredu-r);
        if(kde<volno) {volno=kde; stena=!!q.pevny;}
      }
      // Zabrzdění je nutné i na bezpečné trase, pokud se chodec nestihne
      // dostatečně posunout do strany před jejím nejužším místem.
      if(t<.93 && Math.abs(bokem-bok)<r-t*.88 && k!==bok && dopredu>.25) {
        volno=Math.min(volno,Math.max(0,dopredu-r));
      }
    }
    if(cena>=nej) continue;
    for(let i=1;i<=vzorky;i++) {
      const a=i*d/vzorky,u=x+a*dx-k*dz,v=z+a*dz+k*dx,y=teren(u,v);
      if(!(y>.02) || Math.abs(y-o.y)>.54+.42*a || budova(u,v,y)>y+.14 || prekazky.kmen(u,v,y,.286)) {
        cena+=47-4*a;
        if(a-.54<volno) {volno=Math.max(0,a-.54); stena=true;}
        break;
      }
    }
    if(cena<nej) { nej=cena; kam=k; doKolize=volno; zed=stena; }
    if(nej<.015) break;
  }
  o.cilBok=kam;
  o.pruchod=doKolize<d ? Math.max(0,doKolize*1.42) : o.rychlost;
  o.zed=zed && o.pruchod<.37;
}

function gesto(o,p,dt) {
  const muze=o.typ==='cesta'||o.typ==='vylet'||o.typ==='rozhovor';
  const videt=o.dalka<6.2**2 && Math.abs(o.y-p.y)<2 && !p.leti;
  const x=p.x-o.x,z=p.z-o.z;
  const naOci=videt && o.dx*x+o.dz*z>-.23;
  const pohled=naOci ? omez(Math.atan2(o.dz*x-o.dx*z,o.dx*x+o.dz*z),-1,1) : 0;
  o.pohled+=(pohled-o.pohled)*Math.min(1,dt*6.2);
  if(muze && !o.venci && !o.prechazi && naOci && o.dalka<16 && !o.vita && o.barva>.61) {
    o.mavani=1.72;
    o.vita=true;
  }
  o.mavani=Math.max(0,o.mavani-dt);
  if(o.dalka>15**2) o.vita=false;
}

function chodec(o,p,dt,t,sousedi,prekazky,teren,budova,vlevo) {
  gesto(o,p,dt);
  if(!o.rychlost) return;
  if(o.plan<=t || o.dalka<12) {
    kudy(o,p,sousedi,prekazky,teren,budova,vlevo);
    o.plan=t+(.11+o.barva*.11)*(o.dalka>40**2 ? 1.8 : 1);
  }
  const posun=omez(o.cilBok-o.bok,-dt,dt);
  o.bok+=posun;
  const cil=Math.min(o.mez,o.pruchod)/o.rychlost;
  o.tempo=omez(cil,o.tempo-5.7*dt,o.tempo+3.46*dt);
  if(o.mez<=.03 || o.pruchod<=.01) o.tempo=0;
  if(o.zed && !o.prechazi) {
    o.zablokovan+=dt;
    if(o.zablokovan>1.18) {
      // Neprůchodná zeď není důvod zmizet. Obraťme směr ve stejném
      // místě a vraťme se po volné straně chodníku.
      const trasa=o.trasa, pul=trasa.delka+o.rychlost*(trasa.pauza || .74);
      o.zdrzeni-=(pul+o.tam*(trasa.delka-2*o.d))/o.rychlost;
      o.bok*=-1;
      o.cilBok*=-1;
      o.zablokovan=o.plan=0;
      o.zed=false;
    }
  } else o.zablokovan=0;
  const naklon=omez(posun/Math.max(.001,dt*o.rychlost),-.57,.57);
  o.uhyb+=(naklon-o.uhyb)*Math.min(1,dt*9.3);
}

// Cestovní čas zaručuje, že se při zabrzdění neotáčejí kola ani nekloužou
// nohy. Při novém výřezu mapy a po skoku v čase obnovíme původní rozvrh.
export function pohybUlice(data,teren,vyska,budova) {
  const vlevo=data.oblast?.vlevo, vozy=[], lide=[], sousedi=[], odstavene=[];
  function obrys(p) {
    const dx=p.ridi ? Math.sin(p.smer) : p.dx, dz=p.ridi ? -Math.cos(p.smer) : p.dz;
    const r=(p.sirkaVozu||p.vuz?.[1]||1.94)*.5;
    const d=(p.delkaVozu||p.vuz?.[0]||4.65)*.5-r*.65;
    for(let i=-2;i<=2;i++) vloz(prekazky.lide,{
      x:p.x+i*.5*d*dx, z:p.z+i*.5*d*dz, y:p.y,r:r+.07,pevny:true,
    });
  }
  const prekazky={lide:new Map(),ulice:vybaveniUlice(data,vyska),kmen:prekazkyMapy(data).naraz};
  let posledni=-Infinity, obdobi=1;
  function krok(t,p,pocasi) {
    const dt=t-posledni;
    posledni=t;
    if(dt<0 || dt>.55) obdobi++;
    else if(dt>0) {
      doprava(vozy,lide,p,dt,vlevo,pocasi?.voda||0,odstavene);
      prekazky.lide.clear();
      if(p.ridi) obrys(p);
      for(const a of odstavene) if(!a.prevzaty) obrys(a);
      for(const l of lide) vloz(prekazky.lide,l);
      for(const l of lide) {
        if(l.pruvodce) continue;
        chodec(l,p,dt,t,sousedi,prekazky,teren,budova,vlevo);
        l.zdrzeni+=dt*(1-l.tempo);
      }
      for(const o of vozy) o.zdrzeni+=dt*(1-o.tempo);
    }
    vozy.length=lide.length=odstavene.length=0;
  }
  function cas(o,t) {
    if(o.obdobi!==obdobi || t-o.posledni>1) {
      o.obdobi=obdobi;
      o.ceka=o.zdrzeni=o.bok=o.cilBok=o.uhyb=o.plan=o.zablokovan=0;
      o.mavani=o.pohled=o.rozhlizi=0;
      o.tempo=1;
      o.brzdeni=o.zed=o.vita=o.prechazi=o.odjel=o.veVoze=false;
      o.pruchod=o.rychlost;
      if(o.auto) pripravVuz(o);
    } else if(t>o.posledni+.55) {
      o.tempo=1;
      o.bok=o.cilBok=o.uhyb=0;
    }
    o.posledni=t;
    return t-o.zdrzeni;
  }
  function zarad(o) {
    if(o.stoji) { odstavene.push(o); return; }
    if(o.auto) {
      o.volne=o.jizda;
      o.jizda*=o.tempo;
      if(o.brzdeni) o.brzdi=1;
      vozy.push(o);
    } else {
      if(!o.pruvodce) o.krok*=o.tempo;
      lide.push(o);
    }
  }
  function prujezdPsa(x,z,y,pan) {
    if(prekazky.kmen(x,z,y,.232)) return false;
    sousedi.length=0;
    okoli(prekazky.lide,pan,sousedi);
    okoli(prekazky.ulice,pan,sousedi);
    for(const q of sousedi) {
      if(q.pruvodce===pan) continue;
      if(Math.abs(y-q.y)<1.12 && (q.x-x)**2+(q.z-z)**2<(.273+(q.r || .292))**2) return false;
    }
    return true;
  }
  return {krok,cas,zarad,prujezdPsa};
}
