import { vBudove, omez } from './prostor.js?v=52053080';
import { celeSpojky, presBlok, vodorovny, druheKridlo } from './pesi-spojky.js?v=52053080';
import { zed } from './ucel.js?v=52053080';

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
  let pocet=0;
  const primo=tunely.filter(t=>t.primo);
  for(const cesta of [...primo,...celeSpojky(tunely.filter(t=>!t.primo),konce,klic),...presBlok(domy,trasy)]){
    const p=cesta.p,[x,z]=p[0],[u,v]=p.at(-1);
    const zacatek=konce.get(klic(p[0])),konec=konce.get(klic(p.at(-1)));
    if(!cesta.prurez && !cesta.primo && (!zacatek || !konec || zacatek===konec || cesta.zakaz || cesta.bezPesich)) continue;
    const delka=Math.hypot(u-x,v-z);
    if(delka<2.1 || delka>32 || p.length>14 || !(cesta.w>0)) continue;
    const dx=(u-x)/delka,dz=(v-z)/delka, nx=-dz,nz=dx;
    if(p.some(([a,b])=>Math.abs((a-x)*nx+(b-z)*nz)>.49))continue;
    const povrch=[0,.25,.5,.75,1].map(t=>teren(x+(u-x)*t,z+(v-z)*t));
    const max=Math.max(...povrch),min=Math.min(...povrch);
    if(min<.1 || max-min>delka*.34+.5) continue;
    const cx=(x+u)/2,cz=(z+v)/2;
    const most=!cesta.prurez && (zacatek?.most || konec?.most);
    let sirka=0;
    const sousedi=[];
    for(const d of cesta.prurez ? [cesta.prurez] : domy){
      if(cx<d.x0-1 || cx>d.x1+1 || cz<d.z0-1 || cz>d.z1+1 || d.podchod && d.pruchod?.oblouk!==0 || d.diry?.length ||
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
      const vrchol=Math.min(d.y-.55,max+vyska);
      let r=Math.min(brana?3.3:2.25,cesta.w*(brana?.84:.58), (vrchol-max-1.6)*1.12);
      // Úzká nebo šikmá stavba nesmí přijít ani o jednu podpěru.
      const mista=[.22,.5,.78].map(t=>t*delka);
      const volna=(t,k)=>uvnitr(t,k) || rovny && sousedi.some(s=>s.d!==d && vodorovny(s.d) && s.uvnitr(t,k));
      if(rovny) r=Math.max(r,1.14);
      while(r>=.83 && mista.some(t=>!volna(t,-r-.5) || !volna(t,r+.5))) r-=.15;
      if(r<.83 || druheKridlo(d.p,x,z,dx,dz,delka,r)) continue;
      const oblouk=rovny ? 0 : Math.min(vrchol-max-2.14,r*(brana?1:.52));
      const otvor={x,z,nx,nz,r,pata:d.pruchod?.pata??d.min,oblouk};
      if(cesta.prurez)otvor.odhad=true;
      if(cesta.primo)otvor.primo=true;
      if(d.pruchod){
        // Dvě sousední přímé spojky dovolíme pouze u průchozího přízemí
        // se společnou výškou podhledu. Odmítneme překryv i opačný duplikát.
        const prvni=d.pruchod;
        if(!rovny || Math.abs(d.min-vrchol)>.69 || (prvni.dalsi?.length||0)>=5) continue;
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
    if(cesta.prurez || !sirka || trasy.length>=6500 || body+p.length>46000) continue;
    trasy.push({...cesta,w:Math.min(cesta.w,sirka-.22),pruchod:true});
    body+=p.length;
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
