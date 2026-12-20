// Pohyblivá hranice podrobných dlaždic. Kolize se týká kmene,
// koruny a tráva zůstávají průchozí i pro kameru.
import { kolizePlotu } from './oploceni.js?v=dab74465';
const kmeny=Symbol.for('planeta.kmeny');
const bunka=(x,z)=>Math.floor(x/8)*65536+Math.floor(z/8);

export function prekazky(data){
  if(data[kmeny]) return data[kmeny];
  const oploceni=kolizePlotu(data.plotoveUseky);
  const dilky=new Map(), okoli=new Map();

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
      if(typ===2) continue;
      const druh=data.oblast?.stromy?.[typ];
      if(druh==='ker') continue;
      const x=les[i],z=les[i+2],s=les[i+3];
      const y=les[i+1]+.27*s;
      const r=(typ===3?.16:druh==='prales'?.39:druh==='palma'?.225:.29)*s;
      const h=(typ===3?2.45:druh==='prales'?8.1:druh==='palma'?8.6:4.7)*s;
      const p={x,z,r,y,h};
      const presah=r+.4;
      for(let a=Math.floor((x-presah)/8);a<=Math.floor((x+presah)/8);a++)
        for(let b=Math.floor((z-presah)/8);b<=Math.floor((z+presah)/8);b++){
          const k=a*65536+b;
          if(!okoli.has(k)) okoli.set(k,new Set());
          okoli.get(k).add(p); bunky.push([k,p]);
        }
    }
  }

  function naraz(x,z,y,r=.265,odX,odZ){
    if(oploceni?.(x,z,y,r,odX,odZ)) return true;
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
  const vystup={pridej,odeber,naraz};
  Object.defineProperty(data,kmeny,{value:vystup});
  return vystup;
}
