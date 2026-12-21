// Jediný rozvrh pro pruhy na asfaltu i parkování aut. Skutečný je obrys
// plochy a případné uličky, rozměry jednotlivých stání odhaduje hra.
import { meze, vBudove, omez } from './prostor.js?v=52053080';

const sirka=2.64, delka=5.2;
export function navrhStani(parkoviste,roads) {
  if(!parkoviste?.length) return [];
  const site=new Map(), stani=[], klic=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16);
  function zapis(b,x0,z0,x1,z1,r) {
    for(let i=Math.floor((x0-r)/16);i<=Math.floor((x1+r)/16);i++)
      for(let j=Math.floor((z0-r)/16);j<=Math.floor((z1+r)/16);j++) {
        const k=i*65536+j;
        if(!site.has(k)) site.set(k,[]);
        site.get(k).push(b);
      }
  }
  for(const t of roads||[]) {
    if(t.most||t.koleje) continue;
    const r=(t.w||3)/2+.24;
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1],[u,v]=t.p[i],a=u-x,b=v-z,l=Math.hypot(a,b);
      if(!l) continue;
      const prujezd=t.podtrida==='parking_aisle' || t.trida==='service';
      zapis({x,z,dx:a/l,dz:b/l,l,r,prujezd},Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v),r+7);
    }
  }
  function volno(x,z,dx,dz) {
    for(const o of site.get(klic(x,z))||[]) {
      const a=x-o.x,b=z-o.z;
      const c=Math.abs(dx*o.dx+dz*o.dz),s=Math.abs(dx*o.dz-dz*o.dx);
      if(o.l) {
        const u=omez(a*o.dx+b*o.dz,0,o.l);
        const x=a-u*o.dx,z=b-u*o.dz;
        const bok=Math.abs(x*o.dz-z*o.dx);
        if(bok>o.r+s*2.6+c*1.32) continue;
        if(Math.abs(x*dx+z*dz)<2.6+o.r && Math.abs(x*dz-z*dx)<1.32+o.r) return false;
      } else {
        const A=2.59*(1+c)+1.31*s,B=1.31*(1+c)+2.59*s;
        if(Math.abs(a*dx+b*dz)<A && Math.abs(a*dz-b*dx)<B &&
           Math.abs(a*o.dx+b*o.dz)<A && Math.abs(a*o.dz-b*o.dx)<B) return false;
      }
    }
    return true;
  }
  for(const plocha of parkoviste) {
    const {p}=plocha;
    if(stani.length>=5500) break;
    if(!p?.length) continue;
    const {x0,z0,x1,z1}=meze(p);
    if(Math.min(x1-x0,z1-z0)<5 || Math.max(x1-x0,z1-z0)>1700) continue;
    function radek(x,z,a,b,l,strana,odstup) {
      if(stani.length>=5500) return;
      const n=Math.floor((l-.5)/sirka);
      const dx=-b*strana,dz=a*strana;
      for(let i=0;i<n;i++) {
        const d=(l-n*sirka)/2+(i+.5)*sirka;
        const u=x+a*d+dx*odstup,v=z+b*d+dz*odstup;
        if(!vBudove(plocha,u,v) || !volno(u,v,dx,dz)) continue;
        let vevnitr=true;
        for(const h of [-2.6,0,2.6]) for(const k of [-1.32,0,1.32]) {
          if(!vBudove(plocha,u+dx*h+a*k,v+dz*h+b*k)) vevnitr=false;
        }
        // Prostor před autem musí ležet v ploše, ne za plotem či na ostrůvku.
        for(const k of [-1,0,1]) if(!vBudove(plocha,u-dx*5.15+a*k,v-dz*5.15+b*k)) vevnitr=false;
        if(!vevnitr) continue;
        const misto={x:u,z:v,dx,dz};
        zapis(misto,u,v,u,v,6.1);
        stani.push(misto);
        if(stani.length>=5500) return;
      }
    }
    const ulicky=new Set();
    for(let i=Math.floor(x0/16);i<=Math.floor(x1/16);i++) for(let j=Math.floor(z0/16);j<=Math.floor(z1/16);j++)
      for(const b of site.get(i*65536+j)||[]) if(b.prujezd && b.l>5) ulicky.add(b);
    const zacatek=stani.length;
    for(const u of ulicky) for(const s of [-1,1]) {
      radek(u.x,u.z,u.dx,u.dz,u.l,s,Math.max(3.05,u.r+.15)+delka/2);
    }
    if(stani.length>zacatek) continue;
    // Bez zaznamenaných průjezdů sledujeme nejdelší hranu. V každém
    // modulu jsou dvě řady otevřené ke společné 6,1 m široké uličce.
    let a=1,b=0,l=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++) {
      const x=p[i][0]-p[j][0],z=p[i][1]-p[j][1],d=Math.hypot(x,z);
      if(d>l) {a=x/d;b=z/d;l=d;}
    }
    const {x0:u,z0:v,x1:r,z1:q}=meze(p.map(([x,z])=>[a*x+b*z,-b*x+a*z]));
    const napric=q-v,del=r-u,modul=2*delka+6.1;
    if(napric<delka+4.8 || del<6) continue;
    const pocet=Math.floor(napric/modul), volna=napric-pocet*modul;
    const jedna=volna>=delka+5.4, okraj=.5*(volna-(jedna?delka+5.4:0));
    const vjezd=del>17 ? 5.9 : .2;
    for(let i=0;i<pocet+Number(jedna);i++) {
      const h=v+okraj+i*modul+delka+3.05;
      for(const s of i<pocet?[-1,1]:[-1]) radek(a*(u+vjezd)-b*h,b*(u+vjezd)+a*h,a,b,del-vjezd,s,5.65);
    }
  }
  return stani;
}
