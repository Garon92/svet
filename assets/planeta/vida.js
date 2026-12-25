// Google–Microsoft–OSM Open Buildings v2, VIDA, ODbL 1.0.
// https://data.source.coop/vida/google-microsoft-osm-open-buildings/README.md
// Pouze možné nové půdorysy. Neobsahují spolehlivou výšku ani účel stavby.
import { VectorTile, PbfReader, classifyRings, clipPolygon } from '../vendor/vektor/vektor.js';
import { archiv } from './archiv.js?v=0e2abc97';
import { meze, vBudove } from './prostor.js?v=0e2abc97';
import { plocha, vyberSektory } from './zastavba.js?v=0e2abc97';
import { slepSvy } from './svy-dlazdic.js?v=0e2abc97';

const URL='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/vida/google-microsoft-osm-open-buildings/pmtiles/goog_msft_osm.pmtiles';
const VRSTVA='goog_msft_osm_building_footprints';
const MAX=3200000;
// Google sám řadí domy podle jistoty od .65 výš. Ty méně jisté leží v zastavěné
// čtvrti skoro vždy správně, v poušti a na skále to bývají kameny.
const JISTE=.71;

function preved(buf,sektor) {
  const {layers}=new VectorTile(new PbfReader(buf)), v=layers[VRSTVA];
  if (!v || v.length>90000 || v.extent!==4096) return [];
  const domy=[];
  const pole=r=>clipPolygon(r.map(bod=>sektor.bod(bod,v.extent)),sektor.box)
    .filter(([x,z],i,p)=>x!==p[(i+1)%p.length][0] || z!==p[(i+1)%p.length][1]);
  for(let i=0;i<v.length;i++) {
    const f=v.feature(i), t=f.properties;
    if(f.type!==3 || !['google','osm','microsoft'].includes(t.bf_source)) continue;
    const nejisty=t.bf_source==='google' && !(t.confidence>=JISTE);
    for(const [cast,poly] of classifyRings(f.loadGeometry()).entries()) {
      const p=pole(poly[0]), m2=plocha(p);
      if (p.length<3 || p.length>120 || m2<10 || m2>24000) continue;
      const b={id:'vida/'+sektor.x+'/'+sektor.j+'/'+i+'/'+cast,p,vida:true};
      if(nejisty) b.nejisty=true;
      if(poly.length>1) {
        const diry=poly.slice(1).map(pole).filter(p=>p.length>2 && plocha(p)>3);
        if(diry.length) b.diry=diry;
      }
      domy.push(b);
    }
  }
  return domy;
}

export async function budovyVIDA(sektory,signal) {
  if (typeof DecompressionStream==='undefined') return [];
  const mapa=await archiv(URL,signal,MAX);
  const cile=sektory.slice(0,6), vysledky=[];
  let i=0,celkem=0;
  async function nacti() {
    while (i<cile.length && celkem<45000 && !signal.aborted) {
      const cislo=i++, sektor=cile[cislo];
      try {
        const b=await mapa.dlazdice(14,sektor.x,sektor.j);
        if (!b || signal.aborted) continue;
        const domy=preved(b,sektor);
        vysledky[cislo]=domy;
        celkem+=domy.length;
      } catch { /* Ponecháme jen dostupné sousední výřezy. */ }
    }
  }
  await Promise.all([nacti(),nacti()]);
  const domy=vysledky.flat();
  slepSvy(domy,cile.map(s=>s.box[0]),cile.map(s=>s.box[1]));
  return domy;
}

const bunka=n=>Math.floor(n/40);
const klic=(x,z)=>x+z*256;
function pridej(m,b) {
  for(let i=bunka(b.x0);i<=bunka(b.x1);i++) for(let j=bunka(b.z0);j<=bunka(b.z1);j++) {
    const k=klic(i,j);
    if (!m.has(k)) m.set(k,[]);
    m.get(k).push(b);
  }
}

const strana=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
// Dvě úzká křídla se mohou křížit mimo střed, i když žádný vrchol
// neleží uvnitř druhého obrysu. Pouhý dotek dvou sousedů je v pořádku.
function krizeni(p,q) {
  for(let i=0,k=p.length-1;i<p.length;k=i++) {
    const a=p[k], b=p[i];
    for(let j=0,l=q.length-1;j<q.length;l=j++) {
      const c=q[l], d=q[j];
      if(strana(a,b,c)*strana(a,b,d)<-.0001 && strana(c,d,a)*strana(c,d,b)<-.0001) return true;
    }
  }
  return false;
}

function zabira(d,b) {
  if(d.x0>=b.x1-.12 || d.x1<=b.x0+.12 || d.z0>=b.z1-.12 || d.z1<=b.z0+.12) return false;
  // Šikmé domy mívají překrývající se obálky, ač se nedotýkají.
  return vBudove(d.b,b.x,b.z) || vBudove(b.b,d.x,d.z) ||
    b.b.p.some(([x,z])=>vBudove(d.b,x,z)) || d.b.p.some(([x,z])=>vBudove(b.b,x,z)) || krizeni(b.b.p,d.b.p);
}
// Obálka a bod, který leží uvnitř domu i tehdy, když má dům dvůr nebo tvar písmene U.
function obalka(b) {
  const m=meze(b.p), {p}=b, z=(m.z0+m.z1)*.5+1e-4, xs=[];
  for(let i=0,k=p.length-1;i<p.length;k=i++) if((p[i][1]>z)!==(p[k][1]>z)) xs.push(p[i][0]+(z-p[i][1])*(p[k][0]-p[i][0])/(p[k][1]-p[i][1]));
  xs.sort((a,b)=>a-b);
  let x=(m.x0+m.x1)*.5, sirka=0;
  for(let i=0;i+1<xs.length;i+=2) if(xs[i+1]-xs[i]>sirka) { sirka=xs[i+1]-xs[i]; x=(xs[i]+xs[i+1])*.5; }
  return {...m,b,x,z};
}

// Ta část obrysu, která leží aspoň o kousek vně hrany a→b souseda s kladným smyslem oběhu.
function vne(p,[a,b],kousek=0) {
  const ven=[], u=b[0]-a[0], w=b[1]-a[1], l=Math.hypot(u,w) || 1, bok=([x,z])=>(w*(x-a[0])-u*(z-a[1]))/l-kousek;
  for(let i=0;i<p.length;i++) {
    const q=p[i], r=p[(i+1)%p.length], k=bok(q), m=bok(r);
    if(k>=0) ven.push(q);
    if(k*m<0) ven.push([q[0]+(r[0]-q[0])*k/(k-m),q[1]+(r[1]-q[1])*k/(k-m)]);
  }
  return ven.filter(([x,z],i)=>{ const q=ven[(i+1)%ven.length]; return Math.hypot(q[0]-x,q[1]-z)>.2; });
}
const kladne=p=>p.reduce((s,a,i)=>{ const b=p[(i+1)%p.length]; return s+a[0]*b[1]-b[0]*a[1]; },0)>0 ? p : p.slice().reverse();

// Automaticky rozpoznané obrysy sousedů se v těsné zástavbě o kousek překrývají, v Cali
// nebo v Dillí každý třetí. Dům se proto odřízne po té hraně souseda, která mu nechá nejvíc
// a za kterou už se domy nedotýkají. Kde taková není nebo zbude málo, jde nejspíš o tentýž
// dům podruhé. Vedle domu z mapy smí ubýt jen pár procent.
function orizni(mrizka,b) {
  const cely=plocha(b.p), mez=Math.max(10,.55*cely), hotovo=new Set();
  let o=obalka(b), p=b.p, zMapy=0;
  for(let i=bunka(o.x0);i<=bunka(o.x1);i++) for(let j=bunka(o.z0);j<=bunka(o.z1);j++) for(const d of mrizka.get(klic(i,j)) || []) {
    if(hotovo.has(d)) continue;
    hotovo.add(d);
    if(!zabira(d,o)) continue;
    if(b.diry) return;
    const q=kladne(d.b.p), rezy=[];
    for(let k=0;k<q.length;k++) {
      const hrana=[q[k],q[(k+1)%q.length]], r=vne(o.b.p,hrana,.05), m2=r.length>2 ? plocha(r) : 0;
      if(m2>=mez) rezy.push({hrana,m2,o:obalka({...b,p:r})});
    }
    const rez=rezy.sort((a,b)=>b.m2-a.m2).find(r=>!zabira(d,r.o));
    if(!rez) return;
    const pred=plocha(p);
    p=vne(p,rez.hrana);
    if(!d.b.vida) zMapy+=pred-plocha(p);
    if(zMapy>.12*cely) return;
    o=rez.o;
  }
  // Tenký proužek mezi dvěma domy už dům není.
  const nejdelsi=Math.max(...p.map(([x,z],i)=>{ const q=p[(i+1)%p.length]; return Math.hypot(q[0]-x,q[1]-z); }));
  return plocha(p)<2.2*nejdelsi ? undefined : p===b.p ? o : obalka({...b,p});
}

function silnice(cesty) {
  const m=new Map();
  for(const c of cesty || []) {
    if(c.tunel || !(c.w>=2.2) || !c.p) continue;
    const r=c.pul || Math.min(c.w*.45,12);
    for(let i=1;i<c.p.length;i++) {
      const [x,z]=c.p[i-1], [xx,zz]=c.p[i], dx=xx-x, dz=zz-z;
      const n=dx*dx+dz*dz;
      if(!n) continue;
      pridej(m,{x,z,dx,dz,n,r2:r*r,x0:Math.min(x,xx)-r,x1:Math.max(x,xx)+r,
        z0:Math.min(z,zz)-r,z1:Math.max(z,zz)+r});
    }
  }
  return (x,z)=>{
    const casti=m.get(klic(bunka(x),bunka(z)));
    if (!casti) return false;
    for(const c of casti) {
      const u=x-c.x,v=z-c.z;
      const t=Math.max(0,Math.min(1,(u*c.dx+v*c.dz)/c.n));
      if ((u-t*c.dx)**2+(v-t*c.dz)**2<c.r2) return true;
    }
    return false;
  };
}

// Betonovou dráhu ani pojezdovou cestu rozpoznávání z družice občas nerozezná od střechy haly.
function letistniDrahy(l) {
  return [...(l?.drahy || []).map(({p})=>({p,w:45,pul:22})), ...(l?.pojezdy || []).map(({p})=>({p,w:20,pul:10}))];
}

// Podíl střech je družicová mapa zástavby. Bez ní zůstanou jen jisté půdorysy.
export function doplnVIDA(data,pudorysy,podilStrech) {
  if(!pudorysy?.length || data.meta?.zaloha || data.buildings.length>=18000) return;
  const {size,step,cover,heights,buildings}=data;
  const mrizka=new Map(), navic=[], cesta=silnice([...(data.roads || []),...letistniDrahy(data.letiste)]);
  const drahy=(data.letiste?.plochy || []).filter(q=>q.druh==='runway' || q.druh==='taxiway');
  let vrcholy=0;
  for(const b of buildings) {
    pridej(mrizka,obalka(b));
    vrcholy+=b.p.length;
    for(const dira of b.diry || []) vrcholy+=dira.length;
  }
  if(vrcholy>=112000) return;
  // Ořezává se vždycky ten menší, velké haly tak zůstanou celé.
  const podleVelikosti=pudorysy.map(b=>[b,plocha(b.p)]).sort((a,b)=>b[1]-a[1]).map(([b])=>b);
  for(const b of [...podleVelikosti.filter(b=>!b.nejisty),...podilStrech ? podleVelikosti.filter(b=>b.nejisty) : []]) {
    const {x0,x1,z0,z1}=meze(b.p), x=(x0+x1)*.5, z=(z0+z1)*.5;
    if(b.nejisty) {
      if(!(podilStrech(x,z)>=.15)) continue;
      delete b.nejisty;
    }
    const i=(size**2-1)/2+Math.round(x/step)+size*Math.round(z/step);
    if(heights?.[i]<=0 || cover?.[i]===80 || cover?.[i]===70 || cover?.[i]===101 || cesta(x,z) || drahy.some(q=>vBudove(q,x,z))) continue;
    const o=orizni(mrizka,b);
    if(!o) continue;
    pridej(mrizka,o);
    navic.push(o.b);
  }
  if(!navic.length) return;
  const info=vyberSektory(navic,18000-buildings.length,112000-vrcholy);
  if(info.vynechano) data.meta.limited=true;
  if(navic.length) {
    data.meta.vida=navic.length;
    data.buildings=buildings.concat(navic);
  }
}
