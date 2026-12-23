// Zastávka, nástupiště, čerpací stanice nebo krytý trh jsou v mapě jen střecha bez stěn.
// Stojí na sloupcích a dá se pod ní projít. Polohu sloupků mapa nezná, je to odhad.
import { uvnitr, omez } from './prostor.js?v=9bdad19e';

const druhy=new Set(['roof','canopy','carport','shelter']);
export const jePristresek=b=>druhy.has(b.typ) && !(b.spodek>0) && !b.min_height && !b.kamen && !b.hrad && !b.zidka && !b.prstenec && !(b.levels>1);

// Výšku mapa většinou nezná, dlaždice pak uvádí pět metrů. Nízký altán má na výšku
// člověka, zastřešení nádraží podle měření z družice.
export function vyskaPristresku(m2,rastr=0) {
  if(m2>2400) return omez(rastr,5.6,15);
  return m2<34 ? 2.65 : m2<120 ? 3.15 : m2<450 ? 4.35 : 5.4;
}
export const tloustka=m2=>m2<34 ? .15 : m2<450 ? .34 : .7;

// Obdélník podél nejdelší strany.
function ramec(p) {
  let nej=0, ux=1, uz=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const dx=p[i][0]-p[j][0], dz=p[i][1]-p[j][1], l=Math.hypot(dx,dz);
    if(l>nej) { nej=l; ux=dx/l; uz=dz/l; }
  }
  let a=Infinity, b=-Infinity, c=Infinity, d=-Infinity;
  for(const [x,z] of p) {
    const u=x*ux+z*uz, v=z*ux-x*uz;
    a=Math.min(a,u); b=Math.max(b,u); c=Math.min(c,v); d=Math.max(d,v);
  }
  const napric=b-a<d-c;
  return napric ? {ux:-uz,uz:ux,a:c,b:d,c:-b,d:-a} : {ux,uz,a,b,c,d};
}

export function sloupkyPristresku(p,diry,m2) {
  const {ux,uz,a,b,c,d}=ramec(p), l=b-a, w=d-c, r=m2<34 ? .055 : m2<450 ? .11 : .2, okraj=Math.min(.45,.16*w)+r;
  const bod=(u,v)=>({x:u*ux-v*uz,z:u*uz+v*ux,r}), body=[];
  const stoji=q=>uvnitr(p,q.x,q.z) && !(diry || []).some(k=>uvnitr(k,q.x,q.z));
  // Úzká střecha nástupiště má jednu řadu sloupů uprostřed.
  if(w<9 && l>22 && l>3.2*w) {
    const n=Math.max(2,Math.round((l-4)/8)+1);
    for(let i=0;i<n;i++) body.push(bod(a+2+(l-4)*i/(n-1),(c+d)/2));
  } else {
    const krok=m2<450 ? 5.6 : 9.5, n=Math.max(2,Math.ceil((l-2*okraj)/krok)+1), k=Math.max(2,Math.ceil((w-2*okraj)/krok)+1);
    if(n*k<=170) for(let i=0;i<n;i++) for(let j=0;j<k;j++) {
      // Menší střechu nesou jen sloupky po obvodu.
      if(m2<450 && i && i<n-1 && j && j<k-1) continue;
      body.push(bod(a+okraj+(l-2*okraj)*i/(n-1),c+okraj+(w-2*okraj)*j/(k-1)));
    }
  }
  const vysledek=body.filter(stoji);
  if(vysledek.length>=Math.min(3,body.length)) return vysledek;
  // U půdorysu do L nebo do kruhu se sloupky drží jeho rohů.
  const sx=p.reduce((s,q)=>s+q[0],0)/p.length, sz=p.reduce((s,q)=>s+q[1],0)/p.length, po=Math.max(1,Math.floor(p.length/12));
  return p.filter((_,i)=>i%po===0).map(([x,z])=>{ const m=Math.hypot(sx-x,sz-z) || 1; return {x:x+(sx-x)/m*okraj,z:z+(sz-z)/m*okraj,r}; }).filter(stoji);
}

// Ze stěn zůstane jen hrana střechy.
export function postavPristresek(d,m2,teren,drevo,los) {
  const t=Math.min(tloustka(m2),.3*d.vyska);
  if(d.vyska-t<1.9) return;
  d.pristresek=true;
  d.podchod=true;
  d.min=d.y-t;
  d.omitka??=drevo ? 0x7a5a3e : [0xe6e7e6,0xcfd3d5,0x8d959a,0x5d666b][Math.floor(los*4)];
  d.sloupky=sloupkyPristresku(d.p,d.diry,m2).map(q=>({...q,y:teren(q.x,q.z)-.25,barva:drevo ? 0x6b4c33 : los<.6 ? 0x8b9296 : 0x4e565b})).filter(q=>d.min-q.y<30);
}

export function vykresliSloupky(d,bod,barva) {
  for(const {x,y,z,r,barva:c} of d.sloupky) {
    const rohy=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]], odstin=barva(c);
    for(let i=0;i<4;i++) {
      const [a,b]=rohy[i], [e,f]=rohy[(i+1)%4], jas=i%2 ? .92 : .74;
      for(const [u,v,w] of [[a,y,b],[a,d.min,b],[e,d.min,f],[e,d.min,f],[e,y,f],[a,y,b]]) bod(u,v,w,odstin,-1,0,jas);
    }
  }
}
