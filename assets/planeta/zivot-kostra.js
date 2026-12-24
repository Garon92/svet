// Kostra skutečných postav: zachycený pohyb, opora nohou na nerovném povrchu a ruce
// zaměstnané předmětem. Samé výpočty bez kreslení. Postava hledí k zápornému Z,
// vpravo má kladné X a na zemi stojí ve výšce nula. Otočení jsou kvaterniony (x,y,z,w).
import { rozdily } from './zivot-balik.js?v=c98750fb';

// 0 pánev, 1–3 páteř, 4 krk, 5 hlava, 6–9 levá a 10–13 pravá paže od klíční kosti po
// zápěstí, 14–17 levá a 18–21 pravá noha po prsty, 22–24 a 25–27 prsty a palec rukou.
export const RODIC=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20,9,22,9,13,25,13];
export const KLOUBU=RODIC.length;
const TELA=22;

// Otočení se v balíku ukládají bez čtvrté složky, ta je vždy kladná.
export function pohyby(popis,kus) {
  const ven={};
  for(const [jm,m] of Object.entries(popis)) {
    const s=rozdily(kus(m.q),m.n,TELA*3,undefined,1/32000), q=new Float32Array(m.n*TELA*4);
    for(let i=0;i<m.n*TELA;i++) {
      const x=s[3*i], y=s[3*i+1], z=s[3*i+2];
      q[4*i]=x; q[4*i+1]=y; q[4*i+2]=z;
      q[4*i+3]=Math.sqrt(Math.max(0,1-x*x-y*y-z*z));
    }
    const b=kus(m.o);
    ven[jm]={n:m.n,dvojkroku:m.dvojkroku,sekund:m.sekund,rychlost:m.rychlost,q,
      r:rozdily(kus(m.r),m.n,3,undefined,1/20000),
      opora:Float32Array.from({length:2*m.n},(_,i)=>b[(i>>1)+(i&1)*m.n]/255)};
  }
  return ven;
}

// Rozměry jedné postavy. Bříška prstů, palec a pata jsou body podrážky.
export function kostra(klouby,osy) {
  const p=Float32Array.from(klouby), od=new Float32Array(3*KLOUBU);
  for(let j=1;j<KLOUBU;j++) for(let a=0;a<3;a++) od[3*j+a]=p[3*j+a]-p[3*RODIC[j]+a];
  const delka=j=>Math.hypot(od[3*j],od[3*j+1],od[3*j+2]);
  return {p,od,osy:Float32Array.from(osy),noha:delka(15)+delka(16),stehna:[delka(15),delka(19)],holene:[delka(16),delka(20)],
    paze:[delka(8),delka(12)],predlokti:[delka(9),delka(13)],
    podrazky:[16,20].map(j=>[[j,0,.074],[j+1,0,p[3*j+5]-p[3*j+2]],[j+1,.012,p[3*j+5]-p[3*j+2]-.085]]
      .map(([k,y,z])=>[k,p[3*j]-p[3*k],y-p[3*k+1],p[3*j+2]+z-p[3*k+2]])),lety:new Map()};
}

// ---------------------------------------------------------------------------
// Jedna rozpracovaná póza. Postavy se počítají po sobě, pole tak stačí jediná.
const q=new Float32Array(4*KLOUBU), Q=new Float32Array(4*KLOUBU), P=new Float32Array(3*KLOUBU), r=new Float32Array(3);
const opora=[0,0], v=new Float32Array(3);
export const poza={q,Q,P,r,opora};

function krat(a,i,b,j,ven,k) {
  const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3],l=b[j],m=b[j+1],n=b[j+2],o=b[j+3];
  ven[k]=w*l+x*o+y*n-z*m;
  ven[k+1]=w*m-x*n+y*o+z*l;
  ven[k+2]=w*n+x*m-y*l+z*o;
  ven[k+3]=w*o-x*l-y*m-z*n;
}
function otoc(a,i,x,y,z,ven) {
  const l=a[i],m=a[i+1],n=a[i+2],w=a[i+3];
  const s=2*(m*z-n*y), t=2*(n*x-l*z), o=2*(l*y-m*x);
  ven[0]=x+w*s+m*o-n*t;
  ven[1]=y+w*t+n*s-l*o;
  ven[2]=z+w*o+l*t-m*s;
  return ven;
}
function jednotkovy(a,i) {
  const d=1/(Math.hypot(a[i],a[i+1],a[i+2],a[i+3])||1);
  a[i]*=d; a[i+1]*=d; a[i+2]*=d; a[i+3]*=d;
}

// Snímek pohybu v části cyklu 0 až 1. Vahou se přimíchá k tomu, co už v póze je,
// třeba jen u kloubů jedné paže.
export function vzorek(m,cyklus,vaha=1,prvni=0,posledni=TELA) {
  const f=(cyklus-Math.floor(cyklus))*m.n, i=Math.min(m.n-1,Math.floor(f)), j=(i+1)%m.n, t=f-i;
  const a=4*TELA*i, b=4*TELA*j, zdroj=m.q;
  for(let k=4*prvni;k<4*posledni;k+=4) {
    const s=zdroj[a+k]*zdroj[b+k]+zdroj[a+k+1]*zdroj[b+k+1]+zdroj[a+k+2]*zdroj[b+k+2]+zdroj[a+k+3]*zdroj[b+k+3]<0 ? -t : t;
    const x=zdroj[a+k]*(1-t)+zdroj[b+k]*s, y=zdroj[a+k+1]*(1-t)+zdroj[b+k+1]*s;
    const z=zdroj[a+k+2]*(1-t)+zdroj[b+k+2]*s, w=zdroj[a+k+3]*(1-t)+zdroj[b+k+3]*s;
    const c=vaha>=1 ? 0 : 1-vaha, d=vaha>=1 ? 1 : q[k]*x+q[k+1]*y+q[k+2]*z+q[k+3]*w<0 ? -vaha : vaha;
    q[k]=q[k]*c+x*d; q[k+1]=q[k+1]*c+y*d; q[k+2]=q[k+2]*c+z*d; q[k+3]=q[k+3]*c+w*d;
    jednotkovy(q,k);
  }
  if(prvni) return;
  const c=vaha>=1 ? 0 : 1-vaha, d=vaha>=1 ? 1 : vaha;
  for(let s=0;s<3;s++) r[s]=r[s]*c+(m.r[3*i+s]*(1-t)+m.r[3*j+s]*t)*d;
  for(let s=0;s<2;s++) opora[s]=opora[s]*c+(m.opora[2*i+s]*(1-t)+m.opora[2*j+s]*t)*d;
}

// Prsty nemají záznam. Ohýbají se kolem vlastní osy, nula je natažená dlaň.
export function prsty(k,strana,ohyb,palec=.35*ohyb) {
  for(let i=0;i<3;i++) {
    const j=22+3*strana+i, a=(i===2 ? palec : ohyb*(i ? 1.15 : .8))/2, s=Math.sin(a), o=3*(3*strana+i);
    q[4*j]=k.osy[o]*s; q[4*j+1]=k.osy[o+1]*s; q[4*j+2]=k.osy[o+2]*s; q[4*j+3]=Math.cos(a);
  }
}

// Z místních otočení polohy a otočení v prostoru postavy.
export function sloz(k,od=0,do_=KLOUBU) {
  for(let j=od;j<do_;j++) {
    const o=RODIC[j];
    if(o<0) {
      for(let a=0;a<4;a++) Q[a]=q[a];
      for(let a=0;a<3;a++) P[a]=k.p[a]+r[a]*k.noha;
      continue;
    }
    krat(Q,4*o,q,4*j,Q,4*j);
    otoc(Q,4*o,k.od[3*j],k.od[3*j+1],k.od[3*j+2],v);
    for(let a=0;a<3;a++) P[3*j+a]=P[3*o+a]+v[a];
  }
}

// Nejnižší bod podrážky dané nohy.
function podrazka(k,i) {
  let y=9;
  for(const [j,a,b,c] of k.podrazky[i]) y=Math.min(y,P[3*j+1]+otoc(Q,4*j,a,b,c,v)[1]);
  return y;
}

// Nejkratší otočení mezi dvěma směry se přidá před dosavadní otočení kloubu.
const oblouk=new Float32Array(4);
function natoc(j,ax,ay,az,bx,by,bz) {
  const m=Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz);
  if(m<1e-9) return;
  oblouk[0]=ay*bz-az*by; oblouk[1]=az*bx-ax*bz; oblouk[2]=ax*by-ay*bx;
  oblouk[3]=m+ax*bx+ay*by+az*bz;
  jednotkovy(oblouk,0);
  krat(oblouk,0,Q,4*j,Q,4*j);
}

// Noha dosáhne kotníkem na zadané místo, koleno zůstane na své straně.
function doslapni(k,i,x,y,z) {
  const a=3*(14+4*i), b=a+3, c=a+6, l=k.stehna[i], h=k.holene[i];
  const ax=P[a],ay=P[a+1],az=P[a+2], bx=P[b]-ax,by=P[b+1]-ay,bz=P[b+2]-az;
  const cx=P[c]-P[b],cy=P[c+1]-P[b+1],cz=P[c+2]-P[b+2];
  let dx=x-ax,dy=y-ay,dz=z-az, d=Math.hypot(dx,dy,dz)||1e-6;
  dx/=d; dy/=d; dz/=d;
  d=Math.min(d,(l+h)*.9992);
  // Kam se koleno vychyluje od spojnice kyčle s kotníkem. I napjatá noha se ohne dopředu.
  const ox=P[c]-ax,oy=P[c+1]-ay,oz=P[c+2]-az, m=(bx*ox+by*oy+bz*oz)/(ox*ox+oy*oy+oz*oz||1);
  let kx=bx-m*ox,ky=by-m*oy,kz=bz-m*oz-.03;
  const s=kx*dx+ky*dy+kz*dz;
  kx-=s*dx; ky-=s*dy; kz-=s*dz;
  const e=(l*l-h*h+d*d)/(2*d), f=Math.sqrt(Math.max(0,l*l-e*e))/(Math.hypot(kx,ky,kz)||1);
  const ex=dx*e+kx*f,ey=dy*e+ky*f,ez=dz*e+kz*f;
  natoc(14+4*i,bx,by,bz,ex,ey,ez);
  natoc(15+4*i,cx,cy,cz,dx*d-ex,dy*d-ey,dz*d-ez);
  P[b]=ax+ex; P[b+1]=ay+ey; P[b+2]=az+ez;
  P[c]=ax+dx*d; P[c+1]=ay+dy*d; P[c+2]=az+dz*d;
  otoc(Q,4*(16+4*i),k.od[c+3],k.od[c+4],k.od[c+5],v);
  for(let i=0;i<3;i++) P[c+3+i]=P[c+i]+v[i];
}

// Kloub se nakloní kolem příčné osy, kladný úhel dozadu. Volá se před složením pózy.
export function sklon(j,uhel) {
  oblouk[0]=Math.sin(uhel/2); oblouk[1]=oblouk[2]=0; oblouk[3]=Math.cos(uhel/2);
  krat(oblouk,0,q,4*j,q,4*j);
}

const hladce=x=>x<=0 ? 0 : x>=1 ? 1 : (3-2*x)*x*x;

// Nejnižší podrážka při běhu za celý cyklus. Mezi odrazy jsou obě nohy ve vzduchu.
function letBehu(k,m) {
  let y=9;
  for(let i=0;i<m.n;i++) {
    vzorek(m,i/m.n);
    sloz(k,0,TELA);
    y=Math.min(y,podrazka(k,0),podrazka(k,1));
  }
  return y;
}
// Počítá se v rozpracované póze, volat se proto musí dřív, než se začne skládat další.
export function pripravBeh(k,m) {
  if(!k.lety.has(m)) k.lety.set(m,letBehu(k,m));
  return k.lety.get(m);
}

// Postaví postavu na zem. Krok se zkrátí nebo protáhne podle skutečné rychlosti a při
// schodu či obrubníku každá noha drží místo, kam došlápla. Podlaha vrací výšku proti
// středu postavy, faze je v dvojkrocích od došlapu levé nohy.
const zem=[0,0], cile=new Float32Array(6);
export function postavNaZem(k,{delka=1,dvojkrok=0,faze=0,jde=0,beh=null,podlaha=null}={}) {
  const stoj=Math.min(podrazka(k,0),podrazka(k,1));
  const zaklad=beh==null ? -stoj : -(beh*jde+stoj*(1-jde));
  let y=zaklad;
  zem[0]=zem[1]=0;
  if(podlaha && jde>0) {
    const op=beh==null ? .62 : .36;
    let vaha=0, stred=0;
    for(let i=0;i<2;i++) {
      const f=faze+.5*i, c=f-Math.floor(f), z=dvojkrok*jde*(c-op/2);
      zem[i]=podlaha(z);
      if(c>op) {
        const t=(c-op)/(1-op), rozdil=podlaha(z-dvojkrok*jde)-zem[i];
        zem[i]+=rozdil*hladce(rozdil>0 ? 1.7*t : 2*t-1)+.3*Math.abs(rozdil)*Math.sin(Math.PI*t);
      }
      const w=.02+opora[i];
      vaha+=w; stred+=w*zem[i];
    }
    y+=stred/vaha;
  }
  // Kotníky v nové poloze a nejvyšší pánev, ze které na ně obě nohy dosáhnou.
  for(let i=0;i<2;i++) {
    const c=3*(16+4*i), a=3*(14+4*i), dosah=(k.stehna[i]+k.holene[i])*.9985;
    const x=cile[3*i]=P[c], z=cile[3*i+2]=P[2]+(P[c+2]-P[2])*delka, vys=cile[3*i+1]=P[c+1]+zaklad+zem[i];
    const vod=Math.hypot(x-P[a],z-P[a+2]);
    y=Math.min(y,vys+Math.sqrt(Math.max(0,dosah*dosah-vod*vod))-P[a+1]);
  }
  for(let j=0;j<KLOUBU;j++) P[3*j+1]+=y;
  for(let i=0;i<2;i++) doslapni(k,i,cile[3*i],cile[3*i+1],cile[3*i+2]);
  return y;
}

// Hlava a krk se podělí o pohled do strany a sklon.
export function pohled(k,doStrany,dolu=0) {
  for(const [j,podil] of [[4,.38],[5,.62]]) {
    const o=RODIC[j], a=-doStrany*podil/2, b=-dolu*podil/2;
    otoc(Q,4*o,k.od[3*j],k.od[3*j+1],k.od[3*j+2],v);
    krat(Q,4*o,q,4*j,Q,4*j);
    for(let s=0;s<3;s++) P[3*j+s]=P[3*o+s]+v[s];
    if(j===5) krat(Q,4*o,q,4*j,Q,4*j);
    // Sklon kolem příčné osy těla, potom otočení kolem svislice.
    oblouk[0]=Math.sin(b); oblouk[1]=oblouk[2]=0; oblouk[3]=Math.cos(b);
    krat(oblouk,0,Q,4*j,Q,4*j);
    oblouk[0]=oblouk[2]=0; oblouk[1]=Math.sin(a); oblouk[3]=Math.cos(a);
    krat(oblouk,0,Q,4*j,Q,4*j);
  }
}

// Otočení, které převede dvojici kolmých směrů v klidu na dvojici zadanou.
const M=new Float32Array(9);
function zDvojic(a,b,c,d,ven,k) {
  // a, b klidové osy; c, d cílové; třetí osu dá vektorový součin
  const e=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const f=[c[1]*d[2]-c[2]*d[1],c[2]*d[0]-c[0]*d[2],c[0]*d[1]-c[1]*d[0]];
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) M[3*i+j]=c[i]*a[j]+d[i]*b[j]+f[i]*e[j];
  const s=M[0]+M[4]+M[8];
  if(s>0) { const w=Math.sqrt(s+1)*2; ven[k+3]=w/4; ven[k]=(M[7]-M[5])/w; ven[k+1]=(M[2]-M[6])/w; ven[k+2]=(M[3]-M[1])/w; }
  else if(M[0]>M[4] && M[0]>M[8]) { const w=Math.sqrt(1+M[0]-M[4]-M[8])*2; ven[k+3]=(M[7]-M[5])/w; ven[k]=w/4; ven[k+1]=(M[1]+M[3])/w; ven[k+2]=(M[2]+M[6])/w; }
  else if(M[4]>M[8]) { const w=Math.sqrt(1+M[4]-M[0]-M[8])*2; ven[k+3]=(M[2]-M[6])/w; ven[k]=(M[1]+M[3])/w; ven[k+1]=w/4; ven[k+2]=(M[5]+M[7])/w; }
  else { const w=Math.sqrt(1+M[8]-M[0]-M[4])*2; ven[k+3]=(M[3]-M[1])/w; ven[k]=(M[2]+M[6])/w; ven[k+1]=(M[5]+M[7])/w; ven[k+2]=w/4; }
}
const norma=a=>{ const d=Math.hypot(...a)||1; return [a[0]/d,a[1]/d,a[2]/d]; };
const kolmo=(a,b)=>{ const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; return norma([a[0]-s*b[0],a[1]-s*b[1],a[2]-s*b[2]]); };
const soucin=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Ruka drží předmět: zápěstí míří na dané místo a loket k zadané straně. Zkrut otáčí
// dlaň kolem předloktí, nula je palec nahoru, záporný dlaň dolů a kladný vzhůru. Ohnutí ji
// v zápěstí zvedá hřbetem k předloktí. Pro obě ruce platí totéž zrcadlově.
const cilove=new Float32Array(12), mistni=new Float32Array(4), opacne=new Float32Array(4);
export function ruka(k,strana,cil,loket,{vaha=1,zkrut=0,ohnuti=0}={}) {
  const j=7+4*strana, a=3*j, l=k.paze[strana], h=k.predlokti[strana];
  let d=[cil[0]-P[a],cil[1]-P[a+1],cil[2]-P[a+2]];
  const n=Math.min(Math.hypot(...d),(l+h)*.998);
  d=norma(d);
  const e=(l*l-h*h+n*n)/(2*n), f=Math.sqrt(Math.max(0,l*l-e*e)), t=kolmo(loket,d);
  const horni=norma([0,1,2].map(i=>d[i]*e+t[i]*f)), dolni=norma([0,1,2].map(i=>d[i]*n-(d[i]*e+t[i]*f)));
  const cep=norma(soucin(horni,dolni));
  const osa=i=>norma([k.od[3*i],k.od[3*i+1],k.od[3*i+2]]);
  // V klidové póze s rozpaženýma rukama se loket ohýbá dopředu.
  const vpred=[0,0,-1], a0=osa(j+1), b0=osa(j+2);
  zDvojic(a0,kolmo(vpred,a0),horni,soucin(cep,horni),cilove,0);
  zDvojic(b0,kolmo(vpred,b0),dolni,soucin(cep,dolni),cilove,4);
  const otoceni=(uhel,smer,kam)=>{
    const s=Math.sin(uhel/2);
    for(let i=0;i<3;i++) oblouk[i]=smer[i]*s;
    oblouk[3]=Math.cos(uhel/2);
    krat(oblouk,0,cilove,kam,cilove,kam);
  };
  // Polovinu zkrutu nese předloktí, zbytek zápěstí.
  const pul=(strana ? .5 : -.5)*zkrut;
  otoceni(pul,dolni,4);
  for(let i=0;i<4;i++) cilove[8+i]=cilove[4+i];
  otoceni(pul,dolni,8);
  if(ohnuti) otoceni(ohnuti,otoc(cilove,8,0,0,strana ? 1 : -1,new Float32Array(3)),8);
  for(let i=0;i<3;i++) {
    const kam=4*(j+i), o=4*(i ? j+i-1 : RODIC[j]);
    const zdroj=i ? cilove : Q, z=i ? 4*(i-1) : o;
    opacne[0]=-zdroj[z]; opacne[1]=-zdroj[z+1]; opacne[2]=-zdroj[z+2]; opacne[3]=zdroj[z+3];
    krat(opacne,0,cilove,4*i,mistni,0);
    const s=q[kam]*mistni[0]+q[kam+1]*mistni[1]+q[kam+2]*mistni[2]+q[kam+3]*mistni[3]<0 ? -vaha : vaha;
    for(let m=0;m<4;m++) q[kam+m]=q[kam+m]*(1-vaha)+mistni[m]*s;
    jednotkovy(q,kam);
  }
  sloz(k,j,j+3);
  sloz(k,22+3*strana,25+3*strana);
}

// Sed na lavičce: pánev ve výšce sedáku, stehna vodorovně a chodidla na zemi.
export function posad(k,vyska,rozkrok=.12,predsun=0) {
  const y=vyska-P[3*14+1];
  for(let j=0;j<KLOUBU;j++) P[3*j+1]+=y;
  for(let i=0;i<2;i++) {
    const s=i ? 1 : -1, a=3*(14+4*i), stehno=k.stehna[i];
    // Koleno před kyčlí, holeň skoro svisle, chodidlo naplocho.
    const j=14+4*i;
    Q[4*j]=Math.sin(Math.PI/4); Q[4*j+1]=Q[4*j+2]=0; Q[4*j+3]=Math.cos(Math.PI/4);
    P[a+3]=P[a]; P[a+4]=P[a+1]; P[a+5]=P[a+2]-stehno;
    Q.fill(0,4*j+4,4*j+16); Q[4*j+7]=Q[4*j+11]=Q[4*j+15]=1;
    const kotnik=k.p[3*(16+4*i)+1];
    P[a+6]=P[a+3]; P[a+7]=P[a+4]-k.holene[i]; P[a+8]=P[a+5];
    doslapni(k,i,P[a]+s*rozkrok*.6,kotnik,P[a+2]-stehno*.97-predsun*(i ? 1 : .35));
  }
}

const bod=new Float32Array(3);
// Místo pevně spojené s kloubem, vyjádřené v klidové póze.
export function misto(k,j,x,y,z,ven=bod) {
  otoc(Q,4*j,x-k.p[3*j],y-k.p[3*j+1],z-k.p[3*j+2],ven);
  ven[0]+=P[3*j]; ven[1]+=P[3*j+1]; ven[2]+=P[3*j+2];
  return ven;
}

// Řádky matic 3 × 4 pro shader: kam se přesune bod klidové pózy.
export function zapis(k,ven,od,hlava=1) {
  for(let j=0;j<KLOUBU;j++) {
    const x=Q[4*j],y=Q[4*j+1],z=Q[4*j+2],w=Q[4*j+3], m=j===5 ? hlava : 1, o=od+12*j;
    const a=k.p[3*j],b=k.p[3*j+1],c=k.p[3*j+2];
    const m0=m*(1-2*(y*y+z*z)),m1=m*2*(x*y-z*w),m2=m*2*(x*z+y*w);
    const m3=m*2*(x*y+z*w),m4=m*(1-2*(x*x+z*z)),m5=m*2*(y*z-x*w);
    const m6=m*2*(x*z-y*w),m7=m*2*(y*z+x*w),m8=m*(1-2*(x*x+y*y));
    ven[o]=m0; ven[o+1]=m1; ven[o+2]=m2; ven[o+3]=P[3*j]-m0*a-m1*b-m2*c;
    ven[o+4]=m3; ven[o+5]=m4; ven[o+6]=m5; ven[o+7]=P[3*j+1]-m3*a-m4*b-m5*c;
    ven[o+8]=m6; ven[o+9]=m7; ven[o+10]=m8; ven[o+11]=P[3*j+2]-m6*a-m7*b-m8*c;
  }
}
