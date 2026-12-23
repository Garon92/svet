// Nezávislé na vykreslovači. Srovnáváme přímky ze snímku s geometrií mapy.
// Metry v osách x východ, z jih. Směr v radiánech od severu po směru hodin.
import { vyrovnej } from './foto-povrch.js?v=9b8b4e4d';
import { povrch, uvnitr } from './prostor.js?v=9b8b4e4d';

const pi=Math.PI, rad=pi/180, w=512,h=320;
const mez=(x,a,b)=>Math.max(a,Math.min(x,b));
const uhel=a=>a-2*pi*Math.round(a/(2*pi));
const osa=a=>a-pi*Math.round(a/pi);

// Na každém řádku hledáme lokální maxima derivace. Přes několik řádků
// spojíme pouze stejně orientované body podél téže přímky. V panoramatu
// nemusí být vodorovná hrana v obraze přímá, proto jen krátké úseky.
function usecky(k) {
  const d=k.detail, jas=new Uint8Array(w*h), body=[];
  const maska=!!(k.sklon||k.otoceni);
  for(let i=0;i<jas.length;i++) jas[i]=(d[i*4]+2*d[i*4+1]+d[i*4+2])>>2;
  for(let svisle=1;svisle>=0;svisle--){
    const krok=svisle?1:w, dalsi=svisle?w:1, mapa=new Int16Array(w*h);
    for(let i=w*3;i<jas.length-3*w;i++){
      const x=i%w;
      if(x<4||x>=w-4) continue;
      const a=i+krok,b=i-krok;
      mapa[i]=2*(jas[a]-jas[b])+jas[a-dalsi]-jas[b-dalsi]+jas[a+dalsi]-jas[b+dalsi];
    }
    const sirka=svisle?w:h,vyska=svisle?h:w;
    const vrchol=new Int16Array(w*h);
    for(let i=w*4;i<jas.length-4*w;i++){
      const v=Math.abs(mapa[i]);
      if(v<59 || v<Math.abs(mapa[i-krok]) || v<=Math.abs(mapa[i+krok]))continue;
      if(maska && (!d[(i-2*krok)*4+3] || !d[(i+2*krok)*4+3])) continue;
      vrchol[i]=mapa[i];
    }
    for(let y=5;y<vyska-12;y++) for(let x=5;x<sirka-5;x++) {
      const i=y*dalsi+x*krok;
      if(!vrchol[i])continue;
      const znamenko=Math.sign(vrchol[i]);
      let n=0,st=0,sx=0,stx=0,stt=0,sxx=0,sila=0,sklon=0,x0=0,t=0,m=0;
      for(;t<(svisle?48:30) && t+y<vyska-4;t++) {
        const odhad=x0+sklon*t;
        const b=Math.round(odhad);
        if(b+x<4||b+x>=sirka-4)break;
        const j=i+t*dalsi+b*krok;
        const r=vrchol[j]*znamenko>0 ? j :
          vrchol[j+krok]*znamenko>0 ? j+krok :
          vrchol[j-krok]*znamenko>0 ? j-krok : 0;
        if(!r) {
          if(t>3 && t-m<2)continue;
          break;
        }
        const l=znamenko*mapa[r-krok], c=znamenko*mapa[r], p=znamenko*mapa[r+krok];
        const a=b+(r-j)/krok+.5*(p-l)/(2*c-l-p);
        if(Math.abs(a-odhad)>(n<3?1.48:1.04))break;
        n++; st+=t; sx+=a; stx+=t*a; stt+=t*t; sxx+=a*a; sila+=Math.min(c,440); m=t;
        if(n>1)sklon=(n*stx-st*sx)/(n*stt-st*st);
        x0=(sx-sklon*st)/n;
        vrchol[r]=0;
      }
      if(n<10 || m<10 || n<m*.74 || sxx-x0*sx-sklon*stx>n*.187) continue;
      const X=x+.5+x0,Y=y+.5,B=X+m*sklon;
      const vaha=Math.sqrt(sila*n/180);
      body.push(svisle?{x:X,y:Y,u:B,v:Y+m,vaha}:{x:Y,y:X,u:Y+m,v:B,vaha});
    }
  }
  return {body,jas};
}

// Každá svislá přímka a střed kamery určují rovinu obsahující směr
// gravitace. Její normála n je vektorový součin obou paprsků. Pro neznámou
// svislici g tedy platí nx * gx/gy + nz * gz/gy = −ny. Stejná rovnice
// platí pro fotografii i pro panorama, včetně většího náklonu cyklisty.
function svislice(k,body) {
  const vys=[];
  for(const s of body) {
    if(Math.abs(s.u-s.x)>1.05*(s.v-s.y) || s.y<h*.109 || s.v>h*.82 || s.v-s.y<11)continue;
    const [a,b,c]=paprsek(k,s.x,s.y),[x,y,z]=paprsek(k,s.u,s.v);
    const nx=b*z-c*y,ny=c*x-a*z,nz=a*y-b*x;
    const q=Math.hypot(nx,nz);
    if(!(q>.001) || Math.abs(ny)>.76*q)continue;
    vys.push({a:nx/q,b:nz/q,r:-ny/q,v:Math.min(42,s.vaha),k:Math.floor((s.x+s.u)/64)});
  }
  return vys;
}

function rovina(body,cast=false) {
  if(body.length<(cast?4:8))return;
  // Různé části obrazu musí hlasovat nezávisle. Jedna římsa, rám okna
  // ani sousední pruhy téhož sloupu nesmějí rozhodnout o celém záběru.
  const hustota=new Float32Array(16);
  for(const q of body) hustota[q.k]+=q.v;
  for(const q of body) q.v*=Math.min(1,62/hustota[q.k]);
  let nej=0,p=0,r=0;
  // Hlasujeme jen do pásu podél přímky, nikoli do celé mřížky úhlů.
  const rozsah=.038, N=30,K=2*N+1,pole=new Float64Array(K*K),krok=.024;
  for(const q of body) {
    const podleX=Math.abs(q.a)>Math.abs(q.b);
    const a=podleX?q.a:q.b,b=podleX?q.b:q.a;
    const polomer=rozsah/Math.abs(a)/krok;
    for(let i=-N;i<=N;i++) {
      const t=(q.r-b*i*krok)/a/krok;
      const konec=Math.min(N,t+polomer);
      for(let j=Math.max(-N,Math.ceil(t-polomer));j<=konec;j++) {
        const d=(j-t)/polomer;
        pole[podleX?(i+N)*K+j+N:(j+N)*K+i+N]+=q.v*(1-d*d)**2;
      }
    }
  }
  for(let i=0;i<pole.length;i++) if(pole[i]>nej) {
    nej=pole[i];r=(i%K-N)*krok;p=(Math.floor(i/K)-N)*krok;
  }
  const nula=pole[N*(K+1)];
  if(nej<(cast?28:72) || !cast&&nej<nula*1.18)return;
  let m;
  for(let i=0;i<4;i++){
    let aa=0,ab=0,bb=0,ra=0,rb=0,vaha=0,celkem=0,n=0;
    const skupiny=new Set();
    for(const q of body){
      celkem+=q.v;
      const d=(q.r-q.a*r-q.b*p)/rozsah;
      if(Math.abs(d)>=1)continue;
      const v=q.v*(1-d*d)**2;
      if(v>3) {skupiny.add(q.k);n++;}
      vaha+=v;
      aa+=v*q.a*q.a; ab+=v*q.a*q.b; bb+=v*q.b*q.b;
      ra+=v*q.r*q.a; rb+=v*q.r*q.b;
    }
    const det=aa*bb-ab*ab;
    if(n<(cast?4:8) || skupiny.size<(cast?2:4) || det<.026*(aa+bb)**2 ||
      vaha<(cast ? .168 : n>=15 ? .198 : .41)*celkem)return;
    r=(ra*bb-rb*ab)/det; p=(rb*aa-ra*ab)/det;
    m={r,p,n,podil:vaha/celkem};
  }
  const daleko=Math.hypot(m.r,m.p)>.18;
  m.r=r=Math.atan(m.r); m.p=p=Math.atan(m.p*Math.cos(r));
  if(cast)return m;
  if(Math.abs(r)>.61 || Math.abs(p)>.61 || Math.hypot(p,r)<.014)return;
  // Přepočet na střídavých výsecích. Nestačí jediná skupina šikmých
  // rovnoběžek uprostřed fotografie nebo hrany jen u jednoho okraje.
  m.souhlas=0;
  for(let i=0;i<3;i++){
    const q=rovina(body.filter(v=>v.k%3!==i),true);
    if(q && Math.abs(q.r-r)<(daleko ? .035 : .024) && Math.abs(q.p-p)<.036)m.souhlas++;
  }
  if(m.souhlas<2)return;
  return m;
}

// Směr vodorovné hrany je průsečnice její promítací roviny s horizontem.
// U nejistých úseků uprostřed obrazu má úběžník příliš velkou chybu.
function paprsek(k,x,y,r=0,p=0) {
  const pano=k.zaber>6, f=2*Math.tan(k.zaber/2);
  const a=x/w-.5,b=.5-y/h;
  const X=pano?Math.cos(pi*b)*Math.sin(2*pi*a):a*f;
  const Y=pano?Math.sin(pi*b):b*f*k.pomer;
  const Z=pano?Math.cos(pi*b)*Math.cos(2*pi*a):1;
  const u=Math.cos(r)*X-Math.sin(r)*Y,v=Math.sin(r)*X+Math.cos(r)*Y;
  return [u,Math.cos(p)*v+Math.sin(p)*Z,Math.cos(p)*Z-Math.sin(p)*v];
}

function vodorovne(k,body,r,p) {
  const vys=[];
  for(const s of body) {
    if(Math.abs(s.x-s.u)<9 || Math.abs(s.y-s.v)>Math.abs(s.x-s.u)*1.6 || s.y>h*.82)continue;
    const [a,b,c]=paprsek(k,s.x,s.y,r,p), [x,y,z]=paprsek(k,s.u,s.v,r,p);
    const nx=b*z-c*y, nz=a*y-b*x;
    const uhel=Math.hypot(nx,nz);
    if(uhel<.005 || Math.abs(b+y)<.124)continue;
    vys.push({s:Math.atan2(-nz,nx)+k.smer,v:Math.min(34,s.vaha)*Math.min(1,26*uhel),
      i:Math.trunc(s.x/32),j:Math.trunc(s.y/32)});
  }
  return vys;
}

// Hloubkový horizont odvozujeme výhradně z půdorysů. Nepředpokládáme
// výšku budovy, počet pater ani barvu, které má snímek teprve pomoci určit.
function okoli(data,k) {
  const zdi=[],domy=[],ulice=[];
  for(const d of data.buildings||[]){
    if(d.spodek || d.kamen || d.greenhouse || d.p.length<3)continue;
    let blizko=false;
    for(let i=0,j=d.p.length-1;i<d.p.length;j=i++) {
      const [x,z]=d.p[j],[a,b]=d.p[i];
      if(Math.min(x,a)>k.x+99||Math.max(x,a)<k.x-99||
        Math.min(z,b)>k.z+99||Math.max(z,b)<k.z-99)continue;
      blizko=true;
      const ex=a-x,ez=b-z,l=Math.hypot(ex,ez);
      if(l>.65)zdi.push({x,z,a,b,ex,ez,l,d,s:Math.atan2(ex,-ez)});
    }
    if(blizko) domy.push(d);
  }
  for(const u of data.roads||[]){
    if(u.most || u.koleje || u.w<3.6 || u.trida==='path')continue;
    for(let i=1;i<u.p.length;i++){
      const [x,z]=u.p[i-1],[a,b]=u.p[i],ex=a-x,ez=b-z;
      const l=Math.hypot(ex,ez);
      if(l<6) continue;
      const t=mez(((k.x-x)*ex+(k.z-z)*ez)/(l*l),0,1);
      const od=Math.hypot(k.x-x-t*ex,k.z-z-t*ez);
      if(od<14)ulice.push({s:Math.atan2(ex,-ez),v:Math.min(15,l)*(1-od/15),ulice:true});
    }
  }
  return {zdi,domy,ulice};
}

function mapa(ok,k) {
  const n=1024, krok=pi*2/n;
  const vzd=new Float32Array(n).fill(98), steny=new Array(n), osy=[],rohy=[];
  for(const e of ok.zdi){
    const x=e.x-k.x,z=e.z-k.z;
    const c=x*e.ez-z*e.ex;
    const a=Math.atan2(x,-z),b=a+uhel(Math.atan2(e.a-k.x,k.z-e.b)-a);
    const od=Math.ceil(Math.min(a,b)/krok),doK=Math.floor(Math.max(a,b)/krok);
    for(let j=od;j<=doK;j++) {
      const d=c/(Math.sin(j*krok)*e.ez+Math.cos(j*krok)*e.ex);
      const i=(j+n)%n;
      if(d>.15 && d<vzd[i]){vzd[i]=d;steny[i]=e;}
    }
  }
  const videt=new Map();
  for(let i=0;i<n;i++) {
    const j=(i+1)%n, p=steny[i],q=steny[j];
    if(p&&Math.abs(uhel(i*krok-k.smer))<k.zaber/2+.035)videt.set(p,(videt.get(p)||0)+1);
    if(p===q)continue;
    const A=p && (!q || vzd[i]<=vzd[j]),e=A?p:q;
    const d=Math.min(vzd[i],vzd[j]);
    if(d<4 || d>81 || e.l<1.6)continue;
    const skok=(Math.max(vzd[i],vzd[j])-d)/d;
    if(skok<.18 && p && q && Math.abs(osa(p.s-q.s))<.55)continue;
    const a=(i+.5)*krok;
    if(Math.abs(uhel(a-k.smer))>=k.zaber/2-.012)continue;
    const prvni=Math.abs(uhel(a-Math.atan2(e.x-k.x,k.z-e.z)))<krok;
    const x=prvni?e.x:e.a,z=prvni?e.z:e.b;
    const u=Math.atan2(x-k.x,k.z-z);
    if(Math.abs(uhel(u-a))>krok)continue;
    const v=(skok>.36 ? 1 : skok>.18 ? .7 : .58)*mez(e.l/4,.5,1)*mez(48/d,.52,1);
    rohy.push({x,z,d,u,v,dum:e.d,skok,znamenko:A?1:-1});
  }
  for(const [e,pocet] of videt) {
    if(pocet<8||e.l<3.8)continue;
    osy.push({s:e.s,v:Math.min(24,e.l,Math.sqrt(pocet)*2.5),dum:e.d});
  }
  const vyber=[];
  for(const q of rohy.sort((a,b)=>b.v-a.v)) {
    if(vyber.some(r=>Math.abs(uhel(q.u-r.u))<.044))continue;
    vyber.push(q);
    if(vyber.length===30)break;
  }
  return {rohy:vyber,osy:osy.concat(ok.ulice.slice(0,5))};
}

// Porovnání úběžníků se skutečně viditelnými stěnami a místní osou
// ulice. Nerozhoduje globální orientace sítě ve městě ani směr jízdy.
function smerUlice(osy,linky,mez=21) {
  if(osy.length<2 || linky.length<8 || !osy.some(q=>q.dum))return;
  const vystup=[];
  for(const q of osy) {
    let vaha=0,steny=0,m=0;
    for(const p of osy) {
      const d=osa(p.s-q.s);
      if(Math.abs(d)>.068)continue;
      const v=p.v*(1-(d/.068)**2)**2;
      if(p.dum)steny++;
      vaha+=v; m+=d*v;
    }
    if(steny>=1&&vaha>=11)vystup.push({s:q.s+m/vaha,vaha});
  }
  const smery=[];
  for(const q of vystup.sort((a,b)=>b.vaha-a.vaha)) {
    if(smery.every(o=>Math.abs(osa(o.s-q.s))>.12))smery.push(q);
    if(smery.length===3)break;
  }
  if(!smery.length)return;
  const hlasy=linky.map(l=>{
    let d=pi;
    for(const a of smery){
      const b=osa(a.s-l.s);
      if(Math.abs(b)<Math.abs(d))d=b;
    }
    return {...l,d};
  });
  const soucet=hlasy.reduce((v,l)=>v+l.v,0);
  let nej=0,s=0,nula;
  const r=4.4*rad;
  for(let i=-mez;i<=mez;i++) {
    const a=i*.5*rad;
    let v=0;
    for(const q of hlasy) {
      const d=(q.d-a)/r;
      if(Math.abs(d)<1)v+=q.v*(1-d*d)**2;
    }
    if(i===0)nula=v;
    if(v>nej){nej=v;s=a;}
  }
  let n=0,vaha=0,d=0;
  const oblasti=new Set(),vysky=new Set();
  for(const q of hlasy) {
    const z=(q.d-s)/r;
    if(Math.abs(z)>=1)continue;
    const v=q.v*(1-z*z)**2;
    vaha+=v; d+=v*q.d;
    if(v>3) {n++;oblasti.add(q.i);vysky.add(q.j);}
  }
  if(!vaha)return;
  return {s:d/vaha,n,podil:vaha/soucet,nula:nula/nej,vaha,oblasti:oblasti.size,vysky:vysky.size};
}

// Svislé hrany v obraze s větší vahou pro dlouhé linie a pokračování
// nad okny. Hledáme v úhlových souřadnicích, i v perspektivním snímku.
function sloupce(k,body,r,p) {
  const hodnoty=new Float32Array(1800);
  let pocet=0;
  for(const s of body){
    if(Math.abs(s.x-s.u)>Math.abs(s.y-s.v)*.419 || s.y>h*.55 || s.v<h*.14)continue;
    const [a,,c]=paprsek(k,s.x,s.y,r,p),[x,,z]=paprsek(k,s.u,s.v,r,p);
    const u=Math.atan2(a,c),v=uhel(Math.atan2(x,z)-u);
    const sirka=k.zaber>6 ? .96 : .44;
    const sklon=Math.abs(v/rad)/(s.v-s.y);
    const odch=sklon/(k.zaber>6 ? .052 : .017);
    if(odch>2.6)continue;
    const vaha=Math.min(1.3,s.vaha/28)*Math.exp(-odch*odch*.52)*(s.y<h*.41?1:.64);
    const i=900+(u+v*.5)/(rad*.2),pol=sirka*5;
    for(let j=Math.floor(i-2.7*pol);j<=i+2.7*pol;j++){
      hodnoty[(j+1800)%1800]+=vaha*Math.exp(-.5*((j-i)/pol)**2);
    }
    pocet++;
  }
  let stred=0;
  for(let i=0;i<1800;i++){
    hodnoty[i]=1-Math.exp(-hodnoty[i]);
    stred+=hodnoty[i];
  }
  return {hodnoty,pocet,stred:stred/(k.zaber/rad*5)};
}

function stopa(pole,u) {
  const x=900+u/(rad*.2);
  const a=Math.floor(x),i=(a+3600)%1800;
  return pole[i]+(pole[(i+1)%1800]-pole[i])*(x-a);
}

function zasahy(m,dx,dz,s) {
  const {k,rohy,sl}=m;
  const shody=[];
  let soucet=0,vaha=0,chyba=0;
  for(const q of rohy){
    const u=Math.atan2(q.x-k.x-dx,k.z+dz-q.z)-k.smer-s;
    const v=stopa(sl.hodnoty,u), puv=stopa(sl.hodnoty,q.u-k.smer);
    soucet+=q.v*v; vaha+=q.v; chyba+=q.v*(v-puv);
    if(v>.287)shody.push({q,v,u,puv});
  }
  return {shody,sila:soucet/(vaha||1),prirustek:chyba/(vaha||1)};
}

// Současné hledání v malé oblasti chyby GPS a směru. Neprovádíme
// samostatné přitahování každého rohu k nejbližšímu oknu.
function poloha(m,zaklad=0) {
  const {k,rohy,sl,os}=m;
  if(rohy.length<4||sl.pocet<5)return;
  const max=Math.min(3.6,k.odchylka*.83), male=k.zaber<6;
  const krok=male ? .45 : .61;
  const vazba=os && os.n>=8 && os.podil>.14 && os.oblasti>=4 && os.vysky>=3 ?
    Math.min(.255,(os.podil-.13)*.79):0;
  const smery=Float32Array.from({length:61},(_,i)=>{
    const stupne=(i-30)*.33333;
    return -.048*(stupne/8)**2+(vazba?vazba*Math.exp(-.5*((stupne+(zaklad-os.s)/rad)/2.14)**2):0);
  });
  const a=new Float64Array(rohy.length),vaha=rohy.reduce((a,q)=>a+q.v,0);
  const pole=sl.hodnoty;
  let nej=-Infinity,hlavni;
  function zkus(dx,dz,od,doK,krok){
    if(dx*dx+dz*dz>max**2+.00001)return;
    const cena=.053*(dx*dx+dz*dz)/Math.max(1,max*max);
    for(let j=0;j<a.length;j++){
      const q=rohy[j];
      a[j]=900+uhel(Math.atan2(q.x-k.x-dx,k.z+dz-q.z)-k.smer-zaklad)/(rad*.2);
    }
    for(let i=od;i<=doK;i+=krok){
      let soucet=0;
      for(let j=0;j<a.length;j++){
        const x=a[j]-(i-30)*1.666667+1800,l=Math.floor(x),b=l%1800;
        soucet+=rohy[j].v*(pole[b]+(pole[(b+1)%1800]-pole[b])*(x-l));
      }
      const v=soucet/vaha-cena+smery[i];
      if(v>nej){
        hlavni={dx,dz,s:zaklad+(i-30)*rad/3,i,v,zaklad};nej=v;
      }
    }
  }
  const n=Math.floor(max/krok);
  for(let z=-n;z<=n;z++)for(let x=-n;x<=n;x++)zkus(krok*x,krok*z,0,60,1);
  for(const s of [.19,.075]) {
    const {dx,dz,i}=hlavni;
    for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++)zkus(dx+s*x,dz+s*z,Math.max(i-4,0),Math.min(60,i+4),1);
  }
  const {dx,dz,s}=hlavni;
  if(m.ok.domy.some(d=>uvnitr(d.p,k.x+dx,k.z+dz)))return;
  return {...hlavni,...zasahy(m,dx,dz,s)};
}

// Druhé měření na dvojicích snímků nevyužívá úběžníky. V každém poli
// necháme nejvýraznější roh (dva vlastní směry lokální změny jasu).
// Srovnáváme normalizované výřezy a požadujeme vzájemně nejlepší shodu
// s dostatečným odstupem od druhého kandidáta kvůli opakovaným oknům.
function detaily(m) {
  const {jas,k}=m;
  const best=new Array(32*20);
  for(let y=53;y<252;y+=2)for(let x=10;x<w-10;x+=2) {
    const i=y*w+x;
    const gx=jas[i+2]-jas[i-2],gy=jas[i+2*w]-jas[i-2*w];
    if(Math.abs(gx)+Math.abs(gy)<42)continue;
    let xx=0,xz=0,zz=0;
    for(let b=-2;b<=2;b+=2)for(let a=-2;a<=2;a+=2) {
      const j=i+b*w+a,dx=jas[j+1]-jas[j-1],dy=jas[j+w]-jas[j-w];
      xx+=dx*dx;zz+=dy*dy;xz+=dx*dy;
    }
    const v=(xx*zz-xz*xz)/(xx+zz||1),s=(y>>4)*32+(x>>4);
    if(v>2600 && !(best[s]?.v>=v))best[s]={x,y,v};
  }
  const vystup=[];
  for(const q of best.filter(Boolean).sort((a,b)=>b.v-a.v)) {
    const {x,y}=q;
    if(vystup.some(u=>(u.x-x)**2+(u.y-y)**2<100))continue;
    const vzorek=new Float32Array(64);
    let stred=0,n=0;
    for(let b=-7;b<=7;b+=2)for(let a=-7;a<=7;a+=2) {
      const j=x+a+(y+b)*w;
      stred+=vzorek[n++]=jas[j]+jas[j+1]+jas[j+w]+jas[j+w+1];
    }
    let vv=0;
    for(let j=0;j<64;j++)vv+=(vzorek[j]-=stred/64)**2;
    if(vv<64000)continue;
    const z=1/Math.sqrt(vv);
    for(let j=0;j<64;j++)vzorek[j]*=z;
    const [a,b,c]=paprsek(k,x+1,y+1,m.r,m.p);
    const s=Math.atan2(a,c)+k.smer;
    vystup.push({x,y,vzorek,s,v:b/Math.hypot(a,c)});
    if(vystup.length>=119)break;
  }
  return vystup;
}

function pary(m,n) {
  const a=m.body??=detaily(m),b=n.body??=detaily(n);
  const druhe=()=>({prvni:0,dalsi:0,id:-1}), A=a.map(druhe), B=b.map(druhe);
  function zapis(q,v,j) {
    if(v>q.prvni) {
      q.dalsi=q.prvni; q.prvni=v; q.id=j;
    } else if(v>q.dalsi)q.dalsi=v;
  }
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++) {
    const u=a[i],v=b[j];
    if(Math.abs(uhel(u.s-v.s))>1.3 || Math.abs(u.v-v.v)>.56 || u.v*v.v<-.02)continue;
    const x=u.vzorek,y=v.vzorek;
    let soucet=0;
    for(let p=0;p<64;p++)soucet+=x[p]*y[p];
    zapis(A[i],soucet,j); zapis(B[j],soucet,i);
  }
  const pary=[];
  for(let i=0;i<a.length;i++) {
    const {id:j,prvni,dalsi}=A[i];
    if(j>=0 && B[j].id===i && prvni>.785 && (1-prvni)<.724*(1-Math.max(dalsi,B[j].dalsi)))
      pary.push([a[i],b[j]]);
  }
  return pary;
}

// První průsečík měřeného paprsku s mapou. Z jiného bodu na skutečném
// snímku musí vyjít tentýž úhel. Srovnáváme v obou směrech.
function vzdalenost(x,z,dx,dz,zdi) {
  let nej=96;
  for(const e of zdi){
    const det=dx*e.ez-dz*e.ex;
    if(Math.abs(det)<.001)continue;
    const a=e.x-x,b=e.z-z;
    const u=(a*dz-b*dx)/det;
    if(u<0 || u>1)continue;
    const v=(a*e.ez-b*e.ex)/det;
    if(v>.1 && v<nej)nej=v;
  }
  return nej;
}

function kontrola(m,n,dvojice,a,b) {
  const x=m.k.x+a.dx,z=m.k.z+a.dz;
  const u=n.k.x+b.dx,v=n.k.z+b.dz;
  const X=u-x,Z=v-z,d=Math.hypot(X,Z),Y=n.y-m.y;
  if(d<1 || Math.abs(Y)>d*.14)return {shody:0,sila:0};
  const tolerance=(m.k.zaber>6 || n.k.zaber>6?2.36:1.04)*rad;
  let sila=0,shody=0;
  for(const [p,q] of dvojice){
    const r=p.s+a.s,s=q.s+b.s;
    const rx=Math.sin(r),rz=-Math.cos(r),sx=Math.sin(s),sz=-Math.cos(s);
    // Odchylka od epipolární roviny. Při větším rozdílu výšky kamer
    // se kontrola přirozeně oslabí a pár nepoužijeme k posunu.
    const A=X*rz-Z*rx,B=X*sz-Z*sx;
    const e=(A*q.v-B*p.v+Y*(rx*sz-rz*sx))/Math.sqrt(Math.max(
      A*A+(X*p.v-Y*rx)**2+(Z*p.v-Y*rz)**2,
      B*B+(X*q.v-Y*sx)**2+(Z*q.v-Y*sz)**2,.001));
    if(Math.abs(e)>tolerance*2.7)continue;
    const R=vzdalenost(x,z,rx,rz,m.ok.zdi), S=vzdalenost(u,v,sx,sz,n.ok.zdi);
    if(R>=96 || S>=96 || R<3 || S<3)continue;
    const ax=X+S*sx,az=Z+S*sz,bx=R*rx-X,bz=R*rz-Z;
    const aa=uhel(Math.atan2(ax,-az)-r),bb=uhel(Math.atan2(bx,-bz)-s);
    const chyba=(e*e+(aa*aa+bb*bb)*.5)/(tolerance*tolerance);
    if(chyba<2.1)shody++;
    sila+=1/(1+chyba);
  }
  return {shody,sila};
}

function podporaSmeru(osy,linky,o,mez=21) {
  if(!o || o.podil<.17 || Math.abs(o.s)>(mez*.5-.8)*rad || Math.abs(o.s)<.94*rad ||
      o.n<9 || o.oblasti<4 || o.vysky<3 || o.nula>.89 || osy.length<3)return false;
  // Střídat výseky, ne první a druhou polovinu. Na každé straně ulice
  // mohou být domy různě natočené.
  for(let i=0;i<2;i++){
    const s=smerUlice(osy,linky.filter(q=>q.i%2===i),mez);
    if(!s || s.n<4 || s.podil<.115 || Math.abs(s.s-o.s)>1.84*rad)return false;
  }
  return true;
}

function overRohy(m,q) {
  if(!q || Math.abs(q.s-q.zaklad)>9.7*rad || q.sila<.354 || q.prirustek<.071 ||
     q.shody.length<5 || q.shody.length<m.rohy.length*.46)return;
  const {dx,dz,s}=q;
  // Při změně stanoviska může blízká stěna zakrýt dříve viditelný roh.
  const kontrola=mapa(m.ok,{...m.k,x:m.k.x+dx,z:m.k.z+dz,smer:m.k.smer+s});
  const body=q.shody.filter(a=>kontrola.rohy.some(b=>a.q.x===b.x && a.q.z===b.z));
  const pocet=new Set(body.map(a=>a.q.dum)).size;
  if(body.length<5 || pocet<3 || body.length<.713*q.shody.length)return;
  const vyrazne=body.filter(z=>z.v>.515 && z.v-z.puv>.21).length;
  return {pocet,vyrazne,shody:body.length};
}

function nezavisle(m,q,opora) {
  // Bez druhého snímku nebo bez zřetelných úběžníků je laťka vyšší.
  // Ponechané rohy nesmějí zůstat u původního řešení ani po vynechání
  // jejich čtvrtiny z optimalizace.
  if(!opora || opora.shody<7 || opora.vyrazne<4 || opora.shody<m.rohy.length*.65 ||
    q.sila<.55 || q.prirustek<.153 || q.sila-m.sl.stred<.265)return false;
  let soucet=0,pred=0;
  for(let i=0;i<4;i++){
    const z=poloha({...m,rohy:m.rohy.filter((_,j)=>j%4!==i)},q.zaklad);
    if(!z || Math.abs(z.s-q.s)>1.1*rad || Math.hypot(z.dx-q.dx,z.dz-q.dz)>.56)return false;
    const c=zasahy({...m,rohy:m.rohy.filter((_,j)=>j%4===i)},z.dx,z.dz,z.s);
    soucet+=c.sila;
    pred+=c.prirustek;
  }
  return soucet>=1.94 && pred>.51;
}

// Při větší chybě kompasu můžeme v panoramatu zkontrolovat ze všech
// stran stejné rohy. U výřezu bychom museli hádat i za jeho okrajem.
function otoceniPanoramatu(m,q) {
  if(m.k.zaber<6 || m.rohy.length<9 || m.sl.pocet<10 ||
    !q || q.sila>=.62 || m.sl.stred>.51)return;
  let nej=Math.max(.31,m.sl.stred+.14),zaklad=0;
  let suma=0;
  for(const z of m.rohy)suma+=z.v;
  for(let j=-88;j<=88;j++){
    if(Math.abs(j)<20)continue;
    let v=0;
    for(const z of m.rohy)v+=z.v*stopa(m.sl.hodnoty,z.u-m.k.smer-j*rad*.5);
    v/=suma;
    if(v>nej){nej=v;zaklad=j*rad*.5;}
  }
  if(!zaklad)return;
  const kandidat=poloha(m,zaklad);
  if(kandidat && kandidat.sila>q.sila+.12 && kandidat.shody.length>=9)return kandidat;
}

function rozbor(data,k) {
  const ok=okoli(data,k);
  if(!ok.zdi.length || ok.zdi.length>6500 || ok.domy.some(d=>uvnitr(d.p,k.x,k.z)))return;
  const {rohy,osy}=mapa(ok,k);
  if(rohy.length<2 && osy.length<2)return;
  const {body,jas}=usecky(k);
  return {k,ok,rohy,osy,body,jas,navrh:rovina(svislice(k,body))};
}

function sousede(k,zabery) {
  return zabery.filter(a=>a.k!==k && k.udaje?.sada && a.k.udaje?.sada===k.udaje.sada &&
    a.k.udaje.id!==k.udaje.id && Math.hypot(a.k.x-k.x,a.k.z-k.z)>3.6 &&
    Math.hypot(a.k.x-k.x,a.k.z-k.z)<44);
}

function odhad(zaber,zabery) {
  const {k,ok,rohy,osy,jas,body,navrh:v}=zaber;
  const blizke=sousede(k,zabery);
  // U velmi nakloněné sestavy se rozložení svislic napříč výseky mění.
  // Při slabším důkazu musí obdobný náklon vyjít i na jiném stanovisku.
  const souhlas=v && blizke.filter(a=>a.navrh && Math.hypot(a.navrh.r-v.r,a.navrh.p-v.p)<
      Math.min(.131,Math.hypot(v.r,v.p)*.34)).length;
  const tilt=v && (v.souhlas===3 && v.podil>.263 || v.podil>.41 ||
    souhlas && v.podil>.207 && v.n>16)?v:null;
  const p=tilt?.p||0, r=tilt?.r||0;
  const linky=vodorovne(k,body,r,p);
  let os=smerUlice(osy,linky),smer=podporaSmeru(osy,linky,os);
  const siroky=smerUlice(osy,linky,80);
  const velky=siroky && Math.abs(siroky.s)>9.7*rad && siroky.n>=21 &&
    siroky.podil>.242 && siroky.nula<.49 && podporaSmeru(osy,linky,siroky,80);
  if(velky){os=siroky;smer=true;}
  const sl=sloupce(k,body,r,p);
  const m={k,ok,rohy,osy,os,sl,p,r,jas,tilt,smer,dvojice:[],velky,
    sklonSoused:tilt && (v.souhlas<3 || v.podil<=.263)?souhlas:0};
  let q=poloha(m),opora=overRohy(m,q),solo=nezavisle(m,q,opora);
  if(!solo){
    const jiny=otoceniPanoramatu(m,q),druha=overRohy(m,jiny);
    if(druha && druha.pocet>=4 && nezavisle(m,jiny,druha)){
      q=jiny;opora=druha;solo=true;
    }
  }
  return Object.assign(m,{q,opora,solo});
}

// Při větším úhlu vyžadujeme další svědectví z jiné rodiny měření.
// Stejný směr série nikdy sám o sobě nestačí.
function velkyUhel(m,kamery) {
  if(!m.velky)return;
  const sousedni=sousede(m.k,kamery).filter(a=>a.velky && Math.abs(m.os.s-a.os.s)<3.7*rad);
  const c=zasahy(m,0,0,m.os.s);
  const rozpeti=new Set(c.shody.map(z=>z.q.dum));
  m.souhlas=sousedni.length;
  m.dalsi=!!(sousedni.length && c.prirustek>-.018 ||
    c.shody.length>=5 && rozpeti.size>=3 && c.prirustek>.048 && c.sila>m.sl.stred+.036);
}

const bezeZmeny={dx:0,dz:0,s:0};
function navrh(m) {
  if(m.solo)return m.q;
  if(m.smer && (!m.velky || m.dalsi)) return {dx:0,dz:0,s:m.os.s};
  return bezeZmeny;
}

function porovnej(m,n,dvojice) {
  const pred=kontrola(m,n,dvojice,bezeZmeny,bezeZmeny);
  const jiny=navrh(n), bez=kontrola(m,n,dvojice,bezeZmeny,jiny);
  const smer=m.smer?kontrola(m,n,dvojice,{dx:0,dz:0,s:m.os.s},jiny):bez;
  const posun=m.opora?kontrola(m,n,dvojice,m.q,jiny):bez;
  m.dvojice.push({pred,bez,smer,posun});
}

function shody(m,klic) {
  let ano=0,ne=0,navic=0;
  for(const z of m.dvojice) {
    const po=z[klic];
    if(po.shody>=3 && po.sila>z.pred.sila+.54 && po.sila>z.bez.sila+.41) {
      ano++;
      if(po.sila>z.smer.sila+.42 && po.shody>=z.smer.shody)navic++;
    }
    if(z.pred.shody>=3 && po.sila<z.pred.sila-.75 ||
       z.bez.shody>=3 && po.sila<z.bez.sila-.65)ne++;
  }
  return {ano,ne,navic};
}

function zvol(m) {
  let dx=0,dz=0,s=0,opak=0,hrany=0,sila=0;
  const {k,q,opora,solo,os,tilt,r,p}=m;
  const v=shody(m,'posun'),a=shody(m,'smer');
  if(opora && !v.ne && (solo || v.navic && opora.vyrazne>=2 &&
      Math.hypot(q.dx,q.dz)<2.45 && (!m.smer || Math.abs(q.s-os.s)<1.9*rad))) {
    dx=q.dx; dz=q.dz;s=q.s;opak=v.ano;hrany=opora.shody;
    sila=.58+.2*q.sila+.07*Math.min(2,v.ano);
  } else if(m.smer && !a.ne && (a.ano || (m.velky ? m.dalsi :
      os.podil>.307 && os.nula<.685 ||
      os.podil>.225 && opora && Math.abs(q.s-os.s)<1.1*rad && os.nula<.79))) {
    s=os.s;opak=Math.max(a.ano,m.souhlas||0);hrany=m.osy.length;
    sila=.53+.34*os.podil+.094*Math.min(2,opak);
  }
  if(Math.abs(s)<.37*rad)s=0;
  if(Math.hypot(dx,dz)<.132)dx=dz=0;
  if(!s&&!dx&&!dz&&!tilt)return;
  if(tilt){
    const j=.49+.43*tilt.podil;
    sila=sila?Math.min(j+.09,sila):j;
    const detail=vyrovnej({...k,sklon:p,otoceni:r},k.detail);
    if(k.hd){
      // Vysoké rozlišení sdílí zorné pole i úhlový počátek s náhledem.
      // Nepřepisujeme zdrojové pole, další průchod musí začít ze stejné kamery.
      const {sirka,vyska,pixely}=k.hd;
      if(Number.isInteger(sirka) && Number.isInteger(vyska) && sirka>=w && vyska>=h &&
         sirka<=4096 && vyska<=4096 && pixely?.length===sirka*vyska*4)
        k.hd={sirka,vyska,pixely:vyrovnej({...k,sirka,vyska,sklon:p,otoceni:r},pixely)};
      else delete k.hd;
    }
    const pixely=new Uint8ClampedArray(128*80*4);
    for(let y=0;y<80;y++)for(let x=0;x<128;x++){
      const i=((y*4+1)*w+x*4+1)*4;
      for(let c=0;c<3;c++)
        pixely[(128*y+x)*4+c]=(detail[i+c]+detail[i+c+4]+detail[i+c+4*w]+detail[i+c+4*w+4])/4;
    }
    k.detail=detail;k.pixely=pixely;
  }
  k.x+=dx;k.z+=dz;
  if(s)k.smer=(k.smer+s+2*pi)%(2*pi);
  k.kalibrace={jistota:Math.min(.95,sila),dx,dz,smer:s,sklon:p,otoceni:r,
    hrany,shody:Math.max(opak,m.sklonSoused),svislice:tilt?.n||0};
}

// Všechny odhady vznikají před první změnou kamery. Výběr nevychází
// z hotové podoby hry. Profil dostane pouze souhrnné počty.
export function kalibruj(data,fotky,profil) {
  const info={celkem:fotky?.length||0,upraveno:0,poloha:0,smer:0,naklon:0,spolecne:0};
  (profil.snimky??={}).kalibrace=info;
  if(!fotky?.length)return;
  const zabery=[],zpracovane=new Set();
  for(const k of fotky) {
    k.kalibrace=null;
    if(zabery.length>=(data?.podrobneFoto?24:9) || k.detail?.length!==4*w*h || k.sirka!==w || k.vyska!==h ||
       ![k.x,k.z,k.smer,k.zaber,k.pomer,k.odchylka].every(Number.isFinite) ||
       k.pomer<.32 || k.pomer>2.4 || k.zaber<=0 || k.zaber>2*pi+.001 || k.odchylka<0)continue;
    const id=k.udaje?.id||k;
    if(zpracovane.has(id))continue;
    zpracovane.add(id);
    const u=rozbor(data,k);
    if(u)zabery.push(u);
  }
  const kamery=zabery.map(u=>odhad(u,zabery));
  const zem=data.size>=2 && data.step>0 && data.heights?.length===data.size**2?povrch(data):()=>0;
  for(const m of kamery){
    const {k}=m;
    m.y=zem(k.x,k.z)+(k.oko??(k.zaber>6?2.25:1.65));
    velkyUhel(m,kamery);
  }
  const blizke=[];
  for(let i=0;i<kamery.length;i++)for(let j=0;j<i;j++) {
    const a=kamery[i],b=kamery[j];
    if(!a.opora&&!b.opora&&!a.smer&&!b.smer)continue;
    if(a.k.udaje?.id && a.k.udaje.id===b.k.udaje?.id)continue;
    const od=Math.hypot(a.k.x-b.k.x,a.k.z-b.k.z);
    if(od<3.6 || od>25 || (a.k.zaber>6)!==(b.k.zaber>6))continue;
    blizke.push({a,b,od});
  }
  for(const {a,b} of blizke.sort((a,b)=>a.od-b.od).slice(0,data?.podrobneFoto?36:12)) {
    const body=pary(a,b);
    if(body.length<3)continue;
    porovnej(a,b,body);
    porovnej(b,a,body.map(([x,y])=>[y,x]));
  }
  for(const m of kamery){
    zvol(m);
    const q=m.k.kalibrace;
    if(!q)continue;
    info.upraveno++;
    if(q.dx||q.dz)info.poloha++;
    if(q.smer)info.smer++;
    if(q.sklon||q.otoceni)info.naklon++;
    if(q.shody)info.spolecne++;
  }
}
