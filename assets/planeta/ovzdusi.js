import * as T from '../vendor/three-187/three.module.js';
import { generator } from './prostor.js?v=d7b2d24b';
import { zaklad, obloha } from './obloha.js?v=d7b2d24b';
import { sitToku } from './spad.js?v=d7b2d24b';
import { hladina, vlny, voda, odrazy } from './hladina.js?v=d7b2d24b';
import { podilKod, HUSTOTA } from './opar.js?v=d7b2d24b';
import { lezi } from './snih.js?v=d7b2d24b';
import { N, rozbehVody, vlnobiti } from './vlnobiti.js?v=d7b2d24b';

function sum() {
  const gen = generator('obloha');
  return dlazdice(Uint8Array.from({ length: 256 * 256 * 4 }, () => gen() * 256), 256);
}

function dlazdice(data, n) {
  const textura = new T.DataTexture(data, n, n);
  textura.wrapS = textura.wrapT = T.RepeatWrapping;
  textura.generateMipmaps = true;
  textura.minFilter = T.LinearMipmapLinearFilter;
  textura.magFilter = T.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

function sit(geo, uniforms, nebe) {
  const material = new T.ShaderMaterial({
    uniforms, side: nebe ? T.BackSide : T.FrontSide, depthWrite: !nebe,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 bod;
    ${nebe ? '' : zaklad + vlny}
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      ${nebe ? '' : `
      vec2 p=world.xz+pocatek.xz;
      float blizko=1.-smoothstep(24.,85.,length(position.xz));
      float h=hloubkaVody(p);
      world.y+=vlna(p,h).z*blizko+nabeh(p,h,rozbehVln(p))*(1.-smoothstep(90.,170.,length(position.xz)));
      `}
      bod=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
      ${nebe ? '' : '#include <logdepthbuf_vertex>'}

      ${nebe ? `#ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position.z=0.;
      #else
        gl_Position.z=gl_Position.w;
      #endif` : ''}
    }`,
    fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      varying vec3 bod;
    ${zaklad}
    ${nebe ? obloha : vlny + podilKod + voda}
    void main(){
      ${nebe ? '' : '#include <logdepthbuf_fragment>'}

      gl_FragColor=vec4(vykresli(normalize(bod-cameraPosition)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.userData.druh = nebe ? 'nebe' : 'voda';
  mesh.renderOrder = nebe ? 8 : 7;
  return mesh;
}

// Proměnné skutečných snímků dají vodě barvu daného místa.
export function ovzdusi(s, cas, hloubka, data, jezero, snimek) {
  const textura = new T.DataTexture(rozbehVody(hloubka, data.size, data.step), data.size, data.size, T.RGFormat);
  textura.magFilter = textura.minFilter = T.LinearFilter;
  textura.needsUpdate = true;
  const mracna = sum(), poleVln = dlazdice(vlnobiti(), N);
  poleVln.anisotropy = 4;
  const sun = new T.Vector3(-.55, .82, .46).normalize();
  const opar = new T.Color(0xc3e6ee);
  s.fog = new T.FogExp2(opar, HUSTOTA.jasno);
  const svitListi=new T.Color(0x9dcaab);
  let prales=0;
  const uniformy = {
    polohaMraku:{value:new T.Vector2()},
    unos:{value:new T.Vector2()}, smerVetru:{value:new T.Vector2(1,0)}, kapky:{value:0},
    cas, den: { value: 1 }, teplo: { value: 0 }, mraky: { value: .14 }, mlha: { value: HUSTOTA.jasno },
    vyska: { value: 0 }, vitr: { value: .4 }, pocatek: { value: new T.Vector3() },
    sun: { value: sun }, opar: { value: opar }, hloubka: { value: textura }, poleSumu: { value: mracna }, vlnobiti: { value: poleVln },
    sirka: { value: data.size * data.step }, jezero: { value: jezero },
    zamrz: { value: new T.Vector4() }, svitLedu: { value: new T.Vector3() },
    zrcadlit: { value: 0 }, zrcadlo: { value: null }, promitni: { value: new T.Matrix4() },
    // Pole výšek dodá až osvětlení, viz krajina.js.
    siluety: { value: null }, datumVysky: { value: 0 }, odrazBrehu: { value: 0 },
    // Do výšky města se opar nepočítá celý, horský vzduch je čistší.
    o_vzduch: { value: new T.Vector3(HUSTOTA.jasno,.7*Math.max(0,data.heights?.[(data.size**2-1)/2]||0),0) },
    o_les: { value: new T.Vector4(svitListi.r,svitListi.g,svitListi.b,0) }, ...snimek,
  };
  const nebe = sit(new T.SphereGeometry(4400, 32, 16), uniformy, true);
  let povrch, nadrze;
  if (data.hloubky) {
    const { body, pole } = sitToku(data);
    povrch = new T.BufferGeometry();
    povrch.setAttribute('position', new T.BufferAttribute(body,3));
    povrch.setIndex(new T.BufferAttribute(pole,1));
    if(data.meta?.pobrezi) {
      // Na pobřeží zůstane rovina moře až k obzoru. Samostatná síť
      // zvýšených jezer nesmí převzít odraz z nulové hladiny.
      nadrze=sit(povrch,{...uniformy,jezero:{value:true},zrcadlit:{value:0},zrcadlo:{value:null}},false);
      s.add(nadrze);
      povrch=hladina();
    } else uniformy.jezero.value = true;
  } else povrch = hladina();
  const more = sit(povrch, uniformy, false);
  // Zrcadlová kamera pro jedinou rovinu by na svahu odrážela dno.
  const rovina=!data.hloubky || !!nadrze;
  const zrusOdrazy = rovina && hloubka.some(h => h > 128) ? odrazy(more, nebe, uniformy) : null;
  const okolni = new T.HemisphereLight(0xfffaff, 0x9f907c, 1.73);
  // Barvy na snímcích jsou vyvážené na bílou. Žlutší slunce by je v poledne posunulo.
  const hlina = new T.Color(0x9f907c), snezna = new T.Color(0xd9e2ec);
  const zlata = new T.Color(0xff9951), mesic = new T.Color(0x9bc7ff);
  const denni = new T.Color(0xfff6e6).multiplyScalar(.937);
  const rano = new T.Color(0xff995d), nocni = new T.Color(0x182b48), denniOpar = new T.Color(0xccdfea);
  const prach = new T.Color(0xe3d2bb);
  let sucho = 0;
  const vysoko = new T.Color(0x7fa2ca), soumrak = new T.Color(0xe4abc6), podMrakem = new T.Color(0x9caab5);
  const sede = new T.Color(0x9aaab6), barva = new T.Color(), vysokeNebe = new T.Color();
  const [offsetX,offsetZ]=data.oblast?.posun||[0,0];
  const osaX=new T.Vector3(),osaY=new T.Vector3(),osaZ=new T.Vector3();
  const svetlo = new T.DirectionalLight(0xffebc8, 2.12);
  Object.assign(svetlo.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: .5, far: 240 });
  // Vzorek stínu má tři centimetry. Větší by dělaly pruhy na sloupcích a zábradlí.
  svetlo.shadow.mapSize.set(2048, 2048);
  svetlo.shadow.normalBias = .045;
  svetlo.shadow.bias = -.00012;
  svetlo.castShadow = true;
  s.add(nebe, more, okolni, svetlo, svetlo.target);
  return {
    sun, opar, uniformy, svetla: { okolni, svetlo },
    // Rudá a písková krajina zbarví i vzduch nad sebou.
    krajina(barva) {
      const s = barva ? (barva[0]-barva[2])/(barva[0]+barva[1]+barva[2]) : 0;
      sucho = .4*T.MathUtils.smoothstep(s,.13,.3);
    },
    krok(p, kamera, pocatek, stav, nadZemi=0, dt=1/60) {
      const { den, soumrak: teplo, mraky, mlha } = stav;
      // Modelový sluneční den. Poloha světla sleduje světové strany i polokouli.
      if (stav.slunceX == null) sun.set(Math.cos(stav.uhel), Math.sin(stav.uhel), 0);
      else sun.set(stav.slunceX,stav.slunceY,stav.slunceZ);
      const zakryti = mraky * mraky;
      const vyska = T.MathUtils.smoothstep(kamera.y + data.waterLevel, 1100, 6400);
      barva.copy(denniOpar).lerp(prach, sucho).lerp(vysoko, vyska).lerp(sede, zakryti);
      opar.copy(nocni).lerp(barva, den).lerp(rano, teplo * (1 - zakryti) * .75);
      // Vlhký vzduch v přízemním patře. Na okraji, ve městě i při
      // výstupu nad koruny propadne účinek pozvolna k nule.
      let hustota=0;
      if(data.oblast?.prales && nadZemi<40){
        const i=(data.size**2-1)/2+Math.round(p.x/data.step)+data.size*Math.round(p.z/data.step);
        for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) if(data.kod[i+x+z*data.size]===10) hustota+=.04;
        // U vodopádu je les otevřený a voda musí být vidět i z dálky.
        hustota*=(1-T.MathUtils.smoothstep(nadZemi,4,36))*(data.vodopady ? .3 : 1);
      }
      prales+=(hustota-prales)*(1-Math.exp(-dt*2.7));
      s.fog.color.copy(opar).lerp(svitListi,prales*den*.64);
      s.fog.density = (data.pohori ? HUSTOTA.jasno : HUSTOTA.bezHor) + HUSTOTA.mlha * mlha + zakryti * HUSTOTA.zatazeno + prales * .0064;
      uniformy.o_vzduch.value.x = uniformy.mlha.value = s.fog.density;
      uniformy.o_les.value.w = prales * den * .64;
      uniformy.den.value = den;
      uniformy.teplo.value = teplo;
      uniformy.mraky.value = mraky;
      // Výřez i pozorovatel se při přechodu mezi díly posunou opačně.
      uniformy.polohaMraku.value.set(27.5+(offsetX+kamera.x)*.0015,19.5+(offsetZ+kamera.z)*.0015);
      uniformy.vyska.value = vyska;
      uniformy.vitr.value = stav.vitr;
      uniformy.smerVetru.value.set(stav.vitrX??1,stav.vitrZ??0);
      uniformy.unos.value.set(stav.unosX??0,stav.unosZ??0);
      uniformy.kapky.value=stav.snih ? 0 : (stav.voda||0);
      uniformy.pocatek.value.copy(pocatek);
      svetlo.color.copy(denni).lerp(zlata, teplo).lerp(mesic, 1 - T.MathUtils.smoothstep(sun.y, -.085, -.006));
      okolni.color.setHex(0x93bafc).lerp(barva.setHex(0xe1ecff).lerp(podMrakem, zakryti), den)
        .lerp(soumrak, teplo * .6);
      // V poledne za jasna je na slunci přes čtyři a půl krát víc světla než
      // ve stínu. Nízké zimní slunce vyrovná delší expozice jako u fotky.
      const expozice = 1 + .3 * den * (1 - T.MathUtils.smoothstep(sun.y, .15, .75));
      svetlo.intensity = (.44 + 2.96 * den) * (1 - zakryti * .88) * expozice;
      okolni.intensity = (.28 + den * .53 + teplo * (.42 + .35 * den) + zakryti * den * 1.56) * expozice;
      okolni.color.lerp(svitListi,prales*.21);
      // Sníh vrací světlo zpátky na zdi a pod římsy.
      okolni.groundColor.copy(hlina).lerp(snezna,.85*(stav.lezi||0));
      // Led na vodě má vlastní materiál. Dostane stejné světlo jako sníh na břehu.
      const { jezera=0, more:slana=0, mraz=0 } = stav.led || {};
      uniformy.zamrz.value.set(jezera,slana,Math.max(lezi(stav.pokryvka),stav.snih ? stav.voda : 0),mraz);
      uniformy.svitLedu.value.setFromColor(barva.copy(svetlo.color).multiplyScalar(Math.abs(sun.y)*svetlo.intensity/Math.PI)
        .add(vysokeNebe.copy(okolni.color).multiplyScalar(okolni.intensity/Math.PI)));
      // Z výšky by se stíny z malého čtverce kolem hráče objevovaly a mizely. Za soumraku a pod
      // mraky žádné nejsou. Přepnout castShadow by znamenalo přeložit znovu shadery celé krajiny
      // a hra by se na tu dobu zastavila. Stín proto jen zeslábne na nulu a mapa se nekreslí.
      const stin = mraky < .84 && Math.abs(sun.y) > .06 ? 1-T.MathUtils.smoothstep(nadZemi,55,120) : 0;
      svetlo.shadow.intensity = stin;
      svetlo.shadow.autoUpdate = stin > 0 || !svetlo.shadow.map;
      nebe.position.copy(kamera);
      // Směr světla oblohy bere Three.js ze skutečné polohy. Po posunu
      // počátku by místo shora svítilo vodorovně z místa přistání.
      okolni.position.copy(pocatek).y += 1;
      if (rovina) more.position.set(kamera.x, 0, kamera.z);
      // Kotva stínové mapy se v rovině kolmé na světlo posouvá
      // po celých texelech. U drobného pohybu tak neskáčou hrany stínů.
      const cil=svetlo.target.position.copy(p);
      if(stin){
        osaZ.copy(sun).multiplyScalar(sun.y<0?-1:1);
        osaX.crossVectors(svetlo.up,osaZ).normalize();
        osaY.crossVectors(osaZ,osaX);
        const krok=64/svetlo.shadow.mapSize.x;
        const x=osaX.dot(cil), y=osaY.dot(cil);
        cil.addScaledVector(osaX,Math.round(x/krok)*krok-x);
        cil.addScaledVector(osaY,Math.round(y/krok)*krok-y);
      }
      svetlo.position.copy(cil).addScaledVector(sun, sun.y < 0 ? -110 : 110);
    },
    zrus() { zrusOdrazy?.(); textura.dispose(); mracna.dispose(); poleVln.dispose(); svetlo.shadow.dispose(); },
  };
}
