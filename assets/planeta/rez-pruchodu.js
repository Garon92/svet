// Osa spojky může vést přes jedno křídlo domu do dvora. V měřítku ulice
// dělí dvě taková křídla jen pár metrů. Neprodloužíme řez až k protější ulici.
// t roste od prvního portálu, k je příčná vzdálenost v metrech.
import { omez, vBudove } from './prostor.js?v=0a9ba09c';

// Průsečíky seřadíme přes všechny prstence, stejně jako při stavbě podhledu.
function pasy(hrany,k){
  const body=[];
  for(const {a,b,kolmo} of hrany){
    if((a.k>k)===(b.k>k))continue;
    body.push({t:a.t+(k-a.k)/(b.k-a.k)*(b.t-a.t),kolmo});
  }
  return body.sort((a,b)=>a.t-b.t);
}

// Z obou stran pásu musí zůstat nosné zdivo. Maximální rozptyl ústí
// určuje bezpečné meze otvoru, za nimi začíná další plná stěna.
// Kontrolujeme i body těsně po obou stranách každého vnitřního rohu.
function zasah(hrany,t,r){
  const uzly=[-r-.31,-r,0,r,r+.31];
  for(const {a} of hrany)if(Math.abs(a.k)<r+.31)uzly.push(a.k-.0001,a.k+.0001);
  if(uzly.length>76)return;
  let od=-Infinity,doK=Infinity,min=Infinity,max=-Infinity;
  for(const k of uzly){
    const body=pasy(hrany,k);
    let i=0;
    while(i<body.length && body[i].t<t)i++;
    if(i%2!==1 || !body[i])return;
    if(i>1)od=Math.max(od,body[i-2].t);
    if(i+1<body.length)doK=Math.min(doK,body[i+1].t);
    min=Math.min(min,body[i-1].t);
    max=Math.max(max,body[i].t);
    if(od>min-.12 || doK<max+.12)return;
  }
  // V klenba.js je s = −t. Hranice volíme vně zdi, nikoli ve zdivu.
  return {s0:-Math.min(max+1,(doK+max)*.5),s1:-Math.max(min-1,(od+min)*.5)};
}

export function prekryv(a,b,mezera=.63){
  // Test oddělující osy pro dvojici obdélníků. Dlouhá fasáda i uzavřený
  // dvůr mohou mít další vstup natočený pod zcela jiným úhlem.
  const polomer=(o,x,z)=>o.r*Math.abs(o.nx*x+o.nz*z)+(o.s1-o.s0)*.5*Math.abs(o.nz*x-o.nx*z);
  const u=b.x-b.nz*(b.s0+b.s1)*.5-a.x;
  const v=b.z+b.nx*(b.s0+b.s1)*.5-a.z;
  if(a.s0==null)return Math.abs(u*a.nx+v*a.nz)<a.r+polomer(b,a.nx,a.nz)+mezera;
  const x=u+a.nz*(a.s0+a.s1)*.5,z=v-a.nx*(a.s0+a.s1)*.5;
  for(const {nx,nz} of [a,b])for(const [u,v] of [[nx,nz],[nz,-nx]]){
    if(Math.abs(x*u+z*v)>polomer(a,u,v)+polomer(b,u,v)+mezera)return false;
  }
  return true;
}

export function otvorKridla(d,cesta,x,z,dx,dz,L,r,vrchol){
  const primo=cesta.primo;
  const hrany=[];
  const mistni=([u,v])=>({k:dx*(v-z)-dz*(u-x),t:dx*(u-x)+dz*(v-z)});
  for(const p of [d.p,...(d.diry||[])]){
    if(p.length+hrany.length>240)return;
    const body=p.map(mistni);
    for(let i=0;i<body.length;i++){
      const a=body[i],b=body[(i+1)%body.length];
      hrany.push({a,b,kolmo:Math.abs(a.k-b.k)/Math.hypot(a.k-b.k,a.t-b.t)});
    }
  }
  const rezy=pasy(hrany,0);
  for(let i=1;i<rezy.length;i+=2){
    const a=rezy[i-1],b=rezy[i],delka=b.t-a.t,t=(a.t+b.t)*.5;
    if(delka<(primo?1.12:2.4) || delka>(primo?88:26) || Math.min(a.kolmo,b.kolmo)<(primo?.39:.67))continue;
    if(primo){
      // Průjezd v mapě bývá delší než jeden půdorys nebo končí těsně
      // před fasádou. Nepovolíme samotné vyústění vedle zcela jiné zdi.
      if(a.t< -2.05 || b.t>L+2.05 || Math.min(L,b.t)-Math.max(0,a.t)<delka*.59)continue;
    }else if(Math.abs(a.t)>1.24 || Math.abs(b.t-L)>1.24 || !d.diry?.length && rezy.length>2)continue;
    if(!vBudove(d,x+t*dx,z+t*dz))continue;
    if(d.pruchod && (d.pruchod.oblouk || Math.abs(d.min-vrchol)>1.32 || (d.pruchod.dalsi?.length||0)>=7))continue;
    let meze,polomer=omez(r,cesta.trida==='service'?1.26:1.04,2.55);
    while(polomer>=.82 && !(meze=zasah(hrany,t,polomer)))polomer-=.16;
    if(!meze)continue;
    const o={x,z,nx:-dz,nz:dx,r:polomer,pata:d.pruchod?.pata??d.min,oblouk:0,...meze,od:a.t,doK:b.t};
    if(primo)o.primo=true;
    if(d.pruchod && [d.pruchod,...(d.pruchod.dalsi||[])].some(a=>prekryv(a,o)))continue;
    return o;
  }
}
