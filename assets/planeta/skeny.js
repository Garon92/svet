// Relativní barva s okluzí a dvojice sklonů s drsností z ambientCG (CC0).
// Textury nemají vlastní světlo a neobsahují vyfotografované budovy.
import * as T from '../vendor/three-187/three.module.js';

// Trávník, lesní půda, písek, kámen, omítka, cihly, asfalt, dlažba, štěrk a udusaná hlína.
const DRUHU=10;
let pixely;
async function nacti() {
  const url=new URL('../../data/planeta/povrchy.bin',import.meta.url);
  url.search=new URL(import.meta.url).search;
  const r=await fetch(url);
  if(!r.ok) return;
  const b=new Uint8Array(await r.arrayBuffer());
  if(![83,86,80,1,128,1,2*DRUHU,0].every((v,i)=>b[i]===v)) return;
  const obraz=await createImageBitmap(new Blob([b.subarray(8)],{type:'image/webp'}));
  try{
    if(obraz.width!==384||obraz.height!==768*DRUHU) return;
    // Krátké plátno i na telefonech s limitem 4096 px na stranu.
    const g=document.createElement('canvas');
    g.width=g.height=384;
    const c=g.getContext('2d',{willReadFrequently:true});
    const pole=new Uint8Array(384*384*8*DRUHU);
    for(let i=0;i<2*DRUHU;i++){
      c.drawImage(obraz,0,384*i,384,384,0,0,384,384);
      pole.set(c.getImageData(0,0,384,384).data,i*384*384*4);
    }
    return pole;
  }finally{obraz.close();}
}

export function skeny() {
  const vychozi=new T.DataArrayTexture(new Uint8Array(8*DRUHU).fill(128),1,1,2*DRUHU);
  vychozi.needsUpdate=true;
  const detaily={value:vychozi}, sila={value:0};
  let hotovo=false;
  if(globalThis.document && globalThis.createImageBitmap){
    pixely??=nacti().catch(()=>undefined);
    pixely.then(pole=>{
      if(!pole||hotovo) return;
      const t=new T.DataArrayTexture(pole,384,384,2*DRUHU);
      t.wrapS=t.wrapT=T.RepeatWrapping;
      t.generateMipmaps=true;
      t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter;
      t.anisotropy=4;
      t.needsUpdate=true;
      detaily.value=t;
      sila.value=1;
      vychozi.dispose();
    });
  }
  return {detaily,sila,zrus(){hotovo=true;detaily.value.dispose();}};
}

export const povrchSkenu=`
vec2 sklonSkenu=vec2(0.);
vec2 sourSkenu=misto.xz+posun;
float vahaSkenu=zapniSkeny*(1.-smoothstep(26.,103.,dal));
float vrstvaSkenu=0.;
float metrySkenu=2.1;
// Průměrný jas skenu. Štěrk má tmavé štěrbiny, zblízka by jinak cesta potemněla.
float stredSkenu=.502;
float bezOdstinu=0.;
vec2 posunSkenu=vec2(0.), druhySkenu=vec2(0.);
float podilSkenu=0.;
#ifdef STAVBY
  if(patro.x>=0. || patro.x== -6.){
    vec3 nPlochy=normalize(vNormal*mat3(viewMatrix));
    float materialZdi=floor(mod(floor(naStene.z+.5),64.)*.5);
    bool cihly=materialZdi==2. || materialZdi==11. || materialZdi==27.;
    sourSkenu=vec2(dot(sourSkenu,vec2(nPlochy.z,-nPlochy.x)), -misto.y);
    vrstvaSkenu=patro.x== -6. ? 3. : cihly ? 5. : 4.;
    metrySkenu=cihly ? 2.4 : 2.;
    if(cihly) sourSkenu.y*=2.;
    vahaSkenu*=mapaLesku>.03 ? 0. : cihly ? .69 : .48*zrnoZdi;
    // Hladký štuk si vystačí s jednou texturou. Dva další vzorky by na něm nebyly vidět.
    if(vahaSkenu<.1) vahaSkenu=0.;
  }else if(skenPlotu>0.){
    vec3 nPlochy=normalize(vNormal*mat3(viewMatrix));
    vrstvaSkenu=skenPlotu; metrySkenu=skenPlotu==5. ? 2.4 : 2.;
    sourSkenu=vec2(dot(sourSkenu,vec2(nPlochy.z,-nPlochy.x)), -misto.y*(skenPlotu==5. ? 2. : 1.));
    vahaSkenu*=skenPlotu==5. ? .69 : skenPlotu==3. ? .6 : .48;
  }else if(patro.x> -3.4 && patro.x< -2.6 || abs(patro.x+65.)<.48 || abs(patro.x+69.)<.48){
    vrstvaSkenu=6.; metrySkenu=2.5;
  }else if(patro.x> -4.4 && patro.x< -3.6){
    // Kostky mají vlastní sken, betonu stačí zrno omítky a asfaltu vozovka.
    vrstvaSkenu=vzorChodniku==1. ? 4. : vzorChodniku==2. ? 6. : 7.; metrySkenu=vzorChodniku==1. ? 3.4 : 2.65;
    vahaSkenu*=vzorChodniku<.5 ? .58 : vrstvaSkenu==7. ? .2 : .62;
  }else if(patro.x> -80.5 && patro.x< -78.5){
    // Štěrk a udusaná hlína. Sken se po dvou metrech opakuje, jeho kusy se proto posouvají.
    vrstvaSkenu=patro.x> -79.5 ? 8. : 9.;
    vahaSkenu*=silaSterku;
    float kus=noise2(sourSkenu/7.)*7.;
    posunSkenu=sin(vec2(3.,7.)*floor(kus));
    druhySkenu=sin(vec2(3.,7.)*(floor(kus)+1.));
    podilSkenu=smoothstep(.3,.7,fract(kus));
  }else vahaSkenu=0.;
#else
  float druhPudy=kryt.x+.25*(stred.r-.5);
  // Beton má zrno omítky, asfalt vozovky, hlína a štěrk svůj. Kostky a dlaždice mají vlastní sken.
  float zpevnena=druhZeme==1. || druhZeme==8. ? 4. : druhZeme==2. ? 6. : druhZeme==3. ? 9. : druhZeme==5. ? 8. : 7.;
  vrstvaSkenu=svah>.52 ? 3. : dlazba>.46 ? zpevnena : pisek>.48 ? 2. : druhPudy<-.41 ? 1. : 0.;
  // Skálu promítneme ze strany, ke které je nejvíc obrácená. Pevná rovina by
  // na některých svazích natáhla sken do šikmých čar.
  vec3 vProstoru=vec3(sourSkenu.x,misto.y,sourSkenu.y), poX=dFdx(vProstoru), poY=dFdy(vProstoru);
  vec3 smerSkaly=abs(kolmice)+vec3(.16*(stred.r-.5),0.,.16*(stred.b-.5));
  int osaSkaly=smerSkaly.y>max(smerSkaly.x,smerSkaly.z) ? 1 : smerSkaly.x>smerSkaly.z ? 0 : 2;
  if(vrstvaSkenu==3.){
    sourSkenu=osaSkaly==1 ? vProstoru.xz : osaSkaly==0 ? vProstoru.zy : vProstoru.xy;
    metrySkenu=3.7;
  }else if(vrstvaSkenu==7.){
    metrySkenu=2.65; vahaSkenu*=druhZeme<.5 ? .58 : .2;
  }else if(vrstvaSkenu==4. || vrstvaSkenu==6.){
    metrySkenu=vrstvaSkenu==4. ? 3.4 : 2.5; vahaSkenu*=.62;
  }else{
    // Sken se po pár metrech opakuje. Půda se proto dělí na nepravidelné kusy, každý ho má
    // jinak posunutý a sousední se prolnou. Pokřivené souřadnice by z hlíny udělaly mramor.
    float kus=textureLod(zrno,plan/47.,2.5).g*17.;
    posunSkenu=sin(vec2(3.,7.)*floor(kus));
    druhySkenu=sin(vec2(3.,7.)*(floor(kus)+1.));
    podilSkenu=smoothstep(.32,.68,fract(kus));
    metrySkenu=vrstvaSkenu==1.?3.1:2.1;
  }
  vahaSkenu*=(1.-poprasek)*(1.-.53*pole)*(1.-.45*bilaZem);
  bezOdstinu=bilaZem;
  if(vrstvaSkenu==3.){
    // Jediný sken má lišejník a růžovou žulu. Na poušti ani na sněhu nerostou.
    float bila=smoothstep(.42,.64,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
    bezOdstinu=max(.6,max(bila,bilaZem));
    vahaSkenu*=1.-.6*bila;
  }
#endif
if(vrstvaSkenu>7.5){ metrySkenu=vrstvaSkenu==8. ? 1.5 : 2.2; stredSkenu=vrstvaSkenu==8. ? .436 : .473; }
sourSkenu/=metrySkenu;
vec2 dxSkenu=dFdx(sourSkenu), dySkenu=dFdy(sourSkenu);
#ifndef STAVBY
  // Na rozhraní dvou průmětů by rozdíl souřadnic vybral rozmazanou úroveň.
  if(vrstvaSkenu==3.){
    dxSkenu=(osaSkaly==1 ? poX.xz : osaSkaly==0 ? poX.zy : poX.xy)/metrySkenu;
    dySkenu=(osaSkaly==1 ? poY.xz : osaSkaly==0 ? poY.zy : poY.xy)/metrySkenu;
  }
#endif
if(vahaSkenu>.002){
  vec2 kdeSkenu=sourSkenu+(podilSkenu<.99 ? posunSkenu : druhySkenu);
  vec3 odraz=textureGrad(skenyPovrchu,vec3(kdeSkenu,vrstvaSkenu*2.),dxSkenu,dySkenu).rgb;
  vec3 slozky=textureGrad(skenyPovrchu,vec3(kdeSkenu,vrstvaSkenu*2.+1.),dxSkenu,dySkenu).rgb;
  if(podilSkenu>.01 && podilSkenu<.99){
    odraz=mix(odraz,textureGrad(skenyPovrchu,vec3(sourSkenu+druhySkenu,vrstvaSkenu*2.),dxSkenu,dySkenu).rgb,podilSkenu);
    slozky=mix(slozky,textureGrad(skenyPovrchu,vec3(sourSkenu+druhySkenu,vrstvaSkenu*2.+1.),dxSkenu,dySkenu).rgb,podilSkenu);
  }
  odraz=mix(odraz,vec3(dot(odraz,vec3(.2126,.7152,.0722))),bezOdstinu);
  diffuseColor.rgb*=max(vec3(.29),1.+(odraz-stredSkenu)*2.22*vahaSkenu);
  sklonSkenu=(slozky.rg-.502)*vec2(1.,-1.)*1.35*vahaSkenu;
  mapaLesku+=.054*(1.-slozky.b)*vahaSkenu;
}
`;

export const normalySkenu=`
if(dot(sklonSkenu,sklonSkenu)>.00001){
  vec3 tecna=bx*dxSkenu.x+by*dySkenu.x;
  vec3 druha=bx*dxSkenu.y+by*dySkenu.y;
  vec3 posunN=sklonSkenu.x*tecna/max(.0000001,length(tecna))+sklonSkenu.y*druha/max(.0000001,length(druha));
  normal=normalize(normal+sign(jakobian)*posunN);
}
`;
