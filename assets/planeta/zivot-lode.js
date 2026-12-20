// Poloha mola nebo kotviště pochází z mapy. Jednotlivé lodě, jejich
// rozměry, obsazení stání i pohyb na hladině jsou odhady hry.
import { generator, indexBudov, meze, omez, povrch, uvnitr } from './prostor.js?v=dab74465';
import { hloubkaVody } from './spad.js?v=dab74465';
import { stavebnice } from './zivot-modely.js?v=dab74465';

// Délka, šířka, výška boku nad hladinou a barva trupu.
const typy={
  clun:[5.6,2.01,.57,0x186c85,'Motorový člun','Všimni si motoru zavěšeného přes záď. Při zatáčení se otáčí i s lodním šroubem.'],
  plachetnice:[10.3,3.32,.93,0xe9e9dc,'Plachetnice','V přístavu je plachta sbalená na ráhně. Šikmá lana drží stěžeň vzpřímený.'],
  jachta:[11.7,3.72,1.26,0xf5ebd7,'Kajutová loď','Kormidelna je vysoko, aby z ní bylo vidět přes příď.'],
  pracovni:[13.6,4.52,1.39,0x99362e,'Pracovní loď','Za kormidelnou je volná paluba pro náklad. Na boku visí odrazníky.'],
  trajekt:[29.3,7.53,1.98,0x1b415d,'Osobní přívoz','Řady oken nad palubou prozrazují prostor pro cestující.'],
};

function useky(objekt,uloz) {
  const {p,plocha}=objekt;
  for(let i=plocha ? 0 : 1;i<p.length;i++) {
    const [x,z]=p[i?i-1:p.length-1],dx=p[i][0]-x,dz=p[i][1]-z,l=Math.hypot(dx,dz);
    if(l>.03) uloz({x,z,dx:dx/l,dz:dz/l,l,r:plocha ? 0 : 1.2});
  }
}

export function rozmisteniLodi(data) {
  if(!data.pristavy?.length) return [];
  const zem=povrch(data),voda=hloubkaVody(data),dum=indexBudov(data.domy||[]);
  const hloubka=voda||((x,z)=>-zem(x,z));
  const okraj=(data.size-1)*data.step/2-2;
  const mola=[],plochy=[],okoli=[],cile=[],lode=[],prekazky=[];
  for(const a of data.pristavy) {
    if(!a.p?.length) continue;
    if(a.typ==='molo') {
      useky(a,t=>mola.push(t));
      if(a.plocha) {
        plochy.push({p:a.p,diry:a.diry,...meze(a.p)});
        for(const p of a.diry||[])useky({p,plocha:true},t=>mola.push(t));
      }
    } else if(a.typ==='trajekt'||a.typ==='kotviste') cile.push(a);
    else okoli.push(a);
  }
  for(const t of data.trasy || []) if(t.most || t.koleje)
    useky(t,q=>prekazky.push({...q,r:(t.w||3)/2}));
  for(const q of mola) prekazky.push(q);
  const index=new Map(),klic=(x,z)=>Math.floor(x/28)*65536+Math.floor(z/28);
  function zapis(b,u,v,r) {
    for(let i=Math.floor((Math.min(b.x,u)-r)/28);i<=Math.floor((Math.max(b.x,u)+r)/28);i++)
      for(let j=Math.floor((Math.min(b.z,v)-r)/28);j<=Math.floor((Math.max(b.z,v)+r)/28);j++) {
        const k=i*65536+j;
        if(!index.has(k)) index.set(k,[]);
        index.get(k).push(b);
      }
  }
  for(const t of prekazky) zapis(t,t.x+t.dx*t.l,t.z+t.dz*t.l,t.r+19);
  // Oddělující osy obou trupů. Proti molu se navíc započítá půlka
  // jeho šířky. Funguje pro šikmá mola a křížení sousedních ramen.
  function prekryv(x,z,dx,dz,l,w,b) {
    const q=b.l*.5,r=b.r;
    const u=x-b.x-b.dx*q,v=z-b.z-b.dz*q;
    const c=Math.abs(dx*b.dx+dz*b.dz),s=Math.abs(dx*b.dz-dz*b.dx);
    return Math.abs(u*dx+v*dz)<l+c*q+s*r &&
      Math.abs(u*dz-v*dx)<w+c*r+s*q &&
      Math.abs(u*b.dx+v*b.dz)<q+c*l+s*w &&
      Math.abs(u*b.dz-v*b.dx)<r+c*w+s*l;
  }
  function zkus(typ,x,z,dx,dz,meritko,nahoda) {
    const [L,W]=typy[typ],l=L*.5*meritko,w=W*.5*meritko;
    if(Math.max(Math.abs(x),Math.abs(z))+l>okraj || lode.length>=740) return false;
    const hl=hloubka(x,z);
    if(!(hl>.12)) return false;
    if(plochy.some(a=>a.x0<=x && a.x1>=x && a.z0<=z && a.z1>=z && uvnitr(a.p,x,z) && !a.diry?.some(p=>uvnitr(p,x,z)))) return false;
    for(const o of index.get(klic(x,z))||[]) if(prekryv(x,z,dx,dz,l+.32,w+.31,o)) return false;
    const y=voda ? zem(x,z)+hl : 0;
    for(let i=0,n=Math.ceil(l/1.94);i<=n;i++) for(const b of [-w,0,w]) {
      const a=l*(i*2/n-1),u=x+dx*a-dz*b,v=z+dz*a+dx*b;
      const h=hloubka(u,v);
      if(!(h>.075)||dum(u,v)>y || voda && Math.abs(zem(u,v)+h-y)>.18) return false;
    }
    const o={typ,x,z,y,dx,dz,l,w,meritko,faze:nahoda()*6.28,odstin:nahoda()};
    lode.push(o);
    zapis({x:x-l*dx,z:z-l*dz,dx,dz,l:l*2,r:w},x+l*dx,z+l*dz,19);
    return true;
  }
  const vzdalenost=(u,x,z)=>{
    const a=x-u.x,b=z-u.z;
    const t=omez(a*u.dx+b*u.dz,0,u.l);
    return (a-t*u.dx)**2+(b-t*u.dz)**2;
  };
  // U značky přívozu vyhradíme nejprve dlouhou stranu mola pro jednu
  // loď. Bez vhodné vody se odhad nepřesouvá do jiné části zálivu.
  for(const cil of cile) {
    const [x,z]=cil.p[0], rng=generator(['privoz',data.origin,x,z]);
    if(cil.typ==='kotviste') {
      const a=rng()*6.28;
      zkus('plachetnice',x,z,Math.sin(a),Math.cos(a),.8+.28*rng(),rng);
      continue;
    }
    const misto=mola.filter(t=>t.l>21 && vzdalenost(t,x,z)<65**2);
    misto.sort((a,b)=>vzdalenost(a,x,z)-vzdalenost(b,x,z));
    jeden: for(const m of misto) {
      const pos=omez((x-m.x)*m.dx+(z-m.z)*m.dz,11,m.l-11);
      for(const s of [-1,1]) {
        const v=s*(m.r+4.41);
        if(zkus('trajekt',m.x+pos*m.dx-m.dz*v,m.z+pos*m.dz+m.dx*v,m.dx,m.dz,.815+.212*rng(),rng)) break jeden;
      }
    }
  }
  function pobliz(x,z,typ) {
    return okoli.some(a=>a.typ===typ && (a.plocha && uvnitr(a.p,x,z) ||
      a.p.some(([u,v])=>(x-u)**2+(z-v)**2<(a.plocha ? 39 : 113)**2)));
  }
  // Uvnitř marín kotví lodě převážně zádí k molu. Na ostatních březích
  // řadíme čluny řidčeji podél mola a necháme místo pro přístup k vodě.
  for(const t of mola) {
    if(t.l<6 || lode.length>=740) continue;
    const {x,z,dx,dz,l}=t;
    const marina=pobliz(x+l*dx/2,z+l*dz/2,'marina');
    const pristav=pobliz(x+l*dx/2,z+l*dz/2,'pristav');
    const rng=generator(['molo',data.origin,x,z]);
    if(!marina && !pristav && rng()>.64) continue;
    for(const s of [-1,1]) {
      const krok=marina ? 4.86 : l>22 ? 16.7 : 7.6;
      for(let d=Math.min(krok*.5,l*.5);d<=l-1.9;d+=krok) {
        if(rng()>(marina ? .8:pristav ? .64:.426)) continue;
        const f=rng();
        const typ=marina ? (f<.53?'plachetnice':f<.83?'jachta':'clun') :
          l<18 ? 'clun' : f<(pristav ? .87:.42) ? 'pracovni' : f<.57?'jachta':'clun';
        const k=.856+.212*rng(),v=s*(t.r+.74+typy[typ][marina?0:1]*.5*k);
        const u=x+d*dx-v*dz,b=z+d*dz+v*dx;
        const smer=rng()<.23?-1:1;
        zkus(typ,u,b,marina?-s*dz:smer*dx,marina?s*dx:smer*dz,k,rng);
      }
    }
  }
  return lode;
}

const kov=0xa4b5ba, svetla=0xf5f2e7, tmava=0x172b38, okno=0x2a5667, drevo=0xb88153;
function postav(T,typ,detail) {
  const {pas,tyc,box,plech,oval,spoj}=stavebnice(T);
  const [delka,sirka,H,lak]=typy[typ], L=delka*.5,W=sirka*.5;
  const trajekt=typ==='trajekt', plachta=typ==='plachetnice', maly=typ==='clun', prace=typ==='pracovni';
  const tvar=[[-1,.012,.22],[-.918,.328,.145],[-.722,.688,.073],[-.436,.902,.024],[-.123,1,0],
    [.193,1,0],[.62,.952,.01],[.862,.844,.017],[.992,.74,.032]];
  function bod(s,[z,w,h],j) {
    const [x,y,a]=[[.015,-.804,.822],[.683,-.45,.935],[.916,-.092,.98],[.971,.139,.99],[.979,.219,.992],
      [1,.871,.998],[1,.994,1],[.883,1,1],[0,1,1]][j];
    const b=trajekt||prace ? z<-.6?Math.sqrt(w):.87+.13*w:w;
    return [s*x*W*b,(y+h)*H,z*a*L];
  }
  for(const s of [-1,1]) {
    const rady=tvar.map(r=>Array.from({length:9},(_,j)=>bod(s,r,j)));
    pas(tmava,rady.map(r=>r.slice(0,4)),s<0);
    pas(svetla,rady.map(r=>r.slice(3,5)),s<0);
    pas(-52,rady.map(r=>r.slice(4,6)),s<0);
    pas(tmava,rady.map(r=>r.slice(5,7)),s<0);
    pas(svetla,rady.map(r=>r.slice(6,8)),s<0);
    pas(drevo,rady.map(r=>r.slice(7,9)),s<0);
    pas(lak,rady.at(-1).slice(0,8).map(([x,y,z])=>[[x,y,z],[0,y,z]]),s<0);
    if(!detail) continue;
    const vaha=trajekt ? .92:maly ? .28:.49;
    let pred;
    for(const j of [1,2,3,4,5,6,7,8]) {
      const [x,y,z]=rady[j][6],vrch=[x,y+vaha,z];
      if(!maly || j<4) {
        tyc(kov,[x,y,z],vrch,trajekt ? .039:.019);
        if(pred) tyc(kov,pred,vrch,trajekt ? .042:.017);
      }
      pred=vrch;
      if(j>=3 && j<=6 && !maly) {
        const tl=trajekt ? .253:.145;
        oval(prace?tmava:svetla,x+s*tl*.61,y-.21,z,tl,tl*1.94,tl);
        tyc(tmava,[x,y+vaha,z],[x+s*tl*.61,y-.12,z],.013);
      }
    }
  }
  if(!maly && detail) {
    tyc(kov,bod(-1,tvar[8],6),bod(1,tvar[8],6),.033);
    for(const s of [-1,1]) {
      const [x,y,z]=bod(s,tvar[8],6);
      tyc(kov,[x,y+.482,z],[0,y+.482,z],.024);
      if(!prace && !trajekt) {
        // Kokpit, zadní sedáky, úchyty a světlíky v kajutě.
        plech(svetla,s*.513*W,H+.17,.758*L,.161*W,.177,.167*L);
        box(0xe4ddca,s*.516*W,H+.373,.758*L,.153*W,.029,.152*L);
        for(const z of [-.365*L,.635*L]) tyc(kov,[s*.82*W,H,z],[s*.82*W,H+.149,z],.061);
      }
    }
  }
  if(maly) {
    if(!detail) return spoj();
    for(const z of [-.54,.18,.704]) box(drevo,0,H+.072,L*z,.65*W,.066,.169);
    plech(tmava,0,H-.16,L+.12,.175,.369,.171);
    tyc(tmava,[0,H-.26,L+.15],[0,-.224,L+.27],.056);
  } else {
    const z=prace?-.264*L:trajekt?-.048*L:.054*L;
    const sir=W*(trajekt ? .869:prace ? .69:.614),dl=L*(trajekt ? .693:prace ? .292:.482);
    const pocet=trajekt ? 2 : 1,h=trajekt?2.45:prace?1.98:plachta ? .66:1.28;
    for(let j=0;j<pocet;j++) {
      const y=H+j*h;
      plech(svetla,0,y+.34*h,z,sir,.353*h,dl);
      plech(okno,0,y+.76*h,z,sir*.959,.19*h,dl*.949);
      plech(svetla,0,y+.958*h,z,sir*1.038,.052*h,dl*.999);
      if(detail) for(const s of [-1,1]) {
        const n=trajekt?12:4;
        for(let i=0;i<n;i++) box(svetla,s*sir*.966,y+.758*h,z+dl*(i/(n-1)-.5)*1.69,.041,.207*h,.05);
        for(const a of [-1,1]) box(svetla,s*.369*sir,y+.761*h,z+a*dl*.947,.042,.217*h,.032);
        box(s<0?0xc84332:0x20945f,s*sir,y+h,z-dl*.684,.047,.057,.085);
      }
    }
    const strop=H+pocet*h;
    if(plachta) {
      const z=-L*.113,h=delka*1.176;
      if(detail) plech(0x224867,0,strop+.036,-.32*L,.366,.029,.269);
      if(detail) plech(0x2d4556,0,strop+.038,.306*L,.392,.028,.226);
      tyc(kov,[0,strop,z],[0,h,z],.059);
      tyc(kov,[-W*.768,h*.63,z],[W*.768,h*.63,z],.028);
      tyc(0x134465,[0,H+1.53,z],[0,H+1.53,L*.716],.133);
      if(detail) for(const s of [-1,1]) {
        tyc(kov,[s*W*.919,H,z+.34],[s*.715*W,h*.63,z],.013);
        tyc(kov,[s*.715*W,h*.63,z],[0,h,z],.012);
        tyc(kov,[0,h,z],[0,H*1.074,L*s*.936],.014);
      }
      box(0xe4b248,.042,h-.48,z+.24,.009,.155,.265);
    } else {
      tyc(kov,[0,strop,z],[0,strop+1.72,z],.049);
      tyc(kov,[-.507,strop+.91,z],[.507,strop+.91,z],.042);
      oval(svetla,0,strop+.48,z,.316,.119,.201);
      if(prace||trajekt) {
        const d=dl*.62;
        plech(0xdb7323,0,strop+.413,z+d,.36,.484,.459);
        box(tmava,0,strop+.936,z+d,.359,.079,.423);
      }
      if(prace) {
        tyc(0xe6a638,[0,H,L*.48],[0,H+2.55,L*.48],.186);
        tyc(0xe6a638,[0,H+2.45,L*.48],[0,H+3.33,L*.88],.113);
        tyc(tmava,[0,H+3.35,L*.88],[0,H+.566,L*.88],.021);
      }
    }
  }
  return spoj();
}

export function lode(T,scena,data,uspora) {
  const lode=rozmisteniLodi(data);
  if(!lode.length) return;
  const site=new Map(),m=new T.Object3D(),barva=new T.Color(),okoli=[];
  const limit=uspora?22:52;
  for(const typ of new Set(lode.map(o=>o.typ))) for(const detail of [true,false]) {
    const geo=postav(T,typ,detail),mat=new T.MeshPhongMaterial({vertexColors:true,shininess:27,specular:0x121f22});
    const sit=new T.InstancedMesh(geo,mat,limit);
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float povrchZ;\n'+shader.vertexShader.replace('#include <color_vertex>',
        `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb=povrchZ==52. ? instanceColor : color;
        #endif`);
    };
    const [,,,,nazev,popis]=typy[typ];
    sit.userData.objev={id:'lod',nazev,popis,puvod:'Mapa ukazuje molo nebo kotviště. Druh lodi i místo uvázání odhadla hra. Nemáme údaje o skutečných plavidlech.'};
    sit.name=typ;
    sit.castShadow=detail;
    sit.count=0;
    sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scena.add(sit);
    site.set(detail?typ:typ+'Dalka',sit);
  }
  function krok(t,p) {
    for(const sit of site.values()) sit.count=0;
    okoli.length=0;
    const dosah=uspora?315:635;
    for(const o of lode) {
      o.dalka=(o.x-p.x)**2+(o.z-p.z)**2+(o.y-p.y)**2;
      if(o.dalka<dosah**2) okoli.push(o);
    }
    okoli.sort((a,b)=>a.dalka-b.dalka);
    for(const o of okoli) {
      const celek=site.get(o.typ), dalka=site.get(o.typ+'Dalka');
      if(celek.count+dalka.count>=limit) continue;
      const sit=o.dalka<(uspora?58:104)**2 ? celek:dalka;
      const s=o.faze+t*(1.15+.36*o.odstin);
      m.position.set(o.x,o.y+.044*Math.sin(s),o.z);
      m.rotation.set(.009*Math.cos(s),Math.atan2(-o.dx,-o.dz)+.004*Math.cos(s*.71),.019*Math.sin(s*1.17),'YXZ');
      m.scale.setScalar(o.meritko);
      m.updateMatrix();
      sit.setMatrixAt(sit.count,m.matrix);
      const f=o.odstin,bila=o.typ==='plachetnice'||o.typ==='jachta';
      const barvaBoku=f<(bila ? .56:.35) ? typy[o.typ][3] : f<.7 ? 0x23415a :
        f<.79 ? 0x6a8c94 : f<.872 ? 0x43858c : f<.936 ? 0xdcd6c1 : 0x963c37;
      sit.setColorAt(sit.count++,barva.setHex(barvaBoku));
    }
    for(const sit of site.values()) {
      sit.visible=sit.count>0;
      if(!sit.visible) continue;
      sit.instanceColor.needsUpdate=sit.instanceMatrix.needsUpdate=true;
      sit.computeBoundingSphere();
    }
  }
  function zrus() {
    for(const sit of site.values()) {
      sit.removeFromParent();
      sit.dispose();sit.geometry.dispose();sit.material.dispose();
    }
  }
  return {krok,zrus};
}
