// Společná část dvou záběrů. Body ve čtyřech vzdálenostech promítáme
// do druhé kamery. Užitečné jsou hlavně paprsky křížící se pod úhlem,
// u nichž je průsečík v přední polorovině obou fotoaparátů.
function spolecne(a,b) {
  const bx=Math.sin(b.smer),bz=-Math.cos(b.smer),mez=Math.cos(b.zaber*.49);
  let suma=0;
  for(let i=0;i<12;i++){
    const u=a.smer+((i+.5)/12-.5)*a.zaber,dx=Math.sin(u),dz=-Math.cos(u);
    for(const d of [7,14,24,39]){
      const x=a.x+dx*d-b.x,z=a.z+dz*d-b.z,r=Math.sqrt(x*x+z*z);
      if(r<3 || r>55 || b.zaber<6 && x*bx+z*bz<mez*r)continue;
      const sinus=Math.abs(dx*z-dz*x)/r;
      if(sinus<.10 || dx*x+dz*z<.34*r)continue;
      suma+=Math.min(1,(sinus-.09)*4)*Math.min(d/r,r/d)**.5;
    }
  }
  return suma/48;
}
export function prekryv(a,b){
  const d=Math.hypot(a.x-b.x,a.z-b.z);
  if(d<3.6 || d>55 || a.udaje.id===b.udaje.id)return 0;
  const soulad=spolecne(a,b)+spolecne(b,a);
  // U panoramat překryv pokrývá menší část celého obrázku.
  const koef=a.zaber>6 || b.zaber>6 ? 1.65 : 1;
  return Math.min(1,soulad*koef)*Math.min(1,d/6,24/d);
}

const vzd=k=>Math.hypot(k.x,k.z);
const poradi=(a,b)=>a.udaje.id<b.udaje.id?-1:a.udaje.id>b.udaje.id?1:0;
export function vyberKamery(kandidati,limit=7){
  const a=[...kandidati].sort((a,b)=>vzd(a)-vzd(b)||poradi(a,b));
  const vybrane=[], vahy=[], matice=[];
  for(let i=0;i<a.length;i++){
    const k=a[i];
    // Panoramata vidí obě strany ulice, z úzkého objektivu je ale
    // k dispozici víc pixelů na metr. Blízké snímky mají přednost.
    vahy[i]=(k.zaber>6?1.12:1)*44/(44+vzd(k))/(1+.035*k.odchylka);
    matice[i]=new Float64Array(a.length);
    for(let j=0;j<i;j++){
      const b=a[j];
      if(k.udaje.id===b.udaje.id || Math.hypot(k.x-b.x,k.z-b.z)<3.6 &&
         (k.zaber>6 || b.zaber>6 || Math.cos(k.smer-b.smer)>.78)){
        matice[i][j]=matice[j][i]=-1;
      }else{
        const stejna=k.udaje.sada===b.udaje.sada;
        matice[i][j]=matice[j][i]=prekryv(k,b)*(stejna?1.12:1);
      }
    }
  }
  // Volíme záběry včetně druhého pohledu na tentýž objekt. Pořadí
  // dokončení HTTP požadavků nemění výběr ani řešení rovnosti skóre.
  while(vybrane.length<limit){
    let nej=-1,skore=-1;
    for(let i=0;i<a.length;i++){
      if(vybrane.includes(i)||vybrane.some(j=>matice[i][j]<0))continue;
      let potvrzeno=0,potencial=0;
      for(let j=0;j<a.length;j++){
        const w=matice[i][j];
        if(!(w>0))continue;
        if(vybrane.includes(j))potvrzeno=Math.max(potvrzeno,w);
        else potencial=Math.max(potencial,w*Math.min(1,vahy[j]/vahy[i]));
      }
      const s=vahy[i]*(1+1.6*potvrzeno+.75*potencial);
      if(s>skore){nej=i;skore=s}
    }
    if(nej<0)break;
    vybrane.push(nej);
  }
  return vybrane.map(i=>a[i]);
}

// Zorné pole ukončíme na první zdi. Před ní zaznamenáme i buňky
// zeleně a volného prostoru, kde se mohou protínat paprsky k porostu.
function pokryti(k,zdi){
  const cil=new Map(), n=Math.ceil(16*k.zaber);
  for(let i=0;i<n;i++){
    const u=k.smer+((i+.5)/n-.5)*k.zaber,dx=Math.sin(u),dz=-Math.cos(u);
    let stena,d=56,sklon;
    for(const s of zdi){
      if(k.x<s.x0 || k.x>s.x1 || k.z<s.z0 || k.z>s.z1)continue;
      const det=dx*s.dz-dz*s.dx;
      if(Math.abs(det)<.01)continue;
      const x=s.x-k.x,z=s.z-k.z;
      const t=(x*s.dz-z*s.dx)/det,m=(x*dz-z*dx)/det;
      if(t<1||t>=d||m<0||m>1)continue;
      d=t;stena=s;sklon=Math.abs(det)/s.l;
    }
    if(stena && d>4 && sklon>.32)cil.set(stena,(cil.get(stena)||0)+sklon*20/(12+d));
    for(let t=7;t<d-1;t+=8){
      const x=Math.round((k.x+dx*t)/8),z=Math.round((k.z+dz*t)/8);
      if(Math.abs(x)<17&&Math.abs(z)<17)cil.set(x*256+z,.34);
    }
  }
  return cil;
}

export function doplnKamery(zaklad,kandidati,domy,pocet){
  const zdi=[];
  for(const {p} of domy){
    if(!p?.some(([x,z])=>Math.abs(x)<195&&Math.abs(z)<195))continue;
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[u,v]=p[(i+1)%p.length],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
      if(l>.35)zdi.push({x,z,dx,dz,l,x0:Math.min(x,u)-56,x1:Math.max(x,u)+56,z0:Math.min(z,v)-56,z1:Math.max(z,v)+56});
    }
  }
  const obsazeno=new Map(),vybrane=[...zaklad],vysledek=[];
  const pridej=a=>{for(const t of a.keys())obsazeno.set(t,(obsazeno.get(t)||0)+1)};
  for(const k of vybrane)pridej(pokryti(k,zdi));
  const zasoba=vyberKamery(kandidati.filter(a=>vzd(a)<158),48).map(k=>[k,pokryti(k,zdi)]);
  while(vysledek.length<pocet){
    let vit,nej=0;
    for(const [k,a] of zasoba){
      if(vybrane.some(b=>k.udaje.id===b.udaje.id || Math.hypot(k.x-b.x,k.z-b.z)<3.6 &&
         (k.zaber>6 || b.zaber>6 || Math.cos(k.smer-b.smer)>.78)))continue;
      let suma=0;
      for(const [t,h] of a){
        const n=obsazeno.get(t)||0;
        suma+=h*(!n?1:n===1?2.3:n===2?1.5:.22);
      }
      const prekryti=Math.max(0,...vybrane.map(b=>prekryv(k,b)));
      const s=suma*(.54+prekryti)/(55+vzd(k))/(1+.04*k.odchylka);
      if(s>nej){nej=s;vit=[k,a]}
    }
    if(!vit)break;
    vybrane.push(vit[0]);vysledek.push(vit[0]);pridej(vit[1]);
  }
  return vysledek;
}
