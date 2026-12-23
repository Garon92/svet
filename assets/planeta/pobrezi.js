import { objev } from './objevy.js?v=569592e4';
// Místní motivy rozmístěné podle břehu. Pozice lodí, sítí, ptáků a travin jsou odhady hry.
// Vzor vahadla a kamenných závaží: https://www.keralatourism.org/kochi/chinese-fishing-nets-kochi
import { generator, povrch } from './prostor.js?v=569592e4';

// Sdružená geometrie s barvami vrcholů. Každá loď se hýbe jako celek.
function model(T, scena) {
  const body = [], odstiny = [], barva = new T.Color();
  function stena(rgb, a, b, c, d) {
    barva.setHex(rgb);
    body.push(...a, ...b, ...c);
    if (d) body.push(...a, ...c, ...d);
    for (let i = 0; i < (d ? 6 : 3); i++) barva.toArray(odstiny, odstiny.length);
  }
  function tyc(rgb, a, b, r, konec = r) {
    const smer = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize();
    const u = new T.Vector3(0, 1, 0);
    if (Math.abs(smer.y) > .99) u.set(1, 0, 0);
    u.cross(smer).normalize();
    const v = new T.Vector3().crossVectors(u, smer);
    const okraj = ([x, y, z], dir, w) => [x + w * dir.x, y + w * dir.y, z + w * dir.z];
    const nu = u.clone().negate(), nv = v.clone().negate();
    for (const [p, q] of [[u, v], [v, nu], [nu, nv], [nv, u]]) {
      stena(rgb, okraj(a, p, r), okraj(a, q, r), okraj(b, q, konec), okraj(b, p, konec));
    }
  }
  function pridej(volby = {}) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(body, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(odstiny, 3));
    geo.computeVertexNormals();
    const sit = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...volby }));
    sit.castShadow = !volby.transparent;
    scena.add(sit);
    return sit;
  }
  return { stena, tyc, pridej };
}

const drevo = 0x754025, svetle = 0xcb9052, provaz = 0x43332a;
const platno = 0xfff0cc, zlata = 0xffbc22, koral = 0xf54b26, tmava = 0x142a43;

function lod(T, scena, x, u, smer, lak, striska, velikost = 1) {
  const { stena, tyc, pridej } = model(T, scena);
  // Lehce zvednutá příď i záď, souvislé pruhy podél obšívky.
  const trup = (i, s, h) => {
    const t = i / 6;
    return [t * (3.8 + .26 * h), h + .42 * t ** 4, s * (1 - t ** 2) * (.8 + .24 * h)];
  };
  for (let i = -6; i < 6; i++) {
    for (const s of [-1, 1]) for (const [a, b, barva] of [[-.5, .15, tmava], [.15, .55, lak], [.55, .66, platno], [.66, .76, drevo]]) {
      stena(barva, trup(i, s, a), trup(i + 1, s, a), trup(i + 1, s, b), trup(i, s, b));
    }
    stena(i % 2 ? svetle : drevo, trup(i, -1, .28), trup(i, 1, .28), trup(i + 1, 1, .28), trup(i + 1, -1, .28));
  }
  for (const i of [-4, -2, 0, 2, 4]) tyc(svetle, trup(i, -1, .64), trup(i, 1, .64), .145);
  for (const s of [-1, 1]) {
    tyc(tmava, [s * 2.5, .7, .05], [s * .32, .88, s * .94], .042);
    if (striska) {
      for (const a of [-1.6, 1.15]) tyc(drevo, [a, .55, s * .73], [a, 2.08, s * .73], .064);
      for (let i = 0; i < 7; i++) {
        const a = i * .48 - 1.9, b = a + .48, c = i % 2 ? platno : zlata;
        stena(c, [a, 2.33, 0], [a, 2, s], [b, 2, s], [b, 2.33, 0]);
        stena(c, [a, 2, s], [a + .24, 1.84, s], [b, 2, s]);
      }
    }
  }
  tyc(drevo, [2.28, .5, 0], [2.28, 2.74, 0], .052);
  stena(koral, [2.28, 2.74, 0], [3.19, 2.51, .12], [2.28, 2.28, 0]);
  const sit = pridej();
  sit.userData.objev = { ...objev.lod, puvod: 'Jde o kulisu pobřežní výpravy. Tvar člunu i jeho polohu odhadla hra.' };
  sit.scale.setScalar(velikost);
  sit.position.set(x, 0, -u);
  return (cas) => {
    const t = 1.9 * cas + x;
    sit.position.y = .054 * Math.sin(t);
    sit.rotation.set(.053 * Math.sin(t + 1), smer + .026 * Math.sin(.33 * t), .019 * Math.cos(t), 'YXZ');
  };
}

function site(T, scena, breh) {
  const { stena, tyc, pridej } = model(T, scena);
  const sit = model(T, scena);
  for (const u of [36, 67, 99, 132]) {
    const x = breh(u);
    if (x == null) continue;
    const sklon = Math.atan((breh(u + 3) - breh(u - 3)) / 6);
    const c = Math.cos(sklon), s = Math.sin(sklon);
    // Místní osa a míří na moře, b podél břehu.
    const bod = (a, y, b = 0) => [x - a * c + b * s, y, -u - a * s - b * c];
    for (let i = 0; i < 28; i++) {
      const a = i * .34 - 5, b = a + .326;
      stena(i % 2 ? svetle : 0xb07645, bod(a, .88, -1.6), bod(b, .88, -1.6), bod(b, .88, 1.6), bod(a, .88, 1.6));
    }
    for (const b of [-1.4, 1.4]) {
      tyc(drevo, bod(-5, .76, b), bod(4.5, .76, b), .19);
      for (const a of [-4.6, -.35, 3.9]) tyc(drevo, bod(a, -2, b), bod(a, 1.26, b), .17);
      for (const a of [-1.2, 4.1]) tyc(drevo, bod(a, .83, b), bod(1.7, 5.2, b), .145);
      tyc(svetle, bod(-4.4, 2.1, b), bod(1.7, 5.2, b), .1);
      tyc(provaz, bod(1.7, 5.2, b), bod(7.7, 10.1), .056);
    }
    tyc(drevo, bod(1.7, 5.15, -1.75), bod(1.7, 5.15, 1.75), .19);
    tyc(0x754727, bod(-4.6, 1.9), bod(9.8, 8.82), .24, .145);
    tyc(drevo, bod(7.7, 7.72), bod(7.7, 10.5), .13);
    tyc(provaz, bod(-4.5, 1.9), bod(7.7, 10.1), .046);
    stena(koral, bod(7.7, 10.49), bod(7.7, 9.84), bod(6.14, 10.04, .35));
    for (let i = 0; i < 4; i++) {
      const a = -4 + .65 * i;
      tyc(provaz, bod(a, 2.22 + .31 * i), bod(a, 1.38 + .18 * i), .035);
      tyc(0x544e41, bod(a, 1.46 + .18 * i), bod(a, 1.05 + .18 * i), .26, .17);
    }
    // Čtyři ohebná ramena a prověšená síť zvednutá nad hladinu.
    const roh = (a, b) => bod(10 + 5.5 * a, 1.1 + (a * a + b * b) * 1.39, b * 5.5);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const vrchol = bod(9.8, 8.82);
      const ohyb = bod(10 + a * 3.8, 7.32, b * 3.8);
      tyc(svetle, vrchol, ohyb, .14, .093);
      tyc(drevo, ohyb, roh(a, b), .093, .057);
      tyc(provaz, bod(7.7, 10.1), ohyb, .04);
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 5 - 1, b = a + .2;
      for (let j = 0; j < 10; j++) {
        const c = j / 5 - 1, d = c + .2;
        sit.stena(0x1e665b, roh(a, c), roh(a, d), roh(b, d), roh(b, c));
      }
      for (const s of [-1, 1]) {
        tyc(provaz, roh(a, s), roh(b, s), .043);
        tyc(provaz, roh(s, a), roh(s, b), .043);
      }
    }
  }
  pridej().userData.objev = objev.site;
  sit.pridej({ transparent: true, opacity: .46, depthWrite: false }).userData.objev = objev.site;
}

function travy(T, scena, teren) {
  const nahoda = generator('naivasha/porost');
  const { stena, pridej } = model(T, scena);
  function trs(x, z, y, h, sitina) {
    for (let i = 0; i < 7; i++) {
      const u = nahoda() * Math.PI * 2, v = (.5 + .5 * nahoda()) * h;
      const a = Math.cos(u), b = Math.sin(u), sirka = .095 * h;
      const k = .25 * h, dx = x + a * k, dz = z + b * k;
      const barva = sitina ? (i % 2 ? 0x9ca839 : 0x607a2c) : (i % 2 ? 0xbba54a : 0x94a840);
      stena(barva, [dx - b * sirka, y, dz + a * sirka], [x + a * v * .7, y + v, z + b * v * .7], [dx + b * sirka, y, dz - a * sirka]);
      if (sitina && i === 1) {
        stena(0x79973d, [dx - .045, y, dz], [dx, y + v * 1.3, dz], [dx + .045, y, dz]);
        stena(0x975320, [dx - .053, y + v * 1.14, dz], [dx, y + v * 1.45, dz], [dx + .053, y + v * 1.14, dz]);
      }
    }
  }
  // Roztroušené trsy u cesty k vodě a pás rákosí jen tam, kde to dovolí výška břehu.
  for (let i = 0; i < 340; i++) {
    const x = (nahoda() - .5) * 47, z = 5 - nahoda() * 36;
    const y = teren(x, -z);
    if (y > 1.5 && Math.abs(x) > 1.65) trs(x, z, y - .1, .29 + .43 * nahoda(), false);
  }
  for (let i = 0; i < 490; i++) {
    const x = 420 * nahoda() - 210, u = 200 * nahoda() - 28;
    if (Math.abs(teren(x, u)) > 2.3) continue;
    for (let j = 0; j < 26; j++) {
      const a = x + nahoda() * 9, b = u + nahoda() * 7;
      const y = teren(a, b);
      if (y > -.56 && y < 1.45) trs(a, -b, y - .24, 1 + .99 * nahoda(), true);
    }
  }
  const sit = pridej();
  sit.castShadow = false;
}

function hejno(T, scena) {
  // Jeden buffer pro celé hejno. Zápěstí křídel sledují ramena s krátkým zpožděním.
  const { stena, pridej } = model(T, scena);
  const bila = 0xfff5dc, zobak = 0xe59a33;
  const [hlava, ocas] = [[0, .085, -.43], [0, .02, .44]];
  for (const s of [-1, 1]) {
    const bok = [s * .115, -.02, .04], loket = [s * .57, .08, -.12];
    stena(bila, hlava, [0, -.13, .08], ocas, bok);
    stena(zobak, hlava, [s * .048, .012, -.4], [0, .02, -.68]);
    stena(bila, [0, .08, -.13], bok, [s * .6, .08, .27], loket);
    stena(tmava, loket, [s * .6, .08, .27], [s * 1.1, .02, .25], [s * 1.19, .02, .03]);
    stena(tmava, [s * .7, .05, .23], [s * 1.11, 0, .35], [s * .99, .02, .19]);
  }
  const ptak = pridej();
  ptak.castShadow = false;
  const cas = { value: 0 };
  ptak.material.onBeforeCompile = (shader) => {
    shader.uniforms.cas = cas;
    shader.vertexShader = 'uniform float cas;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float a=abs(position.x), faze=instanceMatrix[1].y*80.;
      float mach=sin(cas*10.+faze-a*.65)*smoothstep(-.4,.4,sin(cas*1.6+faze));
      transformed.y+=max(0.,a-.09)*(.21+.55*mach);
      transformed.x*=1.-.15*mach*mach;
    `);
  };
  scena.remove(ptak);
  const ptaci = new T.InstancedMesh(ptak.geometry, ptak.material, 12);
  ptaci.geometry.addEventListener('dispose', () => ptaci.dispose());
  scena.add(ptaci);
  ptaci.userData.objev = objev.ptaci;
  ptaci.frustumCulled = false;
  const p = new T.Object3D();
  return (t) => {
    cas.value = t;
    for (let i = 0; i < ptaci.count; i++) {
      const daleko = i >= 5;
      const a = t * (daleko ? .125 : .235) + i * .18 - 1.54 - (daleko ? 1.8 : 0);
      const r = (daleko ? 52 : 20) + 3 * (i % 3);
      p.position.set(Math.cos(a) * r - 3, (daleko ? 9 : 19) + 1.35 * Math.sin(2.6 * a + i), Math.sin(a) * r - (daleko ? 128 : 43));
      p.rotation.set(0, Math.PI - a, .18, 'YXZ');
      p.scale.setScalar(.85 + .04 * i);
      p.updateMatrix();
      ptaci.setMatrixAt(i, p.matrix);
    }
    ptaci.instanceMatrix.needsUpdate = true;
    ptaci.computeBoundingSphere();
  };
}

export function pobrezi(T, scena, data, lokalita) {
  if (lokalita === 'rio') return plaz(T, scena, data);
  if (lokalita !== 'kochi' && lokalita !== 'naivasha') return () => {};
  const jezero = lokalita === 'naivasha';
  const skupina = new T.Group(), smer = (jezero ? 235 : 30) * Math.PI / 180;
  const [x, z] = data.spawn, c = Math.cos(smer), s = Math.sin(smer), h = povrch(data);
  skupina.position.set(x, 0, z);
  skupina.rotation.y = -smer;
  scena.add(skupina);
  const teren = (v, u) => h(x + c * v + s * u, z + s * v - c * u);
  function breh(u) {
    for (let v = -50; v <= 75; v += .5) if (teren(v, u) > 0) return v;
    return null;
  }
  const pohyby = [];
  if (jezero) {
    travy(T, skupina, teren);
    pohyby.push(hejno(T, skupina), lod(T, skupina, 36, 86, .24, 0x198c99, true), lod(T, skupina, -32, 125, -.32, 0xc13e23, false, .87));
  } else {
    site(T, skupina, breh);
    pohyby.push(lod(T, skupina, -23.5, 29, -.36, 0xd83920, true),
      lod(T, skupina, -13, 54, .12, 0x138094, false, .85), lod(T, skupina, 4, 108, -.5, 0x1e64ae, true));
  }
  const krok = (t) => { for (const pohyb of pohyby) pohyb(t); };
  krok(0);
  return krok;
}

// Slunečníky a osušky jsou herní dekorace na písku uvnitř obrysu Praia Vermelha.
function plaz(T, scena, data) {
  const { stena, tyc, pridej } = model(T, scena);
  const h = povrch(data);
  for (const [x, z, lak] of [[-43, 45, 0xee4938], [-50, 37, 0x009b94], [-45, 21, zlata],
    [-41, 5, 0x1488bd], [-49, -10, 0xed5340], [-43, 86, 0x298bca], [-59, 94, zlata]]) {
    const y = h(x, z);
    tyc(svetle, [x, y - .2, z], [x, y + 2.56, z], .037);
    function vrch(i, r, v) {
      const a = i * Math.PI / 6;
      return [x + Math.sin(a) * r, y + v, z + Math.cos(a) * r];
    }
    for (let i = 0; i < 12; i++) {
      const c = i % 2 ? lak : platno;
      stena(c, [x, y + 2.52, z], vrch(i, .89, 2.32), vrch(i + 1, .89, 2.32));
      stena(c, vrch(i, .89, 2.32), vrch(i, 1.59, 1.96), vrch(i + 1, 1.59, 1.96), vrch(i + 1, .89, 2.32));
      stena(c, vrch(i, 1.59, 1.96), vrch(i + .5, 1.54, 1.81), vrch(i + 1, 1.59, 1.96));
    }
    const r = (u, v) => [x + u, h(x + u, z + v) + .035, z + v];
    for (let i = 0; i < 9; i++) {
      const a = i * .2 - .45;
      stena(i === 1 || i === 7 ? platno : lak, r(a, .38), r(a, 1.17), r(a + .2, 1.17), r(a + .2, .38));
    }
  }
  pridej().userData.objev = objev.plaz;
  const plachetnice = model(T, scena);
  plachetnice.tyc(tmava, [0, 0, 0], [0, 11, 0], .065);
  plachetnice.stena(platno, [0, 10.8, 0], [0, 1.8, 0], [-5, 2, .3]);
  plachetnice.stena(zlata, [.3, 9.3, 0], [4, 1.6, .3], [.3, 1.55, 0]);
  for (const strana of [-1, 1]) {
    const z = strana * 1.15;
    plachetnice.stena(koral, [-5, 1.08, z], [5, 1.08, 0], [3, -.3, 0], [-4, -.3, z * .68]);
    plachetnice.stena(platno, [-5, 1.08, z], [5, 1.08, 0], [5, 1.33, 0], [-5, 1.33, z]);
  }
  plachetnice.stena(koral, [-5, 1.08, -1.15], [-5, 1.08, 1.15], [-4, -.3, .78], [-4, -.3, -.78]);
  plachetnice.stena(platno, [-5, 1.3, -1.15], [-5, 1.3, 1.15], [5, 1.3, 0]);
  const lodka = plachetnice.pridej();
  lodka.userData.objev = { ...objev.lod, nazev: 'Plachetnice', puvod: 'Plachetnice je součástí výpravy. Hra odhadla její podobu i místo na vodě.' };
  lodka.position.set(62, 0, 69);
  lodka.rotation.y = 1.17;
  return (t) => {
    lodka.rotation.z = .047 * Math.sin(t * 1.7);
    lodka.position.y = .09 * Math.cos(t);
  };
}
