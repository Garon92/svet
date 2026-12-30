// Pohyblivá hranice podrobných dlaždic. Kolize se týká kmene,
// koruny a tráva zůstávají průchozí i pro kameru.
import { druhStromu, silaKmene } from './skladba.js?v=d7b2d24b';
import { kolizePlotu } from './oploceni.js?v=d7b2d24b';
import { kolizeLetadla } from './letadlo-tvar.js?v=d7b2d24b';
import { povrch } from './prostor.js?v=d7b2d24b';
const kmeny=Symbol.for('planeta.kmeny');
const bunka=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);

export function prekazky(data){
  if(data[kmeny]) return data[kmeny];
  const oploceni=kolizePlotu(data.plotoveUseky);
  const dilky=new Map(), okoli=new Map(), kolemDomu=new Map();

  // Zdi a ploty zahrad přicházejí s dílem krajiny, řádek má osm čísel.
  function ploty(id,pole){
    kolemDomu.delete(id);
    if(!pole?.length) return;
    const useky=[], q={x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity};
    for(let i=0;i<pole.length;i+=8) {
      const u=pole.subarray(i,i+8);
      useky.push(u);
      q.x0=Math.min(q.x0,u[0]-1,u[2]-1); q.x1=Math.max(q.x1,u[0]+1,u[2]+1);
      q.z0=Math.min(q.z0,u[1]-1,u[3]-1); q.z1=Math.max(q.z1,u[1]+1,u[3]+1);
    }
    q.naraz=kolizePlotu(useky);
    kolemDomu.set(id,q);
    return q;
  }

  function odeber(id){
    const bunky=dilky.get(id);
    if(!bunky) return;
    for(const [k,p] of bunky){
      const seznam=okoli.get(k);
      seznam.delete(p);
      if(!seznam.size) okoli.delete(k);
    }
    dilky.delete(id);
  }

  function pridej(id,les){
    odeber(id);
    const bunky=[];
    dilky.set(id,bunky);
    for(let i=0;i<les.length;i+=7){
      const typ=les[i+5];
      const druh=druhStromu(data.oblast,typ);
      if(druh==='ker') continue;
      const x=les[i],z=les[i+2],s=les[i+3];
      const y=les[i+1]+.27*s;
      const r=silaKmene(druh)*s;
      const h=(typ===3?2.45:druh==='baobab'?8.7:druh==='prales'?8.1:druh==='palma'?8.6:4.7)*s;
      const p={x,z,r,y,h,prales:druh==='prales'};
      const presah=r+.4;
      for(let a=Math.floor((x-presah)/8);a<=Math.floor((x+presah)/8);a++)
        for(let b=Math.floor((z-presah)/8);b<=Math.floor((z+presah)/8);b++){
          const k=a*65536+b;
          if(!okoli.has(k)) okoli.set(k,new Set());
          okoli.get(k).add(p); bunky.push([k,p]);
        }
    }
  }

  // Sloupky přístřešků se s dílky nemění.
  for(const d of data.domy || []) for(const q of d.sloupky || []) {
    const p={x:q.x,z:q.z,r:q.r,y:q.y,h:d.min-q.y}, k=bunka(q.x,q.z);
    if(!okoli.has(k)) okoli.set(k,new Set());
    okoli.get(k).add(p);
  }

  if(data.letadla?.mista.length || data.letiste?.pevne?.length) {
    const teren=povrch(data);
    for(const p of [...(data.letadla?.mista || []).flatMap(a=>kolizeLetadla(a,teren)),...(data.letiste?.pevne || [])]) {
      const presah=p.r+.4;
      for(let i=Math.floor((p.x-presah)/8);i<=Math.floor((p.x+presah)/8);i++) for(let j=Math.floor((p.z-presah)/8);j<=Math.floor((p.z+presah)/8);j++) {
        const k=i*65536+j;
        if(!okoli.has(k)) okoli.set(k,new Set());
        okoli.get(k).add(p);
      }
    }
  }

  function naraz(x,z,y,r=.265,odX,odZ){
    if(oploceni?.(x,z,y,r,odX,odZ)) return true;
    for(const q of kolemDomu.values()) if(x>q.x0 && x<q.x1 && z>q.z0 && z<q.z1 && q.naraz(x,z,y,r,odX,odZ)) return true;
    const body=okoli.get(bunka(x,z));
    if(!body) return false;
    for(const p of body){
      if(y>p.y+p.h || y<p.y-1.6) continue;
      const d=(x-p.x)**2+(z-p.z)**2;
      if(d>(r+p.r)**2) continue;
      // Po doskočení vedle kmene či příchodu nové dlaždice lze vycouvat.
      if(odX!=null && d>=(odX-p.x)**2+(odZ-p.z)**2) continue;
      return true;
    }
    return false;
  }
  // Strom nebo sloup, o který by se hráč v daném místě opřel.
  function sloup(x,z,y,r=.265){
    let nej, mezera=r;
    for(const p of okoli.get(bunka(x,z)) || []) {
      const d=Math.hypot(x-p.x,z-p.z)-p.r;
      if(d>mezera || y>p.y+p.h || y<p.y-1.6) continue;
      mezera=d; nej=p;
    }
    return nej;
  }
  // Hřad v podrostu může vyrůstat pouze z načteného stromu. Smazáním
  // dlaždice zmizí i možnost usadit na takový kmen nové zvíře.
  function kmen(x,z,dosah=5) {
    let nej=dosah*dosah, vybrany;
    for(let i=Math.floor((x-dosah)/8);i<=Math.floor((x+dosah)/8);i++)
      for(let j=Math.floor((z-dosah)/8);j<=Math.floor((z+dosah)/8);j++) {
        const body=okoli.get(i*65536+j);
        if(!body) continue;
        for(const p of body) {
          if(!p.prales || p.h<8.5) continue;
          const d=(p.x-x)**2+(p.z-z)**2;
          if(d<nej) { nej=d; vybrany=p; }
        }
      }
    return vybrany;
  }
  const vystup={pridej,odeber,ploty,naraz,sloup,kmen};
  Object.defineProperty(data,kmeny,{value:vystup});
  return vystup;
}
