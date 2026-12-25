// Využití parcely a její skutečný povrch jsou rozdílné vrstvy.
// Ze značky residential nelze vyčíst, jestli je za domem trávník, nebo dvůr.
import { nacti, rastr, ramec } from './snimky.js?v=12371438';
import { vBudove, omez } from './prostor.js?v=12371438';
import { ORTOFOTA, adresa, jePrazdna, mapovy, nejvic, zdrojeMista } from './ortofota.js?v=12371438';
import { dlazdice, okno, okrajVyrezu, poradi, pripravSnimek, vynechPrazdne } from './letecky-mapa.js?v=12371438';
import { cteniSnimku } from './posun-mapy.js?v=12371438';
import { lhuta } from './sit.js?v=12371438';

export const BYDLENI=1, AREAL=2, ZAHRADA=3, SAD=4, PARK=5, LOUKA=6, LES=7, HRISTE=8, SEKANA=9;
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

// Letecký snímek okolí zaokrouhleného středu, 1024 × 1024 bodů po půldruhém
// metru. Mapový server ho pošle najednou, jinak se složí z týchž dlaždic,
// které si pro okolí hráče stáhne i povrch země. Všechny vzorky odebírá
// pracovní vlákno, na konci přípravy výřezu se fotografie uvolní.
const KROK=1.5, BODU=1024;
async function zDlazdic(id,bod,stred,z,signal) {
  const zdroj=ORTOFOTA[id], n=z<17 ? 4 : 6, roh=okno(dlazdice(bod,z),n,2,null);
  const g=new OffscreenCanvas(BODU,BODU).getContext('2d',{willReadFrequently:true});
  let hotovo=0;
  await Promise.all([...poradi(roh,n),...okrajVyrezu(stred,z,roh,n,BODU/2*KROK)].map(async ([x,y,u=z])=>{
    try{
      const soubor=await nacti(adresa(zdroj,u,x,y),signal,240000,zdroj.typ || 'image/');
      if(jePrazdna(id,soubor)) return;
      const o=await createImageBitmap(soubor), [a,b]=dlazdice(stred,u), k=2*Math.PI*6378137*Math.cos(stred[1]*Math.PI/180)/2**u/KROK;
      // Hrubší dlaždice patří pod jemné, ať dorazí v jakémkoli pořadí.
      g.globalCompositeOperation=u<z ? 'destination-over' : 'source-over';
      g.drawImage(o,BODU/2+(x-a)*k,BODU/2+(y-b)*k,k,k);
      o.close();
      if(u===z) hotovo++;
    }catch{ /* Bez několika dlaždic poslouží zbytek. */ }
  }));
  if(hotovo>n*n*.6) return g.getImageData(0,0,BODU,BODU).data;
}

// Obec nebo stát končí uprostřed výřezu a jejich služba někdy mlčí. Díry pak doplní
// další zdroj v pořadí, většinou celosvětový.
export async function slozVyrez(zdroje,stahni) {
  let rgba,hlavni;
  for(const id of zdroje.slice(0,2)) {
    const novy=await stahni(id).catch(()=>null);
    if(!novy) continue;
    const chybi=vynechPrazdne(novy,Math.sqrt(novy.length/4),ORTOFOTA[id].bila);
    if(chybi>.995) continue;
    pripravSnimek(novy,ORTOFOTA[id]);
    if(!rgba) { rgba=novy; hlavni=id; }
    else for(let i=0;i<rgba.length;i+=4) if(!rgba[i+3]) for(let k=0;k<4;k++) rgba[i+k]=novy[i+k];
    if(chybi<.02) break;
  }
  return {rgba,hlavni};
}

// Sousední svět se chystá předem, na pomalejší úřad proto počká déle.
export async function ortofoto(bod,cekej=3100) {
  const {zdroje}=zdrojeMista(bod), r=ramec(bod);
  if(!zdroje.length || !r) return;
  const x=Math.round(bod[0]*250)/250,y=Math.round(bod[1]*250)/250;
  const rad=Math.PI/180, k=6378137, polomer=BODU/2*KROK/Math.cos(y*rad);
  const a=x*rad*k,b=k*Math.asinh(Math.tan(y*rad));
  const box=[a-polomer,b-polomer,a+polomer,b+polomer].map(u=>u.toFixed(2)).join(',');
  const stahni=async id=>{
    const zdroj=ORTOFOTA[id], server=zdroj.vyrez || mapovy(zdroj) && zdroj.url, cas=lhuta(cekej);
    try{
      return server ? await rastr(await nacti(server.replace('{box}',box).replaceAll('{bodu}',BODU),cas.signal,980000,'image/jpeg'),BODU,BODU,true) :
        await zDlazdic(id,bod,[x,y],Math.min(17,nejvic(id)),cas.signal);
    } finally {cas.konec();}
  };
  try{
    const {rgba,hlavni:id}=await slozVyrez(zdroje,stahni);
    if(!rgba) return;
    const vzorek=cteniSnimku({rgba,n:BODU,krok:KROK,dx:r.dx,dz:r.dz},id);
    for(let i=-450;i<=450;i+=150) for(let j=-450;j<=450;j+=150) if(vzorek(i,j)) return vzorek;
  }catch{ /* I při výpadku zůstávají polygony mapy a celosvětový Sentinel. */ }
}

export function zelen(c) {
  if(!c) return;
  const r=c>>16,g=c>>8&255,b=c&255;
  if(g<28 || g>231) return;
  // Tráva v pozdním létě bývá nažloutlá. Beton a světlé střechy se
  // od ní odliší převahou zeleného nad modrým kanálem.
  return omez(.33+((g-r)*.63+(g-b)*.37-5)/Math.max(14,.22*g),0,1);
}

function zelenost(orto,x,z,odhad) {
  if(orto){
    let n=0,s=0;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const v=zelen(orto(x+2*i,z+2*j));
      if(v!=null){s+=v;n++;}
    }
    if(n>=4) return s/n;
  }
  return odhad;
}

// Sentinel zachycuje i stíny a světlé povrchy. Poměr kanálů RGB je
// odolnější vůči jasu než jejich prostý rozdíl. Tmavá či přepálená
// místa nehlasují ani pro trávu, ani pro dvůr.
function odstin(c) {
  const r=c>>16,g=c>>8&255,b=c&255;
  if(g<25 || g>237 || b>=248 || r>=248) return;
  return omez(Math.round(100*(2*g-r-b)/(r+g+b)),-16,48);
}

function median(h,n,vychozi) {
  if(n<100) return vychozi;
  let zbyva=n/2;
  for(let i=0;i<h.length;i++) if((zbyva-=h[i])<=0) return i-16;
  return vychozi;
}

// Ve stejném výřezu porovnáme barvy koruny a trávy s barvami střech
// a ulic. Rozsah prahů je omezený i u města bez parku nebo samého lesa.
function zelenNaSnimku(rgb,kod,kryte) {
  const priroda=new Uint32Array(65), mesto=new Uint32Array(65);
  let a=0,b=0;
  const pole=new Float32Array(kod.length);
  for(let i=0;i<kod.length;i++){
    const v=odstin(rgb[i]);
    if(v==null){pole[i]=NaN; continue;}
    pole[i]=v;
    if(kryte[i] || kod[i]===50 || kod[i]===102){mesto[v+16]++;a++;}
    else if(kod[i]===10 || kod[i]===30){priroda[v+16]++;b++;}
  }
  const nizko=omez(median(mesto,a,2),0,4);
  const vysoko=omez(median(priroda,b,16),nizko+8,22);
  for(let i=0;i<pole.length;i++) {
    const c=rgb[i], r=c>>16,g=c>>8&255,b=c&255;
    // Písek a okr s malým zastoupením modré nejsou důkaz zeleně.
    // Podobně vyloučíme tyrkysové odlesky skla a vody.
    const limit=b>=g ? 0 : omez((g-r)/Math.max(g,40)*4+.8,0,1);
    pole[i]=Math.min(limit,omez((pole[i]-nizko)/(vysoko-nizko),0,1));
  }
  return pole;
}

// Z leteckého snímku vybíráme jen střed střechy a z něj osvětlenou část. Stinný svah
// a stín souseda by střechu zašedly, světlo a stín přidá hra sama.
export function krytina(orto,d) {
  if(!orto||d.barvaStrechy!=null||d.kamen||d.sklenik||d.x1-d.x0<5||d.z1-d.z0<5) return;
  const vz=[], nx=(d.naklon?.[0]||0)*d.vyska, nz=(d.naklon?.[1]||0)*d.vyska;
  const krok=Math.max(1.7,(d.x1-d.x0)/10,(d.z1-d.z0)/10);
  for(let x=d.x0+1.6;x<d.x1-1.3;x+=krok) for(let z=d.z0+1.6;z<d.z1-1.3;z+=krok){
    if(!vBudove(d,x,z)) continue;
    const c=orto(x+nx,z+nz);
    if(!c) continue;
    const r=c>>16,g=c>>8&255,b=c&255;
    if(g<39 || g>221 || g>r*1.08+4 || b>r*1.52+9 || zelen(c)>.62) continue;
    vz.push(c);
  }
  if(vz.length<5) return;
  vz.sort((a,b)=>(a>>8&255)-(b>>8&255));
  let r=0,g=0,b=0,n=0;
  for(let i=Math.floor(vz.length*.42);i<vz.length*.92;i++){
    const c=vz[i];r+=c>>16;g+=c>>8&255;b+=c&255;n++;
  }
  // Příliš tmavou a příliš světlou střechu o kousek přiblížíme průměru, odstín zůstane.
  const jas=(r*.26+g*.59+b*.15)/n, k=Math.min(1+(128/jas-1)*.18,250*n/Math.max(r,g,b));
  const slozka=v=>omez(Math.round(v/n*k),0,255);
  return slozka(r)<<16|slozka(g)<<8|slozka(b);
}

// Obě části přípravy výřezu sdílejí test půdorysů. Po vytvoření masky
// obě pomocné mřížky uvolníme, do vykreslovacího vlákna se nepřenášejí.
const okoliDomu=new WeakMap();

// Uliční stromy mohou zakrývat i celou vozovku. Pod jejich korunou
// ponecháme ulici s krajem chodníku podle stejné osy jako v modelu.
function okrajeUlic(maska,roads) {
  for(const {p,w,trida,most,tunel,povrch,koleje} of roads || []) {
    if(most || tunel || koleje || povrch==='unpaved' || trida==='track' || w<3) continue;
    const r=w/2+(w>=5 ? 1.1 : .35);
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],[a,b]=p[i],dx=a-x,dz=b-z;
      const x0=Math.max(0,Math.ceil((Math.min(x,a)-r+511)/2));
      const x1=Math.min(511,Math.floor((Math.max(x,a)+r+511)/2));
      const z0=Math.max(0,Math.ceil((Math.min(z,b)-r+511)/2));
      const z1=Math.min(511,Math.floor((Math.max(z,b)+r+511)/2));
      if(x0>x1 || z0>z1) continue;
      const q=dx*dx+dz*dz || 1;
      // I u dlouhé úhlopříčky procházíme jen úzký pás kolem osy.
      const smer=dz ? dx/dz : 0, presah=r*(1+Math.abs(smer));
      for(let j=z0;j<=z1;j++){
        const v=j*2-511-z, stred=x+smer*v+511;
        const od=dz ? Math.max(x0,Math.ceil((stred-presah)/2)) : x0;
        const konec=dz ? Math.min(x1,Math.floor((stred+presah)/2)) : x1;
        for(let k=od;k<=konec;k++){
          const u=k*2-511-x, s=omez((u*dx+v*dz)/q,0,1);
          if((u-s*dx)**2+(v-s*dz)**2<=r*r) maska[j*512+k]=128;
        }
      }
    }
  }
}

// Textura po 2 m pokrývá nejbližší kilometr. Mezi vzorky družice
// se interpoluje síla odstínu, nikoli nová pozorování. Hodnota 128
// nechá původní povrch beze změny. Výslovná dlažba zůstává chráněná.
export function maskaZahrad(data,kod){
  const {size,step,uziti,orto}=data;
  const {ton,kryte}=okoliDomu.get(data) || {};
  okoliDomu.delete(data);
  if(!orto && !ton) return;
  const maska=new Uint8Array(512*512).fill(128);
  const c=(size**2-1)/2;
  let zmen=0;
  for(let i=0;i<maska.length;i++) {
    const x=(i%512)*2-511,z=Math.floor(i/512)*2-511;
    const a=x/step,b=z/step;
    if(Math.max(Math.abs(a),Math.abs(b))>(size-1)/2) continue;
    const k=c+Math.round(a)+size*Math.round(b);
    const t=kod[k],u=uziti?.[k];
    if(t!==30 && t!==50 && t!==41 || u===AREAL || u===HRISTE || kryte?.[k]) continue;
    const v=orto ? zelen(orto(x,z)) : undefined;
    const dvur=t!==41 && u!==ZAHRADA && u!==PARK && u!==LOUKA;
    if(v!=null){
      if(v>.44) maska[i]=128+Math.min(127,(v-.44)*310);
      else if(v<.18 && dvur) maska[i]=52+420*v;
    }else if(ton && Number.isFinite(ton[k])){
      const m=Math.floor(a),n=Math.floor(b),j=c+m+size*n;
      const f=a-m,g=b-n;
      const s=(1-g)*((1-f)*ton[j]+f*ton[j+1])+g*((1-f)*ton[j+size]+f*ton[j+size+1]);
      if(s>.37) maska[i]=128+(s-.37)*125;
      else if(s<.17 && dvur && t===50) maska[i]=82+s*270;
    }
    if(maska[i]!==128) zmen++;
  }
  if(!zmen) return;
  okrajeUlic(maska,data.roads);
  return maska;
}

export function upravPokryv(data,kod,strecha,profil) {
  const {size,step,heights,uziti,orto,rgb,meta}=data, osa=(size-1)/2;
  let zmen=0, sad=0, mezery=0;
  const kryte=new Uint8Array(kod.length);
  for(let i=0;i<kod.length;i++){
    const x=(i%size-osa)*step,z=(Math.floor(i/size)-osa)*step;
    if(strecha(x,z)>heights[i]+.5) kryte[i]=1;
  }
  const ton=rgb && zelenNaSnimku(rgb,kod,kryte);
  if(ton || orto) okoliDomu.set(data,{ton,kryte});
  else okoliDomu.delete(data);
  function sousedi(i) {
    let pocet=0;
    const sloupec=i%size;
    for(let a=-2;a<=2;a++) for(let b=Math.max(-2,-sloupec);b<=Math.min(2,size-1-sloupec);b++){
      pocet+=kryte[i+a*size+b]||0;
    }
    return pocet;
  }
  const koruna=data.koruna;
  // Bez výšek korun rozhodne o stromech v parku souvislá plocha na mapě pokryvu.
  const les=koruna ? null : kod.map(t=>t===10);
  const souvisly=i=>les?.[i-1] && les[i+1] && les[i-size] && les[i+size];
  function obruba(x,z) {
    let pocet=0;
    for(const h of [koruna(x-3,z),koruna(x+3,z),koruna(x,z-3),koruna(x,z+3)]){
      if(h>=3) pocet++;
      else if(h!==0) return;
    }
    return pocet;
  }
  for(let i=0;i<kod.length;i++) {
    const t=kod[i],u=uziti?.[i];
    if(heights[i]<=0 || t===80 || t===102 || t===101 || t===70 || t===95 || kryte[i]) continue;
    const x=(i%size-osa)*step,z=(Math.floor(i/size)-osa)*step;
    if(t===41 || u===SAD){kod[i]=41;sad++;continue;}
    const zahrada=u===ZAHRADA || u===PARK || u===LOUKA;
    if(!zahrada && t!==50 && u!==BYDLENI && u!==HRISTE && !(t===10 && u!==LES && koruna)) continue;
    const podil=zelenost(orto,x,z,Number.isFinite(ton?.[i]) ? ton[i] : undefined);
    if(u===HRISTE){kod[i]=podil<.16?50:30;continue;}
    if(zahrada){
      // Ze stromu u cesty se nemá stát hustý les. Na okrajích zachováme
      // souvislé porosty doložené i ze sousedních pixelů výškové mapy.
      const vyska=t===10 ? data.koruna?.(x,z) : 0;
      if(u===PARK && t===10 && (souvisly(i) || vyska>=5 &&
          data.koruna(x-5,z)>=3 && data.koruna(x+5,z)>=3 &&
          data.koruna(x,z-5)>=3 && data.koruna(x,z+5)>=3)) continue;
      kod[i]=30;
    }else if(t===10 && u!==LES && koruna && podil!=null){
      // Souhrnná třída lesa může v ulici zahrnout i otevřený dvůr.
      // Jen pět platných nul potvrzuje mezeru. Les mimo zástavbu
      // necháme beze změny, stejně jako chybějící výškový blok.
      if(koruna(x,z)===0 && (u===BYDLENI || u===AREAL || sousedi(i)>=3) && obruba(x,z)===0){
        if(podil<.18) kod[i]=50;
        else if(podil>.43) kod[i]=30;
        if(kod[i]!==t) mezery++;
      }
    }else if(t===50 || !t){
      // Koruna v jednom bodě ještě nedokazuje trávník. U smíšeného
      // pixelu vyžadujeme i barvu a sousední vzorky výšky.
      if(u!==AREAL && (podil>=.56 ||
          podil>=.29 && koruna?.(x,z)>=3 && obruba(x,z)>=2)) kod[i]=30;
      else if(u===BYDLENI && (podil==null && !rgb?.[i] || podil>.28) &&
          !['sucho','led','tundra'].includes(profil.pas) && sousedi(i)<=6) kod[i]=30;
    }
    if(t===50 && kod[i]===30) zmen++;
  }
  if(meta){meta.ortofoto=!!orto;meta.zdrojOrtofota=orto?.zdroj;meta.travniky=zmen;meta.sady=sad;meta.mezeryKorun=mezery;}
  profil.sady=sad>0;
}
