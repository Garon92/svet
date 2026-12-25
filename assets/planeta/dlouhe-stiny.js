// Dlouhé stíny přes celou čtvrť. Stínová mapa kryje jen 32 m kolem hráče, dál určuje stín
// „strop“: pro každé místo výška, pod kterou na něj slunce nesvítí. Mapa stropu je otočená
// tak, že ke slunci vede přímo její řádek. Strop se pak hledá posunem o 1, 2, 4… body: každý
// průchod zdvojnásobí dosah a deset jich stačí na kilometr. Kreslí se po jednom za snímek.
// Střed mapy jde za hráčem, stíny proto má kolem sebe i na okraji krajiny.
import * as T from '../vendor/three-187/three.module.js';
import { METRU_KORUN, PUL } from './vyskova-mapa.js?v=bfd31c0c';

const NEJNIZ = .045, PRUCHODU = 10, OTOCENI = .0012, POSUN = 48;
const smerSvetla = new T.Vector3();

// Otočený rám pro dané slunce: směr k němu ve vodorovné rovině a převýšení paprsku na metr.
// V noci svítí z opačné strany měsíc.
export function ramStinu(slunce, cil = []) {
  const s = slunce.y < 0 ? -1 : 1, d = Math.hypot(slunce.x, slunce.z), x = d > 1e-4 ? s * slunce.x / d : 1, z = d > 1e-4 ? s * slunce.z / d : 0;
  cil[0] = x; cil[1] = z; cil[2] = Math.max(NEJNIZ, Math.abs(slunce.y) / Math.max(.02, d));
  return cil;
}
// Střed mapy u hráče. Zaokrouhlený podél os rámu na osm metrů, při stejném slunci tak body
// nové mapy padnou přesně na body té předchozí a okraje stínů se nepohnou.
export function stredStinu([x, z], p) {
  const a = 8 * Math.round((p.x * x + p.z * z) / 8), b = 8 * Math.round((p.z * x - p.x * z) / 8);
  return [a * x - b * z, a * z + b * x];
}
export const pocetPruchodu = (rozsah, sklon, bod) => Math.max(1, Math.min(PRUCHODU, Math.ceil(Math.log2(rozsah / sklon / bod + 1))));

const kod = `
precision highp float; precision highp int;
uniform sampler2D zdroj;
out vec4 ven;
vec2 zabal(float v){ float n=floor(clamp(v,0.,1.)*65535.+.5), h=floor(n/256.); return vec2(h,n-256.*h)/255.; }
float rozbal(vec2 c){ return dot(c,vec2(65280.,255.))/65535.; }`;
const otoceni = `${kod}
uniform vec4 os;   // směr ke slunci, strana mapy, bodů na stranu
uniform vec2 stred;
uniform float korun;
void main(){
  vec2 r=(gl_FragCoord.xy/os.w-.5)*os.z, p=stred+r.x*os.xy+r.y*vec2(-os.y,os.x);
  if(max(abs(p.x),abs(p.y))>${PUL}.) { ven=vec4(0.); return; }
  vec4 c=texture(zdroj,p/${2 * PUL}.+.5);
  float dole=rozbal(c.rg);
  ven=vec4(zabal(dole+c.b*korun),zabal(dole+c.a*korun));
}`;
const pruchod = `${kod}
uniform ivec2 krok;   // posun a bodů na stranu
uniform float pokles;
void main(){
  ivec2 t=ivec2(gl_FragCoord.xy);
  ven=texelFetch(zdroj,t,0);
  t.x+=krok.x;
  if(t.x<krok.y){
    vec4 d=texelFetch(zdroj,t,0);
    ven=vec4(zabal(max(rozbal(ven.rg),rozbal(d.rg)-pokles)),zabal(max(rozbal(ven.ba),rozbal(d.ba)-pokles)));
  }
}`;

// Uniformy pro místa bez mapy, třeba samostatné náhledy.
export function bezStinu() {
  const nic = new T.DataTexture(new Uint8Array(4), 1, 1);
  nic.needsUpdate = true;
  return { stropStinu: { value: nic }, osaStinu: { value: new T.Vector4(1, 0, 1, 1) }, miraStinu: { value: new T.Vector4(0, 1, 0, 1) }, stredStinu: { value: new T.Vector2() }, silaStinu: { value: 0 } };
}

// Tvar koruny shora: poloměr a výška jejího povrchu v osmi krocích od kmene ke kraji.
// Smrk z toho vyjde jako kužel, borovice jako deštník.
const KROKU = 8;
export function korunaShora(model) {
  const { position, uv } = model.attributes, listy = [], kura = i => uv && uv.getX(i) > .5 && uv.getX(i) < .584 && uv.getY(i) > .416 && uv.getY(i) < .5;
  for (let i = 0; i < position.count; i++) if (!kura(i)) listy.push([Math.hypot(position.getX(i), position.getZ(i)), position.getY(i)]);
  if (!listy.length) return null;
  listy.sort((a, b) => a[0] - b[0]);
  const polomer = Math.max(.1, listy[Math.floor(.93 * (listy.length - 1))][0]), vrsky = new Float32Array(KROKU + 1).fill(-1);
  for (const [r, y] of listy) { const k = Math.min(KROKU, Math.round(r / polomer * KROKU)); vrsky[k] = Math.max(vrsky[k], y); }
  // Prázdný krok převezme výšku od kraje, uprostřed koruny díra není.
  for (let k = KROKU - 1; k >= 0; k--) if (vrsky[k] < 0) vrsky[k] = vrsky[k + 1];
  return { polomer, vrsky };
}

export function dlouheStiny(grafika, mapa, uspora) {
  const uniformy = bezStinu(), prazdna = uniformy.stropStinu.value;
  const { body, n, krok: metru, dno, rozsah } = mapa, bod = uspora ? 2 : 1, M = 1536 / bod, strana = M * bod;
  const zdroj = new T.DataTexture(body, n, n);
  zdroj.magFilter = zdroj.minFilter = T.LinearFilter;
  zdroj.needsUpdate = true;
  const cile = Array.from({ length: 3 }, () => new T.WebGLRenderTarget(M, M, { depthBuffer: false, magFilter: T.NearestFilter, minFilter: T.NearestFilter }));
  const latka = (fragmentShader, uniforms) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms,
    vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position,1.); }', fragmentShader });
  const natoc = latka(otoceni, { zdroj: { value: zdroj }, os: { value: new T.Vector4(1, 0, strana, M) }, stred: { value: new T.Vector2() }, korun: { value: METRU_KORUN / rozsah } });
  const posun = latka(pruchod, { zdroj: { value: null }, krok: { value: new Int32Array([1, M]) }, pokles: { value: 0 } });
  const tvar = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const platno = new T.Mesh(tvar, natoc), scena = new T.Scene(), kamera = new T.OrthographicCamera(), ram = [], hotovy = [0, 0, 0], stred = new T.Vector2(), dily = new Map();
  platno.frustumCulled = false;
  scena.add(platno);
  // Kolikátý průchod je na řadě (-1: nic se nepočítá), kolik jich bude a jestli přibyly koruny.
  let rada = -1, celkem = 0, zmena = true, prvni = true;
  function vymen() {
    rada = -1;
    prvni = false;
    [cile[0], cile[1]] = [cile[1], cile[0]];
    for (let i = 0; i < 3; i++) hotovy[i] = ram[i];
    uniformy.stropStinu.value = cile[0].texture;
    uniformy.osaStinu.value.set(ram[0], ram[1], ram[2], strana);
    uniformy.stredStinu.value.copy(stred);
  }

  function kresli() {
    if (rada === 0) {
      platno.material = natoc;
      natoc.uniforms.os.value.set(ram[0], ram[1], strana, M);
      natoc.uniforms.stred.value.copy(stred);
    } else {
      platno.material = posun;
      posun.uniforms.zdroj.value = cile[1].texture;
      posun.uniforms.krok.value[0] = 2 ** (rada - 1);
      posun.uniforms.pokles.value = 2 ** (rada - 1) * bod * ram[2] / rozsah;
    }
    grafika.setRenderTarget(cile[2]);
    grafika.render(scena, kamera);
    [cile[1], cile[2]] = [cile[2], cile[1]];
    rada++;
  }

  return {
    uniformy,
    // Slunce, zakrytí oblohy, podíl světla, který zachytí koruny bez listí, a hráč.
    krok(slunce, zakryti, ridkost, p) {
      const nizko = Math.min(1, Math.max(0, (Math.abs(slunce.y) - .02) / .05));
      uniformy.miraStinu.value.set(dno, rozsah, ridkost, M);
      uniformy.silaStinu.value = (1 - zakryti) * nizko * nizko * (3 - 2 * nizko);
      // Vyměňuje se až další snímek. Vrcholy chodců by jinak čekaly na právě kreslenou mapu.
      if (rada > celkem) vymen();
      if (rada < 0) {
        ramStinu(slunce, ram);
        smerSvetla.set(ram[0] - hotovy[0], ram[1] - hotovy[1], (ram[2] - hotovy[2]) / (1 + ram[2] * ram[2]));
        if (!zmena && smerSvetla.length() < OTOCENI && Math.hypot(p.x - stred.x, p.z - stred.y) < POSUN) return;
        stred.set(...stredStinu(ram, p));
        zmena = false;
        rada = 0;
        celkem = pocetPruchodu(rozsah, ram[2], bod);
      }
      const { autoUpdate } = grafika.shadowMap, { autoReset } = grafika.info, sam = grafika.autoClear, cil = grafika.getRenderTarget();
      grafika.shadowMap.autoUpdate = grafika.info.autoReset = grafika.autoClear = false;
      // Poprvé se spočítá všechno najednou, aby město po přistání nebylo chvíli bez stínů.
      do kresli(); while (prvni && rada <= celkem);
      if (prvni) vymen();
      grafika.setRenderTarget(cil);
      grafika.autoClear = sam;
      grafika.shadowMap.autoUpdate = autoUpdate;
      grafika.info.autoReset = autoReset;
    },
    // Koruny [x, y paty, z, zvětšení do šířky a do výšky, tvar shora, opadává] jednoho dílu. Díl
    // se posílá znovu při každé změně podrobnosti, stromy v něm ale zůstávají stejné.
    pridejKoruny(id, koruny) {
      if (dily.get(id) === koruny.length) return;
      dily.set(id, koruny.length);
      let i0 = n, i1 = -1, j0 = n, j1 = -1;
      for (const [x, pata, z, sirka, vyska, tvar, opadava] of koruny) {
        if (!tvar || tvar.vrsky[0] * vyska < 2.5) continue;
        const u = (x + PUL) / metru - .5, v = (z + PUL) / metru - .5, R = tvar.polomer * sirka / metru;
        const a = Math.max(0, Math.ceil(u - R)), b = Math.min(n - 1, Math.floor(u + R)), c = Math.max(0, Math.ceil(v - R)), e = Math.min(n - 1, Math.floor(v + R));
        if (a > b || c > e) continue;
        i0 = Math.min(i0, a); i1 = Math.max(i1, b); j0 = Math.min(j0, c); j1 = Math.max(j1, e);
        for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) {
          // Kraj koruny je nepravidelný, u každého stromu jinak.
          const s = 43758.5 * Math.sin(i * 12.99 + j * 78.23), nahoda = s - Math.floor(s), q = Math.hypot(i - u, j - v) / R;
          if (q > .8 + .25 * nahoda) continue;
          const k = 4 * (i + j * n), zem = dno + (body[k] * 256 + body[k + 1]) / 65535 * rozsah, h = Math.min(KROKU - .001, q * KROKU), d = Math.floor(h);
          const y = pata + vyska * (tvar.vrsky[d] + (tvar.vrsky[d + 1] - tvar.vrsky[d]) * (h - d)) - .6 * nahoda;
          const nad = Math.max(0, Math.min(255, Math.round((y - zem) / METRU_KORUN * 255)));
          // Všechny koruny jsou v posledním kanálu, v předposledním jen ty, které stíní i v zimě.
          body[k + 3] = Math.max(body[k + 3], nad);
          if (!opadava) body[k + 2] = Math.max(body[k + 2], nad);
        }
      }
      if (i1 < i0) return;
      const w = i1 - i0 + 1, h = j1 - j0 + 1, vyrez = new Uint8Array(w * h * 4);
      for (let j = 0; j < h; j++) vyrez.set(body.subarray(4 * (i0 + (j0 + j) * n), 4 * (i0 + w + (j0 + j) * n)), 4 * w * j);
      const kus = new T.DataTexture(vyrez, w, h);
      kus.needsUpdate = true;
      grafika.copyTextureToTexture(kus, zdroj, null, new T.Vector2(i0, j0));
      kus.dispose();
      zmena = true;
    },
    zrus() {
      for (const c of cile) c.dispose();
      for (const m of [natoc, posun]) m.dispose();
      zdroj.dispose(); prazdna.dispose(); tvar.dispose();
    },
  };
}
