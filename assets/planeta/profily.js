// Jediný upravený terén je společný budovám, vozovce, chůzi i kolejím.
// Příčný sklon korigujeme vůči kolmému průmětu na osu konkrétní trasy.
// Podélně tlumíme změny sklonu. I strmá přímá rampa má nulovou křivost.
import { omez, povrch } from './prostor.js?v=dab74465';

function vzorky(p,krok,h,voda) {
  const x=[],z=[],y=[],d=[],rohy=[0];
  function pridej(u,v) {
    const vyska=h(u,v);
    if(x.length) d.push(Math.hypot(u-x.at(-1),v-z.at(-1)));
    x.push(u); z.push(v);
    y.push(vyska>.01 && !(voda?.(u,v)>0) ? vyska : NaN);
  }
  pridej(...p[0]);
  for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[u,v]=p[i],dx=u-a,dz=v-b;
    const delka=Math.hypot(dx,dz);
    if(delka<.06) { rohy.push(x.length-1); continue; }
    const pocet=Math.ceil(delka/krok);
    for(let j=1;j<=pocet;j++) pridej(a+dx*j/pocet,b+dz*j/pocet);
    rohy.push(x.length-1);
  }
  return {x,z,y,d,rohy};
}

// Střed úseku rozděleného v libovolném poměru. Vliv protějších
// sousedů je nepřímo úměrný jejich vzdálenosti, ne počtu bodů z mapy.
function plynule({y,d},pruchodu) {
  const dalsi=y.slice();
  for(let n=0;n<pruchodu;n++) {
    for(let i=1;i<d.length;i++){
      const v=(y[i-1]*d[i]+y[i+1]*d[i-1])/(d[i]+d[i-1]);
      if(Number.isFinite(v)) dalsi[i]=y[i]+.67*(v-y[i]);
    }
    for(let i=1;i<d.length;i++) y[i]=dalsi[i];
  }
}

// Koleje pokračují i přes hranice jednotlivých linií. Na spojích
// vyrovnáme sousední výšky v obou směrech včetně větví výhybky.
function vyrovnejKoleje(trate,lozeni=false) {
  const spoje=new Map();
  for(const s of trate) {
    const {x,z,y}=s;
    s.uzly=[];
    for(let i=0;i<y.length;i++) {
      if(!Number.isFinite(y[i])) continue;
      const k=Math.round(x[i]*4)*32768+Math.round(z[i]*4);
      const u=spoje.get(k) || {h:y[i],suma:0,w:0,mez:-Infinity};
      if(lozeni) u.mez=Math.max(u.mez,s.mez[i]);
      spoje.set(k,u);
      s.uzly[i]=u;
    }
  }
  for(const s of trate) {
    const {d,uzly}=s;
    for(let i=0;i<d.length;i++){
      const a=uzly[i],b=uzly[i+1];
      if(!a || !b || a===b) continue;
      (a.vedle??=[]).push([b,1/d[i]]);
      (b.vedle??=[]).push([a,1/d[i]]);
    }
  }
  const uzly=[...spoje.values()].filter(s=>s.vedle?.length>1);
  for(const s of uzly) s.w=s.vedle.reduce((s,v)=>s+v[1],0);
  for(let j=0;j<(lozeni?32:68);j++) {
    for(const s of uzly) {
      let v=0;
      for(const [b,w] of s.vedle) v+=b.h*w;
      s.suma=Math.max(s.mez,s.h+.77*(v/s.w-s.h));
    }
    for(const s of uzly) s.h=s.suma;
  }
  for(const s of trate) for(let i=0;i<s.y.length;i++) if(s.uzly[i]) s.y[i]=s.uzly[i].h;
}

// Obě kolejnice mají shodnou podélnou křivku. Překontrolujeme profil
// po opravě terénu, aby kolejnice nezmizela ve svahu mezi dvěma uzly.
function loze(trate,teren) {
  for(const s of trate) {
    const {x,z,y,d}=s;
    s.mez=[];
    for(let i=0;i<y.length;i++) {
      if(!Number.isFinite(y[i])) continue;
      const j=Math.min(i,d.length-1);
      const dx=.84*(x[j+1]-x[j])/d[j],dz=.84*(z[j+1]-z[j])/d[j];
      const h=teren(x[i],z[i]);
      const nad=Math.max(teren(x[i]+dz,z[i]-dx),teren(x[i]-dz,z[i]+dx));
      s.mez[i]=Math.max(h-.032,nad-.072);
      y[i]=h;
    }
  }
  vyrovnejKoleje(trate,true);
  for(const {trasa,rohy,y} of trate) {
    const vysky=[];
    for(let i=1;i<rohy.length;i++) {
      if(rohy[i-1]===rohy[i]) continue;
      const segment=y.slice(rohy[i-1],rohy[i]+1);
      if(segment.every(Number.isFinite)) vysky[i]=new Float32Array(segment);
    }
    if(vysky.length) trasa.loze=vysky;
  }
}

export function profily(data) {
  const {roads,size:n,heights:h,step,cover,meta,hloubky}=data;
  if(!meta || meta.zaloha || !roads?.length || !cover) return;
  const teren=povrch(data),voda=hloubky && povrch({size:n,step,heights:hloubky});
  const soucet=new Float32Array(h.length),vaha=new Float32Array(h.length),sila=new Float32Array(h.length);
  const sx=new Float32Array(h.length),sz=new Float32Array(h.length);
  const c=(n-1)/2;
  const trat=[];
  function otiskni({x,z,y,d},r,vlak,pesky) {
    const rameno=r+step*(vlak?1.95:1.55), rr=rameno*rameno;
    const plne=r+step*(vlak?1:.53);
    const prednost=vlak?24:pesky?1:2.1;
    const mez=vlak?7:pesky?4.7:5.6;
    for(let i=0;i<d.length;i++) {
      const a=x[i], b=z[i],u=x[i+1],v=z[i+1];
      const zac=y[i],dy=y[i+1]-zac;
      if(!Number.isFinite(dy)) continue;
      const dx=u-a,dz=v-b,k=1/(d[i]*d[i]);
      const i0=Math.max(0,c+Math.ceil((Math.min(a,u)-rameno)/step));
      const i1=Math.min(n-1,c+Math.floor((Math.max(a,u)+rameno)/step));
      const j0=Math.max(0,c+Math.ceil((Math.min(b,v)-rameno)/step));
      const j1=Math.min(n-1,c+Math.floor((Math.max(b,v)+rameno)/step));
      for(let j=j0;j<=j1;j++) for(let l=i0;l<=i1;l++) {
        const id=l+n*j;
        if(h[id]<=0 || cover[id]===80) continue;
        const rx=(l-c)*step-a,rz=(j-c)*step-b;
        const t=(dx*rx+dz*rz)*k;
        const rezerva=Math.min(.52,(vlak?3.5:1.55)/d[i]);
        if(t< -rezerva || t>1+rezerva) continue;
        const qx=dx*t-rx,qz=dz*t-rz,d2=qx*qx+qz*qz;
        if(d2>=rr) continue;
        const m=omez((rameno-Math.sqrt(d2))/(rameno-plne),0,1);
        const s=m*m*(3-2*m);
        const w=s*prednost/(1+2*d2/rr);
        const delta=zac+dy*t-h[id];
        soucet[id]+=w*omez(delta,-mez,mez);
        vaha[id]+=w;
        sila[id]=Math.max(sila[id],s);
        sx[id]+=w*step*dx*dy*k;
        sz[id]+=w*step*dz*dy*k;
      }
    }
  }
  for(const t of roads) {
    if(t.most || t.tunel || t.podtrida==='steps' || t.p.length<2 || !(t.w>0)) continue;
    const vlak=t.koleje,pesky=t.trida==='path' || t.w<3.2;
    const s=vzorky(t.p,vlak?5:7,teren,voda);
    if(!s.d.length) continue;
    if(vlak) { s.trasa=t; trat.push(s); continue; }
    plynule(s,pesky?4:8);
    otiskni(s,Math.min(11,t.w*.5),false,pesky);
  }
  if(trat.length) {
    vyrovnejKoleje(trat);
    for(const s of trat) otiskni(s,1.9,true,false);
  }
  const cil=new Float32Array(h);
  for(let k=0;k<h.length;k++) if(vaha[k]) {
    cil[k]+=sila[k]*soucet[k]/vaha[k];
    sx[k]/=vaha[k]; sz[k]/=vaha[k];
  }
  // Souběžné koleje, oblouky a křižovatky promítají do jednoho
  // trojúhelníku několik profilů. Srovnáme jejich rozdíly, přitom
  // požadujeme podélnou derivaci profilu, ne vodorovnou plochu.
  for(let j=0;j<5;j++) {
    for(let i=n+1;i<h.length-n-1;i++) {
      if(!sila[i] || i%n===0 || i%n===n-1) continue;
      const l=sila[i-1],r=sila[i+1],a=sila[i-n],b=sila[i+n];
      const z=cil[i];
      const x=l*(cil[i-1]+.5*(sx[i]+sx[i-1])-z)+r*(cil[i+1]-.5*(sx[i]+sx[i+1])-z);
      const y=a*(cil[i-n]+.5*(sz[i]+sz[i-n])-z)+b*(cil[i+n]-.5*(sz[i]+sz[i+n])-z);
      soucet[i]=sila[i]*(x+y)*(vaha[i]>8?.063:.129);
    }
    for(let i=n+1;i<h.length-n-1;i++) if(sila[i] && i%n!==0 && i%n!==n-1) cil[i]+=soucet[i];
  }
  let pocet=0;
  for(let k=0;k<h.length;k++) if(vaha[k]) {
    const puvodni=h[k];
    let uprava=Math.max(Math.min(.27,puvodni),cil[k]);
    // Místní břeh musí dál protínat stejnou hladinu, i když se
    // v jeho těsné blízkosti nachází cesta.
    if(hloubky) for(const d of [1,-1,n,-n,1-n,n-1]) {
      const i=k+d;
      if(cover[i]!==80 || Math.abs(i%n-k%n)>1) continue;
      const hladina=puvodni+hloubky[k];
      uprava=Math.max(uprava,hladina+.12);
      hloubky[k]=hladina-uprava;
      break;
    }
    h[k]=uprava;
    if(Math.abs(uprava-puvodni)>.04) pocet++;
  }
  if(pocet) meta.profily=pocet;
  if(trat.length) loze(trat,teren);
}
