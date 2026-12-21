// Valená klenba nad skutečným průchodem. k měříme napříč, s ve směru
// průchodu. Seřazené průsečíky jednoho řezu párujeme i u konkávních zdí.
// Půdorys je jednoduchý mnohoúhelník bez děr.
import { zed } from './ucel.js?v=52053080';

const eps=1e-7;

// Jednotný seznam otvorů pro členěnou fasádu i plnou boční stěnu.
export function rezyZdi(o,x,z,ux,uz,delka){
  const rezy=[];
  for(const {x:a,z:b,nx,nz,r} of o.dalsi?[o,...o.dalsi]:[o]){
    const k=(x-a)*nx+(z-b)*nz,dk=ux*nx+uz*nz;
    const u=Math.abs(dk)>eps?(-r-k)/dk:Math.abs(k)<r?0:-1;
    const v=Math.abs(dk)>eps?(r-k)/dk:Math.abs(k)<r?delka:-1;
    const od=Math.max(0,Math.min(u,v)),doK=Math.min(delka,Math.max(u,v));
    if(doK>od+eps)rezy.push({od,doK});
  }
  return rezy.sort((a,b)=>a.od-b.od);
}

function viceOtvoru(d,detail,bod,c,barva,otevrene){
  const p=d.p,o=d.pruchod;
  const cele=new Set();
  for(let i=0;i<p.length;i++){
    cele.add(i);
    if(otevrene?.has(i))continue;
    const [x,z]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-z);
    if(L<eps)continue;
    const dx=(u-x)/L,dz=(v-z)/L;
    const rez=rezyZdi(o,x,z,dx,dz,L);
    let a=0;
    for(const {od,doK} of [...rez,{od:L,doK:L}]){
      if(od>a+eps){
        const q=(s,y)=>bod(x+s*dx,y,z+s*dz,c,-1,0,.73);
        q(a,o.pata);q(od,o.pata);q(od,d.min);
        q(od,d.min);q(a,d.min);q(a,o.pata);
      }
      a=Math.max(a,doK);
    }
  }
  for(const otvor of [o,...o.dalsi])klenba({...d,pruchod:{...otvor,dalsi:null}},detail,bod,c,barva,cele);
}

export function klenba(d,detail,bod,c,barva,otevrene) {
  if(d.pruchod.dalsi?.length)return viceOtvoru(d,detail,bod,c,barva,otevrene);
  const {x,z,nx,nz,r,pata,oblouk}=d.pruchod;
  const vrch=d.min, nasada=vrch-oblouk;
  const strop=k=>nasada+oblouk*Math.sqrt(Math.max(0,1-(k/r)**2));
  const body=d.p.map(([u,v])=>{
    const k=(u-x)*nx+(v-z)*nz;
    return {k:Math.abs(Math.abs(k)-r)<eps ? Math.sign(k)*r : k,s:(v-z)*nx-(u-x)*nz};
  });
  const hrany=[];
  let orientace=0;
  for(let i=0,j=body.length-1;i<body.length;j=i++) {
    const a=body[j], b=body[i], dk=b.k-a.k, ds=b.s-a.s;
    const delka=Math.hypot(dk,ds);
    if(delka<eps) continue;
    orientace+=a.k*b.s-b.k*a.s;
    hrany.push({a,b,i:j,dk,ds,delka,od:Math.min(a.k,b.k),doK:Math.max(a.k,b.k)});
  }
  const smer=Math.sign(orientace);
  const osa=(h,k)=>h.a.s+(k-h.a.k)*h.ds/h.dk;
  // Stejné řezy na podhledu i na čele. Hustší síť u paty zachytí
  // téměř svislý náběh oblouku a vložené rohy uzavřou šikmé vstupy.
  const n=!oblouk ? 2 : detail ? 24 : 12;
  const uzly=[-r,0,r];
  for(let i=1;i<n;i++) if(i!==n/2) uzly.push(-r*Math.cos(i*Math.PI/n));
  for(const p of body) if(Math.abs(p.k)<r-eps) uzly.push(p.k);
  uzly.sort((a,b)=>a-b);
  const rezy=uzly.filter((v,i)=>!i || v-uzly[i-1]>eps);

  // Souřadnice bodů jsou [k,s,výška]. Žádnou část spodní hrany věže
  // nezavírá původní vodorovná deska, viditelný je jen zakřivený strop.
  function plocha(a,b,e,f,odstin,jas,u=oblouk ? -6 : -1) {
    function vrchol([k,s,y]) {
      bod(x+k*nx-s*nz,y,z+k*nz+s*nx,odstin,u,u===-zed.kamen ? 12.5 : 0,jas);
    }
    function trojuhelnik(a,b,e) {
      const i=b[0]-a[0],j=b[1]-a[1],l=b[2]-a[2];
      const m=e[0]-a[0],o=e[1]-a[1],p=e[2]-a[2];
      if(Math.abs(i*o-j*m)+Math.abs(j*p-l*o)+Math.abs(l*m-i*p)<1e-10) return;
      vrchol(a); vrchol(b); vrchol(e);
    }
    trojuhelnik(a,b,e);
    trojuhelnik(a,e,f);
  }

  // Sloupky a jednotlivé klenáky. Hloubka směřuje po ose průchodu,
  // aby šikmé ostění nezužovalo průchod ani u zkosené stěny.
  const kamen=barva(0xdac6a0);
  const sirka=Math.min(.39,r*.155);
  let rozpocet=185;
  function kvadr(a,b,e,f,ven,jas) {
    if(!detail || rozpocet--<=0) return;
    const posun=([k,s,y])=>[k,s+ven,y];
    const A=posun(a),B=posun(b),E=posun(e),F=posun(f);
    plocha(A,B,E,F,kamen,jas,-1);
    plocha(a,b,B,A,kamen,.49,-1);
    plocha(f,F,E,e,kamen,.89,-1);
    plocha(a,A,F,f,kamen,.55,-1);
    plocha(b,e,E,B,kamen,.55,-1);
  }
  function oblozeni(h,l,u) {
    if(!detail || !oblouk || Math.abs(h.dk)<.4*h.delka) return;
    const ven=-smer*Math.sign(h.dk);
    const bodNaZdi=(k,y)=>[k,osa(h,k),y];
    function vne(k) {
      const okraj=Math.min(h.doK,Math.max(h.od,k*(1+sirka/r)));
      return bodNaZdi(okraj,strop(k)+sirka*Math.sqrt(Math.max(0,1-(k/r)**2)));
    }
    const i=Math.round(n*Math.acos(-(l+u)*.5/r)/Math.PI);
    const stred=Math.abs(l+u)<.15*r;
    kvadr(bodNaZdi(l,strop(l)),bodNaZdi(u,strop(u)),vne(u),vne(l),
      ven*(stred ? .173 : .105),stred ? 1.09 : .84+.049*(i%4));
    for (const k of [-r,r]) {
      if(l!==k && u!==k) continue;
      const kraj=vne(k)[0];
      if(Math.abs(kraj-k)<.06 || nasada<=pata) continue;
      const m=Math.min(25,Math.max(1,Math.round((nasada-pata)/.51)));
      for(let j=0;j<m;j++) {
        const a=pata+(nasada-pata)*j/m,b=pata+(nasada-pata)*(j+1)/m;
        kvadr(bodNaZdi(k,a),bodNaZdi(kraj,a),bodNaZdi(kraj,b),bodNaZdi(k,b),
          ven*(j===m-1 ? .164 : .103),j===m-1 ? 1.03 : .76+.064*(j%3));
      }
    }
  }
  // Vnější líc zdiva od paty po základnu horní části. Nad otvorem
  // se dolní hrana zvedá až ke koruně klenby.
  for(const h of hrany) {
    if(otevrene?.has(h.i)) continue;
    if(Math.abs(h.dk)<eps) {
      const k=h.a.k;
      const hranice=Math.abs(k)===r && smer*h.ds*k>0;
      const y=Math.abs(k)<r || hranice ? strop(k) : pata;
      plocha([k,h.a.s,y],[k,h.a.s,vrch],[k,h.b.s,vrch],[k,h.b.s,y],c,.73,oblouk ? -zed.kamen : -1);
      continue;
    }
    const kus=(l,u,otvor)=>{
      if(u<=l+eps) return;
      const a=osa(h,l),b=osa(h,u);
      plocha([l,a,otvor ? strop(l) : pata],[l,a,vrch],
        [u,b,vrch],[u,b,otvor ? strop(u) : pata],c,.73,oblouk ? -zed.kamen : -1);
      if(otvor) oblozeni(h,l,u);
    };
    kus(h.od,Math.min(h.doK,-r),false);
    kus(Math.max(h.od,r),h.doK,false);
    for(let i=1;i<rezy.length;i++) {
      kus(Math.max(h.od,rezy[i-1]),Math.min(h.doK,rezy[i]),true);
    }
  }
  // U roviny pilíře potřebujeme zdivo na jedné straně a otvor na druhé.
  // Je-li k ní vnější hrana tečná, nevznikne přes ústí nadbytečná zeď.
  function prurezy(k,kladny) {
    const hranyRezu=hrany.filter(h=>kladny===undefined ? h.od<k && k<h.doK :
      kladny ? h.od<=k && k<h.doK : h.od<k && k<=h.doK);
    return hranyRezu.sort((a,b)=>osa(a,k)-osa(b,k));
  }
  for(const k of [-r,r]) {
    const uvnitr=prurezy(k,k<0), za=prurezy(k,k>0);
    for(let i=1;i<uvnitr.length;i+=2) for(let j=1;j<za.length;j+=2) {
      const a=Math.max(osa(uvnitr[i-1],k),osa(za[j-1],k));
      const b=Math.min(osa(uvnitr[i],k),osa(za[j],k));
      if(b>a+eps) plocha([k,a,pata],[k,a,nasada],[k,b,nasada],[k,b,pata],c,.48);
    }
  }
  for(let i=1;i<rezy.length;i++) {
    const l=rezy[i-1],u=rezy[i], y=strop(l),v=strop(u);
    const strany=prurezy((l+u)/2);
    for(let j=1;j<strany.length;j+=2) {
      const a=strany[j-1],b=strany[j];
      plocha([l,osa(a,l),y],[u,osa(a,u),v],[u,osa(b,u),v],[l,osa(b,l),y],c,.395);
    }
  }
}
