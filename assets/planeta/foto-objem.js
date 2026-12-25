// Všechny rozměry jsou v metrech. Za plánovanou polohou kmene může
// být další řada stromů. Souhlas směrů proto ještě není měření hloubky.
import { omez } from './prostor.js?v=12371438';
import { zelen } from './puda.js?v=12371438';
import { zeleny } from './foto-textura.js?v=12371438';

const zaokr=x=>Math.round(x*1000)/1000;
const obrat=(a,b)=>Math.abs(a.dx*b.dz-a.dz*b.dx);
const roztec=(a,b)=>Math.hypot(a.k.x-b.k.x,a.k.z-b.k.z);

function letecky(data,x,z){
  const c=data.orto?.(x,z);
  if(c)return zelen(c);
  const i=(data.size**2-1)/2+Math.round(x/data.step)+data.size*Math.round(z/data.step);
  return zelen(data.rgb?.[i]);
}

// Uprostřed řídké aleje může být vidět nebe i při kladném rastru
// výšek. Veto se týká jen náhodné výsadby v této buňce. Neodstraňuje
// měřený strom, ani nevyžaduje, aby byl vidět chodník až k jeho patě.
export function pruhled(vzorky,h,chm) {
  const v=chm>=3?chm:8;
  const obloha=[];
  let proti=0,uhel=0;
  for(const s of vzorky){
    const {m,p}=s;
    if(p.d<2.8 || p.d>36 || m.jistota<.4 || m.zakryva(p,h+.52*v))continue;
    const t=obrys(m,p,h,{od:v*.38,vyska:v,polomer:omez(.245*v,.9,4.2)});
    if(!t || t.od<1 || t.doY-t.od<4 || t.doY>=m.h*.6)continue;
    const r=t.sirka*.78;
    if(!m.pano && (p.u-r<1 || p.u+r>=m.w))continue;
    const a=p.u-r,c=p.u+r,b=t.od,d=t.doY;
    if(m.platne(a,b,c,d)<.82)continue;
    const list=m.plocha(a,b,c,d),vetve=m.prouti(a,b,c,d);
    if(list>.26 || list+vetve>.59){proti++;continue;}
    if(list>.063 || list+vetve>.29 || m.nebe(a,b,c,d)<64)continue;
    for(const q of obloha)if(roztec(m,q.m)>=3)uhel=Math.max(uhel,obrat(p,q.p));
    obloha.push(s);
  }
  if(obloha.length>=3 && obloha.length>proti*2 && uhel>.26)return obloha.map(q=>q.m.id);
}

// Vysoký bod výškového modelu bez dvou pohledů nestačí. Na rozdíl od
// samostatné siluety můžeme tady zachytit i srostlé koruny, které nemají
// v žádném snímku viditelný horní či spodní okraj.
export function patroKorun(data,b,vzorky,h,chm) {
  if(!(chm>=3.5 && chm<=39))return;
  let blizko=0,vyssi=0;
  for(const [x,z] of [[-2,0],[2,0],[0,-2],[0,2]]){
    const v=data.koruna(b.x+x,b.z+z);
    if(v>=chm*.53)blizko++;
    if(v>chm)vyssi++;
  }
  if(!blizko || vyssi>1)return;
  const zhora=letecky(data,b.x,b.z);
  const ano=[];
  let uhel=0,proti=0,sila=0,od=0;
  for(const {m,p} of vzorky){
    if(p.d<3 || p.d>39)continue;
    let n=0,s=0,nebe=0,prvni=1;
    for(const f of [.27,.43,.61,.77,.91]){
      const y=h+chm*f,j=p.radek(y);
      if(j<3 || j>m.h*.67 || m.zakryva(p,y))continue;
      const a=p.u-1.6,c=p.u+1.6;
      if(m.platne(a,j-1,c,j+1)<.7)continue;
      const v=m.plocha(a,j-1,c,j+1);
      if(v>.44 && prvni===1)prvni=f;
      s+=v;n++;
      nebe+=m.nebe(a,j-1,c,j+1);
    }
    if(n>=2 && s/n<.12 && nebe/n>40)proti++;
    if(n<3 || s/n<.61 || prvni>.61)continue;
    for(const q of ano)if(roztec(m,q.m)>=3)uhel=Math.max(uhel,obrat(p,q.p));
    ano.push({m,p});sila+=s/n;od+=prvni;
  }
  if(uhel<.22 || proti>=2 || ano.length<3 && (!(zhora>.41) || vyssi || proti))return;
  const n=ano.length;
  const jistota=.23+.042*Math.min(n,4)+.14*sila/n+.09*uhel+.06*(zhora??.5)+.018*blizko-.042*vyssi-.09*proti;
  return {x:b.x,z:b.z,druh:'strom',vyska:chm,polomer:omez(.295*chm,1.22,6.6),
    od:chm*omez(od/n-.10,.16,.53),jistota,zdroje:ano.map(s=>s.m.id),chm:true,vrstva:true,mereno:false};
}

// Jemnost textury trávy a keře posuzujeme v témže záběru. Normalizace
// jasem brání záměně vrženého stínu za hustší porost.
function clenitost(m,p,j){
  const q=m.k.hd;
  const hd=q?.sirka>=m.w*2 && q?.vyska>=m.h*2 && q.pixely?.length===4*q.sirka*q.vyska;
  const w=hd?q.sirka:m.w,h=hd?q.vyska:m.h;
  const krok=Math.max(1,Math.round(.4*w/m.w));
  const y=Math.floor(j*h/m.h),x=Math.floor(p.u*w/m.w);
  let s=0,n=0;
  for(let a=-2;a<=2;a++)for(let b=-3;b<=2;b++){
    const u=x+b*krok,v=y+a*krok;
    if(v<1 || v>=h-1 || !m.pano && (u<0 || u+krok>=w))continue;
    const i=(u+w)%w+w*v,l=(u+w+krok)%w+w*v;
    const c=hd?q.pixely[4*i+1]:m.jas[i],d=hd?q.pixely[4*l+1]:m.jas[l];
    if(c<8 || d<8)continue;
    s+=Math.abs(d-c)/(d+c+12);n++;
  }
  return n>=18?s/n:0;
}

// Oddělená vrstva mezi půdou a korunou. Nutná mezera nad keřem
// a ověření proti vegetaci těsně u země potlačují trávník, který by
// se v šikmém pohledu jinak změnil na souvislou stěnu živého plotu.
export function podrost(data,b,vzorky,h,nizka,bod) {
  const chm=nizka>=1 && nizka<=3;
  if(!chm){
    if(!bod || bod.zdroje.length<3)return;
    nizka=bod.y;
  }
  const ano=[];
  let uhel=0,celkem=0;
  for(const {m,p} of vzorky){
    if(p.d<3 || p.d>24 || m.zakryva(p,h+.45))continue;
    const r=omez(.52*m.w/(Math.PI*2*p.d),1,3);
    const a=p.u-r,c=p.u+r;
    function podil(v){
      const j=p.radek(h+v);
      // Vzorek pod patou pochází z popředí před keřem. Paprsek tam
      // záměrně protíná terén, nelze ho zamítnout jako zakrytý bod.
      if(j<3 || j>m.h*.78 || m.platne(a,j-.8,c,j+.8)<.75 || v>=0 && m.zakryva(p,h+v))return;
      return m.plocha.presne(a,j-.7,c,j+.7);
    }
    const stred=podil(.68),zem=podil(-.61);
    if(!(stred>.49 && zem>=0))continue;
    if(zem>=.42){
      if(!chm || !(stred>.65) || clenitost(m,p,p.radek(h+.68))<
          .047+1.36*clenitost(m,p,p.radek(h-.61)))continue;
    }
    let vrch=.68;
    while(vrch<2.8 && podil(vrch+.32)>.43)vrch+=.32;
    if(Math.abs(vrch-nizka)>1 || !(podil(vrch+.64)<.36))continue;
    for(const q of ano)if(roztec(m,q.m)>=3)uhel=Math.max(uhel,obrat(p,q.p));
    ano.push({m,p,vrch});celkem+=vrch;
  }
  if(uhel<.22)return;
  const v=celkem/ano.length;
  if(ano.some(q=>Math.abs(q.vrch-v)>.5) || ano.length===2 && letecky(data,b.x,b.z)<.27)return;
  if(bod && Math.abs(bod.y-v)>.5 && !chm)return;
  const zdroje=Array.from(new Set([...ano.map(q=>q.m.id),...(bod?.zdroje||[])]));
  return {x:b.x,z:b.z,druh:'ker',vyska:v+.12,polomer:omez(.65*v,.52,1.28),od:0,
    jistota:.48+.06*Math.min(4,ano.length)+.14*uhel,mereno:false,zdroje,chm,body:!!bod,podrost:true};
}

// Z detailních pixelů stačí v okolí paprsku číst jen devět bodů.
// Integrální maska zůstává jistější na drobných a neostrých korunách.
function detailListu(m,u,v) {
  const q=m.k.hd;
  if(!q || q.sirka<2*m.w || q.vyska<2*m.h || q.pixely?.length!==4*q.sirka*q.vyska)return;
  const x=Math.floor(u*q.sirka/m.w),y=Math.floor(v*q.vyska/m.h);
  const d=Math.max(1,Math.floor(q.sirka/(3*m.w)));
  let n=0,s=0,ton=0;
  for(let i=-d;i<=d;i+=d)for(let j=-d;j<=d;j+=d){
    const a=m.pano?(x+i+q.sirka)%q.sirka:x+i;
    if(a<0 || a>=q.sirka)continue;
    const k=4*(a+(y+j)*q.sirka);
    if(!q.pixely[k+3])continue;
    const r=q.pixely[k],g=q.pixely[k+1],b=q.pixely[k+2];
    if(r+g+b<29)continue;
    n++;
    if(zeleny(r,g,b)){
      s++;ton+=omez((r-b)/Math.max(24,g),-.3,.65);
    }
  }
  if(n>=5)return {podil:s/n,ton:s?ton/s:0};
}

// Pod korunou hledáme úzký svislý hřbet kontrastu v pásu vysokém
// 0,5–2,4 m. Každý snímek dává jednu přímku, nikoli odhad vzdálenosti.
function hranaKmene(m,p,h,r,od) {
  if(p.d>33 || od<1.6 || m.zakryva(p,h+.68))return;
  const q=m.k.hd;
  const hd=q?.sirka>=m.w*2 && q?.vyska>=m.h*2 && q.pixely?.length===4*q.sirka*q.vyska;
  const w=hd?q.sirka:m.w,v=hd?q.vyska:m.h;
  const ohnisko=m.pano?w/(2*Math.PI):w*.5/Math.tan(m.k.zaber*.5);
  const sirka=ohnisko/p.d;
  const stred=p.u*w/m.w;
  const l=Math.min(34,Math.max(2,sirka*Math.min(1.55,.65*r)));
  const y0=Math.floor(p.radek(h+Math.min(od-.16,2.4))*v/m.h),y1=Math.ceil(p.radek(h+.48)*v/m.h);
  if(y1-y0<5 || y0<1 || y1>=v*.8)return;
  function jas(x,y){
    x=m.pano?(x+w)%w:x;
    if(x<0 || x>=w)return 0;
    if(!hd)return m.jas[x+y*w];
    const i=4*(x+y*w);
    return q.pixely[i+3]?(q.pixely[i]+2*q.pixely[i+1]+q.pixely[i+2])*.25:0;
  }
  let nej=0,kde;
  const odezvy=[];
  for(let x=Math.floor(stred-l);x<=Math.ceil(stred+l);x++){
    for(const r of [.22,.39]){
      const dx=Math.max(1,Math.round(r*sirka));
      let s=0,n=0;
      for(let j=0;j<9;j++){
        const y=Math.floor(y0+(y1-y0)*(j+.5)/9);
        const a=jas(x,y),b=jas(x-dx,y),c=jas(x+dx,y);
        if(Math.min(a,b,c)<9)continue;
        const t=Math.max(Math.min(b,c)-a,.77*(a-Math.max(b,c)));
        if(t>9)n++;
        s+=omez(t,-12,56);
      }
      const sila=s/9-6*Math.abs(x+.5-stred)/l;
      if(n>=7 && sila>14){
        odezvy.push({u:x+.5,sila});
        if(sila>nej){nej=sila;kde=x+.5;}
      }
    }
  }
  if(nej<14)return;
  // U rovnoměrně tmavého kmene má stejně silnou odezvu celá šířka.
  // Těžiště souvislého vrcholu proto vrátí osu místo okraje kmene.
  let suma=0,vaha=0;
  for(const a of odezvy)if(Math.abs(a.u-kde)<=.34*sirka && a.sila>.68*nej){
    suma+=a.u*a.sila;vaha+=a.sila;
  }
  const u=m.k.smer+m.azimut(suma/vaha*m.w/w);
  return {m,dx:Math.sin(u),dz:-Math.cos(u),vaha:m.jistota*Math.min(nej/24,1.5)};
}

function polohaKmene(b,pohledy,h) {
  const osy=[];
  let xx=0,xz=0,zz=0,bx=0,bz=0,uhel=0;
  for(const m of pohledy){
    const p=m.paprsek(b.x,b.z);
    const q=p && hranaKmene(m,p,h,b.polomer,b.od);
    if(!q)continue;
    for(const a of osy)if(roztec(m,a.m)>=3)uhel=Math.max(uhel,obrat(a,q));
    osy.push(q);
    const x=-q.dz,z=q.dx,v=q.vaha;
    const d=(m.k.x-b.x)*x+(m.k.z-b.z)*z;
    xx+=v*x*x;xz+=v*x*z;zz+=v*z*z;bx+=v*x*d;bz+=v*z*d;
  }
  if(uhel<.31)return;
  const det=xx*zz-xz*xz;
  if(det<.015)return;
  const x=(bx*zz-bz*xz)/det,z=(bz*xx-bx*xz)/det;
  if(Math.hypot(x,z)>Math.min(1.72,.69*b.polomer))return;
  const chyba=osy.reduce((s,q)=>s+Math.abs(q.dz*(q.m.k.x-b.x-x)-q.dx*(q.m.k.z-b.z-z)),0)/osy.length;
  if(chyba>.32)return;
  return {x:b.x+x,z:b.z+z,pocet:osy.length};
}

// Projekce tečen osově souměrného elipsoidu na svislou rovinu.
// Pouhé promítnutí vrcholu a paty zmenší korunu pozorovanou zespodu.
function obrys(m,p,h,b) {
  const d=p.d,r=b.polomer,a=h+(b.vyska+b.od)*.5-m.y,s=(b.vyska-b.od)*.5;
  const j=d*d-r*r;
  if(j<=.12*d*d)return;
  const v=Math.sqrt(s*s*j+a*a*r*r);
  const od=p.radek(m.y+d*(a*d+v)/j),doY=p.radek(m.y+d*(a*d-v)/j);
  const u=Math.asin(r/d),t=m.azimut(p.u);
  const sirka=m.pano?m.w*u/(2*Math.PI):m.w*u/(Math.cos(t)**2*2*Math.tan(m.k.zaber*.5));
  if(doY-od<2 || sirka<.85 || doY<2 || od>m.h*.79)return;
  return {od,doY,sirka};
}

// Každý z pásů představuje celý průřez včetně krajů. Započteme
// překrytou zeleň kladně a překrytou oblohu záporně. Změny plochy
// počítáme proti stejné výchozí projekci, aby se nevyplatilo smrštit
// korunu na jediný zelený pixel ani ji roztáhnout na celou alej.
function souhlas(b,navrh,teren,pohledy) {
  let s=0,n=0;
  const h=teren(b.x,b.z);
  for(const m of pohledy){
    const p=m.paprsek(b.x,b.z);
    const t=p && obrys(m,p,h,b);
    if(!t)continue;
    const ridke=b.prusvit?.jaro?.zdroje.includes(m.id) || b.prusvit?.podzim?.zdroje.includes(m.id);
    const {od,doY,sirka}=t;
    let v=0,w=0;
    for(let i=0;i<7;i++){
      const u=(i+.5)/7,j=od+(doY-od)*u;
      if(j<2 || j>=m.h*.8 || m.zakryva(p,p.vyska(j)))continue;
      const r=Math.sqrt(4*u*(1-u));
      const l=p.u-sirka*r,c=p.u+sirka*r;
      const ry=Math.max(.56,(doY-od)/14);
      const a=j-ry,d=j+ry;
      const platne=m.platne.presne(l,a,c,d);
      if(platne<.58)continue;
      const vetve=m.prouti.presne(l,a,c,d);
      const z=m.plocha.presne(l,a,c,d)+vetve*(ridke?1:.78);
      // Na jarní či podzimní koruně se větvičky a obloha mohou
      // překrývat. Pokud bychom oblohu odečetli celou, neprávem
      // bychom zkracovali větve pokaždé, když strom shodí listí.
      const obloha=Math.max(0,m.nebe.presne(l,a,c,d)*.01-(ridke?.78*vetve:0));
      const cast=m.pano?1:(Math.min(c,m.w)-Math.max(l,0))/(c-l);
      v+=r*cast*(1.56*z-.59*platne-.73*obloha);
      w+=r*cast;
    }
    if(w<1.6)continue;
    const vaha=m.jistota*(.49+.51*Math.min(1,w/5));
    s+=vaha*v/w;
    n+=vaha;
  }
  const plocha=b.polomer*(b.vyska-b.od)/(navrh.polomer*(navrh.vyska-navrh.od));
  return n>0?s/n*(.19+.81*plocha):-1;
}

function upresni(b,teren,pohledy,kmen,podrobne,volne,body) {
  const puvodni={...b};
  const v=b.vyska,r=b.polomer;
  const pred=souhlas(b,puvodni,teren,pohledy);
  if(pred<-.8)return {pred,po:pred};
  function uprava(q){
    const posun=((q.x-puvodni.x)**2+(q.z-puvodni.z)**2)/Math.min(3,r*r);
    const odchylka=kmen?((q.x-kmen.x)**2+(q.z-kmen.z)**2)/Math.min(3,r*r):0;
    // Triangulovaný zelený bod může být i uvnitř koruny. Trestáme
    // pouze změnu, po které by vystoupil ven z její obálky.
    let mimo=0;
    for(const p of body){
      const d=((p.x-q.x)**2+(p.z-q.z)**2)/q.polomer**2+
        ((2*p.y-q.od-q.vyska)/(q.vyska-q.od))**2;
      mimo+=p.jistota*Math.max(0,d-1.08)**2;
    }
    return (kmen?.046:b.mereno?.25:.12)*posun+.14*odchylka+.35*mimo/(1+body.length)+
      (b.merenaSirka?4.7:1.04)*(q.polomer/r-1)**2+
      (b.mereno?6.6:3.1)*(q.vyska/v-1)**2+2.7*((q.od-puvodni.od)/v)**2;
  }
  let skore=pred-uprava(b),po=pred;
  function zkus(q){
    if(q.vyska-q.od<q.polomer*.95 || q.vyska>43 || q.od<.1*q.vyska ||
       q.od>.7*q.vyska || q.polomer<.76 || q.polomer>8 || q.polomer>q.vyska*.61)return;
    const posun=q.x!==b.x||q.z!==b.z;
    if(posun && (!volne(q.x,q.z) || Math.abs(teren(q.x,q.z)-teren(puvodni.x,puvodni.z))>.56))return;
    const s=souhlas(q,puvodni,teren,pohledy),vysl=s-uprava(q);
    if(vysl>skore+.001 && s>=pred){
      skore=vysl;po=s;
      b.x=q.x;b.z=q.z;b.vyska=q.vyska;b.od=q.od;b.polomer=q.polomer;
    }
  }
  if(kmen)zkus({...b,x:kmen.x,z:kmen.z});
  const presne=b.merenaSirka && b.rozdilVysek<.48;
  const krok={polomer:r*(b.merenaSirka?.029:b.prusvit?.067:.16),
    od:(v-b.od)*(presne?.019:.086),vyska:v*(presne?.012:b.mereno?.038:.068)};
  if(!b.mereno && !b.body && !kmen)krok.x=krok.z=Math.min(.68,r*.21);
  for(const f of podrobne?[1,.5,.25]:[1,.5]){
    for(const [k,d] of Object.entries(krok)){
      const puvodni=b[k];
      zkus({...b,[k]:puvodni+f*d});
      zkus({...b,[k]:puvodni-f*d});
    }
  }
  return {pred,po};
}

// První mřížka prochází i boky koruny. Pouze sporné buňky na jejím
// okraji dělíme na osm menších. Sousední korunu za touto omezí horní
// mez z výškového rastru, budovu či terén vynechá test viditelnosti.
function mrizka(data,b,pohledy,h) {
  const jemne=data.podrobneFoto===true;
  const n=jemne?6:4, v=b.vyska-b.od,r=b.polomer;
  let sx=0,sz=0,xx=0,zz=0,xz=0,w=0,videt=0,plno=0,nebe=0,barva=0,listi=0;
  let bunek=0,jemnych=0,hd=0;
  const vrstvy=[0,0,0],vahy=[0,0,0];
  const sloupce=new Map();
  const bunka=(x,y,z,krok,objem)=>{
    const vzd=x*x+z*z+y*y;
    if(vzd>1.82)return;
    const Y=h+b.od+v*.5*(1+y);
    const i=Math.round((x+1)*2*n)*32+Math.round((z+1)*2*n);
    let sloupec=sloupce.get(i);
    if(!sloupec){
      const X=b.x+x*r,Z=b.z+z*r;
      const smery=[];
      for(const m of pohledy){
        const p=m.paprsek(X,Z);
        if(p)smery.push({m,p});
      }
      sloupec={smery,chm:data.koruna?.(X,Z),sirka:letecky(data,X,Z)};
      sloupce.set(i,sloupec);
    }
    const {smery,chm,sirka}=sloupec;
    let klad=0,zapor=0,obloha=0,ton=0,pixel=0,pocet=0,proti=0;
    for(const {m,p} of smery){
      const j=p.radek(Y);
      if(j<2 || j>=m.h*.8 || m.zakryva(p,Y))continue;
      const a=p.u-.86,c=p.u+.86;
      if(m.platne(a,j-.86,c,j+.86)<.6)continue;
      const z=m.plocha(a,j-.86,c,j+.86),v=m.prouti(a,j-.86,c,j+.86);
      const d=detailListu(m,p.u,j);
      let podil=z;
      if(d){
        hd++;podil=.53*z+.47*d.podil;
        ton+=m.jistota*d.podil*d.ton;pixel+=m.jistota*d.podil;
      }
      const sky=m.nebe(a,j-.86,c,j+.86)*.01;
      proti=Math.max(proti,sky*m.jistota*Math.max(0,1-podil-v));
      klad+=m.jistota*Math.min(1,podil+.79*v);
      zapor+=m.jistota*(1+.58*sky);
      obloha+=m.jistota*sky;
      pocet++;
    }
    if(pocet<2)return;
    bunek++;
    // Čistý průhled je silnější než shoda s listím. I v pěti
    // záběrech může být v zákrytu jiná koruna o kus dál.
    const shoda=klad/zapor*(1-.83*proti);
    if(objem===1 && (vzd>.58 && vzd<1.56 || shoda>.18 && shoda<.82)){
      const d=krok*.25;
      for(const i of [-d,d])for(const j of [-d,d])for(const k of [-d,d]){
        bunka(x+i,y+j,z+k,krok*.5,.125);
      }
      return;
    }
    if(objem<1)jemnych++;
    const vrstva=Math.min(2,Math.floor((1+y)*1.5));
    // Hranice má měkký přechod. Dva nepatrně posunuté výřezy proto
    // nezmění obrys na kvádr ani na velikost sousední koruny.
    const jadro=omez((1.28-vzd)*1.7,0,1);
    const satelit=chm>=3 && Y-h>chm*1.28+1?.64:1;
    const jistota=omez((shoda-.16)/.65,0,1)*satelit*(.87+.13*(sirka??.76));
    const a=jadro*objem,m=a*jistota;
    videt+=a;plno+=a*shoda;nebe+=a*obloha/zapor;
    barva+=a*ton;listi+=a*pixel;
    vrstvy[vrstva]+=m;vahy[vrstva]+=a;
    sx+=m*x;sz+=m*z;xx+=m*x*x;zz+=m*z*z;xz+=m*x*z;w+=m;
  };
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){
    bunka((i+.5)*2/n-1,(j+.5)*2/n-1,(k+.5)*2/n-1,2/n,1);
  }
  if(videt<n**3*.07 || w<.04*videt)return;
  const pokryti=omez(videt/(n**3*Math.PI/6),0,1);
  const sila=omez((pokryti-.14)*1.25,0,1);
  sx/=w;sz/=w;xx=xx/w-sx*sx;zz=zz/w-sz*sz;xz=xz/w-sx*sz;
  // Hlavní osy druhých momentů určují natočení a protažení. Plochu
  // zachováváme, obě poloosy mají stejný geometrický průměr.
  const d=Math.hypot(xx-zz,2*xz);
  const uhel=.5*Math.atan2(2*xz,zz-xx);
  const pomer=((xx+zz+d+.045)/(xx+zz-d+.045))**.25;
  const vypln=w/videt;
  const [spodek,stred,vrsek]=vrstvy.map((q,i)=>vahy[i]>.14*videt?q/vahy[i]:vypln);
  const tvar={bunek,jemnych,pokryti:zaokr(pokryti),hustota:zaokr(plno/videt),
    vypln:zaokr(vypln),prusvit:zaokr(nebe/videt),
    uhel:zaokr(uhel),protazeni:zaokr(1+sila*omez(pomer-1,0,.37)),
    posunX:zaokr(omez(sx*sila,-.23,.23)*r),posunZ:zaokr(omez(sz*sila,-.23,.23)*r),
    spodek:zaokr(omez(1+sila*(spodek-stred)*.46,.65,1.26)),
    vrsek:zaokr(omez(1+sila*(vrsek-stred)*.46,.65,1.26))};
  if(hd)tvar.hd=hd;
  if(listi>.12*videt)tvar.ton=zaokr(barva/listi);
  return tvar;
}

export function zpresniKoruny(data,objekty,pohledy,teren,volne){
  const ids=new Set(pohledy.map(m=>m.id));
  const kotvy=(data.fotobody||[]).filter(p=>p.zelen && p.jistota>=.4 && p.chyba<.8 &&
    p.zdroje?.length>=2 && p.zdroje.every(id=>ids.has(id)));
  for(const b of objekty){
    if(b.delka)continue;
    const kamery=pohledy.filter(m=>b.zdroje.includes(m.id));
    if(kamery.length<2)continue;
    const strom=b.druh==='strom';
    const body=kotvy.filter(p=>p.y>b.od && p.y<b.vyska &&
      ((p.x-b.x)**2+(p.z-b.z)**2)/b.polomer**2+((2*p.y-b.od-b.vyska)/(b.vyska-b.od))**2<1.15 &&
      p.zdroje.filter(id=>b.zdroje.includes(id)).length>=2);
    if(body.length){
      b.body=true;
      b.zdroje=Array.from(new Set([...b.zdroje,...body.flatMap(p=>p.zdroje)]));
    }
    const kmen=strom && polohaKmene(b,kamery,teren(b.x,b.z));
    const vysledek=strom && upresni(b,teren,kamery,kmen,data.podrobneFoto===true,
      (x,z)=>volne(x,z) && !objekty.some(q=>q!==b && Math.hypot(x-q.x,z-q.z)<
        (q.druh==='strom'?Math.max(3,.72*(q.polomer+b.polomer)):1.2)),body);
    const t=mrizka(data,b,kamery,teren(b.x,b.z));
    if(!t)continue;
    if(vysledek){t.pred=zaokr(vysledek.pred);t.po=zaokr(vysledek.po);}
    if(kmen)t.kmen=kmen.pocet;
    b.koruna3d=t;
  }
}

// Do přenosu nesmějí projít ani nečíselné hodnoty ani další pole,
// která by se po načtení dlaždice mohla dostat do instančních matic.
const rozsahy={
  bunek:[1,3000],jemnych:[0,3000],pokryti:[0,1],hustota:[0,1],vypln:[0,1],prusvit:[0,1],
  uhel:[-1.571,1.571],protazeni:[1,1.37],posunX:[-2,2],posunZ:[-2,2],
  spodek:[.65,1.26],vrsek:[.65,1.26],objem:[0,30000],
  pred:[-4,4],po:[-4,4],kmen:[2,24],hd:[1,48000],ton:[-.3,.65]
};
const volitelne=new Set(['pred','po','kmen','hd','ton']);
export function overKorunu(t){
  if(!t || typeof t!=='object' || Array.isArray(t))return false;
  for(const k of Object.keys(t))if(!Object.hasOwn(rozsahy,k))return false;
  for(const [k,[a,b]] of Object.entries(rozsahy)){
    if(volitelne.has(k) && !Object.hasOwn(t,k))continue;
    if(!Number.isFinite(t[k]) || t[k]<a || t[k]>b)return false;
  }
  return Number.isInteger(t.bunek) && Number.isInteger(t.jemnych) && t.jemnych<=t.bunek &&
    (t.kmen==null || Number.isInteger(t.kmen)) && (t.hd==null || Number.isInteger(t.hd)) &&
    (t.pred==null && t.po==null || t.pred<=t.po);
}
