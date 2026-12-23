import { omez, povrch } from './prostor.js?v=41551e6b';

// Vzdálenost uzlu sítě od skutečné hrany vody. Při zpracování obrysu
// ignorujeme nové hrany vzniklé pouhým ořezem na mapovou dlaždici.
export function zaznamenejBreh(data,prstence,box){
  const {size:n,step}=data, c=(n-1)/2;
  const vzd=data.breh ??= new Float32Array(n*n).fill(100);
  for(const p of prstence) for(let j=0,i=p.length-1;j<p.length;i=j++){
    const [x,z]=p[i],[u,v]=p[j],dx=u-x,dz=v-z;
    if((!dx && (x===box[0] || x===box[2])) || (!dz && (z===box[1] || z===box[3]))) continue;
    const d2=dx*dx+dz*dz;
    if(d2<.0004) continue;
    // Dlouhé šikmé čáry procházíme v úzkém pásu.
    const casti=Math.ceil(Math.sqrt(d2)/(4*step));
    for(let k=0;k<casti;k++){
      const a=x+dx*k/casti, b=z+dz*k/casti, e=a+dx/casti,f=b+dz/casti;
      const i0=Math.max(0,c+Math.floor(Math.min(a,e)/step)-1),i1=Math.min(n-1,c+Math.ceil(Math.max(a,e)/step)+1);
      const j0=Math.max(0,c+Math.floor(Math.min(b,f)/step)-1),j1=Math.min(n-1,c+Math.ceil(Math.max(b,f)/step)+1);
      for(let m=j0;m<=j1;m++) for(let l=i0;l<=i1;l++){
        const s=(l-c)*step-x,t=(m-c)*step-z, id=m*n+l;
        const r=omez((s*dx+t*dz)/d2,0,1);
        vzd[id]=Math.min(vzd[id],Math.hypot(s-r*dx,t-r*dz));
      }
    }
  }
}

export function upravBreh(data,kod){
  const {breh,heights:h,size:n,step,meta}=data;
  if(!breh || !kod.includes(80)) return;
  // U zakreslené přístavní hrany nepotřebujeme sousední domy. Otevřený
  // přístav i pěší promenáda mohou ležet v jinak nezastavěném území.
  const hrany=data.ploty?.filter(b=>b.druh==='quay');
  const pristav={size:n,step};
  for(const {p} of hrany||[]){
    // Otevřená linie se nesmí poslední úsečkou zavřít přes celé molo.
    for(let i=1;i<p.length;i++)zaznamenejBreh(pristav,[[p[i-1],p[i]]],[]);
  }
  const puvodni=new Float32Array(h);
  const zed=new Float32Array(h.length);
  let vyska=0;
  for(let i=0;i<h.length;i++){
    if(breh[i]>step*1.52) continue;
    const x=i%n,z=Math.floor(i/n);
    let pozemek=0, plocha=0, domy=0, voda=0, skala=0, dlazba=0;
    for(let j=Math.max(0,z-2);j<=Math.min(z+2,n-1);j++) for(let l=Math.max(0,x-2);l<=Math.min(x+2,n-1);l++){
      const k=j*n+l;
      if(kod[k]===80){voda++;continue;}
      if(puvodni[k]<=0) continue;
      if(kod[k]===50||kod[k]===102) domy++;
      if([60,95,101,103].includes(kod[k])) skala++;
      if(data.pasBrehu?.mesto?.[k])dlazba++;
      pozemek+=puvodni[k];plocha++;
    }
    if(!plocha || !voda) continue;
    const hrana=pristav.breh?.[i]<=step*1.16 || dlazba>=2 && skala===0;
    const urban=hrana || domy>=4 && skala===0;
    const okoli=pozemek/plocha;
    const sklon=omez(okoli/(step*1.08),.078,1.3);
    const vzd=Math.max(.31,breh[i]);
    if(kod[i]===80) {
      h[i]=-Math.max(.15,Math.min(14,vzd*sklon));
      if(urban && okoli>.62 && okoli<11) {
        // V místě nábřeží má průsečnice terénu s vodou procházet
        // mapovou hranou. Poměr výšek je poměr vzdáleností od břehu.
        if(hrana){
          let soucet=0,vaha=0;
          for(const d of [1,-1,n,-n,n-1,1-n]){
            const j=i+d;
            if(!(puvodni[j]>0) || kod[j]===80 || Math.abs(j%n-x)>1) continue;
            const r=Math.max(.31,breh[j]);
            const delka=Math.hypot(j%n-x,Math.floor(j/n)-z)*step;
            if(vzd+r<.52*delka || vzd+r>1.3*delka) continue;
            const w=1/(.4+Math.abs(delka-vzd-r));
            soucet+=w*puvodni[j]*vzd/r;
            vaha+=w;
          }
          if(vaha)h[i]=-omez(soucet/vaha,.15,14);
          zed[i]=okoli-h[i];
        } else zed[i]=omez(okoli*.79,.42,6.1);
        vyska++;
      }
    }else if(h[i]>0 && h[i]<12 && !meta?.dmr5g && !meta?.laser){
      const cil=hrana ? omez(okoli,h[i]-.7,h[i]+.7) : vzd*sklon, sila=omez((1.42-breh[i]/step)*1.6,0,.91);
      h[i]=Math.max(.13,h[i]+sila*(cil-h[i]));
    }
  }
  if(vyska) data.nabrezi=zed;
  delete data.breh;
}

// Rozdělený pruh vozovky už leží uvnitř jediného trojúhelníku
// výškopisu. Na svislé hraně nábřeží musí skončit přesně u zdi,
// jinak jeden vrchol ve vodě strhne celý kus vozovky na dno.
export function orezNabrezi({heights,nabrezi,size,step}) {
  if(!nabrezi)return;
  const zem=povrch({size,step,heights});
  const c=(size-1)/2;
  return cast=>{
    const [x,z]=cast[0];
    const k=c+Math.round(x/step)+(c+Math.round(z/step))*size;
    if(!nabrezi[k] && !nabrezi[k+1] && !nabrezi[k-1] && !nabrezi[k+size] && !nabrezi[k-size] &&
      !nabrezi[k+size+1] && !nabrezi[k+size-1] && !nabrezi[k-size+1] && !nabrezi[k-size-1])return cast;
    let a=cast.at(-1),v=zem(a[0],a[1])-.001;
    const body=[];
    for(const b of cast) {
      const w=zem(b[0],b[1])-.001;
      if((v>0)!==(w>0)) {
        const t=v/(v-w);
        body.push(a.map((x,i)=>x+t*(b[i]-x)));
      }
      if(w>0)body.push(b);
      a=b;v=w;
    }
    return body;
  };
}

// Původní trojúhelník určuje průsečnici s hladinou. Podél ní přidáme
// svislou hranu a na suché straně pochozí plochu v jediné rovině.
// Stejnou interpolaci používá povrch() pro kolize a budovy.
export function zdiNabrezi({heights:h,nabrezi,size:n,step},vloz) {
  if(!nabrezi) return;
  const bod=k=>[(k%n-(n-1)/2)*step,h[k],(Math.floor(k/n)-(n-1)/2)*step];
  function dil(a,b,c){
    if(!(nabrezi[a]||nabrezi[b]||nabrezi[c])) return;
    if(h[a]<=0 && h[b]<=0 && h[c]<=0) return;
    const body=[],okraj=[];
    for(const [i,j] of [[a,b],[b,c],[c,a]]){
      const p=bod(i);
      if(h[i]>0) body.push(p);
      if((h[i]>0)===(h[j]>0)) continue;
      const q=bod(j),t=h[i]/(h[i]-h[j]);
      const x=p[0]+t*(q[0]-p[0]),z=p[2]+t*(q[2]-p[2]);
      const y=(1-t)*nabrezi[i]+t*nabrezi[j];
      const styk=[x,y,z];
      body.push(styk);
      okraj.push(styk);
    }
    if(okraj.length===2) vloz(body,okraj);
  }
  for(let i=0;i<n-1;i++) for(let j=0;j<n-1;j++){
    const k=j*n+i;
    if(!nabrezi[k]&&!nabrezi[k+1]&&!nabrezi[k+n]&&!nabrezi[k+n+1]) continue;
    dil(k,k+n,k+1); dil(k+1,k+n,k+n+1);
  }
}
