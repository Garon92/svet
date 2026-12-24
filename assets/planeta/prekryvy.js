// Mapa někdy kreslí menší stavbu přes větší: muzeum uvnitř půdorysu divadla nebo věž
// na podnoži obchodního domu. Stěny pak leží ve stejné rovině a dvě průčelí se prolínají.
// Nižší dům se celý schová ve vyšším, z vyššího zůstane jen část nad střechou.
import { meze, uvnitr } from './prostor.js?v=49441c89';
import { jeSin } from './ucel.js?v=49441c89';

const BUNKA=64, TOLERANCE=.45, SLUPKA=.8, SLEPA=1.4;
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

// Průměrná šířka dílu v metrech. Dlouhý úzký pruh ji má malou i s velkým půdorysem.
function sirkaDilu(d) {
  let m2=0, obvod=0;
  for(const p of [d.p,...(d.diry || [])]) {
    m2+=p===d.p ? obsah(p) : -obsah(p);
    for(let i=0,j=p.length-1;i<p.length;j=i++) obvod+=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);
  }
  return {sirka:2*m2/(obvod || 1),obvod};
}

// Když mapa od budovy odečte její části, zbude kolem nich slupka silná pár decimetrů. Jako zeď
// od země by zakryla skutečné průčelí. Vrací výšku střech za ní, pokud za ní dům opravdu je.
export function zaSlupkou(a,{sirka,obvod},kandidati) {
  const vysky=[];
  let kryto=0;
  for(const p of [a.p,...(a.diry || [])]) for(let i=0;i<p.length;i++) {
    const [x,z]=p[i], [u,w]=p[(i+1)%p.length], l=Math.hypot(u-x,w-z);
    if(l<1) continue;
    const n=Math.max(1,Math.min(16,Math.round(l/4))), nx=(w-z)/l*(sirka+.5), nz=(x-u)/l*(sirka+.5);
    for(let j=0;j<n;j++) {
      // Rozhoduje vyšší ze stran. Na druhé bývá ulice nebo nízký soused.
      let strecha=-Infinity;
      for(const q of [-1,1]) {
        const X=x+(u-x)*(j+.5)/n+q*nx, Z=z+(w-z)*(j+.5)/n+q*nz;
        for(const b of kandidati(X,Z)) if(b!==a && b.y>strecha && uvnitr(b.p,X,Z) && !(b.diry || []).some(d=>uvnitr(d,X,Z))) strecha=b.y;
      }
      if(strecha===-Infinity) continue;
      kryto+=l/n;
      vysky.push(strecha);
    }
  }
  if(kryto<.6*obvod) return;
  return vysky.sort((a,b)=>a-b)[Math.floor(vysky.length/4)];
}

// Část nad cizí střechou: zdi začínají až na ní.
function zvedni(a,pata) {
  const puvodni=a.vyska;
  a.min=pata;
  a.vyska=Math.max(.8,a.y-pata);
  if(a.patra) a.patra=Math.max(1,Math.round(a.patra*a.vyska/Math.max(a.vyska,puvodni)));
  a.podchod=true;
  a.naStrese=true;
}

// Vrací domy, které zůstanou vidět. U vyšší stavby posune patu zdí na střechu nižší.
export function srovnejPrekryvy(domy) {
  const sit=new Map(), plochy=new Map(), slupky=new Map();
  for(const d of domy) {
    if(d.pristresek || jiny(d) || d.p.length<3) continue;
    const m2=obsah(d.p), s=sirkaDilu(d);
    if(s.obvod>8 && s.sirka<(d.zed==null ? SLUPKA : SLEPA)) { slupky.set(d,s); continue; }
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
    if(m2<4 || slupky.has(a)) continue;
    let nejvyssi;
    for(const b of sit.get(klic(Math.floor(x/BUNKA),Math.floor(z/BUNKA))) || []) {
      if(b===a || b.podchod || pryc.has(b) || a.x0<b.x0-TOLERANCE || a.x1>b.x1+TOLERANCE || a.z0<b.z0-TOLERANCE || a.z1>b.z1+TOLERANCE) continue;
      const vetsi=plochy.get(b);
      if(vetsi<m2 || nejvyssi && nejvyssi.y>=b.y || !uvnitrStavby(a,b)) continue;
      nejvyssi=b;
    }
    if(!nejvyssi) continue;
    const b=nejvyssi, stejny=plochy.get(b)<1.06*m2;
    if(a.y+(a.hreben || 0)<=b.y+(b.hreben || 0)*.45+.3 || stejny && a.y<=b.y+1) pryc.add(a);
    else if(!a.podchod && !stejny && a.y>b.y+1.2 && b.y-.35>a.min+2 && (a.zed==null || jeSin(a.zed)) && (b.zed==null || jeSin(b.zed))) {
      zvedni(a,b.y-.35);
    }
  }
  for(const [a,s] of slupky) {
    const strecha=zaSlupkou(a,s,(x,z)=>(sit.get(klic(Math.floor(x/BUNKA),Math.floor(z/BUNKA))) || []).filter(b=>!pryc.has(b) && b.min<a.min+2));
    if(strecha==null) continue;
    if(a.y<=strecha+1.2) pryc.add(a);
    else if(strecha-.35>a.min+2) zvedni(a,strecha-.35);
  }
  return pryc.size ? domy.filter(d=>!pryc.has(d)) : domy;
}
