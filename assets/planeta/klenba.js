// Valená klenba nad skutečným průchodem. k měříme napříč, s ve směru
// průchodu. Seřazené průsečíky jednoho řezu párujeme i u konkávních zdí.
// Směr s je opačný než směr trasy. Dvory mají samostatné prstence.
import { zed } from './ucel.js?v=27da7ac0';

const eps=1e-7;

// Jednotný seznam otvorů pro členěnou fasádu i plnou boční stěnu.
export function rezyZdi(o,x,z,ux,uz,delka){
  const rezy=[];
  for(const {x:a,z:b,nx,nz,r,s0,s1} of o.dalsi?[o,...o.dalsi]:[o]){
    const k=(x-a)*nx+(z-b)*nz,dk=ux*nx+uz*nz;
    const u=Math.abs(dk)>eps?(-r-k)/dk:Math.abs(k)<r?0:-1;
    const v=Math.abs(dk)>eps?(r-k)/dk:Math.abs(k)<r?delka:-1;
    let od=Math.max(0,Math.min(u,v)),doK=Math.min(delka,Math.max(u,v));
    if(s0!=null){
      const s=(z-b)*nx-(x-a)*nz,ds=uz*nx-ux*nz;
      if(Math.abs(ds)<eps){
        if(s<s0 || s>s1)continue;
      }else{
        const l=(s0-s)/ds,p=(s1-s)/ds;
        od=Math.max(od,Math.min(l,p));doK=Math.min(doK,Math.max(l,p));
      }
    }
    if(doK>od+eps)rezy.push({od,doK});
  }
  return rezy.sort((a,b)=>a.od-b.od);
}

function viceOtvoru(d,detail,bod,c,barva,otevrene){
  const o=d.pruchod;
  const cele=new Set([-1]);
  for(const p of [d.p,...(d.diry||[])])for(let i=0;i<p.length;i++){
    const index=p===d.p?i:-1;
    cele.add(index);
    if(otevrene?.has(index))continue;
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
  const vse=[o,...(o.dalsi||[])];
  vse.forEach((otvor,i)=>klenba({...d,pruchod:{...otvor,dalsi:null,...(o.chodba?{ostatni:vse.filter(v=>v!==otvor),snizeni:i*.009}:{})}},detail,bod,c,barva,cele));
}

export function klenba(d,detail,bod,c,barva,otevrene) {
  if(d.pruchod.dalsi?.length || d.pruchod.s0!=null && !otevrene?.has(-1))return viceOtvoru(d,detail,bod,c,barva,otevrene);
  const {x,z,nx,nz,r,pata,oblouk}=d.pruchod;
  const vrch=d.min, nasada=vrch-oblouk;
  const strop=k=>nasada+oblouk*Math.sqrt(Math.max(0,1-(k/r)**2));
  const {s0=-Infinity,s1=Infinity,ostatni,snizeni=0}=d.pruchod;
  const hrany=[],body=[];
  let orientace=0;
  for(const p of [d.p,...(d.diry||[])]){
    const prstenec=p.map(([u,v])=>{
      const k=(u-x)*nx+(v-z)*nz;
      return {k:Math.abs(Math.abs(k)-r)<eps ? Math.sign(k)*r : k,s:(v-z)*nx-(u-x)*nz};
    });
    body.push(...prstenec);
    for(let i=0,j=prstenec.length-1;i<prstenec.length;j=i++) {
      const a=prstenec[j], b=prstenec[i], dk=b.k-a.k, ds=b.s-a.s;
      const delka=Math.hypot(dk,ds);
      if(delka<eps) continue;
      orientace+=a.k*b.s-b.k*a.s;
      hrany.push({a,b,i:p===d.p?j:-1,dk,ds,delka,od:Math.min(a.k,b.k),doK:Math.max(a.k,b.k)});
    }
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
    function vrchol([k,s,y,v=s]) {
      // Strop i ostění mají vlastní souřadnice v metrech. Svítilny
      // jsou zapuštěné ve stropu a nesnižují průchozí výšku.
      const uv=u===-99?-99.24+.048*Math.max(-4,Math.min(4,k)):
        u===-98.8?-98.965+.03*Math.min(14,nasada-y):u;
      bod(x+k*nx-s*nz,y,z+k*nz+s*nx,odstin,uv,u===-99 || u===-98.8 ? v : u===-zed.kamen ? 12.5 : 0,jas);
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
  // Části úsečky, do kterých neústí jiný pruh chodby. Souřadnice [k,s], délky od začátku.
  function volne(k,a,m,b){
    const L=Math.hypot(m-k,b-a);
    if(!ostatni?.length || L<eps)return [[0,L]];
    const X=x+k*nx-a*nz,Z=z+k*nz+a*nx,dk=(m-k)/L,ds=(b-a)/L,ven=[];
    let od=0;
    for(const v of [...rezyZdi({...ostatni[0],dalsi:ostatni.slice(1)},X,Z,dk*nx-ds*nz,dk*nz+ds*nx,L),{od:L,doK:L}]){
      if(v.od>od+.004)ven.push([od,v.od]);
      od=Math.max(od,v.doK);
    }
    return ven;
  }
  // U roviny pilíře potřebujeme zdivo na jedné straně a otvor na druhé.
  // Je-li k ní vnější hrana tečná, nevznikne přes ústí nadbytečná zeď.
  function prurezy(k,kladny) {
    const hranyRezu=hrany.filter(h=>kladny===undefined ? h.od<k && k<h.doK :
      kladny ? h.od<=k && k<h.doK : h.od<k && k<=h.doK);
    return hranyRezu.sort((a,b)=>osa(a,k)-osa(b,k));
  }
  // Vyložená šambrána pouze na vnějším líci zdi. Řez může končit
  // uprostřed dvora, proto ignorujeme vzdálenější křídlo.
  if(detail && !oblouk){
    const stred=prurezy(0);
    for(let i=0;i<stred.length;i++){
      const h=stred[i],s=osa(h,0);
      if(s<s0 || s>s1 || Math.abs(h.dk)<.74*h.delka || h.od> -r-.185 || h.doK<r+.185)continue;
      const ven=i%2?.105:-.105;
      const lem=(l,u,a,b,k,jas)=>kvadr([l,osa(h,l),a],[u,osa(h,u),a],[u,osa(h,u),b],[l,osa(h,l),b],k,jas);
      for(const q of [-1,1]){
        lem(q*r,q*(r+.18),pata,vrch,ven,.87);
        lem(q*r,q*(r+.18),Math.max(pata,vrch-.21),vrch,ven*1.31,1.03);
      }
      // Překlad stojí před zdí. Čtyři centimetry pod stropem zakryjí škvíru, kterou by zdola
      // bylo vidět okno vyššího patra.
      if(d.y>vrch+.24)lem(-r-.18,r+.18,vrch-.045-snizeni,vrch+.196,ven*1.51,.94);
    }
  }
  for(const k of [-r,r]) {
    const uvnitr=prurezy(k,k<0), za=prurezy(k,k>0);
    for(let i=1;i<uvnitr.length;i+=2) for(let j=1;j<za.length;j+=2) {
      const a=Math.max(s0,osa(uvnitr[i-1],k),osa(za[j-1],k));
      const b=Math.min(s1,osa(uvnitr[i],k),osa(za[j],k));
      if(b>a+eps) for(const [m,n] of volne(k,a,k,b)) plocha([k,a+m,pata],[k,a+m,nasada],[k,a+n,nasada],[k,a+n,pata],c,.61,-98.8);
    }
  }
  // Čelo chodby, která uvnitř domu končí nebo zahýbá.
  if(ostatni)for(const s of [s0,s1])for(let i=1;i<rezy.length;i++){
    const l=rezy[i-1],u=rezy[i],strany=prurezy((l+u)/2);
    let uvnitr=false;
    for(const h of strany)if(osa(h,(l+u)/2)<s)uvnitr=!uvnitr;
    if(uvnitr)for(const [m,n] of volne(l,s,u,s))plocha([l+m,s,pata,l+m],[l+m,s,nasada,l+m],[l+n,s,nasada,l+n],[l+n,s,pata,l+n],c,.57,-98.8);
  }
  for(let i=1;i<rezy.length;i++) {
    const l=rezy[i-1],u=rezy[i], y=strop(l),v=strop(u);
    const strany=prurezy((l+u)/2);
    for(let j=1;j<strany.length;j+=2) {
      const a=strany[j-1],b=strany[j];
      if(ostatni){
        // Chodba končí i uprostřed domu, strop proto ořízneme na délku pruhu.
        if(osa(a,(l+u)/2)>=s1 || osa(b,(l+u)/2)<=s0)continue;
        const s=(h,k)=>Math.min(s1,Math.max(s0,osa(h,k)));
        plocha([l,s(a,l),y-snizeni],[u,s(a,u),v-snizeni],[u,s(b,u),v-snizeni],[l,s(b,l),y-snizeni],c,.395,-99);
        continue;
      }
      if(osa(a,(l+u)/2)<s0 || osa(b,(l+u)/2)>s1)continue;
      plocha([l,osa(a,l),y],[u,osa(a,u),v],[u,osa(b,u),v],[l,osa(b,l),y],c,.395,-99);
    }
  }
}
