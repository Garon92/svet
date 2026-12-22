// Relativní barva s okluzí a dvojice sklonů s drsností z ambientCG (CC0).
// Textury nemají vlastní světlo a neobsahují vyfotografované budovy.
import * as T from '../vendor/three-187/three.module.js';

let pixely;
async function nacti() {
  const url=new URL('../../data/planeta/povrchy.bin',import.meta.url);
  url.search=new URL(import.meta.url).search;
  const r=await fetch(url);
  if(!r.ok) return;
  const b=new Uint8Array(await r.arrayBuffer());
  if(![83,86,80,1,128,1,16,0].every((v,i)=>b[i]===v)) return;
  const obraz=await createImageBitmap(new Blob([b.subarray(8)],{type:'image/webp'}));
  try{
    if(obraz.width!==384||obraz.height!==6144) return;
    // Krátké plátno i na telefonech s limitem 4096 px na stranu.
    const g=document.createElement('canvas');
    g.width=g.height=384;
    const c=g.getContext('2d',{willReadFrequently:true});
    const pole=new Uint8Array(384*384*4*16);
    for(let i=0;i<16;i++){
      c.drawImage(obraz,0,384*i,384,384,0,0,384,384);
      pole.set(c.getImageData(0,0,384,384).data,i*384*384*4);
    }
    return pole;
  }finally{obraz.close();}
}

export function skeny() {
  const vychozi=new T.DataArrayTexture(new Uint8Array(64).fill(128),1,1,16);
  vychozi.needsUpdate=true;
  const detaily={value:vychozi}, sila={value:0};
  let hotovo=false;
  if(globalThis.document && globalThis.createImageBitmap){
    pixely??=nacti().catch(()=>undefined);
    pixely.then(pole=>{
      if(!pole||hotovo) return;
      const t=new T.DataArrayTexture(pole,384,384,16);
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
float bezOdstinu=0.;
#ifdef STAVBY
  if(patro.x>=0. || patro.x== -6.){
    vec3 nPlochy=normalize(vNormal*mat3(viewMatrix));
    float materialZdi=floor(mod(patro.x,32768.)/1024.);
    bool cihly=materialZdi==2. || materialZdi==11.;
    sourSkenu=vec2(dot(sourSkenu,vec2(nPlochy.z,-nPlochy.x)), -misto.y);
    vrstvaSkenu=patro.x== -6. ? 3. : cihly ? 5. : 4.;
    metrySkenu=cihly ? 2.4 : 2.;
    if(cihly) sourSkenu.y*=2.;
    vahaSkenu*=mapaLesku>.03 ? 0. : cihly ? .69 : .48;
  }else if(patro.x> -3.4 && patro.x< -2.6){
    vrstvaSkenu=6.; metrySkenu=2.5;
  }else if(patro.x> -4.4 && patro.x< -3.6){
    vrstvaSkenu=7.; metrySkenu=2.65;
    vahaSkenu*=.58;
  }else vahaSkenu=0.;
#else
  float druhPudy=kryt.x+.25*(stred.r-.5);
  vrstvaSkenu=svah>.52 ? 3. : dlazba>.46 ? 7. : pisek>.48 ? 2. : druhPudy<-.41 ? 1. : 0.;
  if(vrstvaSkenu==3.){
    sourSkenu=vec2(dot(sourSkenu,vec2(.6,.8)),misto.y*.96+dot(sourSkenu,vec2(.33,-.24)));
    metrySkenu=3.7;
  }else if(vrstvaSkenu==7.){
    metrySkenu=2.65; vahaSkenu*=.58;
  }else{
    // Pozvolná odchylka na půdě potlačí nápadné opakování vzoru do mřížky.
    sourSkenu+=1.38*stred.rb+.26*texture2D(zrno,sourSkenu/9.3).rb;
    metrySkenu=vrstvaSkenu==1.?3.1:2.1;
  }
  vahaSkenu*=(1.-poprasek)*(1.-.53*pole)*(1.-.45*bilaZem);
  bezOdstinu=bilaZem;
#endif
sourSkenu/=metrySkenu;
vec2 dxSkenu=dFdx(sourSkenu), dySkenu=dFdy(sourSkenu);
if(vahaSkenu>.002){
  vec3 odraz=textureGrad(skenyPovrchu,vec3(sourSkenu,vrstvaSkenu*2.),dxSkenu,dySkenu).rgb;
  vec3 slozky=textureGrad(skenyPovrchu,vec3(sourSkenu,vrstvaSkenu*2.+1.),dxSkenu,dySkenu).rgb;
  odraz=mix(odraz,vec3(dot(odraz,vec3(.2126,.7152,.0722))),bezOdstinu);
  diffuseColor.rgb*=max(vec3(.29),1.+(odraz-.502)*2.22*vahaSkenu);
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
