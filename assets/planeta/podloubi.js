// Dlouhá zastřešená pěší osa uvnitř obvodu domu může být podloubí.
// Vyžadujeme shodu se stěnou i skutečnými pěšími spojkami. Šířku,
// rytmus sloupů a provedení oblouků už z mapové čáry vyčíst nelze.
import { omez, vBudove } from './prostor.js?v=ca992a1f';
import { typ } from './ctvrt.js?v=ca992a1f';

export function najdiPodloubi(domy,tunely,teren){
  const cesty=[],pripojky=[];
  for(const t of tunely){
    if(t.trida!=='path' || t.zakaz || t.bezPesich || t.most)continue;
    for(let i=1;i<t.p.length;i++){
      const [x,z]=t.p[i-1],[u,v]=t.p[i],l=Math.hypot(u-x,v-z);
      if(l>=10 && l<245)cesty.push({x,z,u,v,l,primo:t.primo});
      if(l>=1.35 && l<10)pripojky.push({x,z,u,v,l});
    }
  }
  if(!cesty.length)return 0;
  let pocet=0,pokusy=250000;
  cesty.sort((a,b)=>Number(!!b.primo)-Number(!!a.primo)||b.l-a.l);
  const index=new Map(),klic=(x,z)=>Math.floor(x/48)*256+Math.floor(z/48);
  for(const d of domy){
    if(d.pruchod || d.podchod || d.zed || d.vyska<6 || d.clanek || d.sportovniHala || d.obchodniDum ||
       d.sklenik || d.kamen || d.p.length>160 || d.diry?.length>20 || d.x1-d.x0>480 || d.z1-d.z0>480)continue;
    for(let i=0;i<d.p.length;i++){
      const [x,z]=d.p[i],[u,v]=d.p[(i+1)%d.p.length],L=Math.hypot(u-x,v-z);
      if(L<10 || L>235)continue;
      const ux=(u-x)/L,uz=(v-z)/L;
      const hrana={d,i,x,z,L,ux,uz};
      for(let j=0;j<=L;j+=20){
        const k=klic(x+ux*j,z+uz*j);
        if(!index.has(k))index.set(k,new Set());
        index.get(k).add(hrana);
      }
    }
  }
  for(const c of cesty){
    const kandidati=new Set(),k=klic((c.x+c.u)*.5,(c.z+c.v)*.5);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const v=index.get(k+i*256+j);
      if(v)for(const e of v)kandidati.add(e);
    }
    for(const {d,i,x,z,L,ux,uz} of kandidati){
      if(--pokusy<0 || pocet>=80)return pocet;
      if(d.podloubi || Math.abs((c.u-c.x)*uz-(c.v-c.z)*ux)>1.24)continue;
      const u=(a,b)=>(a-x)*ux+(b-z)*uz;
      const v=(a,b)=>(b-z)*ux-(a-x)*uz;
      const t=u(c.x,c.z),r=u(c.u,c.v);
      const od=Math.min(t,r),doK=Math.max(t,r);
      if(od>L*.41 || doK<L*.59 || Math.min(doK,L)-Math.max(od,0)<L*.52)continue;
      const bok=(v(c.x,c.z)+v(c.u,c.v))*.5,s=Math.sign(bok);
      if(Math.abs(bok)<1.17 || Math.abs(bok)>5.1)continue;
      const nx=-uz*s,nz=ux*s;
      let spojky=0;
      const mista=[];
      for(const q of pripojky){
        if(--pokusy<0)return pocet;
        const a=v(q.x,q.z),b=v(q.u,q.v),l=u(q.x,q.z),p=u(q.u,q.v);
        if(Math.abs(l-p)>.41*q.l || Math.min(Math.abs(a-bok),Math.abs(b-bok))>.86 ||
           l<od-.3 || l>doK+.3 || mista.some(n=>Math.abs(n-l)<1.4))continue;
        if(l>=-.2 && l<L+.2){mista.push(l);spojky++;}
      }
      if(!c.primo && spojky<2)continue;
      const hloubka=Math.abs(bok)+1.16;
      const bod=(t,r)=>[x+t*ux+nx*r,z+t*uz+nz*r];
      const zacatek=omez(od-hloubka,.59,L-.59),konec=omez(doK+hloubka,.59,L-.59);
      let min=Infinity,max=-Infinity,volno=true;
      for(let t=zacatek;t<konec && volno;t+=.88){
        if(!vBudove(d,...bod(t,.35)) || !vBudove(d,...bod(t,hloubka+.24)))volno=false;
        const h=teren(...bod(t,Math.abs(bok)));
        min=Math.min(min,h);max=Math.max(max,h);
      }
      if(!volno || !vBudove(d,...bod(konec,hloubka)) || min<.18 || max-min>Math.min(3.9,.92+.044*L) || d.y-max<5.4)continue;
      const ozdoby=[typ.mestsky,typ.okenice,typ.ustav,typ.palac].includes(d.arch) && !d.patra;
      const h=ozdoby ? omez(d.vyska*.409,3.8,6.35) : omez(d.vyska/(d.patra || Math.max(2,Math.round(d.vyska/3.6))),2.95,4.55);
      const modul=d.pruceli?.hrana===i && d.pruceli.roztec || (ozdoby?4.7:5.4);
      const n=omez(Math.round((konec-zacatek)/omez(modul,3.4,6.1)),2,42);
      const krok=(konec-zacatek)/n;
      const pilir=Math.min(.56,krok*.113);
      const oblouk=ozdoby ? Math.min(h*.379,krok*.414) : 0;
      d.podloubi={i,x,z,ux,uz,nx,nz,L,od:zacatek,doK:konec,n,krok,hloubka,pilir,
        y:Math.min(d.y-2.36,max+Math.max(3.16,h-(max-min)*.61)),oblouk,primo:!!c.primo,osa:Math.abs(bok)};
      pocet++;
    }
  }
  return pocet;
}

// Pravidelné pole mezi sloupy má skutečnou hloubku. Profil klenby
// počítá stejnou půlelipsu jako kontrola výšky nad chodcem.
export function stavPodloubi(d,bod,barva,c,detail){
  const {x,z,ux,uz,nx,nz,L,od,doK,n,krok,hloubka:R,pilir:r,y,oblouk:h}=d.podloubi;
  const svetla=barva(h?0xe1d7bc:0xc9cbc5),tmava=barva(h?0x988771:0x565c63),sklo=barva(0x456272);
  const nasada=y-h,sirka=krok*.5-r,dole=d.min;
  const p=(u,v,k=0)=>[x+ux*u+nx*k,v,z+uz*u+nz*k];
  const q=(A,B,C,D,c,jas=1,k=-1,uv=1)=>{
    for(const i of [0,1,2,2,3,0]){
      const [a,b,e]=i===0?A:i===1?B:i===2?C:D;
      bod(a,b,e,c,k===-1?-1:k+((i===1 || i===2) ? .4 : -.4),i>=2?uv:0,jas);
    }
  };
  const pas=(a,b,l,u,k,c,j,t=-1,m=1)=>q(p(a,l,k),p(b,l,k),p(b,u,k),p(a,u,k),c,j,t,m);
  const deska=(a,b,h,l,k,c,j)=>q(p(a,h,l),p(b,h,l),p(b,h,k),p(a,h,k),c,j);
  const bok=(t,k,s,l,u,c,j)=>q(p(t,l,k),p(t,l,s),p(t,u,s),p(t,u,k),c,j);
  const rimsa=(l,u,k,c)=>{
    pas(0,L,l,u,k,c,.91);
    deska(0,L,l,k,0,c,.61);deska(0,L,u,k,0,c,1.08);
  };
  pas(0,od,dole,y,0,c,.8);pas(doK,L,dole,y,0,c,.8);
  for(const t of [od,doK])bok(t,0,R,dole,y,c,.53);
  deska(od,doK,y,.84,R,c,.38);
  for(let i=0;i<n;i++){
    const u=od+krok*(i+.5),a=u-sirka,b=u+sirka,m=h?(detail?12:5):1;
    pas(u-krok*.5,u+krok*.5,dole,y,R,tmava,.49);
    pas(a,b,Math.max(dole,y-4.81),y-.44,R-.045,sklo,.55,-22);
    const vrchol=i=>[u-sirka*Math.cos(i*Math.PI/m),nasada+h*Math.sin(i*Math.PI/m)];
    for(let j=0;j<m;j++){
      const [a,v]=vrchol(j),[b,w]=vrchol(j+1);
      q(p(a,v),p(b,w),p(b,w,.84),p(a,v,.84),c,.48);
      if(!h)continue;
      for(const t of [0,.84])q(p(a,v,t),p(b,w,t),p(b,y,t),p(a,y,t),c,t?.62:.87);
      if(detail)q(p(a,v,-.046),p(b,w,-.046),p(b,w+.214,-.046),p(a,v+.214,-.046),svetla,j%2?.94:.85);
    }
  }
  for(let i=0;i<=n;i++){
    const t=od+i*krok;
    const sloup=(l,v,r,c,j)=>{
      pas(t-r,t+r,l,v,.42-r,c,j);pas(t-r,t+r,l,v,.42+r,c,j*.69);
      for(const k of [-r,r])bok(t+k,.42-r,.42+r,l,v,c,j*.75);
      deska(t-r,t+r,v,.42-r,.42+r,c,j*.74);
    };
    pas(t-r,t+r,nasada-.24,y,0,c,.92);
    pas(t-r,t+r,nasada-.24,y,.84,c,.57);
    sloup(dole,nasada-.15,detail?r*.81:r,svetla,.89);
    if(detail){
      sloup(nasada-.34,nasada-.21,r*1.17,tmava,.8);
      sloup(nasada-.21,nasada-.024,r*1.19,svetla,1);
      sloup(dole,dole+1.93,r,svetla,.75);
    }
  }
  if(h){
    const patra=omez(Math.round((d.y-y)/5.84),1,6);
    for(let i=0;i<n;i++)pas(od+i*krok,od+(i+1)*krok,y,d.y,0,c,.94,-97,patra);
    pas(0,od,y,d.y,0,c,.93);pas(doK,L,y,d.y,0,c,.93);
    if(detail)for(let i=0;i<=n;i++){
      const u=od+i*krok;
      pas(u-r*.61,u+r*.61,y,d.y,-.224,svetla,.91);
      for(const t of [u-r*.61,u+r*.61])bok(t,0,-.224,y,d.y,svetla,.65);
    }
    rimsa(d.y-.62,d.y-.34,-.53,svetla);
    rimsa(d.y-.34,d.y,-.65,tmava);
    // Balustráda nad pilastry je vystouplá před okapem, aby se
    // křivka střechy neprotínala s kuželkami.
    if(detail){
      for(let i=0;i<n;i++){
        const t=od+i*krok;
        pas(t,t+krok,d.y,d.y+.81,-.38,svetla,.89,-98);
      }
      for(let i=0;i<=n;i++){
        const t=od+i*krok;
        pas(t-.246,t+.246,d.y,d.y+1.02,-.534,svetla,.81);
        for(const a of [t-.246,t+.246])bok(a,-.534,-.09,d.y,d.y+1.02,tmava,.71);
        deska(t-.278,t+.278,d.y+1.02,-.56,-.058,svetla,1);
      }
      pas(od,doK,d.y+.76,d.y+.92,-.476,svetla,.97);
      deska(od,doK,d.y+.92,-.476,-.21,svetla,1);
    }
  }
  rimsa(y-.09,y+.19,-.36,svetla);
  if(detail)rimsa(y+.19,y+.31,-.42,tmava);
}
