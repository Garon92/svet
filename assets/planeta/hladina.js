import * as T from '../vendor/three-187/three.module.js';
import { barvaVody } from './letecky-kresba.js?v=433f4177';
import { bezUpravySvetel, stejneShadery } from './opar.js?v=433f4177';
import { barvaSnehu } from './snih.js?v=433f4177';
import { POMER, ROZSAH } from './vlnobiti.js?v=433f4177';

// Jemný krok v blízkosti oka, postupně se prodlužuje k horizontu.
export function hladina() {
  const geo = new T.PlaneGeometry(2, 2, 128, 128).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const vzdalenost = t => t * (21 + 295 * t ** 2 + 4220 * t ** 8);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, vzdalenost(p.getX(i)), 0, vzdalenost(p.getZ(i)));
  return geo;
}

// Sklon a výška vln. Dlaždice s polem vln leží přes sebe ve dvou velikostech a směrech, a tak
// se vzor neopakuje. Větší kus hladiny vítr čeří silněji a jiný slaběji. Vlny se při břehu
// zmenšují, na jezeře jsou kratší a nižší. Do kanálu se dlouhá vlna nedostane.
export const vlny = `
uniform sampler2D vlnobiti;
vec3 vlna(vec2 p,float h){
  float volno=rozbehVln(p), delka=jezero?.42:1., naraz=texture2D(vlnobiti,p.yx/2300.+cas*.0009).b;
  vec3 a=(texture2D(vlnobiti,(p/61./delka-vec2(cas*.071/sqrt(delka),0.))).rgb-.50196)*${(2 * ROZSAH).toFixed(1)};
  vec3 b=(texture2D(vlnobiti,(vec2(.766*p.x+.643*p.y,.766*p.y-.643*p.x)/22.7/delka-vec2(cas*.117/sqrt(delka),0.))).rgb-.50196)*${(2 * ROZSAH).toFixed(1)};
  a*=.3+.7*volno;
  float sila=(jezero?mix(.14,.4,volno):mix(.2,1.,volno))*(.44+.66*vitr)*(.3+1.4*naraz)*smoothstep(-.03,1.3,h)*(1.-(jezero?zamrz.x:zamrz.y));
  return sila*vec3(.069*a.xy+.069*vec2(.766*b.x-.643*b.y,.643*b.x+.766*b.y),
    ${(.069 * 61 * POMER).toFixed(4)}*delka*a.z+${(.069 * 22.7 * POMER).toFixed(4)}*delka*b.z);
}
// Příboj doráží zhruba po sedmi vteřinách, na každém kusu pláže v jinou chvíli. Vlna vyběhne
// na písek a zase steče. Dál od moře má volnost nulu, a tak se nikdy nerozlije do vnitrozemí.
float raz(vec2 p){ return cas*.88+9.*texture2D(vlnobiti,p/850.).b; }
float nabeh(vec2 p,float h,float volno){
  float vlnka=texture2D(vlnobiti,p/52.+.3).b-.502;
  return jezero ? 0. : volno*(.15*sin(raz(p)-.6)+.34*vlnka)*(1.-smoothstep(.3,2.4,h))*(1.-zamrz.y);
}`;

// Barvu hloubky, mělčiny i dna určí skutečný snímek místa, rybník proto není
// tyrkysový a nemá pěnu. Bez snímku zůstanou barvy odhadnuté podle hloubky.
// Scéna se posouvá s hráčem, snímek proto čteme v souřadnicích výřezu p.
export const voda = barvaVody+barvaSnehu+`
// Čerstvá pěna je souvislá, starší se trhá do krajky. Vlákna vedou tam, kde pole vln prochází nulou.
float pena(vec2 p,float kolik){
  float a=abs(texture2D(vlnobiti,p/5.3).b-.502), b=abs(texture2D(vlnobiti,p.yx/3.1+.37).b-.502);
  float bod=max(length(dFdx(p)),length(dFdy(p))), jemne=1.-smoothstep(.035,.22,bod), bubliny=1.-smoothstep(.012,.05,bod);
  float c=mix(.1,abs(texture2D(vlnobiti,p/1.17).b-.502),bubliny);
  float vlakno=1.-min(1.,7.*min(min(a,1.6*b),2.4*c+.02));
  return mix(.8*kolik,smoothstep(.9-1.25*kolik,1.2-1.25*kolik,vlakno)*smoothstep(.0,.1,kolik)*(.8+.2*smoothstep(.09,.0,c)),jemne);
}
uniform vec3 svitLedu;
// Led zarůstá od břehu, uprostřed zůstává volná voda nejdéle.
float pokryvLedu(vec2 p, float h, float sila){
  if(sila<=0.) return 0.;
  if(sila>=1.) return 1.;
  float n=.6*texture2D(poleSumu,p*.041/256.).g+.4*texture2D(poleSumu,(vec2(p.y,-p.x)*.17+9.)/256.).b;
  float prah=mix(1.1,.06,sila)-.5*smoothstep(0.,.3,sila)*exp(-.8*h);
  return smoothstep(prah-.03,prah+.03,n);
}
// Dlouhé praskliny běží několika směry, kříží se a po pár desítkách metrů končí.
float praskliny(vec2 p, vec2 zvlneni, float krok){
  float v=0.;
  for(int i=0;i<4;i++){
    float f=float(i), roztec=8.+7.3*f, uhel=.5+f*.83;
    vec2 s=vec2(cos(uhel),sin(uhel)), q=vec2(dot(p,s),dot(p,vec2(-s.y,s.x)))+zvlneni*vec2(2.,2.6+f);
    float rada=floor(q.y/roztec), h=fract(sin(rada*12.9898+f*78.233)*4375.85);
    float useky=q.x/(roztec*2.6)+h*9., usek=floor(useky), konec=useky-usek;
    float je=step(.42,fract(sin(usek*39.425+rada*7.31+f*3.7)*2437.31));
    float sirka=(.012+.05*h*h)*smoothstep(0.,.3,konec)*smoothstep(1.,.6,konec);
    float stred=abs(q.y-(rada+.25+.5*h)*roztec);
    v=max(v,je*min(1.,sirka/(.35*krok+.004))*(1.-smoothstep(sirka*.4,sirka+krok,stred)));
  }
  return v*(1.-smoothstep(.3,1.6,krok));
}
// Holý led je tmavý, průhledný a popraskaný, sníh na něm vítr místy sfouká.
vec3 barvaLedu(vec2 p, vec3 dir, vec3 nebe){
  float krok=max(length(dFdx(p)),length(dFdy(p)));
  float velke=texture2D(poleSumu,p*.047/256.).r, stredni=texture2D(poleSumu,(vec2(p.x-p.y,p.x+p.y)*.16+31.)/256.).b;
  float drobne=texture2D(poleSumu,p*1.7/256.).g;
  float navate=smoothstep(.66,.8,zamrz.z*.78+.42*velke+.3*stredni-.04*drobne);
  vec3 holy=mix(vec3(.05,.088,.1),vec3(.26,.33,.36),smoothstep(.3,.75,.6*velke+.4*stredni))*(.9+.2*drobne);
  holy+=praskliny(p,vec2(velke,stredni)-.5,krok)*vec3(.3,.34,.35);
  float sklon=pow(1.-clamp(-dir.y,0.,1.),5.);
  vec3 povrch=mix(holy,barvaSnehu(.25+.4*stredni+.25*drobne),navate)*svitLedu;
  return mix(povrch,nebe,(1.-navate)*(.05+.5*sklon));
}
uniform sampler2D zrcadlo;
uniform mat4 promitni;
uniform float zrcadlit;
uniform sampler2D siluety;
uniform float datumVysky, odrazBrehu;
// Řeky a kanály leží v různých výškách a společné zrcadlo pro ně nemáme.
// Protější domy a svahy najde odražený paprsek v poli výšek, kterým hra počítá
// stíny. Bez nich by se u obzoru zrcadlila jen světlá obloha a voda by zbělala.
vec3 odrazBezZrcadla(vec3 od, vec3 r, vec3 nebe){
  r=normalize(vec3(r.x,max(.012,r.y),r.z));
  float t=3., zed=0., strom=0.;
  for(int j=0;j<10;j++){
    vec3 q=od+r*t;
    vec3 b=texture2D(siluety,q.xz/1602.50+.5).rgb;
    float nad=dot(b.rg,vec2(8160.,31.875))+datumVysky-q.y;
    // Vlnky zdálky rozmažou hranu odrazu, ostrá by se rozpadla do teček.
    zed=max(zed,smoothstep(-.4-.11*t,1.2+.16*t,nad)*smoothstep(1.,3.,b.b*63.75));
    strom=max(strom,smoothstep(-.6-.05*t,.9+.05*t,nad));
    t=t*1.42+2.;
  }
  float slunecni=smoothstep(-.25,.55,-dot(normalize(r.xz+1.e-4),normalize(sun.xz+1.e-4)))*(1.-mraky*mraky);
  vec3 svit=mix(vec3(.05,.06,.1),vec3(1.),den);
  vec3 porost=vec3(.07,.078,.05)*svit, fasada=mix(vec3(.12,.108,.098),vec3(.27,.235,.19),slunecni)*svit;
  // Stromy ve výškovém poli nejsou. Nízko nad břehem je předpokládáme skoro vždy.
  vec3 obraz=mix(nebe,porost,.62*(1.-smoothstep(.03,.21,r.y)));
  return mix(mix(obraz,porost,strom*.8),fasada,zed);
}
vec3 vykresli(vec3 dir){
  vec3 svet=bod+pocatek;
  vec2 p=svet.xz;
  float d=distance(bod,cameraPosition);
  float h=max(.0,hloubkaVody(p));
  // Místní hladina řeky nebo jezera neplatí pro další údolí.
  // Pokračování vody za okrajem povolíme jen od mokrého břehu sítě.
  if(jezero && max(abs(bod.x),abs(bod.z))>sirka*.5 && h<=0.) discard;
  // Za čtvercem se textura opakuje posledním texelem. Ten může
  // ležet na pevnině, jeho barva se nesmí vytáhnout až k obzoru.
  if(!jezero)h=mix(h,15.,smoothstep(sirka*.5-70.,sirka*.5+128.,max(abs(p.x),abs(p.y))));
  float led=pokryvLedu(p,h,jezero?zamrz.x:zamrz.y);
  vec3 zmrzla=vec3(0.);
  if(led>0.) {
    zmrzla=barvaLedu(p,dir,vzduch(normalize(vec3(dir.x,abs(dir.y)+.02,dir.z))));
    if(led>=1.) return mix(zmrzla,vzduch(normalize(vec3(dir.x,max(0.,dir.y),dir.z))),podilOparu(cameraPosition,bod));
  }
  float melko=1.-smoothstep(.0,3.3,h);
  float dal=1.-smoothstep(70.,640.,d);
  float detail=1.-smoothstep(.7,4.6,max(length(dFdx(p)),length(dFdy(p))));
  vec2 proud=unos*.43;
  vec2 velke=texture2D(poleSumu,(p*vec2(.36,.88)-proud*.64)/256.).gb-.5;
  vec2 stredni=texture2D(poleSumu,(p*vec2(1.43,3.35)+proud)/256.).gb-.5;
  vec2 drobne=texture2D(poleSumu,(p*vec2(4.2,12.42)-proud*1.72)/256.).gb-.5;
  vec2 vrasky=velke*.19+stredni*.144+drobne*.094;
  vec3 vlneni=vlna(p,h)*detail;
  // Širé moře 1, jezero a voda sevřená břehy 0.
  float more=jezero?0.:rozbehVln(p);
  vec2 sklon=(vrasky*(.35+.91*vitr)*mix(.82,1.,more)+vlneni.xy)*(.24+.76*dal);
  // Dlouhé vlny nezmizí za hranicí detailu jemných vrásek.
  sklon+=more*vec2(.079,.148)*velke*(.68+vitr)*(1.-dal);
  // Větrné vlnky se skládají s kruhy dešťových kapek. V dálce
  // zůstane drobná textura bez blikajících hřbetů.
  if(d<48.){
    sklon+=smerVetru*.039*vitr*sin(dot(p,smerVetru)*16.-cas*7.+velke.y*3.);
    if(kapky>.02){
      vec2 bunka=floor(p*2.7), q=fract(p*2.7)-.5;
      float t=fract(cas*1.65+sum(bunka));
      float r=length(q);
      sklon+=kapky*(q/max(.003,r))*exp(-58.*abs(r-.43*t))*(1.-t)*.24;
    }
  }
  vec3 normal=normalize(vec3(-sklon.x,1.,-sklon.y));
  vec3 odraz=reflect(dir,normal);
  float cosinus=clamp(dot(-dir,normal),.0,1.);
  float ostrost=pow(1.-cosinus,5.);
  float fresnel=.026+.974*ostrost;
  // Rozptýlené světlo ve vodě přechází do barvy dna podle délky paprsku.
  vec3 dno=jezero?vec3(.217,.292,.134):vec3(.47,.608,.415);
  vec3 melcina=jezero?vec3(.072,.234,.171):vec3(.022,.432,.414);
  vec3 hlubina=jezero?vec3(.022,.094,.087):vec3(.004,.069,.154);
  vec4 foto=barvaVody(p,h);
  if(!jezero) foto.rgb=mix(foto.rgb,hlubinaMore,1.-smoothstep(.0145,.05,dot(foto.rgb,vec3(.2126,.7152,.0722))));
  // Nebe je proti osvětlené zemi jasnější než ve skutečnosti. Tyrkysovou
  // lagunu nebo růžové jezero by jeho odraz zbělil.
  float svetla=foto.a*smoothstep(.05,.22,dot(foto.rgb,vec3(.2126,.7152,.0722)));
  dno=mix(dno,foto.rgb*1.5+vec3(.006),foto.a);
  melcina=mix(melcina,foto.rgb*1.12,foto.a);
  hlubina=mix(hlubina,foto.rgb*.84,foto.a);
  float draha=h/max(.64,cosinus);
  vec3 barva=mix(hlubina,melcina,exp(-draha*(jezero?.61:.18)));
  // Posun vzorku dna podle lomu paprsku, písčiny v mělčinách
  // s jasnějšími soustředěnými pruhy světla pod vlnami.
  if(melko>.02 && d<135.){
    vec3 lom=refract(dir,normal,.751);
    vec2 pudorys=p+lom.xz*h/max(.23,-lom.y);
    float pisek=sum(pudorys*1.68);
    // Síť světla vzniká tam, kde se potkají dvě plynoucí pole. Pravidelná
    // vlna by na mělké řece vypadala jako dlažba.
    float prvniPole=texture2D(poleSumu,(pudorys*2.1+velke*3.+cas*vec2(.33,-.21))/256.).g;
    float druhePole=texture2D(poleSumu,(vec2(pudorys.x-pudorys.y,pudorys.x+pudorys.y)*1.37+stredni*2.-cas*vec2(.19,.29))/256.).b;
    float vrchol=1.-min(1.,abs(prvniPole-druhePole)*2.4);
    dno*=.76+.35*pisek+.46*pow(vrchol,5.)*den*(1.-mraky);
  }
  barva=mix(barva,dno,exp(-draha*1.77)*.71);
  // Pláž pokračuje pod vodu. Vlny z ní zvedají písek, a tak má mělčina jeho barvu.
  // Vzorek leží na souši kousek nad čarou, ke které tu voda sahá.
  vec2 kHlubine=vec2(hloubkaVody(p+vec2(24.,0.)),hloubkaVody(p+vec2(0.,24.)))-hloubkaVody(p);
  float spadDna=length(kHlubine);
  float melcinaPlaze=more*exp(-.6*max(h,0.))*(1.-smoothstep(3.,5.,h))*smoothstep(.13,.36,spadDna);
  if(melcinaPlaze>.004){
    vec4 souse=barvaBrehu(p-kHlubine/max(.05,spadDna)*(24.*max(h,0.)/max(.3,spadDna)+8.));
    // Tráva ani střecha u vody dno nepřebarví, vezme se z nich hlavně jas.
    souse.rgb=mix(vec3(dot(souse.rgb,vec3(.2126,.7152,.0722))),souse.rgb,.6);
    vec3 pisekDna=mix(vec3(.47,.38,.26),min(souse.rgb,vec3(.6)),souse.a);
    barva=mix(barva,pisekDna*mix(vec3(.74,.75,.67),vec3(.36,.66,.57),smoothstep(.2,2.5,h)),melcinaPlaze);
  }
  float trsy=sum(p*.076+velke*.67);
  barva*=.8+.28*trsy+.36*vlneni.z+.11*velke.x;
  vec3 svetlo=mix(vec3(.016,.039,.096),vec3(1.),den);
  svetlo*=mix(vec3(1.),vec3(1.,.68,.54),teplo)*(1.-mraky*.36);
  barva*=svetlo;
  vec3 nebe=vzduch(normalize(vec3(odraz.x,abs(odraz.y),odraz.z)));
  vec3 obraz=nebe;
  if(jezero && odrazBrehu>.5 && zrcadlit<.5 && d<900.)
    obraz=mix(odrazBezZrcadla(svet,vec3(odraz.x,abs(odraz.y),odraz.z),obraz),obraz,smoothstep(600.,900.,d));
  if(zrcadlit>.001){
    vec4 q=promitni*vec4(svet,1.);
    vec2 uv=q.xy/max(.01,q.w)*.5+.5;
    // Nakloněná vlna uhne odrazu o dvojnásobek svého sklonu, do stran jen při pohledu shora.
    // Na moři se tak mrak i břeh roztříští, klidné jezero je zrcadlí vcelku.
    uv+=mix(vec2(.068,.135),vec2(.07+.95*cosinus,.42),more)*sklon*(.53+.47*dal);
    vec2 okraj=min(uv,1.-uv);
    float vaha=smoothstep(.002,.066,min(okraj.x,okraj.y))*step(.01,q.w);
    // Drobné vlnky, které už nejsou vidět, obraz rozostří a hlavně svisle protáhnou.
    // Mrak by jinak na moři vypadal jako písečná mělčina. Klidné jezero zrcadlí ostře.
    float drsnost=smoothstep(.12,mix(1.5,.6,more),vitr)*mix(.8,1.,more), uroven=3.4*drsnost;
    vec2 rozmaz=vec2(0.,.012*more+.06*max(drsnost,.8*(1.-dal)));
    vec3 okoli=.28*textureLod(zrcadlo,uv,uroven).rgb+
      .22*(textureLod(zrcadlo,uv+rozmaz,uroven).rgb+textureLod(zrcadlo,uv-rozmaz,uroven).rgb)+
      .14*(textureLod(zrcadlo,uv+2.*rozmaz,uroven).rgb+textureLod(zrcadlo,uv-2.*rozmaz,uroven).rgb);
    obraz=mix(obraz,okoli,zrcadlit*vaha*mix(mix(.75,.3,more),1.,dal));
  }
  // Při pohledu shora vrací hladina jen dvě procenta světla. Modř oblohy je tu
  // zesílená, aby voda nezčernala. Mraky by s ní zesílily také a bílá
  // by na tmavé vodě vypadala jako hnědé skvrny.
  float odrazivost=.068+.74*fresnel;
  obraz=mix(nebe,obraz,min(1.,(.02+.98*ostrost)/odrazivost));
  vec3 rgb=mix(barva,obraz,clamp(odrazivost*(1.-.5*svetla),.0,.85));
  // Sluneční i měsíční stopa. Delší vlny rozšiřují odlesk ve směru větru.
  vec3 zdroj=sun.y>-.025?sun:-sun;
  vec3 pulka=normalize(zdroj-dir);
  float lesk=clamp(dot(normal,pulka),0.,1.);
  float bodovy=pow(lesk,1230.)*4.25+.38*pow(lesk,119.);
  float cisty=1.-mraky*mraky;
  vec3 svetelny=mix(vec3(.18,.27,.39),mix(vec3(1.,.932,.799),vec3(1.,.357,.118),teplo),den);
  float dlouhaStopa=pow(clamp(dot(normalize(dir.xz),normalize(zdroj.xz)),0.,1.),280.);
  rgb+=svetelny*cisty*(bodovy*(.52+.48*dal)+.078*pow(max(0.,dot(odraz,zdroj)),9.)+
    dlouhaStopa*teplo*smoothstep(.15,.83,stredni.x+.5)*.74*smoothstep(-.49,-.13,dir.y));
  // Pásy příboje vycházejí z izobat výškové sítě, nikoli ze vzdálenosti od kamery.
  // Laguna s rovným dnem je nemá, jinak by zbělala celá najednou.
  float prival=raz(p), vzor=h*4.05+prival+1.1*velke.y+.54*stredni.x;
  // Hřeben se láme do bílé, za ním na hladině zůstává síť pěny. Na jezeře se vlny nelámou.
  float hreben=jezero ? 0. : max(smoothstep(.7,.99,sin(vzor)+.27*drobne.x),.5*smoothstep(-.35,.95,sin(vzor-.95)))*melko*smoothstep(.13,.36,spadDna);
  float sloupec=h+nabeh(p,h,more)+.07*stredni.y;
  float breh=max(1.-smoothstep(.015,.075,sloupec),(.62+.2*sin(prival-.2))*(1.-smoothstep(.05,.5,sloupec)));
  // Příboj dorazí jen tam, kde se dno brzy svažuje do hloubky. V kanálu ani v mělkém rybníku ne.
  if(breh>.01) breh*=smoothstep(.7,1.5,max(max(hloubkaVody(p+vec2(90.,0.)),hloubkaVody(p-vec2(90.,0.))),
    max(hloubkaVody(p+vec2(0.,90.)),hloubkaVody(p-vec2(0.,90.)))));
  float bile=clamp(max(breh,hreben)*(.9+.4*stredni.y),.0,1.);
  float hrebinek=smoothstep(.57,.84,abs(sklon.x)+abs(sklon.y)+drobne.x*.48)*smoothstep(.72,1.81,vitr);
  rgb=mix(rgb,vec3(.87,.968,.965)*svetlo,clamp((pena(p+.9*velke,bile)+hrebinek)*(jezero?mix(.25,.04,foto.a):mix(.06,1.,more)),.0,1.));
  rgb=mix(rgb,zmrzla,led);
  // Opar je společný se zemí.
  return mix(rgb,vzduch(normalize(vec3(dir.x,max(0.,dir.y),dir.z))),podilOparu(cameraPosition,bod));
}`;

// Kamera zrcadlená podle vodní hladiny. Posunutá blízká rovina ořízne
// podvodní terén ještě před rasterizací. Stávající stíny se znovu nepočítají.
export function odrazy(voda, nebe, uniformy) {
  const zrcadlo = new T.PerspectiveCamera();
  const rovina = new T.Plane(), orez = new T.Vector4(), protilehly = new T.Vector4();
  const stred = new T.Vector3(), svisle = new T.Vector3(0, 1, 0);
  const posun = new T.Matrix4(), smer = new T.Vector3();
  let plocha, posledni = -1, bezi = false, minuly = 0, interval = .016;
  voda.onBeforeRender = (grafika, scena, kamera) => {
    if (bezi || !kamera.isPerspectiveCamera) return;
    const y = kamera.position.y;
    const ted = uniformy.cas.value;
    // Při nízké snímkové frekvenci postačí analytický odraz oblohy.
    // Úsporná varianta se o druhý průchod pokusí až po ustálení hry.
    const uspora = !grafika.shadowMap.enabled;
    if (ted > minuly) interval += .06 * (Math.min(.08, ted - minuly) - interval);
    minuly = ted;
    const { x: jezera, y: slana } = uniformy.zamrz.value;
    if ((uniformy.jezero.value ? jezera : slana) >= 1 || y > 235 || y < .1 || kamera.getWorldDirection(smer).y > .71) {
      uniformy.zrcadlit.value = 0;
      return;
    }
    if (interval > (uniformy.zrcadlit.value ? .033 : .022) || (uspora && ted < 1.2)) {
      uniformy.zrcadlit.value = Math.max(0, uniformy.zrcadlit.value - .14);
      return;
    }
    const w = Math.max(1, Math.round((uspora ? 240 : 384) * Math.min(1, kamera.aspect)));
    const h = Math.max(1, Math.round(w / kamera.aspect));
    if (!plocha) {
      plocha = stejneShadery(new T.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), grafika);
      uniformy.zrcadlo.value = plocha.texture;
    }
    const sila = 1 - T.MathUtils.smoothstep(y, 145, 235);
    if (ted - posledni < (uspora ? .19 : .082) && uniformy.zrcadlit.value && plocha.width === w && plocha.height === h) {
      uniformy.zrcadlit.value = Math.min(sila, uniformy.zrcadlit.value + .047);
      return;
    }
    posledni = ted;
    plocha.setSize(w, h);
    zrcadlo.position.copy(kamera.position);
    zrcadlo.position.y = -y;
    smer.y = -smer.y;
    zrcadlo.up.set(0, 1, 0).applyQuaternion(kamera.quaternion);
    zrcadlo.up.y *= -1;
    zrcadlo.lookAt(stred.copy(zrcadlo.position).add(smer));
    zrcadlo.updateMatrixWorld();
    // Příznak musí souhlasit s maticí, three.js by ji jinak přepočítal bez ořezu.
    const obracene = zrcadlo._reversedDepth = kamera.reversedDepth;
    zrcadlo.projectionMatrix.copy(kamera.projectionMatrix);
    rovina.set(svisle, -.025).applyMatrix4(zrcadlo.matrixWorldInverse);
    orez.set(rovina.normal.x, rovina.normal.y, rovina.normal.z, rovina.constant);
    const m = zrcadlo.projectionMatrix.elements;
    protilehly.set((Math.sign(orez.x) + m[8]) / m[0], (Math.sign(orez.y) + m[9]) / m[5], -1, ((obracene ? 0 : 1) + m[10]) / m[14]);
    // Blízká rovina má v běžné hloubce -1, v obrácené +1 a vzdálená nulu.
    orez.multiplyScalar((obracene ? -1 : 2) / orez.dot(protilehly));
    m[2] = orez.x; m[6] = orez.y; m[10] = orez.z + (obracene ? -1 : 1); m[14] = orez.w;
    const p = uniformy.pocatek.value;
    uniformy.promitni.value.multiplyMatrices(zrcadlo.projectionMatrix, zrcadlo.matrixWorldInverse)
      .multiply(posun.makeTranslation(-p.x, 0, -p.z));
    const cil = grafika.getRenderTarget(), stiny = grafika.shadowMap.autoUpdate, statistika = grafika.info.autoReset;
    try {
      bezi = true;
      voda.visible = false;
      nebe.position.y *= -1;
      grafika.shadowMap.autoUpdate = grafika.info.autoReset = false;
      grafika.setRenderTarget(plocha);
      bezUpravySvetel(grafika, () => grafika.render(scena, zrcadlo));
      uniformy.zrcadlit.value = Math.min(sila, uniformy.zrcadlit.value + .047);
    } finally {
      grafika.setRenderTarget(cil);
      grafika.shadowMap.autoUpdate = stiny;
      grafika.info.autoReset = statistika;
      nebe.position.y *= -1;
      nebe.updateMatrixWorld();
      voda.visible = true;
      bezi = false;
    }
  };
  return () => plocha?.dispose();
}
