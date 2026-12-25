// Jeden geometrický obraz pro všechny úrovně. Pixel uprostřed panoramatu
// a pixel v perspektivním snímku nepokrývají stejný prostorový úhel.
import { vyrovnej } from './foto-povrch.js?v=423d6fd3';

export function rozmer(k,w,h,limit){
  const pomer=k.zaber>6?.5:k.pomer;
  if(![w,h,pomer,limit].every(Number.isFinite) || !(pomer>0) || w*h>16000000 ||
     w<1 || h<1 || Math.abs(h/w-pomer)>.08*pomer)return;
  // Nikdy nevytvářet detail interpolací z malého náhledu. Omezit i
  // počet pixelů portrétů a dodržet symetrii kolem švu a rovníku.
  const sirka=Math.floor(Math.min(w,limit,2304,Math.sqrt(2457600/pomer))/8)*8;
  const vyska=Math.round(sirka*pomer/2)*2;
  if(sirka>512 && vyska>=128 && vyska<=4096)return [sirka,vyska];
  return [];
}

// Lokální odezva druhé diference vůči kontrastu. Jednolitá omítka sama
// o sobě neznamená neostrý snímek. Posuzujeme jen okolí dostatečných hran.
export function pripojDetail(k,sirka,vyska,obraz){
  if(!(obraz instanceof Uint8ClampedArray) || obraz.length!==4*sirka*vyska ||
    rozmer(k,sirka,vyska,sirka)?.[0]!==sirka)return false;
  const pixely=vyrovnej({...k,sirka,vyska},obraz);
  const W=4*sirka;
  let ostre=0,hran=0,ztraceno=0,celkem=0;
  for(let y=1;y<vyska-1;y+=3)for(let x=1;x<sirka-1;x+=3){
    const i=y*W+4*x+1,g=pixely[i];celkem++;
    if(!pixely[i+2] || g<6 || g>249){ztraceno++;continue}
    const l=pixely[i-4],r=pixely[i+4],h=pixely[i-W],d=pixely[i+W];
    const kontrast=Math.abs(l-r)+Math.abs(h-d);
    if(kontrast<24)continue;
    hran++;
    if(Math.abs(l+r-2*g)+Math.abs(h+d-2*g)>.35*kontrast)ostre++;
  }
  k.ostrost=ostre/Math.max(1,hran);
  k.ztrata=ztraceno/celkem;
  if(k.ztrata>.68 || hran<celkem*.002 || k.ostrost<.055)return false;
  k.hd={sirka,vyska,pixely};
  return true;
}

export async function nactiDetail(k,blob,limit,zaklad){
  const bitmap=await createImageBitmap(blob);
  try{
    const rozmery=rozmer(k,bitmap.width,bitmap.height,limit);
    if(!rozmery)return;
    const cti=(w,h)=>{
      const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
      g.drawImage(bitmap,0,0,w,h);
      return g.getImageData(0,0,w,h).data;
    };
    if(zaklad)zaklad(k,cti(512,320));
    if(rozmery.length)pripojDetail(k,...rozmery,cti(...rozmery));
    return k;
  }finally{bitmap.close()}
}
