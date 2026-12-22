// Společná síť s domy, polohy v místních metrech od středu objektu.
// Vzdálená varianta ponechá siluety velkých objektů a barvy průčelí.
import { omez } from './prostor.js?v=1d45c3c0';

const kov=0x46525a,ocel=0x9ca7a9,bila=0xf2eee3,tmava=0x263039,svetlo=0xffdb72,sklo=0x537586,
  cervena=0xc5382d,drevo=0xa46939,modra=0x29659b,zluta=0xecaa32,zelena=0x2d8464;
const barvy=[cervena,zluta,modra,zelena,0xd66b32,0x4c969a];
const tau=2*Math.PI;
const daleko=new Set(['majak','kolo','kolotoc','benzin','trh','stanek','volnyPad','pout','metro','domecek','houpacka',
  'skluzavka','prolezacka','pisek','vahadlo','tocidlo','pruzina','sit','kladina','trampolina']);
export function postavMisto(a,detail,plocha,pozice=()=>0){
  if(!detail && !daleko.has(a.druh))return;
  const {x,y,z,dx,dz,druh,l,w,poradi=0}=a;
  const m=([u,h,k])=>[x+dx*u-dz*k,y+h,z+dz*u+dx*k];
  const q=(p,r,s,t,c,k=-1,uv)=>plocha(m(p),m(r),m(s),m(t),c,k,uv);
  const c=barvy[poradi%barvy.length];
  function kv(u,h,k,L,H,W,c,kod=-1){
    const p=(a,b,d)=>[u+a*L/2,h+b*H/2,k+d*W/2];
    const A=p(-1,-1,-1),B=p(1,-1,-1),C=p(1,-1,1),D=p(-1,-1,1);
    const E=p(-1,1,-1),F=p(1,1,-1),G=p(1,1,1),H1=p(-1,1,1);
    q(A,B,F,E,c,kod);q(C,D,H1,G,c,kod);q(B,C,G,F,c,kod);q(D,A,E,H1,c,kod);
    q(E,F,G,H1,c,kod);
    if(h-H/2>.05)q(A,B,C,D,c,kod);
  }
  function tyc(A,B,r,c,n=4,kod=-1){
    const [x,y,z]=A, dx=B[0]-x,dy=B[1]-y,dz=B[2]-z;
    const d=Math.hypot(dx,dy,dz),l=Math.hypot(dx,dz);
    if(d<.003)return;
    const a=l?-dz/l:1,b=l?dx/l:0;
    const v=(P,i)=>{
      const h=tau*i/n, u=Math.cos(h)*r,k=Math.sin(h)*r;
      return [P[0]+u*a+k*b*dy/d,P[1]-k*l/d,P[2]+u*b-k*a*dy/d];
    };
    for(let i=0;i<n;i++)q(v(A,i),v(A,i+1),v(B,i+1),v(B,i),c,kod);
  }
  function valec(u,k,h,g,r,R,c,n=12,kod=-1){
    const p=(i,h,r)=>[u+r*Math.cos(i*tau/n),h,k+r*Math.sin(i*tau/n)];
    for(let i=0;i<n;i++)q(p(i,h,r),p(i+1,h,r),p(i+1,g,R),p(i,g,R),typeof c==='number'?c:c[i%c.length],kod);
  }
  function deska(u,k,h,r,c,n=12){
    valec(u,k,h,h,r,0,c,n);
  }
  function stojka(u,k,h,v,r,c){tyc([u,h,k],[u,v,k],r,c);}
  function striska(u,k,h,r,c){
    valec(u,k,h-.15,h,r,r,[c,bila]);
    valec(u,k,h,h+r*.36,r,.08,[c,bila]);
    stojka(u,k,.06,h+r*.4,.043,drevo);
  }
  // Rozsahy trojúhelníků uvnitř společné sítě. Podpěry a plošiny zůstávají pevné.
  let dily,od;
  function zacni(){od=pozice();}
  function konec(typ,u,v){
    if(pozice()>od)(dily??=[]).push({od,do:pozice(),typ,u,v});
  }
  if(druh==='kolo'){
    const h=a.vyska||a.h||31;
    const r=l*.48,hr=Math.max(h-r-1.08,r+Math.min(2.4,r*.106)+.31),R=r*.966,velke=h>88;
    const n=detail?velke?64:48:24;
    const d=Math.min(w*.38,r*.106);
    const p=(i,r,z=0)=>[r*Math.cos(tau*i/n),hr+r*Math.sin(tau*i/n),z];
    const ocelKola=velke?0xdbe3e4:0x9a958c;
    for(const s of [-1,1]){
      const pata=d*s*2.7;
      const A=[0,hr,d*s*1.72];
      for(const j of [-1,1]){
        const podklad=a.paty?.[s+1+(j>0?1:0)]??0;
        const B=[j*r*.48,podklad-.43,pata];
        tyc(B,A,r*.017,ocelKola,detail?7:4);
        kv(B[0],podklad+.12,pata,r*.115,2.1,r*.11,0x96948f);
      }
      zacni();
      for(let i=0;i<n;i++){
        tyc(p(i,R,s*d),p(i+1,R,s*d),r*.0064,ocelKola,4,-91);
        if(detail){
          tyc(p(i,R,s*d),p(i+1,r,0),r*.0027,ocelKola,3);
          tyc(p(i,R,s*d),p(i,r,0),r*.0027,ocelKola,3);
        }
        if(!(i%2))tyc([0,hr,d*s*1.33],p(i,R,-s*d),r*(velke?.0018:.0034),0x6a7579,3);
      }
      konec('venec');
    }
    tyc([0,hr,-d*1.91],[0,hr,d*1.91],r*.051,ocelKola,10);
    if(detail){
      zacni();
      for(let i=0;i<n;i++)tyc(p(i,r),p(i+1,r),r*.0048,ocelKola);
      konec('venec');
    }
    for(let i=0;i<n;i++){
      if(i%(detail?velke?2:3:2))continue;
      const [u,v]=p(i,r);
      const L=velke?4.7:Math.min(3.35,r*.131),H=velke?2.54:Math.min(2.42,L*.82),W=velke?4.95:Math.min(3.3,1.1*d);
      const g=velke?v+H*.08:v-H*.37;
      const bar=velke?0xcad3d6:cervena;
      zacni();
      kv(u,g,0,L,H*.67,W,sklo,-92);
      kv(u,g-H*.39,0,L*1.03,H*.23,W*1.05,bar);
      kv(u,g+H*.37,0,L*1.03,H*.15,W*1.05,bar);
      if(detail)for(const j of [-1,1])for(const s of [-1,1]){
        kv(u+L*.48*s,g,W*.49*j,L*.061,H*.74,.13,bar);
        kv(u+L*.17*s,g,W*.5*j,.067,H*.68,.09,ocelKola);
      }
      konec('kabina',u,v-hr);
    }
    return {x,y:y+hr,z,dx,dz,r,dily};
  }else if(druh==='volnyPad'){
    const h=a.h||a.vyska||28;
    for(const s of [-1,1])for(const j of [-1,1])stojka(.73*s,.73*j,-.4,h,.12,bila);
    const n=Math.ceil(h/(detail?2.1:5));
    for(let i=0;i<n;i++)for(const s of [-1,1]){
      const k=i%2?.73:-.73;
      tyc([k,i*h/n,s*.73],[-k,(i+1)*h/n,s*.73],.086,cervena);
      tyc([s*.73,i*h/n,k],[s*.73,(i+1)*h/n,-k],.086,cervena);
    }
    kv(0,h,0,2.1,1.8,2.1,cervena);
    zacni();
    valec(0,0,h*.32,h*.32+.98,2.45,2.45,zluta);
    for(let j=0;j<12;j++)kv(2.25*Math.cos(tau*j/12),h*.32-.14,2.25*Math.sin(tau*j/12),.76,.46,.74,modra);
    konec('pad');
    return {x,y,z,h,dily};
  }else if(druh==='kolotoc'){
    const r=Math.min(w*.51,8),n=detail?24:12;
    const h=2.55+r*.33;
    valec(0,0,-.44,.38,r,r,cervena,n);
    deska(0,0,.38,r,0xdcae77,n);
    zacni();
    valec(0,0,.38,h,r*.16,r*.16,[zluta,cervena],n);
    valec(0,0,h,h+.23,r*1.04,r*1.04,zluta,n,-91);
    valec(0,0,h+.23,h+r*.47,r*1.04,.1,[cervena,bila],n);
    for(let j=0;j<12;j++){
      const u=r*.71*Math.cos(tau*j/12),k=r*.71*Math.sin(tau*j/12),g=j%2?1.1:1.55;
      stojka(u,k,.38,h+.1,.036,zluta);
      if(!detail)continue;
      const v=-Math.sin(tau*j/12),b=Math.cos(tau*j/12);
      tyc([u-v*.51,g,k-b*.51],[u+v*.48,g,k+b*.48],.3,barvy[j%6],6);
      kv(u+v*.45,g+.29,k+b*.45,.37,.45,.37,bila);
      for(const i of [-1,1])tyc([u+i*v*.3,g,k+i*b*.3],[u+i*v*.54,g-.43,k+i*b*.54],.07,bila);
    }
    konec('kolotoc');
    return {x,y,z,r,dily};
  }else if(druh==='pout'){
    for(const s of [-1,1]){
      kv(3*s,2.32,0,.54,4.96,.68,cervena);
      valec(s*3,0,4.8,6.2,.72,.01,[cervena,bila]);
      for(let i=0;i<4;i++)kv(3*s,1.1+i*.84,0,.56,.315,.7,bila);
    }
    kv(0,4.1,0,5.6,.64,.31,modra);
    for(let i=-5;i<=5;i++)kv(i*.49,4.11,0,.23,.26,.4,svetlo,-91);
  }else if(druh==='majak'){
    const h=omez(a.h||a.vyska||17,5,106),r=Math.min(5.2,Math.max(1.3,Math.min(w*.48,h*.175)));
    const n=detail?24:10;
    valec(0,0,-(a.sokl||2),h*.75,r,r*.75,bila,n);
    valec(0,0,h*.73,h*.78,r*.78,r*.99,bila,n);
    valec(0,0,h*.78,h*.795,r*1.07,r*1.07,cervena,n);
    deska(0,0,h*.795,r*1.07,0xd6c6ab,n);
    valec(0,0,h*.795,h*.853,r*.61,r*.59,cervena,n);
    valec(0,0,h*.853,h*.937,r*.59,r*.59,[svetlo,0xffefb7],n,-93);
    valec(0,0,h*.937,h,r*.7,.04,cervena,n);
    stojka(0,0,h-.3,h+1.6,.058,kov);
    if(detail){
      const o=(i,k,v)=>[k*r*Math.cos(tau*i/12),v,k*r*Math.sin(tau*i/12)];
      for(let i=0;i<12;i++){
        tyc(o(i,1,h*.793),o(i,1,h*.792+1.08),.032,kov);
        tyc(o(i,1,h*.792+1.08),o(i+1,1,h*.792+1.08),.042,kov);
        tyc(o(i,.59,h*.852),o(i,.59,h*.94),.045,tmava);
      }
      for(let i=2;i<h*.73;i+=3.8)kv(0,i,0,.57,.97,2*r*(1.025-i/h*.33),tmava);
      kv(0,1.05,-r,1.11,2.29,.34,cervena);
    }
  }else if(druh==='benzin'){
    const h=omez(a.vyska||5.45,3.8,8.7),d=Math.max(1,Math.floor(l/6));
    const r=w*.33;
    kv(0,h-.42,0,l,.84,w,bila);
    kv(0,h-.3,0,l+.05,.45,w+.05,zelena);
    kv(0,h-.64,0,l+.07,.11,w+.07,zluta);
    for(let i=0;i<d;i++){
      const u=(i-(d-1)/2)*l/d;
      kv(u,h*.44,0,.42,h*.98,.62,ocel);
      kv(u,.04,0,1.33,.25,r*2.07,0xcac6b9);
      for(const s of [-1,1]){
        const k=s*r*.66;
        const svet=(x,z)=>[u+x,h-.86,k+z];
        q(svet(-.53,-.21),svet(.53,-.21),svet(.53,.21),svet(-.53,.21),bila,-10);
        kv(u,1,k,.67,1.67,.88,zelena);
        kv(u,1.46,k,.73,.77,.94,bila);
        if(!detail)continue;
        kv(u,1.53,k,.76,.32,.61,tmava);
        kv(u,1.57,k,.78,.136,.47,0x92ad8c);
        for(const j of [-1,1]){
          const a=u+j*.43;
          tyc([a,1.39,k],[a+j*.18,.41,k+s*.38],.032,tmava);
          tyc([a+j*.18,.41,k+s*.38],[a,1.5,k+s*.42],.031,tmava);
          kv(a,1.27,k+s*.34,.115,.32,.14,j>0?cervena:zelena);
        }
      }
    }
  }else if(druh==='metro'){
    const znak=a.dvere?-.19:-2.3;
    if(a.dvere){
      kv(.053,1.08,0,.42,2.95,2.74,kov);
      kv(-.13,1.133,0,.16,2.63,2.43,sklo);
      kv(-.21,1.159,0,.09,2.61,.086,ocel);
      kv(-.22,1.06,0,.09,.13,2.46,bila);
    }else{
      // Podlaha je pochozí v úrovni chodníku, podzemní část schodiště
      // se promítá v materiálu podle polohy kamery.
      kv(0,-.196,0,4.86,.68,2.42,0x737572);
      q([-2.37,.154,-1.15],[2.37,.154,-1.15],[2.37,.154,1.15],[-2.37,.154,1.15],kov,
        [-85.25,-85.25,-84.75,-84.75],[0,4.74,4.74,0]);
      for(const s of [-1,1]){
        kv(0,.21,s*1.23,4.86,1.03,.21,0x777e81);
        kv(0,.76,s*1.23,4.93,.085,.237,0xb5b0a7);
        for(const i of [-1,0,1])stojka(i*2.31,s*1.23,.76,1.22,.047,kov);
        tyc([-2.36,1.22,s*1.23],[2.36,1.22,s*1.23],.055,ocel);
        stojka(-2.28,s*1.23,.8,3.07,.083,kov);
      }
      kv(2.32,.21,0,.214,1.03,2.32,0x777e81);
      tyc([2.31,1.22,-1.23],[2.31,1.22,1.23],.055,ocel);
    }
    kv(znak,2.93,0,.24,.89,2.7,0x28528b);
    const p=[[-.42,-.28],[-.42,.29],[0,-.083],[.42,.29],[.42,-.28]];
    for(let i=1;i<p.length;i++){
      const u=([k,h])=>[znak-.14,2.93+h,k];tyc(u(p[i-1]),u(p[i]),.072,bila);
    }
  }else if(druh==='stanek'||druh==='trh'){
    const L=omez(l,1.7,5.2),W=omez(w,1.3,3.25);
    const platno=[0xa44636,0xc47932,0x325878,0x406d59,0x9a3538,0x2a7665][poradi%6];
    const vys=2.28+.08*Math.sin(poradi*4.92),spic=vys+.56+.13*Math.cos(poradi*2.9);
    for(const s of [-1,1]){
      const n=detail && poradi%5!==2?11:1;
      for(let i=0;i<n;i++){
        const u=(i/n-.5)*L,b=u+L/n,v=s*W*.5,bar=i%2?0xefe3c4:platno;
        q([u,vys,v],[b,vys,v],[b,spic,0],[u,spic,0],bar);
        q([u,vys,v],[b,vys,v],[b,vys-.164,v],[u,vys-.164,v],bar);
      }
      for(const j of [-1,1])stojka(j*(L/2-.14),s*(W/2-.14),-.16,vys+.042,.065,drevo);
      if(detail)kv(0,vys-.068,s*(W/2-.14),L-.21,.113,.092,0x754622);
    }
    if(druh==='stanek'){
      kv(0,1.03,W*.42,L-.23,2.56,.125,0x767061);
      for(const s of [-1,1])kv(s*(L/2-.17),1.04,0,.1,2.43,W*.9,0x827056);
    }
    const pult=druh==='trh'?-.091:-W*.276;
    kv(0,.413,pult,L-.23,1.08,.75,0x915a36);
    kv(0,.981,pult,L-.127,.085,.93,0xd4a164);
    if(detail){
      for(const s of [-1,1])for(const v of [.24,.46,.68,.9])
        kv(0,v,pult+s*.377,L-.26,.021,.027,0x623f32);
      const ovoce=[0xb6251e,0x84a528,0xee9824,0xe5cc44,0x7b365a,0x459043];
      const n=omez(Math.floor(L/.63),3,6),len=(L-.25)/n;
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*len,v=pult+.06;
        kv(u,1.106,v,len-.036,.157,.58,0x774827);
        const druh=ovoce[(i+poradi)%6];
        const r=Math.min(.096,len*.151);
        for(let j=0;j<7;j++){
          const x=j<6?u+(j%3-1)*r*1.94:u;
          const k=j<6?v+(j<3?-.116:.116):v;
          const y=j===6?1.31:1.194+.018*Math.sin(i+3*j);
          valec(x,k,y-.043,y+.07,r,r*.79,druh,5);
          valec(x,k,y+.07,y+.092,r*.79,.01,druh,5);
        }
        for(const s of [-1,1])kv(u,1.106,v+s*.303,.23,.118,.016,0xe9dcb6);
      }
    }
  }else if(druh==='stolky'){
    valec(0,0,.78,.85,.58,.58,0xb18453);deska(0,0,.85,.58,0xcdab77);
    stojka(0,0,0,.82,.063,kov);
    for(const s of [-1,1]){
      kv(0,.503,.806*s,.48,.07,.45,drevo);
      kv(0,.751,1.006*s,.48,.42,.046,drevo);
      for(const i of [-1,1])for(const j of [-1,1])stojka(.206*i,.806*s+.196*j,-.02,.52,.021,kov);
    }
    striska(0,0,2.23,1.21,c);
    for(const s of [-1,1]){
      deska(.18*s,.26*s,.868,.126,bila,8);
      valec(.18*s,.26*s,.867,.979,.053,.069,bila,8);
      deska(.18*s,.26*s,.979,.068,0x673b28,8);
    }
  }else if(druh==='odpad'){
    for(const s of [-1,1]){
      const x=.614*s;
      kv(x,.59,0,1.1,.94,.87,0x444e4b);
      kv(x,1.11,0,1.15,.146,.94,0x667772);
      kv(x,1.21,0,.68,.055,.69,kov);
      for(const i of [-1,1])for(const j of [-1,1])kv(x+i*.433,.11,j*.36,.113,.214,.137,tmava);
    }
  }else if(druh==='zavora'||druh==='zabrana'){
    if(druh==='zavora'){
      kv(-l*.46,.48,0,.34,1.23,.45,0xdc7832);
      for(let i=0;i<11;i++)kv((i-5)*l/11,1.01,0,l/11+.002,.17,.102,i%2?cervena:bila);
      stojka(l*.466,0,-.12,.93,.051,ocel);
    }else{
      for(const s of [-1,1]){
        stojka(s*l*.48,s*.29,0,1.16,.061,ocel);
        tyc([s*l*.48,1.14,s*.29],[-s*l*.08,1.14,s*.29],.058,cervena);
      }
    }
  }else if(druh==='zahony'){
    kv(0,.083,0,l,.29,w,0x775939);
    kv(0,.253,0,l*.973,.14,w*.953,0x567538);
    const n=omez(Math.round(l*w*2),3,18);
    for(let i=0;i<n;i++){
      const u=(i/n-.46)*l,k=((i*3)%7/7-.42)*w;
      kv(u,.352,k,.268,.131,.253,[cervena,zluta,bila,0x93579b][i%4]);
    }
  }else hriste(druh,detail,{q,kv,tyc,stojka,valec,deska},w,c);
}

function hriste(druh,detail,{q,kv,tyc,stojka,valec,deska},w,c){
  if(!detail){
    // Siluety bez provazů, úchytů a šroubů. Zachováme druh a umístění
    // atrakce, i když se při letu přepne okolí do úsporné geometrie.
    if(druh==='houpacka'){
      for(const i of [-1,1])for(const s of [-1,1]){
        q([i*1.89,-.15,s],[i*1.89,-.15,s+.16],[i*1.89,2.52,.16],[i*1.89,2.52,0],drevo);
      }
      kv(0,2.51,0,4,.2,.17,zluta);
    }else if(druh==='skluzavka'||druh==='domecek'){
      const dum=druh==='domecek',r=dum?.79:.46;
      kv(-1.18,dum?1.31:.87,0,2*r,dum?2.75:1.88,2*r,dum?modra:zelena);
      if(dum)for(const s of [-1,1])q([-2.14,2.65,s*.97],[-.2,2.65,s*.97],[-.2,3.33,0],[-2.14,3.33,0],c);
      q([-1.18+r,1.38,.4],[-1.18+r,1.38,-.4],[1.17+r,.35,-.4],[1.17+r,.35,.4],zluta);
    }else if(druh==='sit'){
      stojka(0,0,-.17,3.3,.09,modra);
      for(let i=0;i<6;i++)tyc([0,3.2,0],[2.12*Math.cos(i*tau/6),0,2.12*Math.sin(i*tau/6)],.056,c,3);
    }else if(druh==='prolezacka'){
      for(const x of [-1,1])for(const z of [-1,1])stojka(x,z,-.11,2.22,.084,modra);
      for(const z of [-1,1])kv(0,2.22,z,2,.11,.13,zluta);
    }else if(druh==='vahadlo'||druh==='kladina'){
      tyc([-1.4,.34,0],[1.4,druh==='vahadlo'?.94:.34,0],.16,zluta);
    }else if(druh==='pruzina'){
      kv(0,.68,0,.94,.46,.39,c);
    }else if(druh==='pisek')kv(0,.035,0,w,.21,w,0xe3c996);
    else {
      deska(0,0,.21,1.16,modra,8);
      if(druh==='tocidlo')stojka(0,0,-.17,1.12,.074,cervena);
    }
    return;
  }
  if(druh==='pruzina'){
    const pruz=i=>[.105*Math.cos(i*.79),.095+i*.014,.105*Math.sin(i*.79)];
    valec(0,0,-.16,.114,.19,.19,kov,7);
    for(let i=0;i<25;i++)tyc(pruz(i),pruz(i+1),.033,kov,3);
    kv(0,.49,0,.58,.103,.38,zluta);
    // Sedátko na pružině ve tvaru koníka.
    for(const s of [-1,1]){
      const z=s*.179;
      tyc([-.41,.72,z],[.34,.4,z],.146,c);
      tyc([.28,.51,z],[.33,.94,z],.159,c);
      kv(.42,.93,z,.391,.205,.135,c);
      kv(.28,1.09,z,.071,.168,.1,c);
      kv(.38,.968,z+s*.082,.06,.053,.015,tmava);
    }
    for(const h of [.31,.84])tyc([.26,h,-.36],[.26,h,.36],.053,modra,6);
  }else if(druh==='sit'){
    stojka(0,0,-.22,3.61,.111,modra);
    valec(0,0,3.47,3.65,.17,.082,zluta,8);
    const roh=(i,t)=>[2.12*t*Math.cos(i*tau/6),3.49*(1-t)-.036,2.12*t*Math.sin(i*tau/6)];
    for(let i=0;i<6;i++){
      tyc(roh(i,0),roh(i,1),.044,c,5);
      for(let j=1;j<=6;j++){
        const a=roh(i,j/7),b=roh(i+1,j/7);
        tyc(a,b,.026,j%3===0?modra:c);
        if(j>2)tyc(a,roh(i+1,(j-1)/7),.018,kov,3);
        stojka(a[0],a[2],a[1]-.055,a[1]+.057,.069,zluta);
      }
    }
  }else if(druh==='kladina'){
    for(const s of [-1,1])kv(s*1.16,.136,0,.24,.49,.21,modra);
    kv(0,.411,0,3.1,.155,.184,drevo);
    for(const i of [-1,0,1])stojka(i,.41,-.14,1.35,.052,c);
    tyc([-1,1.35,.41],[1,1.35,.41],.037,zluta,6);
  }else if(druh==='trampolina'){
    deska(0,0,.204,1.01,0x29313a,16);
    valec(0,0,-.1,.241,1.145,1.175,modra,16);
    valec(0,0,.241,.205,1.175,.99,c,16);
    for(let i=0;i<24;i++){
      const x=Math.sin(i*tau/24),z=Math.cos(i*tau/24);
      tyc([x*.83,.211,z*.83],[x, .211,z],.016,ocel,3);
    }
  }else if(druh==='houpacka'){
    for(const i of [-1,1]){
      for(const s of [-1,1])tyc([i*1.89,-.18,s*1.03],[i*1.89,2.52,0],.088,drevo);
      for(const s of [-1,1])tyc([i*.8+s*.29,.49,-.18],[i*.8+s*.29,2.51,0],.021,kov);
      kv(i*.8,.48,-.18,.67,.075,.39,modra);
      kv(i*1.89,1.13,0,.124,.119,1.15,c);
      for(const s of [-1,1])kv(i*.8+s*.29,2.414,0,.095,.134,.159,kov);
      if(i<0){
        kv(-.8,.58,.019,.61,.173,.073,modra);
        for(const s of [-1,1])kv(-.8+s*.29,.581,-.18,.055,.17,.39,modra);
      }
    }
    kv(0,2.51,0,4,.2,.17,zluta);
  }else if(druh==='skluzavka'||druh==='domecek'){
    const dum=druh==='domecek',r=dum?.79:.46;
    for(const i of [-1,1])for(const s of [-1,1]){
      stojka(-1.18+i*r,r*s,-.22,dum?2.64:1.88,.097,drevo);
    }
    kv(-1.18,1.31,0,2*r,.133,2*r,drevo);
    for(const s of [-1,1]){
      kv(-1.18,1.71,r*s,2*r,.62,.074,s<0?zelena:modra);
      if(dum){
        q([-2.14,2.65,s*.97],[-.2,2.65,s*.97],[-.2,3.33,0],[-2.14,3.33,0],c);
        kv(-1.17,2.621,s*.955,1.95,.104,.067,drevo);
        const u=-1.18+s*.932;
        q([u,2.63,-.955],[u,2.63,.955],[u,3.33,0],[u,3.33,0],drevo);
        for(let i=-1;i<=1;i++)kv(-1.17+i*.39,1.721,s*(r+.048),.23,.371,.038,zluta);
        tyc([-1.98,2.09,s*r],[-.39,2.09,s*r],.046,zluta,6);
      }
    }
    const p=(u,s,h)=>[-1.18+r+u*2.35,1.38-u*1.037-.184*Math.sin(Math.PI*u)+h,s*.4];
    for(let i=0;i<5;i++){
      const a=i/5,b=(i+1)/5;
      q(p(a,1,0),p(b,1,0),p(b,-1,0),p(a,-1,0),ocel);
      for(const s of [-1,1])tyc(p(a,s,.181),p(b,s,.181),.032,c,5);
      for(const s of [-1,1])q(p(a,s,0),p(b,s,0),p(b,s,.182),p(a,s,.182),zluta);
    }
    for(const s of [-1,1])stojka(p(.93,s,0)[0],s*.34,-.16,.36,.044,kov);
    if(!detail)return;
    for(const s of [-1,1])tyc([-1.24-r,-.13,s*.315],[-1.18-r,1.39,s*.315],.037,modra);
    for(let i=1;i<=5;i++)kv(-1.24-r,i*.243,0,.139,.069,.69,zluta);
  }else if(druh==='pisek'){
    kv(0,.01,0,w,.139,w,0xe3c996);
    for(const s of [-1,1]){
      kv(0,.136,s*w*.48,w,.23,.132,drevo);
      kv(s*w*.48,.136,0,.132,.23,w,drevo);
    }
    valec(.18,0,.08,.374,.088,.15,cervena,6);
  }else if(druh==='prolezacka'){
    for(const s of [-1,1])for(const i of [-1,1]){
      stojka(s,i,-.15,2.24,.058,modra);
      for(let j=1;j<=7;j++){
        const h=j*.316;
        if(s===1)tyc([-1,h,i],[1,h,i],.034,zluta);
        if(i===1)tyc([s,h,-1],[s,h,1],.034,zelena);
      }
    }
    for(let j=-.75;j<=.75;j+=.25)tyc([j,2.24,1],[j,2.24,-1],.035,cervena);
  }else if(druh==='vahadlo'){
    kv(0,.277,0,.18,.72,.24,modra);
    tyc([-1.4,.34,0],[1.4,.94,0],.115,zluta);
    for(const s of [-1,1]){
      kv(1.25*s,.74+s*.27,0,.34,.12,.43,modra);
      stojka(.98*s,0,.68+s*.21,1.05+s*.21,.043,kov);
      kv(.98*s,1.05+s*.21,0,.086,.083,.44,kov);
    }
  }else if(druh==='tocidlo'){
    valec(0,0,.14,.21,1.16,1.16,modra);
    deska(0,0,.21,1.16,0x628ab1);
    stojka(0,0,-.17,1.12,.074,cervena);
    for(let i=0;i<4;i++){
      const u=Math.cos(i*tau/4),k=Math.sin(i*tau/4);
      stojka(u,k,.19,1.05,.044,zluta);
      tyc([u,1.05,k],[0,1.05,0],.044,zluta);
    }
  }
}
