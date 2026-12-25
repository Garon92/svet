// Sloupy a dráty nad ulicemi. V Japonsku, Indii, Vietnamu, Latinské Americe nebo na
// předměstích USA vede proud nad zemí, v evropských městech pod chodníkem. Mapa vede
// jen velká vedení, proto podíl ulic a podobu sloupů odhadujeme podle země.
import { generator, klicMista, omez } from './prostor.js?v=0e2abc97';

const drevene = new Set('USA CAN AUS NZL GBR IRL NOR SWE FIN EST LVA LTU RUS UKR BLR KEN UGA TZA RWA BDI GHA NGA ETH MDG ZMB ZWE MWI MOZ CMR'.split(' '));
// Kde se na sloupech hromadí svazky telefonních a internetových kabelů.
const svazky = new Set('THA VNM IND PHL NPL BGD PAK LKA KHM IDN LAO MMR BRA MEX PER ECU COL BOL GTM HND SLV NIC DOM VEN EGY NGA'.split(' '));
const vychodni = new Set(['JPN', 'KOR', 'TWN', 'CHN']);
const rozlehle = new Set(['USA', 'CAN', 'AUS', 'NZL']);
const bezSloupu = new Set(['motorway', 'trunk', 'track', 'path', 'footway', 'pedestrian', 'steps', 'cycleway']);
// Víc sloupů nemá ani hustá čtvrť v Tokiu nebo v Dillí.
const NEJVIC = 7000;
// Výška, rozestup, odstup od kraje vozovky a tloušťka u paty a u vrcholu.
const rozmery = { japonsky:[10.4, 30, .52, .17, .1], dreveny:[9.9, 40, .75, .15, .1], betonovy:[8.7, 34, .5, .14, .08] };
export const druhSloupu = stat => stat === 'JPN' || stat === 'TWN' || stat === 'KOR' ? 'japonsky' : drevene.has(stat) ? 'dreveny' : 'betonovy';

// Podíl ulic se sloupy. Široké třídy a husté středy je mívají častěji pod zemí.
export function podilUlic(profil, stat, sirka, vyskaDomu) {
  const zaklad = profil.raz?.draty || 0;
  if (vychodni.has(stat)) return zaklad * (sirka >= 12 ? .25 : 1);
  if (rozlehle.has(stat)) return zaklad * (vyskaDomu > 11 ? .1 : 1);
  if (['stred', 'zapad', 'sever', 'stredomori'].includes(profil.region)) return vyskaDomu > 8.5 ? 0 : zaklad * 1.1;
  return zaklad * (vyskaDomu > 26 ? .45 : 1);
}

export function natahniDraty(ctverce, data, profil, { teren, strecha, uCesty, vPlose, dil }) {
  if (!(profil.raz?.draty > .03)) return;
  const stat = profil.stat || profil.odhadJizdy, druh = druhSloupu(stat), [H, krok, ven] = rozmery[druh], svazek = svazky.has(stat);
  const trasy = new Map();
  for (const { domy, cesty } of ctverce) {
    const vyska = domy.length ? domy.reduce((s, d) => s + d.vyska, 0) / domy.length : 0;
    for (const c of cesty) {
      if (c.most || c.trasa.koleje || c.trasa.zakaz || bezSloupu.has(c.trida) || c.w < 2.4 || domy.length < 3) continue;
      let t = trasy.get(c.trasa);
      if (!t) trasy.set(c.trasa, t = { useky:[], vyska:0 });
      t.useky.push(c); t.vyska += vyska;
    }
  }
  const draty = [], sloupy = [], mrizka = new Map(), pocty = new Map(), pripojene = new Set();
  const bunka = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
  const poblizku = (x, z, r) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const s of mrizka.get(bunka(x + 16 * i, z + 16 * j)) || []) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return s;
  };
  const natahni = (a, b, sa, sb, va, vb, pruves, r) =>
    draty.push(a.x + a.nx * sa, a.y + va, a.z + a.nz * sa, b.x + b.nx * sb, b.y + vb, b.z + b.nz * sb, pruves, r);

  function rozpeti(a, b) {
    const L = Math.hypot(a.x - b.x, a.z - b.z);
    if (L < 8 || L > krok * 1.75 || a.sousede?.has(b)) return;
    for (const t of [.2, .4, .6, .8]) if (strecha(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > Math.min(a.y, b.y) + H - 4.6) return;
    (a.sousede ??= new Set()).add(b); (b.sousede ??= new Set()).add(a);
    const s = Math.sign(a.nx * b.nx + a.nz * b.nz) || 1, los = generator(['kabel', klicMista(data, a.x, a.z), klicMista(data, b.x, b.z)]), p = L * L * .00042;
    const drat = (k, dolu, r, vic = 1) => natahni(a, b, k, k * s, H - dolu, H - dolu, p * vic, r);
    if (druh === 'japonsky') {
      for (const k of [-.75, 0, .75]) drat(k, .12, .009);
      for (let i = 0; i < 3; i++) drat(.14, 2.1 + .24 * i, .011);
      drat(.13, 4.1, .034, 1.5); drat(.13, 4.45, .024, 1.9);
    } else if (druh === 'dreveny') {
      for (const k of [-.95, .3, .95]) drat(k, .16, .008);
      drat(.16, 2.3, .017, 1.3); drat(.16, 3.7, .032, 1.4); drat(.16, 4.05, .02, 1.8);
    } else for (let i = 0; i < 4; i++) drat(.1, .2 + .27 * i, .009);
    if (svazek) for (let i = 0; i < 6; i++) drat(.12 + .1 * los(), (druh === 'dreveny' ? 3.4 : 1.7) + .95 * los(), .011 + .026 * los() ** 2, 1.4 + 3.6 * los());
  }

  for (const { useky, vyska } of trasy.values()) {
    useky.sort((a, b) => a.delka - b.delka);
    // Rozestupy počítá celá čára z mapy, ne její kus uvnitř výřezu.
    const [prvni] = useky, posledni = useky.at(-1), cela = prvni.trasa.usek?.[1];
    const od = cela ? 0 : prvni.delka, konec = cela || posledni.delka + posledni.len;
    if (konec - od < 20 || sloupy.length > NEJVIC) continue;
    const los = generator(['draty', ...(prvni.trasa.kotva || [klicMista(data, prvni.x, prvni.z)])]);
    let podil = podilUlic(profil, stat, prvni.w, vyska / useky.length);
    if (prvni.trida === 'service') podil *= .5;
    if (los() > podil) continue;
    const kusu = Math.max(1, Math.round((konec - od - 8) / krok)), rozestup = (konec - od - 8) / kusu;
    const s0 = profil.vlevo ? 1 : -1;
    let predchozi;
    for (let k = 0; k <= kusu; k++) {
      let sloup;
      if (od + 12 + k * rozestup < prvni.delka || od - 4 + k * rozestup > posledni.delka + posledni.len) { predchozi = null; continue; }
      for (const posun of [0, 2.5, -2.5, 5, -5, 8, -8]) {
        const d = od + 4 + k * rozestup + posun, u = useky.find(u => d >= u.delka && d < u.delka + u.len);
        if (!u) continue;
        const t = d - u.delka, ux = u.dx / u.len, uz = u.dz / u.len, r = (u.w / 2 + (u.w < 5 ? .25 : ven)) * s0;
        const x = u.x + ux * t + uz * r, z = u.z + uz * t - ux * r;
        const hotovy = poblizku(x, z, 8);
        if (hotovy) { sloup = hotovy; break; }
        const y = teren(x, z), pole = dil(x, z);
        if (!(y > .05) || uCesty(x, z, .12, u) || strecha(x, z) > y + .1 || vPlose(data.bezStromu, x, z) ||
            pole.lampy?.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 1.4)) continue;
        const n = pocty.get(pole) || 0, los = generator(['sloup', klicMista(data, x, z)]);
        if (n >= 70) continue;
        pocty.set(pole, n + 1);
        sloup = { x, z, y, h:H, ux, uz, nx:-uz * s0, nz:ux * s0, druh, trafo:druh !== 'betonovy' ? los() < .3 : los() < .14, odstin:los() };
        (pole.sloupy ??= []).push(sloup); sloupy.push(sloup);
        const id = bunka(x, z);
        if (!mrizka.has(id)) mrizka.set(id, []);
        mrizka.get(id).push(sloup);
        break;
      }
      if (sloup && predchozi && sloup !== predchozi) rozpeti(predchozi, sloup);
      if (sloup) predchozi = sloup;
    }
  }

  // Přípojky k nejbližším domům, každý dům jen jednou.
  for (const s of sloupy) {
    const cile = [];
    for (const d of dil(s.x, s.z).domy) {
      if (d.x0 - 17 > s.x || d.x1 + 17 < s.x || d.z0 - 17 > s.z || d.z1 + 17 < s.z || d.vyska < 2.4 || d.podchod || d.clanek || pripojene.has(d)) continue;
      let nej = 17 * 17, X, Z;
      for (let i = 0, j = d.p.length - 1; i < d.p.length; j = i++) {
        const [a, b] = d.p[j], dx = d.p[i][0] - a, dz = d.p[i][1] - b, L = dx * dx + dz * dz || 1, roh = Math.min(.5, .6 / Math.sqrt(L));
        const t = omez(((s.x - a) * dx + (s.z - b) * dz) / L, roh, 1 - roh);
        const v = (a + dx * t - s.x) ** 2 + (b + dz * t - s.z) ** 2;
        if (v < nej) { nej = v; X = a + dx * t; Z = b + dz * t; }
      }
      if (X != null && nej > 4) cile.push([nej, X, Z, d]);
    }
    cile.sort((a, b) => a[0] - b[0]);
    for (const [v, X, Z, d] of cile.slice(0, svazek ? 4 : 3)) {
      const od = H - (druh === 'betonovy' ? 1.1 : 2.5), Y = Math.min(d.y - .3, s.y + od + .4) - s.y;
      if (strecha((s.x + X) / 2, (s.z + Z) / 2) > s.y + Math.min(od, Y) - .5) continue;
      pripojene.add(d);
      draty.push(s.x, s.y + od, s.z, X, s.y + Y, Z, Math.sqrt(v) * .022, .011);
    }
  }
  data.draty = Float32Array.from(draty);
  if (data.meta) Object.assign(data.meta, { sloupyOdhad:sloupy.length, dratyOdhad:draty.length / 8 });
}

// Sloup do podrobné sítě: dřík, konzoly s izolátory a někde transformátor.
export function kresliSloup({ x, y, z, h, ux, uz, nx, nz, druh, trafo, odstin }, bod, barva) {
  const [, , , dole, nahore] = rozmery[druh], N = druh === 'betonovy' ? 4 : 7;
  const valec = (cx, cz, od, do_, r0, r1, c, n = N) => {
    const C = barva(c);
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * 2 * Math.PI, b = (i + 1.5) / n * 2 * Math.PI, jas = .86 + .2 * Math.cos(a - .9);
      const A = r => [cx + r * Math.cos(a), cz + r * Math.sin(a)], B = r => [cx + r * Math.cos(b), cz + r * Math.sin(b)];
      const [p, q, t, u] = [A(r0), B(r0), A(r1), B(r1)];
      for (const [[X, Z], Y] of [[p, od], [t, do_], [q, od], [q, od], [t, do_], [u, do_]]) bod(X, y + Y, Z, C, -1, 0, jas);
    }
  };
  const tram = (stred, pul, v, tl, c, posun = 0) => {
    const C = barva(c), roh = (i, j, k) => [x + nx * (stred + i * pul) + ux * (posun + k * tl), y + v + j * tl, z + nz * (stred + i * pul) + uz * (posun + k * tl)];
    for (const [a, b, c_, d, jas] of [[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1],1.05],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],.6],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],.9],[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1],.8]])
      for (const r of [a, b, c_, a, c_, d]) bod(...roh(...r), C, -1, 0, jas);
  };
  const dreva = [0x6b5844, 0x7a6a58, 0x57493b, 0x84786a], drik = druh === 'dreveny' ? dreva[Math.floor(odstin * 4)] : druh === 'japonsky' ? 0xaaa8a0 : 0xa09c92;
  valec(x, z, -.4, h, dole, nahore, drik);
  if (druh === 'japonsky') {
    // Žlutočerný chránič proti nárazu aut a dvě ocelové konzoly.
    for (let i = 0; i < 6; i++) valec(x, z, .35 + .28 * i, .63 + .28 * i, dole + .012, dole + .01, i % 2 ? 0x26282a : 0xd9ab1f);
    tram(0, .95, h - .3, .045, 0x8f9496); tram(.2, .5, h - 1.5, .04, 0x8f9496);
  } else if (druh === 'dreveny') tram(0, 1.12, h - .35, .055, dreva[(Math.floor(odstin * 4) + 2) % 4], dole);
  else tram(.1, .16, h - .6, .03, 0x6d7071);
  for (const k of druh === 'japonsky' ? [-.75, 0, .75] : druh === 'dreveny' ? [-.95, .3, .95] : [])
    valec(x + nx * k, z + nz * k, h - .27, h - .1, .045, .03, 0xcfd3d0, 4);
  if (trafo) {
    const r = druh === 'japonsky' ? .31 : .25, k = r + dole + .06, X = x - nx * k, Z = z - nz * k;
    valec(X, Z, h - 3.2, h - 2.25, r, r, 0x9da3a4, 8); valec(X, Z, h - 2.25, h - 2.16, r, .05, 0x8a9091, 8);
    for (const j of [-.1, .1]) valec(X + ux * j, Z + uz * j, h - 2.18, h - 1.95, .035, .025, 0x7d6a58, 4);
  }
}

// Dráty na obrazovce. Drát tenčí než bod obrazovky by zrnil, proto se rozšíří na
// jeden bod a o to víc zprůsvitní. Kreslí se po buňkách, vzdálené se přeskočí.
export function dratyNadUlici(T, scena, draty, sOparem, uniformy) {
  if (!draty?.length) return null;
  const DILKU = 7, BUNKA = 192, bunky = new Map(), pulBodu = { value:.0006 }, velikost = new T.Vector2();
  for (let i = 0; i < draty.length; i += 8) {
    const id = Math.floor((draty[i] + draty[i + 3]) / 2 / BUNKA) + ',' + Math.floor((draty[i + 2] + draty[i + 5]) / 2 / BUNKA);
    if (!bunky.has(id)) bunky.set(id, []);
    bunky.get(id).push(i);
  }
  const mat = new T.MeshBasicMaterial({ color:0x15171a, transparent:true, depthWrite:false, side:T.DoubleSide });
  mat.onBeforeCompile = shader => {
    shader.uniforms.pulBodu = pulBodu;
    shader.vertexShader = 'attribute vec3 od; attribute vec4 kam; attribute float polomer; uniform float pulBodu; varying float kryti; varying vec3 vViewPosition;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 naDrate=mix(od,kam.xyz,position.x);
      naDrate.y-=4.*kam.w*position.x*(1.-position.x);
      vec3 podelDratu=kam.xyz-od;
      podelDratu.y-=4.*kam.w*(1.-2.*position.x);
      vec3 kPohledu=cameraPosition-(modelMatrix*vec4(naDrate,1.)).xyz;
      float dalka=length(kPohledu), pul=max(polomer,dalka*pulBodu);
      kryti=polomer/pul*(1.-smoothstep(260.,400.,dalka));
      vec3 transformed=naDrate+normalize(cross(podelDratu,kPohledu)+vec3(0.,1.e-6,0.))*pul*position.y;`)
        .replace('#include <project_vertex>', '#include <project_vertex>\n vViewPosition=-mvPosition.xyz;');
    shader.fragmentShader = 'varying float kryti; varying vec3 vViewPosition;\n' + shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a*=kryti; if(diffuseColor.a<.015) discard;');
    sOparem(shader, uniformy);
  };
  const tvar = [], index = [];
  for (let i = 0; i <= DILKU; i++) tvar.push(i / DILKU, -1, 0, i / DILKU, 1, 0);
  for (let i = 0; i < DILKU; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  const skupina = new T.Group(), site = [];
  for (const kusy of bunky.values()) {
    const geo = new T.InstancedBufferGeometry(), od = new Float32Array(3 * kusy.length), kam = new Float32Array(4 * kusy.length), polomer = new Float32Array(kusy.length);
    const box = new T.Box3(), v = new T.Vector3();
    kusy.forEach((i, k) => {
      od.set(draty.subarray(i, i + 3), 3 * k); kam.set(draty.subarray(i + 3, i + 7), 4 * k); polomer[k] = draty[i + 7];
      box.expandByPoint(v.fromArray(draty, i)).expandByPoint(v.fromArray(draty, i + 3));
    });
    geo.setAttribute('position', new T.Float32BufferAttribute(tvar, 3)); geo.setIndex(index);
    geo.setAttribute('od', new T.InstancedBufferAttribute(od, 3)); geo.setAttribute('kam', new T.InstancedBufferAttribute(kam, 4));
    geo.setAttribute('polomer', new T.InstancedBufferAttribute(polomer, 1));
    geo.instanceCount = kusy.length;
    box.min.y -= 3; geo.boundingBox = box; geo.boundingSphere = box.getBoundingSphere(new T.Sphere());
    const sit = new T.Mesh(geo, mat);
    sit.raycast = () => {}; sit.renderOrder = 3;
    sit.onBeforeRender = (grafika, _, kamera) => {
      grafika.getDrawingBufferSize(velikost);
      pulBodu.value = 1 / (kamera.projectionMatrix.elements[5] * Math.max(1, velikost.y));
    };
    skupina.add(sit); site.push(sit);
  }
  scena.add(skupina);
  return {
    pocet:draty.length / 8,
    krok(p) { for (const s of site) { const k = s.geometry.boundingSphere; s.visible = Math.hypot(k.center.x - p.x, k.center.z - p.z) - k.radius < 400; } },
    zrus() { for (const s of site) s.geometry.dispose(); mat.dispose(); scena.remove(skupina); },
  };
}
