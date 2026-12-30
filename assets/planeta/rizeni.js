import { pohon } from './pohon.js?v=4c448ced';
import { MEZ, omez } from './prostor.js?v=4c448ced';

// Vše v metrech. Vpravo je (cos, sin), příď míří (sin, −cos).
// Nástup i výstup kontrolují celou cestu mezi chodcem a autem.
function pruchod(zem,p,x,z) {
  const n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.15));
  let a=p.x,b=p.z,y=p.y;
  for(let i=1;i<=n;i++) {
    const u=p.x+(x-p.x)*i/n,v=p.z+(z-p.z)*i/n;
    const h=zem(u,v,y);
    if(Math.abs(h-y)>.31 || zem.nadVodou(u,v,h) || zem.naraz(u,v,h,.24,a,b) ||
       zem.zabradli?.(u,v,h,a,b) || zem.strop(u,v,h)<h+1.81) return;
    a=u; b=v; y=h;
  }
  return y;
}

export function pobliz({p,zem},auta) {
  if(!p.stoji || p.ridi || p.leti || !auta) return;
  for(const a of auta.okoli(p,6)) {
    if(Math.abs(a.y-p.y)>1.65) continue;
    const y=pruchod(zem,p,a.x,a.z);
    if(y!=null && Math.abs(y-a.y)<.45 && zem.strop(a.x,a.z,y)>y+a.vyska) return a;
  }
}

function odstup(x,z,a) {
  const dx=x-a.x,dz=z-a.z,s=Math.sin(a.smer),c=Math.cos(a.smer);
  return Math.hypot(Math.max(0,Math.abs(dx*c+dz*s)-a.sirka*.5),
                    Math.max(0,Math.abs(dx*s-dz*c)-a.delka*.5));
}

export function nastup(fyzika,auta,vuz=pobliz(fyzika,auta)) {
  if(!vuz || !auta.prevez(vuz)) return;
  const {x,y,z,smer,sirka,delka,vyska}=vuz;
  Object.assign(fyzika.p,{x,y,z,smer,sklon:-.235,vy:0,rychlost:0,leti:false,pristava:false,
    vyska:0,stoji:true,ridi:true,delkaVozu:delka,sirkaVozu:sirka,rozhled:0,sedadlo:vyska*.8});
  const motor=pohon(vuz);
  motor.krok(fyzika.p,0,0,0,false);
  const rozvor=vuz.rozvor||delka*.612, bok=sirka*.405;
  let v=omez(vuz.rychlost||0,0,13), rejd=0, brzdi=0;
  let sklon=vuz.sklon||0,naklon=vuz.naklon||0;
  let sklonKamery=sklon;
  const obrys=[];
  for(const a of [-1,0,1]) for(const b of [-1,0,1]) obrys.push([a*bok,b*(delka*.5-.17)]);

  function vystup({p,zem},auta) {
    // Po stisku E vůz nejdřív zabrzdí. Zkusíme obě dveře i oba konce.
    v=p.rychlost=0;
    const s=Math.sin(p.smer),c=Math.cos(p.smer);
    const kolem=auta.okoli(p,7);
    for(const [a,b] of [[-1,.12],[1,.12],[-1,-.28],[1,-.28],[0,-.5],[0,.5]]) {
      const bok=a*(sirka*.5+.52),pod=b*(delka+1);
      const x=p.x+c*bok+s*pod,z=p.z+s*bok-c*pod;
      if(Math.max(Math.abs(x),Math.abs(z))>MEZ || kolem.some(o=>Math.abs(p.y-o.y)<2 && odstup(x,z,o)<.35)) continue;
      const y=pruchod(zem,p,x,z);
      if(y==null || zem.naraz(x,z,y,.29)) continue;
      if(!auta.zaparkuj(vuz,p)) return false;
      Object.assign(p,{x,y,z,ridi:false,rozhled:0,sklon:-.075,svahVozu:0,naklonVozu:0,sklonKamery:0,couva:false,brzdi:0,otacky:0,stupen:'P',zaberMotoru:0,razeni:0});
      return true;
    }
    return false;
  }

  // Kola určují sklon a odklon. Nárazníky a boky hlídají překážky
  // i mezi snímky. V těsném stání se smí vzdalovat od souseda.
  function popojed(p,zem,kolem,ds) {
    const otoceni=ds*Math.tan(rejd)/rozvor;
    const smer=p.smer+otoceni,s=Math.sin(smer),c=Math.cos(smer);
    const s0=Math.sin(p.smer),c0=Math.cos(p.smer);
    const x=p.x+ds*(s+s0)*.5+(s-s0)*rozvor*.5;
    const z=p.z-ds*(c+c0)*.5-(c-c0)*rozvor*.5;
    if(Math.max(Math.abs(x),Math.abs(z))>MEZ) return false;
    const y=zem(x,z,p.y,vyska);
    if(Math.abs(y-p.y)>.33 || zem.nadVodou(x,z,y)) return false;
    for(const [u,w] of obrys) {
      const a=x+c*u+s*w,b=z+s*u-c*w;
      const ax=p.x+c0*u+s0*w,bz=p.z+s0*u-c0*w;
      const h=zem(a,b,p.y,vyska);
      if(Math.abs(h-y)>.29+.32*Math.abs(w) || zem.nadVodou(a,b,h) ||
         zem.naraz(a,b,h,.22,ax,bz) || zem.zabradli?.(a,b,h,ax,bz) || zem.strop(a,b,h)<h+vyska+.04) return false;
      for(const o of kolem) {
        if(Math.abs(o.y-h)>2.1) continue;
        const d=odstup(a,b,o);
        if(d<.165 && d<odstup(ax,bz,o)) return false;
      }
    }
    const kolo=(u,w)=>zem(x+c*u+s*w,z+s*u-c*w,y,vyska);
    const pravePredni=kolo(bok,rozvor*.5),praveZadni=kolo(bok,-rozvor*.5);
    const pred=pravePredni+kolo(-bok,rozvor*.5);
    const zad=praveZadni+kolo(-bok,-rozvor*.5);
    const prava=pravePredni+praveZadni;
    if(Math.abs(pred-zad)>.72*rozvor || Math.abs(2*prava-pred-zad)>1.2*bok) return false;
    sklon=Math.atan2(pred-zad,rozvor*2);
    naklon=Math.atan2(2*prava-pred-zad,bok*4);
    Object.assign(p,{x,z,smer,y:omez((pred+zad)*.25,y-.14,y+.14)});
    return true;
  }

  function krok({p,zem},auta,dt,bok,plyn,brzda,rychle,nejvic=Infinity) {
    bok=omez(bok,-1,1); plyn=omez(plyn,-1,1);
    const kolem=auta.okoli(p,9);
    const n=Math.ceil(dt*120), t=dt/n;
    for(let i=0;i<n;i++) {
      const proti=plyn*v<0;
      brzdi=Number(!!brzda||proti);
      const cil=brzda?0:omez(plyn*(plyn<0?7:rychle?34:20),-nejvic,nejvic);
      const sklonPoSmeru=Math.sin(sklon)*Math.sign(v||plyn);
      const dv=t*(brzda?14:proti?9:plyn?Math.max(.82,motor.akcelerace-8*sklonPoSmeru):
        Math.max(.22,1.55+.088*Math.abs(v)+7*sklonPoSmeru));
      v+=omez(cil-v,-dv,dv);
      rejd+=(bok*.59/(1+.012*v*v)-rejd)*(1-Math.exp(-9*t));
      if(v && !popojed(p,zem,kolem,v*t)) { v=0; brzdi=1; break; }
    }
    p.rychlost=Math.abs(v);
    sklonKamery+=(sklon-sklonKamery)*(1-Math.exp(-dt*5.5));
    Object.assign(p,{svahVozu:sklon,naklonVozu:naklon,sklonKamery,couva:v<-.05,brzdi});
    motor.krok(p,v,dt,plyn,brzdi);
    if(Math.abs(v)>1 && !p.rozhlizi) p.rozhled*=Math.exp(-dt*3);
    p.rozhlizi=false;
  }

  function zobraz(model,p,dt,noc,videt) {
    model.visible=videt;
    model.position.set(p.x,p.y+.006,p.z);
    model.rotation.set(sklon,-p.smer,naklon,'YXZ');
    model.userData.noc=noc;
    model.userData.krok(dt,v,rejd,brzdi);
  }
  return {vuz,krok,vystup,zobraz,get rychlost(){return v;},get rejdy(){return rejd;}};
}
