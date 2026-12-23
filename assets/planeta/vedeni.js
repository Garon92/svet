// Osy sdílené s vozovkou nejsou další čtyřmetrovou železniční tratí.
// V mapě se i celé město může skrývat v jediném vícečárovém prvku.
import { clipPolyline } from '../vendor/vektor/vektor.js';

const vzd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lana=new Set(['cable_car','gondola','chair_lift','mixed_lift']);

export function vedeni(layers,bod,box){
  const pole=[];
  for(const druh of ['transportation','poi']){
    const v=layers[druh];
    for(let i=0;i<v?.length && pole.length<2000;i++){
      const f=v.feature(i),t=f.properties;
      if(t.brunnel==='tunnel' && druh==='transportation' && f.type===2 &&
         !t.indoor && t.access!=='no' && !t.ramp &&
         ['motorway','trunk','primary','secondary','tertiary','minor'].includes(t.class)) {
        for(const cast of f.loadGeometry()){
          for(const p of clipPolyline(cast.map(q=>bod(q,v.extent)),box)){
            if(p.length>1 && p.length<650) pole.push({typ:'tunel',p,druh:t.class});
          }
        }
      }
      if(t.brunnel==='tunnel'||t.layer<0||t.indoor||t.access==='no')continue;
      if(druh==='transportation' && f.type===2){
        const tram=['transit','rail'].includes(t.class) && t.subclass==='tram';
        const lano=t.class==='aerialway' && lana.has(t.subclass);
        if(!lano && !tram)continue;
        for(const cast of f.loadGeometry()){
          for(const p of clipPolyline(cast.map(q=>bod(q,v.extent)),box)){
            if(p.length<2 || p.length>1800 || p.some(q=>!q.every(Number.isFinite)))continue;
            pole.push({typ:tram?'tram':'lano',p,druh:t.subclass,most:t.brunnel==='bridge',depo:!!t.service});
          }
        }
      } else if(druh==='poi' && f.type===1 && t.subclass==='tram_stop'){
        for(const p of f.loadGeometry().flat()){
          const [x,z]=bod(p,v.extent);
          if(x>=box[0] && z>=box[1] && x<box[2] && z<box[3])pole.push({typ:'zastavka',x,z});
        }
      }
    }
  }
  return pole;
}

import { povrch, omez } from './prostor.js?v=9bdad19e';
import { povrchCesty } from './meritko.js?v=9bdad19e';
const klic=([x,z])=>Math.round(x*2)+'/'+Math.round(z*2);
const bodNa=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// Samostatná tramvajová estakáda potřebuje mostovku. Na společném mostě
// je jen jedna, o její výšku se dělí vozovka, nástupiště i tramvaje.
export function tramMosty(data) {
  if(!data.vedeni?.length) return;
  const mosty=data.roads.filter(t=>t.most && !t.koleje && t.trida!=='path');
  for(const t of data.vedeni) {
    if(t.typ!=='tram'||!t.most) continue;
    const a=t.p[Math.floor(t.p.length/2)-1],b=t.p[Math.floor(t.p.length/2)];
    const [x,z]=bodNa(a,b,.5);
    const sdileny=mosty.some(({p,w})=>p.some(([u,v],i)=>{
      if(!i) return false;
      const dx=p[i-1][0]-u,dz=p[i-1][1]-v,d=Math.hypot(dx,dz);
      if(!d || Math.abs(dx*(a[0]-b[0])+dz*(a[1]-b[1]))<.83*d*vzd(a,b))return false;
      const t=omez(((x-u)*dx+(z-v)*dz)/(d*d),0,1);
      return Math.hypot(x-u-dx*t,z-v-dz*t)<w*.5+.35;
    }));
    if(!sdileny) data.roads.push({p:t.p,w:3.26,trida:'transit',podtrida:'tram',most:true,zakaz:true,bezPesich:true});
  }
}

// Na hranici dlaždic bývá jedna dráha rozdělená. Spojení jen ve společném
// koncovém bodě, přes výhybku sledujeme nejpřímější pokračování.
export function spojDrahy(vstup) {
  const konce=new Map(), osy=[], videno=new Set();
  for(const {typ,druh,depo,most,p} of vstup) {
    if(!p) continue;
    const q=[];
    for(const a of p) if(!q.length || vzd(a,q.at(-1))>.12) q.push(a);
    if(q.length<2)continue;
    const pul=q.length>>1, stred=[klic(q[pul]),klic(q.at(-1-pul))].sort();
    const id=[klic(q[0]),klic(q.at(-1))].sort().concat(stred,druh).join('/');
    if(videno.has(id))continue;
    videno.add(id);
    const o={typ,druh,depo,most,p:q};
    osy.push(o);
    for(const a of [q[0],q.at(-1)]) {
      const k=klic(a);
      if(!konce.has(k))konce.set(k,[]);
      konce.get(k).push(o);
    }
  }
  const vystup=[];
  for(const osa of osy) {
    if(osa.hotovo) continue;
    osa.hotovo=true;
    const {typ,druh,depo}=osa,p=osa.p.map(a=>[...a,!!osa.most]);
    for(let i=0;i<2;i++){
      while(klic(p[0])!==klic(p.at(-1))) {
        const a=p.at(-2),b=p.at(-1);
        let nej,nejlepsi=typ==='tram'?.64:.965,obrat;
        for(const o of konce.get(klic(b))||[]) {
          if(o.hotovo || o.typ!==typ || o.druh!==druh || o.depo!==depo) continue;
          const opacne=klic(o.p[0])!==klic(b), c=opacne?o.p.at(-2):o.p[1];
          const cos=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(vzd(a,b)*vzd(b,c));
          if(cos>nejlepsi){ nejlepsi=cos; nej=o; obrat=opacne; }
        }
        if(!nej)break;
        nej.hotovo=true;
        if(obrat)nej.p.reverse();
        p.at(-1)[2] ||= !!nej.most;
        for(const a of nej.p.slice(1))p.push([...a,!!nej.most]);
      }
      p.reverse();
    }
    vystup.push({typ,druh,depo,p});
  }
  return vystup;
}

export function doprava(data) {
  if(!data.vedeni?.length) return;
  const cesty=povrchCesty({...data,trasy:data.roads}),teren=povrch(data);
  const trat=[],lana=[],uzly=new Map(), kandidati=new Map();
  const bunka=(x,z)=>Math.floor(x/24)*1024+Math.floor(z/24);
  for(const s of data.vedeni)if(s.typ==='zastavka'){
    const k=bunka(s.x,s.z);
    if(!kandidati.has(k))kandidati.set(k,[]);
    kandidati.get(k).push(s);
  }
  let metry=0;
  for(const {typ,p,druh,depo} of spojDrahy(data.vedeni)){
    if(typ==='tunel')continue;
    if(typ==='lano'){
      if(p.reduce((d,q,i)=>d+(i?vzd(p[i-1],q):0),0)>28)
        lana.push({p:p.map(([x,z])=>[x,z]),druh});
      continue;
    }
    const a={body:[],stanice:[],depo,delka:0,jezdi:!depo};
    for(let j=1;j<p.length;j++){
      const od=p[j-1],cil=p[j],d=vzd(od,cil),n=Math.ceil(d/3.5);
      const most=od[2]&&cil[2];
      for(let i=j===1?0:1;i<=n;i++) {
        const [x,z]=bodNa(od,cil,i/n);
        const h=teren(x,z);
        const m=most?cesty.most(x,z):-Infinity;
        const vozovka=cesty(x,z);
        const y=Number.isFinite(m)?m:h+Math.max(.052,vozovka);
        if(h<=0 && !Number.isFinite(m) || !Number.isFinite(y)) a.jezdi=false;
        const minule=a.body.at(-1);
        if(minule && Math.abs(y-minule[1])>.39+.24*d/n) a.jezdi=false;
        const u=a.delka+i*d/n;
        a.body.push([x,y+.027,z,u,vozovka>0||Number.isFinite(m)]);
        if(depo)continue;
        const k=bunka(x,z);
        for(let l=-1;l<=1;l++)for(let r=-1;r<=1;r++){
          for(const s of kandidati.get(k+l*1024+r)||[]) {
            const v=Math.hypot(x-s.x,z-s.z);
            if(v<Math.min(17,uzly.get(s)?.v??Infinity))uzly.set(s,{v,a,u});
          }
        }
      }
      a.delka+=d;
    }
    if(a.delka>.6 && a.body.length>1) { trat.push(a); metry+=a.delka; }
  }
  let zastavky=0;
  for(const [s,{a,u}] of uzly) {
    if(a.stanice.some(t=>Math.abs(t.u-u)<9))continue;
    a.stanice.push({u,x:s.x,z:s.z});
    zastavky++;
  }
  if(trat.length)data.tramvaje=trat;
  if(lana.length)data.lanovky=lana;
  if(data.meta) Object.assign(data.meta,{tramMetry:Math.round(metry),tramZastavky:zastavky,lanovky:lana.length});
}
