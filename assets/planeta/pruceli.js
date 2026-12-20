// Velká průčelí sdílejí jediný materiál s jednoduchou vzdálenou sítí.
// Okna vybraných stěn mají skutečné ostění. Souřadnice v metrech podél
// fasády se počítají od prvního rohu, kladná hloubka míří směrem do ulice.
import { omez } from './prostor.js?v=ef895bd4';
import { typ, rozvrh, krajOkna, stredOkna } from './ctvrt.js?v=ef895bd4';
import { zed } from './ucel.js?v=ef895bd4';

// Místní index jen pro volbu hlavního vchodu. Dříve šlo vždy o prvních
// několik desítek cest z dlaždice bez ohledu na vzdálenost domu.
export function ulice(cesty) {
  const pole=new Map();
  const index=(x,z)=>x*256+z;
  for (const r of cesty) {
    if (!(r.len>.1)) continue;
    const x0=Math.floor((Math.min(r.x,r.x+r.dx)-32)/48), x1=Math.floor((Math.max(r.x,r.x+r.dx)+32)/48);
    const z0=Math.floor((Math.min(r.z,r.z+r.dz)-32)/48), z1=Math.floor((Math.max(r.z,r.z+r.dz)+32)/48);
    for (let i=x0;i<=x1;i++) for (let j=z0;j<=z1;j++) {
      const k=index(i,j);
      if (!pole.has(k)) pole.set(k,[]);
      pole.get(k).push(r);
    }
  }
  return (x,z,nx,nz)=>{
    const cast=pole.get(index(Math.floor(x/48),Math.floor(z/48)));
    let nej=1600, odstup=Infinity;
    if (cast) for (const r of cast) {
      const f=omez(((x-r.x)*r.dx+(z-r.z)*r.dz)/(r.len*r.len),0,1);
      const dx=r.x+f*r.dx-x, dz=r.z+f*r.dz-z;
      const dopredu=dx*nx+dz*nz;
      if (dopredu<=0) continue;
      const bokem=dx*nz-dz*nx;
      const cena=dopredu*dopredu+2.6*bokem*bokem+(r.w<3 ? 17 : 0);
      if (cena<nej) { nej=cena; odstup=dopredu-r.w*.5; }
    }
    return {nej,odstup};
  };
}

// Párová okna mají společnou osu mezi pokoji. Obě úrovně podrobnosti
// dostanou shodné členění včetně polohy dveří a vystouplých parapetů.
function poleOken(d,L,modul,foto) {
  const pole=rozvrh(L,modul,foto && d.pruceli.osy);
  if(foto || d.pruceli?.roztec || d.styl<=.57 || pole.n%2 || pole.n<4 || pole.n>10 || pole.m<2.1) return pole;
  if (d.arch===typ.mestsky || d.arch===typ.palac || d.arch===typ.vila || d.arch===typ.radovy || d.arch===typ.bungalov) {
    pole.osy=Array.from({length:pole.n},(_,j)=>(j+(j%2 ? .372 : .628))*pole.m);
  }
  return pole;
}

// Jeden směr vchodů pro celou řadu. Vybíráme jej podle přístupových
// cest i přes hranice vykreslovaných dílů, jednotlivým dveřím pořád
// může bránit terén, pozorování plné stěny nebo sousední stavba.
const pristupy=new WeakMap();
function smerRady(rada,okoli) {
  if(!okoli?.uCesty) return 0;
  if(pristupy.has(rada)) return pristupy.get(rada);
  const {x,z,sx,sz,polovina,roztec,delka}=rada;
  function pristup(strana) {
    let cena=0;
    const n=Math.min(delka,4+delka%2);
    for(let i=0;i<n;i++) {
      const t=(i-(n-1)*.5)*roztec;
      for (let r=1;r<22;r+=2) {
        const d=(r+polovina)*strana;
        if(okoli.uCesty(x+t*sx+sz*d,z+t*sz-sx*d,1.94)) {
          cena+=r<4 ? 56-r : 22-r;
          break;
        }
      }
    }
    return cena;
  }
  const smer=pristup(1)>=pristup(-1) ? 1 : -1;
  pristupy.set(rada,smer);
  return smer;
}

export function celoDomu(d, zaklad, zFotky, smer, cesta, teren, okoli) {
  const p=d.p;
  let celo=null, minimum=Infinity;
  if (d.kamen || d.sklenik || d.podchod || d.y-d.min<2.6) return;
  if (d.zed && !d.zvoniceVez && ![zed.lod,zed.oblouk,zed.svetlik].includes(d.zed)) return;
  const pristup=d.rada && smerRady(d.rada,okoli);
  for (let i=0;i<p.length;i++) {
    if(d.pruceli?.plne?.includes(i)) continue;
    if(d.spoje?.includes(i)) continue;
    if(d.zvoniceVez && i!==1) continue;
    const [x,z]=p[i], [a,b]=p[(i+1)%p.length];
    const delka=Math.hypot(a-x,b-z);
    if (delka<2.9) continue;
    const ux=(a-x)/delka, uz=(b-z)/delka;
    if(d.rada && Math.abs(ux*d.rada.sx+uz*d.rada.sz)<.78) continue;
    const nx=uz*smer, nz=-ux*smer;
    const foto=d.pruceli?.hrana===i;
    const osazeni=foto ? zFotky : zaklad;
    const osy=poleOken(d,delka,osazeni.modul,foto);
    const sloupec=Math.floor(osy.n*(d.arch===typ.radovy || d.arch===typ.vila ? .25 : .5));
    const s=stredOkna(osy,sloupec);
    if (s<.91 || delka-s<.91) continue;
    const x0=x+ux*s, z0=z+uz*s;
    const zem=teren(x0,z0);
    if (d.y-zem<2.47) continue;
    let {nej,odstup}=cesta(x0,z0,nx,nz);
    // Střed blízké komunikace může patřit do sousedního čtverce.
    if (odstup>12 && okoli?.uCesty) for (const t of [2.4,5.7,9.3]) {
      if (!okoli.uCesty(x0+nx*t,z0+nz*t,.54)) continue;
      nej=t*t; odstup=Math.max(.35,t-2.7); break;
    }
    const odvraceny=pristup && (nx*d.rada.sz-nz*d.rada.sx)*pristup<0;
    // Směr celé řady má přednost před cestou, která zrovna spadla do
    // stejného vykreslovacího dílu. Konkrétní průčelí ze snímku vyhrává.
    const vaha=nej-Math.min(delka,24)*1.8-(foto ? 3600 : 0)+(odvraceny ? 1680 : 0);
    if (vaha>=minimum) continue;
    if (okoli?.strecha?.(x0+nx*.65,z0+nz*.65)>zem+.41) continue;
    if (Math.abs(teren(x0+ux,z0+uz)-teren(x0-ux,z0-uz))>.51) continue;
    minimum=vaha;
    celo={i,x,z,nx,nz,ux,uz,x0,z0,zem,s,sloupec,osy,odstup,delka,osazeni};
  }
  return celo;
}

// Přední stěna, základní geometrie a UV. U po sobě jdoucích modulů
// zůstává jediná souvislá plocha, každé ostění přidá jen vlastní čtyři boky.
export function stena(d, i, hrana, osazeni, c, bod, rozpocet, cast) {
  const {y,styl}=d;
  const p=cast?.p || d.p, min=cast?.min ?? d.min;
  const dvur=cast?.dvur;
  const [x,z]=p[i], [a,b]=p[(i+1)%p.length];
  const delka=Math.hypot(a-x,b-z);
  const {arch,posun,patra,krok,sirka,vyska}=osazeni;
  const osy=hrana?.osy || (cast?.hlavni ? poleOken(d,delka,osazeni.modul,d.pruceli?.hrana===i) :
    rozvrh(delka,osazeni.modul,!dvur && d.pruceli?.hrana===i && d.pruceli.osy));
  const n=osy.n;
  // U obsahuje typ a obchodní přízemí. V přenáší parametry skel a podlaží.
  const obchod=cast?.obchod ?? !!d.prodejna;
  const u0=512*(2*arch+Number(obchod))+(Math.floor((d.stylSekce??styl)*137)+i*17)%193;
  const v0=patra-(y-min)/krok;
  const vstup=hrana?.sloupec;
  const ux=(a-x)/delka, uz=(b-z)/delka;
  const skryte=cast?.teren && n<=80 ? new Uint8Array(n) : null;
  if(skryte) {
    const mez=obchod ? .19 : omez((.96-vyska)*.56+.165,.27,.46);
    const zem=y-krok*(patra-mez);
    for(let j=0;j<n;j++) {
      const t=stredOkna(osy,j);
      if(cast.teren(x+ux*t,z+uz*t)>zem) skryte[j]=1;
    }
  }
  const zavreno=j=>j===vstup || !!skryte?.[j];
  const hloubka=arch===typ.sklo ? .066 : arch===typ.mestsky || arch===typ.cihla ? .185 : .118;
  function vrchol(t,h,u,v,jas,hl=0) {
    const souX=hl ? x+ux*t-hrana.nx*hl : x+ux*t;
    const souZ=hl ? z+uz*t-hrana.nz*hl : z+uz*t;
    bod(souX,h,souZ,c,u0+u,posun+v,dvur ? jas*.76 : jas);
  }
  const uroven=v=>y+(v-patra)*krok;
  function pas(l,r,u,v,dole,nahore,hl=0,hotovo=false) {
    if (nahore<=dole+.00001 || r-l<.00001) return;
    // Stejný příznak vyhradí modul přízemí zárubni i zemnímu náspu.
    // Sloučíme sousední pole beze změny v jediném pruhu stěny.
    if (!hotovo && dole<1 && (vstup!=null || skryte)) {
      let zavrit=zavreno(Math.floor(u));
      for (let j=Math.floor(u)+1;j<v;j++) {
        const dalsi=zavreno(j);
        if (dalsi===zavrit) continue;
        const t=l+(r-l)*(j-u)/(v-u), posun=zavrit ? 32768 : 0;
        pas(l,t,u+posun,j+posun,dole,nahore,hl,true);
        l=t; u=j; zavrit=dalsi;
      }
      if(zavrit) { u+=32768; v+=32768; }
    }
    const lo=uroven(dole), hi=uroven(nahore);
    const j0=.69+.31*omez((lo-min)/(y-min),0,1), j1=.69+.31*omez((hi-min)/(y-min),0,1);
    vrchol(l,lo,u,dole,j0,hl); vrchol(l,hi,u,nahore,j1,hl); vrchol(r,hi,v,nahore,j1,hl);
    vrchol(r,hi,v,nahore,j1,hl); vrchol(r,lo,v,dole,j0,hl); vrchol(l,lo,u,dole,j0,hl);
  }
  function souvisle(dole,nahore) {
    if (!osy.osy) { pas(0,delka,0,n,dole,nahore); return; }
    for (let j=0;j<n;j++) {
      const l=krajOkna(osy,j), s=stredOkna(osy,j), r=krajOkna(osy,j+1);
      pas(l,s,j,j+.5,dole,nahore); pas(s,r,j+.5,j+1,dole,nahore);
    }
  }
  if (!hrana || !rozpocet || !rozpocet.osteni || d.hospodarska || arch===typ.chram ||
      n>22 || delka<3 || patra>48 || v0>.2) {
    souvisle(v0,patra);
    return;
  }
  const pocet=Math.min(patra,6,Math.floor(rozpocet.osteni/n));
  if (!pocet) { souvisle(v0,patra); return; }
  rozpocet.osteni-=pocet*n;
  function bok(l,r,v,w,jas) {
    const a=uroven(v), b=uroven(w);
    const j=jas*.48;
    function bodZdi(s,h,hl,k) {
      bod(x+ux*s-hrana.nx*hl,h,z+uz*s-hrana.nz*hl,c,-1,0,k);
    }
    bodZdi(l,a,0,jas); bodZdi(r,b,0,jas); bodZdi(l,a,hloubka,j);
    bodZdi(l,a,hloubka,j); bodZdi(r,b,0,jas); bodZdi(r,b,hloubka,j);
  }
  let posledni=v0;
  for (let j=0;j<pocet;j++) {
    const vyloha=j===0 && obchod;
    const pul=vyloha ? .409 : sirka*.5;
    const spodek=j+(vyloha ? .105 : arch===typ.hala ? .59 : (.96-vyska)*.56);
    const vrsek=spodek+(vyloha ? .685 : vyska);
    if (spodek<=posledni || vrsek>=j+.99) continue;
    souvisle(posledni,spodek);
    posledni=vrsek;
    let kraj=0, puvod=0;
    for (let k=0;k<n;k++) {
      const s=stredOkna(osy,k);
      const l=s-(s-krajOkna(osy,k))*2*pul, r=s+(krajOkna(osy,k+1)-s)*2*pul;
      const u=k+.5-pul, v=k+.5+pul;
      pas(kraj,l,puvod,u,spodek,vrsek);
      if (j===0 && zavreno(k)) {
        pas(l,r,u,v,spodek,vrsek);
        kraj=r; puvod=v;
        continue;
      }
      if (osy.osy) {
        pas(l,s,u,k+.5,spodek,vrsek,hloubka); pas(s,r,k+.5,v,spodek,vrsek,hloubka);
      } else pas(l,r,u,v,spodek,vrsek,hloubka);
      bok(l,l,spodek,vrsek,.72); bok(r,r,spodek,vrsek,.72);
      bok(l,r,spodek,spodek,1.05); bok(l,r,vrsek,vrsek,.53);
      kraj=r; puvod=v;
    }
    pas(kraj,delka,puvod,n,spodek,vrsek);
  }
  souvisle(posledni,patra);
}
