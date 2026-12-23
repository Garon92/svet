// Jednotky větrání, strojovny a komíny jsou stylizované. Je-li v mapě
// komín, dostane přednost jeho poloha. Výšku střechy pod všemi rohy
// spočteme ze stejných trojúhelníků jako při chůzi po střeše.
import { DIL, omez, vBudove, vyskaStitu } from './prostor.js?v=781c5158';
import { typ } from './ctvrt.js?v=781c5158';
import { zed } from './ucel.js?v=781c5158';

export function pripravStrechy(domy,profil,strecha,meta){
  const chladno=['stred','sever','vysocina'].includes(profil.region);
  const mirne=chladno || ['GBR','IRL','USA','CAN','FRA','BEL','NLD','NZL','AUS'].includes(profil.stat);
  const dlazdice=new Map();
  let celkem=0,kominy=0,primo=0,pokusy=0;
  // Známé polohy mají přednost i v dlaždici plné střech bez údajů.
  const prednost=domy.filter(d=>d.komin);
  for(const d of prednost.length ? prednost.concat(domy.filter(d=>!d.komin)) : domy){
    if(celkem>=3100 || pokusy>23800)break;
    if(d.nastavby || d.zed && d.zed!==zed.svetlik && d.zed!==zed.vetrani ||
       d.clanek || d.podchod && !d.pruchod || d.sklenik || d.kamen || d.hospodarska || d.stadion ||
       d.arch===typ.chram || d.p.length>62 || d.diry?.length>6 || d.vyska<3.6 && !d.komin ||
       Math.min(d.x1-d.x0,d.z1-d.z0)<4 || ['jehlan','pagoda','dome','onion','valena'].includes(d.modelStrechy))continue;
    const komin=d.komin || d.stit && mirne && d.arch!==typ.hala && d.arch!==typ.dvorec && d.arch!==typ.novy &&
      d.styl<(chladno || d.arch===typ.radovy?.83:.44);
    const vytah=!d.stit && d.vyska>=13 && (d.bytovy || [typ.bytovy,typ.novy,typ.letovisko].includes(d.arch) || d.rada);
    const vzduch=!d.stit && !vytah && (d.vyska>=19 || d.obchodniDum || d.arch===typ.hala ||
      [typ.kancelare,typ.sklo,typ.obchod,typ.skola].includes(d.arch) && d.vyska>=6);
    if(!komin && !vytah && !vzduch)continue;
    const cx=(d.x0+d.x1)*.5,cz=(d.z0+d.z1)*.5;
    const id=Math.floor(cx/DIL)*1000+Math.floor(cz/DIL);
    let zbyva=dlazdice.get(id) ?? 69;
    if(!zbyva || !d.komin && Math.max(Math.abs(cx),Math.abs(cz))>1024)continue;
    const {p}=d;
    let L=0,x0,z0,dx,dz,obsah=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [x,z]=p[j],[u,v]=p[i],l=Math.hypot(u-x,v-z);
      obsah+=x*v-u*z;
      if(l>L){L=l; x0=x; z0=z; dx=(u-x)/l; dz=(v-z)/l;}
    }
    if(!L || !d.komin && (Math.abs(obsah)<(komin?105:254) || L<(komin?4:6)))continue;
    const sirka=Math.abs(obsah)/(2*L);
    const nx=-dz*Math.sign(obsah),nz=dx*Math.sign(obsah);
    const r=komin?(d.arch===typ.radovy || d.vyska>10 ? .58:.375):vytah?2.12:1.55;
    const s=komin?.344:vytah?1.52:1.01;
    const druh=komin?'komin':vytah?'vytah':'vzduch';
    function pripoj(x,z,mapa=false){
      pokusy++;
      if(!zbyva || celkem>=3100 || d.nastavby?.some(a=>Math.hypot(a.x-x,a.z-z)<2.5*r+1.6))return false;
      let min=Infinity,max=-Infinity;
      for(const [u,v] of [[0,0],[-r,-s],[r,-s],[-r,s],[r,s]]){
        const a=x+dx*u-dz*v,b=z+dz*u+dx*v;
        if(!vBudove(d,a,b))return false;
        const h=d.y+(d.stit?vyskaStitu(d,a,b):0);
        if(strecha(a,b)>h+.025)return false;
        min=Math.min(min,h);max=Math.max(max,h);
      }
      if(max-min>1.17 || d.stit && !mapa && max<d.y+d.hreben*.51)return false;
      const vrch=max+(komin?1.13+d.styl*.47:vytah?2.19:1.17);
      (d.nastavby??=[]).push({x,z,dx,dz,r,s,od:min-.12,vrch,druh,mapa});
      d.dosah=Math.max(d.dosah || d.y+(d.hreben || 0),vrch);
      celkem++;
      if(komin)kominy++;
      if(mapa)primo++;
      zbyva--;
      return true;
    }
    if(d.komin)pripoj(d.komin.x,d.komin.z,true);
    else {
      const n=omez(Math.round(L/(komin?15:vytah?22:27)),1,4);
      const hloubka=omez(sirka*.47,komin?1.96:3.72,komin?8.2:10.1);
      const okraj=komin?.23+d.styl*.145:.5;
      for(let j=0;j<n && zbyva;j++){
        const u=(j+(j%2?1-okraj:okraj))*L/n;
        const bod=h=>pripoj(x0+dx*u+nx*h,z0+dz*u+nz*h);
        if(!bod(hloubka) && !bod(hloubka*.68) && n===1)pripoj(cx,cz);
      }
    }
    dlazdice.set(id,zbyva);
  }
  if(meta)Object.assign(meta,{nastavby:celkem,kominy,kominyMapa:primo});
}

// Nízký i blízký model mají totožnou výšku, včetně krycí desky.
export function vykresliNastavby(d,bod,barva,detail){
  const plech=barva(0x646665),beton=barva(0xc8c5b9),kov=barva(0xa6a7a4);
  const komin=barva(d.styl<.43?0xa36954:d.styl<.7?0x945b49:0xc2af95);
  for(const a of d.nastavby){
    const {x,z,dx,dz,r,s,od,vrch,druh}=a;
    const k=druh==='komin',v=druh==='vytah';
    const stena=k?komin:v?beton:kov;
    const prvek=(u,w,h,c,jas,f=-1,t=0)=>bod(x+u*dx-w*dz,h,z+u*dz+w*dx,c,f,t,jas);
    function blok(u,w,l,h,A,B,c,jas,kod,horni=true){
      const xy=[[-A,-B],[A,-B],[A,B],[-A,B]];
      for(let i=0;i<4;i++){
        for(const j of [0,1,3,3,2,0]){
          const v=j===1 || j===3,[a,b]=xy[(i+Number(v))%4];
          prvek(a+u,b+w,j<2?l:h,c,jas,kod?kod+(v?.39:-.39):-1,j<2?0:1);
        }
      }
      if(horni)for(const i of [0,2,1,0,3,2])prvek(xy[i][0]+u,xy[i][1]+w,h,plech,1.05);
    }
    const y=detail ? vrch-(k?.34:.15) : vrch;
    blok(0,0,od,y,r,s,stena,.86,!k && detail?-96:0,false);
    if(detail){
      blok(0,0,y,y+.15,r+.069,s+.069,k?beton:plech,.96);
      if(k){
        for(const t of r>.5?[-.236,.236]:[0])blok(t,0,y+.15,vrch,.123,.123,komin,.69);
      }
    } else {
      for(const [u,w] of [[-r,-s],[r,s],[r,-s],[-r,-s],[-r,s],[r,s]])prvek(u,w,vrch,plech,1);
    }
  }
}
