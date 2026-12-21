// Přímé promítnutí do odloženého snímku. Neposouvat GPS ani natočení
// podle toho, jak vyjde shoda. Osy, úhly i výška odpovídají Three.js YXZ.
import { povrch } from '../assets/planeta/prostor.js';
const zaokrouhli=v=>Math.round(v*10)/10;
const rad=Math.PI/180;
export function objektiv({kamera:k,x,y,z}){
  const w=960,h=Math.round(w*k.ratio),f=w*.5/Math.tan(k.fov*rad*.5);
  const c=Math.cos(k.heading*rad),s=Math.sin(k.heading*rad);
  const cp=Math.cos(k.tilt*rad),sp=Math.sin(k.tilt*rad);
  const cr=Math.cos(k.roll*rad),sr=Math.sin(k.roll*rad);
  return (X,Y,Z)=>{
    const dx=X-x,dy=Y-y,dz=Z-z;
    const r=dx*c+dz*s,t=dx*s-dz*c;
    const m=dy*cp-t*sp,d=t*cp+dy*sp;
    if(d<=1)return;
    return [zaokrouhli(w/2+f*(r*cr+m*sr)/d),zaokrouhli(h/2-f*(m*cr-r*sr)/d)];
  };
}

function skryto(o,budovy,x,z){
  const dx=x-o.x,dz=z-o.z,r=Math.hypot(dx,dz);
  for(const {p} of budovy){
    for(let i=0;i<p.length;i++){
      const [a,b]=p[i],[u,v]=p[(i+1)%p.length];
      const det=dx*(v-b)-dz*(u-a);
      if(Math.abs(det)<.00001)continue;
      const t=((a-o.x)*(v-b)-(b-o.z)*(u-a))/det;
      if(t*r<.35 || t*r>r-.48)continue;
      const s=((a-o.x)*dz-(b-o.z)*dx)/det;
      if(s>=0 && s<=1)return true;
    }
  }
  return false;
}

export function obrysy(o,q,data){
  if(!q||!data)return [];
  const vysledek=[],kamera=objektiv(o),teren=povrch(data);
  const budovy=data.buildings.filter(b=>!b.spodek && !b.kamen);
  const over=(a,b,h)=>{
    const p=kamera(a,h,b);
    return p && p[0]>0 && p[0]<960 && p[1]>0 && p[1]<960*o.kamera.ratio && !skryto(o,budovy,a,b);
  };
  function pridej(druh,zdroj,body){
    if(body.some(p=>!p))return;
    if(zdroj.zdroje.includes(o.kamera.id))throw Error('Kontrolní fotografie ovlivnila rekonstrukci');
    vysledek.push({druh,n:new Set(zdroj.zdroje).size,jistota:Math.round(100*zdroj.jistota),body});
  }
  for(const d of q.domy){
    const paty=d.p.map(([x,z])=>teren(x,z)).sort((a,b)=>a-b);
    const pata=(paty[(paty.length-1)>>1]+paty[paty.length>>1])*.5;
    for(const s of [...d.steny,...d.silueta?[d.silueta]:[]]){
      if(!d.p[s.hrana])continue;
      const [x,z]=d.p[s.hrana],[X,Z]=d.p[(s.hrana+1)%d.p.length];
      const L=Math.hypot(X-x,Z-z),a=(X-x)/L,b=(Z-z)/L;
      const bod=(t,y)=>kamera(x+t*a,pata+y,z+t*b);
      if(s===d.silueta){
        for(let i=0;i<16;i++){
          const t=L*(i+.5)/16;
          const hrana=t=>s.h-(s.strecha||0)*Math.abs(t/8-1);
          if(over(x+a*t,z+b*t,pata+hrana(i+.5)))pridej('obrys',s,[bod(i*L/16,hrana(i)),bod((i+1)*L/16,hrana(i+1))]);
        }
        continue;
      }
      for(const p of s.prvky||[]){
        const {x:t,sirka:w,y,vyska:h}=p;
        if(!over(x+a*t,z+b*t,pata+y+h/2))continue;
        pridej(p.typ,{...s,jistota:p.jistota},[bod(t-w/2,y),bod(t+w/2,y),bod(t+w/2,y+h),bod(t-w/2,y+h)]);
      }
      for(const r of s.rady)for(const [i,t] of r.osy.entries()){
        if(!over(x+a*t,z+b*t,pata+r.y))continue;
        const u=.5*(r.sirky?.[i]??s.roztec*s.sirka),v=.5*r.vyska;
        pridej('okno',s,[bod(t-u,r.y-v),bod(t+u,r.y-v),bod(t+u,r.y+v),bod(t-u,r.y+v)]);
      }
    }
  }
  // Po kontrole průjezdnosti mohou některé původní odhady vypadnout.
  const stromy=o.stromy?.filter(v=>v.foto);
  const porost=o.meta.vysazeno?.objekty??(stromy?
    [...stromy,...q.porost.filter(a=>a.druh!=='strom')]:q.porost);
  for(const a of porost){
    const {x,z,polomer}=a,dx=x-o.x,dz=z-o.z,r=Math.hypot(dx,dz);
    const stred=teren(x,z)+.5*(a.vyska+a.od),v=.5*(a.vyska-a.od);
    if(r<3 || r>50 || !over(x,z,stred))continue;
    const body=Array.from({length:28},(_,i)=>{
      const u=i*Math.PI/14,t=a.koruna3d;
      const k=t?.protazeni||1,alfa=(t?.uhel||0)-Math.atan2(-dx,dz);
      const skala=t?Math.hypot(k*Math.cos(alfa),Math.sin(alfa)/k):1;
      const c=Math.cos(u)*polomer*skala/r*(t?(Math.sin(u)>0?t.vrsek:t.spodek):1);
      return kamera(x+c*dz+(t?.posunX||0),stred+v*Math.sin(u),z-c*dx+(t?.posunZ||0));
    });
    pridej(a.druh,a,body);
  }
  return vysledek;
}
