import { taskaZeSnimku } from './krytina.js?v=ee586d93';
import { SVETLA } from './letecky-mapa.js?v=ee586d93';

// Ladění snímku podle družice a barvy zdejších ulic (kotvaUlic v letecky-mapa.js). Nádech
// ve světlech slábne, bílá střecha zůstane bílá.
const nadech = `uniform vec3 ladeniSnimku, kotvaSnimku;
vec3 bezNadechu(vec3 c){ c*=ladeniSnimku; return c*mix(kotvaSnimku,vec3(1.),min(${SVETLA.toFixed(2)}*c,1.)); }
// Lesy, keře a louky vycházejí na snímcích tyrkysové nebo sytě zelené, protože modrou přidá opar
// a zelenou úprava vydavatele. Listí ale odráží modré vždy míň než červené a červené skoro tolik
// co zelené (změřeno na fotkách ulic). Asfalt, bazény a vodu poznáme podle modré a necháme je být.
vec3 bezTyrkysu(vec3 c){
  float g=max(.002,c.g), r=c.r/g, b=c.b/g;
  float w=(1.-smoothstep(.88,1.,r))*(1.-smoothstep(.84,1.02,b));
  vec3 list=vec3(max(r,mix(r,.78,.75)),1.,0.);
  list.b=min(b,.82*list.r);
  return mix(c,list*dot(c,vec3(.2126,.7152,.0722))/dot(list,vec3(.2126,.7152,.0722)),w);
}
`;
// Shader skutečných snímků. Souřadnice jsou metry od středu výřezu, stejné
// jako u půdorysů. Barva je v lineárním prostoru a před osvětlením.
export const snimky = `
uniform sampler2D snimekVyrezu, snimekOkoli, snimekDetailu, platnostVyrezu, platnostOkoli, platnostDetailu;
uniform vec4 mistoVyrezu, mistoOkoli, mistoDetailu, oknoVyrezu, oknoOkoli, oknoDetailu;
uniform float silaSnimku, jasMista;
uniform sampler2D cistaZem;
uniform vec4 mistoCiste, hotoveDily[25];
${nadech}struct Snimek { vec3 ostre, tlumene; float vaha, bod; };
// Mozaika má n × n dlaždic po 256 bodech. Průhledná místa jsou nulová
// ve všech kanálech, podíl barvy a krytí proto vrátí barvu bez tmavého lemu.
// Derivace počítáme předem, odběr pak smí stát i ve větvi podle vzdálenosti.
// Úrovně se čtou od nejjemnější. Kde už místo kryje celá, hrubší se vynechá.
void ctiMozaiku(inout Snimek s, sampler2D obraz, sampler2D platnost, float n, vec4 m, vec4 okno, vec2 b, vec2 bx, vec2 by, float okraj, float rozmaz){
  if(s.vaha>.996) return;
  vec2 t=m.xy+b*m.z+vec2(0.,b.y*b.y*m.w), k=min(t-okno.xy,okno.zw-t);
  float kraj=min(k.x,k.y);
  if(kraj<=0.) return;
  // Sílu sousední dlaždice bereme jen uvnitř okna, za ním už leží jiné místo.
  vec2 stred=clamp(t,okno.xy+.5,okno.zw-.5)/n;
  vec2 p=textureLod(platnost,stred,0.).rg;
  float v=smoothstep(0.,okraj,kraj)*smoothstep(.75,1.,p.r);
  if(v<.004) return;
  vec2 dx=bx*m.z, dy=by*m.z;
  vec4 o=textureGrad(obraz,t/n,dx/n,dy/n);
  v*=smoothstep(.5,.97,o.a)*(1.-s.vaha);
  s.ostre+=o.rgb/max(o.a,.02)*v;
  if(rozmaz>0.){
    float stupen=max(.5*log2(max(max(dot(dx,dx),dot(dy,dy))*65536.,1.e-8)),log2(max(1.,256.*rozmaz*m.z)));
    vec4 r=textureLod(obraz,t/n,stupen);
    s.tlumene+=r.rgb/max(r.a,.02)*v;
  }
  s.vaha+=v;
  // Dlaždice zvětšená z hrubší úrovně má body úměrně větší.
  s.bod+=v*(1.+3.*p.g)/(256.*m.z);
}
${taskaZeSnimku}
// Součet vážených barev na skutečnou barvu, bez příměsi černé na okraji.
void srovnej(inout Snimek s){ if(s.vaha>.001) { s.ostre/=s.vaha; s.tlumene/=s.vaha; s.bod/=s.vaha; } }
// Zblízka by byl hrubý snímek rozmazaný. Vystřídá kresbu až z větší dálky.
float odstup(Snimek s){ return 1.+2.6*smoothstep(.9,2.6,s.bod); }
const vec3 jasnost=vec3(.2126,.7152,.0722);
// Stín ze dne focení je tmavý a modrý od oblohy. Hra ho osvětlí modrou oblohou
// ještě jednou, severní svah by zčernal. Osvětlená místa zůstanou podle snímku.
vec3 zeStinu(vec3 c){
  float stin=exp(-dot(c,jasnost)/.03);
  return vec3(.0305,.028,.0245)*stin-vec3(0.,0.,.85*max(0.,c.b-max(c.r,c.g)))*min(1.,2.2*stin);
}
// Dokud domy v dílu krajiny nestojí, zůstává na jejich místě snímek i se střechami a stíny.
float stojiDomy(vec2 b){
  ivec2 d=ivec2(floor(b/256.))+5;
  if(min(d.x,d.y)<0 || max(d.x,d.y)>9) return 0.;
  int i=d.x*10+d.y;
  return hotoveDily[i>>2][i&3];
}
// Zem bez stínů, střech a zdí ze dne focení (cista-zem.js). Krytí říká, kolik světla mělo místo
// na snímku: stín se podle něj zesvětlí i s ostrou kresbou, pod střechou platí jen doplněná barva.
// Průměr okolí se bere z čisté země celý, z velké dálky i ostrý snímek.
// V druhé polovině textury je zem pod korunami.
const vec2 PULKA=vec2(1.,.5);
void vycisti(inout Snimek s, vec2 b, vec2 bx, vec2 by, float rozmaz){
  if(mistoCiste.z<=0. || s.vaha<.004) return;
  vec2 t=(b+mistoCiste.xy)*mistoCiste.z+.5, k=.5-abs(t-.5);
  float kraj=smoothstep(0.,.05,min(k.x,k.y))*stojiDomy(b);
  if(kraj<.004) return;
  vec4 c=textureGrad(cistaZem,t*PULKA,bx*mistoCiste.z*PULKA,by*mistoCiste.z*PULKA);
  kraj*=1.-smoothstep(.975,.99,c.a);
  float svetla=dot(s.ostre,jasnost)/max(.0005,dot(c.rgb,jasnost));
  float stin=(1.-smoothstep(.75,.92,c.a))*(1.-smoothstep(.6,.85,svetla));
  float nahrad=max(1.-smoothstep(.04,.14,c.a),smoothstep(.5,1.2,max(length(bx),length(by))/mistoCiste.w));
  s.ostre=mix(s.ostre,c.rgb*mix(pow(clamp(svetla/max(.02,c.a),.45,1.35),.8),1.,nahrad),kraj*max(stin,nahrad));
  if(rozmaz>0.) s.tlumene=mix(s.tlumene,textureLod(cistaZem,t*PULKA,log2(max(1.,rozmaz/mistoCiste.w))).rgb,kraj);
}
// Pod stromy ukazuje snímek koruny. Kdo stojí pod nimi, vidí zem, z výšky zůstane snímek.
// Volající řekne, jak blízko je, zpátky dostane, kolik místa zem pod korunami zabrala. Mezerami
// mezi prostorovými stromy je shora vidět stinné dno lesa, ne koruny rozmazané po zemi.
float podStromy=0., mezeryShora=0.;
void odkryjZem(inout Snimek s, vec2 b){
  float w=podStromy, m=mezeryShora;
  podStromy=mezeryShora=0.;
  if(w+m<.004 || mistoCiste.z<=0. || s.vaha<.004) return;
  vec2 t=(b+mistoCiste.xy)*mistoCiste.z+.5, k=.5-abs(t-.5);
  float kraj=smoothstep(0.,.05,min(k.x,k.y));
  if(kraj<.004) return;
  vec4 c=textureLod(cistaZem,t*PULKA+vec2(0.,.5),0.);
#ifdef SHORA
  // Tráva a podrost rostou z půdy, ale samy jsou zelené.
  c.rgb=mix(c.rgb,vec3(.62,1.12,.42)*dot(c.rgb,jasnost),.6);
#endif
  c.rgb*=jasMista;
  podStromy=w*kraj*c.a;
  m*=kraj*c.a;
  s.ostre=mix(s.ostre,c.rgb*.62,m); s.tlumene=mix(s.tlumene,c.rgb*.62,m);
  s.ostre=mix(s.ostre,c.rgb,podStromy); s.tlumene=mix(s.tlumene,c.rgb,podStromy);
}
// Tlumená barva je průměr plošky o straně rozmaz v metrech, nula ji vynechá. Na zemi se snímek
// čistí, střecha si ho bere, jak je.
Snimek snimekMista(vec2 b, vec2 bx, vec2 by, float zblizka, float hruba, bool zem){
  Snimek s=Snimek(vec3(0.),vec3(0.),0.,0.);
  // Většina světa žádný volný letecký snímek nemá.
  if(silaSnimku<.004) return s;
  ctiMozaiku(s,snimekDetailu,platnostDetailu,6.,mistoDetailu,oknoDetailu,b,bx,by,.42,zblizka);
  ctiMozaiku(s,snimekOkoli,platnostOkoli,6.,mistoOkoli,oknoOkoli,b,bx,by,.36,zblizka);
  ctiMozaiku(s,snimekVyrezu,platnostVyrezu,8.,mistoVyrezu,oknoVyrezu,b,bx,by,.3,hruba);
  srovnej(s);
  if(zem) vycisti(s,b,bx,by,hruba);
  s.ostre=bezNadechu(s.ostre)*jasMista; s.tlumene=bezNadechu(s.tlumene)*jasMista;
  // Půda má svou barvu, ladění snímku se jí netýká.
  if(zem) odkryjZem(s,b);
  s.ostre+=zeStinu(s.ostre); s.tlumene+=zeStinu(s.tlumene);
  s.vaha*=silaSnimku;
  return s;
}
`;

// Družice. Hodnoty jsou odrazivost, ne barvy obrazovky. Převod vychází ze
// srovnání s Ortofotem ČR na šesti místech, sníh a led snímek neukáže celý.
export const druzice = `
uniform sampler2D snimekVnitrni, snimekVnejsi;
uniform vec4 mistoVnitrni, mistoVnejsi;
uniform vec2 silaDruzice;
const vec3 hlubinaMore=vec3(.014,.036,.068);
vec3 odrazivost(vec4 c){
  vec3 v=c.rgb/max(.02,c.a);
  return mix(v*vec3(.514,.523,.58),vec3(.8,.84,.9),smoothstep(.84,1.,min(v.r,min(v.g,v.b))));
}
vec2 naObraze(vec4 m, vec2 b){ return m.xy+b*m.z+vec2(0.,b.y*b.y*m.w); }
// Krytí 84 % má bod, který mapa pokryvu označuje jako vodu.
float platny(float kryti){ return smoothstep(.45,.8,kryti); }
float vodaMapy(float kryti){ return (1.-smoothstep(.88,.97,kryti))*smoothstep(.7,.8,kryti); }
`;
// Srovnání leteckých snímků s krajem. Potřebuje předchozí dvě části. Oprava hnědé země
// čte snímek třikrát navíc, do kreslení se proto dostane jen v suchých krajích (SUCHY_KRAJ).
const srovnani = `
#ifndef SUCHY_KRAJ
Snimek doKraje(Snimek s, vec2 b, float zem, float pole){
  if(zem>.5 && s.vaha>.004){ s.ostre=bezTyrkysu(s.ostre); s.tlumene=bezTyrkysu(s.tlumene); }
  return s;
}
#else
uniform float suchaZem;
// Stinná strana duny dostává jen světlo oblohy, ve kterém chybí hlavně červená. Na
// snímku proto zezelená, ačkoli je to pořád tentýž písek. V kraji s teplou holou zemí
// si tmavá plocha vezme odstín okolí a jas jí zůstane. Zelené keře se nemění.
float stinPisku(vec3 plocha, vec3 okoli){
  float tmava=dot(plocha,jasnost)/max(.004,dot(okoli,jasnost));
  return .92*smoothstep(1.08,1.42,okoli.r/max(.004,okoli.g))*(1.-smoothstep(.56,1.04,tmava))*smoothstep(.66,.94,plocha.r/max(.002,plocha.g));
}
// V suchých krajích mívají letecké snímky tmavá místa do tyrkysova: štěrk, stín, skálu
// i betonovou střechu. Družice tam vidí hnědou zem. Vrátí, kolikrát zesílit červenou
// v celé ploše, nejmenší podíl červené a zelené v jednom bodě a sílu úpravy.
vec3 hnedaZem(vec2 b, vec3 plocha, float cil){
  if(suchaZem*silaDruzice.x<.01) return vec3(1.,0.,0.);
  vec4 z=textureLod(snimekVnitrni,naObraze(mistoVnitrni,b),1.);
  // Světlá skála má na družici červenou na doraz, její podíl je proto spodní odhad.
  // Sůl a bílý písek poznáme podle modré.
  float r=max(.98*z.r/max(.01,z.g),1.24*smoothstep(.55,.8,z.g)*(1.-smoothstep(.86,.97,z.b/max(.01,z.g))));
  return vec3(1.+clamp(cil*min(r,1.75)/max(.3,plocha.r/max(.002,plocha.g))-1.,0.,1.2),.94*min(r,1.26),
    .92*suchaZem*smoothstep(1.03,1.17,r)*smoothstep(.45,.8,z.a));
}
vec3 hnedsi(vec3 c, vec3 h){
  vec3 n=vec3(mix(c.r,max(c.r*h.x,h.y*c.g),h.z),c.gb);
  return n*dot(c,jasnost)/max(.0001,dot(n,jasnost));
}
vec3 vOdstinu(vec3 c, vec3 okoli, float w){ return mix(c,okoli*dot(c,jasnost)/max(.004,dot(okoli,jasnost)),w); }
// Srovná letecký snímek s krajem. Na zemi upraví i keře a stíny, pole nechá zelená.
Snimek doKraje(Snimek s, vec2 b, float zem, float pole){
  if(s.vaha<.004) return s;
  vec2 t=mistoVyrezu.xy+b*mistoVyrezu.z+vec2(0.,b.y*b.y*mistoVyrezu.w);
  float bodu=log2(256.*mistoVyrezu.z);
  vec4 plocha=textureLod(snimekVyrezu,t/8.,max(0.,bodu+3.6));
  if(plocha.a<.3) return s;
  vec3 barva=bezNadechu(plocha.rgb/plocha.a);
  vec3 h=hnedaZem(b,barva,mix(.84,.97,zem));
  h.z*=1.-pole;
  if(zem>.5){
    vec4 kolem=textureLod(snimekVyrezu,t/8.,max(0.,bodu+6.9));
    vec3 okoli=bezNadechu(kolem.rgb/max(.02,kolem.a));
    float w=stinPisku(barva,okoli)*smoothstep(.2,.4,kolem.a);
    s.ostre=vOdstinu(hnedsi(bezTyrkysu(s.ostre),h),okoli,w);
    s.tlumene=vOdstinu(hnedsi(bezTyrkysu(s.tlumene),h),okoli,w);
  }else{ s.ostre=hnedsi(s.ostre,h); s.tlumene=hnedsi(s.tlumene,h); }
  return s;
}
#endif
`;
const cteniDruzice = `
// Podíl vody v posledním přečteném bodu.
float vodni=0.;
vec4 druziceMista(sampler2D obraz, vec4 m, float sila, vec2 b){
  vec2 u=naObraze(m,b), k=min(u,1.-u);
  float v=sila*smoothstep(0.,.07,min(k.x,k.y));
  vodni=0.;
  if(v<.004) return vec4(0.);
  vec4 c=textureGrad(obraz,u,dFdx(b)*m.z,dFdy(b)*m.z);
  vodni=vodaMapy(c.a);
  return vec4(odrazivost(c)*jasMista,v*platny(c.a));
}
// Roční mozaika v horách obsahuje i zimní sníh. Pod čarou trvalého sněhu
// ho mimo zimu nahradí barva okolní země. Spodní mez závisí na zeměpisné
// šířce, solná pláň v Bolívii proto zůstane bílá. Ledové kry na moři také.
uniform vec3 mezeSnehu;
uniform float snihZimy;
uniform vec4 podSnehem;
uniform float jasPovrchu;
uniform vec3 slunceSnimku;
// Severní svah je na snímku ve stínu a hra by mu dala stín podruhé. Podle
// sklonu a slunce ve dne focení ho proto odečteme i s modrou, kterou do stínu
// svítí jen obloha.
vec2 podilStinu(vec3 kolmice){
  float osvit=max(0.,dot(kolmice,slunceSnimku));
  return vec2(clamp((.24+.86*slunceSnimku.y)/(.24+.86*osvit),.78,2.3),1.-smoothstep(0.,.4,osvit));
}
vec3 bezVodyNaSvahu(vec3 c, float rovne){
  return mix(c,vec3(1.05,1.,.92)*dot(c,jasnost),(1.-smoothstep(.86,.96,rovne))*smoothstep(.98,1.25,c.b/max(.002,c.r)));
}
vec3 bezStinu(vec3 c, vec2 stin){
  float modra=stin.y*clamp((c.b/max(.001,c.r)-1.)/.7,0.,1.);
  vec3 n=c*stin.x*mix(vec3(1.),vec3(1.2,1.04,.78),modra);
  float strop=max(.7,max(c.r,max(c.g,c.b))), m=max(n.r,max(n.g,n.b));
  return m>strop ? n*strop/m : n;
}
float zasnezeno(vec3 c, float y, float zima, float voda){
  // Sníh je jasný a bez teplého nádechu, ve stínu modravý. Šedá skála
  // a světlý písek zůstanou. Tmavá sytě modrá je na rovině voda.
  float s=c.r+c.g+c.b, modra=(c.b-c.r)/max(.02,s);
  float snih=max(smoothstep(.6,.95,s)*smoothstep(-.1,-.03,modra),smoothstep(.07,.13,modra)*smoothstep(.12,.35,s));
  snih*=1.-voda*smoothstep(.12,.2,modra)*(1.-smoothstep(.4,.6,s));
  return snih*(1.-zima)*smoothstep(mezeSnehu.x,mezeSnehu.x+150.,y)*smoothstep(1.5,9.,y-mezeSnehu.z)*
    (1.-smoothstep(mezeSnehu.y-450.,mezeSnehu.y-80.,y));
}
`;
export const cteniZeme = snimky+druzice+srovnani+cteniDruzice;
export const cteniStaveb = snimky+druzice+srovnani;

export const kresbaSkal = `
// Průměr okolí bývá louka nad útesem. Na svislé stěně tráva neroste, zůstane
// z ní jen jas a barva kamene.
vec3 bezTravy(vec3 c, float strme){
  return mix(c,vec3(1.07,1.,.89)*dot(c,jasnost),.85*strme*smoothstep(-.03,.16,(c.g-c.r)/max(.004,c.g)));
}
// Skalní stěna z boku: lavice po desítkách metrů, svislé komíny a pukliny.
// Drobná měřítka z dálky zmizí sama v mipmapách, lavice zůstanou na kilometry.
float kresbaSteny(vec2 p){
  // Prohnutí vrstev musí být hladké, jemný šum by z nich udělal mramor.
  float ohyb=1.7*(textureLod(zrno,p*.0031,4.5).g-.5);
  float lavice=texture2D(zrno,vec2(p.x*.0016+ohyb*.05,p.y*.0105+ohyb*.22)).b-.5;
  float vrstva=texture2D(zrno,vec2(p.x*.0052,p.y*.041+ohyb*.3)).r-.5;
  float komin=texture2D(zrno,vec2(p.x*.0145+ohyb*.24,p.y*.0021)).g-.5;
  float puklina=texture2D(zrno,vec2(p.x*.061+ohyb*.7,p.y*.019)).r-.5;
  return clamp(1.+1.3*lavice+.8*vrstva+.95*komin+.6*puklina,.42,1.6);
}
`;

// Zem: zblízka dnešní povrch v odstínu místa, od 60 m skutečný snímek.
// Zrno a spáry zůstávají jako poměr jasu, velké vymyšlené skvrny mizí.
export const snimekZeme = `
// Snímek shora má na svislé stěně jen pár bodů, ze kterých by byly svislé
// šmouhy. Strmá skála si z něj vezme odstín okolí, vrstvy kreslí hra z boku.
vec3 kolmice=normalize(vNormal*mat3(viewMatrix));
strme=1.-smoothstep(.36,.68,kolmice.y);
float rozmaz=mix(6.,30.,strme);
// Zvětšený bod snímku je rozmazaný čtverec. Čtení proto asi o půl bodu rozvlníme, skvrny
// hlíny, trávy a listí tím dostanou členitý okraj. Na dlažbě a betonu stačí okraj zdrsnit,
// čáry a stíny by se roztrhaly. Zblízka je vidět kresba povrchu a daleko už vlnky splynou.
vec2 fotoX=dFdx(misto.xz), fotoY=dFdy(misto.xz), vlneni=vec2(0.);
if(dal>14. && dal<520.){
  float bodZeme=max(length(fotoX),length(fotoY));
  vlneni=smoothstep(14.,40.,dal)*(mix(1.,.32,dlazba)*ostre(1.7*bodZeme)*(vec2(noise2(misto.xz*1.7),noise2(misto.xz*1.7+17.3))-.5)
    +.56*ostre(4.9*bodZeme)*(vec2(noise2(misto.xz*4.9+3.1),noise2(misto.xz*4.9+41.))-.5));
}
podStromy=1.-smoothstep(60.,150.,dal);
#ifndef SHORA
podStromy*=1.-smoothstep(9.,24.,cameraPosition.y-misto.y);
// Strom hra nekreslí každý. Z větší výšky by les bez fotky prořídl na paseku.
mezeryShora=.6*(1.-podStromy)*(1.-smoothstep(250.,600.,dal))*(1.-smoothstep(35.,105.,cameraPosition.y-misto.y));
#endif
Snimek foto=snimekMista(misto.xz+vlneni,fotoX,fotoY,dal<61. || strme>.004 ? rozmaz : 0.,dal<217. || strme>.004 ? rozmaz : 0.,true);
vec2 odStinu=podilStinu(kolmice);
// Stín odečteme nejvýš do jasu krajiny kolem. Družice má úbočí většinou
// vyrovnaná už od vydavatele a barva stěny je průměr okolí, holá skála by
// jinak svítila jako sníh.
float jasOkoli=0.;
if(odStinu.x>1.01 && silaDruzice.x>.004){
  vec4 c=textureLod(snimekVnitrni,naObraze(mistoVnitrni,misto.xz),4.4);
  jasOkoli=c.a>.02 ? 1.12*dot(odrazivost(c),jasnost)*jasMista : 0.;
}
foto=doKraje(foto,misto.xz,1.,pole);
vec2 naStene=vec2(jasOkoli>0. ? clamp(jasOkoli/max(.003,dot(foto.tlumene,jasnost)),1.,odStinu.x) : min(1.5,odStinu.x),odStinu.y);
naStene=mix(odStinu,naStene,strme);
foto.ostre=bezStinu(foto.ostre,naStene);
foto.tlumene=bezStinu(foto.tlumene,naStene);
// Voda leží rovně. Modrá na svahu je jen hladina vedle něj nebo stín.
foto.ostre=bezVodyNaSvahu(foto.ostre,kolmice.y);
foto.tlumene=bezTravy(bezVodyNaSvahu(foto.tlumene,kolmice.y),strme);
// Na svislé stěně u vodopádu ukazuje snímek vodu a stín, ne skálu.
float bezVody=1.-.94*uVodopadu;
foto.vaha*=bezVody;
vahaFota=foto.vaha*smoothstep(-.6,.1,misto.y);
float kresba=clamp(dot(diffuseColor.rgb,jasnost)/max(.004,dot(zakladBarvy,jasnost)),.42,1.75);
kresba=mix(1.,kresba,1.-.85*smoothstep(35.,190.,dal));
if(strme>.004){
  vec2 podil=kolmice.xz*kolmice.xz/max(.001,1.-kolmice.y*kolmice.y);
  float skala=0.;
  if(podil.x>.03) skala+=podil.x*kresbaSteny(vec2(plan.y,misto.y));
  if(podil.y>.03) skala+=podil.y*kresbaSteny(vec2(plan.x,misto.y));
  kresba=mix(kresba,skala/max(.03,(podil.x>.03?podil.x:0.)+(podil.y>.03?podil.y:0.)),strme);
}
if(foto.vaha<.99 && silaDruzice.x>.004){
  // Bod družice má dvanáct metrů. Pod nohama naznačí odstín, výrazněji jen
  // v syté krajině, jako je rudá poušť, a na bílé soli. Od tří set metrů nese
  // celou barvu.
  vec4 z=druziceMista(snimekVnitrni,mistoVnitrni,silaDruzice.x,misto.xz);
  if(strme>.004 && z.a>.004){
    vec4 c=textureLod(snimekVnitrni,naObraze(mistoVnitrni,misto.xz),2.3);
    z.rgb=mix(z.rgb,odrazivost(c)*jasMista,strme);
  }
#ifdef SUCHY_KRAJ
  vec3 barvaOkoli=odrazivost(textureLod(snimekVnitrni,naObraze(mistoVnitrni,misto.xz),3.6));
  z.rgb=vOdstinu(bezTyrkysu(z.rgb),barvaOkoli,stinPisku(z.rgb,barvaOkoli*jasMista));
#else
  z.rgb=bezTyrkysu(z.rgb);
#endif
  // Pod sněhem zůstane mapa povrchů. Jas a z půlky i odstín dostane podle
  // okolní země, louka je tak světlejší než les a nesvítí víc než okolí.
  float sneh=zasnezeno(z.rgb,misto.y,snihZimy,0.);
  vec3 podnim=odrazivost(podSnehem)*jasMista;
  float vuciMape=1./max(.01,jasPovrchu);
  podnim=mix(podnim*clamp(dot(diffuseColor.rgb,jasnost)*vuciMape,.4,2.2),diffuseColor.rgb*min(2.,dot(podnim,jasnost)*vuciMape),.45);
  z.a*=bezVody*(1.-sneh*(1.-podSnehem.a));
  float sytost=1.-min(z.r,min(z.g,z.b))/max(.01,max(z.r,max(z.g,z.b)));
  float w=z.a*smoothstep(-.6,.1,misto.y)*(1.-vahaFota)*
    mix(mix(.34,.84,max(smoothstep(.45,.7,sytost),smoothstep(.45,.65,min(z.r,min(z.g,z.b))/jasMista)))*(1.-dlazba),1.,smoothstep(110.,300.,dal));
  vec2 ubrat=odStinu;
  if(jasOkoli>0.) ubrat.x=clamp(jasOkoli/max(.003,dot(z.rgb,jasnost)),1.,odStinu.x);
  z.rgb=bezTravy(bezStinu(z.rgb,ubrat),strme);
  // Na prudké stěně se sníh udrží jen na lavicích. Mozaika je v horách
  // přesvícená, i skála na slunci v ní vychází bílá. Mezi lavicemi proto
  // ukážeme kámen v odstínu okolí. Ledovce u moře a jezer zůstanou bílé.
  float stenaVeSnehu=smoothstep(0.,.12,strme)*smoothstep(mezeSnehu.y-600.,mezeSnehu.y-200.,misto.y)*smoothstep(400.,900.,misto.y-mezeSnehu.z);
  if(stenaVeSnehu>.004){
    vec3 kamen=podSnehem.a>.5 ? bezTravy(odrazivost(podSnehem),1.) : vec3(.19);
    kamen*=clamp(dot(kamen,jasnost),.11,.21)/max(.01,dot(kamen,jasnost))*jasMista;
    stenaVeSnehu*=smoothstep(.4,.66,min(z.r,min(z.g,z.b))/jasMista)*smoothstep(-.16,.16,1.25*strme-.3-.9*(kresba-1.));
    z.rgb=mix(z.rgb,kamen,.9*stenaVeSnehu);
  }
  // Stín na sněhu je na snímku modrý. Modrou už přidává obloha ve hře, po
  // zesvětlení by zbyly tyrkysové a fialové fleky. Skála mezi ledem by zase
  // svítila okrově.
  float naLedu=smoothstep(mezeSnehu.y-300.,mezeSnehu.y,misto.y)*smoothstep(400.,900.,misto.y-mezeSnehu.z), modrost=(z.b-z.r)/max(.02,z.r+z.g+z.b);
  z.rgb=mix(z.rgb,(modrost>0. ? vec3(.965,1.,1.05) : vec3(1.08,.99,.87))*dot(z.rgb,jasnost),naLedu*max(.85*smoothstep(0.,.09,modrost),.75*smoothstep(.1,.26,-modrost)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(z.rgb*kresba,podnim,sneh*podSnehem.a),w);
  vahaFota=max(vahaFota,w);
}
if(foto.vaha>.001){
  float k=odstup(foto), daleko=smoothstep(15.*k,60.*k,dal);
  vec3 skutecna=mix(foto.tlumene,foto.ostre,daleko*(1.-strme))*kresba;
  diffuseColor.rgb=mix(diffuseColor.rgb,skutecna,foto.vaha*smoothstep(-.6,.1,misto.y)*mix(.62+.3*podStromy,1.,daleko));
}
// Úzkou bílou stěnu shora skoro není vidět, barvu by dostala od trávy a moře.
if(krida>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.68,.625)*clamp(.2+.8*kresba,.5,1.25),.92*max(strme,odkrytaSkala)*smoothstep(-.4,.6,misto.y));
`;

// Stavby. Vozovky, chodníky a zpevněné plochy: do 150 m dnešní kresba
// s pruhy a jen odstín ze snímku, dál snímek. Střechy: do 25 m dnešní
// krytina v barvě změřené na snímku, od 60 m střecha ze snímku samotného.
export const snimekStaveb = `
float vodorovne=(vNormal*mat3(viewMatrix)).y;
vec2 mistoX=dFdx(misto.xz), mistoY=dFdy(misto.xz), naKrytineX=dFdx(naStene.xy), naKrytineY=dFdy(naStene.xy);
if(patro.x>-4.4 && patro.x<-2.6 || abs(patro.x+90.)<.48 || patro.x>-80.5 && patro.x<-75.5 || abs(patro.x+73.)<.5 || abs(patro.x+69.)<.48 || abs(patro.x+65.)<.48){
  float rozmaz=dal<151. ? 6. : 0.;
  Snimek foto=doKraje(snimekMista(misto.xz,mistoX,mistoY,rozmaz,rozmaz,true),misto.xz,0.,0.);
  vahaFota=foto.vaha*smoothstep(.55,.8,vodorovne);
  float daleko=smoothstep(95.,150.,dal), jas=dot(diffuseColor.rgb,jasnost), jasFota=dot(foto.tlumene,jasnost);
  // Auta a stíny na snímku nesmí vozovku přebarvit ani ztmavit celou.
  vec3 odstin=foto.tlumene;
  // Pod korunami stromů je na snímku listí. Asfalt, dlažba ani hlína zelené nebývají.
  odstin=min(odstin,odstin.r*vec3(1.,1.04,1.1));
  odstin*=clamp(mix(jas,jasFota,.45),.6*jas,1.9*jas)/max(.004,dot(odstin,jasnost));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(odstin,foto.ostre,daleko),vahaFota*mix(.6,1.,daleko));
}else if(patro.x< -100. && (patro.x> -20500. || patro.x< -35500.)){
  vec2 b=misto.xz+posunFoto;
  Snimek foto=doKraje(snimekMista(b,mistoX,mistoY,0.,0.,false),b,0.,0.);
  float k=odstup(foto), jemny=1.-smoothstep(.9,2.,foto.bod);
  float kresba=clamp(dot(diffuseColor.rgb,jasnost)/max(.004,dot(vColor.rgb,jasnost)*mix(1.,vymysl,verne)),.55,1.5);
  kresba=mix(1.,kresba,1.-.85*smoothstep(45.,170.,dal));
  if(zPrvku*jemny>.004){
    // Zvětšená fotka je rozmazaná. Celý prvek krytiny si proto vezme barvu ze svého středu
    // a hrany mezi prvky zůstanou ostré. Fotka sama nastoupí až tam, kde prvky splývají.
    float d=naKrytineX.x*naKrytineY.y-naKrytineX.y*naKrytineY.x;
    vec2 a=vec2(prvek.x*naKrytineY.y-prvek.y*naKrytineY.x,prvek.y*naKrytineX.x-prvek.x*naKrytineX.y)/(abs(d)<1.e-9 ? 1.e-9 : d);
    vec2 s=b+clamp(a.x*mistoX+a.y*mistoY,-3.,3.);
    float sire=verne<.5 ? 1.7 : .7;
    vec3 c=mix(foto.ostre,doKraje(snimekMista(s,vec2(sire,0.),vec2(0.,sire),0.,0.,false),s,0.,0.).ostre,uvnitrPrvku);
    // Stín souseda, koruna a kus ulice na kraji ke střeše nepatří.
    float jas=dot(c,jasnost)/max(.004,dot(vColor.rgb,jasnost));
    float zelene=smoothstep(.02,.12,(c.g-max(c.r,c.b))/max(.01,c.g))*(1.-smoothstep(0.,.1,(vColor.g-max(vColor.r,vColor.b))/max(.01,vColor.g)));
    c=mix(vColor.rgb*pow(clamp(jas,.6,1.7),max(verne,.4)),c,verne*(1.-max(zelene,1.-smoothstep(.3,.62,jas))));
    foto.ostre=mix(foto.ostre,c,zPrvku*jemny);
  }
  vahaFota=foto.vaha*smoothstep(.16,.42,vodorovne)*max(jemny*step(.001,verne),smoothstep(25.*k,60.*k,dal));
  // Kódy krytin mají rozestup 5 000, taška je první z nich.
  vec3 krytina=patro.x>-5500. ? sytaTaska(foto.ostre) : foto.ostre;
  diffuseColor.rgb=mix(diffuseColor.rgb,krytina*kresba,vahaFota);
}
`;

// Koruny stromů. Barvu místa čte už vrchol, celý strom má tak jediný odstín.
// Průměr šesti metrů snímku nahradí průměrnou barvu listí, kresba zůstává.
export const snimekKoruny = {
  vrchol: `
uniform sampler2D snimekVyrezu, platnostVyrezu, snimekVnitrni;
uniform vec4 mistoVyrezu, oknoVyrezu, mistoVnitrni;
uniform vec2 silaDruzice;
uniform float silaSnimku, jasMista;
${nadech}varying vec4 tonKoruny;
// Bod družice má dvanáct metrů, je to průměr korun, mezer i stínů. Jas proto
// trochu zvedneme a modrou, kterou zesiluje opar, bereme jen zčásti.
vec4 korunaZDruzice(vec2 b){
  vec2 u=mistoVnitrni.xy+b*mistoVnitrni.z+vec2(0.,b.y*b.y*mistoVnitrni.w), k=min(u,1.-u);
  vec4 c=textureLod(snimekVnitrni,u,1.5);
  float v=silaDruzice.x*smoothstep(0.,.07,min(k.x,k.y))*smoothstep(.45,.8,c.a);
  c.rgb*=vec3(.514,.523,.58)*jasMista/max(.02,c.a);
  vec3 podil=c.rgb/vec3(.107,.16,.052);
  float jas=clamp(1.2*dot(podil.rg,vec2(.21,.79)),.4,1.2), zelen=smoothstep(-.04,.06,(c.g-c.r)/max(.01,c.r+c.g));
  vec2 odstin=clamp(podil.rb/max(.01,podil.g),vec2(.7,.8),vec2(1.4,1.5));
  // Zimní sníh koruny nezbělí.
  return vec4(mix(vec3(mix(1.,jas,.5)),jas*vec3(sqrt(odstin.x),1.,mix(1.,odstin.y,.3)),zelen),
    .8*v*(1.-smoothstep(.2,.4,min(c.r,min(c.g,c.b)))));
}
vec4 barvaKoruny(vec2 b){
  vec2 t=mistoVyrezu.xy+b*mistoVyrezu.z+vec2(0.,b.y*b.y*mistoVyrezu.w), k=min(t-oknoVyrezu.xy,oknoVyrezu.zw-t);
  vec4 ton=vec4(1.,1.,1.,0.);
  if(min(k.x,k.y)>0. && silaSnimku>.004){
    float v=silaSnimku*smoothstep(.75,1.,textureLod(platnostVyrezu,clamp(t,oknoVyrezu.xy+.5,oknoVyrezu.zw-.5)/8.,0.).r);
    vec4 c=textureLod(snimekVyrezu,t/8.,1.);
    v*=smoothstep(.5,.97,c.a);
    c.rgb=bezTyrkysu(bezNadechu(c.rgb/max(.02,c.a)))*jasMista;
    // Kde snímek ukazuje střechu nebo cestu, je kmen vedle. Tam jen ztlumíme jas.
    float zelen=smoothstep(-.03,.035,(c.g-max(c.r,c.b))/max(.02,c.r+c.g+c.b));
    vec3 podil=clamp(c.rgb/vec3(.107,.16,.052),.3,2.6);
    // Snímek míchá listí s hlínou a suchou trávou pod ním, odstín proto bereme jen zpola.
    podil.rb=podil.g*sqrt(podil.rb/podil.g);
    float jas=clamp(dot(podil,vec3(.21,.72,.07)),.45,1.25);
    ton=vec4(mix(vec3(mix(1.,jas,.5)),podil,zelen),v*.86);
  }
  if(ton.a<.8 && silaDruzice.x>.004){
    vec4 d=korunaZDruzice(b);
    float a=ton.a+d.a*(1.-ton.a);
    ton=vec4((ton.rgb*ton.a+d.rgb*d.a*(1.-ton.a))/max(.001,a),a);
  }
  return ton;
}
`,
  zapis: `tonKoruny=barvaKoruny(kmen.xz);`,
  // Kůra a zimní větve zůstávají bez zeleného nádechu.
  listi: `diffuseColor.rgb*=mix(vec3(1.),tonKoruny.rgb,tonKoruny.a*(1.-.8*sezona.y*opadavost));`,
};

// Voda. Rozmazaný snímek dá odstín, jas zůstane v rozsahu běžné vody. Stromy
// nad břehem ani odlesk slunce na snímku ji nepřebarví. Mléčné ledovcové
// jezero, laguna nad pískem i růžové jezero jsou ale opravdu světlé. Poznají
// se podle syté barvy dál od břehu, odlesk, mrak a loď jsou bílé nebo šedé.
export const barvaVody = `
uniform sampler2D snimekVyrezu, platnostVyrezu;
uniform vec4 mistoVyrezu, oknoVyrezu;
uniform float silaSnimku;
${nadech}${druzice}
vec4 barvaVody(vec2 b, float hloubka){
  vec4 c=vec4(0.);
  float siroka=0.;
  vec2 u=naObraze(mistoVnitrni,b), k=min(u,1.-u);
  float v=silaDruzice.x*smoothstep(0.,.07,min(k.x,k.y));
  if(v>.004){
    vec4 z=textureLod(snimekVnitrni,u,1.5);
    c=vec4(odrazivost(z),v*platny(z.a));
    // Širokou řeku a moře barví družice stejně tady i za výřezem.
    siroka=c.a*vodaMapy(textureLod(snimekVnitrni,u,2.5).a);
  }
  vec2 t=naObraze(mistoVyrezu,b), q=min(t-oknoVyrezu.xy,oknoVyrezu.zw-t);
  if(silaSnimku>.004 && min(q.x,q.y)>0.){
    vec4 z=textureLod(snimekVyrezu,t/8.,2.5);
    v=silaSnimku*smoothstep(.75,1.,textureLod(platnostVyrezu,clamp(t,oknoVyrezu.xy+.5,oknoVyrezu.zw-.5)/8.,0.).r)*smoothstep(.5,.97,z.a);
    c=vec4(mix(c.rgb,z.rgb*ladeniSnimku/max(.02,z.a),c.a>0.?v*(1.-siroka):1.),max(c.a,v));
  }
  float l=dot(c.rgb,vec3(.2126,.7152,.0722)), nej=max(c.r,max(c.g,c.b));
  float syta=smoothstep(.4,.72,1.-min(c.r,min(c.g,c.b))/max(.002,nej));
  float strop=mix(.1,.36,syta*max(siroka,smoothstep(.5,2.,hloubka)));
  return vec4(c.rgb*clamp(l,.014,strop)/max(.002,l),c.a);
}
// Skutečná barva souše u vody, bez omezení jasu. Bílý, zlatý i černý písek pokračuje pod hladinu.
vec4 barvaBrehu(vec2 b){
  vec4 c=vec4(0.);
  vec2 u=naObraze(mistoVnitrni,b), k=min(u,1.-u);
  float v=silaDruzice.x*smoothstep(0.,.07,min(k.x,k.y));
  if(v>.004){ vec4 z=textureLod(snimekVnitrni,u,0.); c=vec4(odrazivost(z),v*platny(z.a)); }
  vec2 t=naObraze(mistoVyrezu,b), q=min(t-oknoVyrezu.xy,oknoVyrezu.zw-t);
  if(silaSnimku>.004 && min(q.x,q.y)>0.){
    vec4 z=textureLod(snimekVyrezu,t/8.,1.5);
    v=silaSnimku*smoothstep(.75,1.,textureLod(platnostVyrezu,clamp(t,oknoVyrezu.xy+.5,oknoVyrezu.zw-.5)/8.,0.).r)*smoothstep(.5,.97,z.a);
    c=vec4(mix(c.rgb,z.rgb*ladeniSnimku/max(.02,z.a),c.a>0.?v:1.),max(c.a,v));
  }
  return c;
}
`;

// Krajina za výřezem. U okraje navazuje na Ortofoto ČR, dál pokračuje
// vnitřní a vnější družicový snímek. Poměr obou zdrojů změříme přímo
// v mozaice u nejbližšího okraje, s dálkou přejde na průměr celého výřezu.
export const snimekObzoru = {
  vrchol: `
uniform sampler2D snimekVyrezu;
uniform vec4 mistoVyrezu;
uniform float silaSnimku;
${nadech}varying vec3 ziskDruzice;
${druzice}
vec4 pomerSnimku(vec2 b){
  vec2 t=naObraze(mistoVyrezu,b)/8.;
  vec4 o=textureLod(snimekVyrezu,t,7.), d=textureLod(snimekVnitrni,naObraze(mistoVnitrni,b),5.);
  if(o.a<.5 || d.a<.5) return vec4(0.);
  return vec4(clamp(bezNadechu(o.rgb/o.a)/max(vec3(.012),odrazivost(d)),.45,2.2),1.);
}
`,
  zapis: `
ziskDruzice=vec3(1.);
if(silaSnimku>.004 && silaDruzice.x>.004){
  vec2 b=position.xz;
  vec4 s=pomerSnimku(vec2(0.))+pomerSnimku(vec2(-760.,-760.))+pomerSnimku(vec2(760.,-760.))+pomerSnimku(vec2(-760.,760.))+pomerSnimku(vec2(760.));
  if(s.a>0.) s/=s.a; else s=vec4(1.);
  vec4 u=pomerSnimku(clamp(b,-1060.,1060.));
  float r=max(abs(b.x),abs(b.y));
  ziskDruzice=mix(vec3(1.),mix(u.a>0.?u.rgb:s.rgb,s.rgb,smoothstep(1500.,5200.,r)),silaSnimku);
}
`,
  // Snímek už skály, lesy i sníh obsahuje, vymyšlená kresba je jen doplní.
  // Voda má nejsilnější modrou složku, v tyrkysové laguně chybí hlavně
  // červená. Prales v oparu i tráva mají víc zelené. Zastíněný svah má odstín
  // podobný, voda proto musí ležet rovně nebo pod hladinou moře. Výškopis má
  // na jezeře šum až deset metrů, sytě modré vodě stačí jen mírný sklon.
  // Otevřené moře družice nesnímá, za koncem snímku pokračuje barvou hlubiny.
  // Stejnou dostane tmavé moře na snímku, má v něm skvrny po mracích a bývá
  // skoro černé nebo zelenavé. Světlá laguna a kalné ústí si nechají svou.
  barva: `
vec4 krajina=vec4(0.);
float hladina=0., bezSnehu=0.;
{
  vec4 v=druziceMista(snimekVnejsi,mistoVnejsi,silaDruzice.y,hora.xz);
  float zMapy=vodni;
  vec4 u=druziceMista(snimekVnitrni,mistoVnitrni,silaDruzice.x,hora.xz);
  zMapy=mix(zMapy,vodni,v.a>0.?u.a:1.);
  krajina=vec4(mix(v.rgb,u.rgb,v.a>0.?u.a:1.),max(v.a,u.a));
  float vyska=hora.y+dot(hora.xz,hora.xz)/12742000.+more.x;
  float soucet=max(.01,krajina.r+krajina.g+krajina.b), jas=soucet/jasMista;
  float modra=(krajina.b-krajina.g)/soucet, azur=(krajina.b-krajina.r)/soucet;
  float syta=smoothstep(.03,.1,modra)*smoothstep(.12,.22,azur);
  float rovne=smoothstep(mix(.9994,.985,syta),mix(.9999,.996,syta),sklonHor);
  float voda=max(smoothstep(-.02,.03,modra)*smoothstep(-.02,.05,azur)*(1.-smoothstep(.3,.42,jas)),
    smoothstep(.15,.2,azur)*(1.-smoothstep(.45,.6,jas)));
  float melcina=smoothstep(-.07,-.04,modra)*smoothstep(.02,.07,azur)*(1.-smoothstep(.6,.75,jas))*
    smoothstep(-6.,-4.,vyska)*(1.-smoothstep(-.1,.3,vyska));
  float uMore=1.-smoothstep(-.1,.6,vyska);
  // Mořské dno za výřezem leží nejvýš metr pod hladinou, viz obzor.js.
  float podMorem=more.y>.5 ? smoothstep(-.4,-1.1,vyska) : smoothstep(-1.,-4.,vyska);
  float otevrene=(1.-krajina.a)*uMore*max(more.y,silaDruzice.y);
  // Výškopis Arktidy má v moři hrby vysoké desítky metrů. Tmavě modré jsou
  // vodou i ony, stín na příkrém svahu ne.
  float tmava=1.-smoothstep(.02,.045,dot(krajina.rgb,vec3(.2126,.7152,.0722)));
  float hluboka=tmava*max(podMorem*smoothstep(-.06,0.,azur),more.y*smoothstep(.06,.16,modra)*smoothstep(.975,.99,sklonHor)*(1.-smoothstep(50.,80.,vyska)));
  // Mapa pokryvu pozná i kalnou řeku. Prudký svah je chyba výškopisu.
  zMapy*=max(smoothstep(.93,.985,sklonHor),podMorem);
  hladina=krajina.a*max(max(max(voda*max(rovne,podMorem),hluboka),melcina*rovne),zMapy);
  bezSnehu=zasnezeno(krajina.rgb,hora.y,snihZimy,max(rovne,1.-smoothstep(40.,90.,hora.y-mezeSnehu.z)));
  krajina.rgb=mix(krajina.rgb,odrazivost(podSnehem)*jasMista,bezSnehu*podSnehem.a);
  krajina.a*=1.-bezSnehu*(1.-podSnehem.a);
  krajina.rgb*=ziskDruzice;
  vec2 b=hora.xz;
  Snimek o=Snimek(vec3(0.),vec3(0.),0.,0.);
  if(silaSnimku>.004) { ctiMozaiku(o,snimekVyrezu,platnostVyrezu,8.,mistoVyrezu,oknoVyrezu,b,dFdx(b),dFdy(b),.34,0.); srovnej(o); }
  krajina=vec4(mix(krajina.rgb,bezNadechu(o.ostre)*jasMista,krajina.a>0.?o.vaha*silaSnimku*(1.-zMapy):1.),max(krajina.a,o.vaha*silaSnimku));
  bezSnehu*=1.-o.vaha*silaSnimku;
  krajina.rgb=mix(krajina.rgb,hlubinaMore,hladina*max(podMorem,max(uMore,hluboka)*more.y)*(1.-smoothstep(.012,.05,dot(krajina.rgb,vec3(.2126,.7152,.0722)))));
  krajina=vec4(mix(krajina.rgb,hlubinaMore,otevrene),max(krajina.a,otevrene));
  hladina=max(hladina,otevrene);
  krajina.rgb=mix(bezTyrkysu(krajina.rgb),krajina.rgb,hladina);
}
diffuseColor.rgb=mix(diffuseColor.rgb,krajina.rgb,krajina.a);
`,
  // Vzdálená hladina odráží nebe stejně jako blízká voda, jen bez vlnek.
  // Jinak by jezero za výřezem pokračovalo tmavým pruhem.
  voda: `
if(hladina>.004){
  vec3 dir=normalize(paprsek), zdroj=o_sun.y>-.025?o_sun:-o_sun;
  float svit=dot(krajina.rgb,vec3(.2126,.7152,.0722)), fresnel=.026+.974*pow(1.-clamp(-dir.y,0.,1.),5.);
  vec3 svetlo=mix(vec3(.016,.039,.096),vec3(1.),o_den)*mix(vec3(1.),vec3(1.,.68,.54),o_teplo)*(1.-o_mraky*.36);
  vec3 odraz=normalize(vec3(dir.x,abs(dir.y)+.012,dir.z));
  vec3 rgb=mix(krajina.rgb*clamp(svit,.014,.1)/max(.002,svit)*.8*svetlo,vzduchOparu(odraz),clamp(.068+.74*fresnel,0.,.85));
  vec3 svetelny=mix(vec3(.18,.27,.39),mix(vec3(1.,.932,.799),vec3(1.,.357,.118),o_teplo),o_den);
  rgb+=svetelny*(1.-o_mraky*o_mraky)*(.2*pow(clamp(normalize(zdroj-dir).y,0.,1.),119.)+.078*pow(max(0.,dot(odraz,zdroj)),9.)+
    .3*o_teplo*pow(clamp(dot(normalize(dir.xz),normalize(zdroj.xz)),0.,1.),280.));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,rgb,hladina);
}`,
};
