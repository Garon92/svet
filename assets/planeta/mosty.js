import { omez, meze, uvnitr } from './prostor.js?v=52053080';

// Vrcholy sdílejí výšku i na švu mapových dlaždic. Niveleta mostu
// vychází z nástupů, pod vodou se nikdy neřídí hloubkou říčního dna.
export function pripravMosty(trasy,teren,plochy=[],hloubka) {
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
    const uzly=p.map((bod,index)=>{
      const id=klic(bod);
      if(!spoje.has(id)) {
        const voda = Math.max(0, hloubka?.(...bod) || 0);
        spoje.set(id,{h:teren(...bod)+voda,voda,bod,hrany:[],brehy:[]});
      }
      if(cesta.koleje) spoje.get(id).koleje=true;
      if((index===0 && cesta.doseda?.[0]) || (index===p.length-1 && cesta.doseda?.[1]))spoje.get(id).doseda=true;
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
  // Kolejový most začíná na loži, které může být o několik centimetrů
  // nad terénem. Respektujeme i konec linie vedené proti směru mostu.
  for(const t of trasy) if(t.koleje && t.loze) {
    for(const i of [0,t.p.length-1]){
      const u=spoje.get(klic(t.p[i]));
      if(!u?.koleje || u.voda || u.hrany.length!==1) continue;
      const vyska=i ? t.loze[i]?.at(-1) : t.loze[1]?.[0];
      if(Number.isFinite(vyska)) u.h=vyska;
    }
  }
  // Vzdálenost od břehu omezí stoupání na nájezdu. Ve spojích pokračuje
  // cesta k druhému břehu i tehdy, když mapář most rozdělil na více linií.
  const fronta=[];
  for(const a of spoje.values()){
    const konec=(a.hrany.length===1 || a.doseda) && a.h>0 && !a.voda && Math.max(...a.bod.map(Math.abs))<1279;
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
    // Vložené vzepětí kolejí musí být podstatně mírnější než u silnice.
    // Skutečné převýšení obou předmostí zůstává součástí nastupu.
    const zdvih=Math.min(5.2,(a.koleje?.019:.084)*a.vzd);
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
      a.y=Math.max(a.h+(a.voda ? Math.min(.55,a.vzd*.075) : 0),.61*a.y+.39*soucet/vaha);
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

export function konstrukce(usek,teren,detail,bod,barva,hloubka) {
  const {x,z,dx,dz,w,len,trasa,i,delka}=usek;
  const a=trasa.niveleta[i-1], b=trasa.niveleta[i];
  const r=w/2+(w>=5 && !trasa.koleje && trasa.trida!=='path' && trasa.trida!=='track' && trasa.povrch!=='unpaved' ? 1.53 : 0);
  const xz=(t,k)=>[x+dx*t+dz*k/len,z+dz*t-dx*k/len];
  const y=t=>a+(b-a)*t;
  function hladina(t) {
    if (!hloubka) return 0;
    const [u,v]=xz(t,0);
    return teren(u,v)+Math.max(0,hloubka(u,v));
  }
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
  nosnik(-.008,1.008,-r,r,-.48,.018,trasa.koleje ? 0x514f4c : 0x948e83);
  // Příhradové pásy jsou vnější, osy kolejí mohou být v datech opačně.
  const vzpera=(u,h,k,v,g,l,r,c,konec=r)=>{
    const [x0,z0]=xz(u,k),[x1,z1]=xz(v,l);
    prut([x0,y(u)+h,z0],[x1,y(v)+g,z1],r,konec,barva(c),bod);
  };
  if(trasa.koleje) {
    for(const k of [-.75,.75]){
      nosnik(-.004,1.004,k-.058,k+.058,.065,.201,0x695a4d);
      if(detail) nosnik(0,1,k-.048,k+.048,.20,.235,0xbfbfc1);
    }
    if(detail) {
      for(let d=Math.ceil(delka/.66)*.66-delka; d<len-1e-6; d+=.66)
        nosnik(d/len,(d+.218)/len,-1.23,1.23,.019,.084,0x8c8173);
    }
  }
  if(trasa.zavesy) {
    const {delka:d,pole,vyska}=trasa.zavesy, od=(d-pole)/2;
    for(const s of [-1,1]) {
      const kde=s===1?od:d-od;
      if(kde<delka || kde>=delka+len) continue;
      const t=(kde-delka)/len;
      nosnik(t-1.6/len,t+1.6/len,-r-1.36,r+1.36,hladina(t)-y(t)-2,-.25,0xaca89e);
      for(const strana of [-1,1]){
        const vne=strana*(r+.99), vrch=strana*.20;
        vzpera(t,-.91,vne,t,vyska,vrch,.58,0xb8c1c4,.30);
        vzpera(t,.18,vne,t,vyska*.26,strana*(r+.21),.09,0x8f999c);
        for(const zpet of [-1,1]) for(let j=1;j<=9;j++) {
          const u=j/9;
          const h=vyska*(.54+.43*u);
          const k=vrch+(vne-vrch)*(1-h/vyska);
          const cili=kde+s*zpet*(zpet>0 ? pole/2 : od)*(.11+.83*u);
          const [a,b,c]=naMoste(trasa,cili,strana*(r-.05));
          const [x0,z0]=xz(t,k);
          prut([x0,y(t)+h,z0],[a,b+.23,c],.051,.051,barva(0x72828c),bod);
        }
      }
      vzpera(t,vyska*.84,-.63,t,vyska*.84,.63,.24,0xb8c1c4);
    }
  }
  if(trasa.klenba) oblouky(delka,len,xz,y,r,bod,barva,hladina);
  for(const s of [-1,1]){
    const k=s*(r-.06);
    if(trasa.koleje) {
      if(Math.sign(trasa.druhaKolej)===s) continue;
      const ocel=0x386887;
      nosnik(-.008,1.008,k-.22,k+.22,-.67,.59,ocel);
      if(trasa.prihrada) {
        const h=7.6, usek=Math.max(1,Math.round(len/6.6));
        nosnik(-.007,1.007,k-.204,k+.204,h-.25,h+.27,ocel);
        for(let j=0;j<usek;j++){
          const a=j/usek,b=(j+1)/usek,m=(a+b)/2;
          vzpera(a,.24,k,m,h,k,.15,ocel);
          vzpera(m,h,k,b,.24,k,.15,ocel);
          if(s===1 || trasa.druhaKolej) {
            const stred=trasa.druhaKolej/2 || 0;
            const druhy=trasa.druhaKolej ? stred-s*.12 : -k;
            vzpera(m,h,k,m,h,druhy,.144,ocel);
            vzpera(a,h,k,m,h,druhy,.079,ocel);
            vzpera(b,h,k,m,h,druhy,.079,ocel);
          }
        }
        continue;
      }
    }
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
  if(trasa.jez && (teren(...xz(.5,0))<=0 || hloubka?.(...xz(.5,0))>0)) {
    const h=hladina(.5)-y(.5);
    nosnik(-.01,1.01,-1.45,1.45,h-2,h+.43,0x776e59);
    nosnik(-.01,1.01,-.61,.61,h+.37,h+1.23,0x506660);
    nosnik(-.01,1.01,-.67,.67,h+1.23,h+1.39,0x928978);
  }
  if(trasa.zavesy || trasa.priTrati || trasa.jez) return;
  const roztec=trasa.prihrada ? 52 : 34;
  const vzd=(roztec/2-(delka%roztec)+roztec)%roztec;
  if(vzd>=len) return;
  const t=vzd/len,[u,v]=xz(t,0);
  if(teren(u,v)>0 && !(hloubka?.(u,v)>0)) return;
  const p=Math.min(1.65,r*.48);
  nosnik(t-p/len,t+p/len,-r*.73,r*.73,Math.min(teren(u,v)-1,hladina(t)-2)-y(t),-.36,0x888379);
}

// Čtyřboký prut s vlastní osou pro lana, šikmé pásy a pylony.
function prut(a,b,r,s,c,bod) {
  const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2], d=Math.hypot(x,y,z);
  if(d<.001) return;
  const m=Math.hypot(x,z);
  const u=m ? [z/m,0,-x/m] : [1,0,0], v=[y*u[2]/d,(z*u[0]-x*u[2])/d,-y*u[0]/d];
  function roh(p,h,i) {
    const k=i===1 || i===2 ? h : -h;
    const px=i===2 || i===3 ? h : -h;
    bod(p[0]+u[0]*k+v[0]*px,p[1]+v[1]*px,p[2]+u[2]*k+v[2]*px,c,-1,0,p===b?.94:.77);
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    roh(a,r,i); roh(a,r,j); roh(b,s,j);
    roh(b,s,j); roh(b,s,i); roh(a,r,i);
  }
}

function naMoste(t,cil,k) {
  for(let i=1;i<t.p.length;i++){
    const [x,z]=t.p[i-1],[u,v]=t.p[i], d=Math.hypot(u-x,v-z);
    if(d>0 && (cil<=d || i===t.p.length-1)) {
      const f=omez(cil/d,0,1);
      return [x+f*(u-x)+k*(v-z)/d,t.niveleta[i-1]*(1-f)+t.niveleta[i]*f,z+f*(v-z)-k*(u-x)/d];
    }
    cil-=d;
  }
  return [t.p[0][0],t.niveleta[0],t.p[0][1]];
}

// Podélný profil kamenné klenby sleduje skutečný oblouk cesty.
function oblouky(delka,len,xz,y,r,bod,barva,hladina) {
  const n=Math.ceil(len/1.1);
  function roh(i,s,d,c) {
    const t=i/n,[x,z]=xz(t,s*r), u=Math.abs((delka+len*t)%34-17);
    const vyska=Math.max(0, y(t)-hladina(t)-1.4);
    const oblouk=vyska*(1-Math.sqrt(Math.max(0,1-Math.max(0,1-u/17)**2)));
    bod(x,y(t)-(d ? .93+oblouk : .39),z,barva(c),-1,0,d?.66:.95);
  }
  for(let j=0;j<n;j++){
    for(const s of [-1,1]) {
      const c=0x92816d;
      roh(j,s,1,c); roh(j,s,0,c); roh(j+1,s,0,c);
      roh(j+1,s,0,c); roh(j+1,s,1,c); roh(j,s,1,c);
    }
    const c=0x726251;
    roh(j,-1,1,c); roh(j,1,1,c); roh(j+1,1,1,c);
    roh(j+1,1,1,c); roh(j+1,-1,1,c); roh(j,-1,1,c);
  }
}
