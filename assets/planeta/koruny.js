// Výšková mapa popisuje horní obálku korun. Z jednoho vysokého pixelu
// nelze odvodit polohu kmene, natož zaplnit stromy celý trávník.
import { DIL, omez } from './prostor.js?v=5211a755';
import { PARK, LOUKA, ZAHRADA, HRISTE, BYDLENI } from './puda.js?v=5211a755';

// Rozteč pokusných bodů je větší než řada úzkých korun. U mezer
// v zástavbě zkusíme i sousední místo v dosahu necelých tří metrů.
// Nemění se počet kandidátů, pořadí ani náhodná posloupnost pro detail.
const posuny=[[2.8,0],[-2.8,0],[0,2.8],[0,-2.8],[2,2],[2,-2],[-2,2],[-2,-2]];
export function vyberKmen(x,z,x0,z0,vyska,typ,teren,strecha,uCesty) {
  const t=typ(x,z);
  if(t!==30 && t!==50) return [x,z];
  const h=vyska(x,z);
  if(h==null) return [x,z];
  function volno(a,b) {
    if(uCesty(a,b,1.63)) return false;
    const y=teren(a,b);
    if(y<.18 || strecha(a,b)>y) return false;
    for(const d of [-1.4,1.4]) if(strecha(a+d,b)>y+1 || strecha(a,b+d)>y+1) return false;
    return true;
  }
  if(h>=3 && volno(x,z)) return [x,z];
  let xx=x,zz=z,nej=0;
  for(const [dx,dz] of posuny){
    const a=x+dx,b=z+dz;
    if(a<x0 || a>=x0+DIL || b<z0 || b>=z0+DIL) continue;
    const v=vyska(a,b);
    if(!(v>=3 && v>nej)) continue;
    const u=typ(a,b);
    if((u===30 || u===50) && volno(a,b)){xx=a;zz=b;nej=v;}
  }
  return [xx,zz];
}

// Keř nemůže nahradit vzrostlý strom. Horní třída GLAD pokrývá všechny koruny nad 25 m.
// Vysoké smrky zůstanou smrky, v tajze nejsou nejvyšší břízy.
export function druhKoruny(druh,koruna,modely,stromy) {
  return koruna>1.94*modely[druh] && modely[1-druh]>modely[druh] && stromy[druh]!=='smrk' ? 1-druh : druh;
}

export function cetnost(t,u,h,sad,vychozi,vyska,x,z) {
  if(h===0 || [80,101,102,103,70,60].includes(t) || u===HRISTE) return 0;
  if(sad) return h>=3?.91:.71;
  const travnik=u===LOUKA||u===PARK||u===ZAHRADA;
  const porost=t===10 || t===95;
  if(h==null || h<3){
    if(travnik && !porost) return u===LOUKA?.006:u===ZAHRADA?.091:.028;
    return t===50?.009:vychozi;
  }
  if(porost && !travnik && u!==BYDLENI) return omez(1.09-.014*h,.48,.96);
  // Zmenšíme počet velkých, vzájemně se překrývajících korun.
  // Osamělý vrchol může mít kmen i uprostřed louky, okraj korun nikoliv.
  const r=omez(.22*h,2.2,5);
  let plnych=0,vyssich=0,platnych=0;
  for(const a of [vyska(x-r,z),vyska(x+r,z),vyska(x,z-r),vyska(x,z+r)]){
    if(a==null) continue;
    platnych++;
    if(a>=3) plnych++;
    if(a>h+Math.max(1,.13*h)) vyssich++;
  }
  // Už samotná podmínka h>=3 vybrala v ulici jen malou část plochy.
  // Četnost uvnitř koruny proto nesnižujeme podílem zeleně podruhé.
  // Ojedinělý vysoký pixel bez jediného souseda zůstává nejistý.
  const vrchol=1/(1+vyssich*.66);
  const roztec=omez(295/(h*h),.53,1);
  const souvisle=porost && plnych>=3;
  const mira=souvisle?.9:u===ZAHRADA?.83:u===PARK?.79:u===LOUKA?.58:t===50?.74:.81;
  const opora=!plnych && platnych>=3 ? .39 : .77+.057*plnych;
  return mira*roztec*opora*vrchol;
}

// Menší druh vedle vysokého nemusí růst až do jeho koruny.
// Přepočet v metrech je stejný pro oba stupně podrobnosti.
export function rozestupy() {
  const sit=new Map();
  return (x,z,r)=>{
    const a=Math.floor(x/9), b=Math.floor(z/9);
    for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++){
      const polozky=sit.get(i*65536+j);
      if(polozky) for(const q of polozky) if((q.x-x)**2+(q.z-z)**2<(q.r+r)**2) return false;
    }
    const k=a*65536+b;
    if(!sit.has(k)) sit.set(k,[]);
    sit.get(k).push({x,z,r});
    return true;
  };
}
