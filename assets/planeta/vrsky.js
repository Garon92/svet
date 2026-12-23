// Vrstva budov nenese tvar střechy. Kupole, báň i špice proto v mapě končí
// rovně jako hrnec. Kulatý díl nahoře na chrámu ale jinou podobu skoro nemívá,
// takže ji doplníme z půdorysu, výšky a zvyklostí země. Obrys a celková výška
// zůstávají z mapy. Tvar a barva jsou odhad a hra je tak i popisuje.
import { meze, vBudove } from './prostor.js?v=569592e4';
import { plocha } from './zastavba.js?v=569592e4';
import { kostel, mrakodrap } from './ucel-map.js?v=569592e4';

const svatyne=new Set(['church','chapel','basilica','cathedral','temple','mosque','synagogue','religious',
  'shrine','monastery','mausoleum','tomb','place_of_worship','baptistery']);
const urady=new Set(['government','townhall','city_hall','courthouse','capitol','parliament','museum','library',
  'palace','theatre','university','college','monument','memorial','public','civic']);
// Bod vyhlídky nebo památky z dílu chrámu nedělá jinou stavbu.
const vedlejsiUcel=new Set(['attraction','viewpoint','information','artwork','monument','memorial','museum','gallery',
  'library','tower','bell_tower','ruins','religious']);
const posvatny=b=>svatyne.has(b.typ) || svatyne.has(b.rodicTyp) || b.subtype==='religious' || b.rodicSubtype==='religious';
const bunka=48;

function dil(b) {
  const m=meze(b.p), m2=plocha(b.p);
  let l=0;
  for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) l+=Math.hypot(b.p[i][0]-b.p[j][0],b.p[i][1]-b.p[j][1]);
  return {...m,b,m2,x:(m.x0+m.x1)/2,z:(m.z0+m.z1)/2,prumer:2*Math.sqrt(m2/Math.PI),kulatost:4*Math.PI*m2/Math.max(1,l*l)};
}

const kandidat=b=>(!b.tvar || b.odhadTvaru) && !b.kamen && !b.zricenina && !b.greenhouse && !b.diry?.length && b.p.length>=6 && b.p.length<=72 &&
  (!(b.levels>0) || posvatny(b)) && b.h>5.5 && b.h-(b.spodek || 0)>1.6;

// Vzdálenost bodu od nejbližší stěny. Loď se závěru dotýká celou zdí, její
// rohy přitom mohou být daleko.
function odStrany(p,x,z) {
  let nej=Infinity;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const dx=p[i][0]-p[j][0], dz=p[i][1]-p[j][1];
    const t=Math.max(0,Math.min(1,((x-p[j][0])*dx+(z-p[j][1])*dz)/(dx*dx+dz*dz || 1)));
    nej=Math.min(nej,Math.hypot(p[j][0]+t*dx-x,p[j][1]+t*dz-z));
  }
  return nej;
}

const uvnitrOboru=(a,b,r=0)=>a.x1>=b.x0-r && a.x0<=b.x1+r && a.z1>=b.z0-r && a.z0<=b.z1+r;

// Jaká část menšího půdorysu leží i v tom druhém.
function prekryv(a,b) {
  const x0=Math.max(a.x0,b.x0), x1=Math.min(a.x1,b.x1), z0=Math.max(a.z0,b.z0), z1=Math.min(a.z1,b.z1);
  if(x1-x0<.5 || z1-z0<.5) return 0;
  let n=0;
  for(let i=0;i<81;i++) {
    const x=x0+(i%9+.5)/9*(x1-x0), z=z0+(Math.floor(i/9)+.5)/9*(z1-z0);
    if(vBudove(a.b,x,z) && vBudove(b.b,x,z)) n++;
  }
  return n/81*(x1-x0)*(z1-z0)/Math.max(1,Math.min(a.m2,b.m2));
}
const dotyk=(a,b)=>uvnitrOboru(a,b,1) &&
  (a.b.p.some(([x,z])=>odStrany(b.b.p,x,z)<1) || b.b.p.some(([x,z])=>odStrany(a.b.p,x,z)<1));

// Mapa neřekne, které díly patří k sobě. Samostatné domy ale přes sebe nestojí,
// takže co se v půdorysu překrývá, je jedna stavba. Patří k ní i díl, který se jí
// dotýká ve vzduchu, a skupina se stejnými údaji, když se jí dotýkají všechny
// její díly (nárožní věže, portály, křídla).
function soused(domy) {
  let volne, skupiny;
  const klic=b=>{ const s=String(b.id); return s.slice(0,s.lastIndexOf('/')); };
  return (jadro,smi)=>{
    if(!volne) {
      volne=domy.filter(b=>b.h>=4 && !b.kamen && !b.greenhouse && !b.vida && !(b.levels>0)).map(b=>({b,...meze(b.p)}));
      skupiny=new Map();
      for(const b of domy) { const k=klic(b); if(skupiny.has(k)) skupiny.get(k).push(b); else skupiny.set(k,[b]); }
    }
    const o=jadro.reduce((a,d)=>({x0:Math.min(a.x0,d.x0),x1:Math.max(a.x1,d.x1),z0:Math.min(a.z0,d.z0),z1:Math.max(a.z1,d.z1)}));
    const maji=new Set(jadro.map(d=>d.b)), celek=[...jadro], nove=[];
    const blizke=volne.filter(k=>!k.b.rodic && !maji.has(k.b) && smi(k.b) && uvnitrOboru(k,o,40)).map(k=>dil(k.b));
    const podle=new Map(blizke.map(k=>[k.b,k]));
    const patri=k=>{
      if(celek.some(q=>uvnitrOboru(k,q) && prekryv(k,q)>.25 || k.b.spodek>0 && dotyk(k,q))) return true;
      const s=skupiny.get(klic(k.b));
      if(!(s?.length>1) || s.length>24) return false;
      return s.every(b=>maji.has(b) || podle.has(b) && celek.some(q=>dotyk(podle.get(b),q))) ||
        s.filter(b=>maji.has(b)).length*2>=s.length && celek.some(q=>uvnitrOboru(k,q,6));
    };
    for(let kolo=0,zmena=true;zmena && kolo<4;kolo++) {
      zmena=false;
      for(const k of blizke) if(!maji.has(k.b) && patri(k)) { maji.add(k.b); celek.push(k); nove.push(k); zmena=true; }
    }
    return nove;
  };
}

// Velký chrám mívá v mapě obrys s celkovou výškou a zvlášť své díly. Je-li obrys
// vyšší než všechny, schoval by je do jediného kvádru. Snížíme ho pod střechu lodi.
function spojChramy(domy,pribuzni) {
  const chram=b=>svatyne.has(b.typ) && b.typ!=='religious', cast=b=>!b.typ || chram(b) || vedlejsiUcel.has(b.typ);
  const rody=new Map();
  for(const b of domy) if(typeof b.rodic==='string' && b.rodic.startsWith('omt/') && svatyne.has(b.rodicTyp) && !b.kamen) {
    if(!rody.has(b.rodic)) rody.set(b.rodic,[]);
    rody.get(b.rodic).push(dil(b));
  }
  const obrysy=domy.filter(b=>chram(b) && !b.rodic && !b.spodek && b.h>0 && !b.kamen && !b.vida).map(dil)
    .filter(k=>k.m2>=700).sort((a,b)=>b.b.h-a.b.h || b.m2-a.m2);
  for(const k of obrysy) {
    if(k.b.rodic) continue;
    const casti=pribuzni([k],cast);
    if(!casti.length) continue;
    const vysky=[]; let bodu=0;
    if(casti.length>1 && casti.every(d=>d.b.h<=k.b.h+.5)) for(let i=0;i<256;i++) {
      const x=k.x0+(i%16+.5)/16*(k.x1-k.x0), z=k.z0+(Math.floor(i/16)+.5)/16*(k.z1-k.z0);
      if(!vBudove(k.b,x,z)) continue;
      bodu++;
      const h=Math.max(0,...casti.filter(d=>vBudove(d.b,x,z)).map(d=>d.b.h));
      if(h>=12 && h>=.35*k.b.h) vysky.push(h);
    }
    if(bodu && vysky.length>=.3*bodu) {
      const h=vysky.sort((a,b)=>a-b)[vysky.length>>1];
      if(k.b.h-h>3) k.b.h=Math.min(.62*h,h-3);
    }
    kostel(k,[k,...casti],k.b.typ);
  }
  for(const [rodic,casti] of rody) {
    if(casti.length<2 || casti.reduce((s,d)=>s+d.m2,0)<500) continue;
    for(const d of pribuzni(casti,cast)) { d.b.rodic=rodic; d.b.rodicTyp=casti[0].b.rodicTyp; }
  }
  // Remešská katedrála má v mapě dva obrysy a jen jeden s účelem. Skupina bez
  // účelu, která se kostela většinou svých dílů dotýká, je tatáž stavba. Stejně tak
  // věže a boční lodě, které ho celý obklopují (Saint-Sulpice v Paříži). Neplatí to
  // pro mrakodrap, který vedle malého kostela vyrostl, ani pro palác s kaplí.
  const bez=new Map();
  for(const b of domy) if(typeof b.rodic==='string' && b.rodic.startsWith('omt/') && !b.rodicTyp && !b.typ && !b.kamen) {
    if(!bez.has(b.rodic)) bez.set(b.rodic,[]);
    bez.get(b.rodic).push(b);
  }
  if(!bez.size) return;
  const kostely=new Map();
  for(const b of domy) if(typeof b.rodic==='string' && b.rodic.startsWith('omt/') && svatyne.has(b.rodicTyp) && !b.kamen) {
    if(!kostely.has(b.rodic)) kostely.set(b.rodic,[]);
    kostely.get(b.rodic).push(b);
  }
  const chramove=[...kostely.values()].map(c=>c.map(dil)).filter(c=>c.reduce((s,d)=>s+d.m2,0)>=700);
  const obal=a=>({x0:Math.min(...a.map(d=>d.x0)),x1:Math.max(...a.map(d=>d.x1)),z0:Math.min(...a.map(d=>d.z0)),z1:Math.max(...a.map(d=>d.z1))});
  const obklopuje=(a,c)=>{
    const o=obal(a), k=obal(c), nejvetsi=Math.max(...c.map(d=>d.m2));
    return k.x0>o.x0-2 && k.x1<o.x1+2 && k.z0>o.z0-2 && k.z1<o.z1+2 && nejvetsi>=.15*(o.x1-o.x0)*(o.z1-o.z0);
  };
  for(const skupina of bez.values()) {
    if(skupina.length<3 || skupina.length>160) continue;
    const dily=skupina.map(dil);
    const vezak=mrakodrap(dily) ? Math.max(...dily.map(d=>d.b.h)) : 0;
    for(const c of chramove) {
      if(vezak>2.6*Math.max(...c.map(d=>d.b.h))) continue;
      const u=dily.filter(d=>c.some(q=>uvnitrOboru(d,q,1) && (prekryv(d,q)>.25 || dotyk(d,q)))).length;
      if(u*2<dily.length && !(u>3 && obklopuje(dily,c))) continue;
      for(const d of dily) { d.b.rodic=c[0].b.rodic; d.b.rodicTyp=c[0].b.rodicTyp; }
      break;
    }
  }
}

// Vršek zvonice bez dříku by visel ve vzduchu. Lávky, převisy a střechy na
// sloupech se poznají podle souseda, kterého se dotýkají, nebo podle výšky.
const visici=b=>b.spodek>=12 && b.h-b.spodek>=2 && !b.kamen && !b.typ?.includes('bridge') && b.p.length<=40;
function podlozVeze(seznam,sousedeDilu,domy) {
  let n=0;
  for(const k of seznam.sort((a,b)=>a.b.spodek-b.b.spodek)) {
    const {b,x,z}=k;
    if(k.m2<12 || k.m2>700 || k.kulatost<.55) continue;
    const body=[[x,z],...b.p.map(([u,v])=>[u*.75+x*.25,v*.75+z*.25])];
    let drzi=false;
    for(const q of sousedeDilu(k)) {
      if(q.b.h<.4*b.spodek || !uvnitrOboru(q,k,1.2)) continue;
      if((q.b.spodek || 0)<b.spodek-.5 && body.some(([u,v])=>vBudove(q.b,u,v)) ||
        b.p.some(([u,v])=>odStrany(q.b.p,u,v)<1.2) || q.b.p.some(([u,v])=>odStrany(b.p,u,v)<1.2)) { drzi=true; break; }
    }
    if(drzi) continue;
    const {spodek,tvar,vyskaStrechy,...zbytek}=b;
    const drik={...zbytek,id:b.id+'/drik',h:spodek,tvar:'flat',drik:true,typ:b.typ || 'tower'};
    domy.push(drik);
    sousedeDilu.pridej(drik);
    n++;
  }
  return n;
}

// Někdy mapa nezná patro pod dílem a kus stavby by levitoval (Vratislav, zvonice
// v Benátkách). Dosedne na to, co je pod ním, nebo na zem. Tenké střechy na
// sloupech a kabiny Londýnského oka zůstanou.
const levituje=b=>b.spodek>=3 && b.p.length<=60 && !b.kamen && b.typ!=='canopy' && !b.typ?.includes('bridge');
function dosad(seznam,sousedeDilu,domy) {
  let n=0;
  for(const k of seznam.sort((a,b)=>a.b.spodek-b.b.spodek)) {
    const {b,x,z}=k, uvnitr=[[x,z],...b.p.map(([u,v])=>[u*.75+x*.25,v*.75+z*.25])];
    let pod=0, drzi=false;
    for(const q of sousedeDilu(k)) {
      if((q.b.spodek || 0)>b.spodek+.3 || !uvnitrOboru(q,k,1.5)) continue;
      const kryje=uvnitr.some(([u,v])=>vBudove(q.b,u,v));
      if(q.b.h<b.spodek-1) { if(kryje) pod=Math.max(pod,q.b.h); continue; }
      if(kryje || b.p.some(([u,v])=>odStrany(q.b.p,u,v)<1.2) || q.b.p.some(([u,v])=>odStrany(b.p,u,v)<1.2)) { drzi=true; break; }
    }
    if(drzi || b.spodek-pod<1.5) continue;
    // Pod nízkou nebo rozlehlou střechou bez ničeho pod ní bývají jen sloupy.
    // Poslední patro dlouhého bytového domu je úzké, i když má velkou plochu.
    if(!pod && (b.spodek<6.5 || k.m2>900 && Math.sqrt(k.m2*k.kulatost/Math.PI)>22)) continue;
    if(b.h-b.spodek>=2.6 && k.m2>=40) {
      if(pod) b.spodek=pod; else delete b.spodek;
    } else if(pod && k.m2<=400 && b.spodek-pod<=10 && b.spodek>=2*k.prumer) {
      const {tvar,vyskaStrechy,...zbytek}=b, vlozka={...zbytek,id:b.id+'/drik',spodek:pod,h:b.spodek,tvar:'flat'};
      domy.push(vlozka);
      sousedeDilu.pridej(vlozka);
    } else continue;
    n++;
  }
  return n;
}

// Pozlacený kulatý vršek je báň, i když mapa u věže účel neuvádí (Kyjev).
const zlaty=v=>{
  const r=v>>16&255, g=v>>8&255, m=v&255;
  return v!=null && r>170 && g>.66*r && g<.92*r && m<.36*r;
};
const zlaceny=b=>zlaty(b.omitka) || zlaty(b.barvaStrechy);

const gotika=new Set(['zapad','sever']);

// Co je pod kulatým dílem, nad ním a hned vedle něj.
function okoli(k,sousede,hotovo) {
  const {b,x,z,prumer:D}=k, r={pata:b.spodek || 0,vedle:0,bubny:[],telo:[],dvojnik:[]};
  // Lucerna v mapě často začíná kousek pod vrcholem báně, ve které sedí.
  const vrchol=b.h-Math.max(3,.2*(b.h-(b.spodek || 0)));
  for(const q of sousede) {
    const c=q.b, uvnitr=vBudove(c,x,z), nizsi=c.h<b.h-.7;
    // Tělo doplněné z obrysu může mít výšku neznámou, patu kupole z něj nepoznáme.
    if(c.telo && c.h===5) continue;
    if(uvnitr && !nizsi && q.m2>1.3*k.m2 && !(c.spodek>=b.h-3)) return;
    if(uvnitr && c.h>b.h+.9) {
      // Úzký vyšší díl je lucerna. Širší znamená, že pokračuje sama stavba.
      if(q.m2>(c.spodek>=vrchol ? .3 : .14)*k.m2) return;
      r.lucerna=true;
    } else if(uvnitr && !nizsi) {
      if(Math.abs(q.m2/k.m2-1)<.08 && hotovo.has(c)) return;
    } else if(uvnitr) {
      // Co je celé schované uvnitř dílu, není jeho podstavec (prstence špice v Kolíně).
      if(q.m2<.95*k.m2 && q.x0>k.x0-1.5 && q.x1<k.x1+1.5 && q.z0>k.z0-1.5 && q.z1<k.z1+1.5) continue;
      // Stejně široký válec, který končí těsně pod vrcholem, je táž báň podruhé
      // (drážďanská Frauenkirche). Spustíme ho k její patě.
      if(b.spodek>0 && !c.tvar && c.h>b.h-.2*D && q.m2<1.3*k.m2 && q.kulatost>.93 && Math.hypot(q.x-x,q.z-z)<.1*D) { r.dvojnik.push(q); continue; }
      r.pata=Math.max(r.pata,c.h);
      if(q.kulatost>.93 && q.m2>.5*k.m2 && Math.hypot(q.x-x,q.z-z)<.14*D) r.bubny.push(q);
      else if(!c.rodic) r.telo.push(q);
    } else if(q.m2>=.08*k.m2 && (b.rodic && c.rodic===b.rodic || posvatny(c)) && odStrany(c.p,x,z)<.56*D) {
      if(nizsi) r.vedle=Math.max(r.vedle,c.h);
      else if(q.kulatost<.85 && q.m2>.8*k.m2) r.lod=true;
    }
  }
  return r;
}

// Barokní kostel bývá v mapě jediný členitý díl a nad jeho středem lucerna.
// Taková lucerna stojí na kupoli. Nakreslíme ji jako elipsu uvnitř půdorysu.
const jeLod=b=>posvatny(b) && !b.tvar && !b.spodek && !b.diry?.length && b.h>=24 && b.p.length>=12 && b.p.length<=144;
function kupoleNadLodi(lode,sousedeDilu,nove,pocty,stat) {
  for(const k of lode) {
    const {b}=k, {u,v,a,c,x,z}=osy(b.p);
    if(a>1.5*c) continue;
    let lucerna=false, vyssi=false;
    for(const q of sousedeDilu(k)) {
      const stred=Math.hypot(q.x-x,q.z-z);
      if(q.b.h>b.h+.9 && stred<.5*c && q.m2>.1*k.m2) vyssi=true;
      if(q.m2>=3 && q.m2<=.08*k.m2 && q.kulatost>.88 && stred<.1*a && q.b.h>1.08*b.h && q.b.h<1.5*b.h) lucerna=true;
    }
    if(!lucerna || vyssi) continue;
    const ra=.4*a, rc=.4*c, D=2*Math.sqrt(ra*rc), ban=.68*D, spodek=b.h-ban-.2*D;
    if(!(spodek>.4*b.h)) continue;
    const p=Array.from({length:24},(_,i)=>{
      const s=Math.cos(i/12*Math.PI)*ra, t=Math.sin(i/12*Math.PI)*rc;
      return [x+s*u-t*v,z+s*v+t*u];
    });
    const kupole={...b,id:b.id+'/kupole',p,spodek,tvar:'dome',vyskaStrechy:ban,tambur:true,vrsek:'kupole',odvozeno:true};
    b.h=spodek+.5;
    nove.push(kupole);
    podoba(kupole,D,stat);
    pocty.kupole++;
  }
}

// Nejtěsnější obdélník kolem půdorysu: směr delší strany, obě délky a střed.
function osy(p) {
  let nej=Infinity, r;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const l=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);
    if(l<1) continue;
    const u=(p[i][0]-p[j][0])/l, v=(p[i][1]-p[j][1])/l;
    let a0=Infinity,a1=-Infinity,c0=Infinity,c1=-Infinity;
    for(const [x,z] of p) {
      const a=x*u+z*v, c=z*u-x*v;
      a0=Math.min(a0,a); a1=Math.max(a1,a); c0=Math.min(c0,c); c1=Math.max(c1,c);
    }
    const s=(a1-a0)*(c1-c0);
    if(s>=nej) continue;
    nej=s;
    const a=(a0+a1)/2, c=(c0+c1)/2, x=a*u-c*v, z=a*v+c*u;
    r=a1-a0>=c1-c0 ? {u,v,a:a1-a0,c:c1-c0,x,z} : {u:-v,v:u,a:c1-c0,c:a1-a0,x,z};
  }
  return r;
}

export function doplnVrsky(domy,profil,meta) {
  if(!meta) return;
  const pribuzni=soused(domy);
  spojChramy(domy,pribuzni);
  const kulate=[], visi=[], lode=[], vzduchem=[];
  for(const b of domy) {
    const kulaty=kandidat(b), vzduch=visici(b), lod=jeLod(b);
    const volny=levituje(b);
    if(!kulaty && !vzduch && !lod && !volny) continue;
    const k=dil(b);
    if(volny) vzduchem.push(k);
    // Lucerna nahoře bývá zakreslená nepřesně, stačí jí dvanáct rohů dokola.
    if(kulaty && k.kulatost>=(b.spodek>0 && (b.p.length>=10 || zlaceny(b)) ? .87 : .9) && k.prumer>=2.6 && k.prumer<=76) kulate.push(k);
    if(vzduch) visi.push(k);
    if(lod && k.m2>=250 && k.m2<=1800 && k.kulatost>=.5 && k.kulatost<.9) lode.push(k);
  }
  if(!kulate.length && !visi.length && !lode.length && !vzduchem.length) return;
  const bunky=new Map(), projdi=(o,fn)=>{
    for(let i=Math.floor((o.x0-2)/bunka);i<=Math.floor((o.x1+2)/bunka);i++)
      for(let j=Math.floor((o.z0-2)/bunka);j<=Math.floor((o.z1+2)/bunka);j++) fn(i*4096+j);
  };
  // Stačí sousedé kulatých dílů, celé město měřit nemusíme.
  for(const k of [...kulate,...visi,...lode,...vzduchem]) projdi(k,i=>bunky.set(i,[]));
  const pridej=b=>{
    if(!(b.h>0) || b.kamen) return;
    let o;
    projdi(meze(b.p),i=>bunky.get(i)?.push(o??=dil(b)));
  };
  for(const b of domy) pridej(b);
  const sousedeDilu=k=>{
    const s=new Set();
    projdi(k,i=>{ for(const q of bunky.get(i)) if(q.b!==k.b) s.add(q); });
    return s;
  };
  sousedeDilu.pridej=pridej;
  const vrchol=new Map();
  for(const b of domy) if(b.rodic && b.h>(vrchol.get(b.rodic) || 0)) vrchol.set(b.rodic,b.h);
  const nove=[], pryc=new Set(), hotovo=new Set(), pocty={kupole:0,spice:0,driky:podlozVeze(visi,sousedeDilu,domy)};
  const dosedlo=dosad(vzduchem,sousedeDilu,domy);
  if(dosedlo) pocty.dosedlo=dosedlo;
  kupoleNadLodi(lode,sousedeDilu,nove,pocty,profil.stat);
  // Ani čtverhranná zvonice u nás nekončí rovně.
  if(profil.region==='stred') for(const k of visi) {
    const {b,x,z}=k, T=b.h-b.spodek;
    if(b.rodicTyp!=='tower' || b.typ || b.tvar || k.m2>260 || k.kulatost<.7 || T<8) continue;
    if([...sousedeDilu(k)].some(q=>q.b.h>b.h+.5 && vBudove(q.b,x,z))) continue;
    b.tvar='pyramidal';
    b.vyskaStrechy=Math.min(.42*T,1.1*k.prumer);
    b.vrsek='spice';
    pocty.spice++;
  }
  for(const k of kulate.sort((a,b)=>b.b.h-a.b.h || b.m2-a.m2)) {
    const {b,prumer:D}=k, o=okoli(k,sousedeDilu(k),hotovo);
    if(!o) continue;
    const pata=b.spodek ? o.pata : Math.max(o.pata,o.vedle), T=b.h-pata;
    const stihly=T>=1.55*D, svate=posvatny(b);
    // Kapitol je v mapě složený z kotoučů, které se směrem nahoru zužují.
    const kotouce=b.spodek>0 && o.bubny.filter(q=>q.m2>.8*k.m2).length>=2 && o.bubny.some(q=>q.m2>1.3*k.m2);
    const urad=o.pata>0 && D>=5 && k.kulatost>.93 && T>=.2*D && !stihly && b.h<120 &&
      (kotouce || urady.has(b.typ) || urady.has(b.rodicTyp));
    // Osmiboká jehla na věži bez známého účelu, když je kostel v mapě po kusech.
    const jehla=stihly && b.spodek>0 && b.h>24 && D<9 && k.kulatost>.92 && b.p.length<=18 && !b.typ;
    // Kulatá věž hradu nebo zámku mívá ve střední Evropě kuželovou střechu.
    if(profil.region==='stred' && !svate && !b.spodek && !o.lucerna && k.kulatost>.93 && D>6 && D<17 && b.h>=22 && b.h>2.6*D &&
      (!b.typ || vedlejsiUcel.has(b.typ))) {
      b.tvar='pyramidal';
      b.vyskaStrechy=Math.min(.24*b.h,1.1*D);
      b.vrsek='spice';
      pocty.spice++;
      hotovo.add(b);
      continue;
    }
    const zlata=b.spodek>0 && D>3 && D<30 && zlaceny(b);
    if(!(svate && pata>0) && !urad && !jehla && !zlata) continue;
    if(stihly && (D<13 || b.spodek && T>=3.2*D)) {
      b.tvar='pyramidal';
      // Sanktusník nad křížením lodí je v mapě sloup od země až po hrot
      // (pařížská Notre-Dame). Tak štíhlá je jen jehla, minaret sem nepatří.
      const sanktusnik=!b.spodek && o.pata>0 && T>=6*D && b.p.length<=10 && b.typ!=='mosque' && b.rodicTyp!=='mosque' &&
        (gotika.has(profil.region) || profil.region==='stred');
      b.vyskaStrechy=b.spodek ? .87*T : sanktusnik ? .58*T : Math.min(2.6*D,.31*b.h);
      b.vrsek='spice';
      pocty.spice++;
      // Šikmá žebra prolamované špice zná mapa jen jako svislé desky.
      if(b.spodek) for(const q of sousedeDilu(k)) if(q.kulatost<.35 && q.m2<.14*k.m2 && q.b.spodek>=b.spodek-3 &&
        q.b.h>pata+.3*T && q.x0>k.x0-1.5 && q.x1<k.x1+1.5 && q.z0>k.z0-1.5 && q.z1<k.z1+1.5) pryc.add(q.b);
    } else if(stihly && (k.kulatost<.97 || o.lod)) continue;
    else if((gotika.has(profil.region) || profil.region==='stred') && !o.lucerna && !b.spodek && b.p.length<=10 && b.h<.45*vrchol.get(b.rodic)) {
      // Nízká šestiboká kaple u závěru katedrály, ne kupole.
      b.tvar='pyramidal';
      b.vyskaStrechy=Math.min(.5*D,.35*b.h);
    } else if(gotika.has(profil.region) && b.spodek>0 && !o.lucerna && b.p.length<=8 && D>8 && T<.5*D) {
      // Osmiboká stříška na věži pařížské Notre-Dame.
      b.tvar='pyramidal';
      b.vyskaStrechy=T;
    } else if(o.lod && b.p.length<=12) {
      // Závěr lodi má stanovou střechu, kupole na něj nepatří.
      if(!b.spodek) continue;
      b.tvar='pyramidal';
      b.vyskaStrechy=Math.min(T,.6*D);
    } else {
      // Výška báně bývá k jejímu průměru v poměru 0,5 až 0,75.
      const ban=.68*D;
      b.vrsek='kupole';
      if(T<.3*D && D>9) b.vyskaStrechy=Math.min(b.h-(b.spodek || 0),.34*D);
      else if(!o.lucerna && D>=9 && T>=ban+.3*D) { b.vyskaStrechy=Math.min(.94*T,1.04*D); b.vrsek='lucerna'; }
      else b.vyskaStrechy=Math.min(T,zlata ? 1.2*D : ban);
      b.tvar='dome';
      b.tambur=true;
      // Osmiboká loď pod kupolí není tambur, dostane vlastní střechu (lode.js).
      for(const q of o.bubny) if(!q.b.tvar && !(svate && q.m2>1.8*k.m2)) q.b.tambur=true;
      for(const q of o.dvojnik) { q.b.h=Math.max(pata,b.h-b.vyskaStrechy); q.b.tambur=true; }
      if(!svate && !zlata) {
        // Křídla a schodiště patří ke stejné stavbě a mají i stejný kámen.
        const druh=urady.has(b.typ) ? b.typ : 'government', kamen=svetlyKamen(b,profil.stat);
        const jadro=[k,...o.bubny,...o.telo];
        for(const {b:c} of [...jadro,...pribuzni(jadro,c=>!c.typ || urady.has(c.typ))]) {
          c.rodic??='omt/'+b.id;
          c.rodicTyp??=druh;
          c.omitka??=kamen;
        }
      }
      pocty.kupole++;
      // Mapa často zakreslí báň až od země. Zeď pod úrovní sousedních střech
      // oddělíme, ať okna pod kupolí nesahají přes celou loď.
      if(!b.spodek && pata>=8 && b.h-pata-b.vyskaStrechy>2) {
        const {vrsek,tambur,vyskaStrechy,...zbytek}=b;
        nove.push({...zbytek,id:b.id+'/pod',h:pata,tvar:'flat'});
        b.spodek=pata;
      }
      if(zlata && zlaty(b.omitka)) b.barvaStrechy??=b.omitka;
      podoba(b,D,profil.stat,b.naTele ? T : Infinity);
    }
    hotovo.add(b);
  }
  if(pryc.size) {
    const zbyle=domy.filter(b=>!pryc.has(b));
    domy.length=0;
    for(const b of zbyle) domy.push(b);
  }
  domy.push(...nove);
  if(pocty.kupole || pocty.spice || pocty.driky || pocty.dosedlo) meta.vrsky=pocty;
}

const cibule=new Set(['RUS','UKR','BLR','MDA']), kuzele=new Set(['GEO','ARM']);
const mughal=new Set(['IND','PAK','BGD']), persie=new Set(['IRN','UZB','TKM','AFG','TJK','AZE','KAZ','KGZ']);
const malajsie=new Set(['MYS','IDN','BRN','SGP']), osmane=new Set(['TUR','BIH','ALB','MKD','BGR','SRB','XKX','CYP']);
const palena=new Set(['ITA','ESP','PRT','GRC','CYP','MLT','PHL','MEX','GTM','SLV','HND','NIC','CRI','PAN','CUB','DOM',
  'COL','ECU','PER','BOL','CHL','ARG','PRY','URY','VEN','BRA']);
const zaliv=new Set(['ARE','SAU','QAT','KWT','BHR','OMN','EGY']);
const olovo=0x8b9498, med=0x608777, zlato=0xd9a93a;

const svetlyKamen=(b,stat)=>stat==='USA' ? 0xe9e6de :
  [0xe3d8c0,0xd8ccb4,0xddd5c5,0xcfc4ae][Math.abs(Math.floor(b.p[0][0]*7.3+b.p[0][1]*3.1))%4];

// Tvar a barva podle země a víry. Barva z mapy má přednost, u velké báně pak
// i skutečný odstín ze snímku, malou by družice nerozlišila.
function podoba(b,D,stat,volno=Infinity) {
  const typ=svatyne.has(b.typ) ? b.typ : svatyne.has(b.rodicTyp) ? b.rodicTyp : b.subtype==='religious' ? 'religious' : '';
  const mesita=typ==='mosque' || typ==='mausoleum' || typ==='tomb';
  // Na doplněném těle báň nezačíná pod jeho střechou.
  const mez=Math.min(b.h-(b.spodek || 0),Math.max(volno,.5*D));
  const vyber=a=>a[Math.abs(Math.floor(b.p[0][0]*7.3+b.p[0][1]*3.1))%a.length];
  const zvedni=v=>{ b.vrsek='cibule'; b.vyskaStrechy=Math.min(mez,Math.max(b.vyskaStrechy,v*D)); };
  let barva=vyber([med,olovo,0x666e74]);
  if(mesita) {
    // Jednu lucernu nad celou mešitou nahradí prostá báň.
    if(b.vrsek==='lucerna') { b.vrsek='kupole'; b.vyskaStrechy=.62*D; }
    barva=zaliv.has(stat) ? 0xf0ece1 : 0xe2d8c3;
    if(osmane.has(stat)) { barva=olovo; b.vyskaStrechy=Math.min(b.vyskaStrechy,.5*D); }
    else if(D<34 && mughal.has(stat)) { barva=0xe6dfd0; zvedni(.86); }
    else if(D<34 && persie.has(stat)) { barva=0x3f9ea6; zvedni(.86); }
    else if(D<34 && malajsie.has(stat)) { barva=vyber([zlato,0x3f7f9c,0xe9e5d9]); zvedni(.86); }
  } else if(typ==='temple' || typ==='shrine') barva=0xe2d8c3;
  else if(typ && kuzele.has(stat)) {
    b.tvar='pyramidal'; b.vrsek='spice'; barva=0xb39a80;
    b.vyskaStrechy=Math.min(mez,Math.max(b.vyskaStrechy,.78*D));
  } else if(typ && cibule.has(stat)) {
    barva=zlato;
    if(D<13) { barva=vyber([zlato,0x3d7a5a,0x35598c]); zvedni(1.12); }
  } else if(typ && palena.has(stat)) barva=vyber([0xb06f4c,olovo,0xbb8a5c]);
  else if(stat==='USA') barva=0xe7e3d9;
  if(b.barvaStrechy==null) {
    if(D<18) b.barvaStrechy=barva;
    else b.barvaBane=barva;
  }
}

// Kupole z plochých dílků by vypadala jako broušený kámen. Sousední dílky
// proto dostanou společnou normálu, ostré hrany říms a lucerny zůstanou.
export function uhladOblouky(pozice,normaly,useky) {
  for(const [od,konec] of useky) {
    const mista=new Map(), puvodni=normaly.slice(3*od,3*konec);
    for(let i=od;i<konec;i++) {
      const id=Math.round(pozice[3*i]*50)+'/'+Math.round(pozice[3*i+1]*50)+'/'+Math.round(pozice[3*i+2]*50);
      if(!mista.has(id)) mista.set(id,[]);
      mista.get(id).push(3*(i-od));
    }
    for(const body of mista.values()) for(const i of body) {
      const [a,b,c]=[puvodni[i],puvodni[i+1],puvodni[i+2]];
      let x=0,y=0,z=0;
      for(const j of body) {
        const [u,v,w]=[puvodni[j],puvodni[j+1],puvodni[j+2]];
        if(a*u+b*v+c*w>.8) { x+=u; y+=v; z+=w; }
      }
      const l=Math.hypot(x,y,z) || 1;
      normaly[3*od+i]=x/l; normaly[3*od+i+1]=y/l; normaly[3*od+i+2]=z/l;
    }
  }
}
