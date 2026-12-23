// Mapa někdy kreslí menší stavbu přes větší: muzeum uvnitř půdorysu divadla nebo věž
// na podnoži obchodního domu. Stěny pak leží ve stejné rovině a dvě průčelí se prolínají.
// Nižší dům se celý schová ve vyšším, z vyššího zůstane jen část nad střechou.
import { meze, uvnitr } from './prostor.js?v=9bdad19e';
import { jeSin } from './ucel.js?v=9bdad19e';

const BUNKA=64, TOLERANCE=.45;
const klic=(i,j)=>i*8192+j;
const obsah=p=>{ let s=0; for(let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[i][0]*p[j][1]; return Math.abs(s/2); };
const jiny=d=>d.kamen || d.schody || d.spoje || d.stadion || d.zidka || d.sklenik || d.hrad;
const uKraje=(p,x,z)=>p.some(([c,d],k)=>{
  const [e,f]=p[(k+1)%p.length], dx=e-c, dz=f-d;
  const t=Math.max(0,Math.min(1,((x-c)*dx+(z-d)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-c-t*dx,z-d-t*dz)<TOLERANCE;
});

// Leží celý půdorys v jiném? Dvůr větší stavby se nepočítá.
export function uvnitrStavby(a,b) {
  let hloubka=0;
  for(let i=0;i<a.p.length;i++) {
    const [x,z]=a.p[i], [u,w]=a.p[(i+1)%a.p.length];
    for(const t of Math.hypot(u-x,w-z)>6 ? [0,.25,.5,.75] : [0,.5]) {
      const X=x+(u-x)*t, Z=z+(w-z)*t;
      if(!uvnitr(b.p,X,Z) && !uKraje(b.p,X,Z)) return false;
    }
  }
  // Body z obvodu nestačí, dům může stát ve dvoře nebo přes něj.
  for(let i=1;i<6;i++) for(let j=1;j<6;j++) {
    const X=a.x0+(a.x1-a.x0)*i/6, Z=a.z0+(a.z1-a.z0)*j/6;
    if(!uvnitr(a.p,X,Z) || (a.diry || []).some(q=>uvnitr(q,X,Z))) continue;
    if(!uvnitr(b.p,X,Z) || (b.diry || []).some(q=>uvnitr(q,X,Z))) return false;
    hloubka++;
  }
  return hloubka>0;
}

// Vrací domy, které zůstanou vidět. U vyšší stavby posune patu zdí na střechu nižší.
export function srovnejPrekryvy(domy) {
  const sit=new Map(), plochy=new Map();
  for(const d of domy) {
    if(d.podchod || jiny(d) || d.p.length<3) continue;
    const m2=obsah(d.p);
    if(m2<60) continue;
    plochy.set(d,m2);
    for(let i=Math.floor(d.x0/BUNKA);i<=Math.floor(d.x1/BUNKA);i++) for(let j=Math.floor(d.z0/BUNKA);j<=Math.floor(d.z1/BUNKA);j++) {
      const k=klic(i,j);
      if(sit.has(k)) sit.get(k).push(d); else sit.set(k,[d]);
    }
  }
  const pryc=new Set();
  for(const a of domy) {
    if(jiny(a) || a.p.length<3) continue;
    const m2=plochy.get(a) ?? obsah(a.p), x=(a.x0+a.x1)/2, z=(a.z0+a.z1)/2;
    if(m2<4) continue;
    let nejvyssi;
    for(const b of sit.get(klic(Math.floor(x/BUNKA),Math.floor(z/BUNKA))) || []) {
      if(b===a || pryc.has(b) || a.x0<b.x0-TOLERANCE || a.x1>b.x1+TOLERANCE || a.z0<b.z0-TOLERANCE || a.z1>b.z1+TOLERANCE) continue;
      const vetsi=plochy.get(b);
      if(vetsi<m2 || nejvyssi && nejvyssi.y>=b.y || !uvnitrStavby(a,b)) continue;
      nejvyssi=b;
    }
    if(!nejvyssi) continue;
    const b=nejvyssi, stejny=plochy.get(b)<1.06*m2;
    if(a.y+(a.hreben || 0)<=b.y+(b.hreben || 0)*.45+.3 || stejny && a.y<=b.y+1) pryc.add(a);
    else if(!a.podchod && !stejny && a.y>b.y+1.2 && b.y-.35>a.min+2 && (a.zed==null || jeSin(a.zed)) && (b.zed==null || jeSin(b.zed))) {
      const puvodni=a.vyska;
      a.min=b.y-.35;
      a.vyska=Math.max(.8,a.y-a.min);
      if(a.patra) a.patra=Math.max(1,Math.round(a.patra*a.vyska/Math.max(a.vyska,puvodni)));
      a.podchod=true;
      a.naStrese=true;
    }
  }
  return pryc.size ? domy.filter(d=>!pryc.has(d)) : domy;
}
