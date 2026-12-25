// Světlo ulice na autech a lidech ze skutečných modelů: stín domů, zastínění
// ulicí a lampy ze stejné mapy obrysů, jakou osvětlujeme domy. Auto pod
// řidičem přechází mezi výřezy mapy, hodnoty si proto bere z právě kreslené krajiny.
import { bezStinu } from './dlouhe-stiny.js?v=423d6fd3';
import { prameny } from './horizont.js?v=423d6fd3';

export const zdroje=['siluety','datumVysky','zakryti','detailSvetla','slunce','oparOblohy','noc','stropStinu','osaStinu','miraStinu','stredStinu','silaStinu'];
let okoli=null, vychozi=null;
const pocatek={value:null};
// Krajina se kreslí posunutá, aby byl hráč u počátku. Mapa světla se ptá v jejích metrech.
export const srovnejPocatek=T=>(grafika,scena)=>{ (pocatek.value||=new T.Vector3()).copy(scena.position).negate(); };
export function osvetli(svetla) { okoli=svetla; }
export const svetlaUlice=T=>okoli||nahradni(T);
function nahradni(T) {
  if(vychozi) return vychozi;
  const body=new T.DataTexture(new Uint8Array(4),1,1);
  body.needsUpdate=true;
  return vychozi={siluety:{value:body},datumVysky:{value:-9999},zakryti:{value:0},detailSvetla:{value:0},
    slunce:{value:new T.Vector3(.3,.8,.4).normalize()},oparOblohy:{value:new T.Color(.62,.72,.8)},noc:{value:0},...bezStinu()};
}
export function pridejSvetla(T,shader,svetla) {
  pocatek.value||=new T.Vector3();
  shader.uniforms.zPocatek=pocatek;
  for(const j of zdroje) shader.uniforms[j]=svetla[j];
}
// Kopie, která se před kreslením pokaždé naplní z krajiny kolem hráče.
export function svetlaRidice(T) {
  const svetla=Object.fromEntries(zdroje.map(j=>[j,{value:svetlaUlice(T)[j].value}]));
  return {svetla,obnov() { if(okoli) for(const j of zdroje) svetla[j].value=okoli[j].value; }};
}

export const ulice=`
uniform float noc;
uniform vec3 zPocatek;
varying vec4 zMisto;
varying vec3 zVenek, zUlice;
${prameny}
#define DALEKE_SVETLO (1.-mix(.97,.85,noc)*zUlice.x)
`;
// Po vrcholech stačí: stín domů, zastínění ulicí a světlo lamp.
export const uliceVrcholu=`
vec3 svetloUlice() {
  vec3 u=vec3(0.);
  float vDosahu=1.-smoothstep(222.,532.,zMisto.w);
  if(vDosahu>.01) {
    u.x=dlouhyStin(zMisto.xyz,zVenek,0.);
    vec3 z=zMisto.xyz+vec3(0.,.6,0.);
    u.y=clamp(.119*vDosahu*(odcloneni(z,vec2(3.1,0.))+odcloneni(z,vec2(-3.1,0.))+
      odcloneni(z,vec2(0.,3.1))+odcloneni(z,vec2(0.,-3.1))),0.,.39);
    if(noc>.03) u.z=texture2D(siluety,zMisto.xz/1602.50+.5).a*noc*vDosahu;
  }
  return u;
}
`;
export const ztlumUlici=`
  if(!blizkyStin) { reflectedLight.directDiffuse*=DALEKE_SVETLO; reflectedLight.directSpecular*=1.-zUlice.x; }
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.67,.75,.91),.47*zUlice.x)*(1.-zUlice.y);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.624,.288)*zUlice.z*(.54+.77*max(0.,zVenek.y));`;

// Kapota, střecha ani rameno nesmí stínit samy sebe. Stínová mapa má vzorky po
// šesti centimetrech, vlastní stín proto začíná o kousek dál od povrchu.
export const stinBezPruhu=(kolmo,hloubka)=>`#include <shadowmap_vertex>
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(worldPosition.xyz+shadowWorldNormal*${kolmo.toFixed(3)},1.);
  float kSvetlu=${hloubka.toFixed(3)}*length(vec3(directionalShadowMatrix[0][0][2],directionalShadowMatrix[0][1][2],directionalShadowMatrix[0][2][2]));
  #ifdef USE_REVERSED_DEPTH_BUFFER
    vDirectionalShadowCoord[0].z+=kSvetlu;
  #else
    vDirectionalShadowCoord[0].z-=kSvetlu;
  #endif
#endif`;
