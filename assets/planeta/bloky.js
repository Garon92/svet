// Souvislá zástavba. Domy, které se dotýkají stěnami, tvoří jeden celek.
// Uzavřený blok činžáků je široký a hustě zastavěný, panelový pás úzký.
// Rozdíl je vidět na půdorysech kdekoli na světě, i bez údaje o stáří.
import { meze, uvnitr } from './prostor.js?v=0e2abc97';
import { plocha } from './zastavba.js?v=0e2abc97';

const BUNKA=48, index=(x,z)=>x*4096+z;

// Nejmenší obdélník kolem celku. Natočení po 7,5° stačí, jde o šířku na metry.
function rozmery(domy) {
  let sirka=Infinity, delka=0;
  for (let k=0;k<12;k++) {
    const c=Math.cos(k*Math.PI/24), s=Math.sin(k*Math.PI/24);
    let a=Infinity, b=-Infinity, e=Infinity, f=-Infinity;
    for (const o of domy) for (const [x,z] of o.b.p) {
      const u=x*c+z*s, v=z*c-x*s;
      if (u<a) a=u; if (u>b) b=u; if (v<e) e=v; if (v>f) f=v;
    }
    const kratsi=Math.min(b-a,f-e);
    if (kratsi<sirka) { sirka=kratsi; delka=Math.max(b-a,f-e); }
  }
  return {sirka,delka};
}

export function oznacBloky(buildings) {
  const pole=new Map(), domy=[];
  for (const b of buildings) {
    if (b.p.length<3 || b.spodek || b.min_height || b.kamen || b.greenhouse || b.rodic || b.rodicTyp) continue;
    const m2=plocha(b.p);
    if (m2<22) continue;
    const m=meze(b.p), o={b,m,m2,id:domy.length,dotyk:0,obvod:0};
    domy.push(o);
    for (let i=Math.floor(m.x0/BUNKA);i<=Math.floor(m.x1/BUNKA);i++) for (let j=Math.floor(m.z0/BUNKA);j<=Math.floor(m.z1/BUNKA);j++) {
      const k=index(i,j);
      if (pole.has(k)) pole.get(k).push(o); else pole.set(k,[o]);
    }
  }
  const predek=domy.map((_,i)=>i);
  const koren=i=>{ while (predek[i]!==i) i=predek[i]=predek[predek[i]]; return i; };
  for (const o of domy) {
    const p=o.b.p;
    let s=0;
    for (let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
    const smer=s>0 ? 1 : -1;
    for (let i=0,j=p.length-1;i<p.length;j=i++) {
      const [x,z]=p[j], dx=p[i][0]-x, dz=p[i][1]-z, l=Math.hypot(dx,dz);
      o.obvod+=l;
      if (l<1) continue;
      let spolecne=0;
      const nx=.45*smer*dz/l, nz=-.45*smer*dx/l, body=l>9 ? [.2,.5,.8] : [.5];
      for (const t of body) {
        const u=x+dx*t+nx, v=z+dz*t+nz;
        const q=pole.get(index(Math.floor(u/BUNKA),Math.floor(v/BUNKA)))?.find(q=>q!==o &&
          u>=q.m.x0 && u<=q.m.x1 && v>=q.m.z0 && v<=q.m.z1 && uvnitr(q.b.p,u,v));
        if (!q) continue;
        if (q.m2>=45) spolecne++;
        if (l<2.2) continue;
        o.dotyk+=l/body.length;
        // Kůlna u zdi dva domy nespojí, garáž mezi vilami z nich blok neudělá.
        if (Math.min(o.m2,q.m2)>=45) predek[koren(o.id)]=koren(q.id);
      }
      // Podle společných zdí se řídí směr hřebene (krov.js).
      if (2*spolecne>=body.length) (o.b.spolecne??=[]).push(j);
    }
  }
  const celky=new Map();
  for (const o of domy) {
    const k=koren(o.id);
    if (celky.has(k)) celky.get(k).push(o); else celky.set(k,[o]);
  }
  for (const c of celky.values()) {
    const n=c.filter(o=>o.m2>=45).length;
    const r=n>=3 ? rozmery(c) : null;
    const zaplneni=r ? c.reduce((a,o)=>a+o.m2,0)/Math.max(1,r.sirka*r.delka) : 0;
    const celek=r && {n,...r,zaplneni,blok:n>=4 && r.sirka>=28 && zaplneni>=.36,rada:r.sirka<24};
    // Spojené domy mívají stejnou střechu. O jejím tvaru rozhodne místo toho nejzápadnějšího.
    const kraj=c.length>1 ? c.reduce((a,o)=>o.m.x0<a.m.x0 ? o : a).m : null;
    for (const o of c) {
      if (kraj) o.b.mistoRady=[kraj.x0,kraj.z0];
      o.b.dotyk=o.obvod ? Math.min(1,o.dotyk/o.obvod) : 0;
      if (celek) o.b.celek=celek;
    }
  }
}
