// Stromy zdálky. Podrobný strom se po přistání jednou vyfotí z osmi stran ve třech
// výškách a vzdálené stromy kreslí jen tyhle snímky na obdélníku natočeném ke kameře.
// Zdálky i shora mají proto stejný obrys, větve a stíny jako zblízka a stojí zlomek
// toho, co prostorový model.
import * as T from '../vendor/three-187/three.module.js';
import { KURA, RADY, SIRKA, SLOUPCE, VETVE, VYSKA } from './vetve-atlas.js?v=423d6fd3';

export const STRAN = 8, SKLONY = [5, 40, 76];
// Okraj buňky zůstane prázdný, menší úrovně textury by jinak přenesly kus vedlejšího snímku.
const OKRAJ = .024, RAD = Math.PI / 180;
const cislo = x => { const t = String(+x.toFixed(6)); return /[.e]/.test(t) ? t : t + '.'; };

// Válec, do kterého se vejde strom i s větvičkami: poloměr, výška středu a půl výšky.
export function rozmerStromu(casti) {
  let r = 0, od = Infinity, po = -Infinity;
  for (const { attributes: { position: p } } of casti) for (let i = 0; i < p.count; i++) {
    r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
    od = Math.min(od, p.getY(i));
    po = Math.max(po, p.getY(i));
  }
  return { r: r * 1.01, stred: (od + po) / 2, pul: (po - od) * .505 };
}

// Obrys: jak široká musí být karta v každém svém patře při pohledu pod úhlem UHLY.
// Prázdné rohy kolem kmene a špičky by jinak stály víc než strom sám.
export const PATRA = 6, UHLY = [0, 8, 25, 50, 90];
const PRSTENCU = 24, VZORKU = 8;
export function obrysStromu(casti, { r, stred, pul }, bezTrsu) {
  const sirky = new Float32Array(PRSTENCU), obrys = new Float32Array(UHLY.length * (PATRA + 1));
  const hranice = j => stred + (j / PRSTENCU * 2 - 1) * pul, prstenec = y => Math.min(PRSTENCU - 1, Math.max(0, Math.floor(((y - stred) / pul + 1) / 2 * PRSTENCU)));
  for (const { index, attributes: { position: p, zblizka } } of casti) for (let i = 0; i < index.count; i++) {
    const a = index.getX(i), b = index.getX(i % 3 === 2 ? i - 2 : i + 1);
    // Velké trsy modelu na snímku s listím nejsou, zastoupily je větvičky.
    if (bezTrsu && zblizka?.getX(a)) continue;
    const ya = p.getY(a), dy = p.getY(b) - ya;
    for (let j = prstenec(Math.min(ya, ya + dy)); j <= prstenec(Math.max(ya, ya + dy)); j++) for (const y of [hranice(j), hranice(j + 1)]) {
      const q = dy ? Math.min(1, Math.max(0, (y - ya) / dy)) : +(y === hranice(j));
      sirky[j] = Math.max(sirky[j], Math.hypot(p.getX(a) + (p.getX(b) - p.getX(a)) * q, p.getZ(a) + (p.getZ(b) - p.getZ(a)) * q));
    }
  }
  UHLY.forEach((uhel, u) => {
    const c = Math.cos(uhel * RAD), s = Math.sin(uhel * RAD), H = pul * c + r * s, patra = obrys.subarray(u * (PATRA + 1), (u + 1) * (PATRA + 1));
    // Prstenec koruny je při pohledu shora elipsa, šířka v dané výšce je z nich největší.
    const potreba = Array.from({ length: PATRA * VZORKU + 1 }, (_, i) => {
      const v = (1 - 2 * i / PATRA / VZORKU) * H;
      return sirky.reduce((nej, w, j) => {
        const mimo = Math.max(0, Math.abs(v - ((j + .5) / PRSTENCU * 2 - 1) * pul * c) - pul * c / PRSTENCU - H / PATRA / VZORKU);
        return mimo < w * s + 1e-9 ? Math.max(nej, Math.min(1, w * Math.sqrt(1 - (mimo / (w * s || 1)) ** 2) / r * 1.02)) : nej;
      }, 0);
    });
    // Úzká lomená čára, která všude dosáhne až k potřebné šířce: začne široká a každé
    // patro se stáhne, kam mu sousední dovolí.
    patra.fill(1);
    for (let i = 0; i <= PATRA; i++) patra[i] = Math.min(1, [-1, 1].reduce((nej, kam) => {
      for (let k = 1; k < VZORKU && potreba[i * VZORKU + kam * k] !== undefined; k++) nej = Math.max(nej, (potreba[i * VZORKU + kam * k] - patra[i + kam] * k / VZORKU) / (1 - k / VZORKU));
      return nej;
    }, potreba[i * VZORKU]));
  });
  return obrys;
}

// Mezi osmi stranami se přechází jen v prostřední čtvrtině úhlu, jinde je vidět jediný
// ostrý snímek.
const PRECHOD = [.37, .63], DALEKO = 200;
// Úroveň obrázku, ze které se čte hloubka: osm bodů je zhruba půl metru velkého stromu.
const HRUBOST = '3.4';

// Osy snímku: vpravo, nahoru a směr k fotoaparátu. Strana je otočení kolem kmene.
const osy = `
const float SKLON[3]=float[3](${SKLONY.map(s => cislo(s * RAD)).join(',')});
void osySnimku(vec2 strana, int rada, out vec3 vpravo, out vec3 nahoru, out vec3 kOku){
  float c=strana.x, s=strana.y, ct=cos(SKLON[rada]), st=sin(SKLON[rada]);
  vpravo=vec3(c,0.,-s); nahoru=vec3(-st*s,ct,-st*c); kOku=vec3(ct*s,st,ct*c);
}
`;

// Obdélník o několika patrech, aby se koruna mohla naklonit a rozšířit jako prostorový model.
export function kartaStromu({ r, stred, pul }, opadavost) {
  const geo = new T.PlaneGeometry(2, 2, 1, PATRA);
  geo.setAttribute('opada', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(opadavost), 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, stred, 0), Math.hypot(r, pul) * 1.12);
  geo.boundingBox = new T.Box3(new T.Vector3(-r, stred - pul, -r), new T.Vector3(r, stred + pul, r));
  return geo;
}

// Vrchol karty: bod na ploše kolmé k pohledu a jeho místo na čtyřech nejbližších snímcích.
// Paprsek z oka protne rovinu každého snímku, strom se proto při chůzi pootáčí a neplave.
// Stín hází stejná karta natočená ke slunci.
export const vrcholKarty = stin => `
${osy}
uniform vec3 rozmerKarty;
uniform float obrysKarty[${UHLY.length * (PATRA + 1)}];
varying vec4 naSnimku, naHornim, stranyKarty;
varying vec3 volbaKarty, pohledKarty;
varying vec2 vahyKarty;
float podZemi;
vec2 mistoSnimku(vec3 oko, vec3 bod, vec3 smer, vec2 strana, int rada){
  vec3 x,y,z;
  osySnimku(strana,rada,x,y,z);
  vec3 q=${stin ? 'bod+smer*(-dot(bod,z)/max(.05,dot(smer,z)))' : 'oko+(bod-oko)*(dot(oko,z)/max(.05,dot(oko-bod,z)))'};
  return vec2(dot(q,x)/rozmerKarty.x,dot(q,y)/(rozmerKarty.z*y.y+rozmerKarty.x*z.y));
}
vec3 bodKarty(mat4 M, vec2 roh){
  vec3 mira=vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz));
  vec3 k=${stin ? 'vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)' : 'cameraPosition-M[3].xyz'};
  vec3 oko=vec3(dot(k,M[0].xyz),dot(k,M[1].xyz),dot(k,M[2].xyz))/mira${stin ? '' : '-vec3(0.,rozmerKarty.y,0.)'};
  vec3 smer=normalize(oko), x=normalize(vec3(smer.z+1e-5,0.,-smer.x)), y=cross(smer,x);
  float u=atan(smer.x,smer.z)*${cislo(STRAN / 2 / Math.PI)}, strana=floor(u), s=asin(clamp(smer.y,-1.,1.));
  float t=clamp(s<SKLON[1] ? (s-SKLON[0])/(SKLON[1]-SKLON[0]) : 1.+(s-SKLON[1])/(SKLON[2]-SKLON[1]),0.,2.);
  int rada=t<1. ? 0 : 1;
  vec2 u0=vec2(strana,strana+1.)*${cislo(2 * Math.PI / STRAN)}, c=cos(u0), n=sin(u0);
  float uhel=abs(s);
  int patro=int((1.-roh.y)*${cislo(PATRA / 2)}+.5), dolni=(${UHLY.slice(1, -1).map((x, i) => `uhel<${cislo(x * RAD)} ? ${i} : `).join('')}${UHLY.length - 2})*${PATRA + 1}+patro;
  roh.x*=max(obrysKarty[dolni],obrysKarty[dolni+${PATRA + 1}]);
  vec3 bod=x*(roh.x*rozmerKarty.x)+y*(roh.y*(rozmerKarty.z*length(smer.xz)+rozmerKarty.x*abs(smer.y)));
  naSnimku=vec4(mistoSnimku(oko,bod,smer,vec2(c.x,n.x),rada),mistoSnimku(oko,bod,smer,vec2(c.y,n.y),rada));
  naHornim=vec4(mistoSnimku(oko,bod,smer,vec2(c.x,n.x),rada+1),mistoSnimku(oko,bod,smer,vec2(c.y,n.y),rada+1));
  volbaKarty=vec3(mod(strana,${STRAN}.),mod(strana+1.,${STRAN}.),float(rada));
  vahyKarty=smoothstep(${PRECHOD[0]},${PRECHOD[1]},vec2(u-strana,t-float(rada)));
  // Daleko a ve stínu stačí jediný nejbližší snímek bez posunu do hloubky.
  bool zblizka=${stin ? 'false' : `length(k)<${DALEKO}.`};
  if(!zblizka) vahyKarty=step(.5,vahyKarty);
  // Otočení stromu přejde rovnou do os snímků, normály pak vyjdou ve světě.
  vec2 o=normalize(vec2(M[0].x,-M[0].z));
  pohledKarty=zblizka ? vec3(o.x*smer.x+o.y*smer.z,smer.y,o.x*smer.z-o.y*smer.x) : vec3(0.);
  stranyKarty=vec4(c.x*o.x-n.x*o.y,n.x*o.x+c.x*o.y,c.y*o.x-n.y*o.y,n.y*o.x+c.y*o.y);
  float pata=bod.y+rozmerKarty.y;
  podZemi=pata<0. && oko.y>bod.y+.2 ? min(.9,-pata/(oko.y-bod.y)) : 0.;
  return bod+vec3(0.,rozmerKarty.y,0.);
}
`;

// Spodek karty by skloněný pohled schoval pod zem. Do hloubky se proto zapíše místo, kde
// paprsek z oka zem protne. Na obrazovce zůstane všechno, kde bylo.
export const hloubkaKarty = `
  if(podZemi>0.) {
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      gl_Position*=1.-podZemi;
    #else
      vec4 blizKarty=projectionMatrix*vec4(mvPosition.xyz*(1.-podZemi),1.);
      gl_Position.z=blizKarty.z/blizKarty.w*gl_Position.w;
    #endif
  }`;

// Přečte a složí snímky. Barva zůstává vynásobená krytím, povrch nese sklon, druh povrchu
// a hloubku. Podle hloubky se bod posune tam, kde ho z tohoto místa uvidíme. Sousední
// snímky se proto při přechodu kryjí a koruna má při chůzi objem.
export const kresbaKarty = holy => `
${osy}
uniform sampler2D snimkyStromu, povrchStromu;
varying vec4 naSnimku, naHornim, stranyKarty;
uniform vec3 rozmerKarty;
varying vec3 volbaKarty, pohledKarty;
varying vec2 vahyKarty;
struct Karta { vec4 barva; vec3 normala; float kvet, kura; };
// Podíl listí, které už opadalo. Chybí celé chomáče na stále stejných místech snímku.
float chybiListi=0.;
void pridejSnimek(inout Karta k, vec2 m, float strana, int rada, vec2 osa, float vaha){
  const vec2 mira=vec2(${cislo((.5 - OKRAJ) / STRAN)},${cislo((.5 - OKRAJ) / SKLONY.length)});
  vec2 dx=dFdx(m)*mira, dy=dFdy(m)*mira;
  if(vaha<.004 || max(abs(m.x),abs(m.y))>1.) return;
  vec2 bunka=(vec2(strana,float(rada))+.5)/vec2(${STRAN}.,${SKLONY.length}.);
  vec3 x,y,z;
  osySnimku(osa,rada,x,y,z);
  ${holy ? '// Mezi holými větvičkami je hloubka příliš roztříštěná, posun by je potrhal.' : `if(pohledKarty.z!=0. || pohledKarty.x!=0.) {
    vec2 posun=vec2(dot(pohledKarty,x)/rozmerKarty.x,dot(pohledKarty,y)/(rozmerKarty.z*y.y+rozmerKarty.x*z.y))*(rozmerKarty.x+rozmerKarty.z)/max(.3,dot(pohledKarty,z));
    // Posouvají se celé chomáče. Hloubka jednotlivých listů by z koruny udělala tavené sklo.
    vec2 bod=vec2(textureSize(povrchStromu,0)), sx=dx*bod, sy=dy*bod;
    m+=posun*(textureLod(povrchStromu,bunka+m*mira,max(${HRUBOST},.5*log2(max(dot(sx,sx),dot(sy,sy))+1e-9)+1.)).w*2.-1.);
    if(max(abs(m.x),abs(m.y))>1.) return;
  }`}
  vec2 u=bunka+m*mira;
  // Trochu ostřejší obrázek zachová zrno jednotlivých listů, průměr by z koruny udělal hladké skvrny.
  vec4 c=textureGrad(snimkyStromu,u,dx*${holy ? '.8' : '.55'},dy*${holy ? '.8' : '.55'}), p=textureGrad(povrchStromu,u,dx,dy);
  if(chybiListi>0. && p.z>.25) c*=step(chybiListi,fract(sin(dot(floor(u*vec2(${STRAN * 64}.,${SKLONY.length * 64}.)),vec2(127.1,311.7)))*4375.5));
  vec3 n=vec3(p.xy*2.-1.,0.);
  n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
  k.barva+=vaha*c;
  vaha*=c.a;
  k.normala+=vaha*(n.x*x+n.y*y+n.z*z);
  k.kvet+=vaha*max(0.,p.z*2.-1.); k.kura+=vaha*max(0.,1.-p.z*2.);
}
Karta ctiKartu(){
  Karta k=Karta(vec4(0.),vec3(0.,.0001,0.),0.,0.);
  int rada=int(volbaKarty.z+.5);
  vec2 a=vec2(1.-vahyKarty.x,vahyKarty.x);
  pridejSnimek(k,naSnimku.xy,volbaKarty.x,rada,stranyKarty.xy,a.x*(1.-vahyKarty.y));
  pridejSnimek(k,naSnimku.zw,volbaKarty.y,rada,stranyKarty.zw,a.y*(1.-vahyKarty.y));
  pridejSnimek(k,naHornim.xy,volbaKarty.x,rada+1,stranyKarty.xy,a.x*vahyKarty.y);
  pridejSnimek(k,naHornim.zw,volbaKarty.y,rada+1,stranyKarty.zw,a.y*vahyKarty.y);
  float kryti=max(.02,k.barva.a);
  k.normala=normalize(k.normala); k.kvet/=kryti; k.kura/=kryti;
  return k;
}
`;

const vrcholFotky = `
uniform vec3 rozmer; uniform int rada; uniform float obracene;
out vec2 u; out vec3 b, n; out float h;
${osy}
void main(){
  vec3 x,y,z, p=position-vec3(0.,rozmer.y,0.);
  float strana=float(gl_InstanceID), uhel=strana*${cislo(2 * Math.PI / STRAN)};
  osySnimku(vec2(cos(uhel),sin(uhel)),rada,x,y,z);
  h=dot(p,z)/(rozmer.x+rozmer.z);
  vec2 v=vec2(dot(p,x)/rozmer.x,dot(p,y)/(rozmer.z*y.y+rozmer.x*z.y))*${cislo(1 - 2 * OKRAJ)};
  gl_Position=vec4((strana+.5+.5*v.x)*${cislo(2 / STRAN)}-1.,v.y,obracene>.5 ? .5+.45*h : -.9*h,1.);
  u=uv; b=color; n=vec3(dot(normal,x),dot(normal,y),dot(normal,z));
}`;
// Do prvního obrázku jde vlastní barva a krytí, do druhého sklon listí, druh povrchu
// (kůra 0, holá větvička 0,25, list 0,5, květ 1) a výška nad středem stromu směrem k fotoaparátu.
const kresbaFotky = `
layout(location=0) out vec4 barva; layout(location=1) out vec4 povrch;
in vec2 u; in vec3 b, n; in float h;
uniform sampler2D mapa, vetvicky; uniform float listi;
void main(){
#ifdef VETVICKY
  // Listy se musí vyfotit jeden po druhém. Rozmazaná úroveň by z každé větvičky udělala jediný obří list.
  vec4 t=textureGrad(mapa,u,dFdx(u)*.3,dFdy(u)*.3);
#else
  vec4 t=texture(mapa,u);
#endif
  bool kura, kvet=false, vetvicka=false;
  vec3 c;
#ifdef VETVICKY
  kura=u.x<${cislo(KURA / SIRKA)} && u.y>${cislo(1 - KURA / VYSKA)};
  kvet=floor(u.x*${SLOUPCE}.)==${VETVE.kvety % SLOUPCE}. && floor(u.y*${RADY}.)==${RADY - 1 - Math.floor(VETVE.kvety / SLOUPCE)}.;
  if(!kura && t.a<.45) discard;
  c=t.rgb/max(.12,t.a)*b;
#else
  kura=u.x>.5 && u.x<.584 && u.y>.416 && u.y<.5;
  c=t.rgb/max(.36,t.a)*b;
  if(!kura) {
    // Holá koruna: na trsech místo listí větvičky. Vedle větviček zblízka zbude jen kmen.
    if(listi<0.) {
      if(u.y<.5 || (listi<-1.5 ? texture(vetvicky,vec2(u.x,u.y*2.-1.)).a : texture(vetvicky,u*2.).a)<.3) discard;
      c=vec3(.128,.094,.067)*(.82+.4*t.g);
      vetvicka=true;
    } else if(listi<.5 || t.a<.31) discard;
  }
#endif
  vec3 k=normalize(n);
  if(k.z<0.) k.xy=normalize(k.xy+1e-5);
  barva=vec4(c,1.);
  povrch=vec4(k.xy*.5+.5,kvet ? 1. : vetvicka ? .25 : kura ? 0. : .5,h*.5+.5);
}`;
// Fotí se ve dvojnásobném rozlišení. Místa zapuštěná za sousedními větvemi ztmavnou, víc
// pod převisem, protože světlo jde shora. Povrch stačí poloviční, prázdné body u okraje
// si ho půjčí od sousedů, jinak by tenký kmen dostal barvu listí.
const zmenseni = `
layout(location=0) out vec4 barva;
uniform sampler2D zdroj, kryti, tvary; uniform int krok; uniform ivec2 posun; uniform float bunka, previs, sila;
float zastineni(ivec2 p, ivec2 n){
  float h=texelFetch(tvary,p,0).a, s=0., celkem=0.;
  int sloupec=p.x/int(bunka);
  for(int i=0;i<30;i++) {
    float u=float(i)*2.39996, r=bunka*.15*sqrt((float(i)+.5)/30.);
    vec2 d=vec2(cos(u),sin(u));
    ivec2 q=p+ivec2(d*r);
    float w=1.+previs*d.y;
    celkem+=w;
    if(q.x/int(bunka)!=sloupec || q.x<0 || q.y<0 || q.y>=n.y || texelFetch(kryti,q,0).a<.5) continue;
    // Výška i vzdálenost jsou v dílcích celého stromu.
    s+=w*clamp((texelFetch(tvary,q,0).a-h)*bunka/r*1.1-.12,0.,1.);
  }
  return 1.-min(.85,sila*s/celkem);
}
void main(){
  ivec2 p=(ivec2(gl_FragCoord.xy)-posun)*krok, n=textureSize(zdroj,0);
  vec4 s=vec4(0.); float a=0.;
  if(krok==2) {
    for(int i=0;i<4;i++) {
      ivec2 q=p+ivec2(i&1,i>>1);
      vec4 c=texelFetch(zdroj,q,0);
      if(c.a>.5) c.rgb*=zastineni(q,n);
      s+=c;
    }
    barva=s*.25;
    return;
  }
  for(int y=-2;y<6;y++) for(int x=-2;x<6;x++) {
    ivec2 q=clamp(p+ivec2(x,y),ivec2(0),n-1);
    float k=texelFetch(kryti,q,0).a*(x<0 || y<0 || x>3 || y>3 ? .02 : 1.);
    s+=k*texelFetch(zdroj,q,0); a+=k;
  }
  barva=a>0. ? s/a : vec4(.5);
}`;

const latka = (vertexShader, fragmentShader, uniforms, dalsi) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader, fragmentShader, uniforms, blending: T.NoBlending, side: T.DoubleSide, toneMapped: false, ...dalsi });

// Fotoateliér: jedno plátno pro všechny druhy. Po poslední fotce ho krajina uvolní.
export function atelier(grafika) {
  let platno, velikost = 0;
  const scena = new T.Scene(), kamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), spolecne = { rozmer: { value: new T.Vector3() }, rada: { value: 0 }, obracene: { value: grafika.capabilities.reversedDepthBuffer ? 1 : 0 } };
  const vyvolani = latka('void main(){ gl_Position=vec4(position.xy,.5,1.); }', zmenseni, { zdroj: { value: null }, kryti: { value: null }, tvary: { value: null }, krok: { value: 2 }, posun: { value: new T.Vector2() }, bunka: { value: 1 }, previs: { value: 0 }, sila: { value: 1 } }, { depthTest: false, depthWrite: false });
  const list = new T.Mesh(new T.PlaneGeometry(2, 2), vyvolani), stul = new T.Scene().add(list), latky = new Map();
  list.frustumCulled = false;
  function cast({ geo, mapa, vetvicky, zblizka, listi = 0 }) {
    const klic = zblizka ? 'z' : 'd' + listi;
    if (!latky.has(klic)) latky.set(klic, latka(vrcholFotky, kresbaFotky, { ...spolecne, mapa: { value: null }, vetvicky: { value: null }, listi: { value: listi } }, { vertexColors: true, defines: zblizka ? { VETVICKY: 1 } : {} }));
    const m = new T.InstancedMesh(geo, latky.get(klic), STRAN);
    m.material.uniforms.mapa.value = mapa;
    m.material.uniforms.vetvicky.value = vetvicky || null;
    m.frustumCulled = false;
    return m;
  }
  function obrazek(sirka, vyska, barevny) {
    const r = new T.WebGLRenderTarget(sirka, vyska, { depthBuffer: false, generateMipmaps: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, ...barevny ? { colorSpace: T.SRGBColorSpace } : {} });
    r.scissorTest = true;
    return r;
  }
  return {
    // Vrátí dva obrázky a paměť, kterou zaberou.
    vyfot(casti, rozmer, bunka) {
      const n = bunka * 2, sirka = n * STRAN;
      if (velikost !== n) {
        platno?.dispose();
        platno = new T.WebGLRenderTarget(sirka, n, { count: 2, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
        platno.textures[0].colorSpace = T.SRGBColorSpace;
        velikost = n;
      }
      const [barva, povrch] = [obrazek(sirka / 2, bunka * SKLONY.length, true), obrazek(sirka / 4, bunka / 2 * SKLONY.length, false)];
      const stare = { cil: grafika.getRenderTarget(), cista: grafika.getClearColor(new T.Color()), pruhled: grafika.getClearAlpha(), sam: grafika.autoClear, stiny: grafika.shadowMap.autoUpdate, soucet: grafika.info.autoReset };
      const site = casti.map(cast);
      scena.add(...site);
      spolecne.rozmer.value.set(rozmer.r, rozmer.stred, rozmer.pul);
      grafika.setClearColor(0, 0);
      grafika.shadowMap.autoUpdate = grafika.info.autoReset = false;
      for (let rada = 0; rada < SKLONY.length; rada++) {
        spolecne.rada.value = rada;
        grafika.autoClear = true;
        grafika.setRenderTarget(platno);
        grafika.render(scena, kamera);
        grafika.autoClear = false;
        for (const [i, r, krok] of [[0, barva, 2], [1, povrch, 4]]) {
          const h = r.height / SKLONY.length, u = vyvolani.uniforms;
          u.zdroj.value = platno.textures[i]; u.kryti.value = platno.textures[0]; u.tvary.value = platno.textures[1];
          u.bunka.value = n; u.previs.value = [.85, .6, .15][rada]; u.sila.value = [1.25, 1.05, .8][rada];
          u.krok.value = krok; u.posun.value.set(0, rada * h);
          r.viewport.set(0, rada * h, r.width, h);
          r.scissor.copy(r.viewport);
          // Menší úrovně vzniknou až z hotového obrázku.
          r.texture.generateMipmaps = rada === SKLONY.length - 1;
          grafika.setRenderTarget(r);
          grafika.render(stul, kamera);
        }
      }
      grafika.setRenderTarget(stare.cil);
      grafika.setClearColor(stare.cista, stare.pruhled);
      grafika.autoClear = stare.sam;
      grafika.shadowMap.autoUpdate = stare.stiny;
      grafika.info.autoReset = stare.soucet;
      for (const m of site) { m.removeFromParent(); m.dispose(); }
      return { barva: barva.texture, povrch: povrch.texture, bajtu: Math.round(sirka / 2 * bunka * SKLONY.length * 5 * 4 / 3), zrus() { barva.dispose(); povrch.dispose(); } };
    },
    uklid() { platno?.dispose(); platno = null; velikost = 0; },
    zrus() { platno?.dispose(); vyvolani.dispose(); list.geometry.dispose(); for (const m of latky.values()) m.dispose(); },
  };
}

// Dva sousední výřezy mívají stejné druhy. Snímky sdílejí, uvolní je až poslední z nich.
const pamet = new Map();
const otisk = casti => {
  let h = 2166136261;
  for (const { attributes: { position, color } } of casti) for (const { array: a } of [position, color]) for (let i = 0; i < a.length; i += 7) h = Math.imul(h ^ Math.round(a[i] * 4096), 16777619);
  return h >>> 0;
};
const ateliery = new WeakMap();
let uklid;
function vypujc(grafika, klic, vyfot) {
  let z = pamet.get(klic);
  if (!z || z.grafika !== grafika) {
    if (!ateliery.has(grafika)) ateliery.set(grafika, atelier(grafika));
    const a = ateliery.get(grafika);
    pamet.set(klic, z = { grafika, uzivatelu: 0, snimky: vyfot(a) });
    // Stromy přicházejí po sobě, velké plátno proto ještě chvíli počká na další.
    clearTimeout(uklid);
    uklid = setTimeout(() => a.uklid(), 4000);
  }
  z.uzivatelu++;
  return { ...z.snimky, vrat() { if (--z.uzivatelu === 0) { z.snimky.zrus(); if (pamet.get(klic) === z) pamet.delete(klic); } } };
}

// Karta jednoho druhu s listím a u opadavých i bez něj.
export function snimkyDruhu(grafika, listi, model, zblizka, bunka) {
  const { atlas, vetvicky, zblizka: podrobny } = listi.mapy(), casti = zblizka ? [model, zblizka] : [model], rozmer = rozmerStromu(casti);
  const opada = !!model.userData.opada || Math.ceil(model.attributes.opada.array[0]) === -1, klic = otisk(casti) + ':' + bunka, pujcene = [];
  const obrazky = obrys => ({ barva: { value: null }, povrch: { value: null }, rozmer: { value: new T.Vector3(rozmer.r, rozmer.stred, rozmer.pul) }, obrys: { value: obrys }, bodu: { value: bunka / 2 } });
  const dosad = (k, q) => { pujcene.push(q); k.barva.value = q.barva; k.povrch.value = q.povrch; };
  const plna = obrazky(obrysStromu(casti, rozmer, !!zblizka)), hola = opada ? obrazky(obrysStromu([model], rozmer)) : null;
  dosad(plna, vypujc(grafika, klic, a => a.vyfot([{ geo: model, mapa: atlas, vetvicky, listi: zblizka ? 0 : 1 }, ...zblizka ? [{ geo: zblizka, mapa: podrobny, zblizka: true }] : []], rozmer, bunka)));
  const karta = kartaStromu(rozmer, model.attributes.opada.array[0]);
  Object.assign(karta.userData, { opada: model.userData.opada, nasazeni: model.userData.nasazeni });
  return {
    karta, opada, listi: listi.karta(plna), hola: opada ? listi.karta(hola, true) : null,
    // Strom s vlastními holými větvemi dá na snímek jen kmen, ostatní druhy mají větvičky na trsech.
    vyfotHolou(vetve) {
      if (hola.barva.value) return;
      if (vetve) hola.obrys.value = obrysStromu([model, vetve], rozmer, true);
      dosad(hola, vypujc(grafika, klic + ':h', a => a.vyfot([{ geo: model, mapa: atlas, vetvicky, listi: vetve ? 0 : -1 }, ...vetve ? [{ geo: vetve, mapa: atlas, vetvicky: listi.zimni(), listi: -2 }] : []], rozmer, bunka)));
    },
    pamet: () => pujcene.reduce((s, q) => s + q.bajtu, 0),
    zrus() { karta.dispose(); for (const q of pujcene) q.vrat(); },
  };
}
