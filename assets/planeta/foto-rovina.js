// Jediná místní soustava pro průsečík paprsku i zpětné promítnutí.
// U stěny měříme t od začátku hrany a y od země, obojí v metrech.
import { omez, meze, vBudove, povrch } from './prostor.js?v=1d45c3c0';

const pi=Math.PI;
export const krok=.2;

function kamera(k){
  if(!k?.udaje?.id || ![k.x,k.z,k.smer,k.zaber,k.pomer,k.odchylka].every(Number.isFinite) ||
     k.odchylka<0 || k.odchylka>12 || !(k.sirka>=128 && k.sirka<=1024 && k.vyska>=80 &&
     k.vyska<=768 && k.detail?.length===4*k.sirka*k.vyska))return;
  const pano=k.zaber>6,oko=k.oko??(pano?2.25:1.65);
  if(!(oko>=.65 && oko<=5) || (pano ? Math.abs(k.pomer-.5)>.05 : k.zaber<.5 ||
    k.zaber>2.3 || k.pomer<.3 || k.pomer>2))return;
  const jistota=omez(k.kalibrace?.jistota || 0,0,1);
  const rozptyl=Math.max(.15,k.odchylka*(1-.64*jistota));
  const f=pano ? 2*pi : 2*Math.tan(k.zaber/2);
  // Oba rastry představují celý záběr ve stejné poloze. Záměna pouze zde
  // udrží viditelnost, siluetu i měření šířky okna ve stejné projekci.
  const hd=k.hd;
  const detail=hd && Number.isInteger(hd.sirka) && Number.isInteger(hd.vyska) &&
    hd.sirka>k.sirka && hd.vyska>=k.vyska && hd.sirka<=4096 && hd.vyska<=4096 &&
    hd.pixely?.length===4*hd.sirka*hd.vyska;
  if(detail)k={...k,detail:hd.pixely,sirka:hd.sirka,vyska:hd.vyska};
  return {k,pano,oko,rozptyl,jistota,f,detail:!!detail,s:Math.sin(k.smer),c:Math.cos(k.smer),
    meritko:k.sirka/f,meritkoY:k.vyska/(pano?pi:k.pomer*f)};
}

function prekazky(a,budovy){
  const {pano,k,f}=a;
  // Dva vodorovné paprsky na pixel. Každý sloupec dostane jen
  // nejbližší zeď. I krátká stěna, kterou neměříme, zakrývá souseda.
  const n=2*k.sirka;
  const hloubka=new Float32Array(n).fill(83), prvni=new Array(n);
  const ex=new Float32Array(n),ez=new Float32Array(n);
  for(let i=0;i<n;i++){
    const u=((i+.5)/n-.5)*f;
    const smer=k.smer+(pano?u:Math.atan(u));
    ex[i]=Math.sin(smer);ez[i]=-Math.cos(smer);
  }
  const u=(x,z)=>n*(.5+(pano?Math.atan2(x*a.c+z*a.s,x*a.s-z*a.c):(x*a.c+z*a.s)/(x*a.s-z*a.c))/f);
  for(const {b,steny,x0,x1,z0,z1} of budovy){
    if(k.x<x0-83 || k.z<z0-83 || k.x>x1+83 || k.z>z1+83)continue;
    if(vBudove(b,k.x,k.z))return;
    for(const stena of steny){
      const {x,z,dx,dz}=stena;
      const X=x-k.x,Z=z-k.z;
      const pred=X*a.s-Z*a.c,po=pred+dx*a.s-dz*a.c;
      if(!pano && pred<=0 && po<=0)continue;
      let od=0,doK=n;
      if(pano || pred>0 && po>0){
        let s=u(X,Z),t=u(X+dx,Z+dz);
        if(s>t)[s,t]=[t,s];
        if(pano && t-s>n*.5){[s,t]=[t,s+n];}
        od=Math.max(0,Math.floor(s));doK=Math.min(pano?n*2:n,Math.ceil(t));
      }
      const d=X*dz-Z*dx;
      for(let j=od;j<doK;j++){
        const i=j>=n?j-n:j;
        const det=ex[i]*dz-ez[i]*dx;
        if(Math.abs(det)<.00001)continue;
        const vzd=d/det;
        if(vzd<=0 || vzd>=hloubka[i])continue;
        const v=(X*ez[i]-Z*ex[i])/det;
        if(v>=0 && v<=1){
          hloubka[i]=vzd;prvni[i]=stena;
        }
      }
    }
  }
  const zdi=new Map();
  for(let i=0;i<n;i++){
    const stena=prvni[i];
    if(!stena?.merit)continue;
    const {ux,uz,x,z}=stena;
    const vzd=hloubka[i],kolmo=Math.abs(ux*ez[i]-uz*ex[i]);
    if(vzd<Math.max(3,1.35*a.rozptyl) || kolmo<.36 || vzd>63 || a.meritko*kolmo/vzd<1.78)continue;
    const t=(k.x+vzd*ex[i]-x)*ux+(k.z+vzd*ez[i]-z)*uz;
    let q=zdi.get(stena);
    if(!q){
      q={a,stena,prvni,od:t,doK:t,pix:0,vzd:0};
      zdi.set(stena,q);
    }
    q.od=Math.min(q.od,t);q.doK=Math.max(q.doK,t);
    q.vzd+=vzd;q.pix++;
  }
  for(const q of zdi.values()){
    q.vzd/=q.pix;q.pix*=.5;
    if(q.pix>=17 && q.doK-q.od>=4.2)q.stena.pohledy.push(q);
  }
}

export function pohledyDomu(data,fotky){
  const kamery=[],ids=new Set();
  for(const k of fotky || []){
    const a=kamera(k);
    if(!a || ids.has(k.udaje.id))continue;
    ids.add(k.udaje.id);kamery.push(a);
    if(kamery.length===(data.podrobneFoto?25:12))break;
  }
  if(kamery.length<2)return [];
  kamery.sort((a,b)=>a.k.udaje.id<b.k.udaje.id?-1:1);
  const blizke=[];
  const zem=data.step && data.size>1 && data.heights?povrch(data):null;
  let hran=0;
  for(const b of data.buildings){
    if(!b?.p?.length || b.p.length<3 || b.spodek>2.8)continue;
    const {x0,x1,z0,z1}=meze(b.p);
    if(!kamery.some(({k})=>k.x>x0-83 && k.x<x1+83 && k.z>z0-83 && k.z<z1+83))continue;
    const steny=[];
    for(const p of [b.p,...(b.diry||[])]){
      if((hran+=p.length)>17500)return []; // chybějící překážky by zkreslily viditelnost
      for(let i=0;i<p.length;i++){
        const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);
        if(!(L>.01))continue;
        const merit=L>=4.6 && L<180 && b.p===p && !b.spodek && !b.greenhouse && !b.kamen &&
          !['garage','garages','roof','stadium','shed','greenhouse','tower','chimney','silo'].includes(b.typ);
        steny.push({x,z,dx,dz,ux:dx/L,uz:dz/L,L,hrana:i,b,merit,pohledy:[]});
      }
    }
    blizke.push({b,x0,x1,z0,z1,steny});
  }
  for(const k of kamery)prekazky(k,blizke);
  const steny=blizke.flatMap(v=>v.steny.filter(q=>q.pohledy.length>1));
  // Stejný výškový počátek jako u domu. Okno se měří od paty stavby,
  // i když kamera stojí o kus níž v ulici na svahu.
  if(zem)for(const s of steny){
    const h=s.b.p.map(([x,z])=>zem(x,z)).sort((a,b)=>a-b);
    const pata=(h[(h.length-1)>>1]+h[h.length>>1])*.5;
    for(const p of s.pohledy){
      const {x,z}=p.a.k;
      p.uroven=pata-zem(x,z);
    }
  }
  return steny;
}

// Z každého skutečně viditelného průčelí nejvýše několik dobře
// rozlišených párů. Dva téměř totožné snímky nejsou nezávislý doklad.
export function spolecnePlochy(steny,podrobne=false){
  const vse=[];
  for(const s of steny){
    const list=[];
    for(let i=0;i<s.pohledy.length;i++)for(let j=0;j<i;j++){
      const a=s.pohledy[i],b=s.pohledy[j],A=a.a.k,B=b.a.k;
      if(Math.abs(a.uroven??0)>5 || Math.abs(b.uroven??0)>5)continue;
      const d=Math.hypot(A.x-B.x,A.z-B.z);
      if(d<3.6 || d<Math.max(a.a.rozptyl,b.a.rozptyl)*.73)continue;
      const od=Math.max(a.od,b.od),doK=Math.min(a.doK,b.doK),L=doK-od;
      if(L<4.2)continue;
      const px=Math.min(a.pix/(a.doK-a.od),b.pix/(b.doK-b.od));
      if(px*L<17)continue;
      const w=Math.min(21,L)*Math.min(16,px)*Math.min(1,d/5)/(1+(a.a.rozptyl+b.a.rozptyl)*.07);
      const stred=(od+doK)*.5;
      const n=Math.floor(Math.min(36,L)/krok);
      const h=(s.b.h || s.b.levels*3.4)-(s.b.silueta?.strecha||0);
      const y=h>3 && (h!==5 || s.b.mereni || s.b.openBuildings || s.b.dmp)?h:19;
      const m=Math.ceil(omez(y+(s.b.silueta?.strecha?0:1),5,26)/krok);
      list.push({s,a,b,n,m,od:stred-.5*n*krok,w,podrobne:podrobne && a.a.detail && b.a.detail});
    }
    list.sort((a,b)=>b.w-a.w);
    list.slice(0,podrobne?10:5).forEach((q,i)=>{q.w/=1+.42*i;vse.push(q)});
  }
  return vse.sort((a,b)=>b.w-a.w).slice(0,podrobne?96:32);
}

// Pro každý sloupec vracíme sloupcovou souřadnici a svislou perspektivu.
// Znovu kontrolujeme první průsečík, včetně míst uprostřed částečně zakryté zdi.
export function promitni(pohled,t,odPaty=false){
  const {a,stena:s,prvni}=pohled,{k}=a;
  const x=s.x+t*s.ux-k.x,z=s.z+t*s.uz-k.z;
  const vp=x*a.s-z*a.c,bok=x*a.c+z*a.s,r=Math.hypot(x,z);
  if(t<0 || t>s.L || !a.pano && vp<.4 || Math.abs(s.ux*z-s.uz*x)<.34*r)return;
  const u=.5*k.sirka+a.meritko*(a.pano?Math.atan2(bok,vp):bok/vp);
  const i=Math.floor(2*u);
  if(prvni[i]!==s || prvni[i-1] && prvni[i-1]!==s || prvni[i+1] && prvni[i+1]!==s)return;
  const polomer=a.pano?r:vp;
  const oko=a.oko-(odPaty?pohled.uroven??0:0);
  return {u,radek:y=>.5*k.vyska-a.meritkoY*(a.pano?Math.atan((y-oko)/polomer):(y-oko)/polomer)};
}

// Jas i barvu interpolujeme ještě v souřadnicích snímku. Nula v masce
// znamená chybějící měření. Do výpočtu nevstupuje jako černé okno.
export function vzorek(k,u,v){
  if(u<.5 || v<.5 || u>=k.sirka-.5 || v>=k.vyska-.5)return 0;
  const x=Math.floor(u-.5),y=Math.floor(v-.5),a=u-.5-x,b=v-.5-y;
  const i=4*(x+y*k.sirka),j=i+4*k.sirka,p=k.detail;
  const slozka=c=>(1-b)*((1-a)*p[i+c]+a*p[i+c+4])+b*((1-a)*p[j+c]+a*p[j+c+4]);
  const r=slozka(0),g=slozka(1),m=slozka(2);
  if((r+2*g+m)<58 || Math.min(r,g,m)>243 || m>(k.hd?117:150) && m>r+22 && m>g+5 ||
     g>38 && g>r*1.092 && g>m*1.14 || Math.max(r,g,m)-Math.min(r,g,m)>115)return 0;
  return ((r+.5)<<16)|((g+.5)<<8)|(m+.5);
}
export const jas=rgb=>((rgb>>16)+2*(rgb>>8&255)+(rgb&255))>>2;

// Jedna buňka měří 20 cm. V podrobném snímku se do ní může vejít
// několik lamel, spár i tenký rám. Pro registraci jejich jas zprůměrujeme.
function filtr(k,u,v,pol){
  const c=vzorek(k,u,v);
  if(!c || pol<.55)return c;
  const a=vzorek(k,u-pol,v-pol),b=vzorek(k,u+pol,v-pol);
  const d=vzorek(k,u-pol,v+pol),e=vzorek(k,u+pol,v+pol);
  if(!a || !b || !d || !e)return c;
  const slozka=i=>(4*(c>>i&255)+(a>>i&255)+(b>>i&255)+(d>>i&255)+(e>>i&255)+4)>>3;
  return slozka(16)<<16|slozka(8)<<8|slozka(0);
}

export function narovnej(q,p){
  const {n,m,od}=q;
  const k=p.a.k,barvy=new Int32Array(n*m),hodnoty=new Uint8Array(n*m);
  for(let i=0;i<n;i++){
    const a=promitni(p,od+(i+.5)*krok,true);
    if(!a)continue;
    for(let j=0;j<m;j++){
      const h=(j+.5)*krok;
      const rozliseni=a.radek(h-.5)-a.radek(h+.5);
      if(rozliseni<1.9)continue;
      const u=i+j*n;
      const rgb=p.a.detail?filtr(k,a.u,a.radek(h),Math.min(2.5,rozliseni*.059)):vzorek(k,a.u,a.radek(h));
      barvy[u]=rgb;hodnoty[u]=jas(rgb);
    }
  }
  return {barvy,hodnoty};
}
