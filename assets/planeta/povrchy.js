import { bezStinu } from './dlouhe-stiny.js?v=bfd31c0c';
import { N, prameny, osvetli, predSvetly } from './horizont.js?v=bfd31c0c';
import { povetrnost, jemnyRelief } from './materialy.js?v=bfd31c0c';
import { skeny, povrchSkenu, normalySkenu } from './skeny.js?v=bfd31c0c';
import { texturaTerenu } from './podlozi.js?v=bfd31c0c';
import { fasada } from './fasada.js?v=bfd31c0c';
import { miraVrcholu } from './mira-sten.js?v=bfd31c0c';
import { sOparem } from './opar.js?v=bfd31c0c';
import { cteniStaveb, cteniZeme, kresbaSkal, snimekZeme, snimekStaveb } from './letecky-kresba.js?v=bfd31c0c';
import { prazdneSnimky } from './letecky.js?v=bfd31c0c';
import { suchoKraje } from './mapa-travy.js?v=bfd31c0c';
import { krabice, uniformyRazu } from './mistni-raz.js?v=bfd31c0c';
import { druhPoleGlsl } from './slepa-pole.js?v=bfd31c0c';
import { pomuckyDveri } from './dvere.js?v=bfd31c0c';
import { texturaNapisu, kresbaNapisu } from './napisy.js?v=bfd31c0c';
import { kresbaDlazby } from './dlazba.js?v=bfd31c0c';
import { lezici } from './snih.js?v=bfd31c0c';
import { stinPlotu } from './plot-kresba.js?v=bfd31c0c';
import * as T from '../vendor/three-187/three.module.js';

export const sum = `
float hash2(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),u.x),u.y);
}
// Jak velkou část pixelu širokého p kolem v kryje pás <od,do_> nebo vše nad mezí. Hrany
// kreslené ve shaderu vyhlazování obrazovky nevidí a bez toho by měly schody.
float pas(float od,float do_,float v,float p){ return clamp((min(do_,v+.5*p)-max(od,v-.5*p))/p,0.,1.); }
float nad(float mez,float v,float p){ return clamp((v-mez)/p+.5,0.,1.); }
// Podíl pixelu, ve kterém platí fract(x)>mez. Nahrazuje step() u opakovaných proužků.
float pulsy(float mez,float x,float p){
  vec2 k=vec2(x-.5*p,x+.5*p), i=floor(k)*(1.-mez)+max(fract(k)-mez,0.);
  return clamp((i.y-i.x)/p,0.,1.);
}
// Vzorek s tolika buňkami na pixel už nejde vykreslit bez moaré, zůstane jeho průměr.
float ostre(float bunek){ return 1.-smoothstep(.3,.75,bunek); }
// Stín pásu <od,do_>, který vystupuje ze zdi. Posun s míří od pásu ke slunci.
float stinPasu(float od,float do_,float v,float s,float p){
  return s>0. ? pas(od-s,od,v,p) : pas(do_,do_-s,v,p);
}
// Stopy pneumatik na vzletové dráze. Nejvíc jich je asi čtyři sta metrů za prahem, v pruzích
// pod podvozky. o jsou metry od osy, t metry od prahu.
float stopyGumy(float o,float t){
  if(t<40. || t>1300.) return 0.;
  float a=abs(o), napric=exp(-.1*(a-4.6)*(a-4.6))+.4*exp(-.024*a*a);
  float pruhy=smoothstep(.28,.76,noise2(vec2(o*2.6,t*.021))+.35*(noise2(vec2(o*9.,t*.07))-.5));
  return smoothstep(60.,330.,t)*(1.-smoothstep(560.,1250.,t))*min(1.,napric)*(.35+.65*pruhy);
}
// Podíl pixelu, který zakryje spára široká w metrů. Je-li užší než bod obrazovky, jen
// zeslábne. d je vzdálenost od osy spáry a bod rozměr pixelu, obojí v metrech.
float spara(vec2 d,vec2 bod,float w){
  vec2 k=clamp((.5*(w+bod)-d)/bod,0.,1.)*min(vec2(1.),w/bod);
  return max(k.x,k.y);
}
// O kolik je klenutý otvor ve vzdálenosti d od osy nižší než uprostřed.
float klenuti(float d,float pul,float vyska){ return vyska>0. ? vyska*(1.-sqrt(max(0.,1.-d*d/(pul*pul)))) : 0.; }
// Praskliny jsou krátké lomené úseky. Vrstevnice šumu sama by kreslila uzavřené
// křivky jako na mapě, proto ji rozlámeme a místy přerušíme. Šířka je v metrech.
float praskliny(vec2 p, float sirka){
  float kde=smoothstep(.47,.62,noise2(p*.83+17.3))*smoothstep(.42,.6,noise2(p*.19+5.9));
  if(kde<.004) return 0.;
  vec2 q=p*.71+.62*vec2(noise2(p*1.7+3.1),noise2(p*1.7+41.7))+.17*vec2(noise2(p*6.3),noise2(p*6.3+9.7));
  const vec2 h=vec2(.09,0.);
  float v=noise2(q)-.5;
  vec2 sklon=vec2(noise2(q+h.xy)-.5-v,noise2(q+h.yx)-.5-v)/h.x;
  float vzd=abs(v)/max(.35,length(sklon))/.71;
  return (1.-smoothstep(sirka*.5,sirka*1.5,vzd))*kde;
}`;

// Nepravidelná kamenná dlažba, skalní zlomy, písečné čeřiny a změny vlhkosti.
// Pracujeme v metrech, s posunem o celé přeleté díly. Jemná kresba z dálky mizí.
const zem = `
vec2 plan = misto.xz + posun;
vec2 p = plan + misto.y * vec2(.22,.93);
vec2 q = mat2(.8,-.6,.6,.8) * p;
vec3 makro = texture2D(zrno, p/216.).rgb;
vec3 stred = texture2D(zrno, q/31.).rgb;
vec3 zrnka = texture2D(zrno, p/3.6).rgb;
float velke = makro.r + .47 * stred.r;
float drobne = (stred.g + zrnka.g - 1.) * (1.-smoothstep(8.,85.,dal));
float svah = 1.-smoothstep(.59,.87,patro.y+.12*(makro.b-.5)+.1*(stred.b-.5));
float odkrytaSkala=1.-smoothstep(-2.04,-1.34,kryt.x+.21*(stred.g-.5));
svah=max(svah,odkrytaSkala);
float dlazba = smoothstep(.40,.64,kryt.x+.18*(stred.r-.5));
vec2 uvZahrady=misto.xz/1024.+.5;
float hraniceSnimku=1.-smoothstep(.46,.5,max(abs(uvZahrady.x-.5),abs(uvZahrady.y-.5)));
float travnik=(texture2D(mapaZahrad,uvZahrady).r-.502)*2.*hraniceSnimku;
if(travnik>.01){
  float prevaha=smoothstep(.03,.81,travnik);
  dlazba*=1.-prevaha;
  vec3 list=vec3(.25,.39,.083)*(.81+.35*stred.r);
  diffuseColor.rgb=mix(diffuseColor.rgb,list,prevaha*.49);
}else if(travnik<-.15){
  dlazba=max(dlazba,-travnik*.73);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.33,.278),-travnik*.51);
}
vec3 zakladBarvy=diffuseColor.rgb;
// Sůl, bílý písek a sníh nesmí zežloutnout podle kresby trávy a pláže.
float bilaZem=smoothstep(.42,.66,min(zakladBarvy.r,min(zakladBarvy.g,zakladBarvy.b)));
float pole = smoothstep(.12,.79,-kryt.y);
float plaz=smoothstep(.33,.66,kryt.y)*(1.-odkrytaSkala);
float pisek = max(sucho,plaz)*(1.-dlazba)*(1.-pole);
// Kam na pláži vybíhají vlny, zůstává písek mokrý a tmavý.
float mokry = uMore*plaz*(.62*(1.-smoothstep(.24,.34,misto.y+.2*(stred.r-.5)))+.38*(1.-smoothstep(.3,.8,misto.y+.3*(stred.g-.5))));
svah*=1.-.91*plaz;
float rozmanitost = (velke-.72)*.67 + drobne*.38;
diffuseColor.rgb *= 1. + rozmanitost * (1.-dlazba*.69);
if (svah>.001 || misto.y > snih-100.) {
  vec2 stena = vec2(dot(plan,vec2(.56,.82)),misto.y+dot(plan,vec2(.09,-.26)));
  float zlom = noise2(stena*.023);
  vec2 vrstvy = stena + vec2(3.9,6.6)*zlom + vec2(.43,1.3)*velke;
  float pas = texture2D(zrno,vrstvy*vec2(.009,.047)).b;
  float trhlina = texture2D(zrno,vrstvy*vec2(.028,.122)).r;
  float zavete = patro.y + .32*(zlom-.5) + .36*(pas-.5) + .23*(trhlina-.5) + .31*(velke-.72);
  vec3 bridlice = mix(vec3(.015,.021,.032), vec3(.32,.305,.296), pas*.48+trhlina*.33+zlom*.19);
  vec3 kamen = mix(bridlice,diffuseColor.rgb,.37)*(.56+.68*makro.b+.25*stred.b+.14*drobne);
  if(odkrytaSkala>.01){
    float vrstva=misto.y*.56+dot(plan,vec2(.042,-.067))+1.31*zlom+.19*velke;
    float zarez=1.-smoothstep(.008,.075,abs(fract(vrstva)-.5));
    float lom=1.-smoothstep(.014,.092,abs(fract(.25*stena.x+2.35*pas+.08*stena.y)-.5));
    float mokro=1.-smoothstep(.14,2.1,misto.y+.47*(pas-.5));
    vec3 stenaBrehu=mix(mix(vec3(.115,.101,.092),vec3(.51,.5,.45),krida),mix(vec3(.54,.467,.36),vec3(.93,.92,.87),krida),.24*makro.g+.53*pas+.23*trhlina);
    stenaBrehu*=1.-(.47-.2*krida)*mokro-(.32*zarez+.29*lom)*(1.-smoothstep(27.,164.,dal));
    kamen=mix(kamen,stenaBrehu,odkrytaSkala*.72);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb,kamen,svah);
  float sneh = smoothstep(.657,.721,zavete);
  vec3 led = mix(vec3(.50,.67,.87), vec3(1.,1.,1.), smoothstep(.7,1.09,zavete));
  vec3 povrch = mix(bridlice,led,sneh)*(.76+.3*velke+.19*drobne);
  diffuseColor.rgb = mix(diffuseColor.rgb,povrch,smoothstep(snih-100.,snih+70.,misto.y));
}
if (pole>.01) {
  // Brázdy se směrem daným parcelou a dvojice stop traktoru.
  // Při pohledu z výšky mizí dřív, než se rozteč dostane pod pixel.
  vec2 m = mat2(.932,-.362,.362,.932)*plan;
  vec2 usek = floor(m/vec2(188.,245.));
  float smer = hash2(usek);
  float k=mod(usek.x*17.+usek.y*23.+usek.x*usek.y*3.,11.);
  float trasa = mix(m.x,m.y,mod(k,2.));
  float rozestup=k==1. || k==4. || k==9. ? .71 : .32;
  float koreny = .5+.5*cos(trasa*6.283185/rozestup+.28*(stred.b-.5));
  float koleje = abs(abs(mod(trasa+9.,18.)-9.)-.88);
  float stopa = 1.-smoothstep(.06,.22,koleje);
  float porost = (.66+.48*stred.r)+.19*koreny*(1.-smoothstep(8.,64.,dal));
  vec3 plodina = mix(vec3(1.13,.91,.69),vec3(.8,1.05,.86),smer);
  plodina *= porost * (1.-.24*stopa*(1.-smoothstep(60.,285.,dal)));
  diffuseColor.rgb *= mix(vec3(1.),plodina,pole*.8);
}
${kresbaDlazby} else if (pisek>.01) {
  float vlnka = sin(q.y*15.+3.*stred.r+.47*zrnka.b+12.*makro.r);
  float vlny = (.053*vlnka+.31*(zrnka.g-.5)) * (1.-smoothstep(6.,46.,dal));
  vec3 pisekNaBrehu=mix(vec3(.63,.48,.31),vec3(.99,.835,.56),.43*makro.r+.57*stred.g)*tonPisku;
  diffuseColor.rgb=mix(diffuseColor.rgb,pisekNaBrehu,.44*plaz*(1.-bilaZem));
  diffuseColor.rgb *= 1.+vlny*(1.-mokry)*pisek*(1.-svah);
} else if (dal < 130. && misto.y < snih) {
  // Suché a zelené trsy, tmavší kořeny v prohlubních. Na šedé a modravé zemi slábnou.
  float travnata = smoothstep(1.2,1.6,diffuseColor.g/max(.002,diffuseColor.b));
  float trava = smoothstep(.28,.65,stred.r+.37*(zrnka.g-.5));
  vec3 ton = mix(vec3(1.09,.84,.64),vec3(.67,.92,.82),trava);
  diffuseColor.rgb *= mix(vec3(1.),ton*(.68+.54*zrnka.r),travnata*(1.-smoothstep(17.,124.,dal)));
}
${snimekZeme}
diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.54,.53),mokry);
mapaLesku=max(mapaLesku,.3*mokry);
float mokro = pocasiZeme.x * (1.-svah);
if (mokro > .001) {
  diffuseColor.rgb *= 1.-mokro*.32;
  float kaluz = smoothstep(.54,.65,stred.b-.15*(zrnka.r-.5)) * max(dlazba,pisek*.34);
  totalEmissiveRadiance += vec3(.056,.076,.094) * mokro * kaluz * (1.-noc);
}
// Na strmé skále se sníh neudrží. Náměstí a dvory se odklízejí a zbude na nich
// jen tenká ušlapaná vrstva, z výšky bez drobných skvrn. V krutém mrazu zůstane všude.
float lezici = leziSneh(misto.y);
float skvrny = (stred.r-.5)*(1.-.7*smoothstep(50.,240.,dal));
// Okraj odklizené plochy je nepravidelný. Mřížka pokryvu má uzel po osmi metrech.
float uklizeno = lezici>.004 ? smoothstep(.36,.76,kryt.x+.62*(stred.g-.5)+.24*(zrnka.r-.5))*smoothstep(.1,.5,dlazba) : 0.;
float poprasek = smoothstep(.18,.79,max(pocasiZeme.y,lezici-.4*svah-.8*strme)-.28*svah+.41*skvrny);
poprasek = mix(poprasek,max(smoothstep(.18,.79,pocasiZeme.y+.41*skvrny),lezici*mix(.5-.3*smoothstep(.3,.62,makro.g)+.35*skvrny,.84+.2*skvrny,zamrz.w)),uklizeno);
// Sníh na pláži spláchnou vlny, dokud moře nezamrzne.
poprasek *= 1.-smoothstep(.02,.5,mokry)*(1.-zamrz.y);
diffuseColor.rgb = mix(diffuseColor.rgb,barvaSnehu(stred.r),poprasek*.92);
`;

export function osvit(horizont, vzduch, cas, uspora, zahrady, snimek, stiny=bezStinu()) {
  const n=zahrady?512:1;
  // Červený kanál drží zahrady, zelený druh zpevněné země.
  const mapa=new T.DataTexture(zahrady || new Uint8Array([128,0,0,0]),n,n,T.RGFormat);
  mapa.unpackAlignment=2;
  mapa.magFilter=T.LinearFilter;
  mapa.minFilter=T.LinearMipmapLinearFilter;
  mapa.generateMipmaps=mapa.needsUpdate=true;
  const zrno = new T.DataTexture(texturaTerenu(), 256, 256);
  zrno.magFilter = T.LinearFilter;
  zrno.minFilter = T.LinearMipmapLinearFilter;
  zrno.wrapS = zrno.wrapT = T.RepeatWrapping;
  zrno.generateMipmaps = zrno.needsUpdate = true;
  const siluety=new T.DataTexture(horizont.body,N,N);
  siluety.minFilter=siluety.magFilter=T.LinearFilter;
  siluety.needsUpdate=true;
  const sken=skeny();
  const uniformy = {
    mapaZahrad:{value:mapa}, skenyPovrchu:sken.detaily, zapniSkeny:sken.sila,
    zrno:{value:zrno}, siluety:{value:siluety}, datumVysky:{value:horizont.zaklad},
    slunce:{value:vzduch.sun}, oparOblohy:{value:vzduch.opar}, casPovrchu:cas,
    svetlomety:{value:new T.Vector4(0,0,0,0)},osaVozu:{value:new T.Vector4()},
    pocasiZeme:{value:new T.Vector4(0,0,99999,0)}, zamrz:vzduch.uniformy?.zamrz || {value:new T.Vector4()}, sezona:{value:new T.Vector3()},
    zakryti:{value:0}, detailSvetla:{value:uspora ? 0 : 1}, ...stiny, ...snimek
  };
  return {
    uniformy, vzduch:vzduch.uniformy,
    krok(stav, detail, hrac) {
      const svetla=uniformy.svetlomety.value;
      if(hrac?.ridi) {
        svetla.set(hrac.x,hrac.y+.69,hrac.z,hrac.delkaVozu*.48);
        uniformy.osaVozu.value.set(Math.sin(hrac.smer),-Math.cos(hrac.smer),Math.tan(hrac.svahVozu||0),hrac.brzdi||0);
      } else svetla.w=0;
      uniformy.pocasiZeme.value.set(stav.snih ? 0 : stav.voda, stav.snih ? stav.voda : 0, stav.pokryvka.cara, stav.pokryvka.mira);
      uniformy.zakryti.value=stav.mraky*stav.mraky;
      uniformy.sezona.value.set(stav.rok.jaro,stav.rok.podzim,stav.rok.zima);
      uniformy.snihZimy.value=stav.rok.snih||0;
      uniformy.detailSvetla.value=detail ? 1 : 0;
    },
    zrus(){mapa.dispose();sken.zrus();zrno.dispose();siluety.dispose();}
  };
}

// Snímek už osvětlené a stinné svahy obsahuje. Sklon proto zdálky
// rozhoduje o světle jen zpola, jinak by se stíny počítaly dvakrát.
const stinyFota = `normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.5*vahaFota*(1.-strme)*smoothstep(15.,60.,dal)));`;

// Číslo typu a parametry oken jsou v tisících a při prolínání přes trojúhelník by
// ukrojily přesnost poloze na zdi, hrany oken by byly zubaté. Rozložíme je už ve
// vrcholu: pole a patro s plnou přesností, kód typu a kód okna zvlášť.
const rozklad = `
 float kodTypu=floor(uv.x/512.), kodOkna=uv.y>=512. ? floor((uv.y-512.)/64.) : -1.;
 // Střecha má kód krytiny v tisících také, metry jdou proto zvlášť.
 naStene=uv.x<-100. ? vec4(uv.x+3000.+5000.*floor((-uv.x-500.)/5000.),uv.y,0.,0.) : uv.x<0. ? vec4(0.) : vec4(uv.x-kodTypu*512.,kodOkna<0. ? uv.y : uv.y-520.-kodOkna*64.,kodTypu,kodOkna);`;

// S proměnnou shora se zem kreslí do snímku pro stébla trávy: zvlášť odrazivost s podílem
// přímého slunce a zvlášť světlo oblohy a lamp s ležícím sněhem.
export function materialPovrchu(domy, oblast, noc = { value:0 }, osvetleni, shora) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: domy ? T.DoubleSide : T.FrontSide });
  // Samotný materiál bez výřezu (izolované náhledy) vlastní své textury.
  if (!osvetleni) {
    osvetleni=osvit({body:new Uint8Array(N*N*4),zaklad:-4096},
      {sun:new T.Vector3(0,1,0),opar:new T.Color(0xc3e6ee)},{value:0},true,null,prazdneSnimky());
    mat.addEventListener('dispose',()=>osvetleni.zrus());
  }
  mat.customProgramCacheKey = () => domy ? 'fasada' : shora ? 'zemShora' : 'zem';
  if(shora) { mat.depthTest = mat.depthWrite = false; mat.defines={...mat.defines,SHORA:1}; }
  if(domy) mat.defines={...mat.defines,STAVBY:1};
  if(suchoKraje(oblast?.podnebi)>0) mat.defines={...mat.defines,SUCHY_KRAJ:1};
  const napisy=domy ? texturaNapisu(oblast?.stat || oblast?.odhadJizdy,oblast?.bod) : null;
  if(napisy) mat.addEventListener('dispose',()=>napisy.textura.dispose());
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms,osvetleni.uniformy);
    shader.uniforms.sucho = { value: oblast.pas === 'sucho' ? 1 : 0 };
    // Na polárních plážích leží šedý štěrk, ne zlatý písek.
    shader.uniforms.tonPisku = { value:new T.Vector3(...(oblast.pas === 'led' || oblast.pas === 'tundra' ? [.42,.48,.64] : [1,1,1])) };
    shader.uniforms.posun = { value: new T.Vector2(...(oblast.posun || [0, 0])) };
    shader.uniforms.noc = noc;
    shader.uniforms.tonUlice = { value:new T.Vector4(...(oblast.snimky?.barevnost || [0,0,0,0])) };
    shader.uniforms.krida = { value: oblast?.krida ? 1 : 0 };
    const raz=uniformyRazu(oblast?.raz);
    shader.uniforms.razOken = { value:new T.Vector4(...raz.okna) };
    shader.uniforms.razObchodu = { value:new T.Vector4(...raz.obchody) };
    if(napisy) { shader.uniforms.napisy={value:napisy.textura}; shader.uniforms.delkyNapisu={value:napisy.delky}; }
    shader.uniforms.vzorChodniku = { value: oblast?.zpevneni?.chodnik ?? 0 };
    shader.uniforms.snih = { value: oblast?.snihNadHladinou ?? 4800 };
    shader.uniforms.evropa = { value: ['stred','sever'].includes(oblast?.region) };
    shader.uniforms.okenice = { value: ['monzun', 'stredomori', 'atlantik'].includes(oblast?.region) };
    shader.vertexShader = 'varying vec3 misto; varying vec2 patro, kryt;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n misto=position; kryt=uv; patro=${domy ? 'uv' : 'normal.xy'};`);
    if(domy) shader.vertexShader='attribute vec4 poradi; varying vec3 miraZdi;\n'+shader.vertexShader.replace(
      '#include <logdepthbuf_vertex>',`#include <logdepthbuf_vertex>
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
          // Sousední pořadí musí přežít rozdílnou triangulaci i interpolaci
          // po ořezu. Posun se děje jen ve směru paprsku, ne v geometrii.
          vFragDepth*=1.-.000032*poradi.x;
        #endif
        #ifdef USE_REVERSED_DEPTH_BUFFER
          // Stejné přiblížení v obrácené hloubce. Pravoúhlá kamera ho nemá.
          gl_Position.z*=1.-projectionMatrix[2][3]*.000032*poradi.x;
        #endif
      `);
    shader.vertexShader=(domy ? 'attribute vec2 naklon; varying vec2 posunFoto; varying vec4 naStene;\n' : 'attribute float stena; varying float uVodopadu;\n')+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n ${domy ? 'posunFoto=naklon*.01;'+rozklad+miraVrcholu : 'uVodopadu=stena;'}`);
    shader.fragmentShader = `varying vec3 misto; varying vec2 patro, kryt;
      ${domy ? 'varying vec2 posunFoto; varying vec3 miraZdi; varying vec4 naStene;' : 'varying float uVodopadu;'}
      uniform float noc;
      uniform vec4 tonUlice;
      uniform float snih;
      uniform sampler2D zrno, mapaZahrad;
      uniform highp sampler2DArray skenyPovrchu;
      uniform float zapniSkeny;
      uniform float sucho, uMore;
      uniform vec3 tonPisku;
      uniform vec2 posun;
      uniform vec4 pocasiZeme, zamrz;
      ${lezici('pocasiZeme')}
      uniform bool okenice, evropa;
      uniform float krida, vzorChodniku;
      ${sum}
      ${prameny}
      #define DALEKE_SVETLO dalekeSvetlo
      float dalekeSvetlo=1.;
      ${domy ? cteniStaveb+kresbaNapisu+krabice+druhPoleGlsl+pomuckyDveri : cteniZeme+kresbaSkal}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float dal=${shora ? 'max(12.,distance(misto.xz,shora))' : 'length(vViewPosition)'};
      float mapaLesku=0.;
      // Podíl přímého a rozptýleného světla v koutech, které síť nemá (výklenky oken, stíny říms),
      // a síla zrna, které dostane jinak hladká zeď.
      float primeSvetlo=1., rozptylene=1., zrnoZdi=1., reliefStrechy=0.;
      // Prvek krytiny (tabule, pás, pole): cesta k jeho středu v metrech krytiny, jak dobře je
      // na obrazovce vidět, odstup od jeho kraje, kolik jasu má ze smyšlených skvrn a jak
      // věrně má držet barvy ze snímku.
      vec2 prvek=vec2(0.);
      float zPrvku=0., uvnitrPrvku=1., vymysl=1., verne=0.;
      float vahaFota=0.;
      float strme=0.;
      ${domy ? fasada+snimekStaveb : zem}
      ${povrchSkenu}
      // Plynulý přechod k původním materiálům mimo dosah kamer.
      // Změna se týká odrazivosti před osvětlením, bez vlivu na světla,
      // oblohu, mlhu, déšť a sníh přidané až v dalších krocích.
      if(tonUlice.z+tonUlice.w>.001){
        float vaha=(1.-smoothstep(42.,116.,length(misto.xz-tonUlice.xy)))*(1.-noc)*(1.-vahaFota);
        vec3 c=diffuseColor.rgb;
        float l=dot(c,vec3(.243,.689,.068));
        float nedejZelen=1.-smoothstep(.01,.08,c.g-max(c.r,c.b));
        float bezNateru=1.-smoothstep(.07,.31,abs(c.r-c.b));
        float stin=smoothstep(.04,.44,l)-.54;
        c=mix(c,vec3(l),vaha*tonUlice.w*bezNateru*nedejZelen);
        diffuseColor.rgb=c*(1.+vaha*tonUlice.z*stin*1.57);
      }
      ${povetrnost}
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n ${jemnyRelief}
 ${normalySkenu}
 ${stinyFota}`)
      .replace('#include <lights_lambert_fragment>',`${predSvetly}\n #include <lights_lambert_fragment>`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>\n ${osvetli}`);
    if(shora) {
      shader.uniforms.shora=shora;
      shader.fragmentShader='layout(location=1) out highp vec4 svetloZeme;\nuniform vec2 shora;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`gl_FragColor=vec4(diffuseColor.rgb,1.-temno);
          svetloZeme=vec4(reflectedLight.indirectDiffuse/max(vec3(.004),diffuseColor.rgb),poprasek);`)
        .replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','').replace('#include <fog_fragment>','');
    } else if(osvetleni.vzduch) sOparem(shader,osvetleni.vzduch);
  };
  return mat;
}

// Stín staveb. Mříží, pletivem ani mezi plaňkami slunce nezastíní.
export function stinStaveb() {
  const mat = new T.MeshDepthMaterial({ depthPacking:T.RGBADepthPacking });
  mat.customProgramCacheKey = () => 'stinStaveb';
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec2 naklon; varying vec2 patro, posunFoto;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n patro=uv; posunFoto=naklon*.01;');
    shader.fragmentShader = 'varying vec2 patro, posunFoto;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + stinPlotu);
  };
  return mat;
}

export { strom } from './vegetace.js?v=bfd31c0c';
