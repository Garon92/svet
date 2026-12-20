import { texturaTerenu } from './podlozi.js?v=439cb937';
import { fasada } from './fasada.js?v=439cb937';
import * as T from '../vendor/three-187/three.module.js';

const sum = `
float hash2(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),u.x),u.y);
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
float dlazba = smoothstep(.40,.64,kryt.x+.18*(stred.r-.5));
float pole = smoothstep(.12,.79,-kryt.y);
float pisek = max(sucho, smoothstep(.32,.68,kryt.y))*(1.-dlazba)*(1.-pole);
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
  float trasa = mix(m.x,m.y,step(.6,smer))+.65*makro.r;
  float koreny = .5+.5*cos(trasa*19.6+.78*stred.b);
  float koleje = abs(abs(mod(trasa+9.,18.)-9.)-.88);
  float stopa = 1.-smoothstep(.06,.22,koleje);
  float porost = (.66+.48*stred.r)+.19*koreny*(1.-smoothstep(8.,64.,dal));
  vec3 plodina = mix(vec3(1.13,.91,.69),vec3(.8,1.05,.86),smer);
  plodina *= porost * (1.-.24*stopa*(1.-smoothstep(60.,285.,dal)));
  diffuseColor.rgb *= mix(vec3(1.),plodina,pole*.8);
}
if (dlazba>.01 && dal<115.) {
  vec2 m = mat2(.949,-.316,.316,.949)*plan*vec2(4.25,5.25);
  m.x += .5*mod(floor(m.y),2.);
  vec2 mez = .5-abs(fract(m)-.5);
  float hrana = min(mez.x,mez.y);
  float kamen = hash2(floor(m));
  float spolecny = smoothstep(.02,.07,hrana+zrnka.r*.03);
  float dlazdice = .82+.35*kamen -.44*(1.-spolecny) + .29*(zrnka.g-.5);
  float pruh = min(abs(fract(m.x/24.)-.5),abs(fract(m.y/24.)-.5));
  dlazdice *= .74 + .26*smoothstep(.017,.024,pruh);
  diffuseColor.rgb *= mix(1.,dlazdice,dlazba*(1.-smoothstep(18.,68.,dal)));
} else if (pisek>.01 && dal<130.) {
  float vlnka = sin(q.y*13.+3.*stred.r+.47*zrnka.b+12.*makro.r);
  float vlny = (.073*vlnka+.41*(zrnka.g-.5)) * (1.-smoothstep(6.,52.,dal));
  float mokry = (1.-smoothstep(.12,1.9,misto.y+.37*stred.r))*(1.-sucho);
  diffuseColor.rgb *= 1.+(vlny-.38*mokry)*pisek*(1.-svah);
} else if (dal < 130. && misto.y < snih && diffuseColor.g > diffuseColor.b * 1.4) {
  // Suché a zelené trsy, tmavší kořeny v prohlubních.
  float trava = smoothstep(.28,.65,stred.r+.37*(zrnka.g-.5));
  vec3 ton = mix(vec3(1.09,.84,.64),vec3(.67,.92,.82),trava);
  diffuseColor.rgb *= mix(ton*(.68+.54*zrnka.r),vec3(1.),smoothstep(17.,124.,dal));
}
float mokro = pocasiZeme.x * (1.-svah);
if (mokro > .001) {
  diffuseColor.rgb *= 1.-mokro*.32;
  float kaluz = smoothstep(.54,.65,stred.b-.15*(zrnka.r-.5)) * max(dlazba,pisek*.34);
  totalEmissiveRadiance += vec3(.056,.076,.094) * mokro * kaluz * (1.-noc);
}
float poprasek = smoothstep(.18,.79,pocasiZeme.y-.28*svah+.41*(stred.r-.5));
diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.73,.82,.93)*(.72+.4*stred.r),poprasek*.86);
`;

export function materialPovrchu(domy, oblast, noc = { value: 0 }) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: domy ? T.DoubleSide : T.FrontSide });
  mat.customProgramCacheKey = () => domy ? 'fasada' : 'zem';
  let textura;
  if (!domy) {
    textura = new T.DataTexture(texturaTerenu(), 256, 256);
    textura.magFilter = T.LinearFilter;
    textura.minFilter = T.LinearMipmapLinearFilter;
    textura.wrapS = textura.wrapT = T.RepeatWrapping;
    textura.generateMipmaps = textura.needsUpdate = true;
    mat.userData.pocasi = new T.Vector2();
    mat.addEventListener('dispose', () => textura.dispose());
  }
  mat.onBeforeCompile = (shader) => {
    if (!domy) {
      shader.uniforms.zrno = { value: textura };
      shader.uniforms.sucho = { value: oblast.pas === 'sucho' ? 1 : 0 };
      shader.uniforms.pocasiZeme = { value: mat.userData.pocasi };
      shader.uniforms.posun = { value: new T.Vector2(...(oblast.posun || [0, 0])) };
    }
    shader.uniforms.noc = noc;
    shader.uniforms.snih = { value: oblast?.snihNadHladinou ?? 4800 };
    shader.uniforms.evropa = { value: ['stred','sever'].includes(oblast?.region) };
    shader.uniforms.okenice = { value: ['monzun', 'stredomori', 'atlantik'].includes(oblast?.region) };
    shader.vertexShader = 'varying vec3 misto; varying vec2 patro, kryt;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n misto=position; kryt=uv; patro=${domy ? 'uv' : 'normal.xy'};`);
    shader.fragmentShader = `varying vec3 misto; varying vec2 patro, kryt;
      uniform float noc;
      uniform float snih;
      uniform sampler2D zrno;
      uniform float sucho;
      uniform vec2 posun, pocasiZeme;
      uniform bool okenice, evropa;
      ${sum}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float dal=length(vViewPosition);
      ${domy ? fasada : zem}
    `);
  };
  return mat;
}

export { strom } from './vegetace.js?v=439cb937';
