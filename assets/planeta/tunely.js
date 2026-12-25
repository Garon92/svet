import { omez, povrch } from './prostor.js?v=bfd31c0c';
import { spojDrahy } from './vedeni.js?v=bfd31c0c';

const vzd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const klic=([x,z])=>Math.round(x*2)+'/'+Math.round(z*2);
const delka=p=>p.reduce((s,q,i)=>s+(i?vzd(p[i-1],q):0),0);

// Na horském úbočí může krátký otevřený mezikus mezi dvěma tunely
// zdědit výšku skály vysoko nad vozovkou. Spojíme je pouze při zjevně
// nesjízdném sklonu, dvou jednoznačných napojeních a bez křižovatky.
function galerie(osy,ulice,h){
  const spoje=[];
  for(const a of osy)for(const strana of [0,-1]){
    const bod=a.p.at(strana), c=ulice.get(klic(bod));
    if(c?.length!==1)continue;
    const t=c[0],p=t.p;
    if(t.trida!==a.druh || delka(p)>73 || t.most)continue;
    const q=vzd(p[0],bod)<.6?p:p.slice().reverse();
    const konec=q.at(-1);
    if(ulice.get(klic(konec))?.length!==1)continue;
    const sousedi=osy.filter(b=>b!==a && b.druh===a.druh &&
      (vzd(konec,b.p[0])<.52 || vzd(konec,b.p.at(-1))<.52));
    if(sousedi.length!==1)continue;
    const b=sousedi[0];
    if(a.spojeno||b.spojeno)continue;
    const u=strana?a.p:a.p.slice().reverse(), v=vzd(konec,b.p[0])<.52?b.p:b.p.slice().reverse();
    const y=h(...u[0]),z=h(...v.at(-1)),w=h(...bod);
    if(Math.abs(w-y)<Math.max(14,.29*delka(u)) || Math.abs(w-z)<Math.max(14,.29*delka(v)))continue;
    spoje.push({p:u.concat(q.slice(1,-1),v),druh:a.druh,mezi:t});
    a.spojeno=b.spojeno=true;
  }
  return osy.filter(a=>!a.spojeno).concat(spoje);
}

// Výškopis zpravidla měří skálu nad ústím. Prvních několik metrů
// vozovky může kvůli tomu končit schodem, i když uvnitř je sklon malý.
// Vycházíme z navazující silnice, omezíme podélný i příčný sklon
// a necháme terén přejít do obou svahů až mimo jízdní pruh.
function napojUsti({size,step,heights,hloubky,cover},teren,a,r,smer,cesta){
  const stred=(size-1)/2;
  const p=vzd([a.x,a.z],cesta.p[0])<.6?cesta.p:cesta.p.slice().reverse();
  let u=smer*a.u,v=smer*a.v;
  const dalsi=p.find(b=>vzd(p[0],b)>13);
  if(dalsi){
    const l=vzd(p[0],dalsi), dx=(dalsi[0]-p[0][0])/l,dz=(dalsi[1]-p[0][1])/l;
    if(dx*u+dz*v>.82){u=dx;v=dz;}
  }
  let dosah=0;
  for(let i=1;i<p.length && dosah<32;i++){
    const dx=p[i][0]-a.x,dz=p[i][1]-a.z;
    const d=dx*u+dz*v;
    if(d<=dosah || Math.abs(dx*v-dz*u)>Math.max(.26*d,r))break;
    dosah=d;
  }
  dosah=Math.min(32,dosah);
  if(dosah<11)return;
  const y=teren(a.x,a.z),cil=teren(a.x+dosah*u,a.z+dosah*v);
  if(cil<1 || Math.abs(cil-y)>16)return;
  const sklon=omez((cil-y)/dosah,-.115,.115);
  const usti=cil-sklon*dosah;
  const okoli=r+step*.94, rozsah=Math.ceil((dosah+okoli)/step)+1;
  const ix=Math.round(a.x/step+stred),iz=Math.round(a.z/step+stred);
  for(let i=ix-rozsah;i<=ix+rozsah;i++)for(let j=iz-rozsah;j<=iz+rozsah;j++){
    if(i<0||i>=size||j<0||j>=size)continue;
    const k=j*size+i;
    if(heights[k]<.5 || hloubky?.[k]>0 || cover?.[k]===80)continue;
    const x=(i-stred)*step-a.x,z=(j-stred)*step-a.z;
    const t=x*u+z*v,bok=Math.abs(x*v-z*u);
    if(bok>okoli || t>dosah || t< -28)continue;
    const cil=usti+sklon*Math.max(0,t);
    if(t< -step && heights[k]>cil)continue;
    const sila=omez((okoli-bok)/(step*.56),0,1)*omez((dosah-t)/10,0,1)*omez((28+t)/12,0,1);
    heights[k]+=sila*omez(cil-heights[k],-12,16);
  }
}

export const STROP=5.1;
export const TLOUSTKA=.68;

export function tunely(data) {
  const vstup=data.vedeni?.filter(a=>a.typ==='tunel');
  if(!vstup?.length)return [];
  const ulice=new Map(), h=povrch(data);
  for(const a of data.roads){
    if(a.koleje || a.trida==='path' || a.w<3.2 || a.p.length<2)continue;
    for(const bod of [a.p[0],a.p.at(-1)]){
      const k=klic(bod);
      if(!ulice.has(k))ulice.set(k,[]);
      ulice.get(k).push(a);
    }
  }
  const vystup=[];
  for(const {p,druh,mezi} of galerie(spojDrahy(vstup),ulice,h)){
    const d=delka(p);
    if(d<26||d>1970||vystup.length>=22)continue;
    const kraj=bod=>ulice.get(klic(bod))?.find(t=>t.trida===druh && !t.most);
    const a=kraj(p[0]),b=kraj(p.at(-1));
    if(!a||!b || a===b)continue;
    const y=h(...p[0])+.046, z=h(...p.at(-1))+.046;
    if(Math.min(y,z)<1.4 || Math.abs(y-z)>.125*d)continue;
    const r=omez(.25*(a.w+b.w)+.64,2.7,7.6);
    let krok=0,nad=0,pod=0,chyba=false;
    const q=[];
    const osa=[];
    for(const bod of p)if(!osa.length||vzd(osa.at(-1),bod)>.6)osa.push(bod);
    if(osa.length<2)continue;
    osa[osa.length-1]=p.at(-1);
    for(let i=1;i<osa.length;i++){
      const A=osa[i-1], B=osa[i], l=vzd(A,B), n=Math.ceil(l/7);
      const dx=(B[0]-A[0])/l,dz=(B[1]-A[1])/l;
      if(q.length){
        // Společný příčný řez v zatáčce bez díry mezi dvěma úseky.
        const m=q.at(-1),j=1+dx*m.u+dz*m.v;
        if(j<1.78){chyba=true;break;}
        m.u=(m.u+dx)/j;m.v=(m.v+dz)/j;
      }
      for(let j=i>1?1:0;j<=n;j++){
        const s=l*j/n, X=A[0]+s*dx,Z=A[1]+s*dz,Y=y+(z-y)*(krok+s)/d;
        const rozdil=h(X,Z)-Y;
        if(rozdil>4)nad+=l/n;
        if(rozdil< -1.65 && Math.min(krok+s,d-krok-s)>24)pod+=l/n;
        if(Math.abs(X)>1230 || Math.abs(Z)>1230 || rozdil< -6)chyba=true;
        q.push({x:X,z:Z,y:Y,u:dx,v:dz,t:krok+s});
      }
      krok+=l;
    }
    // V rovině může jít o podjezd pod silnicí či domem s neznámou
    // niveletou. Nezvedáme tu novou stavbu před okolními domy.
    if(chyba||nad<.26*d || pod>10)continue;
    if(mezi){
      const i=data.roads.indexOf(mezi);
      if(i<0)continue;
      data.roads.splice(i,1);
    }
    napojUsti(data,h,q[0],r,-1,a);
    napojUsti(data,h,q.at(-1),r,1,b);
    vystup.push({q,r,galerie:!!mezi});
  }
  // Souběžné tubusy mohou sdílet krajní buňky výškopisu.
  for(const {q} of vystup){
    const a=q[0], b=q.at(-1);
    const y=h(a.x,a.z)+.046, z=h(b.x,b.z)+.046;
    for(const bod of q)bod.y=y+(z-y)*bod.t/b.t;
  }
  if(data.meta)data.meta.tunely=vystup.length;
  return vystup;
}

// Levá a pravá hrana jsou shodné pro fyziku, okraj výřezu i stěny.
export const bodTunelu=(a,w,h)=>[a.x+a.v*w,a.y+h,a.z-a.u*w];
export function usekTunelu(a,b,r) {
  const d=b.t-a.t,dx=(b.x-a.x)/d,dz=(b.z-a.z)/d;
  return {a,b,r,d,dx,dz,dy:(b.y-a.y)/d};
}
export function steny({a,b,r,dx,dz,dy}){
  // Kladná hodnota znamená vnitřek. Čelní řezy procházejí osami
  // krajních průřezů, tedy i na lomu na sebe beze spáry navážou.
  return [
    (x,y,z)=>a.u*(x-a.x)+a.v*(z-a.z),
    (x,y,z)=>b.u*(b.x-x)+b.v*(b.z-z),
    (x,y,z)=>r-(x-a.x)*dz+(z-a.z)*dx,
    (x,y,z)=>r+(x-a.x)*dz-(z-a.z)*dx,
    (x,y,z)=>a.y+STROP+.19+dy*((x-a.x)*dx+(z-a.z)*dz)-y,
    (x,y,z)=>y-a.y+.25-dy*((x-a.x)*dx+(z-a.z)*dz)
  ];
}

export function uvnitrTunelu(tunely){
  if(!tunely?.length)return;
  const sit=new Map(),k=x=>Math.floor(x/24);
  for(const {q,r} of tunely)for(let i=1;i<q.length;i++){
    const a=q[i-1],b=q[i],s=usekTunelu(a,b,r);
    for(let x=k(Math.min(a.x,b.x)-r-2);x<=k(Math.max(a.x,b.x)+r+2);x++)
      for(let z=k(Math.min(a.z,b.z)-r-2);z<=k(Math.max(a.z,b.z)+r+2);z++){
        const id=x*2048+z;
        if(!sit.has(id))sit.set(id,[]);
        sit.get(id).push(s);
      }
  }
  return (x,z,y,presah=0)=>{
    const pole=sit.get(k(x)*2048+k(z));
    if(!pole)return;
    for(const {a,b,r,d,dx,dz,dy} of pole){
      const u=x-a.x,v=z-a.z;
      const w=Math.abs(u*dz-v*dx);
      if(w>r+TLOUSTKA+presah || a.u*u+a.v*v<-.00001 || b.u*(x-b.x)+b.v*(z-b.z)>.00001)continue;
      const h=a.y+dy*omez(u*dx+v*dz,0,d);
      if(y<h-1.6)continue;
      return {h,bok:w-r,strop:h+STROP,vrch:h+STROP+TLOUSTKA};
    }
  };
}
