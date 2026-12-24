// Google–Microsoft–OSM Open Buildings v2, VIDA, ODbL 1.0.
// https://data.source.coop/vida/google-microsoft-osm-open-buildings/README.md
// Pouze možné nové půdorysy. Neobsahují spolehlivou výšku ani účel stavby.
import { VectorTile, PbfReader, classifyRings, clipPolygon } from '../vendor/vektor/vektor.js';
import { archiv } from './archiv.js?v=49441c89';
import { meze, vBudove } from './prostor.js?v=49441c89';
import { plocha, vyberSektory } from './zastavba.js?v=49441c89';
import { slepSvy } from './svy-dlazdic.js?v=49441c89';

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

function zabira(m,b) {
  for(let i=bunka(b.x0);i<=bunka(b.x1);i++) for(let j=bunka(b.z0);j<=bunka(b.z1);j++) {
    const okoli=m.get(klic(i,j));
    if(!okoli) continue;
    for(const d of okoli) {
      if(d.x0>=b.x1-.12 || d.x1<=b.x0+.12 || d.z0>=b.z1-.12 || d.z1<=b.z0+.12) continue;
      // Šikmé domy mívají překrývající se obálky, ač se nedotýkají.
      if(vBudove(d.b,b.x,b.z) || vBudove(b.b,d.x,d.z) ||
         b.b.p.some(([x,z])=>vBudove(d.b,x,z)) || d.b.p.some(([x,z])=>vBudove(b.b,x,z)) ||
         krizeni(b.b.p,d.b.p)) return true;
    }
  }
  return false;
}
function obalka(b) {
  const m=meze(b.p);
  return {...m,b,x:(m.x0+m.x1)*.5,z:(m.z0+m.z1)*.5};
}

function silnice(cesty) {
  const m=new Map();
  for(const c of cesty || []) {
    if(c.tunel || !(c.w>=2.2) || !c.p) continue;
    const r=Math.min(c.w*.45,12);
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

// Podíl střech je družicová mapa zástavby. Bez ní zůstanou jen jisté půdorysy.
export function doplnVIDA(data,pudorysy,podilStrech) {
  if(!pudorysy?.length || data.meta?.zaloha || data.buildings.length>=18000) return;
  const {size,step,cover,heights,buildings}=data;
  const mrizka=new Map(), navic=[], cesta=silnice(data.roads);
  let vrcholy=0;
  for(const b of buildings) {
    pridej(mrizka,obalka(b));
    vrcholy+=b.p.length;
    for(const dira of b.diry || []) vrcholy+=dira.length;
  }
  if(vrcholy>=112000) return;
  for(const b of [...pudorysy.filter(b=>!b.nejisty),...podilStrech ? pudorysy.filter(b=>b.nejisty) : []]) {
    const o=obalka(b);
    if(b.nejisty) {
      if(!(podilStrech(o.x,o.z)>=.15)) continue;
      delete b.nejisty;
    }
    const i=(size**2-1)/2+Math.round(o.x/step)+size*Math.round(o.z/step);
    if(heights?.[i]<=0 || cover?.[i]===80 || cover?.[i]===70 || cover?.[i]===101 ||
        cesta(o.x,o.z) || zabira(mrizka,o)) continue;
    pridej(mrizka,o);
    navic.push(b);
  }
  if(!navic.length) return;
  const info=vyberSektory(navic,18000-buildings.length,112000-vrcholy);
  if(info.vynechano) data.meta.limited=true;
  if(navic.length) {
    data.meta.vida=navic.length;
    data.buildings=buildings.concat(navic);
  }
}
