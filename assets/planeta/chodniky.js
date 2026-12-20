import { omez, meze, vBudove } from './prostor.js?v=dab74465';

import { schodyTribuny } from './sport.js?v=dab74465';

const klic=(x,z)=>Math.floor(x/24)*65536+Math.floor(z/24);
function index(){
  const m=new Map();
  return {
    pridej(b,r=0){
      for(let i=Math.floor((b.x0-r)/24);i<=Math.floor((b.x1+r)/24);i++)
        for(let j=Math.floor((b.z0-r)/24);j<=Math.floor((b.z1+r)/24);j++) {
          const k=i*65536+j;
          if(!m.has(k))m.set(k,[]);
          m.get(k).push(b);
        }
    },
    v:(x,z)=>m.get(klic(x,z))
  };
}

function useky(p,vloz){
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],d=Math.hypot(u-x,v-z);
    if(d<.3) continue;
    vloz({x,z,dx:(u-x)/d,dz:(v-z)/d,d,x0:Math.min(x,u),x1:Math.max(x,u),z0:Math.min(z,v),z1:Math.max(z,v)},i);
  }
}

// Značka sidewalk:left / right závisí na směru čáry v původní mapě.
// Vektorová mapa smí pořadí bodů obrátit. Kontrolujeme i rovnoběžnost a
// skutečnou délku překryvu. Cyklostezka se nikdy nevydává za chodník.
export function rozlisChodniky(data) {
  const chodci=index(), udaje=index();
  for(const b of data.chodniky||[])useky(b.p,s=>udaje.pridej({...s,b},2));
  for(const t of data.roads){
    if(t.most || t.trida!=='path' || t.povrch==='unpaved' || !['footway','pedestrian'].includes(t.podtrida))continue;
    useky(t.p,s=>{
      const x=s.x+s.dx*s.d*.5,z=s.z+s.dz*s.d*.5;
      for(const q of udaje.v(x,z)||[]){
        if(q.b.typ!=='chodnik' || Math.abs(q.dx*s.dx+q.dz*s.dz)<.98)continue;
        if(Math.abs((x-q.x)*q.dz-(z-q.z)*q.dx)>1.3)continue;
        const u=(x-q.x)*q.dx+(z-q.z)*q.dz;
        if(u<-.6 || u>q.d+.6)continue;
        t.chodnik=true;
        if(q.b.sirka>=.7 && q.b.sirka<=7 && !t.sirkaZMapy){t.w=q.b.sirka;t.sirkaZMapy=true;}
        if(q.b.povrch)t.dlazdeni=q.b.povrch;
      }
      chodci.pridej(s,12);
    });
  }
  let oddelene=0;
  for(const t of data.roads){
    if(t.most || t.koleje || t.w<5 || t.trida==='path' || t.trida==='track' || t.povrch==='unpaved') continue;
    useky(t.p,(s,i)=>{
      const x=s.x+s.dx*s.d*.5,z=s.z+s.dz*s.d*.5,r=t.w/2;
      const pesi=t.bezPesich || ['motorway','trunk'].includes(t.trida) || t.podtrida==='parking_aisle'?0:1.53;
      let vlevo=pesi,vpravo=pesi;
      // Současně vykreslený chodník podél stejné silnice má přednost.
      const zprava=[],zleva=[];
      for(const q of chodci.v(x,z)||[]){
        const m=q.dx*s.dx+q.dz*s.dz;
        if(Math.abs(m)<.94)continue;
        const odkud=(q.x-s.x)*s.dx+(q.z-s.z)*s.dz,kam=odkud+m*q.d;
        const u=Math.max(0,Math.min(odkud,kam)),v=Math.min(s.d,Math.max(odkud,kam));
        if(v<=u)continue;
        const k=((x-q.x)*q.dz-(z-q.z)*q.dx)*Math.sign(m);
        if(Math.abs(k)<r-.25 || Math.abs(k)>r+3.45) continue;
        (k<0?zleva:zprava).push([u,v]);
      }
      // Krátký souběh u přechodu není náhradou chodníku v celé ulici.
      function soubeh(pole){
        let konec=0,delka=0;
        for(const [a,b] of pole.sort((a,b)=>a[0]-b[0])){
          delka+=Math.max(0,b-Math.max(konec,a));
          konec=Math.max(konec,b);
        }
        return delka>=Math.min(s.d*.42,16);
      }
      if(soubeh(zleva))vlevo=0;
      if(soubeh(zprava))vpravo=0;
      for(const q of udaje.v(x,z)||[]){
        if(q.b.typ!=='strana')continue;
        const m=q.dx*s.dx+q.dz*s.dz;
        if(Math.abs(m)<.98 || Math.abs((x-q.x)*q.dz-(z-q.z)*q.dx)>1.24) continue;
        const u=(x-q.x)*q.dx+(z-q.z)*q.dz;
        if(u<-.55 || u>q.d+.55) continue;
        const b=q.b.strana;
        if(b==='separate' || b==='no') vlevo=vpravo=0;
        if(b===(m>0?'left':'right')) vpravo=0;
        if(b===(m>0?'right':'left')) vlevo=0;
      }
      if(vlevo!==1.53 || vpravo!==1.53){
        (t.kraje??={})[i]=[vlevo,vpravo];
        if(pesi) oddelene++;
      }
    });
  }
  if(data.meta)data.meta.oddeleneChodniky=oddelene;
}

// Lokální okraj malého mola i sedadla v tribunách musí zůstat pochozí
// se stejnou výškou jako v trojúhelnících viditelných z terénu.
export function povrchArealu(data){
  const plochy=index();
  for(const b of data.mola||[])plochy.pridej(b);
  for(const t of data.tribuny||[]){
    const hrany=t.hrany;
    for(let i=0;i<hrany.length;i++){
      const [a,b]=hrany[i],[c,d]=hrany[(i+1)%hrany.length];
      const p=[a,b,d,c];
      plochy.pridej({p,...meze(p),t,n:schodyTribuny(t,i),vchod:i%10===4});
    }
  }
  function vzd(x,z,[a,b],[u,v]){
    const dx=u-a,dz=v-b,f=omez(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
    return Math.hypot(x-a-dx*f,z-b-dz*f);
  }
  return (x,z)=>{
    const pole=plochy.v(x,z);
    if(!pole)return -Infinity;
    let v=-Infinity;
    for(const b of pole) {
      if(x<b.x0||x>b.x1||z<b.z0||z>b.z1||!vBudove(b,x,z))continue;
      if(!b.t){v=Math.max(v,b.y);continue;}
      const [a,r,s,c]=b.p;
      const d=vzd(x,z,a,c),f=d/(d+vzd(x,z,r,s)||1);
      const schod=Math.floor(f*b.n);
      if(!b.vchod || schod>=b.n*.4) v=Math.max(v,b.t.zaklad+b.t.vyska*schod/b.n);
    }
    return v;
  };
}
