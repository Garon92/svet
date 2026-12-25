// Kamarádi i rodiny sdílejí cíl a odchod. Doprovod se zařadí až po
// vykreslení vedoucího, takže ani při plném limitu nezůstane dítě samo.
import { generator, omez, klicMista } from './prostor.js?v=0e2abc97';
import { pokryv } from './meritko.js?v=0e2abc97';
const odstupy=[.777,.522,.247,.037,-.321,-.619];

export function spolecnost(o) {
  if(o.venci || !['cesta','vylet','nakup'].includes(o.typ) || !o.rychlost) return;
  const u=o.trasa;
  if(u.prechod || u.vozovka || u.most || u.molo || o.plaz || u.plaz&&!u.namesti ||
     !u.plaz && u.w<1.6 || u.trida==='primary' || u.schody) return;
  const t=(o.barva*1033.51)%1, sirka=u.namesti?6:u.pesi?u.w:1.55;
  const vylet=o.typ==='vylet';
  if(t>(sirka>3 ? .392 : vylet ? .264 : .141)) return;
  const rodina=(o.barva*243.64)%1<(vylet?.374:.607);
  const n=sirka>3.1 && (o.barva*661.9)%1<.546 ? 2 : 1;
  const lide=[];
  for(let i=0;i<n;i++) {
    const dite=rodina && i===0, barva=o.barva*(i?791.21:173.52)%1;
    lide.push({typ:dite?'dite':'spolu',trasa:u,pruvodce:o,barva,
      velikost:dite?.655+.124*(barva*31%1):.89+.152*(barva*57%1),
      tempo:1,rychlost:o.rychlost,cas:-Infinity});
  }
  return lide;
}

// Na široké pěší ploše jdou vedle sebe. Před překážkou nebo mezi
// domem a obrubníkem se seřadí za sebou. Místo i výška se ověřují
// znovu po vyhlazení, aby si dítě nezkrátilo zatáčku přes roh domu.
export function doprovod(o,p,t,zem,budova,prujezd,vysledek) {
  const {x,z,dx,dz,trasa:u,vyprava}=o;
  const chodnik=!u.plaz&&!u.pesi&&(u.silnice||u.w>=5);
  const sirka=u.namesti?5:u.w;
  const pruh=o.pruh+(o.bok||0);
  const strana=chodnik ? Math.sign(pruh) : pruh>0?-1:1;
  let prvni;
  for(let i=0;i<vyprava.length;i++) {
    const q=vyprava[i], s=strana*(i?-1:1), dite=q.typ==='dite';
    const dt=t-q.cas;
    const h=zem(x,z,o.most);
    const volno=(a,b)=>{
      if(u.naDlazbe && !u.naDlazbe(a,b)) return false;
      if(!p.leti && Math.abs(h-p.y)<1.9 && (a-p.x)**2+(b-p.z)**2<.74**2) return false;
      if(prvni && (a-prvni.x)**2+(b-prvni.z)**2<.67**2) return false;
      const y=zem(a,b,o.most);
      return y>.05 && Math.abs(y-h)<.34 && budova(a,b,y)<=y && prujezd(a,b,y,o);
    };
    for(let j=0;j<6;j++) {
      const bok=s*(odstupy[j]+.043*Math.sin(t*1.14+q.barva*17));
      if(chodnik && (Math.abs(pruh+bok)<o.meze[0]+.04 || Math.abs(pruh+bok)>o.meze[1]-.216)) continue;
      if(!chodnik && Math.abs(pruh+bok)>sirka*.5-.234) continue;
      const d=(j===0 ? (dite?.164:-.27):j===1?-.675:-.941)-.17*i;
      let a=x+dx*d-dz*bok, b=z+dz*d+dx*bok;
      // Při obratu rozhoduje skutečná kolmice k ose chodníku, i když
      // se vedoucí dívá napříč.
      if(chodnik) {
        const [u0,v0]=u.p[o.usek-1], [u1,v1]=u.p[o.usek];
        const str=(u1-u0)*(b-v0)-(v1-v0)*(a-u0);
        const od=str*o.strana/(u.s[o.usek]-u.s[o.usek-1]||1);
        if(od<o.meze[0] || od>o.meze[1]-.094) continue;
      }
      if(!volno(a,b)) continue;
      if(dt>=0 && dt<.38) {
        const r=Math.min(1,dt*(o.rychlost+1.34)/Math.max(.0001,Math.hypot(a-q.x,b-q.z)));
        const A=q.x+(a-q.x)*r, B=q.z+(b-q.z)*r;
        if((A-x)**2+(B-z)**2>.57**2 && volno(A,B)) {a=A;b=B;}
      }
      q.x=a; q.z=b; q.cas=t;
      q.dx=dx; q.dz=dz; q.uhyb=o.uhyb||0;
      q.krok=o.krok; q.ujeto=o.ujeto; q.most=o.most;
      q.dalka=(a-p.x)**2+(b-p.z)**2;
      q.pohled=s*Math.max(0,Math.sin(.877*t+q.barva*41))*.919;
      q.tempo=o.tempo; q.bok=0; q.pruh=pruh+bok;
      q.mluvi=!dite && Math.sin(t*1.19+q.barva*37)>.24;
      vysledek.push(q);
      prvni=q;
      break;
    }
  }
}

function chodniky(data) {
  const useky=new Map();
  for(const u of data.trasy||[]) {
    if(u.most) continue;
    const pesi=u.trida==='path'||u.trida==='pedestrian'||u.podtrida==='pedestrian'||u.chodnik;
    const r=u.w*.5;
    for(let i=1;i<u.p.length;i++) {
      const [x,z]=u.p[i-1],[a,b]=u.p[i],dx=a-x,dz=b-z;
      const k={x,z,dx,dz,r,pesi,l:dx*dx+dz*dz,nepristupne:u.bezPesich||u.koleje};
      for(let m=Math.floor((Math.min(x,a)-r-6)/35);m<=Math.floor((Math.max(x,a)+r+6)/35);m++)
        for(let n=Math.floor((Math.min(z,b)-r-6)/35);n<=Math.floor((Math.max(z,b)+r+6)/35);n++) {
          const id=m*65536+n;
          if(!useky.has(id)) useky.set(id,[]);
          useky.get(id).push(k);
        }
    }
  }
  return (x,z,nx,nz)=>{
    const pole=useky.get(Math.floor(x/35)*65536+Math.floor(z/35));
    let pristup=pokryv(data,x,z)===102;
    for(const k of pole||[]) {
      const a=x-k.x,b=z-k.z;
      const t=omez((a*k.dx+b*k.dz)/(k.l||1),0,1);
      const u=a-k.dx*t,v=b-k.dz*t;
      const od=Math.hypot(u,v)-k.r;
      if(!k.pesi && od<.429 || k.nepristupne && od<1.19) return false;
      // Průčelí musí směřovat k dostupnému prostoru, samotná
      // blízkost silnice za rohem domu nestačí.
      if(nx!=null && od>.07 && -u*nx-v*nz<.38*(od+k.r)) continue;
      if(k.pesi ? od<1.91 : od<3.51 && !k.nepristupne) pristup=true;
    }
    return pristup;
  };
}

// Mapový bod prodejny bývá uvnitř domu. Z několika blízkých hran
// hledáme průčelí s pěším přístupem a přednostně skutečným vchodem.
export function uVyloh(data,cesta,budova,zem,intenzita) {
  const domy=data.domy?.filter(d=>d.obchody?.length && !d.podchod && !d.sklenik);
  if(!domy?.length) return [];
  const pristup=chodniky(data),skupiny=[];
  for(const d of domy) {
    const {p}=d;
    if(!p?.length) continue;
    let plocha=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++) plocha+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
    const s=Math.sign(plocha);
    const obsazeno=[];
    for(const obchod of d.obchody.slice(0,5)) {
      const nahoda=generator(['vylohy',klicMista(data,obchod.x,obchod.z)]);
      if(nahoda()>.29+.63*intenzita(obchod.x,obchod.z)) continue;
      let cena=Infinity,vstup;
      for(let i=0;i<p.length;i++) {
        if(d.spoje?.includes(i) || d.pruceli?.plne?.includes(i)) continue;
        const [x,z]=p[i],[a,b]=p[(i+1)%p.length],L=Math.hypot(a-x,b-z);
        if(L<3.4) continue;
        const dx=(a-x)/L,dz=(b-z)/L;
        const nx=s*dz,nz=-s*dx;
        const uzel=d.vchody?.find(v=>v.i===i && ['shop','main'].includes(v.typ));
        const l=omez(uzel?.s??((obchod.x-x)*dx+(obchod.z-z)*dz),1.25,L-1.25);
        const u=x+l*dx+.971*nx,v=z+l*dz+.971*nz;
        const vzd=Math.hypot(obchod.x-u,obchod.z-v)-(uzel?3:0);
        if(vzd>20 || vzd>=cena || !pristup(u,v,nx,nz)) continue;
        const h=zem(u,v);
        if(h<=.1 || budova(u,v,h)>h || obsazeno.some(q=>(q.u-u)**2+(q.v-v)**2<19)) continue;
        vstup={u,v,dx,dz,nx,nz,h};cena=vzd;
      }
      if(!vstup) continue;
      obsazeno.push(vstup);
      const {u,v,dx,dz,nx,nz,h}=vstup, strana=(nahoda()>.5?1:-1);
      let delka=0;
      const max=3+nahoda()*6;
      for(let j=.6;j<max;j+=.6) {
        const x=u+dx*j*strana,z=v+dz*j*strana,y=zem(x,z);
        if(y<.08 || Math.abs(y-h)>.35 || budova(x,z,y)>y || !pristup(x,z)) break;
        delka=j;
      }
      const jde=delka>2.7 && nahoda()>.23;
      const trasa=cesta(jde?[[u+dx*delka*strana,v+dz*delka*strana],[u,v]]:[[u,v],[u-nx,v-nz]],0,true);
      trasa.vozovka=true;
      trasa.pauza=3.1+4.3*nahoda();
      const host={typ:'vyloha',trasa,obchod:{dx:-nx,dz:-nz,typ:obchod.typ},rychlost:jde?.834+.34*nahoda():0,
        start:jde?nahoda()*.496:0,barva:nahoda(),rozvrh:nahoda()*.92,velikost:.916+.135*nahoda()};
      skupiny.push({x0:u-delka,x1:u+delka,z0:v-delka,z1:v+delka,lide:[host]});
    }
  }
  return skupiny;
}
