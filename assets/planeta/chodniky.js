import { omez, meze, vBudove } from './prostor.js?v=0e2abc97';

import { schodyTribuny } from './sport.js?v=0e2abc97';
import { vyskaMola } from './nalodeni.js?v=0e2abc97';
import { BYDLENI, AREAL } from './puda.js?v=0e2abc97';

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

// Na nezastavěném úbočí, v lese ani mezi poli nedovozujeme městský
// chodník ze samotné šířky asfaltu. Pozemek, blízká zástavba a předmostí
// mají přednost. Silnice na snímku někdy sama vypadá jako zástavba,
// proto WorldCover odečítáme s odstupem po obou stranách.
function okoliUlice({size:n,step,cover,uziti,buildings,roads,meta}) {
  if(!cover || !n || !step || !buildings || meta?.zaloha)return ()=>true;
  const c=(n-1)/2, okoli=new Uint8Array(n*n);
  const polomer=Math.ceil(47/step);
  const klic=(x,z)=>{
    const i=c+Math.round(x/step),j=c+Math.round(z/step);
    return i<0 || j<0 || i>=n || j>=n?-1:i+j*n;
  };
  for(let i=0;i<okoli.length;i++) if(uziti?.[i]===BYDLENI || uziti?.[i]===AREAL ||
    cover[i]===102)okoli[i]=polomer;
  function pridej([x,z]) {
    const k=klic(x,z);
    if(k>=0)okoli[k]=polomer;
  }
  for(const b of buildings)for(const p of b.p||[])pridej(p);
  for(const t of roads)if(t.most && !t.koleje && t.p?.length) {
    pridej(t.p[0]);pridej(t.p.at(-1));
  }
  for(let i=0;i<okoli.length;i++) {
    const x=i%n;
    if(x)okoli[i]=Math.max(okoli[i],okoli[i-1]-1);
    if(i>=n)okoli[i]=Math.max(okoli[i],okoli[i-n]-1);
  }
  for(let i=okoli.length-1;i>=0;i--) {
    const x=i%n;
    if(x<n-1)okoli[i]=Math.max(okoli[i],okoli[i+1]-1);
    if(i<okoli.length-n)okoli[i]=Math.max(okoli[i],okoli[i+n]-1);
  }
  return (s,r)=>{
    const pocet=Math.min(32,Math.ceil(s.d/35));
    let mestske=0;
    for(let i=0;i<=pocet;i++){
      const x=s.x+s.dx*s.d*i/pocet,z=s.z+s.dz*s.d*i/pocet;
      if(okoli[klic(x,z)])return true;
      for(const v of [-1,1]) {
        const k=klic(x+s.dz*v*(r+18),z-s.dx*v*(r+18));
        if(cover[k]===50)mestske++;
      }
    }
    return mestske>=Math.max(2,pocet*.36);
  };
}

// Dlouhá přímka může vést z obce několik set metrů mezi poli.
// Dělíme jen úseky, na nichž se skutečně mění okolí. Délka, směr
// i spojení ulice zůstávají stejné pro dopravu a kolize.
function hraniceObce(t,vObci) {
  if(t.kraje || t.bezPesich || t.trida==='motorway' || t.trida==='trunk' ||
     t.chodnikZMapy?.every(Boolean) || t.podtrida==='parking_aisle')return;
  const p=t.p, dopln=new Map();
  useky(p,(s,i)=>{
    if(s.d<96)return;
    const n=Math.ceil(s.d/42),d=s.d/n;
    let obec;
    for(let j=0;j<n;j++){
      const x=s.x+s.dx*j*d,z=s.z+s.dz*j*d;
      const stav=vObci({x,z,dx:s.dx,dz:s.dz,d},t.w*.5);
      if(j && stav!==obec) {
        if(!dopln.has(i))dopln.set(i,[]);
        dopln.get(i).push([x,z]);
      }
      obec=stav;
    }
  });
  if(dopln.size)t.p=p.flatMap((bod,i)=>dopln.has(i)?[...dopln.get(i),bod]:[bod]);
}

// Obě poloviny rozdělené silnice se v mapě vedou jako jednosměrky.
// Uprostřed by automatický chodník překrýval protisměrný jízdní pruh.
// Nestačí blízkost na křižovatce. Vyžadujeme i souběh po většině úseku.
function deliciPasy(roads){
  const osy=index();
  for(const t of roads){
    if(!t.jednosmerka || t.most || !['motorway','primary','secondary','trunk','tertiary'].includes(t.trida))continue;
    useky(t.p,q=>osy.pridej({...q,t},18));
  }
  return (t,s,x,z)=>{
    if(!t.jednosmerka || t.most)return;
    const soubeh=[[],[]];
    for(const q of osy.v(x,z)||[]){
      if(q.t===t || q.t.trida!==t.trida || (q.t.vrstva||0)!==(t.vrstva||0))continue;
      const m=q.dx*s.dx+q.dz*s.dz;
      if(m*t.jednosmerka*q.t.jednosmerka>-.977)continue;
      const start=(q.x-s.x)*s.dx+(q.z-s.z)*s.dz, konec=start+m*q.d;
      const u=Math.max(0,Math.min(start,konec)),v=Math.min(s.d,Math.max(start,konec));
      if(v-u<.45)continue;
      const bok=(q.x-s.x)*s.dz-(q.z-s.z)*s.dx+(q.dx*s.dz-q.dz*s.dx)*((u+v)*.5-start)/m;
      const mezera=Math.abs(bok)-(q.t.w+t.w)*.5;
      if(mezera< -1.6 || mezera>6.2)continue;
      soubeh[bok>0?0:1].push([u,v,mezera]);
    }
    for(const str of [0,1]){
      let n=0,sirka=0,konec=0;
      for(const [a,b,d] of soubeh[str].sort((a,b)=>a[0]-b[0])){
        const l=Math.max(0,b-Math.max(a,konec));
        n+=l; sirka+=d*l; konec=Math.max(b,konec);
      }
      if(n>s.d*.68 && n>3)return {str,mezera:sirka/n};
    }
  };
}

// Značka sidewalk:left / right závisí na směru čáry v původní mapě.
// Vektorová mapa smí pořadí bodů obrátit. Kontrolujeme i rovnoběžnost a
// skutečnou délku překryvu. Cyklostezka se nikdy nevydává za chodník.
export function rozlisChodniky(data) {
  const chodci=index(), udaje=index();
  const vObci=okoliUlice(data);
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
  const pas=deliciPasy(data.roads);
  let oddelene=0,mimoObec=0;
  for(const t of data.roads){
    if(t.most || t.koleje || t.w<5 && !t.jednosmerka || t.trida==='path' || t.trida==='track' || t.povrch==='unpaved') continue;
    hraniceObce(t,vObci);
    useky(t.p,(s,i)=>{
      const x=s.x+s.dx*s.d*.5,z=s.z+s.dz*s.d*.5,r=t.w/2;
      const pesi=t.bezPesich || ['motorway','trunk'].includes(t.trida) || t.podtrida==='parking_aisle'?0:1.53;
      let vlevo=pesi,vpravo=pesi;
      let dolozeno=false;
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
        dolozeno=true;
        if(b==='separate' || b==='no') vlevo=vpravo=0;
        if(b===(m>0?'left':'right')) vpravo=0;
        if(b===(m>0?'right':'left')) vlevo=0;
      }
      if(pesi && !dolozeno && !vObci(s,r)) {
        for(const str of [0,1]) {
          if(t.chodnikZMapy?.[str]===1 || t.chodnikPovrch?.[str] || t.parkovani?.[str]>0)continue;
          if(str===0)vlevo=0;
          else vpravo=0;
        }
        if(!vlevo && !vpravo)mimoObec++;
      }
      const stred=pas(t,s,x,z);
      if(stred && !dolozeno && t.chodnikZMapy?.[stred.str]!==1 && !t.chodnikPovrch?.[stred.str] &&
        !(t.parkovani?.[stred.str]>0)){
        (t.delici??={})[i]=stred;
        if(stred.str===0)vlevo=0;
        else vpravo=0;
      }
      if(t.w<5)return;
      if(t.chodnikZMapy?.[0]===-1)vlevo=0;
      if(t.chodnikZMapy?.[1]===-1)vpravo=0;
      if(vlevo!==1.53 || vpravo!==1.53){
        (t.kraje??={})[i]=[vlevo,vpravo];
        if(pesi && (zprava.length || zleva.length || dolozeno)) oddelene++;
      }
    });
  }
  if(data.meta)Object.assign(data.meta,{oddeleneChodniky:oddelene,mimoObec});
}

// Čára schodů vede v mapě až doprostřed ulice, na kterou navazuje. Stupně ale končí u jejího
// kraje, jinak by na vozovce ležely jako kvádry.
export function zkratSchody(roads) {
  const schody=roads.filter(t=>t.podtrida==='steps' && !t.most), ulice=index();
  if(!schody.length) return;
  for(const t of roads) if(!t.most && !t.tunel && !t.koleje && t.trida!=='path' && t.w>=2.6) useky(t.p,(s,i)=>{
    const chodnik=t.w>=5 ? t.kraje?.[i] || [1.53,1.53] : [0,0];
    ulice.pridej({...s,r:chodnik.map(k=>t.w/2+k+.05),vrstva:t.vrstva||0},t.w/2+1.7);
  });
  const naUlici=(t,x,z)=>(ulice.v(x,z)||[]).some(q=>{
    if(q.vrstva!==(t.vrstva||0)) return false;
    const u=(x-q.x)*q.dx+(z-q.z)*q.dz, bok=(x-q.x)*q.dz-(z-q.z)*q.dx;
    return u>-.5 && u<q.d+.5 && Math.abs(bok)<q.r[bok>0?0:1];
  });
  for(const t of schody) for(const odKonce of [false,true]) {
    const p=odKonce ? t.p.slice().reverse() : t.p;
    if(!naUlici(t,...p[0])) continue;
    for(let i=1;i<p.length;i++) {
      const [x,z]=p[i-1], dx=p[i][0]-x, dz=p[i][1]-z, n=Math.ceil(Math.hypot(dx,dz)/.2);
      let k=1;
      while(k<=n && naUlici(t,x+dx*k/n,z+dz*k/n)) k++;
      if(k>n) continue;
      // Kdyby zbyl jen kousek, zůstane čára celá a schody se srovnají se zemí.
      const zbytek=[[x+dx*k/n,z+dz*k/n],...p.slice(i)];
      const delka=zbytek.reduce((s,b,j)=>j ? s+Math.hypot(b[0]-zbytek[j-1][0],b[1]-zbytek[j-1][1]) : 0,0);
      if(delka>.8) t.p=odKonce ? zbytek.reverse() : zbytek;
      else t.podtrida='footway';
      break;
    }
  }
}

// Lokální okraj malého mola i sedadla v tribunách musí zůstat pochozí
// se stejnou výškou jako v trojúhelnících viditelných z terénu.
export function povrchArealu(data){
  const plochy=index();
  for(const b of data.mola||[])plochy.pridej(b);
  for(const b of data.terasy||[])plochy.pridej(b);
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
      if(!b.t){v=Math.max(v,vyskaMola(b,x,z));continue;}
      const [a,r,s,c]=b.p;
      const d=vzd(x,z,a,c),f=d/(d+vzd(x,z,r,s)||1);
      const schod=Math.floor(f*b.n);
      if(!b.vchod || schod>=b.n*.4) v=Math.max(v,b.t.zaklad+b.t.vyska*schod/b.n);
    }
    return v;
  };
}
