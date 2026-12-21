// Projekce paprsku, průsečík a malá optimalizace jediného 3D bodu.
const pi=Math.PI;
export function paprsek(k,u,v,teren){
  const pano=k.zaber>6, f=2*Math.tan(k.zaber/2);
  const a=pano ? (u-.5)*2*pi : Math.atan((u-.5)*f);
  const sklon=pano ? Math.tan((.5-v)*pi) : (.5-v)*f*k.pomer*Math.cos(a);
  const oko=k.oko??(pano?2.25:1.65);
  return {x:k.x,z:k.z,y:teren+oko,dx:Math.sin(k.smer+a),dz:-Math.cos(k.smer+a),sklon};
}

export function protni(a,b){
  // Úhel průsečíku a délka obou paprsků omezí nestabilní hloubky.
  const det=a.dx*b.dz-a.dz*b.dx;
  if(Math.abs(det)<.129 || a.dx*b.dx+a.dz*b.dz<.35)return;
  const x=b.x-a.x,z=b.z-a.z;
  const t=(x*b.dz-z*b.dx)/det,s=(x*a.dz-z*a.dx)/det;
  if(!(t>2 && t<70 && s>2 && s<70) || t>2.5*s || s>2.5*t)return;
  const y=a.y+t*a.sklon,h=b.y+s*b.sklon,chyba=Math.abs(y-h);
  if(!(chyba<.43+.024*Math.min(t,s)))return;
  return {x:a.x+a.dx*t,z:a.z+a.dz*t,y:(y+h)/2,chyba,sinus:Math.abs(det),t,s};
}

// Zpětný průmět do nezávislé kamery. Vzdálenost uvádíme v pixelech
// místního rastru, v panoramatu po kratší straně přes poledník.
export function doKamery(k,x,y,z){
  const dx=x-k.x,dz=z-k.z,d=Math.hypot(dx,dz),pano=k.zaber>6;
  if(d<1.6 || d>80)return;
  const a=Math.atan2(dx,-dz)-k.smer;
  const smer=a-2*pi*Math.round(a/(2*pi)),f=2*Math.tan(k.zaber/2);
  if(!pano && Math.abs(smer)>.5*k.zaber)return;
  const u=pano?.5+smer/(2*pi):.5+Math.tan(smer)/f;
  const v=pano?.5-Math.atan2(y,d)/pi:.5-y/(d*Math.cos(smer)*f*k.pomer);
  if(v>.95||v<.05)return;
  return {u,v,d};
}

export function chybaBodu(p,k,b){
  const q=doKamery(k,p.x,p.y-b.paprsek.y,p.z);
  if(!q)return;
  let dx=q.u-b.u;
  if(k.zaber>6)dx-=Math.round(dx);
  return [dx*k.sirka,(q.v-b.v)*k.vyska];
}

// Počáteční průsečík dvou paprsků minimalizuje vzdálenost v metrech.
// Následuje lokální minimalizace chyby v pixelech všech pozorování.
// Robustní váha omezuje odlehlou shodu, zvlášť u opakujících se oken.
export function zpresniBod(p,poz){
  const chyba=v=>poz.map(([k,b])=>chybaBodu(v,k,b));
  const cena=e=>e.reduce((s,q)=>{
    if(!q)return Infinity;
    const d=Math.hypot(...q);
    return s+(d<2?d*d:4*d-4);
  },0);
  let e=chyba(p),c=cena(e);
  if(!Number.isFinite(c))return;
  const puvodni=c;
  for(let i=0;i<5 && c>.001;i++){
    const j=['x','y','z'].map(o=>chyba({...p,[o]:p[o]+.004}));
    if(j.some(q=>q.some(x=>!x)))break;
    // Normální rovnice se slabým tlumením, 3 neznámé.
    const m=[[.06,0,0,0],[0,.06,0,0],[0,0,.06,0]];
    for(let n=0;n<e.length;n++){
      const vaha=Math.min(1,2/Math.hypot(...e[n]));
      for(let r=0;r<2;r++){
        const d=j.map(q=>(q[n][r]-e[n][r])*250);
        for(let l=0;l<3;l++){
          m[l][3]-=vaha*d[l]*e[n][r];
          for(let t=0;t<3;t++)m[l][t]+=vaha*d[l]*d[t];
        }
      }
    }
    for(let l=0;l<3;l++)for(let r=0;r<3;r++)if(r!==l){
      const f=m[r][l]/m[l][l];
      for(let t=l;t<4;t++)m[r][t]-=f*m[l][t];
    }
    const [x,y,z]=m.map((r,l)=>r[3]/r[l]);
    if(Math.hypot(x,y,z)>2.5)break;
    const nove={x:p.x+x,y:p.y+y,z:p.z+z},qe=chyba(nove),qc=cena(qe);
    if(!(qc<c))break;
    p=nove;e=qe;c=qc;
  }
  return {x:p.x,y:p.y,z:p.z,odchylky:e.map(v=>Math.hypot(...v)),cena:c,puvodni};
}
