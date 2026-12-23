// Jediný narovnaný snímek poskytne směry a úhlové obrysy. Vzdálenost
// se určuje až ze souhlasu pohledů nebo z výškového modelu korun.
import { omez } from './prostor.js?v=6d1aad8a';
import { zeleny } from './foto-textura.js?v=6d1aad8a';

const pi=Math.PI;
const tau=2*pi;
const uhel=a=>a-tau*Math.floor((a+pi)/tau);

// Integrální obraz. Vodorovné okraje se stýkají pouze u panoramatu.
function integruj(p,w,h,pano) {
  const krok=w+1,s=new Int32Array(krok*(h+1));
  for(let y=0;y<h;y++) {
    let v=0;
    for(let x=0;x<w;x++){
      const i=x+y*krok+1;
      v+=p[x+y*w];
      s[i+krok]=s[i]+v;
    }
  }
  function soucet(a,b,c,d) {
    return s[c+krok*d]-s[a+krok*d]-s[c+krok*b]+s[a+krok*b];
  }
  const prumer=(a,b,c,d)=>{
    b=Math.max(0,Math.floor(b));d=Math.min(h,Math.ceil(d));
    a=Math.floor(a);c=Math.ceil(c);
    if(!pano){a=Math.max(0,a);c=Math.min(w,c);}
    if(c<=a||d<=b)return 0;
    const n=(c-a)*(d-b);
    if(a<0)return (soucet(0,b,c,d)+soucet(w+a,b,w,d))/n;
    if(c>w)return (soucet(a,b,w,d)+soucet(0,b,c-w,d))/n;
    return soucet(a,b,c,d)/n;
  };
  // Při subpixelovém ladění velikosti by zaokrouhlení obou hran ven
  // systematicky zmenšovalo koruny. Interpolace kumulativního obrazu
  // dává přesnou plochu i pro částečné krajní buňky.
  function roh(x,y) {
    const i=Math.min(w-1,Math.floor(x)),j=Math.min(h-1,Math.floor(y));
    const a=x-i,b=y-j,k=i+j*krok;
    return (s[k]*(1-a)+s[k+1]*a)*(1-b)+(s[k+krok]*(1-a)+s[k+krok+1]*a)*b;
  }
  prumer.presne=(a,b,c,d)=>{
    b=Math.max(0,b);d=Math.min(h,d);
    if(!pano){a=Math.max(0,a);c=Math.min(w,c);}
    if(c<=a || d<=b || a < -w || c>2*w || c-a>w)return 0;
    const f=(x,y)=>roh(y,d)-roh(y,b)-roh(x,d)+roh(x,b);
    const v=a<0?f(0,c)+f(w+a,w):c>w?f(a,w)+f(0,c-w):f(a,c);
    return v/((c-a)*(d-b));
  };
  return prumer;
}

function masky(k,w,h,pano) {
  const jas=new Uint8Array(w*h),barva=new Uint8Array(w*h),obloha=new Uint8Array(w*h);
  const rozliseni=new Uint8Array(w*h),vodorovne=new Uint8Array(w*h),svisle=new Uint8Array(w*h);
  const data=k.detail,s=w*2;
  for(let y=1;y<h-1;y++)for(let x=0;x<w;x++) {
    const i=x+w*y;
    let j=0,zel=0,nebe=0,n=0;
    for(let r=0;r<4;r++) {
      const q=4*(s*(2*y+(r>>1))+2*x+(r&1));
      const a=data[q],b=data[q+1],c=data[q+2];
      if(!data[q+3] || !(a||b||c))continue;
      n++;j+=a+b*2+c;
      if(zeleny(a,b,c))zel++;
      if(y<h*.5 && (c>120 && c-a>18 && c>=b || c>185 && a>167 && b>167))nebe++;
    }
    jas[i]=n?j/(4*n):0;
    barva[i]=zel*25;obloha[i]=nebe*25;
    rozliseni[i]=n>=3 && jas[i]>15;
  }
  // Tenké tmavé větve proti světlejšímu pozadí. Průběžná vodorovná
  // hrana střechy nebo jediný stožár neprojdou oběma směry zároveň.
  for(let y=3;y<h*.52;y++)for(let x=2;x<w-2;x++) {
    const i=x+y*w,v=jas[i];
    if(v<18 || v>205)continue;
    const mez=v+Math.max(12,.13*v);
    vodorovne[i]=Math.min(jas[i-2],jas[i+2])>mez;
    svisle[i]=Math.min(jas[i-2*w],jas[i+2*w])>mez;
  }
  const zel=integruj(barva,w,h,pano),nebe=integruj(obloha,w,h,pano);
  const vx=integruj(vodorovne,w,h,pano),vy=integruj(svisle,w,h,pano);
  const list=new Uint8Array(w*h),vetve=new Uint8Array(w*h);
  for(let y=3;y<h*.83;y++)for(let x=0;x<w;x++) {
    const i=x+w*y;
    if(!rozliseni[i])continue;
    if(zel(x-1,y-1,x+2,y+2)>=29)list[i]=1;
    else if(y<h*.49 && vx(x-3,y-3,x+4,y+4)>=.075 && vy(x-3,y-3,x+4,y+4)>=.055 &&
            nebe(x-4,y-5,x+5,y+4)>=11)vetve[i]=1;
  }
  return {jas,list,vetve,nebe,zel,vx,vy,plocha:integruj(list,w,h,pano),
    prouti:integruj(vetve,w,h,pano),platne:integruj(rozliseni,w,h,pano)};
}

function obrysy(m) {
  const {w,h,pano,list,vetve,jas}=m;
  const stred=h/2,mezera=Math.max(2,Math.round(h/57));
  const okraj=pano?0:1;
  const koruny=Array(w),krovi=Array(w);
  const index=i=>(i+w)%w;
  for(let x=okraj;x<w-okraj;x++) {
    let zac,kon,n=0,v=0;
    for(let y=4;y<h*.85+mezera;y++){
      const q=x+w*y;
      if(list[q]||vetve[q]){
        if(!n)zac=y;
        kon=y+1;n++;v+=vetve[q];
      }else if(n && y-kon>=mezera-1) {
        if(n>=3 && n>=(kon-zac)*.5){
          const a={x,zac,kon,n,suche:v>n*.54};
          if(zac<=stred-2 && (!koruny[x] || koruny[x].n<n))koruny[x]=a;
          if(kon>=stred+3 && kon<h*.815 && zac>stred-h*.085 && v<n*.38 &&
             (!krovi[x] || krovi[x].n<n))krovi[x]=a;
        }
        n=0;v=0;
      }
    }
  }
  // Souvislou úhlovou šířku měříme v prostřední části koruny. U
  // propletených řad vracíme příznak, že skutečný okraj chybí.
  function okraje(a,sloupce) {
    const polovina=(a.zac+a.kon)*.5;
    let l=a.x,r=l,chybi=false;
    for(const s of [-1,1]){
      const mez=Math.min(w/3,Math.max(12,a.n*1.72));
      let celkem=0,volno=0;
      for(let d=1;d<=mez;d++){
        const i=a.x+d*s;
        if(!pano && (i<1||i>w-2)){chybi=true;break;}
        const b=sloupce[index(i)];
        if(!b || b.kon<=polovina || b.zac>polovina){
          if(++volno>=2)break;
        }else {celkem=d;volno=0;}
      }
      if(celkem>=mez-1)chybi=true;
      if(s>0)r+=celkem;else l-=celkem;
    }
    // Filtr masky přidá na každém kraji zlomek pixelu.
    const sirka=m.azimut(r+.6)-m.azimut(l+.4);
    return {l,r,sirka,chybi};
  }
  const smery=[];
  const kmen=x=>{
    let nej=0;
    // Úzký svislý stín napříč horizontem pod korunou.
    for(const d of [1,2]){
      let n=0,s=0;
      for(let y=stred-5;y<=stred+5;y++){
        const j=w*y;
        const u=Math.min(jas[index(x-d)+j],jas[index(x+d)+j])-jas[x+j];
        if(u>9)n++;
        s+=omez(u,-5,42);
      }
      if(n>=6)nej=Math.max(nej,s/11);
    }
    return nej;
  };
  for(let x=okraj;x<w-okraj;x++){
    const a=koruny[x];
    if(!a || a.n<4)continue;
    const {l,r,sirka,chybi}=okraje(a,koruny);
    if(r-l<2)continue;
    const sila=kmen(x);
    const stred=(r+l+1)*.5;
    const samostatny=!chybi && Math.abs(x+.5-stred)<=.75 && sirka<=1.24;
    if(!samostatny && sila<10)continue;
    const u=samostatny?stred:x+.5;
    const smer=m.k.smer+m.azimut(u);
    const q={x:u,dx:Math.sin(smer),dz:-Math.cos(smer),sila,
      sirka,chybi:chybi||!samostatny,zac:a.zac,kon:a.kon,suche:a.suche};
    const posledni=smery.at(-1);
    if(posledni && Math.abs(posledni.x-u)<1.9){
      if((!q.chybi)*12+sila>(!posledni.chybi)*12+posledni.sila)smery[smery.length-1]=q;
    }else smery.push(q);
  }
  return {koruny,krovi,smery};
}

// Pootočení je už součástí opravy snímku. V perspektivním snímku je
// jmenovatelem hloubka podél optické osy, v panoramatu vzdálenost v XZ.
export function pohledNaListi(k,teren) {
  if(!k?.udaje?.id || ![k.x,k.z,k.smer,k.zaber,k.pomer].every(Number.isFinite) ||
     !(k.odchylka==null || k.odchylka>=0 && k.odchylka<=12) ||
     !(k.pomer>.1 && k.pomer<2.4) || !(k.zaber>.38 && (k.zaber<3.1 || Math.abs(k.zaber-tau)<.001)))return;
  const w=(k.sirka||512)/2,h=(k.vyska||320)/2,pano=k.zaber>6;
  if(!k.detail || k.detail.length!==w*h*16 || w<32 || h<24 || w%1 || h%2)return;
  const y=teren(k.x,k.z)+(k.oko??(pano?2.25:1.65));
  if(!Number.isFinite(y))return;
  const f=2*Math.tan(k.zaber/2),p=f*k.pomer;
  const azimut=u=>pano?(u/w-.5)*tau:Math.atan((u/w-.5)*f);
  const m={k,w,h,y,pano,id:k.udaje.id,azimut,...masky(k,w,h,pano),
    jistota:omez(!k.kalibrace?.jenSvazek && Number.isFinite(k.kalibrace?.jistota)?
      k.kalibrace.jistota:1-(k.odchylka??6)*.056,.06,1),
    paprsek(x,z){
      const dx=x-k.x,dz=z-k.z,d=Math.hypot(dx,dz);
      if(d<1.75 || d>55)return;
      const a=uhel(Math.atan2(dx,-dz)-k.smer);
      if(!pano && Math.abs(a)>=k.zaber/2)return;
      const u=w*(.5+(pano?a/tau:Math.tan(a)/f));
      const b=pano?d:d*Math.cos(a)*p;
      return {d,u,dx:dx/d,dz:dz/d,
        radek:v=>h*(.5-(pano?Math.atan2(v-y,d)/pi:(v-y)/b)),
        vyska:j=>y+b*(pano?Math.tan(pi*(.5-j/h)):.5-j/h)};
    }};
  return Object.assign(m,obrysy(m));
}
