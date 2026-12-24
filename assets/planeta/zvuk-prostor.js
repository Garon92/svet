// Jediný seznam pro obraz i sluch. Neukládáme kopie scén ani polohy po odchodu.
// Hráč si zvuk zapíná sám. Seznam nezakládá AudioContext.
import { omez } from './prostor.js?v=d3991962';
const okoli = new WeakMap();
export const poslouchej = data => okoli.get(data);
export function zvukovaScena(data, budova, teren) {
  const zdroje = [];
  const voda = (data.vybaveni || []).filter(o=>o.druh==='fountain')
    .map(({x,z})=>({x,z,y:teren(x,z),typ:'fountain'})).filter(o=>o.y>0);
  const scena = { zdroje, voda, budova, zrus() { okoli.delete(data); } };
  okoli.set(data,scena);
  return scena;
}

// +X je východ, +Z jih. Výsledek ve směru pohledu má střed v uších.
// Překážku zkoušíme na úsečce od posluchače k motoru, ústům nebo hladině.
const nadZemi={holub:.21,ara:.18,kapybara:.51,tapir:.76,liska:.42,pevec:.16,kachna:.22,pes:.48,
  hroch:1.04,zebra:1.59,volavka:.77,racek:.324,fountain:.63};
export function smerZvuku(p, o, budova) {
  const h=o.auto ? .56 : nadZemi[o.typ] ?? 1.32;
  const x = o.x-p.x, z = o.z-p.z, y = o.y+h-p.y-1.59;
  const r = Math.max(.35, Math.hypot(x,y,z)), a = Math.sin(p.smer), b = Math.cos(p.smer);
  const vzadu = Math.max(0,(b*z-a*x)/r);
  let zed = false;
  if (budova && r > 3) {
    const n = Math.min(15,Math.ceil(r/2.5));
    for (let i=1;i<n;i++) {
      const t = i/n, h = p.y+1.59+y*t;
      if (budova(p.x+x*t,p.z+z*t,h,.2)>h) { zed=true; break; }
    }
  }
  return {
    pan: omez((x*b+z*a)/r,-.97,.97), r, vyska:y/r, hloubka:(b*z-a*x)/r,
    hlas: (zed ? .31 : 1)*(1-.28*vzadu)*4.5/(4.5+r),
    mez: (zed ? 750 : 15400/(1+r*.032))*(1-.66*vzadu),
    radialni: ((o.dx || 0)*x+(o.dz || 0)*z)*(o.jizda ?? o.rychlost ?? 0)/r,
  };
}

// Stálé směry ve světě brání přeskakování zdrojů při rozhlížení.
// Blízký břeh má přednost před vzdáleným, velký les před jediným stromem.
export function prostredi(p, data) {
  const { size, step, heights, kod } = data, stred=(size-1)/2;
  const sektor = () => ({ x:0, z:0, vaha:0 });
  const voda = sektor(), les=sektor(), mesto=sektor(), trava=sektor();
  let sous = false;
  for (let i=0;i<16;i++) {
    const a=i*Math.PI/8, dx=Math.sin(a), dz=-Math.cos(a);
    for (const r of [7,18,42,87,142]) {
      const j=stred+Math.round((p.x+r*dx)/step), k=stred+Math.round((p.z+r*dz)/step);
      if (j<0 || k<0 || j>=size || k>=size) continue;
      const n = j+size*k, druh=kod?.[n];
      const cast = heights[n]<=0 ? voda : druh===10 || druh===95 || druh===41 ? les :
        druh===50 || druh===102 ? mesto : [20,30,40,90].includes(druh) ? trava : null;
      if (cast!==voda) sous=true;
      if (!cast) continue;
      const vaha = 1/(1+(r/29)**2);
      cast.vaha += vaha;
      cast.x += dx*vaha;
      cast.z += dz*vaha;
    }
  }
  const u = stred+Math.round(p.x/step), v = stred+Math.round(p.z/step);
  return { voda, les, mesto, trava, sous, druh:kod?.[u+v*size] };
}
export const strana = (s,p) => omez(1.46*(s.x*Math.cos(p.smer)+s.z*Math.sin(p.smer))/Math.max(1,s.vaha),-.9,.9);
