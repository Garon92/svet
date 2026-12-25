import { stinKod } from './stin-kod.js?v=12371438';

// Výšky v lokálních souřadnicích, 2,5 m na vzorek. Zastiňují ulici rozptýleným světlem
// a kreslí odrazy, stíny od slunce počítá z podrobnější mapy dlouhe-stiny.js.
// Rozsah ±1280 m pokrývá celou krajinu, ulice proto při přeletu do dalšího světa neztmavnou skokem.
export const N = 1025;
export const KROK = 2.5;
export function obrysOkoli(teren, strecha, lampy=[], reflektory=[]) {
  const zaklad=Math.floor(teren(0,0))-4096, body=new Uint8Array(N*N*4);
  for(let j=0;j<N;j++) for(let i=0;i<N;i++) {
    const x=(i-(N-1)/2)*KROK,z=(j-(N-1)/2)*KROK;
    const h=teren(x,z), strop=Math.max(h,strecha(x,z,h));
    const a=4*(i+j*N),v=Math.max(0,Math.min(65535,Math.round((strop-zaklad)*8)));
    body[a]=v>>8;
    body[a+1]=v&255;
    body[a+2]=Math.min(255,Math.round(4*(strop-h)));
  }
  // Volný čtvrtý kanál zachovává kužely světla bez samostatného
  // kreslení průsvitné plochy nebo světelného zdroje pro každý stožár.
  for(const [x,z,,,,dx=0,dz=0] of lampy){
    const u=(x+dx)/KROK+(N-1)/2,v=(z+dz)/KROK+(N-1)/2;
    for(let j=Math.max(0,Math.ceil(v-5));j<=Math.min(N-1,v+5);j++){
      for(let i=Math.max(0,Math.ceil(u-5));i<=Math.min(N-1,u+5);i++){
        const a=4*(i+j*N)+3;
        const r2=((i-u)**2+(j-v)**2)*KROK*KROK;
        const jas=255*Math.max(0,1-r2/138)**2/(1+r2/25);
        body[a]=Math.min(255,body[a]+Math.round(jas));
      }
    }
  }
  // Reflektor z vysokého stožáru osvítí plochu daleko kolem sebe.
  for(const [x,z,dosah,sila] of reflektory){
    const u=x/KROK+(N-1)/2,v=z/KROK+(N-1)/2,R=dosah/KROK;
    for(let j=Math.max(0,Math.ceil(v-R));j<=Math.min(N-1,v+R);j++) for(let i=Math.max(0,Math.ceil(u-R));i<=Math.min(N-1,u+R);i++){
      const a=4*(i+j*N)+3;
      body[a]=Math.min(255,body[a]+Math.round(sila*Math.max(0,1-((i-u)**2+(j-v)**2)/(R*R))**1.5));
    }
  }
  return {body,zaklad};
}

// Rozptýlené světlo, stín u paty budov a odrazy počítáme ze stejného
// výškového pole. Textura se interpoluje v obou bajtech zároveň.
export const prameny = `
uniform sampler2D siluety;
uniform float datumVysky, casPovrchu, zakryti, detailSvetla;
uniform vec3 slunce, oparOblohy, sezona;
uniform vec4 svetlomety, osaVozu;
vec2 obrys(vec2 p){
  vec3 b=texture2D(siluety,p/${(N*KROK).toFixed(2)}+.5).rgb;
  return vec2(dot(b.rg,vec2(8160.,31.875))+datumVysky,b.b*63.75);
}
float odcloneni(vec3 p,vec2 dx){
  vec2 h=obrys(p.xz+dx);
  return smoothstep(.5,8.,h.x-p.y) * smoothstep(0.,2.8,h.y);
}
${stinKod}
// Blízko hráče rozhoduje přesná stínová mapa, dál dlouhý stín. Mezi nimi přechází getShadow.
bool blizkyStin=false;
vec3 okoliSkla(vec3 p,vec3 n,vec3 odraz){
  vec3 nebe=mix(oparOblohy,vec3(.078,.262,.63)*(1.-noc),smoothstep(.0,.56,odraz.y)*(1.-zakryti));
  vec3 obraz=mix(vec3(.12,.105,.094)*(1.-noc*.86),nebe,smoothstep(-.085,.025,odraz.y));
  // Silueta proti sobě stojících domů ve skle i na mokrém asfaltu.
  if(detailSvetla>.5 && odraz.y>-.36 && odraz.y<.85){
    float t=4., dum=0.;
    for(int j=0;j<6;j++){
      vec3 q=p+n*1.6+t*odraz;
      vec2 h=obrys(q.xz);
      float vyska=h.x-q.y;
      float stit=smoothstep(.6,2.5,vyska)*smoothstep(.0,4.,h.y);
      dum=max(dum,stit*(1.-smoothstep(42.,86.,t)));
      t=t*1.63+1.1;
    }
    obraz=mix(obraz,vec3(.092,.082,.073)*(1.-noc*.82),dum*.89);
  }
  return obraz;
}`;

// Stín se musí znát dřív než světla, aby se s ním stínová mapa kolem hráče mohla prolnout.
export const predSvetly = `
vec3 ven=normal*mat3(viewMatrix);
float temno=0.;
if(dal<900.) temno=dlouhyStin(misto,nonPerturbedNormal*mat3(viewMatrix),0.)*(1.-smoothstep(500.,900.,dal));
dalekeSvetlo=1.-mix(.97,.85,noc)*temno;
`;
export const osvetli = `
vec3 zrak=normalize(vViewPosition)*mat3(viewMatrix);
float vzdalenostStinu=max(abs(misto.x),abs(misto.z));
float vDosahu=(1.-smoothstep(1170.,1270.,vzdalenostStinu))*(1.-smoothstep(222.,532.,dal));
float zaclona=0.;
if(vDosahu>.01){
  vec3 zaklad=misto+ven*1.3;
  float blizke=odcloneni(zaklad,vec2(3.1,0.))+odcloneni(zaklad,vec2(-3.1,0.))+
                odcloneni(zaklad,vec2(0.,3.1))+odcloneni(zaklad,vec2(0.,-3.1));
  zaclona=clamp(.119*blizke*vDosahu,.0,.39);
}
reflectedLight.directDiffuse*=(blizkyStin ? 1. : dalekeSvetlo)*primeSvetlo;
// Do stinné ulice svítí obloha a sluncem ozářená protější strana. Oko se jí přizpůsobí.
reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.14,1.2,1.32),temno);
reflectedLight.indirectDiffuse*=(1.-zaclona)*rozptylene;
// Světlo odražené od chodníku, teplejší na svislých plochách.
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.074,.05,.028)*
   (1.-abs(ven.y))*(1.-noc)*(1.-temno*.2);
if(noc>.03 && vDosahu>.01 && ven.y>-.6) {
  vec4 vzorek=texture2D(siluety,misto.xz/1602.50+.5);
  float zem=dot(vzorek.rg,vec2(8160.,31.875))+datumVysky-vzorek.b*63.75;
  // Drobný reliéf nakloní svislou plochu i trochu dolů. Ostrá mez by z něj udělala pruhy.
  float osvit=vzorek.a*noc*vDosahu*(1.-smoothstep(3.,7.,misto.y-zem))*smoothstep(-.6,-.15,ven.y);
  vec3 teplo=vec3(1.,.624,.288)*osvit;
  reflectedLight.indirectDiffuse+=teplo*diffuseColor.rgb*(.54+.77*max(0.,ven.y));
  // Na mokré vozovce se odlesk protáhne ve směru pohledu.
  if(osvit>.002 && mapaLesku>.009 && ven.y>.6){
    vec2 bod=misto.xz-3.5*zrak.xz;
    float pruh=texture2D(siluety,bod/1602.50+.5).a;
    totalEmissiveRadiance+=teplo*mapaLesku*(.28+1.6*pruh*pruh);
  }
}
// Obě světla na přídi sledují podélný sklon. Osvětlí i dlažbu a
// fasádu před autem. V prostoru za vozem zůstává jen tlumené červené světlo.
if(svetlomety.w>0. && noc>.03 && dal<65.) {
  vec3 od=misto-svetlomety.xyz;
  float vpred=dot(od.xz,osaVozu.xy);
  float napric=abs(dot(od.xz,vec2(-osaVozu.y,osaVozu.x)));
  float d=vpred-svetlomety.w;
  float h=od.y-vpred*osaVozu.z;
  if(d>0. && d<46.) {
    vec2 bod=vec2((napric-.64)/(.58+d*.265),(h+.038*d)/(.4+d*.104));
    float svit=(1.-smoothstep(.15,1.35,dot(bod,bod)))*(1.-smoothstep(8.,46.,d));
    float dopad=clamp(.65-dot(ven.xz,osaVozu.xy)*.54+.32*ven.y,0.,1.);
    reflectedLight.indirectDiffuse+=vec3(1.,.924,.73)*diffuseColor.rgb*(1.9*noc*svit*dopad);
  } else if(vpred < -svetlomety.w) {
    vec3 u=vec3(napric-.74,h,(vpred+svetlomety.w)*.55);
    reflectedLight.indirectDiffuse+=vec3(.76,.029,.007)*diffuseColor.rgb*noc*
      (.16+osaVozu.w)*(1.-smoothstep(.32,3.54,dot(u,u)));
  }
}
if(mapaLesku>.006 && dal<205.){
  float blizko=1.-smoothstep(75.,205.,dal);
  vec3 r=reflect(-zrak,ven);
  float fresnel=.073+.83*pow(1.-clamp(dot(ven,zrak),.0,1.),4.);
  vec3 obraz=okoliSkla(misto,ven,r);
  float zablesk=pow(max(0.,dot(r,slunce)),mix(18.,226.,mapaLesku));
  float sklo=clamp(mapaLesku*blizko,.0,1.);
  reflectedLight.directDiffuse*=1.-fresnel*sklo*.81;
  reflectedLight.indirectDiffuse*=1.-fresnel*sklo*.81;
  totalEmissiveRadiance+=sklo*(obraz*fresnel*(1.-zaclona)+
    vec3(1.,.823,.62)*(1.-temno)*(1.-zakryti)*(1.-noc)*zablesk*.84);
}
`;
