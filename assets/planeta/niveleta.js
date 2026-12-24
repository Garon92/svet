// Nezávislé vstupy pro jednu mostovku. Výškopis je povrch pod ní,
// výšky nástupů drží celý most i nad hlubokou roklí.
import { omez } from './prostor.js?v=f868bafc';
import { prujezd } from './najezdy.js?v=f868bafc';
import { vyskaLoze } from './koleje.js?v=f868bafc';

const klic=(x,z)=>Math.floor(x)*65536+Math.floor(z);

// Na hraně dlaždice bývají dva nezávislé průsečíky useknuté osy.
// Vzdálenost počítáme v metrech, bez skoku na hraně zaokrouhlení.
export function sitMostu(teren,hloubka) {
  const mapa=new Map(),uzly=[],okoli=new Set();
  function najdi(x,z,t,konec) {
    const k=klic(x,z),r=konec?2:1;
    let volba,cena=Infinity;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++) {
      const seznam=mapa.get(k+i*65536+j);
      if(!seznam)continue;
      for(const a of seznam) {
        const d=(a.bod[0]-x)**2+(a.bod[1]-z)**2;
        if(d>=cena || !!a.t.koleje!==!!t.koleje)continue;
        if(d>.0001) {
          if(!konec || !a.konec || t.trida!==a.t.trida || a.t===t ||
             d>(t.id!=null && t.id===a.t.id?1.65**2:.57**2))continue;
          // Nespárujeme blízké rovnoběžné osy na stejné straně řeky.
          const dx=konec[0]-x,dz=konec[1]-z;
          const ux=a.konec[0]-a.bod[0],uz=a.konec[1]-a.bod[1];
          if(dx*ux+dz*uz>-.58*Math.hypot(dx,dz)*Math.hypot(ux,uz))continue;
        }
        if((!konec || !a.konec) && a.t.vrstva!==t.vrstva)continue;
        volba=a;cena=d;
      }
    }
    return volba;
  }
  function pridej(bod,t,konec) {
    const [x,z]=bod;
    let a=najdi(x,z,t,konec);
    if(!a) {
      const voda=Math.max(0,hloubka?.(x,z)||0), h=teren(x,z);
      a={bod,t,konec,voda:voda>0||h<=0,h:Math.max(0,h+voda),
         hrany:[],brehy:[],strop:Infinity,premez:0};
      const k=klic(x,z);
      if(!mapa.has(k))mapa.set(k,[]);
      mapa.get(k).push(a);uzly.push(a);
      if(konec) {
        const c=klic(x/16,z/16);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)okoli.add(c+i*65536+j);
      }
    }
    return a;
  }
  // Sklon příjezdu čteme po ose, nikoliv po svahu pod mostem.
  function prijezdy(trasy) {
    for(const t of trasy) {
      if(t.most || t.tunel || t.p.length<2)continue;
      for(const s of [-1,1]) {
        const i=s<0?t.p.length-1:0,[x,z]=t.p[i];
        if(!okoli.has(klic(x/16,z/16)))continue;
        const a=najdi(x,z,t,t.p[i+s]);
        if(!a || a.voda || a.hrany.length!==1)continue;
        const loze=t.loze?.[i || 1];
        if(loze) {
          const y=i?loze.at(-1):loze[0];
          if(Number.isFinite(y)) a.h=y;
        }
        const [u,v]=a.hrany[0][0].bod;
        let l=0;
        for(let j=i+s;j>=0 && j<t.p.length;j+=s){
          const [b,c]=t.p[j-s],[p,q]=t.p[j];
          const d=Math.hypot(p-b,q-c);
          if(d<.05)continue;
          const f=Math.min(1,(20-l)/d),m=b+(p-b)*f,n=c+(q-c)*f;
          l+=d*f;
          if(l<19 && j!==0 && j!==t.p.length-1)continue;
          const souhlas=((u-x)*(x-m)+(v-z)*(z-n))/Math.max(.1,l*Math.hypot(u-x,v-z));
          if(l>=6 && souhlas>Math.max(.77,a.shoda||0) && !(hloubka?.(m,n)>0) && teren(m,n)>0) {
            a.shoda=souhlas;
            a.sklon=omez((a.h-teren(m,n))/l,-.065,.065);
          }
          break;
        }
      }
    }
  }
  return {pridej,prijezdy,uzly};
}

// Do indexu patří jen buňky s mostem. Každý skutečný průsečík dvou
// linií je také pás, do kterého nesmí přijít opěra ani sloup.
function podjezdy(trasy,mosty,teren,hloubka) {
  const index=new Map(),spodni=[];
  const pole=(x,z)=>klic(x/32,z/32);
  for(const {cesta:t,uzly} of mosty) {
    let od=0;
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1],[u,v]=t.p[i],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
      if(l<.001)continue;
      const j=pole((x+u)/2,(z+v)/2);
      if(!index.has(j))index.set(j,[]);
      index.get(j).push({x,z,dx,dz,l,od,t,a:uzly[i-1],b:uzly[i]});
      od+=l;
    }
  }
  for(const t of trasy) {
    if(t.tunel || t.podtrida==='steps')continue;
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1],[u,v]=t.p[i],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
      if(l<.1)continue;
      const i1=Math.floor((Math.max(x,u)+4)/32), j1=Math.floor((Math.max(z,v)+4)/32);
      for(let m=Math.floor((Math.min(x,u)-4)/32);m<=i1;m++)for(let n=Math.floor((Math.min(z,v)-4)/32);n<=j1;n++) {
        const pole=index.get(m*65536+n);
        if(!pole)continue;
        for(const b of pole) {
          if(t===b.t || (t.most && !((b.t.vrstva??1)>(t.vrstva??1))) ||
             !t.most && (t.vrstva??0)>(b.t.vrstva??1))continue;
          const det=dz*b.dx-dx*b.dz,sin=Math.abs(det)/(l*b.l);
          if(sin<.24)continue;
          const f=((x-b.x)*dz-(z-b.z)*dx)/det, g=((x-b.x)*b.dz-(z-b.z)*b.dx)/det;
          if(f<0||f>=1||g<0||g>=1)continue;
          const a=x+dx*g,c=z+dz*g;
          if(!t.most && (teren(a,c)<=0 || hloubka?.(a,c)>0))continue;
          const sirka=((t.w||3)*.5+(b.t.w||3)*.44*Math.sqrt(1-sin*sin)+1.85)/sin;
          (b.t.bezPodper??=[]).push([b.od+f*b.l,sirka]);
          const u=b.a,v=b.b;
          if(Math.min(u.vzd+f*b.l,v.vzd+(1-f)*b.l)<Math.max(2.4,(t.w||3)*.42))continue;
          const prostor=prujezd(t);
          if(t.most) {
            spodni.push({u,v,t,i,g,prostor});
          }else{
            const y=(t.loze?.[i]?vyskaLoze(t.loze[i],g):teren(a,c))+prostor;
            u.premez=Math.max(u.premez,y);v.premez=Math.max(v.premez,y);
          }
        }
      }
    }
  }
  return spodni;
}

// Dvě předmostí musí ležet v opačných větvích grafu. Jinak by se
// u rozvětvené rampy mohly za oba břehy považovat dvě ulice na téže straně.
function rozpeti(uzly) {
  const fronta=[];
  for(const a of uzly) {
    const [x,z]=a.bod;
    if((a.hrany.length===1 || a.doseda) && !a.voda && Math.max(Math.abs(x),Math.abs(z))<1279) {
      a.kotva=true;
      a.brehy.push({cil:a,d:0,voda:0});fronta.push([a,a.brehy[0]]);
    }
  }
  for(let i=0;i<fronta.length;i++) {
    const [a,p]=fronta[i];
    if(!a.brehy.includes(p))continue;
    for(const [b,l] of a.hrany) {
      if(b===p.od || b.kotva)continue;
      const d=p.d+l;
      if(b.brehy.length>=2 && b.brehy[1].d<=d)continue;
      const j=b.brehy.findIndex(v=>v.od===a || v.cil===p.cil);
      if(j>=0 && b.brehy[j].d<=d)continue;
      const dalsi={cil:p.cil,d,od:a,voda:p.voda+(a.voda||b.voda?l:0)};
      b.brehy[j<0?b.brehy.length:j]=dalsi;
      b.brehy.sort((a,b)=>a.d-b.d);
      if(b.brehy.length>2)b.brehy.pop();
      fronta.push([b,dalsi]);
    }
  }
  for(const a of uzly) {
    const [p,q]=a.brehy;
    a.vzd=p?.d??Infinity;
    const mez=a.t.koleje?.023:a.t.trida==='path'?.098:.081;
    // Krátký most s nedostatečnou výškou nepřeměníme na schodiště.
    // Sklon mezi dvěma skutečnými nástupy má před tímto omezením přednost.
    if(!p) {a.zaklad=a.h+(a.voda?3.5:2.8);continue;}
    const start=p.cil.h;
    a.strop=start+p.d*mez;
    if(!q) {
      a.zaklad=start+Math.min(p.d*mez,a.voda?Math.max(.6,5.6-start+a.h):0);
      continue;
    }
    const delka=p.d+q.d, f=p.d/delka, sklon=(q.cil.h-start)/delka;
    const primka=start+sklon*p.d;
    const strop=Math.min(a.strop,q.cil.h+q.d*mez);
    // U krátkých křížení necháme prostor pro zaoblení svislého oblouku.
    // Dva protisměrné sklony nemají tvořit ostrou špičku uprostřed.
    a.strop=primka+Math.max(0,strop-primka)*(1-.32*f*f*4);
    const voda=(p.voda+q.voda)/delka;
    // Podepřená suchá estakáda nepotřebuje žádné automatické vzepětí.
    // Přes vodu je malé vyklenutí společné i pro rozdělenou osu.
    const oblouk=4*f*(1-f)*Math.min(1,voda*2)*(
      a.t.koleje?Math.min(3,delka*.0026):Math.min(21,delka*(.004+omez((delka-420)/1100,0,1)*.005)));
    const tecna=(p,f,s)=>p.cil.sklon==null?0:
      omez((p.cil.sklon-s)*p.d*(1-f)**2,-.68,.68);
    a.zaklad=primka+oblouk+.55*(tecna(p,f,sklon)+tecna(q,1-f,-sklon));
  }
}

// Stoupání přenášíme po celé délce mostu i od nutných podjezdů.
// Závěrečné vyhlazení už nesmí prolomit spodní obálku ani hnout kotvou.
function srovnej(uzly) {
  const fronta=[];
  for(const a of uzly) {
    if(a.kotva){a.y=a.h;continue;}
    const dno=a.h+(a.voda?Math.min(.68,a.vzd*.085):0);
    const voda=a.voda && a.t.nadVodou ? a.h+a.t.nadVodou+.55:0;
    a.min=Math.max(dno,Math.min(a.strop,Math.max(a.premez,voda)));
    a.y=Math.max(a.min,Math.min(a.strop,a.zaklad));
    fronta.push(a);
  }
  for(let i=0;i<fronta.length;i++) {
    const a=fronta[i];
    for(const [b,d] of a.hrany) {
      if(b.kotva)continue;
      const y=Math.min(b.strop,a.y-d*(b.t.koleje?.017:b.t.trida==='path'?.061:.054));
      if(y>b.y+.002) {b.y=y;fronta.push(b);}
    }
  }
  // Střídáme směr a použijeme nadrelaxaci. Profil nezlomí krátký
  // mezibod uprostřed delšího úseku. Kotvy držíme, dolní mez má
  // přednost i v poslední iteraci.
  for(let k=0;k<24;k++)for(let j=0;j<uzly.length;j++) {
    const a=uzly[k%2?j:uzly.length-1-j];
    if(a.kotva || !a.hrany.length)continue;
    let vaha=0, soucet=0;
    for(const [b,d] of a.hrany){soucet+=b.y/d;vaha+=1/d;}
    a.y=Math.max(a.min,1.32*soucet/vaha-.32*a.y);
  }
}

export function nivelace(trasy,mosty,uzly,teren,hloubka) {
  rozpeti(uzly);
  const spodni=podjezdy(trasy,mosty,teren,hloubka);
  srovnej(uzly);
  if(spodni.length) {
    const osy=new Map(mosty.map(({cesta,uzly})=>[cesta,uzly]));
    for(const {u,v,t,i,g,prostor} of spodni){
      const p=osy.get(t);
      if(!p)continue;
      const y=p[i-1].y*(1-g)+p[i].y*g+prostor;
      u.premez=Math.max(u.premez,y);v.premez=Math.max(v.premez,y);
    }
    srovnej(uzly);
  }
  for(const {cesta:t,uzly:a} of mosty) {
    t.niveleta=a.map(u=>u.y);
    let strop=0;
    for(const u of a)strop=Math.max(strop,u.y-u.h);
    t.rozpeti=omez(strop*1.35,34,270);
  }
}
