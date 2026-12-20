// Výsek fragmentového shaderu. Všechny výpočty skla sdílí jeden materiál.
// Barvy přecházejí ze sRGB do lineárního prostoru při sestavení zdroje.
import { skla } from './ctvrt.js?v=8a021b73';

function linearni(rgb) {
  const hodnoty=[16,8,0].map(posun=>{
    const v=((rgb>>posun)&255)/255;
    return (v<.04045 ? v/12.92 : ((v+.055)/1.055)**2.4).toFixed(5);
  });
  return 'vec3('+hodnoty.join(',')+')';
}

export const okno=`
float h = (y-spodek)/(vrsek-spodek);
float sx = (uvOkna.x-.5)/pul;
vec3 pohled = normalize(vViewPosition) * mat3(viewMatrix);
vec3 normalZdi = normalize(vNormal) * mat3(viewMatrix);
if (dot(pohled,normalZdi)<0.) normalZdi=-normalZdi;
float cosinus = max(.074,dot(normalZdi,pohled));
vec3 doprava = vec3(-normalZdi.z,0.,normalZdi.x);
float orientace = dot(doprava,dxMisto)*dxU + dot(doprava,dyMisto)*dyU;
if (orientace<0.) doprava=-doprava;

// Paprsek pokračuje ze skla do virtuálního pokoje. První průsečík se
// stěnou, stropem či podlahou určuje paralaxu i z boku a při letu.
vec2 pozice=vec2(.5+sx*(vyloha ? .43 : .269),.23+h*.601);
vec2 smer=-vec2(dot(doprava,pohled),pohled.y)/cosinus;
smer*=vyloha ? vec2(.64,.82) : vec2(.855,.99);
vec2 vzd=(step(vec2(0.),smer)-pozice)*sign(smer)/max(vec2(.0001),abs(smer));
if (abs(smer.x)<.0001) vzd.x=2.;
if (abs(smer.y)<.0001) vzd.y=2.;
float delkaPaprsku=min(1.,min(vzd.x,vzd.y));
vec2 vzadu=pozice+smer*delkaPaprsku;
vec3 stenaPokoje=mix(vec3(.073,.103,.119),vec3(.21,.15,.091),nahoda);
vec3 uvnitr=stenaPokoje;
float svetlo=1.;
if (delkaPaprsku<1.) {
  float hloubka=.54+.45*delkaPaprsku;
  float strana=mix(.43,.88,step(0.,smer.x));
  if (vzd.y<vzd.x) {
    strana=smer.y<0. ? .28 : 1.26;
    if (smer.y>0. && abs(vzadu.x-.5)<.065 && abs(delkaPaprsku-.57)<.08) {
      svetlo=1.72;
      strana=1.6;
    }
  }
  uvnitr*=hloubka*strana;
  svetlo*=strana;
}
if (dal<93.) {
  if (vyloha) {
    // Regál před zadní stěnou a nižší pult blíže ke sklu.
    vec2 police=(pozice+smer*.74)*vec2(12.,4.);
    float zbozi=hash2(klic+floor(police));
    if(delkaPaprsku>.74 && police.y<3.) {
      float sirkaPosudu=.63+.28*sloupec;
      if(fract(police.x)<sirkaPosudu && fract(police.y)<.19+.57*zbozi) {
        uvnitr=mix(vec3(.054,.171,.143),vec3(.81,.321,.056),zbozi);
        svetlo=.39;
      }
      if(fract(police.y)<.08) { uvnitr=vec3(.059,.034,.019); svetlo=.085; }
    }
    vec2 pult=pozice+smer*.236;
    if(delkaPaprsku>.236 && pult.y<.34 && pult.x>.08 && pult.x<.92) {
      uvnitr=vec3(.22,.123,.068)*(.6+.31*step(.06,fract(pult.x*16.)));
      svetlo=.09;
    }
    if(delkaPaprsku>.43 && abs(fract((pozice.x+smer.x*.43)*3.)-.5)<.043 && pozice.y+smer.y*.43>.8) {
      uvnitr=vec3(.58,.47,.29);
      svetlo=1.66;
    }
  } else {
    vec2 stolek=pozice+smer*.36;
    if (delkaPaprsku>.36 && abs(stolek.x-.45)<.258 && stolek.y<.312) {
      if (stolek.y>.268 || abs(abs(stolek.x-.45)-.21)<.019) {
        uvnitr=vec3(.051,.031,.013);
        svetlo=.09;
      }
    }
    if (nahoda>.26 && delkaPaprsku>.98 && abs(vzadu.x-.57)<.18 && abs(vzadu.y-.6)<.12) {
      uvnitr=abs(vzadu.x-.57)<.164 && abs(vzadu.y-.6)<.103 ?
        mix(vec3(.12,.066,.029),vec3(.03,.085,.12),step(.59,vzadu.y)) : vec3(.024,.014,.006);
      svetlo=.48;
    }
  }
}
if (!vyloha && druh!=5.) {
  float okrajZavesu=.56+.32*sloupec+.06*(2.*h-1.)*(2.*h-1.);
  float zav = abs(sx+.08*smer.x);
  if (druh==10. && nahoda>.42) {
    uvnitr=mix(uvnitr,vec3(.48,.431,.351),.78);
    svetlo*=.76;
  } else if (nahoda<.27 && h>.14+2.7*nahoda) {
    uvnitr=mix(vec3(.343,.339,.312),vec3(.465,.396,.292),sloupec)*(.83+.17*cos(h*161.)*blizko);
    svetlo=.24;
  } else if (nahoda>.6 && zav>okrajZavesu && druh!=1.) {
    uvnitr=mix(vec3(.51,.43,.33),vec3(.48,.49,.43),sloupec)*(.77+.21*cos(zav*57.));
    svetlo=.59;
  }
}

// Odráží se směr pohledu vůči skutečné rovině okna. Obloha, pás střech
// u obzoru a koruny jsou přibližné a nevzniká druhý průchod celou scénou.
vec3 odraz=reflect(-pohled,normalZdi);
float obzor=odraz.y+.018*(h-.52)+.014*(nahoda-.51);
float strana=dot(odraz,vec3(.84,0.,.54));
float linie=.013+.19*hash2(floor(odraz.xz*4.4+normalZdi.xz));
float nebe=smoothstep(linie-.032,linie+.059,obzor);
vec3 odlesk=mix(vec3(.058,.076,.085),vec3(.27,.367,.437),smoothstep(-.4,.15,obzor));
if (dal<120.) {
  float listi=noise2(odraz.xz*17.+obzor*8.);
  float listiB=1.-smoothstep(-.03,.095,abs(obzor-.11)-listi*.095);
  odlesk=mix(odlesk,vec3(.032,.077,.041)*(.71+listi),listiB*.81);
  float protisteny=step(.49,fract(strana*17.))*step(.42,fract(obzor*16.));
  odlesk*=1.-.39*protisteny;
}
vec3 barvaOblohy=mix(vec3(.65,.778,.813),vec3(.17,.344,.586),smoothstep(.04,.77,obzor));
odlesk=mix(odlesk,barvaOblohy,nebe);
odlesk*=.84+.25*sloupec+.08*nahoda;
if (indexSkla>0.) {
  const vec3 vzorky[${skla.length}] = vec3[${skla.length}](${skla.map(linearni).join(',')});
  odlesk=mix(odlesk,vzorky[int(indexSkla)],.45);
}
float fresnel=pow(1.-min(cosinus,1.),3.);
float podil=(druh==1. ? .69 : vyloha ? .19 : .28);
podil+=.44*fresnel+.13*sloupec;
vec3 sklo=mix(uvnitr,odlesk,podil);
float osteni=min(min(pul-dx,y-spodek),vrsek-y);
sklo*=.51+.49*smoothstep(0.,.028,osteni);
sklo*=.71+.29*smoothstep(0.,.065,vrsek-y);
float pric=min(dx,abs(h-.72)*.66);
if(druh==1. || druh==4.) pric=.36;
if(druh==5.) pric=min(abs(dx-.052),abs(h-.61)*.57);
if(druh==7. || druh==15.) pric=min(abs(dx-pul*.33),abs(h-.8)*.55);
if(druh==10.) pric=min(dx,min(abs(h-.81)*.44,abs(dx-pul*.48)));
if(druh==17.) pric=min(abs(dx-.064),abs(h-.5)*.51);
if(druh==9.) pric=min(dx,abs(h-.47)*.33);
if(vyloha) pric=min(abs(dx-.157),abs(h-.805)*.66);
float deleni=(1.-smoothstep(.006,.014,pric))*(1.-smoothstep(70.,170.,dal));
zed=mix(sklo,ram,deleni);
mapaLesku=.84*(1.-deleni);
float sviti=noc*smoothstep(vyloha ? .05 : .53,vyloha ? .37 : .7,nahoda)*(1.-smoothstep(300.,570.,dal));
totalEmissiveRadiance+=mix(vec3(.88,.371,.12),vec3(.78,.596,.377),sloupec)
  *sviti*svetlo*(1.-deleni)*(.53+.33*h);
`;
