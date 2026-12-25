// Materiál listí, kůry a trávy. Strom zblízka je z větviček (koruny-zblizka.js) na kmeni
// prostorového modelu, dál ho nahradí snímek na kartě (koruny-zdalky.js). Vítr, sezóna,
// sníh i barva z leteckého snímku jsou pro všechny stejné, proto se strom při přiblížení
// nepohne ani nezmění odstín.
import { stinKod } from './stin-kod.js?v=423d6fd3';
import * as T from '../vendor/three-187/three.module.js';
import { atlasListi, opadKoruny, vetvicky, zimniKoruna } from './vegetace.js?v=423d6fd3';
import { atlasVetvi, kvetouci, PROLNUTI } from './koruny-zblizka.js?v=423d6fd3';
import { hloubkaKarty, kresbaKarty, vrcholKarty } from './koruny-zdalky.js?v=423d6fd3';
import { KURA, RADY, SIRKA, SLOUPCE, VETVE, VYSKA } from './vetve-atlas.js?v=423d6fd3';
import { snimekKoruny } from './letecky-kresba.js?v=423d6fd3';
import { vetvickyHole } from './hole-koruny.js?v=423d6fd3';
import { lezici } from './snih.js?v=423d6fd3';
import { sOparem } from './opar.js?v=423d6fd3';

// TRSY jsou tráva a kapradí, KOSTRA kmen s větvemi, BLIZKE větvičky, VETVE holá koruna a KARTA snímek stromu.
const promenne='uniform sampler2D vetvicky; uniform vec3 sezona, blizko; uniform vec2 smerVetru, mezeKorun; uniform vec4 snih; varying vec3 mistoListu; varying float stinListi, snihKoruny, opadavost, viditelnost, prusvit, mezera; uniform float dosah;\n';
const vstupy='attribute vec4 opada, obal; attribute float zblizka; uniform float cas, vitr, prales, cervenyPodzim;\n';
const jeKura=uv=>`${uv}.x<${(KURA/SIRKA).toFixed(5)} && ${uv}.y>${(1-KURA/VYSKA).toFixed(5)}`;
const jeKvet=uv=>`floor(${uv}.x*${SLOUPCE}.)==${VETVE.kvety%SLOUPCE}. && floor(${uv}.y*${RADY}.)==${RADY-1-Math.floor(VETVE.kvety/SLOUPCE)}.`;
// Květů má keř v zahradě víc než v krajině. Záporná opada je keř, zlomek .5 divoký.
// Bílé, růžové až purpurové, fialové, červené a žluté až oranžové květy.
const barvyKvetu=`uniform vec2 kvetouci;
vec3 barvaKvetu(float q, bool divoky){
  // V krajině kvete bíle hloh a bez, žlutě kručinka a janovec, růžově šípek a vřes.
  if(divoky) return q<.5 ? vec3(.84,.82,.7) : q<.84 ? vec3(.8,.6,.09) : vec3(.68,.36,.46);
  return q<.28 ? vec3(.89,.85,.75) : q<.52 ? mix(vec3(.72,.17,.32),vec3(.57,.006,.15),kvetouci.y)
    : q<.7 ? mix(vec3(.21,.11,.48),vec3(.64,.02,.21),kvetouci.y) : q<.86 ? vec3(.6,.014,.01) : mix(vec3(.89,.64,.1),vec3(.89,.22,.014),kvetouci.y);
}
`;
const rastr='fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))';
// Podrobná a vzdálená koruna se střídají po kouscích velkých jako list, ukotvených v koruně.
// Pravidelná mřížka bodů na obrazovce by byla na stromech ve střední vzdálenosti vidět.
const kousek='fract(sin(dot(floor(mistoListu*9.),vec3(7.87,14.61,18.3)))*987.)';
// Kůra má v atlasu vzdálených stromů vlastní čtvereček.
const jeKmen='vMapUv.x>.5 && vMapUv.x<.584 && vMapUv.y>.416 && vMapUv.y<.5';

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
      float tvar=bod.y*.29+6.283*los, vzdKmene=distance(blizko,(modelMatrix*vec4(kmen,1.)).xyz+vec3(0.,opada.x<0.?.7:5.,0.));
      opadavost=opada.x<0. ? step(-1.9,opada.x) : opada.x;
      // Malá část stromů, hlavně duby a buky, drží hnědé listí do jara.
      if(los<.07 && opada.x>=0.) opadavost*=.5;
      opadavost*=opadStromu(los,sezona);`;
const tvarStromu=`
        if(obal.y>0.) {
          // Změřené nasazení koruny, šířka dolních větví a vrcholu.
          // Stejně jako listí se mění i kůra, aby zůstaly větve spojené.
          float vyska=opada.w>0.?12.:2.;
          float y=bod.y/vyska;
          float u=(y-opada.w)/(1.-opada.w);
          transformed.y=vyska*(u>=0.?mix(obal.w,1.,u):y*obal.w/max(.01,opada.w));
          transformed.xz*=1.+(obal.x-1.)*(1.-smoothstep(.0,.48,u))+(obal.y-1.)*smoothstep(.52,1.,u);
        }else{
          // Šířka koruny se mění s výškou, sklon ne. Kmen tak zůstane rovný i na kartě.
          transformed.xz*=1.+.139*vec2(cos(tvar),sin(tvar*.63));
          transformed.xz+=bod.y*vec2(.085*sin(.9+2.576*los),.072*cos(.8+3.073*los));
        }
        // Kmeny v nižším patře se odklánějí za světlem. U paty
        // zůstává síť na svém místě kvůli kolizím a kořenům.
        if(prales>.5 && obal.y<=0.){
          float koruna=smoothstep(3.,11.,bod.y);
          float semenac=1.-smoothstep(.42,1.3,length(instanceMatrix[1].xyz));
          transformed.xz+=koruna*(.4+1.24*semenac)*vec2(sin(29.*los),cos(19.*los));
          transformed.xz*=1.+koruna*.22*sin(14.7*los);
          transformed.y+=koruna*(bod.y-11.)*.23*cos(10.*los);
        }
        transformed.xz+=tok*vitr*.00135*bod.y*bod.y*sin(faze+bod.z*.33);
        transformed.y+=vitr*.0043*bod.y*sin(faze*2.7+bod.x*2.4);`;
// Kdo strom kreslí, rozhoduje vzdálenost kmene od kamery. Zblízka větvičky na kostře,
// holý strom celý kostra, dál karta. Přechod je pozvolný, oba se chvíli překrývají.
const vymena=druh=>`
      float mezBlizko=opada.x<0.?mezeKorun.y:mezeKorun.x, prolnuti=opada.x<0.?${PROLNUTI[1]}.:${PROLNUTI[0]}.;
      float odstup=smoothstep(mezBlizko-prolnuti,mezBlizko,vzdKmene);
      bool holy=opadavost*sezona.z>.58;`+({ blizke:`
      viditelnost=odstup;
      if(viditelnost>=1. || holy) transformed=vec3(0.,1.,0.);
      // Špičky větviček se ve větru chvějí víc než jejich pata.
      else transformed.y+=vitr*.03*fract(uv.y*${RADY}.)*sin(cas*5.3+dot(position,vec3(2.1,1.3,2.7)));`, kostra:`
      viditelnost=odstup;
      if(viditelnost>=1. || zblizka>.5 && (!holy || zblizka>1.5)) transformed=vec3(0.,1.,0.);`, vetve:`
      viditelnost=odstup;
      if(viditelnost>=1. || !holy) transformed=vec3(0.,1.,0.);`, karta:`
      viditelnost=min(viditelnost,odstup);
      if(viditelnost<=0. || holy) transformed=vec3(0.,1.,0.);`, hola:`
      viditelnost=min(viditelnost,odstup);
      if(viditelnost<=0. || !holy) transformed=vec3(0.,1.,0.);` }[druh] || '');

const naKarte=druh=>druh==='karta' || druh==='hola';
const bodStromu=druh=>naKarte(druh) ? 'vec3 bod=bodKarty(modelMatrix*instanceMatrix,position.xy); transformed=bod;' : 'vec3 bod=position;';

function vrchol(druh) { const blizke=druh==='blizke', karta=naKarte(druh); return `
      #include <begin_vertex>
      ${bodStromu(druh)}
      ${zakladStromu}
      ${snimekKoruny.zapis}
      // Keř stojí na snímku často ve stínu stromu vedle. Celý kvůli tomu nezčerná.
      // Na světlé louce zase nesmí zářit víc než tráva kolem.
      bool divoky=opada.x<0. && fract(-opada.x)>.25;
      if(opada.x<0.){ float j=max(.05,dot(tonKoruny.rgb,vec3(.25,.65,.1))); tonKoruny.rgb*=clamp(j,.74,1.08)/j; }
      mistoListu=bod;
      ${karta ? `${druh==='hola' ? 'vColor.rgb=vec3(1.);' : ''}
      kvetKarty=fract(los*7.13)>kvetouci.x*(divoky?.3:1.)*(1.-.8*sezona.y) ? vec3(-1.) : barvaKvetu(fract(los*31.7),divoky);` : `
      // Suché listy palem jsou hnědé, ať je na leteckém snímku kolem nich cokoli.
      if(color.r>color.g*1.2) tonKoruny=vec4(vec3(dot(tonKoruny.rgb,vec3(.25,.65,.1))),0.);
      // Odstín listí patří koruně. Kůra se strom od stromu liší hlavně jasem.
      if(${blizke ? jeKura('uv') : 'uv.x>.5 && uv.x<.584 && uv.y>.416 && uv.y<.5'})
        vColor.rgb=color.rgb*mix(instanceColor.rgb,vec3(dot(instanceColor.rgb,vec3(.34,.5,.16))),.85);`}
      // Každý strom se na podzim zbarví jinak: žlutě, oranžově, hnědě a javory červeně.
      if(sezona.y*opadavost>.01 && ${blizke ? '!('+jeKura('uv')+')' : karta ? 'true' : '!(uv.x>.5 && uv.x<.584 && uv.y>.416 && uv.y<.5)'}) {
        float druhPodzimu=fract(los*17.31);
        // Líska, bez i ostružiník žloutnou a hnědnou, červená svída nebo brslen je výjimka.
        if(divoky) druhPodzimu=druhPodzimu<.12 ? 0. : .45+.6*druhPodzimu;
        vColor.rgb*=mix(vec3(1.),druhPodzimu<cervenyPodzim ? vec3(1.02,.34,.62) : druhPodzimu<.62 ? vec3(1.02,1.12,.9) : druhPodzimu<.86 ? vec3(1.08,.76,.7) : vec3(.72,.62,.7),sezona.y*opadavost*(divoky?.62:1.));
      }
      // Z holých větví sníh brzy opadá, na jehličí a v hustém keři se udrží.
      snihKoruny=max(snih.y,leziSneh(kmen.y)*mix(.62,.14,clamp(opadavost,0.,1.)));
      prusvit=clamp(dot(opada.yz,sezona.xy),0.,1.);
      mezera=obal.z;
      viditelnost=1.;
      if(opada.x<0.) {
        float vzd=distance(cameraPosition,(modelMatrix*vec4(kmen,1.)).xyz);
        viditelnost=1.-smoothstep(.64*dosah,dosah,vzd);
      }
      {
        ${tvarStromu}
        if(prales>.5 && obal.y<=0.) vColor.rgb*=mix(vec3(1.),vec3(.69,.85,.82)+vec3(.23,.12,.17)*sin(30.*los),smoothstep(3.,11.,bod.y));
      }
      ${vymena(druh)}
      ${blizke ? `if(${jeKvet('uv')}) {
        if(fract(los*7.13)>kvetouci.x*(divoky?.3:1.)*(1.-.8*sezona.y)) transformed=vec3(0.,1.,0.);
        vColor.rgb=barvaKvetu(fract(los*31.7),divoky)*mix(.9,1.1,fract(uv.x*37.));
      }` : ''}
      // Vlastní koruna sebe nestíní, paprsek vychází až za jejím krajem.
      stinListi=dlouhyStin(vec3(kmen.x,(instanceMatrix*vec4(bod,1.)).y,kmen.z),vec3(0.),opada.x<0. ? 1. : 3.4*length(instanceMatrix[0].xyz));
    `; }

// Karta čte hotový snímek stromu: vlastní barvu listí a kůry, sklon a místa s květy.
const barvaKarty=druh=>`
${druh==='hola' ? '' : `      // Opadané a prosvítající listí chybí po chomáčích. Zbytek drží tvar koruny.
      chybiListi=opadavost*sezona.z>.03 || max(prusvit,mezera)>.03 ? clamp((max(max(mezera*.35,min(.62,1.1*opadavost*sezona.z)),.992*(1.-pow(1.-prusvit,1.51)))
        -.14*sin(dot(mistoListu,vec3(3.71,1.53,5.49))+.8*cos(mistoListu.y*3.1)))/.8,0.,1.) : 0.;`}
      Karta karta=ctiKartu();
      vec4 sampledDiffuseColor=vec4(karta.barva.rgb/max(.02,karta.barva.a),karta.barva.a);
      if(sampledDiffuseColor.a<.06) discard;
      ${druh==='hola' ? '' : `// Menší úroveň textury jemné větvičky rozmaže, koruna by zdálky prořídla.
      vec2 bodyX=dFdx(naSnimku.xy)*rozmerSnimku, bodyY=dFdy(naSnimku.xy)*rozmerSnimku;
      sampledDiffuseColor.a*=1.+.16*max(0.,.5*log2(max(dot(bodyX,bodyX),dot(bodyY,bodyY))));`}
      diffuseColor=vec4(sampledDiffuseColor.rgb,sampledDiffuseColor.a);
      float podilKury=${druh==='hola' ? '1.' : 'smoothstep(.2,.7,karta.kura)'}, jasListu=clamp(sampledDiffuseColor.g*4.2,0.,1.);
      bool kura=podilKury>.5, kvet=kvetKarty.r>=0. && karta.kvet>.3;
      // Dokud stojí prostorový kmen, karta ten svůj nekreslí, jinak by byly dva vedle sebe.
      // Holé větvičky ale nakreslit musí, prostorové se mezitím po kouscích ztrácejí.
      if(${druh==='hola' ? 'karta.kura>.75' : 'kura'} && viditelnost<.999 && length(vViewPosition)<70.) discard;
      if(kvet) diffuseColor.rgb=mix(diffuseColor.rgb,kvetKarty*(.7+.3*jasListu)/max(vColor.rgb,vec3(.01)),smoothstep(.3,.7,karta.kvet));
      diffuseColor.rgb*=mix(vec3(1.),mix(vColor.rgb,vec3(dot(vColor.rgb,vec3(.34,.5,.16))),.85)/max(vColor.rgb,vec3(.01)),podilKury);`;

// Sníh leží na větvičkách po hrstech, shora a na vnějších světlých koncích. Uvnitř
// koruny a zespodu je vidět zeleň, stejně jako na kartě.
const snihNaVetvi=`
float snihNaVetvi(float svit){
  float nahoru=(vec4(vNormal,0.)*viewMatrix).y, shora=dot(vNormal,vViewPosition)*nahoru;
  vec3 h=mistoListu*3.1;
  float hrst=sin(h.x+1.7*sin(h.y*1.3+h.z))+sin(h.z*1.4+1.9*sin(h.x*.9-h.y));
  return abs(nahoru)*smoothstep(.05,.62,svit)*(.9+.16*hrst)*(shora<0. ? .35 : 1.);
}
`;
// Holé větvičky na ploškách, které vyrůstají z větví. Tenčí než bod obrazovky zprůhlední.
const holeVetve=`
      bool bezListi=vMapUv.y>.5, holaKoruna=bezListi;
      if(holaKoruna) {
        float zHrany=abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)));
        diffuseColor.a=min(1.,1.25*texture2D(vetvicky,vec2(vMapUv.x,vMapUv.y*2.-1.)).a)*smoothstep(.05,.3,zHrany);
      }`;
function kresba(druh) { const blizke=druh==='blizke', karta=naKarte(druh), odchod=blizke || druh==='kostra' || druh==='vetve'; return `${blizke ? `// O úroveň ostřejší obrázek, jinak se listy už pár metrů daleko slijí v jeden velký.
      vec4 sampledDiffuseColor=texture2D(map,vMapUv,-1.);
      diffuseColor*=sampledDiffuseColor;` : '#include <map_fragment>'}
      ${odchod ? `// Kmen zmizí naráz, karta ho mezitím celý překryje. Po kouscích by v něm byly díry.
      if(viditelnost>.0 && ${blizke ? '' : '!('+jeKmen+') && '}viditelnost*1.5-.5>${kousek}) discard;`
        : `if(viditelnost<1. && min(1.,viditelnost*1.5)<=(length(vViewPosition)<70. ? ${kousek} : ${rastr})) discard;`}
      ${karta ? barvaKarty(druh) : blizke ? `bool kura=${jeKura('vMapUv')}, kvet=${jeKvet('vMapUv')};
      diffuseColor.rgb/=max(.12,sampledDiffuseColor.a);
      // Rozmazaný okraj listů by větvičku zaplnil, zmenšené úrovně proto krytí uberou. Plocha
      // listí tak zůstane ve všech vzdálenostech stejná.
      vec2 bodyX=dFdx(vMapUv)*vec2(${SIRKA}.,${VYSKA}.), bodyY=dFdy(vMapUv)*vec2(${SIRKA}.,${VYSKA}.);
      float uroven=max(0.,.5*log2(max(dot(bodyX,bodyX),dot(bodyY,bodyY))));
      diffuseColor.a=kura ? 1. : diffuseColor.a*(1.-.13*min(uroven,2.));` : `diffuseColor.rgb/=max(.36,diffuseColor.a);
      bool kura=${jeKmen};
      const bool kvet=false;`}
      ${karta ? '' : 'float jasListu=sampledDiffuseColor.g, svitListu=clamp(diffuseColor.g*vColor.g*4.2,0.,1.);'}
      // Při průchodu korunou nesmí jediný lístek zaplnit celý výhled.
      float vzdListu=length(vViewPosition);
      ${karta ? '' : `if(!kura && vzdListu<2.1){
        float pruchod=smoothstep(.57,2.1,vzdListu);
        if(pruchod<${rastr}) discard;
      }
      if(kura){
        float vraska=sin(vMapUv.x*3564.+sin(mistoListu.y*4.)+.4*cos(16.*mistoListu.y+vMapUv.x*242.));
        float sul=fract(sin(dot(floor(mistoListu*vec3(31.,9.,25.)),vec3(7.87,14.61,18.3)))*987.);
        float kresba=.94+.15*vraska+.16*(sul-.5)-.24*smoothstep(.83,1.,vraska);
        diffuseColor.rgb*=mix(kresba,1.,smoothstep(15.,52.,length(vViewPosition)));
      }`}
      ${karta ? 'kuraVeSvetle=podilKury;' : blizke ? 'kuraVeSvetle=kura ? 1. : 0.;' : ''}
      float zima=kura ? 0. : opadavost*sezona.z;
      ${blizke || karta ? 'const bool bezListi=false, holaKoruna=false;' : druh==='vetve' ? holeVetve : zimniKoruna}
      if(!kura && !holaKoruna && !kvet){
        ${snimekKoruny.listi}
        float odchylka=.5+.5*sin(mistoListu.y*2.+mistoListu.z*1.17);
        float podzim=opadavost*sezona.y;
        vec3 zbarveni=mix(vec3(2.23,.56,.34),vec3(2.81,1.14,.42),odchylka);
        diffuseColor.rgb*=mix(vec3(1.),zbarveni,podzim);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.22,.54),sezona.x);
        ${karta ? '' : `if(mezera>.03 || prusvit>.03 || zima>.03) {
          // Odpadávají celé lístky podle náhodného odstínu v atlasu.
          // Plynulá změna podél větví rozbije opakování téhož trsu.
          float trs=(sampledDiffuseColor.g-.28)*1.74
            +.14*sin(dot(mistoListu,vec3(3.71,1.53,5.49))+.8*cos(mistoListu.y*3.1));
          float ubytek=max(max(mezera*.35,min(.62,1.1*zima)),.992*(1.-pow(1.-prusvit,1.51)));
          if(trs<ubytek || diffuseColor.a<.31+max(.37*mezera,.52*prusvit)) discard;
        }
        if(zima>.01 && !bezListi && diffuseColor.a < .31+.4*zima+.045*odchylka) discard;`}
      }
    `; }

const barvyListu=snihNaListi=>`#include <color_fragment>
      // Až po vlastní zeleni stromu, jinak by větvičky i sníh zůstaly zelené.
      if(!kura){
        // Lesklý povrch listů odráží oblohu, venku je proto zeleň šedší a teplejší než samotné barvivo.
        // Na fotkách ulic má koruna červené asi osm až devět desetin zelené a modré dvě třetiny.
        if(!kvet) diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.25,.65,.1))*vec3(1.1,1.2,.84),.5*(1.-.8*opadavost*sezona.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.117,.075),.74*prusvit);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.172,.112,.066)*(.7+.6*jasListu),bezListi ? 0. : min(1.,zima*1.8));
        if(bezListi) diffuseColor.rgb=vec3(.128,.094,.067)*(.82+.4*jasListu);
        diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(jasListu),snihKoruny*${snihNaListi}*.86);
      }
    `;

// List proti slunci svítí žlutozeleně, i odvrácená strana koruny proto není černá.
// Kmen a větve světlo nepropustí.
const prosvitListi='float kuraVeSvetle=0.;\n'+T.ShaderChunk.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;',
  `float kSlunci = dot( geometryNormal, directLight.direction );
	vec3 irradiance = mix( saturate( kSlunci * .86 + .14 ) + vec3( .42, .46, .16 ) * saturate( .25 - kSlunci ), vec3( saturate( kSlunci ) ), kuraVeSvetle ) * directLight.color;`);
if(!prosvitListi.includes('kSlunci')) throw new Error('Změnil se výpočet světla v Three.js.');
// Slunce projde i listem, který stojí ve stínu jiného, jen zeslabené a zelené. Spodek a vnitřek
// koruny proto nejsou černé. Kůra nic nepropustí a stín domů i kopců přidá stinListi zvlášť.
const svetloKorunou=T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*);/,'directLight.color *= skrzKorunu( $1 );');
if(!svetloKorunou.includes('skrzKorunu')) throw new Error('Změnil se výpočet stínu v Three.js.');
const skrzKorunu='\nvec3 skrzKorunu(float s){ return mix(vec3(.15,.23,.05)*(1.-kuraVeSvetle),vec3(1.),s); }\n';

// u = { cas, vitr, smerVetru, dosah, sezona, snih, blizko, mezeKorun, cervenyPodzim }
export function materialyListi(u, snimek, vzduch, prales, uspora, pas) {
  const vetve={value:vetvicky()}, atlas=atlasListi();
  let podrobny=null;
  const vetvickyZblizka=()=>podrobny??=atlasVetvi();
  // Vzor holých větviček je potřeba jen v zimě, nakreslí se až s prvním takovým stromem.
  const zimni={value:null}, vetvickyZimni=()=>zimni.value??=vetvickyHole();
  const spolecne={...u,vetvicky:vetve,prales:{value:prales?1:0},kvetouci:{value:new T.Vector2(...kvetouci(pas))}};
  const vse=[];
  // Karta má vlastní snímky stromu a jeho rozměry, ostatní materiály sdílejí atlas.
  const vlastni=k=>k ? {snimkyStromu:k.barva,povrchStromu:k.povrch,rozmerKarty:k.rozmer,obrysKarty:k.obrys,rozmerSnimku:k.bodu} : {};
  function material(druh, k) {
    const blizke=druh==='blizke', karta=naKarte(druh);
    const m=new T.MeshLambertMaterial({ map: karta ? null : blizke ? vetvickyZblizka() : atlas, alphaTest: blizke ? .38 : druh==='hola' ? 0 : karta ? .42 : .31, vertexColors: !karta, side: T.DoubleSide });
    // Běžné stromy nepotřebují další atribut pro každý vrchol.
    m.defaultAttributeValues={obal:[0,0,0,0],zblizka:[0]};
    m.alphaToCoverage=!uspora;
    // Holá koruna v dálce je průsvitná síť tenčí než bod obrazovky. Práh by z ní udělal plný
    // chomáč nebo ji celou smazal, jen skutečná průhlednost ji nechá takovou, jaká je.
    if(druh==='hola') { m.alphaToCoverage=false; m.transparent=true; m.depthWrite=false; }
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,spolecne,snimek,vlastni(k),druh==='vetve' ? {vetvicky:zimni} : {});
      const zaklad=promenne+(karta ? 'varying vec3 kvetKarty; uniform float rozmerSnimku;\n' : '')+lezici('snih');
      shader.vertexShader=zaklad+snimekKoruny.vrchol+opadKoruny+stinKod+vstupy+barvyKvetu+(karta ? vrcholKarty(false) : '')+shader.vertexShader.replace('#include <begin_vertex>',vrchol(druh))
        .replace('#include <project_vertex>','#include <project_vertex>'+(karta ? hloubkaKarty : ''));
      // Normály listí míří od středu trsu na obou stranách.
      shader.fragmentShader='varying vec4 tonKoruny;\n'+zaklad+(karta ? kresbaKarty(druh==='hola') : '')+shader.fragmentShader.replace('void main() {',(karta ? '' : snihNaVetvi)+'void main() {').replace('#include <map_fragment>',kresba(druh))
        .replace('#include <color_fragment>',barvyListu(karta ? 'abs(karta.normala.y)*smoothstep(.05,.62,jasListu)' : 'snihNaVetvi(svitListu)'))
        .replace('#include <normal_fragment_begin>', karta ? `float faceDirection=1.;
      vec3 normal=normalize((viewMatrix*vec4(karta.normala,0.)).xyz);` : `#include <normal_fragment_begin>
      ${blizke ? 'normal*=faceDirection;' : 'if(vMapUv.y>.5 || vMapUv.x<.5 || vMapUv.x>.585) normal*=faceDirection;'}
    `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      reflectedLight.directDiffuse*=1.-.95*stinListi;
      reflectedLight.indirectDiffuse*=mix(vec3(1.),${druh==='vetve' || druh==='hola' ? 'vec3(1.1)' : 'vec3(1.14,1.2,1.32)'},stinListi);`);
      if(blizke || karta) shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',prosvitListi+(blizke ? skrzKorunu : ''));
      if(blizke) shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',svetloKorunou);
      // Větvička tenčí než bod kryje jen jeho část. Ostrý práh platí jen pro listy a kůru.
      if(druh==='vetve') shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`if(holaKoruna) { if(diffuseColor.a<${uspora ? '.36' : '.08'}) discard; } else {
      #include <alphatest_fragment>
      }`);
      sOparem(shader,vzduch);
    };
    m.customProgramCacheKey=()=>'listi-'+druh;
    vse.push(m);
    return m;
  }
  // Ve stínu holého stromu jsou vidět jen větve. Karta se pro stín natočí ke slunci.
  function stin(druh, k) {
    const blizke=druh==='blizke', karta=naKarte(druh);
    const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:karta ? null : blizke ? vetvickyZblizka() : atlas,alphaTest:blizke ? .38 : .31,side:T.DoubleSide});
    m.defaultAttributeValues={obal:[0,0,0,0],zblizka:[0]};
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,spolecne,vlastni(k),druh==='vetve' ? {vetvicky:zimni} : {});
      shader.vertexShader=promenne+opadKoruny+vstupy+(karta ? vrcholKarty(true) : '')+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${bodStromu(druh)}
      ${zakladStromu}
      snihKoruny=prusvit=mezera=0.; mistoListu=bod; viditelnost=1.;
      ${tvarStromu}
      ${vymena(druh)}`);
      shader.fragmentShader=promenne+(karta ? kresbaKarty(druh==='hola') : '')+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      if(viditelnost${blizke || druh==='kostra' || druh==='vetve' ? '>' : '<='}.5) discard;
      ${karta ? `diffuseColor.a=ctiKartu().barva.a;${druh==='hola' ? `
      // Práh alphaTest přebírá stín od barevného materiálu a ten u holé koruny žádný nemá.
      if(diffuseColor.a<=fract(sin(dot(floor(naSnimku.xy*400.),vec2(127.1,311.7)))*43758.5)) discard;` : ''}` : blizke ? `if(${jeKura('vMapUv')}) diffuseColor.a=1.;` : druh==='vetve' ? `
      // Bod stínu je širší než větvička. Ostrý vzorek ji trefí jen občas, dohromady tak
      // koruna zakryje právě tolik světla, kolik má. Rozmazaný by z ní udělal plný stín.
      if(vMapUv.y>.5) diffuseColor.a=.62*textureLod(vetvicky,vec2(vMapUv.x,vMapUv.y*2.-1.),0.).a;` : `
      if(opadavost*sezona.z>.58 && vMapUv.y>.5) diffuseColor.a=min(1.,1.6*texture2D(vetvicky,vMapUv*2.).a);`}`);
    };
    m.customProgramCacheKey=()=>'stin-listi-'+druh;
    vse.push(m);
    return m;
  }
  const dvojice=(druh,k)=>({ material:material(druh,k), stin:stin(druh,k) });
  return {
    kostra:dvojice('kostra'), blizke:dvojice('blizke'), vetve:dvojice('vetve'),
    karta:(k,hola)=>dvojice(hola ? 'hola' : 'karta',k),
    // Co je potřeba k vyfocení stromu.
    mapy:()=>({ atlas, vetvicky:vetve.value, zblizka:vetvickyZblizka() }),
    zimni:vetvickyZimni,
    zrus() { atlas.dispose(); podrobny?.dispose(); zimni.value?.dispose(); vetve.value.dispose(); for(const m of vse) m.dispose(); },
  };
}
