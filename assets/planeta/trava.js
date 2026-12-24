import * as T from '../vendor/three-187/three.module.js';
import { DIL, klic, povrch } from './prostor.js?v=5211a755';
import { BLOK, DILKU, VRCH } from './mapa-travy.js?v=5211a755';
import { sOparem } from './opar.js?v=5211a755';

// Tráva ze skutečných stébel. Kde a jaká roste, řekne mapa z pracovního vlákna
// (mapa-travy.js), polohu a tvar každého stébla si dopočítá až grafická karta. Barvu,
// světlo i sníh si stéblo bere ze snímku země pod sebou, proto z trávníku nikde
// nevystupují tmavé paty a zdálky přejde do povrchu bez hranice.

// Do jaké vzdálenosti úroveň kreslí, z jak velkých polí se skládá, kolik má stébel
// na metr a z kolika trojúhelníků je jedno stéblo.
export const UROVNE = [
  { dal: 4, pole: 1, stebel: 384, troj: 3 },
  { dal: 7, pole: 1, stebel: 180, troj: 3 },
  { dal: 11, pole: 2, stebel: 101, troj: 3 },
  { dal: 18, pole: 2, stebel: 55, troj: 1 },
  { dal: 30, pole: 4, stebel: 25, troj: 1 },
  { dal: 50, pole: 4, stebel: 10, troj: 1 },
  { dal: 80, pole: 8, stebel: 4, troj: 1 },
  { dal: 120, pole: 8, stebel: 2, troj: 1 },
];
// Kolik stébel na metr je vidět ve vzdálenosti d. Zbylá jsou o to širší.
export const NEJVIC = 384;
export const hustotaStebel = d => NEJVIC / (1 + (d / 3.9) ** 1.5 * (1 + d / 40));
export const dosahTravy = (uroven, uspora) => uspora ? [0, 34, 34][uroven] : [44, 74, 118][uroven];

const MAPA = 2 * DIL, SNIMEK = 256;

// Pole stébel jedné úrovně. Čtyři bajty nesou metr v poli, pořadí stébla a roh,
// nad pěti bity rohu pokračuje pořadí.
export function poleStebel({ pole, stebel, troj }) {
  const roh = troj === 3 ? 0 : 9, n = pole * pole * stebel * troj * 3, body = new Uint8Array(n * 4);
  let k = 0;
  for (let i = 0; i < stebel; i++) for (let z = 0; z < pole; z++) for (let x = 0; x < pole; x++)
    for (let r = 0; r < troj * 3; r++) { body[k++] = x; body[k++] = z; body[k++] = i & 255; body[k++] = roh + r + 32 * (i >> 8); }
  return body;
}

// Rozdělí okolí kamery na pole tak, aby každé mělo dost stébel pro svou vzdálenost.
// vidi(x, z, strana) vrací, zda je čtverec v záběru, roste(x, z, strana) zda v něm něco je.
export function rozdelPole(oko, zem, dosah, vidi, roste, pridej) {
  const od = UROVNE.map((_, i) => i ? UROVNE[i - 1].dal : 0), nejvetsi = UROVNE.at(-1).pole;
  const vyska = Math.max(0, Math.abs(oko.y - zem) - 3) ** 2;
  function cast(x, z, s) {
    if (!roste(x, z, s)) return;
    const dx = Math.max(x - oko.x, 0, oko.x - x - s), dz = Math.max(z - oko.z, 0, oko.z - z - s);
    const d = Math.sqrt(dx * dx + dz * dz + vyska);
    if (d >= dosah || !vidi(x, z, s)) return;
    let l = -1;
    for (let i = 0; i < UROVNE.length; i++) if (UROVNE[i].pole === s && od[i] <= d) l = i;
    if (l >= 0) return pridej(l, x, z);
    const p = s / 2;
    cast(x, z, p); cast(x + p, z, p); cast(x, z + p, p); cast(x + p, z + p, p);
  }
  for (let x = Math.floor((oko.x - dosah) / nejvetsi) * nejvetsi; x < oko.x + dosah; x += nejvetsi)
    for (let z = Math.floor((oko.z - dosah) / nejvetsi) * nejvetsi; z < oko.z + dosah; z += nejvetsi) cast(x, z, nejvetsi);
}

// Je čtverec s trávou v záběru? porost(x, z) vrací kód nejvyššího porostu v bloku. Vyrostlý
// trs bývá dvakrát vyšší než průměr místa a naklání se přes okraj čtverce.
export function poleVZaberu(zaber, vyska, porost) {
  const kvadr = new T.Box3();
  return (x, z, s) => {
    const prumer = VRCH * (porost(x, z) / 255) ** 2, vrch = .2 + Math.min(2.3 * prumer, 1.1 * prumer + 1.1), okraj = .1 + .4 * vrch;
    const a = vyska(x, z), b = vyska(x + s, z), c = vyska(x, z + s), d = vyska(x + s, z + s);
    kvadr.min.set(x - okraj, Math.min(a, b, c, d) - .1, z - okraj);
    kvadr.max.set(x + s + okraj, Math.max(a, b, c, d) + vrch, z + s + okraj);
    return zaber.intersectsBox(kvadr);
  };
}

const vrchol = `
#include <common>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
#if NUM_DIR_LIGHTS > 0
  struct DirectionalLight { vec3 direction; vec3 color; };
  uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
#endif
attribute vec4 steblo;
attribute vec2 pole;
uniform highp sampler2D vysky;
uniform sampler2D mapa, zemBarva, zemSvetlo;
uniform vec3 oko, sun, sezona;
uniform vec4 snimek, hrac;
uniform vec2 posun, smerVetru;
uniform float cas, vitr, bodu, dosah, hustota, stredVysek, krokVysek, tropy;
varying vec3 vViewPosition, vBarva, vSlunce;
varying vec4 vStin;
varying float vSvit;

uint promichej(uint v){ v=v*747796405u+2891336453u; v=((v>>((v>>28u)+4u))^v)*277803737u; return (v>>22u)^v; }
vec4 los(uint v){ v=promichej(v); return vec4(uvec4(v,v>>8u,v>>16u,v>>24u)&255u)/255.; }
uint bunky(ivec2 b){ return promichej(uint(b.x+32768)+65536u*uint(b.y+32768)); }

float zemNa(vec2 k,out vec3 n){
  vec2 u=k/krokVysek+stredVysek; ivec2 i=ivec2(floor(u)); vec2 f=u-vec2(i);
  float b=texelFetch(vysky,i+ivec2(1,0),0).r, c=texelFetch(vysky,i+ivec2(0,1),0).r;
  if(f.x+f.y<=1.){
    float a=texelFetch(vysky,i,0).r;
    n=vec3(a-b,krokVysek,a-c); return a+(b-a)*f.x+(c-a)*f.y;
  }
  float d=texelFetch(vysky,i+1,0).r;
  n=vec3(c-d,krokVysek,b-d); return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);
}

// Šířka stébla, náklon, velikost trsu a síla, kterou se k jeho středu stébla stahují.
const vec4 TVAR[10]=vec4[10](vec4(0.),
  vec4(.0042,.55,.0,.0), vec4(.0062,.5,.55,.3), vec4(.0056,.62,.66,.72), vec4(.012,.24,.8,.4),
  vec4(.0066,.75,.5,.55), vec4(.0052,.7,.36,.6), vec4(.0062,.14,.0,.0), vec4(.0052,.75,.95,.86), vec4(.006,.34,.24,.85));
const float KDE[21]=float[21](0.,0.,.5, .5,0.,.5, .5,.5,1., 0.,0.,1., 0.,0.,.8, .66,.79,.79, .79,.79,1.);
const vec2 LATA[6]=vec2[6](vec2(.68,0.),vec2(.85,-1.),vec2(1.,-.4), vec2(.7,0.),vec2(.83,1.),vec2(.95,.75));
const float BOK[21]=float[21](-1.,1.,-1., -1.,1.,1., -1.,1.,0., -1.,1.,0., -1.,1.,0., 0.,-1.,1., -1.,1.,0.);

// Místo v mapě stínů a síla stínu. Mapu samu čte až kreslení bodu: kdyby ji četlo stéblo,
// čekala by karta s celou scénou, než stíny dokreslí, a snímek by trval o třetinu déle.
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
vec4 mistoStinu(vec3 p){
  vec4 c=directionalShadowMatrix[0]*vec4(p,1.);
  c.xyz/=c.w;
  #ifdef USE_REVERSED_DEPTH_BUFFER
    c.z-=directionalLightShadows[0].shadowBias;
  #else
    c.z+=directionalLightShadows[0].shadowBias;
  #endif
  vec2 okraj=min(c.xy,1.-c.xy);
  float v=smoothstep(0.,.14,min(okraj.x,okraj.y));
  return vec4(c.xyz,c.z<0. || c.z>1. ? 0. : directionalLightShadows[0].shadowIntensity*v);
}
#else
vec4 mistoStinu(vec3 p){ return vec4(0.); }
#endif

// Totéž co hustotaStebel().
float stebelNaMetr(float d){ return hustota*${NEJVIC}./(1.+pow(d/3.9,1.5)*(1.+d/40.)); }

void nic(){ gl_Position=vec4(0.,0.,2.,1.); vViewPosition=vBarva=vSlunce=vec3(0.); vStin=vec4(0.); vSvit=0.; }

// Kukuřice a slunečnice jsou složené z několika dílů: stonku, listů a laty nebo okvětí.
// Vrátí polohu rohu vůči patě rostliny, podíl délky dílu a jeho druh:
// 0 stonek, 1 list, 2 lata, 3 terč, 4 okvětní lístek, 5 palice.
vec3 dilRostliny(float druh,float dil,int roh,vec4 r,vec4 q,float v,float d,float bod,vec2 napric,out float kde,out float typDilu,out vec3 kolmo){
  bool jednoduche=roh>=9;
  kde=KDE[roh]; float bok=BOK[roh];
  kolmo=vec3(napric.y,.4,-napric.x);
  vec2 nahne=(r.xy-.5)*.12;
  float dalka=smoothstep(16.,55.,d), a0=r.z*6.2832;
  bool slunecnice=druh==11.;
  // Slunečnice má napřed květ, aby pole kvetlo i v dálce, kde na metr zbude pár dílů.
  if(slunecnice && dil==0.){
    typDilu=3.;
    vec3 osa=normalize(vec3(.95,.42+.3*r.w,(r.x-.5)*.7)), u=normalize(cross(vec3(0.,1.,0.),osa)), w=cross(osa,u);
    float R=mix(.072,.15,smoothstep(9.,22.,d))*(.8+.4*r.y)*(1.+dalka);
    R=max(R,bod*.8);
    int k=jednoduche?roh-9:roh%3; float uhel=jednoduche?float(k)*2.0944:float(k==0?0:roh/3+k)*1.2566;
    kolmo=osa; kde=.5;
    return vec3(nahne.x*v,v,nahne.y*v)+osa*.02+(u*cos(uhel)+w*sin(uhel))*R*(jednoduche?1.35:1.);
  }
  if(slunecnice && dil>=3. && dil<9.){
    // Osmnáct lístků kolem terče.
    if(jednoduche || d>14.){ typDilu=-1.; return vec3(0.); }
    typDilu=4.;
    vec3 osa=normalize(vec3(.95,.42+.3*r.w,(r.x-.5)*.7)), u=normalize(cross(vec3(0.,1.,0.),osa)), w=cross(osa,u);
    int k=roh%3; float uhel=(dil-3.+float(roh/3)*6.)*.349+q.x*.2, R=.066*(.8+.4*r.y);
    vec3 ven=u*cos(uhel)+w*sin(uhel), pres=w*cos(uhel)-u*sin(uhel);
    kolmo=osa; kde=k==2?1.:.4;
    return vec3(nahne.x*v,v,nahne.y*v)+(k==2?ven*R*2.15+osa*.012:ven*R*.9+pres*(k==0?-.022:.022));
  }
  if(dil==(slunecnice?1.:0.)){
    typDilu=0.;
    // Zdálky zastoupí stonek celou rostlinu i s listím.
    float w=max(mix(slunecnice?.013:.014,.24,dalka),bod*.7)*(jednoduche?mix(1.,1.3,dalka):kde==.5?.8:1.);
    return vec3(nahne.x*v*kde,v*kde*(slunecnice?.99:1.)*(1.-.12*dalka*q.y),nahne.y*v*kde)+vec3(napric.x,0.,napric.y)*w*bok;
  }
  if(!slunecnice && dil==10.){
    typDilu=2.;
    int k=jednoduche?roh-9:roh%3; float s=jednoduche?0.:float(roh/3)-1., t=k==2?1.:0.;
    vec2 ven=vec2(cos(a0),sin(a0))*s;
    kde=t;
    return vec3(nahne.x*v+ven.x*.13*t,v*.97+t*.24*(1.-.25*abs(s)),nahne.y*v+ven.y*.13*t)+vec3(napric.x,0.,napric.y)*max(.011,bod*.5)*(k==0?-1.:k==1?1.:0.);
  }
  if(!slunecnice && dil==11.){
    typDilu=5.;
    vec2 ven=vec2(cos(a0),sin(a0));
    float t=kde;
    return vec3(ven.x*(.03+.07*t),v*.46+.2*t,ven.y*(.03+.07*t))+vec3(napric.x,0.,napric.y)*.024*bok*(kde==.5?1.25:1.);
  }
  // List vyrůstá ze stonku, oblouk se láme dolů. Kukuřice je má ve dvou protilehlých řadách.
  typDilu=1.;
  float n=slunecnice?(dil==2.?5.:dil-9.):dil-1., celkem=slunecnice?6.:9.;
  float uhel=slunecnice?a0+n*2.4:a0+mod(n,2.)*3.1416+(q.x-.5)*.7;
  vec2 ven=vec2(cos(uhel),sin(uhel)); vec2 pres=vec2(-ven.y,ven.x);
  float y0=(slunecnice?.22+.66*n/celkem:.1+.88*n/celkem)*v, L=(slunecnice?.27:.78-.12*abs(n-4.))*(.8+.4*q.y)*min(1.,.1+.9*v), t=kde;
  float w=(slunecnice?.105:.046)*(1.+.9*dalka);
  w=max(w*min(1.,.25+.9*v),bod*.55)*(kde==0.?(slunecnice?.25:.55):1.);
  float zved=slunecnice?.35*t-.62*t*t:.95*t-1.25*t*t*(.8+.4*q.z);
  kolmo=normalize(vec3(-ven.x*(zved>0.?.3:-.45),1.,-ven.y*(zved>0.?.3:-.45)));
  return vec3(ven.x*L*(.12+.78*t),y0+L*zved,ven.y*L*(.12+.78*t))+vec3(pres.x,.12*bok,pres.y)*w*bok;
}

void main(){
  float vyssi=floor(steblo.w/32.), i=steblo.z+256.*vyssi; int roh=int(steblo.w-32.*vyssi+.5);
  vec2 bunka=pole+steblo.xy;
  // Nejdřív jen hrubá vzdálenost: stéblo, které odtud není vidět, dál nic nepočítá.
  float hruba=distance(bunka+.5,oko.xz);
  if(i>=stebelNaMetr(max(0.,hruba-1.))){ nic(); return; }
  uint h=bunky(ivec2(floor(bunka+.5)));
  vec4 a=los(h+uint(i+.5)*2u), b=los(h+uint(i+.5)*2u+1u);
  vec2 posunBunky=los(h^77u).xy, k=bunka+fract(vec2(.7548776662,.5698402909)*(i+1.)+posunBunky);
  float druh=floor(texelFetch(mapa,ivec2(floor(k))&${MAPA - 1},0).a*255.+.5);
  if(druh<.5){ nic(); return; }
  bool plodina=druh==7.||druh>=9., vysoka=druh>=10.;
  float parcela=0., dil=0.; vec4 rostlina=vec4(0.);
  vec4 tvar=vysoka?vec4(0.):TVAR[int(druh)];
  vec2 smer=vec2(cos(a.x*6.2832),sin(a.x*6.2832));
  float trs=1.;
  if(tvar.w>0.){
    // Stébla trsu vyrůstají ze společného středu a rozklánějí se ven. Mřížka trsů je
    // pootočená a zvlněná, jinak by step vypadala jako vysázená v řádcích.
    vec2 r=mat2(.891,-.454,.454,.891)*k+.34*tvar.z*vec2(sin(2.1*k.y+1.7*sin(1.3*k.x)),sin(1.9*k.x+1.6*sin(1.1*k.y)));
    vec2 c=floor(r/tvar.z); vec4 t=los(bunky(ivec2(c))^uint(druh));
    vec2 ven=(r-(c+.08+.84*t.xy)*tvar.z)*mat2(.891,-.454,.454,.891);
    vec2 stred=k-ven;
    trs=.5+.75*t.z*t.z+.2*t.w;
    smer=normalize(mix(smer,ven/max(.02,length(ven)),.75*tvar.w)+1e-4);
    k=stred+ven*(1.-tvar.w*(.55+.45*t.w));
  }
  if(plodina){
    if(vysoka){
      // Několik stébel patří téže rostlině. Její místo určí pořadí, ne náhoda.
      float P=druh==10.?8.:5., j=mod(i,P);
      dil=floor(i/P);
      if(dil>=(druh==10.?12.:15.)){ nic(); return; }
      rostlina=los(h+uint(j)*13u+501u);
      k=bunka+fract(vec2(.7548776662,.5698402909)*(j+1.)+posunBunky);
    }
    // Řádky i vyjeté koleje jsou stejné jako v kresbě pole.
    vec2 p=k+posun, m=vec2(.932*p.x+.362*p.y,-.362*p.x+.932*p.y), u=floor(m/vec2(188.,245.));
    float pres=mod(mod(u.x*17.+u.y*23.+u.x*u.y*3.,11.),2.), t=pres>.5?m.y:m.x, rozestup=vysoka?.71:.32;
    float radek=floor(t/rozestup+.5)*rozestup+(vysoka?(rostlina.x-.5)*.05:(b.z-.5)*.11);
    if(abs(abs(mod(radek+9.,18.)-9.)-.88)<.24){ nic(); return; }
    k+=(radek-t)*(pres>.5?vec2(-.362,.932):vec2(.932,.362));
    parcela=los(bunky(ivec2(u))^5u).x;
    if(vysoka && floor(texelFetch(mapa,ivec2(floor(k))&${MAPA - 1},0).a*255.+.5)!=druh){ nic(); return; }
  }
  vec4 zaznam=texture(mapa,k/${MAPA}.);
  float okraj=(zaznam.r*255.-128.)/${DILKU}., vyska=zaznam.g*zaznam.g*${VRCH};
  if(okraj<.015 || vyska<.02){ nic(); return; }
  // Střídání hustších a řidších míst i vyšších a nižších ploch.
  vec2 s=k+posun;
  float shluk=.5+.17*sin(.133*s.x+.081*s.y)+.17*sin(.327*s.y-.194*s.x)+.16*sin(.039*s.x-.048*s.y);
  vec3 n; float zem=zemNa(k,n); n=normalize(n);
  vec3 pata=vec3(k.x,zem,k.y);
  float d=distance(pata,oko);
  float vidno=stebelNaMetr(d)*(vysoka?step(.5,zaznam.b):zaznam.b*(druh==1.||plodina ? 1. : .72+.56*shluk));
  float rust=clamp((vidno-i)/(1.+.22*vidno),0.,1.);
  if(rust<=0. || d>dosah){ nic(); return; }

  vec2 naSnimku=(k-snimek.xy)/snimek.z;
  vec2 uv=vec2(.5+naSnimku.x,.5-naSnimku.y);
  vec4 barvaZeme=textureLod(zemBarva,uv,0.), svetloZeme=textureLod(zemSvetlo,uv,0.);
  vec3 g=max(barvaZeme.rgb,vec3(.004));
  float snih=svetloZeme.a;
  float jas=dot(g,vec3(.2126,.7152,.0722));
  // Zelená, nebo zlatá? Rozhodne barva země na snímku.
  float sucho=smoothstep(-.03,.13,(g.r-g.g)/(g.r+g.g));
  float leto=1.-max(sezona.x,max(sezona.y,sezona.z));

  float v=vyska*trs*(.72+.5*b.x)*(druh==1.?1.:.74+.52*shluk);
  if(druh==2.||druh==5.) v*=1.-.3*sezona.x-.25*sezona.y-.5*sezona.z;
  float zlata=0., nizke=0.;
  if(druh==2.||druh==3.||druh==4.){
    // Dole mezi stébly je hustý nízký porost.
    nizke=step(b.y,druh==2.?.46:.3)*step(.1,a.y);
    v*=1.-.62*nizke;
  }
  if(druh==7.){
    // Na jaře nízká zeleň, v létě zlaté lány, pak strniště a ozimy.
    float ozim=step(.5,parcela), zeleny=1.-smoothstep(.72,.8,parcela);
    v=(.86*leto+.34*sezona.x)*min(1.,vyska*1.09)+sezona.y*(ozim>.5?.05:.13)+sezona.z*(ozim>.5?.075:.03);
    v*=.86+.28*b.x;
    zlata=leto*mix(.15,1.,sucho)*mix(1.,.35,zeleny*step(parcela,.25))+sezona.y*(1.-ozim);
    if(v<.045 && ozim<.5){ nic(); return; }
  }else if(druh==9.){
    zlata=smoothstep(.55,.7,parcela);
    v*=mix(.45,1.,smoothstep(.1,.4,parcela));
  }else if(vysoka){
    // Po sklizni zbudou jen krátké pahýly stonků, část polí stojí suchá do podzimu.
    float sklizeno=max(sezona.z,sezona.y*step(.45,parcela));
    v=vyska*(.84+.22*rostlina.w)*(1.-.84*sezona.x)*mix(1.,.07,sklizeno);
    zlata=max(sklizeno,sezona.y);
    if(druh==11.) zlata=max(zlata,leto*step(.78,parcela));
    float jen=druh==10.?0.:1.;
    if(sklizeno>.4 && dil!=jen || v<.8 && (druh==10. ? dil>5. : dil==0. || dil>=3.&&dil<9.)){ nic(); return; }
  }
  v*=smoothstep(0.,.09+.35*min(1.,vyska),okraj+.05)*mix(1.,.45+.55*smoothstep(.0,.6,okraj),step(.3,vyska));
  v*=(vysoka?mix(.6,1.,rust):rust)*(1.-smoothstep(dosah*(vysoka?.6:.8),dosah,d));
  // Ve sněhu se schová všechno, co je nižší než on.
  float podSnehem=.3*snih;
  if(v<podSnehem+.03*step(.01,snih) || v<.012){ nic(); return; }

  // Jak je stéblo sestavené: list, tři samostatná stébla trávníku, nebo stonek s klasem.
  float kde=0., bok=0., sirka=tvar.x*(.75+.5*a.w), klas=0., kvet=0., typDilu=-1.;
  bool jednoduche=roh>=9;
  if(jednoduche){ kde=KDE[roh]; bok=BOK[roh]; }
  else if(druh==1.){
    int kolik=roh/3; kde=KDE[9+roh%3]; bok=BOK[9+roh%3];
    // Prostřední a poslední stéblo z trojice zmizí dřív, než je vystřídá jednoduchá síť.
    if(kolik>0){ v*=1.-smoothstep(6.5,10.8,d); if(v<.012){ nic(); return; } }
    vec4 t=los(h+uint(i+.5)*7u+uint(kolik)*131u+9u);
    k+=(t.xy-.5)*.17; smer=vec2(cos(t.z*6.2832),sin(t.z*6.2832)); v*=.7+.6*t.w; a=t.wzxy;
    pata.xz=k; pata.y=zemNa(k,n); n=normalize(n);
  }else if(!vysoka){
    float podilKlasu=druh==7.?.7*step(.4,v):druh==9.?.45*step(.4,v):druh==2.?.16*(leto+.6*sezona.y):druh==3.?.15:druh==4.?.2:druh==5.?.05:0.;
    if(a.y<podilKlasu){
      klas=1.; kde=KDE[12+roh]; bok=BOK[12+roh];
      // Lata rákosu má dva prameny, které se rozbíhají a převisají na jednu stranu.
      if(druh==4. && roh>=3){ kde=LATA[roh-3].x; bok=LATA[roh-3].y; }
      v*=plodina?1.05:1.28;
    }else if((druh==2.||druh==6.) && a.y>1.-.11*(.4*leto+sezona.x+step(max(sezona.y,sezona.z),.01)*.3)*smoothstep(.45,.75,shluk+.25*sin(s.x*.41+s.y*.23))){
      kvet=1.; kde=KDE[12+roh]; bok=BOK[12+roh]; v*=.9;
    }else{ kde=KDE[roh]; bok=BOK[roh]; }
  }

  // Vítr jde krajinou ve vlnách, stéblo se navíc samo chvěje.
  float vlna=sin(dot(s,smerVetru)*.42-cas*2.2+1.7*sin(.13*(s.x-s.y)+.4*cas));
  float chveni=vysoka?rostlina.x:b.y;
  float poryv=vitr*(.16+.2*vlna*vlna+.1*vlna)+.06*vitr*sin(cas*(4.+3.*chveni)+(vysoka?rostlina.y:a.x)*40.);
  float zplostit=1.;
  // Kudy jde postava nebo jede auto, tam se tráva rozhrne.
  vec2 od=k-hrac.xy, rozhrn=vec2(0.);
  float blizko=1.-smoothstep(hrac.z*.55,hrac.z*1.35,length(od));
  if(blizko>0. && abs(zem-hrac.w)<1.2){ rozhrn=normalize(od+1e-4)*blizko*1.5; zplostit=1.-.55*blizko; }
  // Stéblo těsně před objektivem by zakrylo celý obraz. Vysokému záleží na nejbližším místě.
  zplostit*=smoothstep(.35,1.1,length(vec3(k.x,clamp(oko.y,zem,zem+v),k.y)-oko));
  // U konce dohledu porost splyne s povrchem, jinak by ho shora ukončil viditelný kruh.
  float bod=d/bodu, dalka=smoothstep(12.,80.,d), konec=smoothstep(dosah*.4,dosah*.95,d);
  vec3 p=pata, kOku, celem;
  vec2 napric=normalize(vec2(-(oko.z-pata.z),oko.x-pata.x)+1e-4);
  if(vysoka){
    p=dilRostliny(druh,dil,roh,rostlina,b,v,d,bod,napric,kde,typDilu,celem);
    if(typDilu<-.5){ nic(); return; }
    float y=max(0.,p.y);
    p.xz+=(smerVetru*poryv*.16+rozhrn*.5)*y*min(1.,y/max(.4,v));
    p.y=p.y*zplostit-podSnehem;
    p+=pata;
    kOku=normalize(oko-p);
    // Vyšší patra rostliny jsou ve světle, dole je mezi řádky šero.
    kde=clamp(y/max(.3,v),0.,1.);
  }else{
    vec2 ohyb=smer*tvar.y*(.45+.85*b.y)*(klas>0.?.45:1.)*(plodina?1.:.7+.6*trs)+smerVetru*poryv*(druh==1.?.5:1.)+rozhrn;
    float delka=v/sqrt(1.+.55*dot(ohyb,ohyb));
    p.y+=delka*kde*zplostit*(1.-.16*dot(ohyb,ohyb)*kde)-podSnehem;
    p.xz+=ohyb*delka*(jednoduche?.75*kde:kde*kde);
    kOku=normalize(oko-p);
    vec2 vlastni=vec2(-smer.y,smer.x);
    if(dot(vlastni,napric)<0.) vlastni=-vlastni;
    vec2 strana=normalize(mix(vlastni,napric,mix(.35,1.,smoothstep(3.,14.,d))));
    // Listy jsou zblízka tenké, zdálky zastoupí jedno stéblo celý svazek a má aspoň bod obrazovky.
    float w=sirka*(1.+d*.1)*sqrt(1.+d/40.);
    if(klas>0.) w=roh<3 ? .0016+.0004*d : (druh==4.?.026:druh==3.?.0048:druh==2.?.0036:.0062)*(.8+.4*b.w);
    if(kvet>0.) w=roh<3 ? .0016+.0004*d : .013+.012*b.w;
    if(plodina && jednoduche) w*=1.5;
    w=max(w,bod*(jednoduche?1.:klas+kvet>0.&&roh>=3?.6:.55));
    if(!jednoduche && kde==.5) w*=.86;
    p.xz+=strana*w*bok;
    if(klas>0. && druh==4.) p.xz+=smer*.3*max(0.,kde-.68)*v;
    if(kvet>0. && roh>=3){
      // Květ je plochá miska natočená k nebi.
      int q=roh-3;
      float uhel=q==0?0.:q==1||q==3?1.5708:q==2||q==4?4.7124:3.1416;
      p=pata+vec3(ohyb.x*delka*.8,delka*zplostit-podSnehem,ohyb.y*delka*.8)+vec3(cos(uhel+a.x*6.28)*w,.25*w,sin(uhel+a.x*6.28)*w);
    }
    celem=normalize(vec3(strana.y*(b.z>.5?1.:-1.),.55,-strana.x*(b.z>.5?1.:-1.)));
  }

  // Barva: odstín a jas země pod stéblem s vlastní zelení nebo zlatem, podle dálky čím dál víc zem.
  vec3 zelena=druh==4.?vec3(.13,.19,.045):druh==6.?vec3(.15,.16,.05):druh==5.?vec3(.1,.16,.035):vysoka?vec3(.085,.17,.03):vec3(.115,.185,.04);
  vec3 slama=druh==3.||druh==8.?vec3(.42,.32,.15):vec3(.36,.29,.135);
  float usychani=clamp(sucho+.22*step(.8,a.z)+(druh==6.?.3*a.w:0.)+.55*sezona.y*a.w+.75*sezona.z*(druh==1.?.35:1.),0.,1.);
  vec3 vlastniBarva=mix(zelena,slama,usychani);
  float mira=.45;
  if(plodina){
    vlastniBarva=mix(mix(zelena,vec3(.1,.2,.05),sezona.z),vysoka?vec3(.4,.29,.14):vec3(.5,.36,.13),zlata);
    // Zelené pole vypadá na snímku tak, jak ho vidí pták: jeho odstín je přímo barva plodiny.
    mira=mix(vysoka?.88:.72,.5,smoothstep(.02,.1,(g.g-max(g.r,g.b))/(g.r+g.g+g.b))*(1.-zlata));
  }
  vlastniBarva*=clamp(jas/dot(vlastniBarva,vec3(.2126,.7152,.0722)),plodina?.85:.62,plodina?1.35:1.7);
  // Pod sněhem nevíme, jakou barvu má zem, vyčnívá suchá tráva.
  vlastniBarva=mix(vlastniBarva,vec3(.3,.235,.12)*(.7+.5*a.w),smoothstep(.02,.3,snih));
  mira=max(mira,smoothstep(.02,.25,snih));
  vec3 barva=mix(g,vlastniBarva,mira*(1.-(plodina?.35:.6)*dalka*(1.-snih)));
  barva*=mix(vec3(1.),vec3(.76+.52*b.w,.8+.42*b.w,.72+.4*a.z),1.-.6*dalka);
  // U paty je tma mezi stébly, špička je nejsvětlejší.
  float hloub=mix(.5,.84,dalka);
  float spicka=mix(hloub,1.36-.2*dalka-.2*nizke,kde);
  if(druh==1.) spicka=mix(.74,1.2,kde);
  if(klas>0.&&roh>=3){ barva=mix(barva,druh==4.?vec3(.27,.19,.12):vec3(.46,.36,.17)*clamp(jas*4.6,.45,1.15),(plodina?.75:.55)*(1.-.5*snih)); spicka=1.05; }
  if(kvet>0.&&roh>=3){
    float q=fract(b.z*7.31+floor(shluk*5.)*.37);
    barva=q<.34?vec3(.78,.55,.03):q<.6?vec3(.75,.74,.68):q<.8?vec3(.3,.17,.52):q<.9?vec3(.6,.2,.36):vec3(.62,.05,.03);
    spicka=1.1;
  }
  if(typDilu>1.5){
    float zraly=max(zlata,step(.78,parcela));
    if(typDilu<2.5) barva=vec3(.42,.32,.17);
    else if(typDilu<3.5) barva=mix(mix(vec3(.1,.052,.018),vec3(.72,.46,.02),smoothstep(8.,20.,d)),vec3(.1,.065,.03),zraly);
    else if(typDilu<4.5) barva=mix(mix(vec3(.72,.36,.01),vec3(.85,.6,.03),kde),vec3(.3,.2,.08),zraly);
    else barva=mix(vec3(.2,.26,.07),vec3(.45,.35,.17),zlata);
    spicka=1.05;
  }
  barva*=mix(spicka,1.,.7*konec);
  barva=mix(barva,g,konec);

  // Světlo: stejné slunce, obloha i lampy jako na zemi, navíc prosvítání proti slunci.
  vec3 slunce=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    slunce=directionalLights[0].color*RECIPROCAL_PI;
  #endif
  vec3 kSvetlu=sun.y<0. ? -sun : sun;
  vStin=mistoStinu((modelMatrix*vec4(p,1.)).xyz+vec3(0.,.03,0.));
  float dopad=mix(max(0.,dot(n,kSvetlu)),.3+.75*abs(dot(celem,kSvetlu)),(vysoka?.7:.42)*(1.-dalka));
  float proti=typDilu>1.5?0.:pow(max(0.,-dot(kOku,kSvetlu)),3.)*kde*(1.-.5*dalka);
  vBarva=barva*svetloZeme.rgb*mix(vysoka?.6:.78,1.08,kde);
  vSvit=barvaZeme.a;
  vSlunce=barva*slunce*(dopad+vec3(1.25,1.15,.45)*proti*.85);

  vec4 mvPosition=modelViewMatrix*vec4(p,1.);
  vViewPosition=-mvPosition.xyz;
  gl_Position=projectionMatrix*mvPosition;
  #include <logdepthbuf_vertex>
}`;

const kresba = `
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vViewPosition, vBarva, vSlunce;
varying vec4 vStin;
varying float vSvit;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
#endif
void main(){
  #include <logdepthbuf_fragment>
  float stin=vSvit;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if(vStin.w>.001) stin=mix(vSvit,texture(directionalShadowMap[0],vStin.xyz),vStin.w);
  #endif
  gl_FragColor=vec4(vBarva+vSlunce*stin,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// Snímek země shora: odrazivost a podíl přímého slunce, osvětlení oblohou a lampami
// a ležící sníh. Metr na bod, střed drží u hráče. Snímky jsou dva a střídají se: stébla
// čtou hotový z minula, na právě kreslený by karta musela čekat.
function fotografZeme(grafika, teren, material, svetla) {
  const cile = [0, 1].map(() => new T.WebGLRenderTarget(SNIMEK, SNIMEK, { count: 2, type: T.HalfFloatType, depthBuffer: false,
    generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
  const scena = new T.Scene(), r = SNIMEK / 2, kamera = new T.OrthographicCamera(-r, r, r, -r, 1, 12000);
  const sit = new T.Mesh(teren, material), nebe = new T.HemisphereLight(), slunce = new T.DirectionalLight();
  sit.frustumCulled = false;
  kamera.up.set(0, 0, -1);
  scena.add(sit, nebe, slunce, slunce.target);
  function srovnej(x, y, z) {
    kamera.position.set(x, 6000, z);
    kamera.lookAt(x, 0, z);
    for (const [tam, odtud] of [[nebe, svetla.okolni], [slunce, svetla.svetlo]]) {
      tam.color.copy(odtud.color);
      tam.intensity = odtud.intensity;
      tam.position.copy(odtud.position);
    }
    nebe.groundColor.copy(svetla.okolni.groundColor);
    nebe.position.set(0, 1, 0);
    slunce.target.position.copy(svetla.svetlo.target.position);
  }
  const sCilem = f => {
    const stary = grafika.getRenderTarget();
    grafika.setRenderTarget(cile[1]);
    try { return f(); } finally { grafika.setRenderTarget(stary); }
  };
  return {
    cile,
    // Vystřídá snímky a vrátí ten, který se naposledy dokreslil.
    vymen: () => cile.reverse()[0].textures,
    priprav: () => sCilem(() => grafika.compileAsync(scena, kamera)),
    vyfot(x, y, z) {
      srovnej(x, y, z);
      const { autoUpdate } = grafika.shadowMap, { autoReset } = grafika.info, sam = grafika.autoClear;
      grafika.shadowMap.autoUpdate = grafika.info.autoReset = false;
      grafika.autoClear = false;
      sCilem(() => grafika.render(scena, kamera));
      grafika.autoClear = sam;
      grafika.shadowMap.autoUpdate = autoUpdate;
      grafika.info.autoReset = autoReset;
    },
    zrus() { for (const c of cile) c.dispose(); material.dispose(); },
  };
}

export function travnik({ grafika, scena, data, teren, material, shora, svetla, vzduch, vitr, smerVetru, cas, sezona, uspora }) {
  const { size, step } = data, vyska = povrch(data), stred = (size - 1) / 2;
  const vysky = new Float32Array(size * size);
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++) vysky[k++] = vyska((i - stred) * step, (j - stred) * step);
  const texturaVysek = new T.DataTexture(vysky, size, size, T.RedFormat, T.FloatType);
  texturaVysek.needsUpdate = true;
  const pole = new Uint8Array(MAPA * MAPA * 4), mapa = new T.DataTexture(pole, MAPA, MAPA);
  mapa.wrapS = mapa.wrapT = T.RepeatWrapping;
  mapa.minFilter = mapa.magFilter = T.LinearFilter;
  const foto = fotografZeme(grafika, teren, material, svetla);
  const dily = new Map(), sloty = [null, null, null, null];
  const uniformy = {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    vysky: { value: texturaVysek }, mapa: { value: mapa }, zemBarva: { value: foto.cile[0].textures[0] }, zemSvetlo: { value: foto.cile[0].textures[1] },
    oko: { value: new T.Vector3() }, sun: vzduch.uniformy.sun, sezona, snimek: { value: new T.Vector4(0, 0, SNIMEK, 0) }, // střed, strana a zda už je vyfoceno
    hrac: { value: new T.Vector4(0, 0, .5, 0) }, posun: { value: new T.Vector2(...(data.oblast?.posun || [0, 0])) },
    smerVetru, cas, vitr, bodu: { value: 1000 }, dosah: { value: 100 }, hustota: { value: 1 },
    stredVysek: { value: stred }, krokVysek: { value: step }, tropy: { value: data.oblast?.pas === 'tropy' ? 1 : 0 },
  };
  const latka = new T.ShaderMaterial({ uniforms: uniformy, vertexShader: vrchol, fragmentShader: kresba, side: T.DoubleSide, lights: true });
  latka.onBeforeCompile = shader => sOparem(shader, vzduch.uniformy);
  latka.customProgramCacheKey = () => 'stebla';
  const skupina = new T.Group(), site = UROVNE.map(u => {
    const geo = new T.InstancedBufferGeometry(), nejvic = 640;
    const stebla = new T.BufferAttribute(poleStebel(u), 4);
    geo.setAttribute('steblo', stebla);
    // Polohu bodů počítá až karta, počet vrcholů proto jádro samo nepozná.
    geo.setDrawRange(0, stebla.count);
    const kde = new T.InstancedBufferAttribute(new Float32Array(nejvic * 2), 2);
    kde.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('pole', kde);
    geo.instanceCount = 0;
    const m = new T.Mesh(geo, latka);
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.raycast = () => {};
    m.visible = false;
    m.userData.druh = 'trava';
    skupina.add(m);
    return m;
  });
  scena.add(skupina);
  let pripraveno = false, zruseno = false, snimku = 0, fotoX = NaN, fotoZ = NaN, vymena = false;
  // Oba programy se přeloží na pozadí, tráva se objeví, až budou hotové.
  const hotovo = foto.priprav().then(() => { pripraveno = !zruseno; }, () => {});

  function obsad(oko) {
    let zmena = false;
    const kandidati = [null, null, null, null];
    for (const d of dily.values()) {
      const s = (d.x & 1) + 2 * (d.z & 1), r = Math.max(Math.abs((d.x + .5) * DIL - oko.x), Math.abs((d.z + .5) * DIL - oko.z));
      if (!kandidati[s] || r < kandidati[s].r) kandidati[s] = { d, r };
    }
    for (let s = 0; s < 4; s++) {
      const novy = kandidati[s]?.d || null;
      if (sloty[s] === novy) continue;
      sloty[s] = novy;
      zmena = true;
      const x0 = (s & 1) * DIL, z0 = (s >> 1) * DIL;
      for (let j = 0; j < DIL; j++) {
        const kam = 4 * (x0 + MAPA * (z0 + j));
        if (novy) pole.set(novy.mapa.subarray(4 * DIL * j, 4 * DIL * (j + 1)), kam);
        else pole.fill(0, kam, kam + 4 * DIL);
      }
    }
    if (zmena) mapa.needsUpdate = true;
  }
  const velikost = new T.Vector2(), pohled = new T.Matrix4(), jedna = new T.Vector3(1, 1, 1), zaber = new T.Frustum();
  const naBlok = DIL / BLOK;
  const vidi = poleVZaberu(zaber, vyska, (x, z) => {
    const a = Math.floor(x / DIL), b = Math.floor(z / DIL), d = sloty[(a & 1) + 2 * (b & 1)];
    return d.bloky[((x - a * DIL) / BLOK | 0) + naBlok * ((z - b * DIL) / BLOK | 0)];
  });
  function roste(x, z, s) {
    const a = Math.floor(x / DIL), b = Math.floor(z / DIL), d = sloty[(a & 1) + 2 * (b & 1)];
    if (!d || d.x !== a || d.z !== b) return false;
    const i = x - a * DIL, j = z - b * DIL;
    if (!d.bloky[(i / BLOK | 0) + naBlok * (j / BLOK | 0)]) return false;
    if (s > 2) return true;
    // Malé pole se kreslí, jen když v něm aspoň jeden metr zarostl.
    for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) if (d.mapa[4 * (i + p + DIL * (j + q)) + 2]) return true;
    return false;
  }
  return {
    hotovo, sloty, site, foto,
    // Barvu země pod sebou potřebují i kameny.
    zemPod: { zemBarva: uniformy.zemBarva, snimek: uniformy.snimek },
    pridej(id, x, z, trava) { if (trava) dily.set(id, { x, z, ...trava }); },
    odeber(id) { dily.delete(id); },
    krok(hrac, objektiv, uroven, nadZemi) {
      const dosah = dosahTravy(uroven, uspora), oko = objektiv.position, blizko = pripraveno && dosah > 0 && nadZemi < dosah + 10;
      skupina.visible = blizko && dily.size > 0;
      if (!blizko) return;
      if (vymena) {
        [uniformy.zemBarva.value, uniformy.zemSvetlo.value] = foto.vymen();
        uniformy.snimek.value.set(fotoX, fotoZ, SNIMEK, 1);
        vymena = false;
      }
      const x = Math.round(oko.x), z = Math.round(oko.z), platny = uniformy.snimek.value;
      if (!(Math.max(Math.abs(x - fotoX), Math.abs(z - fotoZ)) < 7) || !(snimku++ % 12)) {
        fotoX = x; fotoZ = z;
        shora.value.set(hrac.x, hrac.z);
        foto.vyfot(x, oko.y, z);
        vymena = true;
      }
      // Bez snímku, který hráče obklopuje, by stébla neměla barvu. Po skoku jinam na něj počkají.
      if (Math.max(Math.abs(x - platny.x), Math.abs(z - platny.y)) > SNIMEK / 4) platny.w = 0;
      if (!platny.w) skupina.visible = false;
      if (!skupina.visible) return;
      obsad(oko);
      uniformy.oko.value.copy(oko);
      uniformy.dosah.value = dosah;
      uniformy.hustota.value = uspora ? .5 : [.55, .8, 1][uroven];
      uniformy.hrac.value.set(hrac.x, hrac.z, hrac.ridi ? 1.25 : .42, hrac.y);
      uniformy.bodu.value = grafika.getDrawingBufferSize(velikost).y / (2 * Math.tan(objektiv.fov * Math.PI / 360) / objektiv.zoom);
      pohled.compose(oko, objektiv.quaternion, jedna).invert().premultiply(objektiv.projectionMatrix);
      zaber.setFromProjectionMatrix(pohled, objektiv.coordinateSystem, objektiv.reversedDepth);
      const pocty = UROVNE.map(() => 0);
      rozdelPole(oko, vyska(oko.x, oko.z), dosah, vidi, roste, (l, a, b) => {
        const kde = site[l].geometry.attributes.pole, n = pocty[l];
        if (n >= kde.count) return;
        kde.array[2 * n] = a; kde.array[2 * n + 1] = b;
        pocty[l]++;
      });
      site.forEach((m, l) => {
        const kde = m.geometry.attributes.pole;
        m.visible = pocty[l] > 0;
        m.geometry.instanceCount = pocty[l];
        if (!pocty[l]) return;
        kde.clearUpdateRanges();
        kde.addUpdateRange(0, pocty[l] * 2);
        kde.needsUpdate = true;
      });
    },
    zrus() {
      zruseno = true; pripraveno = false;
      for (const m of site) m.geometry.dispose();
      latka.dispose(); mapa.dispose(); texturaVysek.dispose(); foto.zrus();
      dily.clear();
      skupina.removeFromParent();
    },
  };
}
