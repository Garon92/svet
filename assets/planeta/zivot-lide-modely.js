// Lidé se skutečnými postavami z balíku data/planeta/lide.bin. Kam kdo jde, kdy stojí,
// co nese a jaké je počasí, určuje dál hra v zivot.js. Tady se k člověku vybere postava
// a oblečení, spočítá se jeho póza ze zachyceného pohybu a nakreslí se i s věcmi v rukou.
// Autory postav a pohybů uvádí docs/planeta-zivot.md.
import { omez } from './prostor.js?v=fd36928f';
import { snezi } from './zivot-teplota.js?v=fd36928f';
import { destniky } from './zivot-lide.js?v=fd36928f';
import { zaZady } from './zivot-modely.js?v=fd36928f';
import { stahniBalik, rozdily, rozdily8, indexy, normaly } from './zivot-balik.js?v=fd36928f';
import * as K from './zivot-kostra.js?v=fd36928f';
import { rekvizity, zmizeniOsoby, DESTNIK, KUFR } from './zivot-rekvizity.js?v=fd36928f';
import { svetlaUlice, srovnejPocatek, ulice, uliceVrcholu, ztlumUlici, stinBezPruhu, pridejSvetla } from './zivot-svetlo.js?v=fd36928f';

// Oblasti povrchu z převodu, poslední dvě se doplní až tady.
const HLAVA=0, RUCE=1, PAZE=2, NOHY=3, VLAS=4, VRCH=5, SPODEK=6, BOTA=7, CEPICE=10, BATOH=11, KULICH=12;
// Rozsah otepleni, ve kterém se v tom, co má postava na sobě, dá jít ven: 0 je mráz, 1 horko.
// Odění rozhoduje o výběru barev, tmavý základ se přebarvuje jen na tmavé.
export const postavy={
  daniel:{teplo:[0,.62],vrch:'bunda',spodek:'kalhoty',tmavy:1,vousy:1},
  gordon:{teplo:[0,.8],vrch:'oblek',spodek:'oblek',tmavy:1,vousy:1},
  daren:{teplo:[0,.7],vrch:'bunda',spodek:'dziny',tmavy:1,vousy:1},
  arthur:{teplo:[.06,.84],vrch:'triko',spodek:'dziny',beha:[0,.62]},
  andrew:{teplo:[.24,1],vrch:'kosile',spodek:'kalhoty',sedivi:1},
  nasier:{teplo:[.12,.8],vrch:'sako',spodek:'dziny',vousy:1},
  jamal:{teplo:[.66,1],vrch:'triko',spodek:'kratasy',beha:[.5,1],kuze:[0,.62]},
  duke:{teplo:[.66,1],vrch:'triko',spodek:'kratasy',beha:[.4,1]},
  jessica:{teplo:[0,.68],vrch:'bunda',spodek:'dziny',tmavy:1},
  kelly:{teplo:[0,.72],vrch:'svetr',spodek:'kalhoty',beha:[0,.6]},
  veronika:{teplo:[.1,1],vrch:'kosile',spodek:'dziny'},
  marie:{teplo:[.42,1],vrch:'kosile',spodek:'sukne',sukne:1},
  mrsfirst:{teplo:[.16,.8],vrch:'svetr',spodek:'sukne',sukne:1,sedivi:1},
  clare:{teplo:[.5,1],vrch:'triko',spodek:'kalhoty'},
  nora:{teplo:[.64,1],vrch:'triko',spodek:'kratasy',beha:[.5,1]},
};
// Činnosti, které skutečné postavy převezmou. Koupání a jízda na kole zůstávají kreslené.
export const cinnosti=new Set(['cesta','beh','foto','nakup','ceka','rozhovor','lavicka','vylet','telefon','dite','spolu','vyloha','cestujici']);
const zeny=new Set(['jessica','kelly','veronika','marie','mrsfirst','clare','nora']);

const linearni=h=>[1,3,5].map(i=>{ const c=parseInt(h.slice(i,i+2),16)/255; return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4; });
const paleta=o=>Object.fromEntries(Object.entries(o).map(([j,s])=>[j,s.split(' ').map(linearni)]));
const latky=paleta({
  bunda:'#1f2226 #2b3038 #3a3f36 #4a3f33 #26303f #5a2f2c #55503f',
  oblek:'#1f232b #2c2e33 #3b3f45 #2a3346 #453f38',
  sako:'#8d8880 #4a4f57 #2f3642 #6d5d4b #5b6068',
  svetr:'#50706e #7a3b3a #3c4a63 #8a8577 #5d6b4c #a98a5e #b0aa9d #3a3a3e #6b5a72',
  kosile:'#d9dee4 #cfd9e6 #b9c9dd #e3dccd #9fb4cc #c9d2c3 #dcc7c4 #56657b',
  triko:'#d8d8d6 #2b2d31 #7d8a94 #9b3f3a #3f5a7a #6f7f5c #c7b78c #557d7a #b58a5a #44464b',
  dziny:'#3a4b68 #2b3850 #55698a #1f2531 #6f7f95 #3a3d42',
  kalhoty:'#3b3c3f #57524a #7c715e #2c3138 #4c5245 #8b8170',
  kratasy:'#887e69 #4a4c4a #3c4557 #6f6a52 #2e3338',
  sukne:'#26262a #4a4552 #5b4a45 #2f3b4f #6a6a5c',
  zimni:'#23272e #33402f #4a2c2b #5c4a35 #2c3d57 #6b675f #7b4a2c',
  boty:'#2a2725 #4b3a2e #3a3f48 #6e5b46 #8d8a85',
  cepice:'#2b3a2d #26303f #6b2f2b #57595c #1f2124',
  kulich:'#25282d #3b3e43 #6e6a63 #2b394c #4c2b2c #474f3d #a99c86 #6f5a41',
  batoh:'#2b3442 #51412f #6f342e #37433a #4a4d52 #7d5430',
  taska:'#cdc2a6 #b7ae98 #7f8a78 #3f4650 #c9b48a',
  destnik:'#23262b #2c3a52 #6b2a2a #3c4a3e #57585c #8b7350',
  kufr:'#30343a #4a5a6b #6d3b38 #8a8d90 #46524a',
  vlasy:'#1d1613 #2a1e17 #3a281d #553c2d #7d6043 #957c58 #726e6a #643722',
});
const kuze=['#4a332a','#7d553f','#b98a66','#e8bfa3'].map(linearni);

// Nezávislé losy jedné osoby. Nemění se s časem ani s počasím.
const los=(barva,k)=>{ const x=Math.sin(barva*127.1+k*311.7)*43758.5453; return x-Math.floor(x); };
const vyberZ=(pole,u)=>pole[Math.min(pole.length-1,Math.floor(u*pole.length))];

// Oteplení podle stejného vzorce, jakým se oblékají kreslené postavy.
export function otepleni(o,pocasi,teplotaMista) {
  const snih=snezi(pocasi), teplota=pocasi?.zdroj?.teplota ?? teplotaMista;
  const zima=Math.max((14-teplota)*.078, snih ? 1 : 0);
  return {teplo:snih ? .035 : omez((teplota-2+(o.typ==='beh'?6:0)+12*(o.barva*17%1-.5))/24,0,1),
    cepice:zima>.19+.76*(o.barva*57%1)};
}
// Tón pleti 0 až 1. Stejně jako u kreslených postav se přednost posouvá jen plynule
// podle zeměpisné šířky a palety se všude široce překrývají.
export function tonPleti(barva,paletaMista) {
  const t=barva*117.83%1;
  return barva*313.5%1>.174 ? t**(.19+2.83*paletaMista) : t;
}
export function vyberPostavu(o,teplo,ton=.7) {
  const zena=o.barva*89.17%1<.5, dite=o.typ==='dite', beh=o.typ==='beh', sedi=o.typ==='lavicka';
  let nej=null, body=-1, odstup=9;
  for(const [i,[jm,p]] of Object.entries(postavy).entries()) {
    if(zeny.has(jm)!==zena || dite && (p.vousy||p.sukne||p.vrch==='oblek') || sedi && p.sukne || beh && !p.beha) continue;
    if(p.kuze && (ton<p.kuze[0] || ton>p.kuze[1])) continue;
    const [od,do_]=beh ? p.beha : p.teplo;
    // Když se nehodí nikdo, vyhraje ten, komu do rozsahu chybí nejméně.
    const mimo=Math.max(0,od-teplo,teplo-do_), b=los(o.barva,i+3);
    if(mimo<odstup-1e-6 || mimo<odstup+1e-6 && b>body) { nej=jm; body=b; odstup=mimo; }
  }
  return nej;
}

// ---------------------------------------------------------------------------
// Data společná pro celou návštěvu
let balik=null, slib=null, zaznam=null;
const lide=new Map();
export function nactiLidi() {
  slib ||= stahniBalik('lide.bin').then(vlozLidi);
  slib.catch(()=>{ slib=null; });
  return slib;
}
export function vlozLidi(b) {
  if(b.hlava.verze!==1 || !b.hlava.lide || !b.hlava.pohyby) throw new Error('Balík lidí má jinou verzi');
  for(const jm of Object.keys(postavy)) if(b.hlava.lide[jm]?.urovne?.length!==2) throw new Error('V balíku lidí chybí '+jm);
  balik=b;
  zaznam=K.pohyby(b.hlava.pohyby,b.kus);
  lide.clear();
}
export const pohybyLidi=()=>zaznam;

function uroven(m,u) {
  const {kus,hlava}=balik, n=u.v;
  const p=rozdily(kus(u.p),n,3,undefined,hlava.krok), kolmo=normaly(rozdily8(kus(u.n),n,2),n);
  const k=rozdily8(kus(u.k),n,3), w=rozdily8(kus(u.w),n,2), o=rozdily(kus(u.o),n,1), uv=rozdily(kus(u.u),n,2,undefined,1/2048);
  const klouby=new Uint16Array(4*n);
  for(let i=0;i<n;i++) { for(let a=0;a<3;a++) klouby[4*i+a]=k[3*i+a]; klouby[4*i+3]=o[i]; }
  return {p,n:kolmo,uv,klouby,vahy:w,ix:indexy(kus(u.i),n),vrcholu:n};
}

// Postava v klidové póze rozpažuje a lopatky jí vystupují jinak než při chůzi. Záda se proto
// měří se svěšenýma rukama, jen přepočtená zpátky k hrudnímu kloubu, na kterém batoh drží.
function sveseny(k,v) {
  const m=new Float32Array(12*K.KLOUBU), ven=new Float32Array(v.p.length), b=[0,0,0];
  K.vzorek(zaznam.stani,.1);
  K.prsty(k,0,.3); K.prsty(k,1,.3);
  K.sloz(k);
  K.zapis(k,m,0);
  for(let i=0;i<v.vrcholu;i++) {
    const [x,y,z]=v.p.subarray(3*i), w1=v.vahy[2*i]/63, w2=v.vahy[2*i+1]/63;
    for(let a=0;a<3;a++) b[a]=[1-w1-w2,w1,w2].reduce((s,w,c)=>{
      const o=12*v.klouby[4*i+c]+4*a;
      return w ? s+w*(m[o]*x+m[o+1]*y+m[o+2]*z+m[o+3]) : s;
    },-m[36+4*a+3]);
    for(let a=0;a<3;a++) ven[3*i+a]=m[36+a]*b[0]+m[40+a]*b[1]+m[44+a]*b[2];
  }
  return ven;
}
// Rozměry potřebné k nasazení batohu a čepice a k položení rukou na stehna se změří
// na oblečené postavě.
function zmer(k,v) {
  const h=sveseny(k,v);
  const oblast=i=>v.klouby[4*i+3]>>5, prsa=k.p[3*3+1], hl=k.p[3*5+1], kycel=k.p[3*14+1];
  let vrsek=0, oci=0, kolik=0, stehno=.06;
  const zada=[.08,.08];
  for(let i=0;i<v.vrcholu;i++) {
    const x=v.p[3*i], y=v.p[3*i+1], z=v.p[3*i+2], o=oblast(i);
    if(o===VRCH && Math.abs(Math.abs(h[3*i])-.1)<.03) vrsek=Math.max(vrsek,h[3*i+1]);
    if(o===8) { oci+=y; kolik++; }
    if((o===SPODEK||o===NOHY) && Math.abs(y-kycel+.25)<.07) stehno=Math.max(stehno,k.p[3*14+2]-z);
  }
  // Batoh se opře o lopatky i o bedra, záda mezi nimi mají u každého jiný sklon.
  for(let i=0;i<v.vrcholu;i++) if(oblast(i)===VRCH && Math.abs(h[3*i])<.11) for(let a=0;a<2;a++)
    if(Math.abs(h[3*i+1]-(vrsek-(a ? .4 : .15)))<.05) zada[a]=Math.max(zada[a],h[3*i+2]);
  oci=kolik ? oci/kolik : hl+.075;
  // Lebka jako elipsoid: z účesu se počítá jen to, co se vejde pod čepici.
  const hx=k.p[3*5], osa=k.p[3*5+2]-.012, r=[.07,.09,.09,.1];
  for(let i=0;i<v.vrcholu;i++) {
    const o=oblast(i), y=v.p[3*i+1]-oci, x=v.p[3*i]-hx, z=v.p[3*i+2]-osa;
    if(o!==HLAVA && o!==VLAS || y<.03) continue;
    r[3]=Math.max(r[3],y);
    if(y<.075) { r[0]=Math.max(r[0],Math.abs(x)); r[1]=Math.max(r[1],-z); r[2]=Math.max(r[2],z); }
  }
  const [bok,celo,tyl,temeno]=[Math.min(r[0],.083)+.005,Math.min(r[1],.108)+.004,Math.min(r[2],.108)+.005,Math.min(r[3],.128)+.012];
  const lebka={stred:[hx,oci+.02,osa+(tyl-celo)/2],osy:[bok,temeno-.02,(tyl+celo)/2],lem:oci+.013};
  return {h,zada,vrsek,oci,lebka,stehno};
}

// Doplňky přišité k postavě: batoh s popruhy a pletená čepice. Kloubům patří stejně
// jako oblečení, a když je člověk nemá, složí je shader do jediného bodu.
function doplnky(k,v,mira,podrobne) {
  const p=[], n=[], kl=[], w=[], ix=[], uv=[];
  let pocet=0;
  const vrchol=(x,y,z,a,b,c,oblast,stin,kloub,u=0,t=0)=>{
    const d=Math.hypot(a,b,c)||1;
    p.push(x,y,z); n.push(a/d,b/d,c/d); kl.push(kloub[0],kloub[1],kloub[2],oblast*32+Math.round(stin*31)); w.push(0,0); uv.push(u,t);
    return pocet++;
  };
  // Plášť z vodorovných řezů, poslední řez se uzavře do bodu.
  function plast(rezy,sloupcu,bod,oblast,kloub) {
    const od=pocet;
    for(const r of rezy) for(let j=0;j<sloupcu;j++) {
      const [x,y,z,a,b,c,stin,u,t]=bod(r,2*Math.PI*j/sloupcu);
      vrchol(x,y,z,a,b,c,oblast,stin,kloub,u,t);
    }
    for(let r=1;r<rezy.length;r++) for(let j=0;j<sloupcu;j++) {
      const a=od+(r-1)*sloupcu+j, b=od+(r-1)*sloupcu+(j+1)%sloupcu;
      ix.push(a,b,b+sloupcu,a,b+sloupcu,a+sloupcu);
    }
  }
  const {h:obrys,zada,vrsek}=mira, dole=vrsek-.5;
  const naklon=omez((zada[0]-zada[1])/.25,-.3,.3), hrbet=y=>zada[0]+naklon*(y-vrsek+.15);
  const batoh=(sirka,hloubka,od)=>([y,sw,sd],f)=>{
    // Zaoblený obdélník: |x|^4+|z|^4=1.
    const c=Math.cos(f), s=Math.sin(f), q=1/Math.sqrt(Math.sqrt(c**4+s**4));
    return [sirka*sw*q*s,y,hrbet(y)+od+hloubka*sd*q*c,s*Math.abs(s),y>vrsek-.06 ? .8 : y<dole+.03 ? -.7 : 0,c*Math.abs(c),y<dole+.05 ? .6 : .95];
  };
  const kl3=[3,3,3], n0=podrobne ? 12 : 8;
  plast(podrobne ? [[dole-.005,.55,.5],[dole+.015,.95,.93],[dole+.2,1,1],[vrsek-.1,.96,.88],[vrsek-.035,.82,.68],[vrsek-.012,.4,.34],[vrsek-.012,.001,.001]] :
    [[dole,.8,.8],[dole+.1,1,1],[vrsek-.08,.95,.85],[vrsek-.012,.45,.4],[vrsek-.012,.001,.001]],n0,batoh(.145,.075,.068),BATOH,kl3);
  if(podrobne) plast([[dole+.02,.6,.4],[dole+.035,1,1],[dole+.19,1,1],[dole+.215,.7,.3],[dole+.215,.001,.001]],n0,batoh(.108,.032,.142),BATOH,kl3);
  // Popruhy kopírují obrys látky v řezu deset centimetrů od osy těla.
  for(const strana of [-1,1]) {
    const x0=strana*.098, stredY=vrsek-.2, useky=[];
    for(let t=0;t<v.ix.length;t+=3) {
      if(v.klouby[4*v.ix[t]+3]>>5!==VRCH) continue;
      const r=[];
      for(let a=0;a<3;a++) {
        const i=3*v.ix[t+a], j=3*v.ix[t+(a+1)%3], u=(x0-obrys[i])/(obrys[j]-obrys[i]);
        if(u>=0 && u<1) r.push([obrys[i+1]+(obrys[j+1]-obrys[i+1])*u,obrys[i+2]+(obrys[j+2]-obrys[i+2])*u]);
      }
      if(r.length===2) useky.push(r);
    }
    // Popruh vychází z batohu, zbytek vede po látce.
    const kroku=podrobne ? 12 : 6, body=[[vrsek-.09,hrbet(vrsek-.09)+.03,.2,1]];
    for(let i=1;i<=kroku;i++) {
      // Od zad přes rameno na hrudník, úhel nula míří dozadu.
      const f=.5+(Math.PI-.08)*(i-1)/(kroku-1), dz=Math.cos(f), dy=Math.sin(f);
      let r=.1;
      for(const [[y0,z0],[y1,z1]] of useky) {
        const a=y0-stredY, b=z0, c=y1-y0, d=z1-z0, D=dy*d-dz*c;
        if(Math.abs(D)<1e-9) continue;
        const s=(a*d-b*c)/D, u=(a*dz-b*dy)/D;
        if(s>0 && u>=-.001 && u<=1.001) r=Math.max(r,s);
      }
      body.push([stredY+r*dy,r*dz,dy,dz]);
    }
    const od=pocet;
    for(const [i,[y,z,dy,dz]] of body.entries()) {
      const a=body[Math.max(0,i-1)], b=body[Math.min(kroku,i+1)], ty=b[0]-a[0], tz=b[1]-a[1];
      let ny=tz, nz=-ty;
      if(ny*dy+nz*dz<0) { ny=-ny; nz=-nz; }
      const l=Math.hypot(ny,nz)||1;
      for(const s of [-1,1]) vrchol(x0+strana*(i/kroku)**2*.03+s*.021,y+ny/l*.009,z+nz/l*.009,0,ny,nz,BATOH,.9,kl3);
    }
    for(let i=0;i<kroku;i++) ix.push(od+2*i,od+2*i+1,od+2*i+3,od+2*i,od+2*i+3,od+2*i+2);
  }
  // Čepice sedí na lebce, ne na účesu: vlasy a špičky uší pod ní stlačí shader. Lem vede nad obočím,
  // přes horní okraj uší a vzadu níž. Nad ním je ohrnutý okraj a volnější temeno.
  const {stred:[hx,hy,hz],osy:[ha,hh,hb],lem}=mira.lebka, m=podrobne ? 18 : 10;
  const rezy=podrobne ? [[0,0,-.002],[.002,0,.006],[.038,0,.007],[.043,0,.003],[.043,.3,.003],[.043,.56,.003],[.043,.78,.003],[.043,.93,.002],[.043,1,0]] :
    [[0,0,.005],[.043,0,.005],[.043,.55,.004],[.043,1,0]];
  plast(rezy,m,([od,podil,ven],f)=>{
    const sx=Math.sin(f), sz=Math.cos(f), okraj=lem-LEM*sz+od, y=okraj+podil*(hy+hh-okraj);
    const q=podil===1 ? .001 : Math.sqrt(1-Math.max(0,(y-hy)/hh)**2);
    return [hx+(ha*q+ven)*sx,y,hz+(hb*q+ven)*sz,q*sx/ha,Math.max(0,y-hy)/hh**2,q*sz/hb,od<.01 ? .82 : 1,
      1-Math.abs(1-f/Math.PI),(y-okraj+od)/.2];
  },KULICH,[5,5,5]);
  return {p,n,kl,w,ix,uv,pocet};
}
// Lem čepice je vpředu o tolik výš a vzadu o tolik níž než nad ušima.
const LEM=.026;
function prisij(v,d) {
  const spoj=(T_,a,b)=>{ const c=new T_(a.length+b.length); c.set(a); c.set(b,a.length); return c; };
  return {p:spoj(Float32Array,v.p,d.p),n:spoj(Float32Array,v.n,d.n),uv:spoj(Float32Array,v.uv,d.uv),
    klouby:spoj(Uint16Array,v.klouby,d.kl),vahy:spoj(Uint8Array,v.vahy,d.w),
    ix:spoj(Uint16Array,v.ix,d.ix.map(i=>i+v.vrcholu)),vrcholu:v.vrcholu+d.pocet};
}

// Jedna postava: kostra, obě úrovně sítě a barvy látek, které se přebarvují.
export function postava(jm) {
  if(lide.has(jm)) return lide.get(jm);
  const m=balik.hlava.lide[jm], k=K.kostra(m.klouby,m.osy), blizko=uroven(m,m.urovne[0]), daleko=uroven(m,m.urovne[1]);
  k.vyska=m.vyska;
  const mira=zmer(k,blizko);
  // Místo ve dlani, kde člověk něco drží, v klidové póze.
  k.uchop=[[9,22],[13,25]].map(([zap,klb])=>[0,1,2].map(a=>k.p[3*zap+a]+(k.p[3*klb+a]-k.p[3*zap+a])*.95-(a===1 ? .03 : 0)));
  const vysledek={jm,k,mira,barvy:m.barvy,urovne:[blizko,daleko].map((v,i)=>prisij(v,doplnky(k,blizko,mira,!i))),obraz:null,textura:null};
  mira.h=null;
  lide.set(jm,vysledek);
  return vysledek;
}
export async function pripravLidi(volno) {
  for(const jm of Object.keys(postavy)) {
    if(!await volno()) return;
    const a=postava(jm);
    if(!await volno()) return;
    a.obraz ||= await createImageBitmap(new Blob([balik.kus(balik.hlava.lide[jm].obraz)],{type:'image/webp'}),
      {premultiplyAlpha:'none',colorSpaceConversion:'none'});
  }
}
function textura(T,a) {
  if(a.textura) return a.textura;
  const t=a.textura=new T.Texture(a.obraz);
  t.colorSpace=T.SRGBColorSpace;
  t.flipY=false;
  t.anisotropy=4;
  t.needsUpdate=true;
  return t;
}
// Obrázky se do grafické karty nahrají po jednom ještě před výměnou.
export async function nahraj(grafika,volno,T) {
  for(const jm of Object.keys(postavy)) {
    if(!await volno()) return;
    grafika.initTexture(textura(T,postava(jm)));
  }
}
export function uvolni() { for(const a of lide.values()) { a.textura?.dispose(); a.textura=null; } }

// ---------------------------------------------------------------------------
// Kreslení
const SIRKA=93, BARVY=84;
const kostraZ=`
attribute vec4 kloubyZ;
attribute vec2 vahyZ;
attribute float radekZ;
uniform highp sampler2D zPostavy;
uniform vec4 zLebka[2];
vec3 zPozice, zKolmo;
vec4 zText(int i) { return texelFetch(zPostavy,ivec2(i,int(radekZ+.5)),0); }
float zOblast() { return floor(kloubyZ.w/32.); }
void postavZ(vec3 kolmo) {
  float o=zOblast();
  vec4 veci=zText(${BARVY+7});
  if(o==${BATOH}. && veci.x<.5 || o==${KULICH}. && veci.y<.5) { zPozice=vec3(0.,.8,0.); zKolmo=vec3(0.,1.,0.); return; }
  vec4 p=vec4(position,1.);
  if(o==${VRCH}. || o==${BATOH}.) p.xyz+=kolmo*veci.z;
  if((o==${VLAS}. || o==${HLAVA}.) && veci.y>.5) {
    // Účes i uši se pod čepicí přitisknou k hlavě, pod jejím lemem zůstanou, jaké jsou.
    vec3 q=(p.xyz-zLebka[0].xyz)/zLebka[1].xyz;
    float dal=length(vec3(q.x,max(q.y,0.),q.z)), nad=smoothstep(-.012,.012,p.y-zLebka[0].w+${LEM}*q.z);
    if(dal>.95) p.xyz=mix(p.xyz,zLebka[0].xyz+vec3(q.x,q.y>0. ? q.y : q.y*dal/.95,q.z)*(.95/dal)*zLebka[1].xyz,nad);
  }
  float w=(vahyZ.x+vahyZ.y)/63.;
  int j=int(kloubyZ.x+.5)*3;
  vec4 a=zText(j), b=zText(j+1), c=zText(j+2);
  if(w>0.) {
    a*=1.-w; b*=1.-w; c*=1.-w;
    j=int(kloubyZ.y+.5)*3; w=vahyZ.x/63.;
    a+=w*zText(j); b+=w*zText(j+1); c+=w*zText(j+2);
    if(vahyZ.y>0.) {
      j=int(kloubyZ.z+.5)*3; w=vahyZ.y/63.;
      a+=w*zText(j); b+=w*zText(j+1); c+=w*zText(j+2);
    }
  }
  zPozice=vec3(dot(a,p),dot(b,p),dot(c,p));
  zKolmo=vec3(dot(a.xyz,kolmo),dot(b.xyz,kolmo),dot(c.xyz,kolmo));
}
`;
const spolecne=`
varying vec4 zCil, zPuvod;
varying vec2 zStav;
${ulice}
`;

const lebka=(T,{mira:{lebka:{stred,osy,lem}}})=>({value:[new T.Vector4(...stred,lem),new T.Vector4(...osy,0)]});
function material(T,a,svetla,kosti) {
  const barva=j=>{ const b=a.barvy[j]; return b ? new T.Vector4(Math.sqrt(b[0]),Math.sqrt(b[1]),Math.sqrt(b[2]),Math.max(.05,b[3])) : new T.Vector4(0,0,0,0); };
  const zaklady={value:['vlasy','vrch','spodek','boty','cepice'].map(barva)};
  zaklady.value[0].w=9;                                      // vlasy se barví celé i s prameny jiného odstínu
  const zLebka=lebka(T,a);
  const mat=new T.MeshLambertMaterial({map:textura(T,a),side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'lide-modely';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{zPostavy:kosti,zLebka,zZaklady:zaklady,zZady:zaZady});
    pridejSvetla(T,shader,svetla);
    shader.vertexShader='uniform vec4 zZaklady[5];\nuniform float zZady;\n'+zmizeniOsoby+kostraZ+spolecne+uliceVrcholu+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`postavZ(normal);
        vec3 objectNormal=zKolmo;`)
      .replace('#include <begin_vertex>',`vec3 transformed=zPozice;
        int oblast=int(zOblast()+.5);
        // Kůže, oči a brýle se jen násobí, látka a vlasy se přebarví, batoh a čepice jsou jednobarevné.
        zPuvod=vec4(0.,0.,0.,-1.);
        zCil=zText(${BARVY});
        if(oblast==${NOHY}) zCil=zText(${BARVY+6});
        else if(oblast==8 || oblast==9) zCil=vec4(1.);
        else if(oblast>=${VLAS} && oblast<=${BOTA}) { zCil=zText(${BARVY+1}+oblast-${VLAS}); zPuvod=zZaklady[oblast-${VLAS}]; }
        else if(oblast==${CEPICE}) { zCil=zText(${BARVY+5}); zPuvod=zZaklady[4]; }
        else if(oblast==${BATOH}) { zCil=zText(${BARVY+8}); zPuvod.w=99.; }
        else if(oblast==${KULICH}) { zCil=zText(${BARVY+5}); zPuvod.w=199.; }
        mat4 vztah=modelViewMatrix*instanceMatrix;
        zStav=vec2((kloubyZ.w-32.*float(oblast))/31.,zmizeniOsoby(vztah,zZady));
        mat4 umisteni=modelMatrix*instanceMatrix;
        zMisto=vec4((umisteni*vec4(transformed,1.)).xyz+zPocatek,length(vztah[3].xyz));
        zVenek=normalize(mat3(umisteni)*zKolmo);
        zUlice=svetloUlice();`)
      .replace('#include <shadowmap_vertex>',stinBezPruhu(.03,.12));
    shader.fragmentShader=spolecne+`
vec3 prebarvi(vec3 b,vec2 uv) {
  if(zPuvod.w<0.) return b*zCil.rgb;
  if(zPuvod.w>150.) {
    // Pletenina čepice: svislá žebra, stín pod ohrnutým okrajem a řídká vodorovná očka.
    float zebro=uv.x*27., ocko=uv.y*52., ostre=1.-smoothstep(.2,.55,fwidth(zebro));
    float relief=.5+.5*cos(6.28318*zebro), okraj=smoothstep(.16,.215,uv.y)*(1.-smoothstep(.215,.34,uv.y));
    return zCil.rgb*(1.-ostre*(.34*relief+.1*(.5+.5*cos(6.28318*(ocko+.5*step(.5,fract(zebro))))))-.4*okraj);
  }
  if(zPuvod.w>50.) return zCil.rgb;
  const vec3 jas=vec3(.2126,.7152,.0722);
  float odstin=dot(b,jas)/max(.002,dot(zPuvod.rgb*zPuvod.rgb,jas));
  // Záhyby se od látky liší jen světlostí a přebarví se s ní. Košile pod sakem ani
  // knoflíky k látce nepatří a barva jim zůstane.
  float mira=zCil.a*(1.-smoothstep(zPuvod.w,zPuvod.w+.12,distance(sqrt(b),zPuvod.rgb*sqrt(min(odstin,1.6)))));
  // Lesklé prameny tmavých vlasů by po zesvětlení svítily.
  return mix(b,zCil.rgb*min(odstin,zPuvod.w>8. ? 1.6 : 2.6),mira);
}
`+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        if(zStav.y<1. && zStav.y<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))) discard;
        if(zPuvod.w>50.) diffuseColor.a=1.;
        if(diffuseColor.a<.5) discard;
        diffuseColor.a=1.;
        diffuseColor.rgb=prebarvi(diffuseColor.rgb,vMapUv);
        if(!gl_FrontFacing) diffuseColor.rgb*=.45;`)
      .replace('#include <aomap_fragment>',`${ztlumUlici}
        reflectedLight.indirectDiffuse*=zStav.x;
        reflectedLight.directDiffuse*=.45+.55*zStav.x;`);
  };
  return mat;
}
const hloubka=(T,a,kosti)=>{
  const mat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  const zLebka=lebka(T,a);
  mat.customProgramCacheKey=()=>'lide-modely';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{zPostavy:kosti,zLebka});
    shader.vertexShader=kostraZ+shader.vertexShader.replace('#include <begin_vertex>',`postavZ(normal);
      vec3 transformed=zPozice;`);
  };
  return mat;
};

function sitPostavy(T,a,daleko,pocet,svetla,kosti,sklad) {
  const v=a.urovne[+daleko];
  let data=sklad.get(v);
  if(!data) sklad.set(v,data={index:new T.BufferAttribute(v.ix,1),position:new T.BufferAttribute(v.p,3),normal:new T.BufferAttribute(v.n,3),
    uv:new T.BufferAttribute(v.uv,2),kloubyZ:new T.BufferAttribute(v.klouby,4),vahyZ:new T.BufferAttribute(v.vahy,2)});
  const geo=new T.BufferGeometry(), {index,...vrcholy}=data;
  geo.setIndex(index);
  for(const [jm,x] of Object.entries(vrcholy)) geo.setAttribute(jm,x);
  geo.setAttribute('radekZ',new T.InstancedBufferAttribute(new Float32Array(pocet),1).setUsage(T.DynamicDrawUsage));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.92,0),1.15);
  geo.boundingBox=new T.Box3(new T.Vector3(-.34,0,-.34),new T.Vector3(.34,1.84,.34));
  const sit=new T.InstancedMesh(geo,material(T,a,svetla,kosti),pocet);
  sit.customDepthMaterial=hloubka(T,a,kosti);
  sit.castShadow=!daleko;
  sit.receiveShadow=!daleko;
  sit.count=0;
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sit.onBeforeRender=srovnejPocatek(T);
  sit.name='Lidé '+a.jm;
  return sit;
}

// Vzor pro přípravu shaderů: trojúhelník se stejnými vstupy jako skutečná postava a taška.
// Balík s postavami k němu není potřeba.
export function vzoryLidi(T,svetla=svetlaUlice(T)) {
  const tvar={ix:new Uint16Array([0,1,2]),p:new Float32Array(9),n:new Float32Array(9),uv:new Float32Array(6),klouby:new Uint16Array(12),vahy:new Uint8Array(6)};
  const textura=new T.DataTexture(new Uint8Array(4),1,1);
  textura.needsUpdate=true;
  const clovek={jm:'vzor',barvy:{},mira:{lebka:{stred:[0,0,0],osy:[1,1,1],lem:0}},urovne:[tvar],textura};
  const kosti={value:new T.DataTexture(new Float32Array(4*SIRKA),SIRKA,1,T.RGBAFormat,T.FloatType)};
  kosti.value.needsUpdate=true;
  const obal=new T.Group(), veci=rekvizity(T,obal,{pocet:2,svetla});
  veci.pridej('taska',new T.Matrix4(),new T.Matrix4(),[1,1,1]);
  const sit=sitPostavy(T,clovek,false,2,svetla,kosti,new Map());
  sit.count=1;
  return [sit,veci.site.taska];
}

// ---------------------------------------------------------------------------
// Oblečení a barvy jedné osoby, devět bodů za kostrou v textuře póz.
function obleceni(o,b,teplo,cepice,ven,od) {
  const p=postavy[b.jm], bk=b.a.barvy, ton=b.ton, r=k=>los(o.barva,k);
  const zapis=(i,c,w=1)=>{ ven[od+4*i]=c[0]; ven[od+4*i+1]=c[1]; ven[od+4*i+2]=c[2]; ven[od+4*i+3]=w; };
  // Kůže: cílový tón se vydělí barvou podkladu, stíny a rty tak zůstanou.
  const u=ton*3, i=Math.max(0,Math.min(2,Math.floor(u))), f=omez(u-i,0,1);
  const jas=.9+.2*r(31), plet=[0,1,2].map(c=>omez((kuze[i][c]*(1-f)+kuze[i+1][c]*f)*jas/bk.kuze[c],.1,1.35));
  zapis(0,plet);
  // Tmavší pleti patří tmavé vlasy, ostatní mají nejčastěji hnědé.
  const vlasy=ton<.52 ? r(32)<.6 ? 0 : 1 : vyberZ(p.sedivi && o.typ!=='dite' ? [2,3,4,5,6,6] : [1,2,2,3,3,3,4,4,5,7],r(33));
  zapis(1,latky.vlasy[vlasy]);
  // Košile a tričko pod nafouknutým povrchem se v mrazu změní v zimní bundu.
  const zimni=teplo<.34 && (p.vrch==='kosile'||p.vrch==='triko'||p.vrch==='svetr'||p.vrch==='sako'&&teplo<.2);
  const jasnost=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
  const barva=(druh,k)=>{
    const vse=p.tmavy ? latky[druh].filter(c=>jasnost(c)<.09) : latky[druh];
    return vyberZ(vse,r(k));
  };
  const vrch=barva(zimni ? 'zimni' : p.vrch,35), puvodni=r(36)<.3;
  zapis(2,vrch,zimni || !puvodni ? 1 : 0);
  zapis(3,p.spodek==='oblek' ? vrch : barva(p.spodek,37),p.spodek==='oblek' ? +!puvodni : r(38)<.3 ? 0 : 1);
  zapis(4,barva('boty',39),bk.boty && r(40)<.45 ? 1 : 0);
  zapis(5,cepice ? barva('kulich',41) : barva('cepice',42));
  // Nohy pod sukní mají v chladu tmavé punčochy.
  zapis(6,p.sukne && teplo<.5+.1*r(43) ? [0,1,2].map(c=>.045/bk.kuze[c]) : plet);
  b.batoh=(o.typ==='cesta'||o.typ==='vylet'||o.typ==='cestujici'&&r(45)<.4||o.typ==='dite'&&r(45)<.5) && !p.sukne && p.vrch!=='oblek';
  b.nafouknuti=zimni ? teplo<.2 ? .017 : .012 : teplo<.2 ? .007 : 0;
  zapis(7,[+b.batoh,+(cepice && !bk.cepice),b.nafouknuti]);
  zapis(8,vyberZ(latky.batoh,r(44)));
}

// Pohyby, které se k činnosti hodí. Ruce zaměstnané věcí se dopočítají zvlášť.
function pohybPostavy(o,zena) {
  const u=los(o.barva,51), w=los(o.barva,52), volne=o.typ==='cesta'||o.typ==='vylet'||o.typ==='spolu';
  if(o.typ==='beh') return ['beh','stani'];
  if(o.typ==='cesta' && !o.venci && !o.vyprava && u<.12) return ['chuze_mobil','mobil'];
  if(volne && !o.venci && u<(zena ? .24 : .34)) return ['chuze_kapsy','kapsy'];
  if(volne && !zena && !o.venci && u>.93) return ['chuze_vzadu','ruce_vzadu'];
  const stoj=o.typ==='rozhovor'||o.typ==='foto'||o.typ==='lavicka' ? 'stani' : w<.5 ? 'stani' : w<.75 && o.typ==='ceka' ? 'zalozene' : 'rozhled';
  return [zena || u>.72 ? 'chuze_z' : 'chuze',stoj];
}

const hladce=x=>x<=0 ? 0 : x>=1 ? 1 : (3-2*x)*x*x;

// Postavy jedné krajiny. Každá osoba má svůj řádek textury s maticemi kostí a barvami.
export function postavyKrajiny(T,scena,{uspora=false,paletaMista=.5,svetla=svetlaUlice(T),popisDruhu}) {
  const radku=uspora ? 72 : 176, pocet=uspora ? 32 : 64, mez=uspora ? 18 : 34;
  const data=new Float32Array(4*SIRKA*radku), kosti={value:new T.DataTexture(data,SIRKA,radku,T.RGBAFormat,T.FloatType)};
  kosti.value.needsUpdate=true;
  const volne=Array.from({length:radku},(_,i)=>radku-1-i), zive=new Set(), site=new Map(), sklad=new Map();
  const veci=rekvizity(T,scena,{pocet:uspora ? 24 : 48,svetla});
  const I=new T.Matrix4(), paprsek=new T.Ray(), bodZ=new T.Vector3(), opacna=new T.Matrix4();
  let snimek=0, cas=0, hotova=null;

  function sit(jm,daleko) {
    const klic=jm+(daleko ? '/zdalky' : '');
    let s=site.get(klic);
    if(s) return s;
    s=sitPostavy(T,postava(jm),daleko,pocet,svetla,kosti,sklad);
    s.userData.objev=popisDruhu;
    s.userData.kdo=[];
    // Encyklopedie se ptá na činnost konkrétního člověka. Stačí jí obrys těla,
    // síť v klidové póze s rozpaženýma rukama by odpovídala špatně.
    s.raycast=function(r,zasahy) {
      for(let i=0;i<s.count;i++) {
        s.getMatrixAt(i,I);
        I.premultiply(s.matrixWorld);
        paprsek.copy(r.ray).applyMatrix4(opacna.copy(I).invert());
        if(!paprsek.intersectBox(s.geometry.boundingBox,bodZ)) continue;
        const point=bodZ.clone().applyMatrix4(I), distance=r.ray.origin.distanceTo(point);
        if(distance>=r.near && distance<=r.far) zasahy.push({distance,point,object:{userData:{objev:s.userData.kdo[i]}},instanceId:i});
      }
    };
    site.set(klic,s);
    scena.add(s);
    return s;
  }

  function telo(o,teplo) {
    let b=o.telo;
    const {barva}=o;
    if(!b) b=o.telo={radek:-1,faze:barva*7,ujeto:o.ujeto||0,cas:-9,jde:0,veci:[],kolik:0,obleceno:-9};
    if(!b.jm || t0-b.cas>1.6 && Math.abs(b.teplo-teplo)>.02) {
      b.teplo=teplo;
      b.ton=tonPleti(barva,paletaMista);
      b.jm=vyberPostavu(o,teplo,b.ton);
      b.a=postava(b.jm);
      [b.chuze,b.stoj]=pohybPostavy(o,zeny.has(b.jm));
      const dite=o.typ==='dite';
      b.hlava=dite ? 1.42-.34*omez((o.velikost-.6)/.3,0,1) : 1;
      // Hlava dítěte je k tělu větší, o to kratší je zbytek postavy.
      const hlava=b.a.k.vyska-b.a.k.p[3*5+1];
      b.meritko=dite ? 1.753*o.velikost/(b.a.k.vyska+hlava*(b.hlava-1)) : 1+(o.velikost-.98)*.45;
      b.obleceno=-9;
    }
    return b;
  }

  // -------------------------------------------------------------------------
  let t0=0;
  const cilRuky=[0,0,0], loket=[0,0,0], uhly={};
  function ruka(b,strana,x,y,z,lx,ly,lz,{vaha=1,zkrut=0,ohnuti=0}={}) {
    const s=b.a.k.vyska/1.76;
    cilRuky[0]=x*s; cilRuky[1]=y*s; cilRuky[2]=z*s;
    loket[0]=lx; loket[1]=ly; loket[2]=lz;
    uhly.vaha=vaha; uhly.zkrut=zkrut; uhly.ohnuti=ohnuti;
    K.ruka(b.a.k,strana,cilRuky,loket,uhly);
  }
  const uchop=(b,strana,ven)=>K.misto(b.a.k,strana ? 13 : 9,...b.a.k.uchop[strana],ven);
  const Q1=new T.Quaternion(), Q2=new T.Quaternion(), V1=new T.Vector3(), V2=new T.Vector3(), S1=new T.Vector3(1,1,1), svisla=new T.Vector3(0,1,0), dolu=new T.Vector3(0,-1,0), g=new Float32Array(3);
  function vec(b,druh,barva) {
    const v=b.veci[b.kolik] ||= {m:new T.Matrix4()};
    b.kolik++;
    v.druh=druh; v.barva=barva;
    return v.m;
  }

  function poza(o,b,t,podlaha) {
    const {k}=b.a, {typ}=o, tt=t+o.barva*13.7, jde=b.jde, sedi=typ==='lavicka', beh=typ==='beh';
    const M=zaznam[b.chuze], S=zaznam[b.stoj], s=k.vyska/1.76;
    const vzduch=beh ? K.pripravBeh(k,M) : null;
    b.kolik=0;
    K.vzorek(S,t/S.sekund+o.barva*7.31);
    // V rozhovoru se střídá vyprávění s posloucháním.
    const mluvi=typ==='rozhovor' ? hladce(.9+1.5*Math.sin(t*.31+o.barva*41)) : 0;
    if(mluvi>0) K.vzorek(zaznam.mluvi_z,t/zaznam.mluvi_z.sekund+o.barva*5.7,mluvi);
    if(jde>.001) K.vzorek(M,b.faze/M.dvojkroku,jde);
    if(o.mluvi && jde>.3) K.vzorek(zaznam.mluvi_z,t/zaznam.mluvi_z.sekund+o.barva*5.7,.75,10,14);
    // Zachycení herci se při chůzi předklánějí víc než běžní chodci.
    const rovne=jde*(beh ? .13 : b.chuze==='chuze' ? .065 : b.chuze==='chuze_z' ? .01 : .075);
    if(rovne) { K.sklon(1,rovne); K.sklon(4,-.55*rovne); }
    const destnik=o.destnik, mobil=(typ==='telefon'||typ==='ceka'&&los(o.barva,61)<.55||sedi&&los(o.barva,62)<.35) && !o.mavani;
    const taska=typ==='nakup'||typ==='vyloha', kufr=typ==='cestujici', foto=typ==='foto', vodi=o.venci;
    const drzi=destnik||foto ? 1.25 : 0, drziP=taska||kufr||vodi ? 1.45 : foto ? 1.1 : mobil ? .72 : 0;
    const klid=beh ? 1 : .42;
    K.prsty(k,0,drzi||klid,drzi ? .7 : undefined);
    K.prsty(k,1,drziP||klid,drziP ? .75 : undefined);
    K.sloz(k);
    if(sedi) K.posad(k,.545/b.meritko,.1+.12*los(o.barva,63),.02+.16*los(o.barva,64));
    else K.postavNaZem(k,{delka:b.delka,dvojkrok:b.dvojkrok,faze:b.faze,jde,beh:vzduch,podlaha});
    // Hlava: rozhlížení u přechodu, pozdrav, společníci a výloha jako u kreslených postav.
    const rozhled=o.prechazi && o.doPrechodu>-.3 ? .83*Math.sin((o.rozhlizi||0)*6.32) : 0, partner=o.vyprava?.[0];
    const spolecne=partner && t-partner.cas<.24 ? -.53*partner.pohled : 0;
    const pozoruje=o.obchod && jde<.2 ? .452*Math.sin(tt*1.471) : 0;
    let kam=rozhled || (o.pohled||0)*.74 || spolecne || pozoruje;
    kam+=(.1*Math.sin(.91*tt)+.07*Math.sin(.527*tt+.53))*(1-Math.min(1,Math.abs(kam)));
    const zvedne=foto ? hladce((Math.sin(.91*tt)+.2)/.85) : 0, naTelefon=mobil ? 1-(o.vstupuje||0) : 0;
    K.pohled(k,-kam*(mobil ? .35 : 1),naTelefon*.42+(foto ? .3*(1-zvedne) : 0));
    // Ruce. Souřadnice zápěstí jsou v metrech pro postavu vysokou 1,76 m.
    const houpani=Math.cos(2*Math.PI*b.faze)*jde;
    if(sedi) for(let i=0;i<2;i++) {
      const u=i ? 1 : -1;
      if(i && mobil) continue;
      ruka(b,i,u*(.1+.03*los(o.barva,65+i)),(K.poza.P[3*14+1]+b.a.mira.stehno+.028)/s,K.poza.P[3*14+2]/s-.24-.05*los(o.barva,67+i),u*.7,-.3,.5,{zkrut:-1.35,ohnuti:.5});
    }
    if(taska) ruka(b,1,K.poza.P[33]/s+.055,(K.poza.P[34]-(k.paze[1]+k.predlokti[1])*.985)/s,K.poza.P[35]/s+.02+.05*houpani,.3,-.2,1,{vaha:.92});
    if(kufr) ruka(b,1,.235,.83,.2,.35,-.2,1,{ohnuti:.25});
    if(vodi) ruka(b,1,.215*o.velikost/(b.meritko*s),.985*o.velikost/(b.meritko*s),-.2*o.velikost/(b.meritko*s),.45,-1,.35,{zkrut:-.35});
    if(naTelefon>0) ruka(b,1,.085,sedi ? (K.poza.P[3*14+1]+.36)/s : 1.19+.008*Math.sin(2*tt),sedi ? K.poza.P[3*14+2]/s-.25 : -.235,.75,-1,.25,{vaha:naTelefon,zkrut:1.15,ohnuti:.25});
    if(destnik) ruka(b,0,-.13,1.12+.01*Math.sin(tt*1.3),-.215,-.55,-1,.3,{});
    if(foto) {
      // Pravá ruka svírá aparát z boku, levá ho podpírá pod objektivem.
      ruka(b,1,.1,1.16+.4*zvedne,-.2+.03*zvedne,.7,-1,.1,{zkrut:-.15,ohnuti:.2});
      ruka(b,0,-.075,1.1+.42*zvedne,-.21+.03*zvedne,-.35,-1,.1,{zkrut:1.25,ohnuti:.45});
    }
    const pozdrav=o.mavani ? omez(Math.min(3.8*o.mavani,3.8*(1.72-o.mavani)),0,1) : 0;
    if(pozdrav>0) {
      K.prsty(k,1,.45*(1-pozdrav)+.08);
      ruka(b,1,.31+.07*Math.sin(12.1*o.mavani),1.6,-.17,1,-.8,0,{vaha:hladce(pozdrav),zkrut:-1.45});
    }
    // Předměty v místech, kde je ruce opravdu drží.
    const r=n=>los(o.barva,n);
    if(taska) {
      uchop(b,1,g);
      Q1.setFromAxisAngle(V1.set(1,0,0),.12*houpani).multiply(Q2.setFromAxisAngle(svisla,1.45+.2*r(71)));
      vec(b,'taska',vyberZ(latky.taska,r(72))).compose(V2.fromArray(g),Q1,S1);
    }
    if(naTelefon>.5||b.chuze==='chuze_mobil'&&!mobil) {
      const i=naTelefon>.5 ? 1 : 0, j=i ? 13 : 9, u=i ? 1 : -1;
      K.misto(k,j,k.uchop[i][0]+.018*u,k.uchop[i][1]+.012,k.uchop[i][2]-.03,g);
      // Displej míří od dlaně, telefon leží napříč přes prsty a horním koncem k palci.
      V2.set(.38*u,0,-.925);
      const m=I.makeBasis(V1.crossVectors(V2,dolu),V2,dolu);
      Q1.set(K.poza.Q[4*j],K.poza.Q[4*j+1],K.poza.Q[4*j+2],K.poza.Q[4*j+3]).multiply(Q2.setFromRotationMatrix(m));
      vec(b,'telefon',[1,1,1]).compose(V1.fromArray(g),Q1,S1);
    }
    if(destnik) {
      uchop(b,0,g);
      // Stříška se naklání nad hlavu, ne nad předloktí.
      const P=K.poza.P, dx=P[15]-g[0], dz=P[17]-g[2];
      V1.set(dx*.85,DESTNIK+.05,dz*.85).normalize();
      Q1.setFromUnitVectors(svisla,V1);
      vec(b,'destnik',vyberZ(latky.destnik,r(73))).compose(V2.fromArray(g),Q1,S1);
    }
    if(kufr) {
      uchop(b,1,g);
      const zem=(podlaha?.(g[2]+.4)||0)+.02, svisle=omez((g[1]-zem)/KUFR,.2,1), uhel=Math.acos(svisle);
      Q1.setFromAxisAngle(V1.set(1,0,0),-uhel);
      vec(b,'kufr',vyberZ(latky.kufr,r(74))).compose(V2.fromArray(g),Q1,S1);
    }
    if(foto) {
      const P=K.poza.P;
      V2.set(P[39]-.085,P[40]+.035,P[41]-.075);
      Q1.setFromAxisAngle(V1.set(1,0,0),-.5*(1-zvedne));
      vec(b,'foto',[1,1,1]).compose(V2,Q1,S1);
    }
  }

  // Kdo už není v záběru, uvolní řádek dřív, než by na nové lidi nezbylo místo.
  function uvolniNejdele() {
    let nej=null;
    for(const b of zive) if(b.snimek<snimek-1 && !(nej?.snimek<=b.snimek)) nej=b;
    if(nej) uvolni(nej);
  }
  function uvolni(b) { volne.push(b.radek); b.radek=-1; zive.delete(b); }
  // V davu převezme bližší člověk místo tomu nejvzdálenějšímu, na kterého teprve
  // přijde řada. Bez toho by se u hráče neobjevil nikdo nový, dokud dav trvá.
  function uvolniNejdalsi(dalka) {
    let nej=null;
    for(const b of zive) if(b.snimek<snimek && b.dalka>1.1*dalka && !(nej?.dalka>=b.dalka)) nej=b;
    if(nej) uvolni(nej);
  }
  return {
    site,veci,
    get radku() { return radku-volne.length; },
    zacni(t) {
      t0=t; snimek++;
      for(const s of site.values()) { s.count=0; s.userData.kdo.length=0; }
      veci.zacni();
      for(const b of zive) if(Math.abs(t-b.cas)>.7) uvolni(b);
    },
    // Vrátí měřítko postavy, nebo nulu, když už na ni v této krajině nezbylo místo.
    postav(o,{t,y,povrch,pocasi,teplota,objev}) {
      const {teplo,cepice}=otepleni(o,pocasi,teplota), b=telo(o,teplo), {k}=b.a;
      const nova=b.radek<0;
      if(nova && !volne.length) uvolniNejdele();
      if(nova && !volne.length) uvolniNejdalsi(o.dalka);
      if(nova && !volne.length) return 0;
      const daleko=o.dalka>(mez+o.barva*4)**2 && !(o.venci && o.dalka<=68**2);
      const s=sit(b.jm,daleko);
      if(s.count>=pocet) return 0;
      if(nova) { b.radek=volne.pop(); zive.add(b); }
      b.snimek=snimek;
      b.dalka=o.dalka;
      // Fáze kroku se odvíjí od ujeté dráhy, chodidlo tak po zemi neklouže.
      const dt=t-b.cas, M=zaznam[b.chuze], v=(o.rychlost||0)*(o.tempo??1), beh=o.typ==='beh';
      const cil=omez((o.krok||0)/Math.min(1,o.rychlost||1),0,1);
      const mokro=pocasi && !snezi(pocasi) ? pocasi.voda : 0;
      o.destnik=destniky.has(o.typ) && !o.spoj && mokro>.14+1.12*(o.barva*31%1);
      const cyklus=M.dvojkroku ? M.rychlost*k.noha*M.sekund/M.dvojkroku : 1;
      b.delka=beh ? omez(2.12*(v/2.8)**.6*b.meritko/(cyklus*b.meritko),.5,1) :
        omez(Math.sqrt(v/(M.rychlost*k.noha*b.meritko)),.72,1.14);
      b.dvojkrok=cyklus*b.delka;
      const posun=Math.abs((o.ujeto||0)-b.ujeto);
      if(posun<1.4) b.faze+=posun/(b.dvojkrok*b.meritko);
      b.ujeto=o.ujeto||0;
      b.jde=dt>=0 && dt<.5 ? b.jde+(cil-b.jde)*(1-Math.exp(-dt*9)) : cil;
      b.cas=t;
      o.fazeKroku=b.faze;
      const od=4*SIRKA*b.radek;
      if(nova || Math.abs(b.obleceno-teplo)>.02 || b.cepice!==cepice) {
        b.obleceno=teplo; b.cepice=cepice;
        obleceni(o,b,teplo,cepice,data,od+4*BARVY);
      }
      const krokPozy=!daleko || nova ? 1 : o.dalka<70**2 ? 2 : 3;
      if((snimek+b.radek)%krokPozy===0) {
        const podlaha=b.jde>0 && o.dalka<44**2 && !o.schudek ? z=>{
          const d=z*b.meritko, h=povrch(o.x-d*o.dx,o.z-d*o.dz,o.most);
          return Math.abs(h-y)<.27 ? (h-y)/b.meritko : 0;
        } : null;
        poza(o,b,t,podlaha);
        K.zapis(k,data,od,b.hlava);
        // Celá textura najednou má čtvrt megabajtu. Samostatný zápis za každého
        // člověka by v davu znamenal až 176 volání grafiky v jednom snímku.
        kosti.value.needsUpdate=true;
      }
      s.geometry.attributes.radekZ.array[s.count]=b.radek;
      s.userData.kdo[s.count]=objev;
      hotova={b,s};
      return b.meritko;
    },
    umisti(matice) {
      const {b,s}=hotova;
      s.setMatrixAt(s.count++,matice);
      for(let i=0;i<b.kolik;i++) veci.pridej(b.veci[i].druh,matice,b.veci[i].m,b.veci[i].barva);
    },
    hotovo() {
      for(const s of site.values()) {
        if(!(s.visible=s.count>0)) continue;
        s.instanceMatrix.needsUpdate=s.geometry.attributes.radekZ.needsUpdate=true;
        s.computeBoundingSphere();
      }
      veci.hotovo();
    },
    zrus() {
      for(const s of site.values()) { s.removeFromParent(); s.dispose(); s.geometry.dispose(); s.material.dispose(); s.customDepthMaterial.dispose(); }
      site.clear();
      veci.zrus();
      kosti.value.dispose();
    },
  };
}
