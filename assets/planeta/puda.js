// Využití parcely a její skutečný povrch jsou rozdílné vrstvy.
// Ze značky residential nelze vyčíst, jestli je za domem trávník, nebo dvůr.
import { nacti, rastr, ramec } from './snimky.js?v=0ecac1f9';
import { vBudove, omez } from './prostor.js?v=0ecac1f9';

export const BYDLENI=1, AREAL=2, ZAHRADA=3, SAD=4, PARK=5, LOUKA=6, LES=7, HRISTE=8;
export function vyuziti(vrstva,trida,druh) {
  if(vrstva==='landuse'){
    if(trida==='residential') return BYDLENI;
    if(trida==='pitch') return HRISTE;
    if(['industrial','commercial','retail','garages','railway'].includes(trida)) return AREAL;
  }
  if(vrstva==='landcover'){
    if(druh==='orchard') return SAD;
    if(['garden','allotments','flowerbed'].includes(druh)) return ZAHRADA;
    if(['park','village_green','recreation_ground'].includes(druh)) return PARK;
    if(['grass','grassland','meadow'].includes(druh)) return LOUKA;
    if(trida==='wood') return LES;
  }
  return 0;
}

// Jeden výřez kolem zaokrouhleného středu. Všechny vzorky odebírá pracovní
// vlákno, na konci přípravy výřezu se fotografie uvolní. © ČÚZK, CC BY 4.0.
export async function ortofoto(bod) {
  const [lon,lat]=bod;
  if(lon<12.07||lon>18.88||lat<48.54||lat>51.07) return;
  const r=ramec(bod);
  const x=Math.round(lon*250)/250,y=Math.round(lat*250)/250;
  const rad=Math.PI/180, k=6378137, polomer=768/Math.cos(y*rad);
  const a=x*rad*k,b=k*Math.asinh(Math.tan(y*rad));
  const box=[a-polomer,b-polomer,a+polomer,b+polomer].map(u=>u.toFixed(2)).join(',');
  const url='https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO/MapServer/export?bbox='+box+
    '&bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image';
  const limit=new AbortController(), cas=setTimeout(()=>limit.abort(),3100);
  try{
    const blob=await nacti(url,limit.signal,770000,'image/jpeg');
    const rgba=await rastr(blob,1024,1024,true);
    if(!rgba) return;
    const vzorek=(x,z)=>{
      const i=Math.floor(512+(x+r.dx)/1.5),j=Math.floor(512+(z+r.dz)/1.5);
      if(i<0||j<0||i>1023||j>1023) return;
      const p=4*(i+1024*j),s=rgba[p]+rgba[p+1]+rgba[p+2];
      if(s>715||s<68) return;
      return (rgba[p]<<16)|(rgba[p+1]<<8)|rgba[p+2];
    };
    for(let i=-450;i<=450;i+=150) for(let j=-450;j<=450;j+=150) if(vzorek(i,j)) return vzorek;
  }catch{ /* I při výpadku zůstávají polygony mapy a celosvětový Sentinel. */ }
  finally {clearTimeout(cas);}
}

export function zelen(c) {
  if(!c) return;
  const r=c>>16,g=c>>8&255,b=c&255;
  if(g<28 || g>231) return;
  // Tráva v pozdním létě bývá nažloutlá. Beton a světlé střechy se
  // od ní odliší převahou zeleného nad modrým kanálem.
  return omez(.33+((g-r)*.63+(g-b)*.37-5)/Math.max(14,.22*g),0,1);
}

function zelenost(orto,x,z,c) {
  if(orto){
    let n=0,s=0;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const v=zelen(orto(x+2*i,z+2*j));
      if(v!=null){s+=v;n++;}
    }
    if(n>=4) return s/n;
  }
  return zelen(c);
}

// Z leteckého snímku vybíráme jen střed střechy. Volí se její vlastní
// odstín, aniž bychom přenesli do hry aktuální stíny a zeleň okolí.
export function krytina(orto,d) {
  if(!orto||d.barvaStrechy!=null||d.kamen||d.sklenik||d.x1-d.x0<5||d.z1-d.z0<5) return;
  const vz=[];
  const krok=Math.max(1.7,(d.x1-d.x0)/10,(d.z1-d.z0)/10);
  for(let x=d.x0+1.6;x<d.x1-1.3;x+=krok) for(let z=d.z0+1.6;z<d.z1-1.3;z+=krok){
    if(!vBudove(d,x,z)) continue;
    const c=orto(x,z);
    if(!c) continue;
    const r=c>>16,g=c>>8&255,b=c&255;
    if(g<39 || g>221 || g>r*1.08+4 || b>r*1.52+9 || zelen(c)>.62) continue;
    vz.push(c);
  }
  if(vz.length<5) return;
  vz.sort((a,b)=>(a>>8&255)-(b>>8&255));
  let r=0,g=0,b=0,n=0;
  for(let i=Math.floor(vz.length*.24);i<vz.length*.82;i++){
    const c=vz[i];r+=c>>16;g+=c>>8&255;b+=c&255;n++;
  }
  const posun=(128-(r*.26+g*.59+b*.15)/n)*.36;
  const slozka=v=>omez(Math.round(v/n+posun),0,255);
  return slozka(r)<<16|slozka(g)<<8|slozka(b);
}

// Detail o velikosti 2 m je pouze maska trávníku pro nejbližší kilometr.
// Střední šedá znamená „nevím“. Chodník nakreslený přes trávu, sousední
// budova, pole ani vyznačené náměstí se kvůli barvě fotky nezmění.
export function maskaZahrad({size,step,uziti,orto},kod){
  if(!orto) return;
  const maska=new Uint8Array(512*512).fill(128);
  const c=(size**2-1)/2;
  for(let i=0;i<maska.length;i++) {
    const x=(i%512)*2-511,z=Math.floor(i/512)*2-511;
    const k=c+Math.round(x/step)+size*Math.round(z/step);
    const t=kod[k],u=uziti?.[k];
    if(t!==30 && t!==50 && t!==41 || u===AREAL) continue;
    const v=zelen(orto(x,z));
    if(v==null) continue;
    if(v>.44) maska[i]=128+Math.min(127,(v-.44)*310);
    else if(v<.18 && t!==41 && u!==ZAHRADA && u!==PARK && u!==LOUKA) maska[i]=52+420*v;
  }
  return maska;
}

export function upravPokryv(data,kod,strecha,profil) {
  const {size,step,heights,uziti,orto,rgb,meta}=data, osa=(size-1)/2;
  let zmen=0, sad=0;
  const kryte=new Uint8Array(kod.length);
  for(let i=0;i<kod.length;i++){
    const x=(i%size-osa)*step,z=(Math.floor(i/size)-osa)*step;
    if(strecha(x,z)>heights[i]+.5) kryte[i]=1;
  }
  for(let i=0;i<kod.length;i++) {
    const t=kod[i],u=uziti?.[i];
    if(heights[i]<=0 || t===80 || t===102 || t===101 || t===70 || t===95 || kryte[i]) continue;
    const x=(i%size-osa)*step,z=(Math.floor(i/size)-osa)*step;
    if(t===41 || u===SAD){kod[i]=41;sad++;continue;}
    const zahrada=u===ZAHRADA || u===PARK || u===LOUKA;
    if(!zahrada && t!==50 && u!==BYDLENI && u!==HRISTE) continue;
    const podil=zelenost(orto,x,z,rgb?.[i]);
    if(u===HRISTE){kod[i]=podil<.16?50:30;continue;}
    if(zahrada){
      // Ze stromu u cesty se nemá stát hustý les. Na okrajích zachováme
      // souvislé porosty doložené i ze sousedních pixelů výškové mapy.
      const vyska=t===10 ? data.koruna?.(x,z) : 0;
      if(u===PARK && t===10 && vyska>=5 &&
          data.koruna(x-5,z)>=3 && data.koruna(x+5,z)>=3 &&
          data.koruna(x,z-5)>=3 && data.koruna(x,z+5)>=3) continue;
      kod[i]=30;
    }else if(t===50 || !t){
      if(podil>=.54 && u!==AREAL) kod[i]=30;
      else if(u===BYDLENI && (podil==null || podil>.21) && !['sucho','led','tundra'].includes(profil.pas)){
        let sousedi=0;
        const sloupec=i%size;
        for(let a=-2;a<=2;a++) for(let b=Math.max(-2,-sloupec);b<=Math.min(2,size-1-sloupec);b++){
          sousedi+=kryte[i+a*size+b]||0;
        }
        if(sousedi<=6) kod[i]=30;
      }
    }
    if(t===50 && kod[i]===30) zmen++;
  }
  if(meta){meta.ortofoto=!!orto;meta.travniky=zmen;meta.sady=sad;}
  profil.sady=sad>0;
}
