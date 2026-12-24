import { povrch } from './prostor.js?v=ca992a1f';
import { hloubkaVody } from './spad.js?v=ca992a1f';

// U konce nosné konstrukce se vektorové čáry mohou lišit o několik
// pixelů zdroje. Připojujeme jen dvě čelní ukončení stejného druhu.
// Nikdy nebereme nejbližší silnici nebo příčnou cestu pod mostem.
export function predmosti(data) {
  const {roads}=data;
  if(!roads?.some(t=>t.most && !t.koleje))return;
  const h=povrch(data),v=hloubkaVody(data);
  const zem=(x,z)=>h(x,z)>0 && !(v?.(x,z)>0);
  const klic=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);
  const konce=new Map(),mosty=[];
  for(const t of roads) {
    if(t.tunel || t.koleje || !t.w || t.p.length<2)continue;
    for(const zacatek of [true,false]){
      const [x,z]=zacatek?t.p[0]:t.p.at(-1),[u,w]=zacatek?t.p[1]:t.p.at(-2);
      const delka=Math.hypot(u-x,w-z);
      if(delka<.05 || Math.max(Math.abs(x),Math.abs(z))>=1278)continue;
      const bod={t,zacatek,x,z,dx:(x-u)/delka,dz:(z-w)/delka};
      const k=klic(x,z);
      if(!konce.has(k))konce.set(k,[]);
      konce.get(k).push(bod);
      if(t.most)mosty.push(bod);
    }
  }
  const napojene=[];
  let pocet=0;
  for(const {t,zacatek,x,z,dx,dz} of mosty) {
    const k=klic(x,z),sucho=zem(x,z);
    let cil,cena=Infinity,spoj=false;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const skupina=konce.get(k+i*65536+j);
      if(!skupina)continue;
      for(const b of skupina){
        if(t===b.t)continue;
        const u=b.x-x,w=b.z-z,d=Math.hypot(u,w);
        if(b.t.most){
          if(d<.58)spoj=true;
          continue;
        }
        if((t.trida==='path')!==(b.t.trida==='path') ||
          d>=(sucho?3.5:7.8) || d>=cena || !zem(b.x,b.z))continue;
        if(d>.34) {
          const napric=Math.abs(u*dz-w*dx);
          if(u*dx+w*dz<.72*d || napric>.9 || dx*b.dx+dz*b.dz>-.75 ||
             Math.abs(u*b.dz-w*b.dx)>1.1)continue;
          if(sucho && Math.abs(h(x,z)-h(b.x,b.z))>.8+d*.2)continue;
        }
        cil=b;cena=d;
      }
    }
    if(!cil || spoj && cena>.34)continue;
    (t.doseda??=[false,false])[zacatek?0:1]=true;
    if(dx*cil.dx+dz*cil.dz<-.78 && cil.t.podtrida!=='steps') {
      const [a,b]=zacatek?t.p.at(-1):t.p[0];
      // Zatáčka na mostě má jinou tečnu než spojnice obou konců.
      if(Math.abs((x-a)*dz-(z-b)*dx)<6)napojene.push({t,x:cil.x,z:cil.z,dx,dz,cil,d:Math.hypot(a-x,b-z)+cena});
    }
    if(cena<=.09)continue;
    if(zacatek)t.p.unshift([cil.x,cil.z]);
    else t.p.push([cil.x,cil.z]);
    pocet++;
  }
  if(napojene.length)data.predmosti=napojene;
  if(data.meta)data.meta.pripojeneMosty=pocet;
}
