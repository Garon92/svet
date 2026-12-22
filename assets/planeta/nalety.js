import { HRISTE, AREAL, ZAHRADA, PARK, LOUKA, LES, zelen } from './puda.js?v=b526d5a5';
import { omez } from './prostor.js?v=b526d5a5';

// Buňka popisuje hustotu nízkého patra, nikoliv další druh povrchu.
// Vysoký strom, mlází a tráva v něm mohou růst současně.
export function zarustani(data,profil,kod) {
  const {size:n,heights:h,step,waterLevel,uziti,porostMapy,rgb,nizkaKoruna:chm}=data;
  const nalet=new Uint8Array(kod.length);
  const c=(n-1)/2;
  let housti=0,kere=0;
  if(['led','tundra'].includes(profil.pas))return nalet;
  const sucho=profil.pas==='sucho';
  for(let k=0;k<kod.length;k++) {
    const t=kod[k],u=uziti?.[k],mapa=porostMapy?.[k];
    if(h[k]<.22 || h[k]+waterLevel>profil.hranice || u===HRISTE || u===ZAHRADA || u===PARK)continue;
    if(t===10 || t===95 || t===20 || t===90) {
      // Vyšší bylinné patro v mokřadu a v přirozeném křoví.
      nalet[k]=t===20?228:t===90?167:t===95?235:profil.prales?205:103;
      continue;
    }
    if(t!==30 && !(t===50 && (mapa===2 || mapa===3 || mapa===4)))continue;
    const i=k%n,j=Math.floor(k/n),x=(i-c)*step,z=(j-c)*step;
    const ton=zelen(rgb?.[k]);
    let les=0,mesto=0,max=-1,min=2,hlasu=0;
    for(let b=Math.max(0,j-1);b<=Math.min(n-1,j+1);b++)for(let a=Math.max(i-1,0);a<=Math.min(n-1,i+1);a++){
      const index=b*n+a,typ=kod[index];
      if(typ===10||typ===20||typ===90||typ===95)les++;
      if(typ===50||typ===102)mesto++;
      const zelenost=zelen(rgb?.[index]);
      if(zelenost!=null) {
        max=Math.max(max,zelenost);min=Math.min(min,zelenost);hlasu++;
      }
    }
    let nizke=0,vysoke=0;
    if(chm) {
      for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++) {
        const y=chm(x+a*2.85,z+b*2.85);
        if(y>=3)vysoke++;
        else if(y>=1)nizke++;
      }
    }
    const dolozene=mapa===2||mapa===3||mapa===4||u===LES;
    const okraj=les>=2 && mesto<4;
    const ruzne=mesto<=2 && hlasu>=6 && max-min>.39 && ton>.4;
    // Holá stavební parcela ani průmyslový areál nejsou houští.
    // Pouhý rozdíl barvy snímku nebo jediný pixel také nestačí.
    if(t===50 && !(nizke>=3 || vysoke>=3 || ton>.65 && dolozene)) continue;
    if(mapa===3 && ton<.28 && nizke+vysoke<3)continue;
    if((sucho || u===AREAL || mesto>=5) && !dolozene && nizke<4)continue;
    if(!dolozene && !okraj && nizke<2 && !(vysoke>=4 && (ruzne||les))) continue;
    const sila=(mapa===2?150:mapa===3?107:mapa===4||u===LES?75:mapa===1?29:0)+
      Math.min(115,28*nizke)+Math.min(46,vysoke*10)+Math.min(72,les*20)+
      (ruzne?35:0)-(u===LOUKA&&!mapa?25:0);
    if(sila<44)continue;
    nalet[k]=omez(sila,0,245);
    if(nalet[k]>80)housti++;
    if(nizke>=3)kere++;
  }
  if(data.meta)Object.assign(data.meta,{housti,nizkeKoruny:kere});
  return nalet;
}
