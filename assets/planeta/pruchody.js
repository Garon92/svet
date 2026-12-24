import { vBudove, omez } from './prostor.js?v=27da7ac0';
import { celeSpojky, presBlok, vodorovny, druheKridlo } from './pesi-spojky.js?v=27da7ac0';
import { otvorKridla } from './rez-pruchodu.js?v=27da7ac0';
import { chodby } from './chodby.js?v=27da7ac0';
import { zed } from './ucel.js?v=27da7ac0';

// Fotografie dovoluje zpřesnit rozměr už doloženého průchodu, nikdy
// sama neotevře průchozí díru ve zdi. Osa zůstává na mapové trase.
function portal(d,x,z,u,v,nx,nz){
  for(const s of d.fotosteny||[]){
    if(!s.prvky?.length)continue;
    const [a,b]=d.p[s.hrana],[c,e]=d.p[(s.hrana+1)%d.p.length];
    const L=Math.hypot(c-a,e-b),kolmo=Math.abs((c-a)*nx+(e-b)*nz)/L;
    if(kolmo<.85)continue;
    for(const o of s.prvky){
      if(o.typ!=='prujezd' || o.jistota<.54)continue;
      const X=a+(c-a)*o.x/L,Z=b+(e-b)*o.x/L;
      const od=Math.abs((X-x)*nx+(Z-z)*nz);
      if(od<.5 && Math.min(Math.hypot(X-x,Z-z),Math.hypot(X-u,Z-v))<1.6)
        return {r:o.sirka*.5*kolmo-od,vyska:o.vyska};
    }
  }
}

// Okna začínají až nad průjezdem. Zámku na skále, do kterého vede most v úrovni patra,
// by z nich nezbylo žádné (Červená Lhota). Cesta tam proto skončí u zdi.
const tesne=(d,vrchol)=>!!d.hrad && d.y-vrchol<2.6;

// Domy po čtvercích. Vrací ty, které do obdélníku zasahují, a pár sousedních navíc. Drží
// původní pořadí, záleží na něm, který dům průchod dostane dřív.
export function vObdelniku(domy,bunka=64){
  const bunky=new Map(),kde=v=>Math.floor(v/bunka);
  domy.forEach((d,k)=>{
    for(let i=kde(d.x0);i<=kde(d.x1);i++)for(let j=kde(d.z0);j<=kde(d.z1);j++){
      const id=i*65536+j;
      if(!bunky.has(id))bunky.set(id,[]);
      bunky.get(id).push(k);
    }
  });
  return (x0,z0,x1,z1)=>{
    const nalez=new Set();
    for(let i=kde(x0);i<=kde(x1);i++)for(let j=kde(z0);j<=kde(z1);j++)for(const k of bunky.get(i*65536+j)||[])nalez.add(k);
    return [...nalez].sort((a,b)=>a-b).map(k=>domy[k]);
  };
}

// Ve vektorových dlaždicích má krátká pěší spojka v podloubí stejnou
// značku jako podzemní tunel. Vyžadujeme oba portály u stěny téže stavby,
// pokračování na povrchu, téměř přímou osu a dostatek místa pro pilíře.
export function pruchody(domy,trasy,tunely,teren){
  const klic=([x,z])=>Math.round(x*10)*65536+Math.round(z*10);
  const konce=new Map();
  let body=0;
  for(const t of trasy){
    body+=t.p.length;
    if(t.zakaz || t.bezPesich || !['path','minor','service'].includes(t.trida)) continue;
    for(const bod of t.p){
      const k=klic(bod);
      if(!konce.has(k) || t.most) konce.set(k,t);
    }
  }
  const veze=[];
  // Jednotlivé vektorové vrstvy se zaokrouhlují na jiné mřížce.
  // Povolíme rozdíl do 90 cm pouze u konců z druhé mapy.
  if(tunely.some(t=>t.vt)){
    const index=new Map(),id=(x,z)=>Math.floor(x)*4096+Math.floor(z);
    for(const cesta of trasy)for(const bod of cesta.p){
      const k=id(...bod);
      if(konce.has(klic(bod)))index.set(k,bod);
    }
    for(const t of tunely)if(t.vt)for(const i of [0,t.p.length-1]){
      const [x,z]=t.p[i];
      let nej=.91;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const q=index.get(id(x+a,z+b));
        if(!q)continue;
        const d=Math.hypot(q[0]-x,q[1]-z);
        if(d<nej){nej=d;t.p[i]=q;}
      }
    }
  }
  let pocet=0;
  const primo=tunely.filter(t=>t.primo), polozene=new Set(), kolem=vObdelniku(domy);
  for(const cesta of [...primo,...celeSpojky(tunely.filter(t=>!t.primo),konce,klic),...presBlok(domy,trasy)]){
    if(!cesta.p?.length)continue;
    const p=cesta.p,[x,z]=p[0],[u,v]=p.at(-1);
    const zacatek=konce.get(klic(p[0])),konec=konce.get(klic(p.at(-1)));
    if(!cesta.prurez && !cesta.primo && (!zacatek || !konec || zacatek===konec || cesta.zakaz || cesta.bezPesich)) continue;
    const delka=Math.hypot(u-x,v-z);
    if(!cesta.primo && cesta.trida==='service' && (delka>23 || zacatek?.most || konec?.most))continue;
    if(delka<(cesta.primo?1.32:2.1) || delka>(cesta.primo?104:32) || p.length>24 || !(cesta.w>0) ||
       cesta.zakaz || cesta.bezPesich) continue;
    const dx=(u-x)/delka,dz=(v-z)/delka, nx=-dz,nz=dx;
    const chyba=Math.max(...p.map(([a,b])=>Math.abs((a-x)*nx+(b-z)*nz)));
    if(chyba>(cesta.primo?Math.min(1.23,cesta.w*.49):.49))continue;
    const povrch=[0,.25,.5,.75,1].map(t=>teren(x+(u-x)*t,z+(v-z)*t));
    const max=Math.max(...povrch),min=Math.min(...povrch);
    if(min<.1 || max-min>delka*.34+.5) continue;
    const cx=(x+u)/2,cz=(z+v)/2;
    const most=!cesta.prurez && (zacatek?.most || konec?.most);
    let sirka=0;
    const sousedi=[];
    for(const d of cesta.prurez ? [cesta.prurez] : kolem(cx-1,cz-1,cx+1,cz+1)){
      if(delka>32 || chyba>.49 || d.zidka || cx<d.x0-1 || cx>d.x1+1 || cz<d.z0-1 || cz>d.z1+1 || d.podchod && d.pruchod?.oblouk!==0 || d.diry?.length ||
        d.p.length>120 || d.p.length<3 || d.y-max<3.45) continue;
      const uvnitr=(t,k=0)=>vBudove(d,x+t*dx+k*nx,z+t*dz+k*nz);
      const odstup=vodorovny(d) ? Math.min(1.95,delka*.29) : 1;
      const stena=k=>!uvnitr(-1.55,k) && !uvnitr(delka+1.55,k) &&
        uvnitr(odstup,k) && uvnitr(delka-odstup,k) && uvnitr(delka*.5,k);
      if(stena(0)) sousedi.push({d,uvnitr});
      else if(vodorovny(d) && (stena(.96) || stena(-.96))) sousedi.push({d,uvnitr});
    }
    for(const {d,uvnitr} of sousedi){
      const brana=most || [zed.vez,zed.hradba,zed.oblouk].includes(d.zed);
      const rovny=!brana && vodorovny(d);
      const vyska=rovny ? omez(d.vyska/(d.patra || Math.max(1,Math.round(d.vyska/3.1))),2.7,3.8) :
        omez(delka*(brana?.66:.31),brana?4.7:2.86,brana?8.2:4.7);
      const foto=rovny && portal(d,x,z,u,v,nx,nz);
      const vrchol=Math.min(d.y-.55,max+(foto?omez(foto.vyska,2.7,4.4):vyska));
      if(tesne(d,vrchol)) continue;
      let r=Math.min(brana?3.3:2.25,cesta.w*(brana?.84:.58), (vrchol-max-1.6)*1.12);
      if(foto)r=omez(foto.r,r*.82,Math.min(2.65,r*1.35));
      // Úzká nebo šikmá stavba nesmí přijít ani o jednu podpěru.
      const mista=[.22,.5,.78].map(t=>t*delka);
      const volna=(t,k)=>uvnitr(t,k) || rovny && sousedi.some(s=>s.d!==d && vodorovny(s.d) && s.uvnitr(t,k));
      if(rovny) r=Math.max(r,1.14);
      while(r>=.83 && mista.some(t=>!volna(t,-r-.5) || !volna(t,r+.5))) r-=.15;
      if(r<.83 || druheKridlo(d.p,x,z,dx,dz,delka,r)) continue;
      const oblouk=rovny ? 0 : Math.min(vrchol-max-2.14,r*(brana?1:.52));
      const otvor={x,z,nx,nz,r,pata:d.pruchod?.pata??d.min,oblouk,od:0,doK:delka};
      if(cesta.prurez)otvor.odhad=true;
      if(cesta.primo)otvor.primo=true;
      if(d.pruchod){
        // Dvě sousední přímé spojky dovolíme pouze u průchozího přízemí
        // se společnou výškou podhledu. Odmítneme překryv i opačný duplikát.
        const prvni=d.pruchod;
        if(!rovny || prvni.s0!=null || Math.abs(d.min-vrchol)>.69 || (prvni.dalsi?.length||0)>=5) continue;
        if([prvni,...(prvni.dalsi||[])].some(a=>Math.abs(a.nx*nx+a.nz*nz)<.986 ||
          [[x,z],[u,v],[cx,cz]].some(([m,n])=>Math.abs((m-a.x)*a.nx+(n-a.z)*a.nz)<a.r+r+.82)))continue;
        (prvni.dalsi??=[]).push(otvor);
      }else d.pruchod=otvor;
      d.min=Math.max(d.min,vrchol);
      d.podchod=true;
      if(most && d.vyska>=16 && d.y-max>delka*1.35){
        d.zed=zed.vez;
        veze.push(d);
      }
      sirka=Math.max(sirka,2*r);
      pocet++;
    }
    // Druhý průchod páruje každou zeď zvlášť. Hodí se i pro domy
    // se dvorem, které by nekonečný řez rozpůlil přes několik křídel.
    if(!cesta.prurez && !most)for(const d of kolem(Math.min(x,u)-.3,Math.min(z,v)-.3,Math.max(x,u)+.3,Math.max(z,v)+.3)){
      if(Math.min(x,u)>d.x1+.3 || Math.max(x,u)<d.x0-.3 || Math.min(z,v)>d.z1+.3 || Math.max(z,v)<d.z0-.3 ||
         d.podchod && !d.pruchod || d.zidka || d.y-max<3.19 || d.zed && !(cesta.primo && [zed.svetlik,zed.terminal,zed.parkovani,zed.sal,zed.galerie].includes(d.zed)) || d.stadion || d.sklenik || d.clanek ||
         !cesta.primo && !d.diry?.length && !vodorovny(d))continue;
      const patro=d.vyska/(d.patra || Math.max(1,Math.round(d.vyska/3.1)));
      const vrchol=Math.min(d.y-.55,max+omez(patro,cesta.trida==='service'?3.16:2.71,3.8));
      if(tesne(d,vrchol)) continue;
      const o=otvorKridla(d,cesta,x,z,dx,dz,delka,Math.min(cesta.w*.59,(vrchol-max-1.6)*1.23),vrchol);
      if(!o)continue;
      if(d.pruchod)(d.pruchod.dalsi??=[]).push(o);
      else d.pruchod=o;
      d.min=Math.max(d.min,vrchol);
      d.podchod=true;
      sirka=Math.max(sirka,2*o.r);
      pocet++;
    }
    if(cesta.prurez || !sirka || trasy.length>=6500 || body+p.length>46000) continue;
    trasy.push({...cesta,w:Math.min(cesta.w,sirka-.22),pruchod:true});
    polozene.add(cesta);
    body+=p.length;
  }
  // Co neotevřel rovný řez, zkusíme jako lomenou nebo rozvětvenou chodbu.
  for(const [cesta,sirka] of chodby(domy,primo,teren)) {
    pocet++;
    if(polozene.has(cesta) || trasy.length>=6500 || body+cesta.p.length>46000) continue;
    trasy.push({...cesta,w:Math.min(cesta.w,sirka-.22),pruchod:true});
    body+=cesta.p.length;
  }
  // Zvlášť zakreslené pilíře a zvýšený pás nad průjezdem jsou
  // další části téže mostecké věže. Její boky nejsou prodejny.
  for(const vez of veze){
    for(const d of domy){
      if(d.zed || d.pruchod || d.diry?.length || d.x0<vez.x0-1.3 || d.x1>vez.x1+1.3 ||
         d.z0<vez.z0-1.3 || d.z1>vez.z1+1.3) continue;
      if(d.podchod ? Math.abs(d.min-vez.y)>1.1 : d.y>vez.min+1.1) continue;
      if(!vBudove(vez,(d.x0+d.x1)/2,(d.z0+d.z1)/2)) continue;
      d.zed=zed.kamen;
      d.clanek=true;
      delete d.prodejna;
    }
  }
  return pocet;
}

// Pro orientaci po přistání nabízíme pouze skutečně otevřené portály.
// Jediná spojka mezi dotýkajícími se domy má společnou značku.
export function cilePruchodu(domy,teren,strecha){
  const cile=[];
  for(const d of domy){
    if(d.podloubi){
      const a=d.podloubi,t=(a.od+a.doK)*.5;
      const x=a.x+a.ux*t+a.nx*a.osa,z=a.z+a.uz*t+a.nz*a.osa;
      if(strecha(x,z,teren(x,z))<=teren(x,z))
        cile.push({typ:'pruchod',x,z,dx:a.ux,dz:a.uz,odhad:!a.primo});
    }
    if(!d.pruchod)continue;
    for(const o of [d.pruchod,...(d.pruchod.dalsi||[])]){
      const {x,z,nx,nz,od,doK}=o;
      if(!(doK>od))continue;
      const blizsi=o.usti ? o.usti==='od' : Math.hypot(x+nz*od,z-nx*od)<Math.hypot(x+nz*doK,z-nx*doK);
      const smer=blizsi?1:-1,dx=nz*smer,dz=-nx*smer,t=blizsi?od:doK;
      const u=x+t*nz,v=z-t*nx;
      if(cile.some(a=>(a.x-u)**2+(a.z-v)**2<3.6))continue;
      let volno=true;
      for(let i=0;i<doK-od && volno;i+=.75){
        const m=u+dx*i,n=v+dz*i,y=teren(m,n);
        if(y<=0 || strecha(m,n,y)>y+.15)volno=false;
      }
      if(volno)cile.push({typ:'pruchod',x:u+dx*.38,z:v+dz*.38,odhad:!o.primo,dx,dz});
    }
  }
  return cile;
}
