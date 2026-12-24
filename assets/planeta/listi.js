// Materiál listí, kůry a trávy. Vzdálené koruny skládá z pár velkých trsů, koruny
// zblízka z větviček (koruny-zblizka.js). Vítr, sezóna, sníh i barva ze snímku jsou
// pro obojí stejné, proto se strom při přiblížení nepohne ani nezmění odstín.
import * as T from '../vendor/three-187/three.module.js';
import { atlasListi, opadKoruny, vetvicky, zimniKoruna } from './vegetace.js?v=b0e06344';
import { atlasVetvi, kvetouci, PROLNUTI } from './koruny-zblizka.js?v=b0e06344';
import { KURA, RADY, SIRKA, SLOUPCE, VETVE, VYSKA } from './vetve-atlas.js?v=b0e06344';
import { snimekKoruny } from './letecky-kresba.js?v=b0e06344';
import { lezici } from './snih.js?v=b0e06344';
import { sOparem } from './opar.js?v=b0e06344';

const promenne='uniform sampler2D vetvicky; uniform vec3 sezona; uniform vec2 smerVetru; uniform vec4 snih, blizko; varying vec3 mistoListu; varying float snihKoruny, opadavost, viditelnost, prusvit, mezera; uniform float dosah;\n';
const vstupy='attribute vec4 opada, obal; attribute float zblizka; uniform float cas, vitr, prales;\n';
const jeKura=uv=>`${uv}.x<${(KURA/SIRKA).toFixed(5)} && ${uv}.y>${(1-KURA/VYSKA).toFixed(5)}`;
const jeKvet=uv=>`floor(${uv}.x*${SLOUPCE}.)==${VETVE.kvety%SLOUPCE}. && floor(${uv}.y*${RADY}.)==${RADY-1-Math.floor(VETVE.kvety/SLOUPCE)}.`;
// Bílé, růžové až purpurové, fialové, červené a žluté až oranžové květy.
const barvyKvetu=`uniform vec2 kvetouci;
vec3 barvaKvetu(float q){
  return q<.28 ? vec3(.89,.85,.75) : q<.52 ? mix(vec3(.72,.17,.32),vec3(.57,.006,.15),kvetouci.y)
    : q<.7 ? mix(vec3(.21,.11,.48),vec3(.64,.02,.21),kvetouci.y) : q<.86 ? vec3(.6,.014,.01) : mix(vec3(.89,.64,.1),vec3(.89,.22,.014),kvetouci.y);
}
`;
const rastr='fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))';
// Podrobná a vzdálená koruna se střídají po kouscích velkých jako list, ukotvených v koruně.
// Pravidelná mřížka bodů na obrazovce by byla na stromech ve střední vzdálenosti vidět.
const kousek='fract(sin(dot(floor(mistoListu*9.),vec3(7.87,14.61,18.3)))*987.)';

// Poloha listu ve větru a tvar, kterým se strom liší od sousedů. Stejný výpočet
// potřebuje i stínová mapa, jinak by koruna házela stín vedle sebe.
const zakladStromu=`
      vec3 kmen=instanceMatrix[3].xyz;
      vec2 tok=vec2(dot(smerVetru,instanceMatrix[0].xz),dot(smerVetru,instanceMatrix[2].xz));
      tok/=max(length(tok),.01);
      float faze=cas*1.54-dot(kmen.xz,smerVetru)*.42;
      #ifdef USE_INSTANCING_COLOR
        float los=fract(103.7*instanceColor.r+29.7*instanceColor.g);
      #else
        float los=.5;
      #endif
      float tvar=position.y*.29+6.283*los, vzdKmene=distance(blizko.xy,(modelMatrix*vec4(kmen,1.)).xz);
      opadavost=opada.x==-1.?1.:max(0.,opada.x);
      // Malá část stromů, hlavně duby a buky, drží hnědé listí do jara.
      if(los<.07 && opada.x>=0.) opadavost*=.5;
      opadavost*=opadStromu(los,sezona);`;
const tvarStromu=`
        if(obal.y>0.) {
          // Změřené nasazení koruny, šířka dolních větví a vrcholu.
          // Stejně jako listí se mění i kůra, aby zůstaly větve spojené.
          float vyska=opada.w>0.?12.:2.;
          float y=position.y/vyska;
          float u=(y-opada.w)/(1.-opada.w);
          transformed.y=vyska*(u>=0.?mix(obal.w,1.,u):y*obal.w/max(.01,opada.w));
          transformed.xz*=1.+(obal.x-1.)*(1.-smoothstep(.0,.48,u))+(obal.y-1.)*smoothstep(.52,1.,u);
        }else{
          transformed.xz+=position.y*vec2(.085*sin(tvar*.41),.072*cos(tvar*.33+los));
          transformed.xz*=1.+.139*vec2(cos(tvar),sin(tvar*.63));
        }
        // Kmeny v nižším patře se odklánějí za světlem. U paty
        // zůstává síť na svém místě kvůli kolizím a kořenům.
        if(prales>.5 && obal.y<=0.){
          float koruna=smoothstep(3.,11.,position.y);
          float semenac=1.-smoothstep(.42,1.3,length(instanceMatrix[1].xyz));
          transformed.xz+=koruna*(.4+1.24*semenac)*vec2(sin(29.*los),cos(19.*los));
          transformed.xz*=1.+koruna*.22*sin(14.7*los);
          transformed.y+=koruna*(position.y-11.)*.23*cos(10.*los);
        }
        transformed.xz+=tok*vitr*.00135*position.y*position.y*sin(faze+position.z*.33);
        transformed.y+=vitr*.0043*position.y*sin(faze*2.7+position.x*2.4);`;
// Holý strom kreslí zblízka i zdálky vzdálený model s větvičkami bez listí.
const vymena=blizke=>`
      float mezBlizko=opada.x<0.?blizko.w:blizko.z, prolnuti=opada.x<0.?${PROLNUTI[1]}.:${PROLNUTI[0]}.;`+(blizke ? `
      viditelnost=smoothstep(mezBlizko-prolnuti,mezBlizko,vzdKmene);
      if(viditelnost>=1. || opadavost*sezona.z>.58) transformed=vec3(0.,1.,0.);
      // Špičky větviček se ve větru chvějí víc než jejich pata.
      else transformed.y+=vitr*.03*fract(uv.y*${RADY}.)*sin(cas*5.3+dot(position,vec3(2.1,1.3,2.7)));` : `
      if(zblizka>.5 && mezBlizko>0. && opadavost*sezona.z<=.58) {
        viditelnost=min(viditelnost,smoothstep(mezBlizko-prolnuti,mezBlizko,vzdKmene));
        if(viditelnost<=0.) transformed=vec3(0.,1.,0.);
      }`);

function vrchol(blizke) { return `
      #include <begin_vertex>
      ${zakladStromu}
      ${snimekKoruny.zapis}
      // Keř stojí na snímku často ve stínu stromu vedle. Celý kvůli tomu nezčerná.
      if(opada.x<0.) tonKoruny.rgb*=max(1.,.74/max(.05,dot(tonKoruny.rgb,vec3(.25,.65,.1))));
      mistoListu=position;
      // Suché listy palem jsou hnědé, ať je na leteckém snímku kolem nich cokoli.
      if(color.r>color.g*1.2) tonKoruny=vec4(vec3(dot(tonKoruny.rgb,vec3(.25,.65,.1))),0.);
      // Odstín listí patří koruně. Kůra se strom od stromu liší hlavně jasem.
      if(${blizke ? jeKura('uv') : 'uv.x>.5 && uv.x<.584 && uv.y>.416 && uv.y<.5'})
        vColor.rgb=color.rgb*mix(instanceColor.rgb,vec3(dot(instanceColor.rgb,vec3(.34,.5,.16))),.85);
      // Z holých větví sníh brzy opadá, na jehličí a v hustém keři se udrží.
      snihKoruny=max(snih.y,leziSneh(kmen.y)*mix(.62,.14,clamp(opadavost,0.,1.)));
      prusvit=clamp(dot(opada.yz,sezona.xy),0.,1.);
      mezera=obal.z;
      viditelnost=1.;
      if(opada.x<0.) {
        float vzd=distance(cameraPosition,(modelMatrix*vec4(kmen,1.)).xyz);
        viditelnost=1.-smoothstep(.64*dosah,dosah,vzd);
      }
      ${blizke ? '' : `if(uv.x>.502 && uv.x<.582 && uv.y<.41) {
        transformed.xz*=1.04-.33*sezona.z;
        vColor.rgb*=mix(vec3(1.),vec3(.83,.78,.58),sezona.z);
        transformed.y*=1.-sezona.z*.49;
        transformed.xz+=tok*.138*vitr*max(0.,transformed.y)*sin(faze*1.63);
      } else`} {
        ${tvarStromu}
        if(prales>.5 && obal.y<=0.) vColor.rgb*=mix(vec3(1.),vec3(.69,.85,.82)+vec3(.23,.12,.17)*sin(30.*los),smoothstep(3.,11.,position.y));
      }
      ${vymena(blizke)}
      ${blizke ? `if(${jeKvet('uv')}) {
        if(fract(los*7.13)>kvetouci.x*(1.-.8*sezona.y)) transformed=vec3(0.,1.,0.);
        vColor.rgb=barvaKvetu(fract(los*31.7))*mix(.9,1.1,fract(uv.x*37.));
      }` : ''}
    `; }

function kresba(blizke) { return `#include <map_fragment>
      ${blizke ? `if(viditelnost>.0 && viditelnost*1.5-.5>${kousek}) discard;`
        : `if(viditelnost<1. && min(1.,viditelnost*1.5)<=(length(vViewPosition)<70. ? ${kousek} : ${rastr})) discard;`}
      ${blizke ? `bool kura=${jeKura('vMapUv')}, kvet=${jeKvet('vMapUv')};
      diffuseColor.rgb/=max(.12,sampledDiffuseColor.a);
      // Zmenšená úroveň textury drobné listy rozmaže pod práh a koruna by zdálky prořídla.
      vec2 bodyX=dFdx(vMapUv)*vec2(${SIRKA}.,${VYSKA}.), bodyY=dFdy(vMapUv)*vec2(${SIRKA}.,${VYSKA}.);
      float uroven=max(0.,.5*log2(max(dot(bodyX,bodyX),dot(bodyY,bodyY))));
      diffuseColor.a=kura ? 1. : min(1.,diffuseColor.a*(1.+.2*uroven));` : `diffuseColor.rgb/=max(.36,diffuseColor.a);
      bool kura=vMapUv.x>.50 && vMapUv.x<.584 && vMapUv.y>.416 && vMapUv.y<.5;
      const bool kvet=false;`}
      // Při průchodu korunou nesmí jediný lístek zaplnit celý výhled.
      float vzdListu=length(vViewPosition);
      if(!kura && vzdListu<2.1){
        float pruchod=smoothstep(.57,2.1,vzdListu);
        if(pruchod<${rastr}) discard;
      }
      if(kura){
        float vraska=sin(vMapUv.x*3564.+sin(mistoListu.y*4.)+.4*cos(16.*mistoListu.y+vMapUv.x*242.));
        float sul=fract(sin(dot(floor(mistoListu*vec3(31.,9.,25.)),vec3(7.87,14.61,18.3)))*987.);
        float kresba=.94+.15*vraska+.16*(sul-.5)-.24*smoothstep(.83,1.,vraska);
        diffuseColor.rgb*=mix(kresba,1.,smoothstep(15.,52.,length(vViewPosition)));
      }
      float zima=kura ? 0. : opadavost*sezona.z;
      ${blizke ? 'const bool bezListi=false, holaKoruna=false; const float shluk=1.;' : zimniKoruna}
      if(!kura && !holaKoruna && !kvet){
        ${snimekKoruny.listi}
        float odchylka=.5+.5*sin(mistoListu.y*2.+mistoListu.z*1.17);
        float podzim=opadavost*sezona.y;
        vec3 zbarveni=mix(vec3(2.23,.56,.34),vec3(2.81,1.14,.42),odchylka);
        diffuseColor.rgb*=mix(vec3(1.),zbarveni,podzim);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.22,.54),sezona.x);
        if(mezera>.03 || prusvit>.03 || zima>.03) {
          // Odpadávají celé lístky podle náhodného odstínu v atlasu.
          // Plynulá změna podél větví rozbije opakování téhož trsu.
          float trs=(sampledDiffuseColor.g-.28)*1.74
            +.14*sin(dot(mistoListu,vec3(3.71,1.53,5.49))+.8*cos(mistoListu.y*3.1));
          float ubytek=max(max(mezera*.35,min(.62,1.1*zima)),.992*(1.-pow(1.-prusvit,1.51)));
          if(trs<ubytek || diffuseColor.a<.31+max(.37*mezera,.52*prusvit)) discard;
        }
        if(zima>.01 && !bezListi && diffuseColor.a < .31+.4*zima+.045*odchylka) discard;
        // V dálce zbude z holé koruny řídký závoj, mezi trsy prosvítá obloha.
        if(bezListi && shluk<.3+.16*odchylka) discard;
      }
    `; }

const barvyListu=`#include <color_fragment>
      // Až po vlastní zeleni stromu, jinak by větvičky i sníh zůstaly zelené.
      if(!kura){
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.117,.075),.74*prusvit);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.172,.112,.066)*(.7+.6*sampledDiffuseColor.g),bezListi ? 0. : min(1.,zima*1.8));
        if(bezListi) diffuseColor.rgb=mix(vec3(.112,.09,.074)*(.82+.4*sampledDiffuseColor.g),vec3(.2,.172,.15)*(.7+.6*sampledDiffuseColor.g),smoothstep(30.,110.,vzdListu));
        diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(sampledDiffuseColor.g),snihKoruny*abs(vNormal.y)*.86);
      }
    `;

// List proti slunci svítí žlutozeleně, i odvrácená strana koruny proto není černá.
const prosvitListi=T.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;',
  `float kSlunci = dot( geometryNormal, directLight.direction );
	vec3 irradiance = ( saturate( kSlunci * .86 + .14 ) + vec3( .42, .46, .16 ) * saturate( .25 - kSlunci ) ) * directLight.color;`);
if(!prosvitListi.includes('kSlunci')) throw new Error('Změnil se výpočet světla v Three.js.');

// u = { cas, vitr, smerVetru, dosah, sezona, snih, blizko }
export function materialyListi(u, snimek, vzduch, prales, uspora, pas) {
  const vetve={value:vetvicky()};
  const spolecne={...u,vetvicky:vetve,prales:{value:prales?1:0},kvetouci:{value:new T.Vector2(...kvetouci(pas))}};
  function material(blizke) {
    const m=new T.MeshLambertMaterial({ map: blizke ? atlasVetvi() : atlasListi(), alphaTest: blizke ? .38 : .31, vertexColors: true, side: T.DoubleSide });
    // Běžné stromy a tráva nepotřebují další atribut pro každý vrchol.
    m.defaultAttributeValues={obal:[0,0,0,0],zblizka:[0]};
    m.alphaToCoverage=blizke && !uspora;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,spolecne,snimek);
      const zaklad=promenne+lezici('snih');
      shader.vertexShader=zaklad+snimekKoruny.vrchol+opadKoruny+vstupy+barvyKvetu+shader.vertexShader.replace('#include <begin_vertex>',vrchol(blizke));
      // Normály listí míří od středu trsu na obou stranách.
      shader.fragmentShader='varying vec4 tonKoruny;\n'+zaklad+shader.fragmentShader.replace('#include <map_fragment>',kresba(blizke))
        .replace('#include <color_fragment>',barvyListu)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      ${blizke ? 'normal*=faceDirection;' : 'if(vMapUv.y>.5 || vMapUv.x<.5 || vMapUv.x>.585) normal*=faceDirection;'}
    `);
      if(blizke) shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',prosvitListi);
      sOparem(shader,vzduch);
    };
    m.customProgramCacheKey=()=>'listi-'+blizke;
    return m;
  }
  // Ve stínu holého stromu jsou vidět jen větve.
  function stin(blizke,map) {
    const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:blizke ? .38 : .31,side:T.DoubleSide});
    m.defaultAttributeValues={obal:[0,0,0,0],zblizka:[0]};
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,spolecne);
      const zaklad=promenne;
      shader.vertexShader=zaklad+opadKoruny+vstupy+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${zakladStromu}
      snihKoruny=prusvit=mezera=0.; mistoListu=position; viditelnost=1.;
      ${tvarStromu}
      ${vymena(blizke)}`);
      shader.fragmentShader=zaklad+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      ${blizke ? `if(viditelnost>.5) discard;
      if(${jeKura('vMapUv')}) diffuseColor.a=1.;` : `if(viditelnost<=.5) discard;
      if(opadavost*sezona.z>.58 && vMapUv.y>.5) diffuseColor.a=min(1.,1.6*texture2D(vetvicky,vMapUv*2.).a);`}`);
    };
    m.customProgramCacheKey=()=>'stin-listi-'+blizke;
    return m;
  }
  const daleke=material(false), blizke=uspora ? null : material(true);
  const vse=[daleke,stin(false,daleke.map)];
  if(blizke) vse.push(blizke,stin(true,blizke.map));
  return {
    daleke, stinDalekych:vse[1], blizke, stinBlizkych:vse[3],
    zrus() { daleke.map.dispose(); blizke?.map.dispose(); vetve.value.dispose(); for(const m of vse) m.dispose(); },
  };
}
