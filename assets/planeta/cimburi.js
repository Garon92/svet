// Zubatá zídka na hradbách a hradních věžích. Je to jen výtvarný doplněk: poloha zdi
// je z mapy, počet a velikost zubů odhad. Na pohyb po střeše nemá vliv.
const zidka=.5, zub=1.22, tloustka=.42, vystup=.07, roztec=1.95;

export function cimburi(d,smer,bod,c,detail) {
  const {p,y}=d;
  let zbyva=detail ? 300 : 160;
  for(let i=0;i<p.length && zbyva>0;i++) {
    if(d.spoje?.includes(i) || d.svy?.includes(i)) continue;
    const [x,z]=p[i], [xx,zz]=p[(i+1)%p.length], L=Math.hypot(xx-x,zz-z);
    if(L<.5) continue;
    const ux=(xx-x)/L, uz=(zz-z)/L, nx=uz*smer, nz=-ux*smer;
    const b=(t,v,r,jas)=>bod(x+ux*t+nx*r,y+v,z+uz*t+nz*r,c,-1,0,jas);
    // Čtyřúhelník mezi dvěma svislými nebo vodorovnými hranami
    const deska=(a,e,jas)=>{ for(const [t,v,r] of [a[0],a[1],e[0],e[0],a[1],e[1]]) b(t,v,r,jas); };
    const kvadr=(od,k,dole,nahore,boky)=>{
      const V=vystup, D=vystup-tloustka;
      deska([[od,dole,V],[od,nahore,V]],[[k,dole,V],[k,nahore,V]],1);
      if(!detail) return;
      deska([[k,dole,D],[k,nahore,D]],[[od,dole,D],[od,nahore,D]],.86);
      deska([[od,nahore,V],[od,nahore,D]],[[k,nahore,V],[k,nahore,D]],1.08);
      if(boky) for(const t of [od,k]) deska([[t,dole,V],[t,nahore,V]],[[t,dole,D],[t,nahore,D]],.72);
    };
    kvadr(0,L,-.02,zidka,false);
    // Na krátké hraně oblé věže stojí jeden zub uprostřed.
    const n=Math.min(zbyva,Math.max(1,Math.round(L/roztec))), m=L/n, w=Math.min(.31*m,.68);
    if(L>=.9) for(let j=0;j<n;j++) kvadr((j+.5)*m-w,(j+.5)*m+w,zidka,zub,true);
    zbyva-=n;
  }
}
