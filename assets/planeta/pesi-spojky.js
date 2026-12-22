// Krátký pěší tunel se může na rozhraní dlaždic rozpadnout. Sjednotíme
// jen dvě větve pokračující v témže směru. ID sama nestačí, po agregaci
// v mapě je sdílejí i vzdálené spojky.
import { typ } from './ctvrt.js?v=7eec9d6c';
import { vBudove } from './prostor.js?v=7eec9d6c';

export function celeSpojky(tunely,konce,klic){
  const vetve=new Map();
  for(const t of tunely){
    if(t.zakaz || t.bezPesich || t.p.length<2) continue;
    for(const a of [t.p[0],t.p.at(-1)]){
      const k=klic(a);
      if(!vetve.has(k)) vetve.set(k,[]);
      vetve.get(k).push(t);
    }
  }
  const cele=[];
  for(const t of tunely){
    if(t.zakaz || t.bezPesich || t.p.length<2) continue;
    const zacatek=konce.has(klic(t.p[0])),konec=konce.has(klic(t.p.at(-1)));
    if(zacatek && konec){ cele.push(t); continue; }
    if(!zacatek && !konec) continue;
    const p=zacatek ? t.p.slice() : t.p.slice().reverse();
    let pred=t;
    for(let i=0;i<4;i++){
      const k=klic(p.at(-1)),casti=vetve.get(k);
      if(casti?.length!==2) break;
      const dalsi=casti.find(v=>v!==pred);
      if(!dalsi) break;
      const a=klic(dalsi.p[0])===k ? dalsi.p : dalsi.p.slice().reverse();
      p.push(...a.slice(1));
      if(p.length>14) break;
      const konec=klic(p.at(-1));
      if(konce.has(konec)){
        if(klic(p[0])<konec) cele.push({...t,p});
        break;
      }
      pred=dalsi;
    }
  }
  return cele;
}

const panel=d=>d.arch===typ.bytovy || d.arch===typ.letovisko || d.bytovy;
export function vodorovny(d){
  return !d.zed && (panel(d) || !d.stit && d.vyska>8);
}

// Když pěšina nemá značku tunelu, musí existovat jediný spojitý úsek
// přes celou šířku obytného bloku a dvě téměř kolmá ústí. Dvě cesty
// končící u opačných vchodů takový doklad neposkytují.
function prurez(d,x,z,dx,dz,L){
  const p=d.p, rezy=[];
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[u,v]=p[i];
    const s=(a-x)*dz-(b-z)*dx,t=(u-x)*dz-(v-z)*dx;
    if((s>0)===(t>0)) continue;
    const l=Math.hypot(u-a,v-b);
    if(Math.abs(s-t)<l*.89 || Math.min(Math.abs(s),Math.abs(t))<1.46) return;
    rezy.push((a-x)*dx+(b-z)*dz+s/(s-t)*((u-a)*dx+(v-b)*dz));
  }
  if(rezy.length!==2) return;
  const od=Math.min(...rezy),doK=Math.max(...rezy);
  if(od<1.6 || doK>L-1.6 || doK-od<5 || doK-od>23) return;
  const p0=[x+dx*od,z+dz*od],p1=[x+dx*doK,z+dz*doK];
  if(vBudove(d,(p0[0]+p1[0])/2,(p0[1]+p1[1])/2)) return [p0,p1];
}

// Týž chodník bývá rozdělen uzly pro povrch nebo vstup. Sjednotíme
// pouze sousední části jediné lomené čáry, bez přemostění chybějících dat.
function primeUseky(body){
  if(body.length<=2)return body;
  const pole=[body[0]];
  let j=0;
  for(let i=2;i<body.length;i++){
    const [x,z]=body[j],[u,v]=body[i];
    const dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
    let uzavri=i-j>16 || l>178 || l<.12;
    for(let k=j+1;k<i && !uzavri;k++){
      const a=body[k][0]-x,b=body[k][1]-z;
      const t=a*dx+b*dz;
      if(t<0 || t>l*l || Math.abs(a*dz-b*dx)>.39*l)uzavri=true;
    }
    if(uzavri){j=i-1;pole.push(body[j]);}
  }
  pole.push(body.at(-1));
  return pole;
}

export function presBlok(domy,trasy){
  const bunky=new Map(),klic=(x,z)=>Math.floor(x/48)*256+Math.floor(z/48);
  for(const d of domy){
    if(!panel(d) || d.podchod || d.zed || d.diry?.length || d.p.length>120 || d.vyska<9 ||
      d.x1-d.x0>320 || d.z1-d.z0>320) continue;
    for(let x=Math.floor(d.x0/48);x<=Math.floor(d.x1/48);x++)
      for(let z=Math.floor(d.z0/48);z<=Math.floor(d.z1/48);z++){
        const k=x*256+z;
        if(!bunky.has(k)) bunky.set(k,[]);
        bunky.get(k).push(d);
      }
  }
  const cesty=[];
  if(!bunky.size) return cesty;
  let rozpocet=82000;
  for(const t of trasy){
    if(t.trida!=='path' || !(t.w>0) || t.zakaz || t.bezPesich || t.most || t.koleje || t.w>4 ||
       !['footway','pedestrian','path'].includes(t.podtrida)) continue;
    const p0=primeUseky(t.p);
    for(let i=1;i<p0.length;i++){
      const [x,z]=p0[i-1],[u,v]=p0[i],L=Math.hypot(u-x,v-z);
      if(L<8.2 || L>180) continue;
      const dx=(u-x)/L,dz=(v-z)/L,proverene=new Set();
      for(let j=3;j<L-3;j+=4){
        const misto=bunky.get(klic(x+dx*j,z+dz*j));
        if(!misto) continue;
        for(const d of misto){
          if(--rozpocet<=0 || cesty.length>=96) return cesty;
          if(proverene.has(d)) continue;
          proverene.add(d);
          const p=prurez(d,x,z,dx,dz,L);
          if(p) cesty.push({...t,p,prurez:d});
        }
      }
    }
  }
  return cesty;
}

// Kolizní model vede osu skrz celý půdorys. U konkávního domu se tedy
// nesmí do její prodloužené dráhy vrátit další křídlo téže stavby.
export function druheKridlo(p,x,z,dx,dz,delka,r){
  if(p.length<=4) return false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[u,v]=p[i];
    const l=-(a-x)*dz+(b-z)*dx,k=-(u-x)*dz+(v-z)*dx;
    if(Math.min(l,k)>=r || Math.max(l,k)<=-r) continue;
    const s=(a-x)*dx+(b-z)*dz,t=(u-x)*dx+(v-z)*dz;
    const mimo=q=>q< -3 || q>delka+3;
    if(Math.abs(l)<=r && mimo(s) || Math.abs(k)<=r && mimo(t)) return true;
    for(const okraj of [-r,r]){
      if((l-okraj)*(k-okraj)<0 && mimo(s+(t-s)*(okraj-l)/(k-l))) return true;
    }
  }
  return false;
}
