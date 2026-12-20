import * as T from '../vendor/three-187/three.module.js';
import { generator } from './prostor.js?v=e41ce850';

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

// Záporné hodnoty prvního UV rozlišují povrchy v jedné sloučené síti.
// -1 doplňky, -2 střecha, -3 asfalt, -4 chodník, -5 přerušovaná čára, -6 kámen.
const fasada = `
if (patro.x >= 0. && dal < 540.) {
  vec2 stred = abs(fract(patro) - .5);
  vec3 zed = diffuseColor.rgb;
  if (patro.y < .13) zed *= .7;
  else if (stred.y > .455) zed *= .86;
  if (patro.y > 0. && stred.x < .307 && stred.y < .326) {
    vec2 klic = floor(patro);
    float okno = hash2(klic);
    zed = vec3(.87, .83, .72);
    if (stred.x < .27 && stred.y < .29) {
      vec3 sklo = mix(vec3(.019, .042, .068), vec3(.24, .47, .56), fract(patro.y) * (.44 + .53 * okno));
      if (okno < .25 && fract(patro.y) > .71) sklo = vec3(.48, .46, .42);
      if (stred.x < .011 || abs(fract(patro.y) - .6) < .009) zed = vec3(.16,.18,.19);
      else {
        zed = sklo;
        float sviti = noc * smoothstep(.5,.58,okno) * (1.-smoothstep(300.,540.,dal));
        totalEmissiveRadiance += vec3(.76,.43,.115) * sviti * (.65 + okno * .35);
      }
    }
  } else if (okenice && patro.y > 0. && stred.x < .45 && stred.y < .316 && stred.x > .312) {
    zed = vec3(.035,.202,.16) * (.88 + .12 * smoothstep(.05,.4,fract(patro.y*20.)));
  }
  diffuseColor.rgb = mix(zed,diffuseColor.rgb,smoothstep(275.,540.,dal));
} else if (patro.x < -5.5) {
  if (dal < 130.) {
    vec2 kvadr = vec2((misto.x + misto.z) * .64, misto.y * 1.8);
    kvadr.x += .5 * mod(floor(kvadr.y), 2.);
    vec2 hrana = abs(fract(kvadr)-.5);
    float jas = .17 * (hash2(floor(kvadr)) - .5) + .09 * (noise2(kvadr*9.) - .5);
    jas -= .24 * smoothstep(.44,.49,max(hrana.x,hrana.y));
    diffuseColor.rgb *= 1. + jas * (1.-smoothstep(45.,130.,dal));
  }
} else if (patro.x < -4.5) {
  if (fract(patro.y / 5.) > .56) discard;
} else if (dal < 55. && patro.x < -1.5) {
  float zmena = 0.;
  if (patro.x < -3.5) {
    vec2 m = misto.xz * vec2(1.7, 3.4);
    m.x += .5 * mod(floor(m.y), 2.);
    vec2 okraj = abs(fract(m)-.5);
    zmena = hash2(floor(m))*.13 - .06 - .21 * smoothstep(.435,.49,max(okraj.x,okraj.y));
  } else if (patro.x < -2.5) {
    zmena = (noise2(misto.xz * 29.) - .5) * .42;
  } else {
    vec2 m = misto.xz * 3.;
    zmena = .055 * cos(6.283*m.x) - .16 * smoothstep(.84, .99, fract(m.y));
  }
  diffuseColor.rgb *= 1. + zmena * (1. - smoothstep(13.,55.,dal));
}`;

// Sníh se ukládá hlavně na mírnějších svazích. Skalní vrstvy probíhají
// šikmo a v zářezech se střídají pásy tmavé horniny se zbytky sněhu.
const zem = `
vec2 p = misto.xz + misto.y * vec2(.22,.93);
float velke = noise2(p*.087) + .47 * noise2(p*.55);
float drobne = (noise2(p*3.1)+noise2(p*67.)-1.) * (1.-smoothstep(5.,32.,dal));
diffuseColor.rgb *= .79 + .31*velke + .24*drobne;
if (misto.y > snih - 100.) {
  vec2 stena = vec2(dot(misto.xz,vec2(.56,.82)),misto.y+dot(misto.xz,vec2(.09,-.26)));
  float zlom = noise2(stena*.023);
  vec2 vrstvy = stena + vec2(3.9,6.6)*zlom + vec2(.43,1.3)*velke;
  float pas = noise2(vrstvy*vec2(.08,.51));
  float zrno = noise2(vrstvy*vec2(.57,2.1));
  float zavete = patro.y + .32*(zlom-.5) + .31*(pas-.5) + .19*(zrno-.5) + .28*(velke-.72);
  float sneh = smoothstep(.657,.721,zavete);
  vec3 bridlice = mix(vec3(.022,.029,.048), vec3(.28,.29,.34), pas*.48+zrno*.33+zlom*.19);
  vec3 led = mix(vec3(.50,.67,.87), vec3(1.,1.,1.), smoothstep(.7,1.09,zavete));
  vec3 povrch = mix(bridlice,led,sneh)*(.82+.24*velke+.13*drobne);
  diffuseColor.rgb = mix(diffuseColor.rgb,povrch,smoothstep(snih-100.,snih+70.,misto.y));
}`;

export function materialPovrchu(domy, oblast, noc = { value: 0 }) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: domy ? T.DoubleSide : T.FrontSide });
  mat.customProgramCacheKey = () => domy ? 'fasada' : 'zem';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.noc = noc;
    shader.uniforms.snih = { value: oblast?.snihNadHladinou ?? 4800 };
    shader.uniforms.okenice = { value: ['monzun', 'stredomori', 'atlantik'].includes(oblast?.region) };
    shader.vertexShader = 'varying vec3 misto; varying vec2 patro;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n misto=position; patro=${domy ? 'uv' : 'normal.xy'};`);
    shader.fragmentShader = `varying vec3 misto; varying vec2 patro;
      uniform float noc;
      uniform float snih;
      uniform bool okenice;
      ${sum}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float dal=length(vViewPosition);
      ${domy ? fasada : zem}
    `);
  };
  return mat;
}

// Silueta, výška kmene, poloměr a převládající odstíny korun.
const druhy = {
  prales:   [7.2, 4.1, 3.9, [0x217446, 0x388b39, 0x69a137, 0x8ebc3b]],
  listnac:  [4.6, 3.3, 3.6, [0x3e742d, 0x588f39, 0x7fae3c, 0x99b84b]],
  briza:    [4.9, 2.2, 3.6, [0x6a913b, 0x90b942, 0xb0c856]],
  akacie:   [4.3, 4.6, 1.4, [0x617b31, 0x8a9c31, 0x9fac39, 0x799142]],
  oliva:    [2.4, 2.1, 1.9, [0x75874d, 0x94a365, 0x9fa979]],
  ker:      [.47, 1.3, .81, [0x7b8436, 0xa39e4e, 0xb6ac5a]],
  borovice: [5.4, 3.7, 2.2, [0x345f36, 0x487039, 0x62944c]],
  smrk:     [5, 2.14, 4.4, [0x214f43, 0x266048, 0x448453]],
  cypris:   [4, .94, 4, [0x2d5239, 0x476d41, 0x54844a]],
  palma:    [8, 3.3, 1.3, [0x478439, 0x78ae32, 0x9cc842]],
};

export function strom(druhyTyp, detail, oblast) {
  const druh = oblast.stromy[Number(druhyTyp)];
  const [vyska, r, h, barvy] = druhy[druh];
  const body = [], odstiny = [], nahoda = generator(['porost', druh]);
  function cast(geo, barva, x, y, z, w, h, d, otoceni = 0, smer = 0) {
    const c = new T.Color(barva);
    geo.scale(w, h, d).rotateZ(otoceni).rotateY(smer).translate(x, y, z);
    const p = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count || p.count); i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      body.push(p.getX(j), p.getY(j), p.getZ(j));
      c.toArray(odstiny, odstiny.length);
    }
    geo.dispose();
  }
  const akacie = druh === 'akacie', palma = druh === 'palma';
  const datle = palma && oblast.pas === 'sucho';
  const kura = druh === 'briza' ? 0xe7e2d4 : druh === 'oliva' ? 0x736458 : 0x76513a;
  const sirka = druh === 'ker' ? .07 : druh === 'prales' ? .53 : .29;
  cast(new T.CylinderGeometry(datle ? .78 : .42, 1, 1, detail ? 6 : 3, 1, true), kura, 0, vyska / 2, 0, sirka, vyska, sirka, palma && !datle ? -.09 : 0);

  if (druh === 'smrk' || druh === 'cypris') {
    const n = detail ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      cast(new T.ConeGeometry(1, 1, detail ? 8 : 5, 1, true), barvy[Math.floor(t * 3)],
        0, vyska + h * (t * 1.25 - .4), 0, r * (1 - .66*t), h * (1.48 - t * .46), r * (1 - .66*t), 0, i * .38);
    }
  } else if (palma) {
    // Každý list má podélný ohyb, ve vyšším detailu i středové žebro.
    const listi = datle ? [0x357349, 0x54853a, 0x88af39] : barvy;
    const n = detail ? 12 : 7, dilu = detail ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const a = 2.4 * i, delka = 2.3 + nahoda() * 2.1, zdvih = (i % 3) * (datle ? 1.6 : .9);
      const c = new T.Color(listi[i % 3]);
      function list(t, strana) {
        const sirka = strana * Math.sin(t * Math.PI) * .53;
        body.push((datle ? 0 : .36) + Math.cos(a) * delka * t + Math.sin(a) * sirka, 7.92 + t * (zdvih + 2.9) - 4.5 * t * t - Math.abs(sirka) * .66,
          Math.sin(a) * delka * t - Math.cos(a) * sirka);
        c.toArray(odstiny, odstiny.length);
      }
      for (let j = 0; j < dilu; j++) for (const strana of [-1, 1]) {
        const u = j / dilu, v = (j + 1) / dilu;
        if (j) { list(u, 0); list(u, strana); list(v, 0); }
        if (j + 1 < dilu) { list(v, 0); list(u, strana); list(v, strana); }
      }
    }
  } else {
    const y = vyska + h * .38;
    cast(new T.IcosahedronGeometry(1, 0), barvy[0], 0, y, 0, r, h, r);
    if (detail) for (let i = 0; i < 4; i++) {
      const a = i * 2.4, dosah = r * (.48 + nahoda() * .28), zdvih = (nahoda() - .28) * h;
      const dx = Math.cos(a) * dosah, dz = Math.sin(a) * dosah;
      if (akacie || druh === 'borovice' || druh === 'oliva') {
        const dy = vyska * .43 + zdvih;
        cast(new T.CylinderGeometry(.056, .14, 1, 4, 1, true), kura, dx / 2, vyska * .57 + dy / 2, dz / 2,
          1, Math.hypot(dy, dosah), 1, -Math.atan2(dosah, dy), -a);
      }
      cast(new T.IcosahedronGeometry(1, 0), barvy[i % barvy.length], dx, y + zdvih, dz,
        r * .68, h * .77, r * .63);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  geo.computeVertexNormals();
  return geo;
}
