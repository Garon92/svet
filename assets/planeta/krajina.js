import { atlasListi, podStromy, trava } from './vegetace.js?v=6898a4cb';
import { obzor } from './obzor.js?v=6898a4cb';
import { zivot } from './zivot.js?v=6898a4cb';
import { pobrezi } from './pobrezi.js?v=6898a4cb';
import { lanovka } from './lanovka.js?v=6898a4cb';
import * as T from '../vendor/three-187/three.module.js';
import { materialPovrchu, strom } from './povrchy.js?v=6898a4cb';
import { postavPamatky } from './pamatky.js?v=6898a4cb';
import { DIL, klic } from './prostor.js?v=6898a4cb';

import { ovzdusi } from './ovzdusi.js?v=6898a4cb';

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
  druhy.push(trava(zaklad.data.oblast));
  const vitr = { value: 1 };
  const podrost = podStromy(zaklad.data);
  const listi = new T.MeshLambertMaterial({ map: atlasListi(), alphaTest: .31, vertexColors: true, side: T.DoubleSide });
  listi.onBeforeCompile = (shader) => {
    shader.uniforms.cas = cas;
    shader.uniforms.vitr = vitr;
    shader.vertexShader = 'uniform float cas, vitr;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      // Trsy blízko kamery, z výšky zůstane souvislá textura plodiny.
      if(uv.x>.502 && uv.x<.582 && uv.y<.41) {
        float blizko=1.-smoothstep(27.,81.,distance(cameraPosition,instanceMatrix[3].xyz));
        transformed.xz*=1.24;
        transformed.y=transformed.y*blizko-(1.-blizko)*.18;
        transformed.x+=.105*vitr*max(0.,transformed.y)*sin(cas*2.7+instanceMatrix[3].x*.4+instanceMatrix[3].z*.9);
      }
      float faze=cas*1.54+instanceMatrix[3].x*.58+instanceMatrix[3].z*.18;
      transformed.x+=vitr*.00115*position.y*position.y*sin(faze+position.z*.33);
      transformed.y+=vitr*.0032*position.y*sin(faze*2.7+position.x*2.4);
    `);
    // Normály listí míří od středu trsu na obou stranách.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb/=max(.36,diffuseColor.a);
    `).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      if(vMapUv.y>.5 || vMapUv.x<.5 || vMapUv.x>.585) normal*=faceDirection;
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
        m.userData.druh = 'stavba';
        m.userData.predmety = d.predmety;
        skupina.add(m);
      }
      if (d.detail) podrost.pridej(skupina, d.les);
      const p = new T.Object3D(), c = new T.Color();
      for (const typ of [0, 1, 2]) {
        let n = 0;
        for (let i = 5; i < d.les.length; i += 7) if (d.les[i] === typ) n++;
        if (!n) continue;
        const m = new T.InstancedMesh(druhy[typ === 2 ? 4 : (d.detail ? 2 : 0) + typ], listi, n);
        n = 0;
        for (let i = 0; i < d.les.length; i += 7) {
          if (d.les[i + 5] !== typ) continue;
          p.position.fromArray(d.les, i);
          p.rotation.y = d.les[i + 4];
          const velikost = d.les[i + 3];
          p.scale.set(velikost, velikost * (.9 + d.les[i+6] * .24), velikost * (1.07 - d.les[i+6] * .17));
          p.updateMatrix();
          m.setMatrixAt(n, p.matrix);
          const f = d.les[i + 6];
          m.setColorAt(n++, c.setRGB(.68 + f * .56, .73 + f * .38, 1.1 - f * .45));
        }
        m.castShadow = d.detail && typ !== 2;
        if (typ === 2) m.raycast = () => {};
        else m.userData.druh = 'strom';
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
    zeme.userData.pocasi.set(stav.snih ? 0 : stav.voda, stav.snih ? stav.voda : 0);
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
      listi.map.dispose();
      listi.dispose();
      podrost.zrus();
      domy.dispose();
      scena.removeFromParent();
    },
  };
}
