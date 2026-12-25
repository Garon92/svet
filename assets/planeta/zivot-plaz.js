// Pobřeží hledáme u pásu pláže, který mapa označuje přímo, nebo
// který vyšel z podkladů o pobřeží. Samotná mělká voda nestačí.
import { generator, omez, vBudove, klicBunky, klicMista } from './prostor.js?v=bfd31c0c';
import { pokryv, povrchCesty } from './meritko.js?v=bfd31c0c';
import { snezi } from './zivot-teplota.js?v=bfd31c0c';

const popisy={
  plaz:['Po písku','Někdo se raději prochází po břehu. Poznáš, kde začíná mokrý písek?'],
  odpocinek:['Odpočinek na pláži','Na osušce má člověk lepší výhled na hladinu, když sedí čelem k vodě.'],
  brodeni:['U břehu','U hladiny je vidět jen část postavy. Sleduj, jak vysoko sahá voda.'],
  plavec:['Plavání','Při kraulu se paže v záběru střídají. Zkus spočítat, kolikrát se plavec při cestě podél břehu nadechne.'],
};
export function popisPlaze(typ) {
  const zaznam=popisy[typ];
  if(zaznam) return {id:'chodec',nazev:zaznam[0],popis:zaznam[1],
    puvod:'Pás pláže hra určila z mapy a vzhledu pobřeží. Návštěvníky i podmínky ke koupání odhadla. Hloubku a bezpečnost skutečného místa neznáme.'};
}

const smery=Array.from({length:8},(_,i)=>[Math.round(Math.cos(i*Math.PI/4)),Math.round(Math.sin(i*Math.PI/4))]);
export function lideNaPlazi(data,teren,budova,areal,cesta,voda,intenzita) {
  const {size,step,kod}=data;
  if(!kod?.includes(101)) return [];
  const cesty=povrchCesty(data),hloubka=voda||((x,z)=>-teren(x,z));
  const skupiny=[],stred=(size-1)/2, osusky=new Map();
  const mista=new Map(),blok=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
  function obsazeno(x,z,r,rejstrik=mista) {
    const k=blok(x,z);
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const uhly=rejstrik.get(k+i*65536+j);
      if(uhly) for(const [a,b] of uhly) if((x-a)**2+(z-b)**2<r*r) return true;
    }
    return false;
  }
  function volno(x,z) {
    return Math.max(Math.abs(x),Math.abs(z))<1100 && !(areal?.(x,z)>-Infinity) &&
      !cesty(x,z) && !Number.isFinite(cesty.most(x,z)) && !Number.isFinite(budova(x,z));
  }
  function pisek(x,z) {
    return pokryv(data,x,z)===101 && volno(x,z) && teren(x,z)>.09 && hloubka(x,z)<0;
  }
  for(let k=0;k<kod.length;k++) {
    if(kod[k]!==101) continue;
    const i=k%size,j=Math.floor(k/size),u=(i-stred)*step,v=(j-stred)*step;
    if(Math.max(Math.abs(u),Math.abs(v))>1080 || hloubka(u,v)>=0) continue;
    let nx,nz,d=Infinity;
    for(const [a,b] of smery) for(let n=1;n<=3;n++) {
      const l=n*step*(a*b ? Math.SQRT2:1);
      if(l>=d || i+n*a<0 || i+n*a>=size || j+n*b<0 || j+n*b>=size) break;
      const kodBrehu=kod[k+n*(a+b*size)];
      if(kodBrehu===80 && hloubka(u+n*a*step,v+n*b*step)>.05) {
        nx=n*a*step/l; nz=n*b*step/l; d=l;
        break;
      }
      if(kodBrehu!==101 && kodBrehu!==60 && kodBrehu!==30 && kodBrehu!==0) break;
    }
    if(!Number.isFinite(d)) continue;
    let a=0,b=d;
    for(let j=0;j<7;j++) {
      const f=(a+b)*.5;
      if(hloubka(u+nx*f,v+nz*f)>0) b=f;
      else a=f;
    }
    const x=u+nx*b,z=v+nz*b;
    const rng=generator(['plaz',klicBunky(data,u,v,step)]);
    const ruch=Math.max(intenzita(u,v),intenzita(u-67*nx,v-67*nz));
    if(rng()>.22+.7*ruch || obsazeno(x,z,18+9*rng()) || !pisek(u,v) || !volno(x,z)) continue;
    let souvisle=true;
    for(let m=1;m<b && souvisle;m+=1.75) if(!volno(u+nx*m,v+nz*m)) souvisle=false;
    if(!souvisle) continue;
    const lide=[];
    function pridej(typ,p,rychlost=0) {
      const trasa=cesta(p,0,true);
      trasa.pisek=true;
      lide.push({trasa,typ,plaz:true,rychlost,start:rychlost?rng():0,
        barva:rng(),velikost:.934+.155*rng(),rozvrh:rng()*(1.12-.27*ruch)});
    }
    const bod=(r,t=0)=>[x+nx*r-nz*t,z+nz*r+nx*t];
    // Procházku držíme na souvislém pásu písku. Zkoušíme i prostor
    // vedle chodidel, aby na ostrém ohybu lidé nešlapali do vody.
    const radek=(r,t,okraj)=>{
      const [a,b]=bod(r,t),y=teren(a,b);
      if(!pisek(a,b)) return false;
      for(const s of [-okraj,okraj]) {
        const [h,k]=bod(r+s,t);
        if(!pisek(h,k) || Math.abs(teren(h,k)-y)>okraj*.33) return false;
      }
      return true;
    };
    for(const r of [-2.7-rng()*3.4,-b,-b-4.8]) {
      if(!radek(r,0,.81)) continue;
      const okraj=s=>{
        let t=0;
        while(t<11 && radek(r,s*(t+1),.81)) t++;
        return t*s;
      };
      const a=okraj(-1),c=okraj(1);
      if(c-a<7) continue;
      pridej('plaz',[bod(r,a),bod(r,c)],.82+.44*rng());
      break;
    }
    const pocet=1+Math.floor((2.8+3.8*ruch)*rng());
    for(let j=0;j<pocet;j++) {
      const r=-Math.max(b+1,9.5)-rng()*(j<2?11:53),t=(j%2?1:-1)*(.33+9*rng());
      if(!radek(r,t,1.8)) continue;
      const [a,c]=bod(r,t);
      let rovina=true;
      for(const s of [-1,1]) for(const q of [-1,1]) {
        const p=bod(r+s*1.1,t+.72*q);
        if(!pisek(...p) || Math.abs(teren(...p)-teren(a,c))>.165) rovina=false;
      }
      if(rovina && !obsazeno(a,c,3.8,osusky)) {
        const id=blok(a,c);
        if(!osusky.has(id)) osusky.set(id,[]);
        osusky.get(id).push([a,c]);
        pridej('odpocinek',[[a,c],bod(r+1,t+.92*(rng()-.5))]);
      }
    }
    // Nejdříve najdeme mělké místo u břehu, potom souvislý úsek
    // rovnoběžný s břehem. Plavání potřebuje rezervu i pro natažené ruce.
    const posun=(rng()-.5)*12,cil=.267+.56*rng();
    if(rng()<.53+.35*ruch) for(let r=.25;r<4.6;r+=.25) {
      const t=posun;
      const [a,c]=bod(r,t),h=hloubka(a,c);
      if(h>.99) break;
      if(h>cil && volno(a,c)) {
        pridej('brodeni',[[a,c],bod(r+1,t-.36)]);
        break;
      }
    }
    if(rng()<.72+.23*ruch) for(const r of [5.4+7*rng(),12+7*rng(),20]) {
      let volne=true;
      for(let j=-9;j<=9 && volne;j++) for(const s of [-1.4,0,1.4]) {
        const [a,c]=bod(r+s,j);
        if(hloubka(a,c)<.48 || !volno(a,c)) { volne=false;break; }
      }
      if(!volne) continue;
      pridej('plavec',[bod(r,-7),bod(r,7)],.77+.52*rng());
      break;
    }
    if(!lide.length) continue;
    const id=blok(x,z);
    if(!mista.has(id)) mista.set(id,[]);
    mista.get(id).push([x,z]);
    skupiny.push({x0:x-49,x1:x+49,z0:z-49,z1:z+49,lide});
  }
  return skupiny;
}

export function koupani(o,hodina,pocasi,teplota) {
  if(snezi(pocasi) || pocasi?.voda>.26 || pocasi?.den<.41 || hodina<=7 || hodina>=19.8) return false;
  const t=omez(Math.min((hodina-7)*.53,(19.8-hodina)*.72),0,1);
  const mez=o.typ==='plaz' ? 16 : o.typ==='plavec' ? 19 : 18;
  return o.rozvrh<t*omez((teplota-mez)/5,0,1);
}

// U dlouhých mol v marínách mapa často ukazuje jen půdorys bez
// souběžné pěší osy. Z jeho protilehlých hran odvodíme krátkou
// procházku. Nezabíráme už zakreslenou stezku ani průmyslová nábřeží.
export function naMole(data,teren,budova,areal,cesta,voda) {
  const navstevy=[];
  if(!areal || !data.mola?.length) return navstevy;
  const cile=(data.pristavy||[]).filter(o=>o.typ==='marina' || o.typ==='trajekt');
  if(!cile.length) return navstevy;
  const cesty=povrchCesty(data);
  for(const m of data.mola) {
    if(m.p.length!==4 || m.diry?.length || Math.max(m.x1-m.x0,m.z1-m.z0)<24) continue;
    const stred=m.p.map(([x,z],i)=>{
      const [u,v]=m.p[(i+1)%4];
      return [(x+u)*.5,(z+v)*.5];
    });
    const d=i=>Math.hypot(stred[i+2][0]-stred[i][0],stred[i+2][1]-stred[i][1]);
    const k=d(0)>d(1)?0:1, delka=d(k),sirka=d(1-k);
    if(delka<32 || sirka<1.98 || sirka>9.2) continue;
    const [x,z]=stred[k],dx=(stred[k+2][0]-x)/delka,dz=(stred[k+2][1]-z)/delka;
    const rng=generator(['prochazka',klicMista(data,x,z)]);
    if(rng()>.39+delka*.0026) continue;
    const bod=(t,b=0)=>[x+dx*t-dz*b,z+dz*t+dx*b];
    const [a,b]=bod(delka*.5);
    if(!cile.some(c=>c.plocha && vBudove(c,a,b) ||
      c.p.some(([u,v])=>(a-u)**2+(b-v)**2<96**2))) continue;
    function volno(x,z) {
      return areal(x,z)===m.y && teren(x,z)<=m.y && !cesty(x,z) &&
        !Number.isFinite(cesty.most(x,z)) && budova(x,z,m.y)<=m.y;
    }
    let odkud,kam,od,nej=0;
    for(let t=2;t<=delka-2;t++) {
      const [u,v]=bod(t);
      if(!volno(u,v) || !volno(...bod(t,-.85)) || !volno(...bod(t,.85))) {od=null;continue;}
      od??=t;
      if(t-od>nej) { nej=t-od; odkud=od;kam=t; }
    }
    if(nej<17) continue;
    const [u,v]=bod((odkud+kam)*.5);
    if((voda ? voda(u,v) : -teren(u,v))<=0) continue;
    const lide=[];
    for(let i=0,n=1+Math.floor(nej/67);i<n;i++) {
      const a=odkud+i*nej/n,b=odkud+(i+1)*nej/n;
      const foto=rng()<.264,t=a+(b-a)*(.18+.64*rng());
      const trasa=cesta(foto ? [bod(t),bod(t,rng()>.5?1:-1)] : [bod(a),bod(b)],1.74,true);
      trasa.molo=trasa.pesi=trasa.vozovka=true;
      trasa.pauza=1.6+3*rng();
      lide.push({trasa,typ:foto?'foto':rng()<.4?'vylet':'cesta',start:foto?0:rng(),
        barva:rng(),rychlost:foto?0:.88+.43*rng(),velikost:.916+.153*rng(),rozvrh:rng()});
    }
    const {x0,x1,z0,z1}=m;
    navstevy.push({x0,x1,z0,z1,lide});
  }
  return navstevy;
}

// Dva slábnoucí vějíře po záběru a menší vlnky kolem nohou. Všechny
// stopy na hladině používají jedinou síť bez vlastního zápisu hloubky.
export function vlnky(T,scena,limit,cas,lode=false) {
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const a=new T.InstancedBufferAttribute(new Float32Array(limit*2),2);
  geo.setAttribute('vlneni',a.setUsage(T.DynamicDrawUsage));
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:.77,depthWrite:false,color:0xe9fcff});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.casVln=cas;
    shader.vertexShader='attribute vec2 vlneni; varying vec4 stopa;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstopa=vec4(position.xz*2.,vlneni);');
    shader.fragmentShader='varying vec4 stopa; uniform float casVln;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=stopa.xy;
        float t=casVln+stopa.z;
        float u=length(p+vec2(.0,.27*min(1.,stopa.w)));
        float r=.012*sin(27.*p.x-t*4.2)+.021*cos(18.*p.y+3.45*t);
        float vlna=abs(fract((u+r)*3.-t*.83)-.5);
        float pena=(1.-smoothstep(.0,.147,vlna))*(1.-smoothstep(.16,.76,u));
        float vetev=abs(abs(p.x)-(.34+.254*p.y+r));
        float stopaVody=(1.-smoothstep(.0,.119,vetev))*smoothstep(-.74,-.06,p.y)*(1.-smoothstep(.11,.96,p.y));
        if(stopa.w>1.) {
          // Lomené pruhy pěny podél obou boků i v proudu za zádí.
          float rameno=abs(p.x)-(.159+.384*(p.y+.66)+.68*r);
          float kraj=1.-smoothstep(.0,.069,abs(rameno));
          float stred=1.-smoothstep(.06,.274,abs(p.x));
          float chveni=.76+.24*cos(65.*p.x+84.*p.y-t*9.2);
          float rozsah=smoothstep(-.97,-.39,p.y)*(1.-smoothstep(-.18,.98,p.y));
          diffuseColor.a*=(stopa.w-1.)*rozsah*chveni*(.79*kraj+stred*.48+.21*pena);
        } else diffuseColor.a*=min(1.,.69*pena+stopa.w*stopaVody*(.7+.3*sin(24.*p.y-6.*t)));`);
  };
  const sit=new T.InstancedMesh(geo,mat,limit),m=new T.Object3D();
  sit.name=lode ? 'Brázdy za loděmi' : 'Vlnky u břehu';
  sit.raycast=()=>{};
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sit.visible=false;
  sit.count=0;
  scena.add(sit);
  return {
    zacni(){sit.count=0;},
    pridej(o,y) {
      if(o.dalka>87**2 || sit.count>=limit) return;
      const plave=o.typ==='plavec', d=plave ? .89 : 0;
      m.position.set(o.x+d*o.dx,y+.049,o.z+d*o.dz);
      m.rotation.y=Math.atan2(-o.dx,-o.dz);
      m.scale.set(plave?2.45:1.41,1,plave?3.62:1.41);
      m.updateMatrix();
      a.setXY(sit.count,o.barva*17,Number(plave));
      sit.setMatrixAt(sit.count++,m.matrix);
    },
    pridejLod(o,t) {
      if(o.dalka>640**2 || sit.count>=limit) return;
      const d=o.draha, pohyb=Math.cos(o.faze+t*d.rychlost/d.r);
      const smer=!d.bok && pohyb<0 ? -1:1;
      const v=d.bok ? Math.hypot(pohyb,d.bok/d.r) : Math.abs(pohyb);
      if(v<.09) return;
      const l=(2*o.l+14)*(.43+.61*v),u=smer*(.61*o.l+.4*l);
      m.position.set(o.x-o.dx*u,o.y+.074,o.z-o.dz*u);
      m.rotation.y=Math.atan2(-o.dx*smer,-o.dz*smer);
      m.scale.set(4.5*o.w+6,1,l);
      m.updateMatrix();
      a.setXY(sit.count,o.faze,1+v);
      sit.setMatrixAt(sit.count++,m.matrix);
    },
    hotovo(){
      sit.visible=sit.count>0;
      if(!sit.visible) return;
      a.needsUpdate=sit.instanceMatrix.needsUpdate=true;
      sit.computeBoundingSphere();
    },
    zrus(){sit.removeFromParent(); sit.dispose(); geo.dispose(); mat.dispose();},
  };
}
