// Výsek fragmentového shaderu. Všechny výpočty skla sdílí jeden materiál.
// Barvy přecházejí ze sRGB do lineárního prostoru při sestavení zdroje.
import { skla } from './ctvrt.js?v=15fba436';

function linearni(rgb) {
  const hodnoty=[16,8,0].map(posun=>{
    const v=((rgb>>posun)&255)/255;
    return (v<.04045 ? v/12.92 : ((v+.055)/1.055)**2.4).toFixed(5);
  });
  return 'vec3('+hodnoty.join(',')+')';
}

export const okno=`
// Výška v okně se měří k vrcholu otvoru, aby příčle klenutých oken zůstaly rovné.
float h = (y-spodek)/(vrchol-spodek);
float sx = (uvOkna.x-.5)/pul;
bool pracovna=druh==1. || druh==18. || druh==19. || druh==20.;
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
if (dal<70.) {
  if (vyloha) {
    // Provozovna patří krámku (mistni-raz.js). Obsah výkladů
    // se mění po polích, ale svítidla a příčky patří k sobě.
    float provoz=provozKramku;
    vec2 pult=pozice+smer*.236;
    if(provoz<.37) {
      // Stoly a židle, teplá závěsná svítidla a opěradlo lavice.
      vec2 lavice=pozice+smer*.66;
      if(delkaPaprsku>.66 && lavice.y<.378) {
        uvnitr=vec3(.256,.058,.028)*(.55+.42*step(.036,fract(lavice.x*9.)));
        svetlo=.24;
      }
      vec2 stinidlo=pozice+smer*.44;
      float lampa=abs(fract(stinidlo.x*2.)-.5);
      if(delkaPaprsku>.44 && stinidlo.y>.666) {
        if(lampa<.009) { uvnitr=vec3(.015); svetlo=.035; }
        if(stinidlo.y<.76 && lampa<.168-1.42*(stinidlo.y-.666)) {
          uvnitr=vec3(.875,.496,.136);
          svetlo=stinidlo.y<.689 ? 2.45 : .62;
        }
      }
      float noha=abs(fract(pult.x*2.)-.5);
      if(delkaPaprsku>.236 && pult.y<.34 &&
        (noha<.036 || noha<.354 && pult.y>.307 || noha>.39 && noha<.436 && pult.y<.404)) {
        uvnitr=vec3(.091,.039,.013); svetlo=.075;
      }
    } else {
      bool knihy=provoz>.738;
      vec2 police=(pozice+smer*.74)*(knihy ? vec2(29.,6.) : vec2(11.,4.));
      float zbozi=hash2(klic*vec2(17.,8.)+floor(police));
      if(delkaPaprsku>.74 && police.y<(knihy ? 5. : 3.)) {
        vec2 kus=fract(police);
        float horni=knihy ? .56+.38*zbozi : .19+.57*zbozi;
        if(kus.x<(knihy ? .96 : .63+.28*sloupec) && kus.y<horni) {
          vec3 obal=mix(vec3(.064,.174,.128),vec3(.641,.177,.054),zbozi);
          if(knihy && zbozi>.75) obal=vec3(.078,.173,.29);
          if(abs(kus.y-horni*.76)<.063) obal=mix(obal,vec3(.766,.685,.48),.67);
          uvnitr=obal; svetlo=.31+.44*zbozi;
        }
        if(kus.y<.08) { uvnitr=vec3(.059,.034,.019); svetlo=.085; }
      }
      if(delkaPaprsku>.236 && pult.y<.34 && pult.x>.08 && pult.x<.92) {
        uvnitr=vec3(.22,.123,.068)*(.6+.31*step(.06,fract(pult.x*16.)));
        svetlo=.09;
      }
      if(delkaPaprsku>.43 && abs(fract((pozice.x+smer.x*.43)*3.)-.5)<.043 && pozice.y+smer.y*.43>.8) {
        uvnitr=vec3(.58,.47,.29);
        svetlo=1.66;
      }
    }
  } else if (pracovna) {
    // Vysoký společný podhled, řada svítidel a úzký parapet za sklem.
    if(delkaPaprsku>.81 && fract((pozice.x+smer.x*.81)*3.)<.48 &&
       abs(pozice.y+smer.y*.81-.861)<.035) {
      uvnitr=vec3(.66,.698,.704);
      svetlo=1.5;
    }
    if(delkaPaprsku>.21 && pozice.y+smer.y*.21<.303) {
      uvnitr=vec3(.074,.083,.089);
      svetlo=.112;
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
float uSkla=0.;
if (!vyloha) {
  float okrajZavesu=.56+.32*sloupec+.06*(2.*h-1.)*(2.*h-1.);
  float zav = abs(sx+.08*smer.x);
  if (druh==10. && nahoda>.42) {
    uvnitr=mix(uvnitr,vec3(.48,.431,.351),.78);
    svetlo*=.76; uSkla=1.;
  } else if (nahoda<.27 && h>.14+2.7*nahoda && druh!=4. && druh!=5. && druh!=27.) {
    uvnitr=mix(vec3(.343,.339,.312),vec3(.465,.396,.292),sloupec)*(.83+.17*cos(h*161.)*blizko);
    svetlo=.24; uSkla=1.;
  } else if (nahoda>.6 && zav>okrajZavesu && !pracovna && druh!=4. && druh!=5. && druh!=27.) {
    uvnitr=mix(vec3(.51,.43,.33),vec3(.48,.49,.43),sloupec)*(.77+.21*cos(zav*57.));
    svetlo=.59; uSkla=1.;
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
if (dal>75. && dal<120.) {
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
float podil=(druh==1. ? .69 : vyloha ? .12 : pracovna ? .48 : .28);
podil+=.44*fresnel+.13*sloupec;
// Zblízka přidá odraz okolí a oblohy až osvětlení (horizont.js). Tady zůstane jen slabý
// základ, jinak by byla okna světlejší než zeď a působila by jako natřená.
podil=mix(podil,(druh==1. ? .42 : vyloha ? .05 : pracovna ? .2 : .1)+.2*fresnel+.05*sloupec,1.-smoothstep(75.,205.,dal));
// Krámek otevřený do ulice nemá sklo ani rám.
if(otevreno) podil=0.;
// Ve dne je pokoj proti osluněné zdi tmavý, záclonu a žaluzii u skla ale denní světlo zasáhne.
if(!vyloha) uvnitr*=mix(.42,.8,uSkla);
vec3 sklo=mix(uvnitr,odlesk,podil);
// Výlohy zůstávají osvětlené i ve stínu protějších domů.
if(vyloha) zarOkna+=uvnitr*(1.-podil)*.26;
// Zdálka, kde už okno není zapuštěné, naznačí jeho hloubku tmavší okraj.
float osteni=min(min(pul-dx,y-spodek),vrsek-y), ploche=smoothstep(60.,125.,dal);
sklo*=1.-mix(.18,.49,ploche)*(1.-smoothstep(0.,.028,osteni));
sklo*=1.-.29*ploche*(1.-smoothstep(0.,.065,vrsek-y));
float pric=min(dx,abs(h-.72)*.66);
if(druh==1. || druh==4.) pric=.36;
if(druh==18.) pric=min(abs(dx-pul*.33),abs(h-.716)*.48);
if(druh==19.) pric=abs(h-.823)*.51;
if(druh==20.) pric=moderni && parter?.36:min(dx,abs(h-.724)*.63);
if(druh==21.) pric=min(abs(fract(.5+sx*2.5)-.5)*.11,abs(fract(h*4.)-.5)*.13);
if(druh==23.) pric=min(dx,abs(h-.64)*.67);
if(druh==24.) pric=min(abs(dx-pul*.334),abs(h-.547)*.51);
if(druh==7. || druh==15.) {
  pric=sirka>.64 || sloupec<.55 ? abs(dx-pul*.33) : abs((uvOkna.x-.5)-pul*.18);
  if(sloupec>.62 || druh==15.)pric=min(pric,abs(h-.78)*.55);
  if(nahoda<.15 && blizko>.1 && h>.38+3.41*nahoda){
    sklo=mix(sklo,vec3(.49,.491,.462)*(.79+.21*cos(h*113.)),.72*blizko);
    svetlo*=.52;
  }
}
if(druh==10.) pric=min(dx,min(abs(h-.81)*.44,abs(dx-pul*.48)));
if(druh==17.) pric=min(abs(dx-.064),abs(h-.5)*.51);
if(druh==9.) pric=min(dx,abs(h-.47)*.33);
if(druh==25.) pric=losDomu<.5 ? dx : abs((uvOkna.x-.5)-pul*.24);
// Trojdílné okno s větracím křídlem, u menších domů dvoudílné.
if(druh==26.) pric=losDomu<.62 ? min(abs(dx-pul*.36),max(abs(h-.7)*.5,(dx-pul*.36)*4.)) : min(dx,abs(h-.72)*.6);
if(druh==27.) pric=min(abs(fract(.5+sx*3.)-.5)*.115,abs(fract(h*5.)-.5)*.115);
// Okno podle země: dělení z okna-zeme.js. Příčky jsou v podílech pole, tenké mají k ose přirážku.
if(deleniOkna>0 && !vyloha) {
  float naVysku=(vrchol-spodek)*metrPatra/metrPole, sirkaOkna=2.*pul*metrPole, l=fract(losDomu*67.3), X=uvOkna.x-.5;
  if(pole==1) pric=.36;
  // Posuvná křídla se uprostřed překrývají, široké okno má čtyři.
  else if(deleniOkna==1) pric=sirkaOkna>2.3 ? min(dx,abs(dx-pul*.5)) : dx;
  else if(deleniOkna==2) {
    // Výsuvné okno: vodorovný styk obou křídel, u části domů tabulky.
    pric=abs(h-.5)*naVysku;
    if(l<.42) { float n=l<.16 ? 3. : 2.; pric=min(pric,min(abs(fract((sx*.5+.5)*n+.5)-.5)*2.*pul/n,l<.16 ? abs(fract(h*4.+.5)-.5)*naVysku*.25 : 1.)+.01); }
  }
  else if(deleniOkna==3) { float n=l<.6 ? 3. : 4.; pric=min(dx,abs(fract(h*n+.5)-.5)*naVysku/n+.008); }
  else if(deleniOkna==4) {
    // Skleněné lamely po deseti centimetrech, každá je jinak nakloněná k obloze.
    float lamela=h*naVysku*metrPole/.1, vidno=1.-smoothstep(.02,.05,pixel);
    sklo*=1.+vidno*(.5*fract(lamela)-.25);
    sklo=mix(sklo,vec3(.045,.05,.05),vidno*.8*(1.-smoothstep(.06,.14,fract(lamela))));
    pric=sirkaOkna>1.05 ? dx : .36;
  }
  else if(deleniOkna==5) {
    float n=max(2.,floor(sirkaOkna/.42+.5)), m=max(2.,floor(naVysku*metrPole/.4+.5));
    pric=min(abs(fract((sx*.5+.5)*n+.5)-.5)*2.*pul/n,abs(fract(h*m+.5)-.5)*naVysku/m)+.0085;
  }
  else if(deleniOkna==6) pric=l<.45 || sirkaOkna<1. ? .36 : abs(X-pul*(l<.72 ? .3 : -.3));
  else if(deleniOkna==7) pric=dx;
  else pric=.36;
}
if(vyloha) pric=otevreno ? 1. : min(abs(dx-.157),abs(h-.805)*.66);
// Dřevěný sloupek s oběma křídly měří asi deset centimetrů.
float tloustka=druh==1. || druh==4. || druh==19. || druh==21. || vyloha ? .01 : druh==27. ? .009 : .016;
float mekce=max(.003,.6*sirkaPixelu);
float deleni=(1.-smoothstep(tloustka-mekce,tloustka+mekce,pric))*min(1.,tloustka/mekce)*(1.-smoothstep(90.,210.,dal));
zed=mix(sklo,ram,deleni);
// Natřený rám je hladký. Slabý lesk zároveň vypne sken omítky a cihel.
mapaLesku=mix(.84,.06,deleni);
float sviti=noc*rozsviceno*(1.-dalkove);
zarOkna+=teplotaSvetla
  *sviti*svetlo*(1.-deleni)*(.53+.33*h);
`;
