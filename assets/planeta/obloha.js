// Barva vzduchu v daném směru, bez mraků. Sdílí ji obloha, odraz ve vodě
// i opar nad krajinou.
export const vzduchKod = `
vec3 vzduch(vec3 smer){
  float y=clamp(smer.y,0.,1.);
  float mu=dot(smer,sun);
  vec3 denni=mix(vec3(.026,.225,.584),vec3(.008,.074,.285),vyska);
  vec3 soumrak=mix(vec3(.066,.115,.346),vec3(.023,.055,.225),vyska);
  vec3 zenit=mix(vec3(.0011,.0024,.012),mix(denni,soumrak,teplo),den);
  float pritmi=mraky*mraky;
  zenit=mix(zenit,mix(vec3(.004,.008,.017),vec3(.155,.218,.31),den),pritmi);
  float mrholeni=clamp((mlha-.001)*120.,0.,.94);
  // Dlouhá dráha světla u obzoru, modrý zenit a rozptyl ve směru Slunce.
  float sireni=1.-exp(-y*(3.25+1.62*vyska));
  vec3 barva=mix(opar,zenit,pow(sireni,.76));
  vec3 modra=vec3(.004,.058,.176)*sin(min(1.,y*1.53)*3.14159);
  barva+=modra*den*(1.-teplo)*(1.-pritmi);
  float zare=1./max(.014,1.04-mu);
  vec3 zlata=mix(vec3(1.,.9,.75),vec3(1.,.32,.052),teplo);
  float soumrakova=teplo*(1.-pritmi);
  vec3 pas=mix(vec3(.51,.153,.146),vec3(1.,.426,.125),smoothstep(-.4,.87,mu));
  barva=mix(barva,pas,.55*soumrakova*exp(-abs(y-.084)*7.)*smoothstep(.0,.06,y));
  barva+=zlata*(.042*zare+.003*zare*zare)*max(den,teplo*.7)*(1.-pritmi);
  return mix(barva,opar,mrholeni);
}
`;

// Jediná opakovatelná šumová mapa pro kondenzaci v oblacích, vlnky i pěnu.
// MipMapy odstraní drobné změny jasu v dálce a na horizontu.
export const zaklad = `
uniform float cas, sirka, den, teplo, mraky, mlha, vitr, vyska;
uniform vec3 opar, sun, pocatek;
uniform float kapky;
uniform vec2 smerVetru, unos, polohaMraku;
uniform sampler2D poleSumu, hloubka;
uniform bool jezero;
// Led na jezerech a řekách, na moři, sníh na něm a uježděné silnice, viz snih.js.
uniform vec4 zamrz;

float hloubkaVody(vec2 p){
  return (texture2D(hloubka, p/sirka + .5).r * 255. - 128.) * .125;
}
// Jak volně se na hladině rozběhne vlna. V kanálu a v přístavu skoro vůbec, na širém moři naplno.
float rozbehVln(vec2 p){
  float o=smoothstep(.13,.4,texture2D(hloubka, p/sirka + .5).g);
  return jezero ? o : mix(o,1.,smoothstep(sirka*.5-70.,sirka*.5+128.,max(abs(p.x),abs(p.y))));
}
float sum(vec2 p) { return texture2D(poleSumu,(p+.5)/256.).r; }
${vzduchKod}`;

export const obloha = `
// Dvě vrstvy s různou rychlostí. Posun vzorku ke slunci odhaduje
// osvětlení okraje a stín horní části oblaku na jeho spodní straně.
const mat2 otoc=mat2(.8,.6,-.6,.8);
float hustota(vec2 p){
  float k=.51*sum(p);
  p=otoc*p*2.07; k+=.251*sum(p);
  p=otoc*p*2.05; k+=.134*sum(p);
  p=otoc*p*2.03; k+=.069*sum(p);
  p=otoc*p*2.09; k+=.036*sum(p);
  return k;
}
float hvezda(vec2 p){
  vec3 q=fract(vec3(floor(p).xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  float jas=fract((q.x+q.y)*q.z);
  return smoothstep(.986,1.,jas)*(1.-smoothstep(.01,.24,length(fract(p)-.5)));
}
vec3 vykresli(vec3 dir){
  vec3 rgb=vzduch(dir);
  float y=max(dir.y,0.), mu=dot(dir,sun);
  float jasno=(1.-mraky*mraky)*(1.-smoothstep(.0012,.0068,mlha));
  vec2 p=dir.xz/(y+.052);
  float s=length(normalize(sun+vec3(0.,.009*teplo,0.))-dir);
  float slunce=1.-smoothstep(.010,.012,s);
  float videt=smoothstep(-.009,.008,dir.y)*jasno;
  vec3 zar=mix(vec3(1.,.95,.86),vec3(1.,.49,.14),teplo);
  rgb+=zar*(vec3(1.,1.4,1.6)*slunce*3.+1.4*exp(-s*36.))*videt;
  if(den<.95 && y>.002){
    vec2 h=dir.xz/(1.+y)*415.;
    float jas=hvezda(h)*.73+hvezda(h*1.71+63.2)*.27;
    float m=length(dir+sun);
    float mesic=1.-smoothstep(.013,.014,m);
    rgb+=vec3(.70,.81,1.)*(1.-den)*jasno*smoothstep(.002,.075,y)*(jas*smoothstep(.04,.31,y)+
      .112*exp(-m*15.)+mesic*(.86+.25*sum(dir.xz*210.)));
  }
  if(y<=.001) return rgb;
  float zakal=smoothstep(.001,.12,y)*(1.-smoothstep(.0018,.008,mlha));
  vec2 q=p*vec2(1.95,2.26)+polohaMraku-unos*.017;
  float pruhy=hustota((otoc*q)*vec2(.81,3.6)+vec2(53.3-cas*.014,7.6));
  vec3 vysoke=mix(vec3(.01,.017,.041),vec3(.87,.916,.99),den);
  vysoke=mix(vysoke,vec3(1.,.462,.305),teplo*.85);
  rgb=mix(rgb,vysoke,smoothstep(.552,.81,pruhy)*.21*zakal);
  vec2 deformace=texture2D(poleSumu,q*.021+cas*.00024).gb-.5;
  q+=.101*deformace;
  float hmota=hustota(q);
  // Horní část kupovitého oblaku protne paprsek blíž k pozorovateli.
  float vrsek=hustota(q-p*vec2(.263,.336)+.051*deformace);
  float husty=max(hmota,vrsek-.044);
  // Slunečný režim mívá volné nebe a jemné vysoké pruhy. V oblačném
  // se drobné kupy spojují do větších celků.
  float prah=.682-.414*mraky;
  husty+=.112*(sum(q*.24)-.5);
  float kryti=smoothstep(prah-.034,prah+.1,husty);
  float osvit=hustota(q+.182*sun.xz+vec2(.041,.065));
  float prusvit=clamp(.67-(osvit-prah)*1.79+(husty-osvit)*1.87+(vrsek-hmota)*1.07,.0,1.);
  float rub=pow(max(0.,mu),8.)*(1.-kryti);
  vec3 stin=mix(vec3(.009,.014,.026),vec3(.32,.435,.584),den);
  stin=mix(stin,vec3(.178,.105,.15),teplo*.84);
  vec3 svetlo=mix(vec3(.029,.044,.086),vec3(1.11,1.093,1.068),den);
  svetlo=mix(svetlo,vec3(1.,.422,.183),teplo);
  vec3 mrak=mix(stin,svetlo,prusvit)+zar*rub*den*1.7;
  mrak*=1.-.52*mraky*mraky;
  rgb=mix(rgb,mrak,kryti*zakal);
  return rgb;
}`;
