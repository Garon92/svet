import { bodTunelu, STROP, TLOUSTKA } from './tunely.js?v=baaf51ea';

// Příčný řez v metrech. Vnější plášť kryje i místa, kde výškopis
// nezachytil strop štoly. Úsek náleží právě jedné čtvrti.
export function portal({a,b,r,zacatek,konec},bod,barva,teren){
  const h=STROP, vrch=h+TLOUSTKA, ven=r+TLOUSTKA;
  const A=(w,y)=>bodTunelu(a,w,y), B=(w,y)=>bodTunelu(b,w,y);
  function pas(A,B,C,D,c,k=-1){
    const rgb=barva(c);
    for(const p of [A,B,C,A,C,D])bod(...p,rgb,k);
  }
  const lem=(s,w,y,v,z,c,k)=>pas(A(w*s,y),B(w*s,y),B(v*s,z),A(v*s,z),c,k);
  const vnitrni=0x5c5950, beton=0xaba99e;
  pas(A(-r,0),B(-r,0),B(r,0),A(r,0),0x434142);
  pas(A(-r,h),B(-r,h),B(r,h),A(r,h),0x454344);
  pas(A(-ven,vrch),B(-ven,vrch),B(ven,vrch),A(ven,vrch),0x77766f);
  pas(A(-ven,-.38),B(-ven,-.38),B(ven,-.38),A(ven,-.38),0x656457);
  if(r>3.5)lem(1,-.059,.018,.059,.018,0xdedbc3);
  for(const s of [-1,1]){
    lem(s,r,0,r,.96,0x959184);
    lem(s,r,.96,r,1.14,0xc7993f);
    lem(s,r,1.14,r,h-.72,vnitrni);
    lem(s,r,h-.72,r-.73,h,0x635f55);
    lem(s,r-.31,.14,r,.14,0xb7b5a8);
    lem(s,r-.31,.14,r-.31,0,0x67624e);
    lem(s,r-.61,.018,r-.48,.018,0xdedbc3);
    const dole=q=>{
      const [x,y,z]=q(s*ven,0);
      return orez(y-teren(x,z));
    };
    pas(A(s*ven,-dole(A)),B(s*ven,-dole(B)),B(s*ven,vrch),A(s*ven,vrch),beton);
    if(Math.floor(a.t/12)!==Math.floor(b.t/12)){
      const na=(u,t)=>{
        const p=A(u*s,h-.056),q=B(u*s,h-.056);
        return p.map((v,i)=>v+(q[i]-v)*t);
      };
      pas(na(r*.57,.32),na(r*.57,.68),na(r*.57+.19,.68),na(r*.57+.19,.32),0xffe6bd,-10);
    }
  }
  for(const P of [zacatek&&A,konec&&B])if(P){
    for(const s of [-1,1]){
      pas(P(s*r,-.38),P(s*ven,-.38),P(s*ven,h),P(s*r,h),beton);
      pas(P(s*r,h),P(s*r,h-.72),P(s*(r-.73),h),P(s*r,h),beton);
    }
    pas(P(-ven,h),P(ven,h),P(ven,vrch),P(-ven,vrch),beton);
    pas(P(-r,-.38),P(r,-.38),P(r,0),P(-r,0),0x686661);
  }
}

function orez(d){return Math.max(.39,Math.min(7.5,d+.3));}
