// Dopravní značení a snížené obrubníky jsou odhad podle skutečného
// styku cest. Zatáčka nebo dva úseky téže silnice nestačí.
export function prechod(usek, sousedi, konec) {
  const {x,z,dx,dz,len,w,trida,most}=usek;
  if(most || w<5 || w>11 || len<15 || !sousedi ||
     ['trunk','motorway','track','service','path','rail','transit'].includes(trida)) return;
  const [a,b]=konec ? [x+dx,z+dz] : [x,z];
  let nej=0;
  for(const s of sousedi) {
    if(s===usek || s.w<4 || s.w>14 || s.most || !(s.len>.05)) continue;
    const t=Math.max(0,Math.min(1,((a-s.x)*s.dx+(b-s.z)*s.dz)/s.len**2));
    if((a-s.x-s.dx*t)**2+(b-s.z-s.dz*t)**2>.72**2) continue;
    const sinus=Math.abs(s.dx*dz-s.dz*dx)/(len*s.len);
    if(sinus>.81) nej=Math.max(nej,s.w/(2*sinus));
  }
  if(!nej || nej+5>=len*.57) return;
  return konec ? len-nej-3.1 : nej+3.1;
}

// Stejně se obrubník sníží u vjezdu na dvůr, pul je polovina jeho šířky.
export function obruba(x, t, vrch, pul=1.51) {
  if(vrch<.058) return vrch;
  const s=Math.min(1,Math.max(0,(Math.abs(x-t)-pul)/1.24));
  return .058+(vrch-.058)*s*s*(3-2*s);
}
