// Po prvním přizpůsobení terénu zkontrolujeme i skutečný řez vozovkou.
// Na svahu může každý kraj ležet v jiném trojúhelníku. Místo přepisování
// celého pásu kopce přerozdělíme zbylý rozdíl jen mezi dotčené vrcholy.
import { omez } from './prostor.js?v=bfd31c0c';

export function pricneRezy(data,cil,rezerva) {
  const {size:n,step,heights:h,cover,hloubky,roads}=data,c=(n-1)/2;
  const meze=new Float32Array(h.length);
  const a=new Int32Array(9),b=new Float64Array(9);
  // Jeden řádek popisuje rozdíl dvou barycentrických interpolací.
  // Každý vrchol může vstoupit z obou stran, sečteme proto jeho váhy.
  function bod(x,z,w,j) {
    const u=c+x/step,v=c+z/step,i=Math.floor(u),k=Math.floor(v);
    if(i<0 || k<0 || i>=n-1 || k>=n-1) return false;
    const id=i+k*n,px=u-i,pz=v-k,prvni=px+pz<1;
    a[j]=prvni?id:id+n+1; a[j+1]=id+1; a[j+2]=id+n;
    b[j]=w*Math.abs(1-px-pz); b[j+1]=w*(prvni?px:1-pz); b[j+2]=w*(prvni?pz:1-px);
    return true;
  }
  const uzly=[],vahy=[],radky=[],mirky=[];
  function rovnice(n,pesky,sila,pricny) {
    for(let i=0;i<n;i++) {
      if(!b[i]) continue;
      for(let j=i+1;j<n;j++)if(a[i]===a[j]) {b[i]+=b[j];b[j]=0;}
    }
    let norma=0;
    for(let i=0;i<n;i++)norma+=b[i]*b[i];
    if(norma<(pricny?.001:.025))return;
    for(let i=0;i<n;i++) {
      if(Math.abs(b[i])<1e-5) continue;
      const k=a[i];
      uzly.push(k); vahy.push(b[i]);
      meze[k]=Math.max(meze[k],pesky?5.8:11.2);
    }
    radky.push(uzly.length);mirky.push(sila/(norma+(pricny?.011:.075)));
  }
  function rez(x,z,dx,dz,r,pesky,sila){
    if(!bod(x+r*dz,z-r*dx,1,0) || !bod(x-r*dz,z+r*dx,-1,3)) return;
    let rozdil=0;
    for(let i=0;i<6;i++) {
      const k=a[i];
      if(!(h[k]>0) || cover[k]===80 || hloubky?.[k]>0 || rezerva[k]) return;
      rozdil+=cil[k]*b[i];
    }
    if(Math.abs(rozdil)<r*(pesky?.056:.026)) return;
    rovnice(6,pesky,sila*Math.min(1,.14+Math.abs(rozdil)/(r*.16)),true);
    return true;
  }
  function osa(x,z,u,v,m,k,pesky,sila) {
    if(!bod(x,z,1,0) || !bod(u,v,-2,3) || !bod(m,k,1,6)) return;
    for(let i=0;i<9;i++) if(!(h[a[i]]>0) || cover[a[i]]===80 || rezerva[a[i]])return;
    rovnice(9,pesky,sila,false);
  }
  for(const t of roads) {
    if(t.tunel || t.koleje || t.most || t.podtrida==='steps' || !(t.w>0)) continue;
    const pesky=t.trida==='path'||t.w<3.2;
    const r=omez(.35*t.w,pesky?.8:1.55,5.2);
    let krok=0,a0,b0,a1,b1,a3,b3,a4,b4,res=0;
    for(let j=1;j<t.p.length;j++){
      const [x,z]=t.p[j-1],[u,v]=t.p[j];
      const l=Math.hypot(u-x,v-z);
      if(l<.05) continue;
      const dx=(u-x)/l,dz=(v-z)/l;
      for(;krok<l;krok+=pesky?5.8:4.2) {
        const a2=x+dx*krok,b2=z+dz*krok;
        if(rez(a2,b2,dx,dz,r,pesky,pesky?.41:.75))res=3;
        // I při stejné výšce krajů mohou trojúhelníky vytvořit pod
        // kolem jednostranný zlom. Na svahu kontrolujeme obě poloviny.
        if(!pesky && r>=1.8){
          const k=Math.round(a2/step)+n*Math.round(b2/step)+(h.length-1)/2;
          const pribeh=(h[k+1]-h[k-1])*dz-(h[k+n]-h[k-n])*dx;
          if(Math.abs(pribeh)>step*.27){
            const bok=Math.min(t.w*.25,5.4);
            for(const s of [-1,1])rez(a2+s*dz*bok,b2-s*dx*bok,dx,dz,bok,false,.52);
          }
        }
        if(a0!=null && (res>0 || !pesky)) {
          osa(a0,b0,a1,b1,a2,b2,pesky,pesky?.42:.72);
          // Dva kroky zachytí i nerovnost dlouhou jako dvě buňky DTM.
          if(a4!=null) osa(a4,b4,a0,b0,a2,b2,pesky,pesky?.15:.34);
        }
        res--;a4=a3;b4=b3;a3=a0;b3=b0;a0=a1;b0=b1;a1=a2;b1=b2;
      }
      krok-=l;
    }
  }
  // Přechod z pochozího břehu na společnou rovinu mostovky.
  // Příčný sklon dolaďujeme i pod chodníky po obou stranách.
  for(const t of roads) if(t.most && t.doseda) {
    for(let j=0;j<=1;j++) if(t.doseda[j]) {
      const [x,z]=j?t.p.at(-1):t.p[0],[u,v]=j?t.p.at(-2):t.p[1];
      const l=Math.hypot(u-x,v-z);
      if(l<.05)continue;
      const dx=(u-x)/l,dz=(v-z)/l;
      const r=t.w*.5+(t.w>=5 && t.trida!=='path' && t.trida!=='track'?1.42:0);
      for(const s of [-1,1])rez(x+s*dz*r*.5,z-s*dx*r*.5,dx,dz,r*.5,false,.85);
      rez(x,z,dx,dz,r,false,.86);
    }
  }
  if(!radky.length) return;
  const puvodni=cil.slice();
  // Střídání pořadí vyrovnává oba směry serpentiny. Úprava je omezená,
  // aby si ani dvě protisměrné větve v prudkém svahu nevynutily stěnu.
  for(let pruchod=0;pruchod<10;pruchod++) {
    for(let j=0;j<radky.length;j++){
      const k=pruchod%2 ? radky.length-1-j : j;
      const od=k?radky[k-1]:0,do_=radky[k];
      let v=0;
      for(let i=od;i<do_;i++)v+=vahy[i]*cil[uzly[i]];
      const posun=v*mirky[k]*(pruchod<7?1:.72-.17*(pruchod-7));
      for(let i=od;i<do_;i++){
        const a=uzly[i],p=puvodni[a],m=meze[a];
        cil[a]=omez(cil[a]-vahy[i]*posun,p-m,p+m);
      }
    }
  }
}
