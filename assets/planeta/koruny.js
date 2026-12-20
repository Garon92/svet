// Výšková mapa popisuje horní obálku korun. Z jednoho vysokého pixelu
// nelze odvodit polohu kmene, natož zaplnit stromy celý trávník.
import { omez } from './prostor.js?v=043d9c8a';
import { PARK, LOUKA, ZAHRADA, HRISTE, BYDLENI } from './puda.js?v=043d9c8a';

export function cetnost(t,u,h,sad,vychozi,vyska,x,z) {
  if(h===0 || [80,101,102,70,60].includes(t) || u===HRISTE) return 0;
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
  const r=omez(.27*h,2.4,6);
  let plnych=0,vyssich=0;
  for(const a of [vyska(x-r,z),vyska(x+r,z),vyska(x,z-r),vyska(x,z+r)]){
    if(a>=3) plnych++;
    if(a>h+1) vyssich++;
  }
  const vrchol=1/(1+vyssich*1.35);
  const roztec=omez(195/(h*h),.37,1);
  const souvisle=porost && plnych>=3;
  const mira=souvisle?.86:u===ZAHRADA?.61:u===PARK?.53:u===LOUKA?.36:t===50?.31:.64;
  return mira*roztec*(.69+.085*plnych)*vrchol;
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
