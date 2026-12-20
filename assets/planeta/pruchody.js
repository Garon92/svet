import { vBudove, omez } from './prostor.js?v=0ecac1f9';
import { zed } from './ucel.js?v=0ecac1f9';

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
    for(const bod of [t.p[0],t.p.at(-1)]){
      const k=klic(bod);
      if(!konce.has(k) || t.most) konce.set(k,t);
    }
  }
  const veze=[];
  let pocet=0;
  for(const cesta of tunely){
    const p=cesta.p,[x,z]=p[0],[u,v]=p.at(-1);
    const zacatek=konce.get(klic(p[0])),konec=konce.get(klic(p.at(-1)));
    if(!zacatek || !konec || zacatek===konec || cesta.zakaz || cesta.bezPesich) continue;
    const delka=Math.hypot(u-x,v-z);
    if(delka<2.1 || delka>32 || p.length>14) continue;
    const dx=(u-x)/delka,dz=(v-z)/delka, nx=-dz,nz=dx;
    if(p.some(([a,b])=>Math.abs((a-x)*nx+(b-z)*nz)>.49))continue;
    const povrch=[0,.25,.5,.75,1].map(t=>teren(x+(u-x)*t,z+(v-z)*t));
    const max=Math.max(...povrch),min=Math.min(...povrch);
    if(min<.1 || max-min>delka*.34+.5) continue;
    const cx=(x+u)/2,cz=(z+v)/2;
    const most=zacatek.most||konec.most;
    let sirka=0;
    for(const d of domy){
      if(cx<d.x0 || cx>d.x1 || cz<d.z0 || cz>d.z1 || d.podchod || d.diry?.length ||
        d.p.length>36 || d.p.length<3 || d.y-max<3.45 || !vBudove(d,cx,cz))continue;
      const uvnitr=(t,k=0)=>vBudove(d,x+t*dx+k*nx,z+t*dz+k*nz);
      if(uvnitr(-1.25) || uvnitr(delka+1.25) || !uvnitr(1) || !uvnitr(delka-1))continue;
      const brana=most || [zed.vez,zed.hradba,zed.oblouk].includes(d.zed);
      const vyska=omez(delka*(brana?.66:.31),brana?4.7:2.86,brana?8.2:4.7);
      const vrchol=Math.min(d.y-.55,max+vyska);
      let r=Math.min(brana?3.3:2.25,cesta.w*(brana?.84:.58), (vrchol-max-1.6)*1.12);
      // Úzká nebo šikmá stavba nesmí přijít ani o jednu podpěru.
      const mista=[.22,.5,.78].map(t=>t*delka);
      while(r>=.83 && mista.some(t=>!uvnitr(t,-r-.5) || !uvnitr(t,r+.5))) r-=.15;
      if(r<.83) continue;
      const oblouk=Math.min(vrchol-max-2.14,r*(brana?1:.52));
      d.pruchod={x,z,nx,nz,r,pata:d.min,oblouk};
      d.min=vrchol;
      d.podchod=true;
      if(most && d.vyska>=16 && d.y-max>delka*1.35){
        d.zed=zed.vez;
        veze.push(d);
      }
      sirka=Math.max(sirka,2*r);
      pocet++;
    }
    if(!sirka || trasy.length>=6500 || body+p.length>46000) continue;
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
