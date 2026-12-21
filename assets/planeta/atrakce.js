// Pohyblivé díly sdílejí geometrii s městskou čtvrtí. Ukládáme jen výchozí
// souřadnice těchto dílů, aby drift při opakovaném otáčení nezměnil jejich tvar.
export function vytah(t,h){
  const zdvih=Math.max(0,h*.86-1.1), nahoru=zdvih/3+2;
  const dolu=Math.sqrt(3*zdvih/9.81);
  t=t%(nahoru+6+dolu)-4;
  if(t<=0)return 1.1;
  if(t<nahoru)return 1.1+zdvih*(.5-.5*Math.cos(Math.PI*t/nahoru));
  t-=nahoru+2;
  if(t<=0)return zdvih+1.1;
  // Zrychlení až do dvou třetin propadu, pak plynulé dobrzdění na dvojnásobku g.
  return 1.1+(t<dolu*2/3?zdvih-4.905*t*t:9.81*(dolu-t)**2);
}

function otoc(a,zdroj,od,c,s,x,y,z,dx,dz,kolotoc){
  for(let i=0;i<zdroj.length;i+=3){
    const j=i+od, X=zdroj[i]-x,Y=zdroj[i+1]-y,Z=zdroj[i+2]-z;
    if(kolotoc){
      a[j]=x+c*X-s*Z;
      a[j+2]=z+s*X+c*Z;
    }else{
      const u=X*dx+Z*dz, posun=(c-1)*u-s*Y;
      a[j]=zdroj[i]+dx*posun;
      a[j+1]=y+s*u+c*Y;
      a[j+2]=zdroj[i+2]+dz*posun;
    }
  }
}

export function atrakce(geo,predmety){
  const {position,normal}=geo.attributes;
  const stroje=[];
  for(const {pohyb:a} of predmety||[]){
    if(!a?.dily?.length)continue;
    const dily=a.dily.map(d=>{
      const od=d.od*9,do_=d.do*9;
      const n=d.typ==='venec'||d.typ==='kolotoc'?normal.array.slice(od,do_):null;
      return {...d,od,n,p:position.array.slice(od,do_)};
    });
    stroje.push({...a,dily});
  }
  if(!stroje.length)return;
  let kdy=-1;
  return (cas,o)=>{
    if(cas<kdy)return;
    // Mimo záběr se rozsahy samy neuvolní. Všechny díly čtvrti se vždy přepíší společně.
    position.clearUpdateRanges();
    normal.clearUpdateRanges();
    let normaly=false;
    kdy=cas+.125;
    for(const a of stroje){
      const {x,y,z,dx,dz,r,h,dily}=a;
      const vzd=Math.hypot(x-o.x,z-o.z);
      kdy=Math.min(kdy,cas+(vzd>480?.125:vzd>200?.06:1/60-.001));
      const u=cas*(dily[0].typ==='kolotoc'?.43:.82/Math.max(7,r||0));
      const c=Math.cos(u),s=Math.sin(u);
      for(const d of dily){
        const {od,n,p,typ}=d;
        if(n){
          otoc(position.array,p,od,c,s,x,y,z,dx,dz,typ==='kolotoc');
          otoc(normal.array,n,od,c,s,0,0,0,dx,dz,typ==='kolotoc');
          normal.addUpdateRange(od,p.length);
          normaly=true;
        }else{
          // Kabinka se pohybuje po kružnici, podlaha zůstává vodorovná.
          const pad=typ==='pad';
          const du=pad?0:(c-1)*d.u-s*d.v;
          const vx=pad?0:dx*du, vz=pad?0:dz*du;
          const vy=pad?vytah(cas,h)-.32*h:s*d.u+(c-1)*d.v;
          for(let i=0;i<p.length;i+=3){
            position.array[od+i]=p[i]+vx;
            position.array[od+i+1]=p[i+1]+vy;
            position.array[od+i+2]=p[i+2]+vz;
          }
        }
        position.addUpdateRange(od,p.length);
      }
    }
    position.needsUpdate=true;
    if(normaly)normal.needsUpdate=true;
  };
}
