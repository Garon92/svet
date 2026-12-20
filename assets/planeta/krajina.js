import { pobrezi } from './pobrezi.js?v=86617177';
import { lanovka } from './lanovka.js?v=86617177';
import * as T from '../vendor/three-187/three.module.js';
import { DIL, klic, generator } from './prostor.js?v=86617177';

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

// Vlastní obloha, jemné hřebínky vln, odlesky a pás příboje podle skutečné hloubky.
function ovzdusi(s, cas, hloubka, data, jezero) {
  const textura = new T.DataTexture(hloubka, data.size, data.size, T.RedFormat);
  textura.magFilter = textura.minFilter = T.LinearFilter;
  textura.needsUpdate = true;
  const sun = new T.Vector3(-.55, .82, .46).normalize();
  const opar = new T.Color(0xc3e6ee);
  s.fog = new T.FogExp2(opar, .00098);
  const uniformy = { cas, pocatek: { value: new T.Vector3() }, sun: { value: sun }, opar: { value: opar }, hloubka: { value: textura },
    sirka: { value: data.size * data.step }, jezero: { value: jezero } };
  const shader = (geo, kod, nebe) => new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: uniformy, side: nebe ? T.BackSide : T.FrontSide, depthWrite: !nebe,
    vertexShader: `varying vec3 bod;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      bod=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: `varying vec3 bod; uniform float cas, sirka;
      uniform sampler2D hloubka;
      uniform vec3 opar, sun, pocatek;
      uniform bool jezero;
      ${sum}
      void main(){
        vec3 dir=normalize(bod-cameraPosition);
        ${kod}
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  }));
  const nebe = shader(new T.SphereGeometry(4400, 32, 16), `
    vec3 rgb=mix(opar,vec3(.039,.34,.86),pow(clamp(dir.y*1.25,0.,1.),.61));
    float svit=max(0.,dot(dir,sun));
    rgb+=vec3(1.,.86,.52)*(.35*pow(svit,7.)+.6*pow(svit,160.)+2.*smoothstep(.99965,.99987,svit));
    vec2 p=dir.xz/max(dir.y,.025)*1.25+vec2(cas*.006,0.);
    float f=.52*noise2(p)+.255*noise2(p*2.15)+.15*noise2(p*4.3)+.075*noise2(p*12.);
    float mrak=smoothstep(.525,.688,f)*smoothstep(.02,.2,dir.y);
    rgb=mix(rgb,mix(vec3(.65,.82,.92),vec3(1.,.99,.92),smoothstep(.57,.74,f)),mrak*.91);
  `, true);
  nebe.renderOrder = 8;
  const voda = shader(new T.PlaneGeometry(8000, 8000).rotateX(-Math.PI / 2), `
    vec2 p=bod.xz+pocatek.xz;
    float d=distance(bod,cameraPosition);
    float h=(texture2D(hloubka,p/sirka+.5).r-.502)*31.875;
    float n=noise2(p*vec2(.55,1.9)+vec2(cas*.32,-cas*.66));
    float male=noise2(p*vec2(1.63,6.41)+vec2(-cas*.45,cas*.92));
    float vlnka=mix(n,male,.41);
    float f=1.-abs(dir.y);
    vec3 rgb=mix(jezero?vec3(.13,.49,.39):vec3(.045,.72,.59), jezero?vec3(.046,.21,.23):vec3(.009,.17,.35),smoothstep(0.,13.,h));
    rgb+=vec3(.034,.12,.12)*(vlnka-.49)*2.;
    rgb=mix(rgb,opar,.53*pow(f,4.));
    float trpyt=smoothstep(.78,.93,vlnka)*smoothstep(.1,.45,f)*(1.-.86*smoothstep(50.,510.,d));
    rgb+=vec3(.91,.97,.99)*trpyt;
    float vlna=sin(h*4.2+cas*1.8+1.6*n+.9*noise2(p*.13));
    float pena=(1.-smoothstep(.02,.43,h+.19*n))+.84*smoothstep(.69,.94,vlna-.17*male)*(1.-smoothstep(.4,2.4,h));
    rgb=mix(rgb,vec3(.91,1.,1.),pena*(jezero?.23:.86));
    rgb=mix(rgb,opar,1.-exp(-.00000096*d*d));
  `, false);
  s.add(nebe, voda, new T.HemisphereLight(0xfffaff, 0x92acbc, 1.73));
  const svetlo = new T.DirectionalLight(0xffebc8, 2.12);
  Object.assign(svetlo.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: .5, far: 240 });
  svetlo.shadow.mapSize.set(1024, 1024);
  svetlo.shadow.normalBias = .045;
  svetlo.shadow.bias = -.00012;
  svetlo.shadow.radius = 2;
  svetlo.castShadow = true;
  s.add(svetlo, svetlo.target);
  return {
    krok(p, kamera, pocatek) {
      uniformy.pocatek.value.copy(pocatek);
      nebe.position.copy(kamera);
      svetlo.target.position.copy(p);
      svetlo.position.copy(p).addScaledVector(sun, 110);
    },
    zrus() { textura.dispose(); svetlo.shadow.dispose(); },
  };
}

function sit({ body, barvy, normaly, pole, uv }, material) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(body, 3));
  geo.setAttribute('color', new T.BufferAttribute(barvy, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normaly, 3));
  if (pole) geo.setIndex(new T.BufferAttribute(pole, 1));
  if (uv) geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const m = new T.Mesh(geo, material);
  m.receiveShadow = true;
  return m;
}

// Detaily oken jsou součástí společného materiálu. UV čítá okna a patra.
function materialPovrchu(domy) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: domy ? T.DoubleSide : T.FrontSide });
  mat.customProgramCacheKey = () => domy ? 'fasada' : 'zem';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 misto; varying vec2 patro;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n misto=position; patro=uv;');
    shader.fragmentShader = `varying vec3 misto; varying vec2 patro;
      ${sum}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float dal=length(vViewPosition);
      ${domy ? `
      if(patro.x>=0. && dal<540.) {
        vec2 stred=abs(fract(patro)-.5);
        vec3 zed=diffuseColor.rgb;
        if(stred.y>.445) zed*=.83;
        if(stred.x<.302 && stred.y<.323){
          zed=vec3(.91,.87,.75);
          if(stred.x<.267 && stred.y<.29 && stred.x>.014){
            zed=mix(vec3(.025,.083,.125),vec3(.23,.48,.56),fract(patro.y)*(.44+.6*hash2(floor(patro))));
          }
        }
        diffuseColor.rgb=mix(zed,diffuseColor.rgb,smoothstep(275.,540.,dal));
      }` : `
      vec2 p=misto.xz+misto.y*vec2(.22,.93);
      float velke=noise2(p*.087)+.47*noise2(p*.55);
      float drobne=(noise2(p*3.1)+noise2(p*67.)-1.)*(1.-smoothstep(5.,32.,dal));
      diffuseColor.rgb*=.79+.31*velke+.24*drobne;
      `}
    `);
  };
  return mat;
}

// Větve, koruny a listy palem sloučené do jednoho modelu pro všechny instance stejného typu.
function strom(palma, detail, akacie) {
  const body = [], odstiny = [], nahoda = generator('strom');
  function cast(geo, barva, x, y, z, w, h, d, otoceni = 0) {
    const c = new T.Color(barva);
    geo.scale(w, h, d).rotateZ(otoceni).translate(x, y, z);
    const p = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count || p.count); i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      body.push(p.getX(j), p.getY(j), p.getZ(j));
      c.toArray(odstiny, odstiny.length);
    }
    geo.dispose();
  }
  const vyska = palma ? 8 : 5;
  cast(new T.CylinderGeometry(.13, .29, 1, detail ? 7 : 3), 0x76513a, 0, vyska / 2, 0, 1, vyska, 1, palma ? -.09 : 0);
  if (!palma || !detail) {
    const r = akacie ? 5 : palma ? 2.35 : 3.8;
    cast(new T.IcosahedronGeometry(1, 0), akacie ? 0x6a892e : 0x4d9534, palma ? .36 : 0, vyska + 1.2, 0, r, akacie || palma ? 1.27 : 3.5, r);
    if (detail) for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      cast(new T.IcosahedronGeometry(1, 0), [0x519333, 0x6eab39, 0x34813c, 0x529c45, 0x86b945][i],
        Math.cos(a) * r * .58, vyska + nahoda() * 2.6, Math.sin(a) * r * .58, r * .68, akacie ? 1.14 : 2.3, r * .63);
    }
  } else {
    for (let i = 0; i < 13; i++) {
      const a = 2.4 * i, r = 2.3 + nahoda() * 2.1, zdvih = (i % 3) * .9;
      const c = new T.Color([0x458537, 0x78ae32, 0x9cc842][i % 3]);
      function list(t, strana) {
        const sirka = strana * Math.sin(t * Math.PI) * .53;
        body.push(.72 + Math.cos(a) * r * t + Math.sin(a) * sirka, 7.92 + t * (zdvih + 2.9) - 4.5 * t * t - Math.abs(sirka) * .66,
          Math.sin(a) * r * t - Math.cos(a) * sirka);
        c.toArray(odstiny, odstiny.length);
      }
      for (let j = 0; j < 5; j++) for (const strana of [-1, 1]) {
        const u = j / 5, v = (j + 1) / 5;
        list(u, 0); list(u, strana); list(v, 0);
        list(v, 0); list(u, strana); list(v, strana);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(body, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
  geo.computeVertexNormals();
  return geo;
}

export function krajina(s, worker, zaklad, lokalita, uspora) {
  const cas = { value: 0 };
  const scena = new T.Group();
  s.add(scena);
  const jezero = lokalita === 'naivasha';
  const vzduch = ovzdusi(scena, cas, zaklad.hloubka, zaklad.data, jezero);
  const pristav = pobrezi(T, scena, zaklad.data, lokalita);
  const jizda = lanovka(T, scena, zaklad.data);
  const zeme = materialPovrchu(false), domy = materialPovrchu(true);
  scena.add(sit(zaklad.teren, zeme));
  const druhy = [false, true].flatMap((detail) => [false, true].map((p) => strom(p, detail, jezero)));
  const listi = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  listi.onBeforeCompile = (shader) => {
    shader.uniforms.cas = cas;
    shader.vertexShader = 'uniform float cas;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.x+=.0013*position.y*position.y*sin(cas*1.5+instanceMatrix[3].x+position.z*.33);
    `);
  };
  // Kontaktní stín pomáhá při dosedání i na zařízení bez dynamických stínů.
  const stin = new T.Mesh(new T.PlaneGeometry(1.75, 1.35).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { sila: { value: .4 } },
    vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v; uniform float sila; void main(){gl_FragColor=vec4(.08,.075,.09,sila*(1.-smoothstep(.03,.5,length(v-.5))));}',
  }));
  scena.add(stin);
  const kresli = new Map(), ceka = new Map();
  let oblast = new Map(), posledni = '';
  const dalsi = () => {
    for (const [id, d] of oblast) {
      if (ceka.size >= 3) return;
      if (ceka.has(id) || kresli.get(id)?.detail === d.detail) continue;
      ceka.set(id, d);
      worker.postMessage({ druh: 'dil', ...d });
    }
  };
  function odeber(id) {
    const stary = kresli.get(id);
    if (!stary) return;
    for (const m of stary.skupina.children) {
      if (m.isInstancedMesh) m.dispose();
      else m.geometry.dispose();
    }
    stary.skupina.removeFromParent();
    kresli.delete(id);
  }
  function pridej(d) {
    ceka.delete(d.id);
    if (oblast.has(d.id)) {
      odeber(d.id);
      const skupina = new T.Group();
      if (d.body.length) {
        const m = sit(d, domy);
        m.castShadow = d.detail;
        skupina.add(m);
      }
      const p = new T.Object3D(), c = new T.Color();
      for (const typ of [0, 1]) {
        let n = 0;
        for (let i = 5; i < d.les.length; i += 7) if (d.les[i] === typ) n++;
        if (!n) continue;
        const m = new T.InstancedMesh(druhy[(d.detail ? 2 : 0) + typ], listi, n);
        n = 0;
        for (let i = 0; i < d.les.length; i += 7) {
          if (d.les[i + 5] !== typ) continue;
          p.position.fromArray(d.les, i);
          p.rotation.y = d.les[i + 4];
          p.scale.setScalar(d.les[i + 3]);
          p.updateMatrix();
          m.setMatrixAt(n, p.matrix);
          const f = d.les[i + 6];
          m.setColorAt(n++, c.setRGB(.5 + f * .62, .55 + f * .47, .69 + (1 - f) * .37));
        }
        m.castShadow = d.detail;
        skupina.add(m);
      }
      scena.add(skupina);
      kresli.set(d.id, { detail: d.detail, skupina });
    }
    dalsi();
  }
  function krok(p, kamera, dt, pocatek, vyska = 0) {
    stin.visible = vyska < 7;
    stin.position.set(p.x, p.y - vyska + .04, p.z);
    stin.material.uniforms.sila.value = .36 * (1 - vyska / 7);
    cas.value += dt;
    jizda(cas.value);
    pristav(cas.value);
    vzduch.krok(p, kamera, pocatek);
    const aktualni = klic(Math.round(p.x / 64), Math.round(p.z / 64));
    if (posledni === aktualni) return;
    posledni = aktualni;
    const okolo = [];
    for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) {
      const r = Math.hypot((x + .5) * DIL - p.x, (z + .5) * DIL - p.z);
      if (r <= (uspora ? 810 : 1160)) okolo.push({ x, z, r, detail: r < (uspora ? 234 : 333) });
    }
    oblast = new Map(okolo.sort((a, b) => a.r - b.r).map((d) => [klic(d.x, d.z), d]));
    for (const id of kresli.keys()) if (!oblast.has(id)) odeber(id);
    dalsi();
  }
  return {
    krok, pridej, stav: () => [kresli.size, oblast.size],
    zrus() {
      for (const id of kresli.keys()) odeber(id);
      vzduch.zrus();
      for (const g of druhy) g.dispose();
      scena.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); m.material?.dispose(); });
      listi.dispose();
      domy.dispose();
      scena.removeFromParent();
    },
  };
}
