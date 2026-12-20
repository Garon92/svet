import { omez, meze, uvnitr } from './prostor.js?v=0ecac1f9';

// Vrcholy sdílejí výšku i na švu mapových dlaždic. Niveleta mostu
// vychází z nástupů, pod vodou se nikdy neřídí hloubkou říčního dna.
export function pripravMosty(trasy,teren,plochy=[]) {
  const tvary=plochy.map(p=>({p,...meze(p)}));
  const spoje=new Map(), mosty=[];
  const klic=([x,z])=>Math.round(x*2)+'/'+Math.round(z*2);
  for(const cesta of trasy){
    if(!cesta.most || cesta.p.length<2) continue;
    const p=[cesta.p[0]];
    for(let i=1;i<cesta.p.length;i++){
      const [x,z]=cesta.p[i-1],[a,b]=cesta.p[i];
      const n=Math.ceil(Math.hypot(x-a,z-b)/7);
      for(let j=1;j<=n;j++) p.push([x+(a-x)*j/n,z+(b-z)*j/n]);
    }
    if(p.length<2) continue;
    cesta.p=p;
    if(!cesta.sirkaZMapy && cesta.trida==='path'){
      const sirka=sirkaLavky(p,tvary);
      const mez=cesta.podtrida==='pedestrian'?17:4.7;
      if(sirka && sirka<=mez) {
        cesta.w=sirka;
        cesta.podleObrysu=true;
      }
    }
    const uzly=p.map(bod=>{
      const id=klic(bod);
      if(!spoje.has(id)) spoje.set(id,{h:teren(...bod),bod,hrany:[],brehy:[]});
      return spoje.get(id);
    });
    for(let i=1;i<p.length;i++){
      const a=uzly[i-1],b=uzly[i];
      if(a===b) continue;
      const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
      a.hrany.push([b,d]); b.hrany.push([a,d]);
    }
    mosty.push({cesta,uzly});
  }
  if(!mosty.length) return 0;
  // Vzdálenost od břehu omezí stoupání na nájezdu. Ve spojích pokračuje
  // cesta k druhému břehu i tehdy, když mapář most rozdělil na více linií.
  const fronta=[];
  for(const a of spoje.values()){
    const konec=a.hrany.length===1 && a.h>0 && Math.max(...a.bod.map(Math.abs))<1279;
    if(konec){a.brehy.push({cil:a,vzd:0});fronta.push([a,a.brehy[0]]);}
  }
  // Sledujeme dvě nejbližší různá předmostí. I na dlouhé lávce vysoko
  // nad údolím tak vychází střed z obou nájezdů.
  for(let i=0;i<fronta.length;i++){
    const [a,cesta]=fronta[i];
    if(!a.brehy.includes(cesta)) continue;
    for(const [b,d] of a.hrany){
      const vzd=cesta.vzd+d, cil=cesta.cil;
      if(b.brehy.length===2 && b.brehy[1].vzd<=vzd) continue;
      const index=b.brehy.findIndex(v=>v.cil===cil);
      if(index!==-1 && b.brehy[index].vzd<=vzd) continue;
      const kratsi={cil,vzd};
      b.brehy[index===-1?b.brehy.length:index]=kratsi;
      b.brehy.sort((x,y)=>x.vzd-y.vzd);
      if(b.brehy.length>2) b.brehy.pop();
      fronta.push([b,kratsi]);
    }
  }
  for(const a of spoje.values()) {
    const [od,dojezd]=a.brehy;
    a.vzd=od?.vzd??Infinity;
    const zdvih=Math.min(5.2,.084*a.vzd);
    // Voda pod mostem smí klesat libovolně hluboko, nástup zůstává
    // v úrovni břehu. Na souši jde o odhad mimoúrovňového křížení.
    const nastup=dojezd ? od.cil.h+(dojezd.cil.h-od.cil.h)*od.vzd/(od.vzd+dojezd.vzd) : od?.cil.h ?? .62;
    a.y=a.h>0 ? Math.max(a.h,Math.min(a.h+zdvih,nastup+zdvih)) :
      Math.max(.74,nastup+Math.min(zdvih,Math.max(.63,5.8-nastup)));
  }
  // Oblouk plynule navazuje na nástup i tam, kde výškopis zachytil
  // kus mostovky. Uprostřed dlouhého mostu neprohneme vozovku do vody.
  for(let k=0;k<18;k++){
    for(const a of spoje.values()){
      if(!a.vzd || !a.hrany.length) continue;
      let vaha=0, soucet=0;
      for(const [b,d] of a.hrany){soucet+=b.y/d;vaha+=1/d;}
      a.y=Math.max(a.h,.61*a.y+.39*soucet/vaha);
    }
  }
  for(const {cesta,uzly} of mosty) cesta.niveleta=uzly.map(a=>a.y);
  return mosty.length;
}

// Schod sahá od terénu k vodorovné hraně, nikdy pod povrch kopce.
// Fyzika a vykreslování používají stejnou výšku nášlapu i počet stupňů.
export function stupne(a,b,len) {
  const stoupani=Math.abs(b-a);
  if(stoupani<.10 || len<.31 || stoupani>len*.61) return;
  const n=Math.ceil(stoupani/.158);
  if(len/n<.21) return;
  return {n,v:stoupani/n,smer:b>a?1:-1};
}

export function nastup(s,t) {
  const f=omez(t,0,1)*s.n;
  return .048+s.v*(s.smer>0?1-(f-Math.floor(f)):f-Math.floor(f));
}

// Kolmice přes osu lávky protne obrys mostu na obou stranách.
// Jednostranný chodník podél vozovky se neroztáhne přes celý most.
export function sirkaLavky(p,tvary) {
  const sirky=[];
  const krok=Math.max(1,Math.floor(p.length/18));
  for(let i=1;i<p.length;i+=krok){
    const [a,b]=p[i-1],[u,v]=p[i];
    const x=(a+u)/2,z=(b+v)/2,n=Math.hypot(u-a,v-b);
    if(n<.18) continue;
    const dx=(u-a)/n,dz=(v-b)/n;
    for(const t of tvary){
      if(x<t.x0 || x>t.x1 || z<t.z0 || z>t.z1 || !uvnitr(t.p,x,z)) continue;
      let l=Infinity,r=Infinity;
      for(let j=0,k=t.p.length-1;j<t.p.length;k=j++){
        const [ax,az]=t.p[j],[bx,bz]=t.p[k];
        const h=(ax-x)*dx+(az-z)*dz,f=(bx-x)*dx+(bz-z)*dz;
        if((h<0)===(f<0)) continue;
        const s=h/(h-f), d=(ax+s*(bx-ax)-x)*dz-(az+s*(bz-az)-z)*dx;
        if(d>0) r=Math.min(r,d);
        else l=Math.min(l,-d);
      }
      if(l+r>=1.15 && l+r<24 && Math.min(l,r)>.54*Math.max(l,r)) sirky.push(l+r);
      break;
    }
  }
  if(!sirky.length) return;
  sirky.sort((a,b)=>a-b);
  return Math.round(10*sirky[Math.floor((sirky.length-1)*.43)])/10;
}

export function konstrukce(usek,teren,detail,bod,barva) {
  const {x,z,dx,dz,w,len,trasa,i,delka}=usek;
  const a=trasa.niveleta[i-1], b=trasa.niveleta[i];
  const r=w/2+(w>=5 && trasa.trida!=='path' && trasa.trida!=='track' && trasa.povrch!=='unpaved' ? 1.53 : 0);
  const xz=(t,k)=>[x+dx*t+dz*k/len,z+dz*t-dx*k/len];
  const y=t=>a+(b-a)*t;
  function nosnik(t0,t1,k0,k1,h0,h1,c){
    const obrys=[[t0,k0],[t0,k1],[t1,k1],[t1,k0]];
    const vrchol=(j,s,svetlo)=>{
      const [t,k]=obrys[j], [u,v]=xz(t,k);
      bod(u,y(t)+s,v,barva(c),-1,0,svetlo);
    };
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      vrchol(j,h0,.55);vrchol(k,h0,.55);vrchol(j,h1,.86);
      vrchol(j,h1,.86);vrchol(k,h0,.55);vrchol(k,h1,.86);
    }
    for(const j of [0,1,2,2,3,0]) vrchol(j,h1,1);
    for(const j of [0,3,2,2,1,0]) vrchol(j,h0,.44);
  }
  nosnik(-.008,1.008,-r,r,-.48,.018,0x948e83);
  for(const s of [-1,1]){
    const k=s*(r-.06);
    const pata=w>=5 && trasa.trida!=='path'?.16:.05;
    if(w>5 && trasa.trida==='path'){
      nosnik(0,1,k-.19,k+.19,.02,.94,0x927c66);
      nosnik(0,1,k-.235,k+.235,.94,1.05,0xb7a58d);
      continue;
    }
    nosnik(0,1,k-.065,k+.065,pata+.93,pata+1.03,0x605e55);
    if(!detail) continue;
    nosnik(0,1,k-.042,k+.042,pata+.48,pata+.54,0x686459);
    const n=Math.ceil(len/2.1);
    for(let j=0;j<n;j++) nosnik(j/n,(j/n)+.085/len,k-.063,k+.063,.014,pata+.97,0x656159);
  }
  const vzd=(17-(delka%34)+34)%34;
  if(vzd>=len) return;
  const t=vzd/len,[u,v]=xz(t,0);
  if(teren(u,v)>0) return;
  const p=Math.min(1.65,r*.48);
  nosnik(t-p/len,t+p/len,-r*.73,r*.73,Math.min(teren(u,v)-1,-y(t)-2),-.36,0x888379);
}
