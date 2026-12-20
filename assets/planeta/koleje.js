// Jediná niveleta pro dvojici kolejnic. Původní uzly mapy a členění
// do úseků kvůli provozu, mostům a navigaci zůstávají beze změny.
export function vyskaLoze(p,t) {
  const x=Math.min(p.length-1,Math.max(0,t*(p.length-1)));
  const i=Math.min(p.length-2,Math.floor(x));
  return p[i]+(x-i)*(p[i+1]-p[i]);
}

export function kolejiste(cesta,teren,bod,barva,detail) {
  const {x,z,dx,dz,i,trasa,len,delka,posun}=cesta;
  const profil=trasa.loze?.[i];
  if(!profil) return false;
  const [a,b]=trasa.p[i-1],[u,v]=trasa.p[i];
  const delkaUseku=Math.hypot(u-a,v-b), krok=delkaUseku/(profil.length-1);
  const sx=dx/len,sz=dz/len;
  const y=t=>vyskaLoze(profil,(posun+t)/delkaUseku);
  const sterk=barva(0x736b62),prahy=barva(0x9b8b7b),ocel=barva(0xc4c5c6),rez=barva(0x72594d);
  function pas(od,do_,l,r,h,g,c,jas=1) {
    function vrchol(t,strana,v) {
      const px=x+sx*t+sz*strana,pz=z+sz*t-sx*strana;
      const vy=v==null?Math.min(y(t)-.05,teren(px,pz)-.055):y(t)+v;
      bod(px,vy,pz,c,-1,0,jas);
    }
    vrchol(od,l,h);vrchol(do_,l,h);vrchol(do_,r,g);
    vrchol(od,l,h);vrchol(do_,r,g);vrchol(od,r,g);
  }
  for(let j=Math.floor(posun/krok);j<profil.length-1;j++){
    const od=Math.max(0,j*krok-posun),do_=Math.min(len,(j+1)*krok-posun);
    if(od>=len) break;
    if(do_-od<.0001) continue;
    const s=od-.042,e=do_+.042;
    pas(s,e,-1.34,1.34,.049,.049,sterk);
    pas(s,e,-2,-1.34,null,.049,sterk,.81);
    pas(s,e,1.34,2,.049,null,sterk,.81);
    for(const k of [-.75,.75]) {
      pas(s,e,k-.051,k+.051,.235,.235,ocel);
      if(detail) {
        pas(s,e,k-.044,k-.044,.045,.235,rez,.77);
        pas(s,e,k+.044,k+.044,.235,.045,rez,.77);
      }
    }
  }
  if(detail) for(let d=Math.ceil(delka/.66)*.66-delka;d<len-1e-6;d+=.66) {
    pas(d-.106,d+.106,-1.23,1.23,.089,.089,prahy);
  }
  return true;
}
