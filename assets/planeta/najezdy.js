// Krátký most na hrubém výškopisu může mít oba náspy ve stejné
// výšce jako silnici pod ním. Opravu rozprostřeme před vyrovnáním profilů
// před výpočtem kolejových loží, aby jedna výška platila i mimo vozovku.

export const prujezd = t=>.63+(t.prujezdnaVyska || (t.koleje?5.9:t.trida==='path'?2.45:4.65));

function nabeh(f) {
  return f<=0?0:f>=1?1:f*f*(3-2*f);
}

export function najezdy(data,navazani,h,zem) {
  if(!navazani.length)return;
  const {roads,size:n,step,heights,cover,pasBrehu,meta}=data,stred=(n-1)/2;
  const mapa=new Map(),od=Math.floor;
  const presne=meta?.dmr5g || meta?.laser || meta?.usgs3dep;
  // Výhradně skutečné pokračování horní cesty s odpovídajícím směrem.
  // Konce na hraně dlaždice bez příjezdu a odbočky na schody vynecháme.
  for(const a of navazani) {
    if(a.t.podtrida==='steps')continue;
    const k=od(a.x/80)*65536+od(a.z/80);
    if(!mapa.has(k))mapa.set(k,[]);
    mapa.get(k).push(a);
  }
  let nahoru,dolu,pocet=0;
  function otisk(x,z,dx,dz,sirka,vyska,nabehM,spoj,podjezd,odstup=32) {
    const r=sirka*.5+3,svah=Math.min(odstup,r+11.5);
    const roh=(v,d,s)=>v+Math.min(-d*spoj,d*nabehM)-Math.abs(s)*svah;
    const xmin=Math.max(0,od(stred+roh(x,dx,dz)/step)),xmax=Math.min(n-1,-od(-stred+roh(-x,-dx,dz)/step));
    const zmin=Math.max(0,od(stred+roh(z,dz,dx)/step)),zmax=Math.min(n-1,-od(-stred+roh(-z,-dz,dx)/step));
    for(let i=xmin;i<=xmax;i++)for(let j=zmin;j<=zmax;j++){
      const k=i+j*n;
      if(heights[k]<=0 || cover?.[k]===80 || cover?.[k]===101 || pasBrehu?.p[k])continue;
      const a=(i-stred)*step-x,b=(j-stred)*step-z,s=a*dx+b*dz,w=Math.abs(a*dz-b*dx);
      if(w>svah || s>nabehM || s<-spoj)continue;
      const v=nabeh(1-(w-r)/(svah-r))*nabeh(1-s/(s<0?-spoj:nabehM));
      const pole=podjezd?dolu:nahoru;
      pole[k]=Math.max(pole[k],v*vyska);
    }
  }
  for(const t of roads) {
    if(t.most || t.tunel || t.podtrida==='steps')continue;
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1],[u,v]=t.p[i],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
      if(l<.25)continue;
      const x1=od(Math.max(x,u)/80)+1,z1=od(Math.max(z,v)/80)+1;
      for(let m=od(Math.min(x,u)/80)-1;m<=x1;m++)for(let j=od(Math.min(z,v)/80)-1;j<=z1;j++){
        const konce=mapa.get(m*65536+j);
        if(!konce)continue;
        for(const a of konce) {
          if(t===a.cil.t || (t.vrstva??0)>(a.t.vrstva??1))continue;
          const det=dx*a.dz-dz*a.dx;
          if(Math.abs(det)<.5*l)continue;
          const s=((a.z-z)*dx-(a.x-x)*dz)/det, f=((a.x-x)*a.dz-(a.z-z)*a.dx)/det;
          if(s<Math.max(7,(t.w||3)*.65+3) || s>Math.min(79,a.d-3) || f<0 || f>=1)continue;
          const px=x+dx*f,pz=z+dz*f;
          if(!zem(px,pz))continue;
          const pod=h(px,pz), nad=h(a.x,a.z), rozdil=pod+prujezd(t)-nad;
          const chybi=rozdil-s*(a.t.trida==='path'?.047:.039);
          if(chybi<.32 || rozdil>prujezd(t)+2.8)continue;
          // U přesnějšího DTM mají přednost naměřené náspy a zářezy.
          // Poblíž břehu nesnížíme cestu do vody ani neohýbáme hladinu.
          const sniz=presne?0:Math.min(t.koleje?.95:1.75,chybi*.39,Math.max(0,pod-.75));
          const zvedni=Math.min(presne?.7:a.t.trida==='path'?2.3:3.7,chybi-sniz+.37);
          if(!nahoru){nahoru=new Float32Array(n*n);dolu=new Float32Array(n*n);}
          const c=a.cil;
          otisk(a.x,a.z,-c.dx,-c.dz,a.t.w,zvedni,Math.max(34,zvedni*23),Math.min(s-3,24),false);
          if(sniz>.08){
            const delka=Math.max(36,sniz*(t.koleje?92:33));
            otisk(px,pz,dx/l,dz/l,Math.min(t.w||3,s*.56),sniz,delka,delka,true,Math.max(11,s));
          }
          pocet++;
        }
      }
    }
  }
  if(!nahoru)return;
  for(let k=0;k<heights.length;k++) {
    if(!(nahoru[k]||dolu[k]) || data.hloubky?.[k]>0)continue;
    if([1,-1,n,-n,1-n,n-1].some(d=>heights[k+d]<=0 || cover?.[k+d]===80))continue;
    heights[k]+=Math.max(Math.min(.27,heights[k])-heights[k],nahoru[k]-dolu[k]);
  }
  if(meta)meta.najezdy=pocet;
}
