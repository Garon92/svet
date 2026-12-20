import { obzor } from './obzor.js?v=e41ce850';
import { zivot } from './zivot.js?v=e41ce850';
import { pobrezi } from './pobrezi.js?v=e41ce850';
import { lanovka } from './lanovka.js?v=e41ce850';
import * as T from '../vendor/three-187/three.module.js';
import { materialPovrchu, strom } from './povrchy.js?v=e41ce850';
import { postavPamatky } from './pamatky.js?v=e41ce850';
import { DIL, klic } from './prostor.js?v=e41ce850';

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
  const uniformy = { cas, den: { value: 1 }, teplo: { value: 0 }, mraky: { value: .14 }, mlha: { value: .00098 }, pocatek: { value: new T.Vector3() }, sun: { value: sun }, opar: { value: opar }, hloubka: { value: textura },
    sirka: { value: data.size * data.step }, jezero: { value: jezero } };
  const shader = (geo, kod, nebe) => new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: uniformy, side: nebe ? T.BackSide : T.FrontSide, depthWrite: !nebe,
    vertexShader: `varying vec3 bod;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      bod=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: `varying vec3 bod; uniform float cas, sirka, den, teplo, mraky, mlha;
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
    vec3 vysoko=mix(vec3(.0026,.0065,.032),vec3(.039,.34,.86),den);
    vysoko=mix(vysoko,vec3(.112,.113,.39),teplo*.7);
    vec3 rgb=mix(opar,vysoko,pow(clamp(dir.y*1.25,0.,1.),.61));
    float souhvezdi=0.;
    if(den<.9 && dir.y>.02){
      vec2 m=dir.xz/(1.+dir.y)*370.;
      float h=hash2(floor(m));
      souhvezdi=smoothstep(.988,1.,h)*(1.-smoothstep(.0,.23,length(fract(m)-.5)));
      rgb+=souhvezdi*(1.-den)*smoothstep(.04,.31,dir.y)*vec3(.68,.81,1.);
    }
    float svit=max(0.,dot(dir,sun));
    rgb+=mix(vec3(1.,.86,.52),vec3(1.,.32,.08),teplo)*(.35*pow(svit,7.)+.6*pow(svit,160.)+2.*smoothstep(.9994,.99977,svit))*(.2+.8*den);
    rgb+=vec3(.72,.85,.98)*smoothstep(.99948,.99972,dot(-sun,dir))*(1.-den);
    vec2 p=dir.xz/max(dir.y,.025)*1.25+vec2(cas*.006,0.);
    float f=.52*noise2(p)+.255*noise2(p*2.15)+.15*noise2(p*4.3)+.075*noise2(p*12.);
    float mrak=smoothstep(.58,.745,f+.395*mraky)*smoothstep(.01,.18,dir.y);
    vec3 c=mix(vec3(.65,.82,.92),vec3(1.,.99,.92),smoothstep(.57,.74,f));
    c=mix(c,vec3(1.,.56,.31),teplo*.85)*mix(.052,1.,den);
    rgb=mix(rgb,c*(1.-mraky*.49),mrak*.94);
    rgb=mix(rgb,opar,clamp((mlha-.001)*110.,0.,.9));
  `, true);
  nebe.renderOrder = 8;
  nebe.userData.druh = 'nebe';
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
    rgb*=mix(vec3(.018,.049,.12),vec3(1.),den)*(1.-mraky*.27);
    float blik=pow(max(0.,dot(vec3(dir.x,-dir.y,dir.z),sun)),45.);
    rgb+=vec3(.95,.46,.16)*(trpyt+.42)*teplo*blik;
    rgb=mix(rgb,opar,1.-exp(-mlha*mlha*d*d));
  `, false);
  voda.userData.druh = 'voda';
  const okolni = new T.HemisphereLight(0xfffaff, 0x92acbc, 1.73);
  const zlata = new T.Color(0xff9a5c), denni = new T.Color(0xffebc8), mesic = new T.Color(0x9bc7ff);
  const rano = new T.Color(0xffb079), nocni = new T.Color(0x193358), denniOpar = new T.Color(0xc3e6ee);
  const sede = new T.Color(0x94afbe), barva = new T.Color();
  const zemepisna = data.origin[1] * Math.PI / 180;
  s.add(nebe, voda, okolni);
  const svetlo = new T.DirectionalLight(0xffebc8, 2.12);
  Object.assign(svetlo.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: .5, far: 240 });
  svetlo.shadow.mapSize.set(1024, 1024);
  svetlo.shadow.normalBias = .045;
  svetlo.shadow.bias = -.00012;
  svetlo.shadow.radius = 2;
  svetlo.castShadow = true;
  s.add(svetlo, svetlo.target);
  return {
    krok(p, kamera, pocatek, stav) {
      const { uhel, den, soumrak, mraky, mlha } = stav;
      // Modelový sluneční den. Pohyb na obloze sleduje světové strany i polokouli.
      const sklon = zemepisna * .78;
      sun.set(Math.cos(uhel), Math.sin(uhel) * Math.cos(sklon), Math.sin(uhel) * Math.sin(sklon));
      barva.copy(denniOpar).lerp(sede, mraky ** 2);
      opar.copy(nocni).lerp(barva, den).lerp(rano, soumrak * (1 - mraky * .76));
      s.fog.color.copy(opar);
      s.fog.density = (kamera.y + data.waterLevel > 2200 ? .00064 : .00096) + .0067 * mlha + mraky ** 2 * .00048;
      uniformy.mlha.value = s.fog.density;
      uniformy.den.value = den;
      uniformy.teplo.value = soumrak;
      uniformy.mraky.value = mraky;
      svetlo.color.copy(denni).lerp(zlata, soumrak).lerp(mesic, 1 - den);
      svetlo.intensity = (.43 + 1.93 * den) * (1 - mraky * .78);
      okolni.color.setHex(0x94bfff).lerp(denniOpar, 1 - den).lerp(barva.setHex(0xfffaff), den);
      okolni.intensity = .32 + 1.42 * den;
      svetlo.castShadow = mraky < .84 && Math.abs(sun.y) > .06;
      uniformy.pocatek.value.copy(pocatek);
      nebe.position.copy(kamera);
      svetlo.target.position.copy(p);
      svetlo.position.copy(p).addScaledVector(sun, sun.y < 0 ? -110 : 110);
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

export function krajina(s, worker, zaklad, lokalita, uspora) {
  const cas = { value: 0 };
  const scena = new T.Group();
  s.add(scena);
  const jezero = lokalita === 'naivasha' || zaklad.data.waterLevel > 0;
  const vzduch = ovzdusi(scena, cas, zaklad.hloubka, zaklad.data, jezero);
  s.fog = scena.fog;
  const obyvatele = zivot(T, scena, zaklad.data, lokalita, uspora);
  const pristav = pobrezi(T, scena, zaklad.data, lokalita);
  const jizda = lanovka(T, scena, zaklad.data);
  const noc = { value: 0 };
  const zeme = materialPovrchu(false, zaklad.data.oblast, noc), domy = materialPovrchu(true, zaklad.data.oblast, noc);
  const relief = sit(zaklad.teren, zeme);
  relief.userData.druh = 'teren';
  scena.add(relief, obzor(T, zaklad.data, zaklad.teren, uspora));
  postavPamatky(T, scena, zaklad.data.pamatky);
  const druhy = [false, true].flatMap((detail) => [false, true].map((p) => strom(p, detail, zaklad.data.oblast)));
  const vitr = { value: 1 };
  const listi = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  listi.onBeforeCompile = (shader) => {
    shader.uniforms.cas = cas;
    shader.uniforms.vitr = vitr;
    shader.vertexShader = 'uniform float cas, vitr;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.x+=vitr*.0018*position.y*position.y*sin(cas*1.5+instanceMatrix[3].x+position.z*.33);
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
        m.userData.druh = m.isInstancedMesh ? 'strom' : 'stavba';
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
        m.userData.druh = m.isInstancedMesh ? 'strom' : 'stavba';
        skupina.add(m);
      }
      scena.add(skupina);
      kresli.set(d.id, { detail: d.detail, skupina });
    }
    dalsi();
  }
  function krok(p, kamera, dt, pocatek, vyska, stav) {
    stin.visible = vyska < 7;
    stin.position.set(p.x, p.y - vyska + .04, p.z);
    stin.material.uniforms.sila.value = .36 * (1 - vyska / 7);
    cas.value = stav.cas;
    vitr.value = stav.vitr;
    noc.value = 1 - stav.den;
    obyvatele.krok(cas.value, p, stav.hodina);
    jizda(cas.value);
    pristav(cas.value);
    vzduch.krok(p, kamera, pocatek, stav);
    okoli(p.x, p.z);
  }
  function okoli(px, pz) {
    const aktualni = klic(Math.round(px / 64), Math.round(pz / 64));
    if (posledni === aktualni) return;
    posledni = aktualni;
    const okolo = [];
    for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) {
      const r = Math.hypot((x + .5) * DIL - px, (z + .5) * DIL - pz);
      if (r <= (uspora ? 810 : 1160)) okolo.push({ x, z, r, detail: r < (uspora ? 234 : 333) });
    }
    oblast = new Map(okolo.sort((a, b) => a.r - b.r).map((d) => [klic(d.x, d.z), d]));
    for (const id of kresli.keys()) if (!oblast.has(id)) odeber(id);
    dalsi();
  }
  return {
    krok, okoli, pridej, stav: () => [kresli.size, oblast.size],
    zrus() {
      for (const id of kresli.keys()) odeber(id);
      obyvatele.zrus();
      vzduch.zrus();
      for (const g of druhy) g.dispose();
      scena.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); m.material?.dispose(); });
      listi.dispose();
      domy.dispose();
      scena.removeFromParent();
    },
  };
}
