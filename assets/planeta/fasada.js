import { povrchStrechy } from './krytina.js?v=20d2c876';
import { okno } from './okna.js?v=20d2c876';
import { rozmery } from './ctvrt.js?v=20d2c876';
import { zdivo } from './ornament.js?v=20d2c876';

// Jedna síť se společným materiálem pro zdi, doplňky i povrchy ulic.
// Na střeše jsou souřadnice v metrech podél a napříč spádem.
// Na cestě je U normalizovaná šířka kolem -3/-4 a V délka od začátku trasy.
// -1 doplněk, -5 čára, -6 kámen, -7 dveře, -8 zábradlí, -9 markýza, -10 lucerna.
// Hodnoty pod -17 se používají pro podrobnosti přízemí a zahrad.
export const fasada=`
if (patro.x>=0. && dal<1640.) {
  float poleX=naStene.x, kodTypu=floor(naStene.z+.5);
  float druh=floor(mod(kodTypu,64.)*.5);
  float struktura=druh>=28. ? druh-27. : 0.;
  if(struktura>0.)druh=0.;
  // Příznaky slohu z modelu domu (sloh.js) a náhodné číslo společné celému domu.
  float znaky=floor(posunFoto.x*100.+.5), losDomu=clamp(posunFoto.y*.1,0.,.999);
  bool zabradliOken=mod(znaky,2.)>.5, okeniceDomu=mod(floor(znaky*.5),2.)>.5, oblouky=mod(floor(znaky*.25),2.)>.5;
  bool hladky=mod(floor(znaky*.125),2.)>.5, pruhy=mod(floor(znaky*.0625),2.)>.5, hrazdeni=znaky>31.5;
  float losOken=fract(losDomu*7.3), losBarev=fract(losDomu*23.7);
  float cisloPatra=naStene.y;
  float indexSkla=0.;
  float sirka, vyska;
  if (naStene.w>-.5) {
    // Tentýž kód jako v osazeni(), rozložený už ve vrcholu.
    float kod=floor(naStene.w+.5);
    sirka=.21+.1*mod(kod,8.);
    vyska=.21+mod(floor(kod/8.),8.)/11.;
    indexSkla=clamp(floor(kod/64.),0.,11.);
  } else {
    const vec2 rozmery[${rozmery.length}]=vec2[${rozmery.length}](${rozmery.map(r=>'vec2('+r[1]+','+r[2]+')').join(',')});
    vec2 zaklad=rozmery[int(clamp(druh,0.,${rozmery.length-1}.))];
    sirka=zaklad.x;
    vyska=zaklad.y;
  }
  vec2 modul=vec2(poleX,cisloPatra);
  vec2 klic=floor(modul), uvOkna=fract(modul);
  vec3 dxMisto=dFdx(misto), dyMisto=dFdy(misto);
  float dxU=dFdx(poleX), dyU=dFdy(poleX);
  float nahoda=hash2(klic);
  float sloupec=hash2(vec2(klic.x,11.));
  float dx=abs(uvOkna.x-.5), y=uvOkna.y;
  bool parter=klic.y==0.;
  bool zaber=poleX>468.;
  bool vstup=parter && kodTypu>63.5;
  bool pasObchodu=parter && mod(kodTypu,2.)>.5;
  bool vyloha=pasObchodu && !vstup;
  // V pásu výloh nesou čísla 25 až 27 druh provozovny.
  float provozovna=pasObchodu ? druh : 0.;
  if(pasObchodu && druh>24.5)druh=0.;
  bool moderni=druh==20. && sirka>.62;
  // Ozdoby kolem oken patří jen tam, kde okno je. V zemi, u dveří ani vedle průchodu není.
  bool sOknem=cisloPatra>0. && !vstup;
  bool zdobena=!zaber && (druh==6. || druh==11. || druh==20. && !moderni || druh==23.);
  // Okenice i rámy mají v celém domě stejnou barvu.
  bool rolety=!zaber && !vyloha && okeniceDomu;
  float pul=vyloha ? .409 : sirka*.5;
  float spodek=vyloha ? .105 : druh==4. ? .59 : (.96-vyska)*.56;
  float vrsek=spodek+(vyloha ? .685 : vyska);
  bool oblouk=oblouky && !vyloha && (druh==9. || parter && (druh==6. || druh==23. || druh==20. && !moderni));
  if ((oblouk || druh==27. && !vyloha) && !zaber) {
    float delka=max(.01,pul);
    float oblost=sqrt(max(0.,1.-dx*dx/(delka*delka)));
    vrsek-=(druh==27. ? .055 : min(vyska*.36,pul*.74))*(1.-oblost);
  }
  // Na dálku je rám menší než pixel. Stejná okna zůstávají rozsvícená
  // a jas se rozloží podle plochy okna v pixelu, i při otáčení kamery.
  float dalkove=smoothstep(360.,575.,dal);
  bool kancelar=druh==1. || druh==18. || druh==19. || druh==20.;
  // Večerní provoz kanceláří sdílí část podlaží. Záclony, obchody
  // a barevnost světla místností jsou herní detaily.
  float patroSvit=hash2(vec2(floor(klic.x*.16),klic.y+19.));
  float obsazeni=kancelar ? .52*nahoda+.48*patroSvit : nahoda;
  float rozsviceno=smoothstep(vyloha?.05:.53,vyloha?.37:.7,obsazeni);
  vec3 teplotaSvetla=kancelar ? mix(vec3(.64,.52,.33),vec3(.39,.496,.573),patroSvit) :
    mix(vec3(.88,.371,.12),vec3(.78,.596,.377),sloupec);
  vec2 velikostPixelu=fwidth(modul);
  if(dalkove>0. && cisloPatra>0. && !vstup) {
    vec2 filtr=clamp(.48*velikostPixelu,vec2(.015),vec2(.48));
    float svit=(1.-smoothstep(pul-filtr.x,pul+filtr.x,dx))*
      smoothstep(spodek-filtr.y,spodek+filtr.y,y)*(1.-smoothstep(vrsek-filtr.y,vrsek+filtr.y,y));
    float prumer=smoothstep(.6,1.8,max(filtr.x,filtr.y)*4.);
    float pokryti=2.*pul*max(.0,vrsek-spodek);
    float svetlo=mix(rozsviceno*svit,pokryti*(kancelar?.23:.36),prumer);
    float videt=dalkove*(1.-smoothstep(1120.,1640.,dal));
    totalEmissiveRadiance+=teplotaSvetla*svetlo*noc*videt;
    vec3 odlesk=kancelar?vec3(.105,.175,.235):vec3(.075,.106,.129);
    diffuseColor.rgb=mix(diffuseColor.rgb,odlesk,videt*mix(svit,pokryti,prumer)*.78);
  }
  if(dal<630.) {
  vec3 zed=diffuseColor.rgb;
  float blizko=1.-smoothstep(45.,160.,dal);

  // Vyblednutí a nečistoty držíme v metrech, sokl v měřítku podlaží.
  vec2 zdivo=vec2(modul.x,misto.y*.31);
  vec2 rastr=fwidth(zdivo);
  float zrno=1.-smoothstep(.007,.032,max(rastr.x,rastr.y));
  zed*=.902+.16*noise2(zdivo*2.7)+zrno*.15*(noise2(zdivo*96.)-.5);
  if(struktura>0. && zrno>0.){
    if(struktura==1.)zed*=1.+.27*zrno*(noise2(zdivo*39.)-.5);
    else if(struktura==4.){
      zed*=.93+zrno*(.13*cos(modul.x*131.)-.18*smoothstep(.90,.99,fract(modul.x*3.1)));
    }else {
      float pruh=struktura==2. ? misto.y*4.4 : modul.x*12.;
      zed*=1.+zrno*(.05*cos(pruh*6.283185)-.21*smoothstep(.86,.99,fract(pruh)));
    }
  }
  zed*=1.-blizko*.05*smoothstep(.56,.84,noise2(zdivo*vec2(17.,.86)));
  if (cisloPatra<.14) {
    float znecisteni=.55+.19*noise2(misto.xz*1.41);
    zed*=znecisteni*.85+.21*smoothstep(.05,.13,cisloPatra);
  }
  if (moderni) {
    if(dx>.415) zed*=dx>.444?1.08:.59;
    if(y<.08 || y>.931)zed*=y>.931?.46:1.04;
    if(parter && dx<.365 && y<.086)zed*=.18+.36*step(.291,fract(poleX*11.));
  } else if (druh==23.) {
    if(dx>.428) zed*=dx>.455 ? 1.16 : .67;
    if(y<.103) zed*=y<.042 ? 1.21 : .54;
    if(klic.y==1. && y>.86) zed*=y>.914 ? .582 : 1.18;
    if(sOknem && dx<pul+.061 && y>vrsek+.057 && y<vrsek+.128-.159*dx) zed=mix(zed,vec3(.864,.78,.681),.75);
  } else if (druh==25.) {
    // Novostavba: hladká omítka, spára u stropu a u části domů tmavá pole mezi okny.
    if(y<.018) zed*=.74;
    if(pruhy && sOknem && dx>pul && y>spodek && y<vrsek && mod(klic.x+step(.5,uvOkna.x),2.)<.5)
      zed=mix(zed,losBarev<.5 ? vec3(.052,.056,.06) : losBarev<.8 ? vec3(.21,.115,.055) : vec3(.36,.35,.33),.86);
    if(parter && losBarev>.4) zed*=.7;
  } else if (druh==26.) {
    // Činžák z let 1921 až 1960: škrábaná omítka, sokl a jedna římsa nad přízemím.
    zed*=.95+zrno*.22*(noise2(zdivo*vec2(61.,73.))-.5);
    if(cisloPatra<.31) zed*=.74;
    if(parter && y>.94) zed*=y>.965 ? 1.1 : .62;
    if(pruhy && dx<pul+.03 && y>vrsek+.02 && !parter) zed*=.94;
  } else if (druh==24.) {
    if(y>.86 || y<.066) zed*=.643;
    if(dx>.462) zed=mix(zed,vec3(.594,.526,.419),.48);
    if(sOknem && dx<pul && y>vrsek+.053 && y<vrsek+.117) {
      zed*=.29+.48*step(.713,fract((uvOkna.x-.5)*17.));
    }
  } else if (druh==18. || druh==19.) {
    // Pásy školních oken s vyšším parapetem a vodorovné kancelářské
    // průčelí. Mezi okny pokračují stejné hliníkové příčle.
    bool kancelar=druh==19.;
    if (sOknem && y>spodek-.037 && y<vrsek+.067) {
      zed=mix(zed,kancelar ? vec3(.034,.051,.056) : vec3(.27,.29,.26),.8);
      if (dx>.467) zed*=kancelar ? 1.53 : 1.17;
    }
    if (y>.93 || y<.03) zed*=y<.03 ? 1.22 : .54;
    if (!kancelar && dx>.481) zed*=.61;
  } else if (druh==20.) {
    if (dx>.405) zed*=dx>.446 ? 1.2 : .67;
    if (y<.108) zed*=y<.052 ? 1.24 : .54;
  } else if (druh==21.) {
    vec2 cihly=vec2(poleX*11.,misto.y*9.);
    cihly.x+=.5*mod(floor(cihly.y),2.);
    vec2 spary=abs(fract(cihly)-.5);
    zed*=.86+zrno*(.28*hash2(floor(cihly))-.27*smoothstep(.417,.478,max(spary.x,spary.y)));
    if (dx>.452 || y>.876) zed=mix(zed,vec3(.132,.043,.018),.72);
    if (y>.93) zed*=.42;
  } else if (druh==22.) {
    if(dx>.41 || y<.083 || y>.949) zed*=1.11;
    else zed*=.526+.41*smoothstep(.02,.58,1.-y);
  } else if (druh==1.) {
    zed=mix(zed,vec3(.112,.147,.175),.8);
    if (y<.03 || y>.965) zed*=.46;
  } else if (druh==2. || druh==11. || druh==27.) {
    if(druh==27.){
      // Pilíře mezi velkými okny a cihelný vlys pod stropem.
      if(dx>.415) zed*=dx>.43 ? 1.08 : .62;
      if(y>.9) zed*=y>.93 ? 1.05-.22*step(.5,fract(uvOkna.x*15.)) : .7;
    }
    vec2 cihly=vec2(poleX*11.,misto.y*12.);
    cihly.x+=.5*mod(floor(cihly.y),2.);
    vec2 spara=abs(fract(cihly)-.5);
    vec3 ci=zed*(.77+.44*hash2(floor(cihly)));
    ci=mix(ci,mix(vec3(.3,.265,.23),zed*1.35,.35),smoothstep(.425,.49,max(spara.y,spara.x*.946))*.85);
    // Jakmile je cihla menší než dva pixely, zůstane jen její průměrná barva.
    float jemnost=max(length(fwidth(vec2(poleX*11.,misto.y*12.))),.001);
    zed=mix(zed,ci,(1.-smoothstep(.28,.62,jemnost))*(1.-smoothstep(30.,75.,dal)));
    if (sOknem && dx<pul+.052 && y>vrsek+.01 && y<vrsek+.082) {
      zed*=.61+.28*step(.14,fract(poleX*29.));
    }
  } else if (druh==3.) {
    float tramy=misto.y*6.2;
    zed*=.84+.32*noise2(vec2(poleX*1.6,tramy*5.))-.27*smoothstep(.8,.98,fract(tramy));
    if (dx>.466) zed=mix(zed,vec3(.84,.788,.645),.65);
  } else if (druh==4.) {
    zed*=1.+.117*cos(poleX*163.)*blizko;
    if (cisloPatra<.29 || y>.94) zed*=.55;
  } else if (druh==7. || druh==15. || druh==10.) {
    if (y<.086) zed*=.61+.48*step(.027,y);
    if ((dx>.491 || y>.985) && !(druh==7. && hladky)) zed*=.69;
    if (druh==7. && !zaber) {
      // Barevné pruhy procházejí přes všechna podlaží a mají v celém domě jednu barvu.
      float dil=mod(klic.x+floor(losBarev*5.),5.);
      if(pruhy && dil<2.){
        vec3 nater=losBarev<.22 ? vec3(.63,.25,.11) : losBarev<.46 ? vec3(.68,.45,.13) : losBarev<.64 ? vec3(.25,.36,.19) :
          losBarev<.82 ? vec3(.2,.31,.41) : vec3(.33,.34,.34);
        zed=mix(zed,nater,hladky ? .7 : .4);
      }
      if(dx<pul+.044 && y>vrsek+.011 && y<vrsek+.059)zed*=.73;
      if(cisloPatra<.22 && dx<.169 && y>.067 && y<.148)
        zed*=.13+.39*step(.7,fract(uvOkna.x*19.));
    }
    if (druh==10.) {
      vec2 keramika=abs(fract(vec2(poleX*18.,misto.y*15.))-.5);
      zed*=1.-.23*zrno*smoothstep(.419,.489,max(keramika.x,keramika.y));
    }
  } else if (druh==9.) {
    zed*=.76+.35*noise2(zdivo*1.8);
    if (y>.9 && !parter) zed*=.67+.55*step(.957,y);
  } else {
    zed*=.70+.30*smoothstep(.012,.076,y);
    if (y>.956) zed*=y<.972 ? .48 : 1.15;
  }
  if (druh==16.) {
    if (y>.93 || y<.084) zed=mix(zed,vec3(.95,.86,.744),.78);
    if (dx<pul+.063 && y<vrsek+.066 && y>spodek-.07) zed=mix(zed,vec3(.95,.885,.726),.83);
  }
  if (zdobena) {
    if (parter) {
      vec2 bloky=vec2(poleX*2.61,y*7.);
      bloky.x+=.5*mod(floor(bloky.y),2.);
      float sparovani=smoothstep(.91,.993,max(fract(bloky.x),fract(bloky.y)));
      zed=mix(zed,vec3(.36,.291,.221),.36)*(.928-.37*sparovani*blizko);
    } else if (druh==6. && cisloPatra>1. && cisloPatra<1.17) {
      zed*=.83+.28*step(.089,y)-.33*step(.136,y);
    }
    if (druh==6. && !parter && dx<pul+.096 && y>vrsek+.042 && y<vrsek+.116-dx*.155) {
      zed=mix(zed,vec3(.85,.765,.626),.57)*(1.08-.41*step(.06,y-vrsek));
    }
  }
  if (hrazdeni && !zaber && cisloPatra>0. && !(parter && losDomu<.58)) {
    // Sloupky u oken a mezi poli, práh, paždíky a vzpěry. Rozměry v podílech pole a patra.
    float kresba=hash2(vec2(klic.x+3.,klic.y*5.+floor(losDomu*97.)));
    float u=uvOkna.x-.5, uOkna=pul+.052, w=.031;
    float tram=min(.5-dx-w*.8,abs(dx-uOkna)-w*.8);
    tram=min(tram,min(y-.052,.957-y));
    if(dx<uOkna+w) tram=min(tram,min(abs(y-spodek+.052),abs(y-vrsek-.05))-w*.72);
    float dole=clamp((y-.052)/max(.05,spodek-.104),0.,1.);
    if(dx<uOkna && y<spodek-.052 && kresba<.62) {
      // Ondřejský kříž, nebo šikmá vzpěra pod parapetem.
      float sikma=kresba<.36 ? abs(dx/uOkna-abs(2.*dole-1.)) : abs(.5+.5*u/uOkna-dole);
      tram=min(tram,(sikma-.13)*uOkna*.8);
    } else if(dx>uOkna) {
      float t=(dx-uOkna)/max(.05,.5-uOkna), v=(y-.052)/.905;
      if(kresba>.3) tram=min(tram,(abs(t-(kresba>.65 ? v*1.7 : (1.-v)*1.7))-.2)*.13);
    }
    float hrana=max(velikostPixelu.x,velikostPixelu.y)*.75+.003;
    vec3 drevo=losBarev<.52 ? vec3(.052,.032,.022) : losBarev<.8 ? vec3(.17,.05,.026) : vec3(.12,.083,.055);
    drevo*=.78+.5*noise2(vec2(misto.y*9.+u*31.,dx*57.));
    zed=mix(zed,drevo,1.-smoothstep(-hrana,hrana,tram));
  }
  if (druh==17. || cisloPatra<-.048) {
    // Místní lomový kámen na fasádě, případně kamenná podezdívka ve svahu.
    vec2 radky=vec2(modul.x*5.,misto.y*3.09);
    radky.x+=.53*mod(floor(radky.y),2.);
    vec2 spara=abs(fract(radky)-.5);
    float barvaKamene=.1*hash2(floor(radky));
    float malta=smoothstep(.417,.494,max(spara.y,spara.x*.94));
    zed=mix(zed,vec3(.31,.244,.191),cisloPatra<0. ? .62 : .28);
    zed*=.83+.24*hash2(floor(radky))-.34*malta*blizko+barvaKamene;
  }
  if (sOknem) {
    bool bezLemu=druh==1. || druh==7. || druh==25. || druh==26. || druh==27.;
    float lem=zdobena ? .046 : bezLemu ? .019 : .033;
    if (dx<pul+lem+.023 && y<spodek && y>spodek-.067) zed*=y<spodek-.044 ? .51 : 1.21;
    if (dx<pul+lem && y>spodek-lem && y<vrsek+lem) {
      float bile=druh==25. ? .42 : druh==27. ? .35 : druh==7. || druh==3. || druh==11. ? .95 : druh==9. || druh==21. ? .25 : .74;
      vec3 ram=vyloha || moderni || druh==1. || druh==10. || druh==19. ? vec3(.067,.08,.088) :
        losOken<bile ? vec3(.74,.725,.68) : druh==25. || druh==27. || losOken>.93 ? vec3(.052,.057,.061) : vec3(.159,.083,.04);
      zed=druh==1. ? vec3(.057,.074,.091) : druh==9. ? vec3(.49,.295,.171) :
          bezLemu ? zed*.93 : mix(zed,vec3(.823,.741,.593),zdobena ? .88 : .43);
      if (dx<pul+.019 && y>spodek-.019 && y<vrsek+.019) {
        zed=ram*.93;
        mapaLesku=.06;
        if (dx<pul && y>spodek && y<vrsek) {
          ${okno}
        }
      }
    } else if (rolety && dx<pul+.196 && dx>pul+.033 && y>spodek && y<vrsek) {
      // Lamely užší než dva pixely by v dálce zrnily, zůstane jejich průměr.
      float lamely=mix(.71+.31*smoothstep(0.,.29,fract(y*31.)),.97,smoothstep(.22,.55,velikostPixelu.y*31.));
      zed=(losBarev<.34 ? vec3(.024,.115,.075) : losBarev<.56 ? vec3(.15,.068,.031) : losBarev<.78 ? vec3(.19,.275,.31) : vec3(.6,.59,.55))*lamely;
      if (dx<pul+.049 || dx>pul+.18 || y<spodek+.023 || y>vrsek-.023) zed*=mix(.62,.88,smoothstep(.012,.04,max(velikostPixelu.x,velikostPixelu.y)));
    }
  }
  diffuseColor.rgb=mix(zed,diffuseColor.rgb,smoothstep(360.,630.,dal));
  }
} else if (patro.x < -100.) {
  ${povrchStrechy}
} else if (patro.x < -98.5) {
  // Svítilna zapuštěná do podhledu. Její odstup určuje i měkké
  // osvětlení obou stěn a svislých rámů bez dalších světel ve scéně.
  float s=patro.y,os=abs(mod(s+2.6,5.2)-2.6);
  vec3 tepla=vec3(1.,.772,.448);
  if(patro.x< -99.) {
    float k=abs((patro.x+99.24)/.048);
    float radius=length(vec2(k,os*.53));
    float spara=1.-smoothstep(.021,.055,2.6-os);
    float kabel=1.-smoothstep(.027,.047,k);
    float svetlo=exp(-k*k*1.1-os*os*.71);
    diffuseColor.rgb*=.87+.22*noise2(vec2(k,s)*4.3)-.32*kabel-.41*spara;
    totalEmissiveRadiance+=tepla*svetlo*.21;
    if(radius<.206){
      diffuseColor.rgb=vec3(.041,.039,.037);
      float sklo=1.-smoothstep(.147,.163,radius);
      totalEmissiveRadiance+=sklo*tepla*(1.71+noc*.42);
      mapaLesku=.48;
    }
  } else {
    float v=(patro.x+98.965)/.03;
    vec2 sour=vec2(s,v);
    float svetlo=exp(-.51*os*os-.44*v*v);
    vec3 nater=diffuseColor.rgb;
    if(v>1.91) {
      vec2 dlazdice=sour*vec2(1.65,3.54);
      dlazdice.x+=.5*mod(floor(dlazdice.y),2.);
      vec2 f=abs(fract(dlazdice)-.5);
      nater=mix(nater,vec3(.081,.095,.102),.67)*(.74+.31*hash2(floor(dlazdice)));
      nater*=1.+.33*smoothstep(.462,.499,max(f.x,f.y));
    }
    if(v<.121 || abs(v-1.91)<.051)nater*=v<.04 || v>1.91?.48:1.04;
    if(os>2.42)nater*=os>2.455?1.09:.51;
    nater*=.71+.28*noise2(sour*3.1)+.14*noise2(sour*57.);
    diffuseColor.rgb=nater*(.73+.27*smoothstep(.11,.41,v));
    totalEmissiveRadiance+=tepla*(.175*svetlo+.024);
  }
} else if (patro.x < -97.5) {
  float u=abs(fract((patro.x+98.)*10.)-.5),v=patro.y;
  float sirka=.12+.107*sin(v*6.28)+.047*cos(v*16.);
  if(v>.12 && v<.87 && u>sirka)discard;
  diffuseColor.rgb*=.72+.42*smoothstep(.22,1.,v);
} else if (patro.x < -96.5) {
  // Patro nad podloubím. Oblouková okna, klenáky a kamenné kuželky.
  float u=(patro.x+97.)*1.25, v=fract(patro.y), dx=abs(u);
  float t=length(vec2(u,(v-.65)*1.32));
  vec3 zed=diffuseColor.rgb*(.82+.24*noise2(vec2(u,v)*7.));
  if(v>.18 && (v<.65?dx:t)<.311) {
    vec2 sklo=vec2(u*10.,v*9.);
    if(min(abs(fract(sklo.x)-.5),abs(fract(sklo.y)-.5))<.055 || dx<.018 || abs(v-.65)<.023)
      zed=vec3(.086,.048,.022);
    else {
      zed=mix(vec3(.029,.033,.036),vec3(.157,.184,.198),v);
      totalEmissiveRadiance+=vec3(.188,.126,.049)*noc;
      mapaLesku=.51;
    }
  } else if(v>.146 && (v<.65?dx:t)<.39){
    zed*=.61+.62*step(.337,v<.65?dx:t);
    if(v>.65)zed*=.69+.38*step(.135,fract(atan((v-.65)*1.32,u)*4.));
  }
  if(v<.166 || v>.936)zed*=v<.086 || v>.965?1.19:.64;
  if(v>.14 && v<.272 && dx<.392 && abs(fract(u*12.)-.5)<.242+.13*sin(v*54.))
    zed=diffuseColor.rgb*1.17;
  if(abs(v-.272)<.016)zed=diffuseColor.rgb*1.16;
  diffuseColor.rgb=zed;
} else if (patro.x < -95.5) {
  // Žaluzie na strojovně. Na dálku nahradí drobné lamely střední jas.
  vec2 panel=vec2((patro.x+96.)/.78+.5,patro.y);
  vec2 okraj=abs(panel-.5);
  if(okraj.y<.373 && okraj.x<.4 && abs(panel.x-.5)>.02){
    float lamely=smoothstep(.04,.91,fract(panel.y*13.));
    diffuseColor.rgb*=mix(.18+.43*lamely,.39,smoothstep(27.,91.,dal));
  } else if(max(okraj.y,okraj.x)>.473)diffuseColor.rgb*=.71;
} else if (patro.x < -94.5) {
  // Litý beton s otvory po táhlech bednění a úzkou hlavicí.
  vec2 panel=vec2(patro.y*.41667,(patro.x+95.)*1.3158+.5);
  vec2 otisk=abs(fract(panel)-.5);
  float styk=1.-smoothstep(.0,.012,.5-otisk.x);
  float tmel=1.-smoothstep(.009,.017,length(otisk-vec2(.39,.28)));
  float zrno=noise2(vec2(patro.y*2.7,misto.y*3.1))+.48*noise2(misto.xy*14.);
  diffuseColor.rgb=mix(vec3(.348,.348,.334),diffuseColor.rgb,.52)*
    (.73+.3*zrno-.34*styk-.25*tmel-.29*smoothstep(.35,.47,otisk.y)+.11*step(.954,panel.y));
} else if (patro.x < -93.5) {
  // Jen u označené zdi. Hra skládá vlastní různobarevné tvary,
  // nezobrazuje žádnou cizí předlohu ani text z názvu místa.
  vec2 q=vec2(patro.y*.53,(patro.x+94.)*1.3158+.5);
  float zrno=noise2(q*12.);
  float okraj=smoothstep(.061,.135,min(q.y,1.-q.y)+.036*zrno);
  q.y+=.043*sin(6.7*q.x)+.008*zrno;
  q.x+=q.y*.24+.034*sin(16.*q.y);
  float pole=floor(q.x);
  vec2 t=vec2(fract(q.x)-.5,q.y-.53);
  float ton=hash2(vec2(pole,6.1));
  t.x+=(ton-.5)*t.y*.94;
  float tah=ton>.7?abs(abs(t.x)-.24+.32*t.y):abs(t.x+.19*sin((7.+ton*11.)*t.y+ton*12.));
  float obrys=ton<.32?abs(abs(t.x)+.72*abs(t.y)-.331):abs(length(t*vec2(1.1,.89+.34*ton))-.28);
  float znak=min(obrys,tah);
  if(ton>.24 && ton<.57)znak=min(znak,abs(t.y-.56*t.x+.08));
  vec3 barva=vec3(.46,.395,.355)+.34*cos(vec3(2.,.31,4.)+ton*5.91);
  vec3 nater=mix(barva.brg,vec3(.033,.021,.022),1.-smoothstep(.118,.131,znak));
  nater=mix(nater,barva,1.-smoothstep(.079,.086,znak));
  nater+=.23*smoothstep(.047,.06,znak)*(1.-smoothstep(.061,.073,znak));
  diffuseColor.rgb=mix(vec3(.084,.071,.061),nater,okraj)*(.81+.22*zrno+.13*noise2(q*142.));
} else if (patro.x < -92.5) {
  // Světlo majáku zesílí při přechodu směru paprsku přes pozorovatele.
  vec3 smerPaprsku=vec3(sin(casPovrchu*.78),0.,cos(casPovrchu*.78));
  vec3 kPozorovateli=normalize(vViewPosition)*mat3(viewMatrix);
  float majak=dot(kPozorovateli.xz,smerPaprsku.xz)/max(.01,length(kPozorovateli.xz));
  totalEmissiveRadiance+=vec3(1.,.823,.48)*(.43+3.1*smoothstep(.954,.999,majak))*(.16+noc);
} else if (patro.x < -91.5) {
  totalEmissiveRadiance+=vec3(.523,.32,.147)*noc;
  mapaLesku=.84;
} else if (patro.x < -90.5) {
  vec3 barvaZarovek=mix(vec3(1.34,.523,.19),vec3(.41,.70,1.36),smoothstep(.38,.72,diffuseColor.b));
  totalEmissiveRadiance+=barvaZarovek*noc;
} else if (patro.x < -89.5) {
  diffuseColor.rgb*=.87+.2*noise2(misto.xz*.53)+.14*(noise2(misto.xz*36.)-.5)*(1.-smoothstep(8.,30.,dal));
} else if (patro.x < -84.5) {
  // Schodiště metra. V lokálních osách měříme průsečík pohledu s
  // klesajícím ramenem, obložením boků a tmavým otvorem pod stropem.
  vec2 p=vec2(patro.y,(patro.x+85.)*4.6);
  vec2 d=dFdx(p),e=dFdy(p);
  vec2 u=dFdx(misto.xz)*e.y-dFdy(misto.xz)*d.y;
  u*=sign(d.x*e.y-d.y*e.x)/max(.0000001,length(u));
  vec2 v=mat2(u.x,-u.y,u.y,u.x)*(misto.xz-cameraPosition.xz)/max(.05,cameraPosition.y-misto.y);
  vec2 okraj=mix(vec2(0.,-1.15),vec2(4.74,1.15),step(vec2(0.),v));
  vec2 t=abs(okraj-p)/max(abs(v),vec2(.0001));
  float dno=.51*p.x/max(.0001,1.-.51*v.x);
  float hloubka=min(dno,min(t.x,t.y));
  vec2 q=p+v*hloubka;
  float b;
  if(hloubka>=dno){
    float schod=fract(q.x/.316);
    b=.199+.104*step(.81,schod)-.122*step(schod,.21);
    if(p.x<.193)b=.47;
  }else if(t.y<t.x){
    vec2 spary=abs(fract(vec2(q.x*2.,hloubka*4.))-.5);
    b=.151-.06*step(.464,max(spary.x,spary.y));
    if(abs(hloubka-.355)<.043)b=.47;
  }else b=.032;
  diffuseColor.rgb=vec3(.92,.97,1.)*b*exp(-.79*hloubka);
  totalEmissiveRadiance+=vec3(.25,.23,.17)*b*noc;
} else if (patro.x < -81.5) {
  float druh=-floor(patro.x+.5), x=patro.y, y=(patro.x+druh)*112.;
  float blizko=1.-smoothstep(.15,.55,fwidth(x));
  float hrana=1.-smoothstep(.17,.56,fwidth(x*6.8));
  if(y<.33){
    diffuseColor.rgb*=.47+.16*noise2(vec2(x,y)*16.);
  }else if(druh>=83. && (y<3.52 || druh==84. && y<7.77)){
    // Výlohy kolem vstupu mají společný rastr přes několik podlaží.
    // Na vzdálenou stranu budovy se tento pás nepřenáší.
    vec2 deska=vec2(x*.58,(y-.33)*.547);
    vec2 sp = abs(fract(deska)-.5);
    float jas=hash2(floor(deska));
    vec3 sklo=mix(vec3(.029,.052,.078),vec3(.183,.344,.414),smoothstep(.28,4.7,y));
    sklo+=vec3(.035,.05,.058)*noise2(misto.xz*.33+vec2(y*.18,.12));
    sklo*=.78+.38*jas;
    if(dal<160.){
      // Objekty ve výloze leží za sklem. Při chůzi před zasklením se
      // police vůči rámům posouvají, odraz oblohy zůstává na skle.
      vec2 u=dFdx(misto.xz)*dFdy(y)-dFdy(misto.xz)*dFdx(y);
      u*=sign(dFdx(x)*dFdy(y)-dFdy(x)*dFdx(y))/max(length(u),.0000001);
      vec3 pohled=normalize(misto-cameraPosition);
      float kolmo=abs(dot(vec2(-u.y,u.x),pohled.xz));
      vec2 vnitrni=vec2(x,y)+.98*vec2(dot(pohled.xz,u),pohled.y)/max(.26,kolmo);
      float den=1.-noc;
      float odraz=1.-smoothstep(.0,.91,kolmo);
      float vyhled=smoothstep(.02,.4,-pohled.y+.076);
      vec3 odlesk=vec3(.16,.29,.43)*(.4+.9*vyhled)*(.45+.55*den);
      if(vnitrni.y>.29 && vnitrni.y<3.19){
        float ulicka=fract(vnitrni.x*.14);
        float zaklad=hash2(vec2(floor(vnitrni.x*.14),9.));
        float stitek=step(.921,fract(vnitrni.y*2.35));
        vec3 pokoj=vec3(.332,.235,.147)*(.4+.38*zaklad);
        if(ulicka>.19 && ulicka<.84 && vnitrni.y<2.1){
          float odstin=hash2(floor(vnitrni*vec2(4.,2.35)));
          pokoj=mix(vec3(.038,.17,.13),vec3(.44,.14,.051),odstin)*(.61+odstin);
          pokoj=mix(pokoj,vec3(.4,.339,.23),stitek);
        }else if(vnitrni.y>2.91 && ulicka<.57) pokoj=vec3(.924,.79,.51);
        else pokoj*=.46;
        sklo=mix(sklo,pokoj,.49*kolmo*blizko);
      }
      sklo=mix(sklo,odlesk,.45*odraz+.15*vyhled);
    }
    float ram=smoothstep(.467,.49,max(sp.x,sp.y))*blizko;
    if(abs(y-3.84)<.29)ram=1.;
    diffuseColor.rgb=mix(sklo,vec3(.051,.064,.071),ram);
    mapaLesku=.84*(1.-ram);
    totalEmissiveRadiance+=vec3(.574,.428,.26)*(.41+.36*jas)*(1.-ram)*noc;
  }else{
    // Matně lakované plechové kazety, svislé prolisy a spáry po blocích.
    vec2 spoj=abs(fract(vec2(x*.375,y*.73))-.5);
    float lamela=cos(x*42.7);
    diffuseColor.rgb*=.94+.081*lamela*hrana-.38*smoothstep(.472,.497,max(spoj.x,spoj.y))*blizko;
    diffuseColor.rgb*=.9+.15*hash2(floor(vec2(x*.375,y*.73)))+.05*noise2(misto.xz+y*.27);
    if(y>3.51 && y<3.89)diffuseColor.rgb*=.38;
  }
} else if (patro.x < -80.5) {
  float sloupek=fract(patro.y*6.3);
  if(sloupek>.19 || dal>63.) discard;
  diffuseColor.rgb*=.68+1.6*sloupek;
} else if (patro.x < -75.5) {
  float typPovrchu=-floor(patro.x+.5);
  vec2 osa=vec2((patro.x+typPovrchu)*16.,patro.y);
  float zrnko=(noise2(misto.xz*45.)-.5)*(1.-smoothstep(7.,32.,dal));
  float vada=noise2(misto.xz*1.3)-.5;
  if(typPovrchu>=79.) {
    float sterk=step(79.5,typPovrchu);
    vec2 sut=osa*vec2(16.,23.);
    float kaminek=hash2(floor(sut+noise2(sut)))-.5;
    diffuseColor.rgb*=.98+.27*vada+.25*zrnko+.52*kaminek*(1.-.73*sterk)*(1.-smoothstep(6.,29.,dal));
  }else{
    bool dlazba=typPovrchu==76.;
    bool beton=typPovrchu==78.;
    vec2 kamen=osa*(beton?vec2(.7,.47):dlazba?vec2(4.5,7.5):vec2(6.7,7.3));
    if(!beton)kamen.x+=mod(floor(kamen.y),2.)*.5;
    vec2 f=abs(fract(kamen)-.5);
    float d=beton?max(f.x,f.y):dlazba?max(f.x,f.y*.97):pow(pow(f.x,5.)+pow(f.y,5.),.2);
    float blizko=1.-smoothstep(.15,.55,max(fwidth(kamen.x),fwidth(kamen.y)));
    float spara=smoothstep(beton?.473:.414,.495,d);
    float jas=(hash2(floor(kamen))-.5)*(beton?.12:.29);
    diffuseColor.rgb*=.956+.16*vada+.19*zrnko+blizko*(jas-.42*spara+.085*step(.385,d));
  }
} else if (patro.x < -74.5) {
  vec2 list=misto.xz+vec2(.31,.91)*misto.y;
  diffuseColor.rgb*=.64+.47*noise2(list*3.2)+.32*noise2(list*32.);
} else if (patro.x < -73.5) {
  // Prkna mola a příčné spáry, udané v metrech.
  float r=patro.y*5.3;
  float hrana=1.-smoothstep(.15,.55,fwidth(r));
  diffuseColor.rgb*=.91+.14*hash2(vec2(floor(r),5.))-.37*hrana*step(.91,fract(r));
} else if (patro.x < -72.5) {
  float pruh=mod(patro.y,11.);
  diffuseColor.rgb*=.94+.08*step(5.5,pruh)+.08*noise2(misto.xz*4.4);
} else if (patro.x < -71.5) {
  // Oka pletiva a sítě v brankách. Ze vzdálenosti zůstávají jen sloupky.
  vec2 osa=vec2(patro.y+misto.y,patro.y-misto.y)*8.;
  vec2 oko=abs(fract(osa)-.5);
  if(min(oko.x,oko.y)>.041 || dal>43.) discard;
} else if (patro.x < -70.5) {
  float lat=patro.y*6.8;
  if(fract(lat)<.17) discard;
  diffuseColor.rgb*=.83+.26*hash2(vec2(floor(lat),1.))+.11*noise2(vec2(lat*8.,misto.y*1.78));
} else if (patro.x < -69.5) {
  // Zářez mezi řadami sedadel.
  float s=fract(patro.y*1.94);
  diffuseColor.rgb*=1.-(1.-smoothstep(.12,.49,fwidth(patro.y)))*.32*step(.84,s);
} else if (patro.x < -49.5) {
  // Bezpečnostní prosklení ve výšce pod vazníky, spodní část stěny
  // zůstává chráněná proti nárazu míče. Jeden svislý rastr na celou halu.
  float pocet=floor(patro.y/8.);
  float x=(.5+(patro.x+50.)*1.25)*pocet;
  float y=mod(patro.y,8.)-4.;
  vec3 panel=diffuseColor.rgb;
  float sloup=abs(fract(x)-.5);
  float detail=1.-smoothstep(.06,.32,fwidth(x));
  float spoj=step(.94,fract(y*11.+.04));
  panel*=.941+detail*(.12*fract(x*17.)-.24*spoj);
  if(y<.128) panel*=.57;
  if(y>.47 && y<.555) panel=mix(panel,vec3(.039,.175,.237),.68);
  if(y>.613 && y<.912 && sloup<.46){
    float pricel=abs(fract((y-.613)*6.69)-.5);
    float ram=abs(fract((x-.5)*4.+.5)-.5);
    vec3 sklo=mix(vec3(.051,.118,.165),vec3(.39,.57,.62),.44+.36*noise2(vec2(x,y*4.)));
    panel=mix(sklo,vec3(.045,.065,.073),detail*max(step(.456,pricel),step(.46,ram)));
    mapaLesku=.84;
  }
  if(sloup>.466) panel*=sloup>.489 ? 1.22 : .54;
  diffuseColor.rgb=mix(panel,diffuseColor.rgb,smoothstep(338.,710.,dal));
} else if (patro.x < -48.5) {
  float stupen=patro.y*5.82;
  float hrana=1.-smoothstep(.17,.95,fwidth(stupen));
  diffuseColor.rgb*=.934+hrana*(.2*smoothstep(.44,.95,fract(stupen))-.41*step(.79,fract(stupen)));
} else if (patro.x < -47.5) {
  // Rozeta a kamenné pilířky ve štítě, ukotvené k reálné ose střechy.
  float x=(patro.x+48.)*2.5;
  float y=patro.y;
  float kraj=1.-abs(x)-y;
  vec3 kamen=diffuseColor.rgb;
  float pilir=abs(fract(x*4.5)-.5);
  kamen*=.81+.21*noise2(misto.xz+misto.y*.45);
  if(pilir>.38) kamen*=pilir>.438 ? 1.27 : .611;
  if(kraj<.096 || y<.052) kamen*=kraj<.027 || y<.028 ? 1.29 : .65;
  vec2 ozdoba=vec2(x,(y-.371)*2.22);
  float r=length(ozdoba);
  if (r<.37) {
    float paprsek=abs(cos(atan(ozdoba.y,ozdoba.x)*6.));
    bool zlato=r<.107 || (r>.228 && r<.266) || r>.318 || paprsek<.174;
    kamen=zlato ? vec3(.742,.47,.108) : vec3(.053,.081,.101);
    mapaLesku=zlato ? .49 : .21;
  }
  diffuseColor.rgb=kamen;
} else if (patro.x < -28.5) {
  if (dal<736.) {
    ${zdivo}
  }
} else if (patro.x < -27.5) {
  vec2 tabulka=vec2((patro.x+28.)*2.5,patro.y-.5);
  float ram=max(abs(tabulka.x),abs(tabulka.y));
  float znak=length(tabulka*vec2(1.43,1.));
  if (ram>.446 || abs(znak-.307)<.021 || abs(znak-.228)<.014 ||
      max(abs(tabulka.x)*1.78,abs(tabulka.y))<.087) {
    diffuseColor.rgb=vec3(.764,.54,.207);
    mapaLesku=.455;
  }
  if (ram>.485) diffuseColor.rgb=vec3(.085,.061,.035);
  totalEmissiveRadiance+=diffuseColor.rgb*.43*noc;
} else if (patro.x < -26.5) {
  float prkno=(misto.x*.92+misto.z*.81)*6.52;
  float hrana=smoothstep(.904,.992,fract(prkno));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.109,.063),.72)
    *(.784+.369*hash2(vec2(floor(prkno),.112))-.39*hrana);
  if (fract(misto.y*.52)<.06) diffuseColor.rgb*=.5;
} else if (patro.x < -25.5) {
  // Lemování šikmin a dvojice větracích otvorů ve štítě.
  float x=abs(patro.x+26.)*5., y=patro.y;
  float kraj=1.-x-y;
  if(kraj<.068 || y<.049) diffuseColor.rgb=vec3(.84,.777,.634);
  if(kraj<.021 || abs(y-.098)<.014) diffuseColor.rgb*=.57;
  if (y>.9 || (abs(x-.45)<.022 && y<.425)) diffuseColor.rgb=vec3(.84,.774,.631);
  float venec=length(vec2(x,y-.648));
  if (abs(venec-.092)<.019 || abs(venec-.051)<.009) diffuseColor.rgb=vec3(.87,.81,.663);
  if(abs(x-.214)<.091 && y>.226 && y<.517) {
    diffuseColor.rgb=vec3(.91,.829,.671);
    if(abs(x-.214)<.062 && y>.26 && y<.47) {
      diffuseColor.rgb=vec3(.082,.066,.059)*(.48+.52*step(.48,fract(y*26.)));
    }
  }
} else if (patro.x < -24.5) {
  vec2 m=vec2((misto.x+misto.z)*5.1,patro.y*3.);
  vec2 dil=fract(m);
  diffuseColor.rgb*=.87+.22*dil.y+.12*cos(dil.x*6.283)+.22*(hash2(floor(m))-.5)
    -.28*smoothstep(.82,.99,dil.y);
  mapaLesku=.08;
} else if (patro.x < -20.5) {
  float material=-floor(patro.x+.5);
  float x=(patro.x+material)*2.5;
  float y=patro.y;
  float dx=abs(x);
  vec3 kridlo=diffuseColor.rgb;
  if (material==23.) {
    // Vrata se segmenty a vedením po stranách.
    float s=fract(misto.y*6.9);
    kridlo*=.76+.22*s-.49*step(.91,s)+.11*noise2(misto.xz*4.4);
    if (y<.08 || dx>.472) kridlo*=.51;
    if (dx<.073 && abs(y-.34)<.017) kridlo=vec3(.039);
    mapaLesku=.27;
  } else {
    bool prosklene=material==22.;
    bool kostel=material==24.;
    float kraj=kostel ? .939-.26*(1.-sqrt(max(0.,1.-4.*dx*dx))) : .934;
    float sparovani=abs(dx-.249);
    kridlo*=.88+.21*noise2(vec2(x*191.,y*3.7));
    if (y>kraj && kostel) {
      kridlo=vec3(.55,.416,.281)*(.83+.17*step(.046,fract(atan(y-.672,x)*5.)));
    } else if (dx>.447 || y>kraj || y<.062) {
      kridlo*=.56;
    } else if (dx<.008) {
      kridlo*=.17;
    } else if (kostel) {
      kridlo*=.84+.19*step(.094,fract(x*19.));
      if ((abs(y-.21)<.014 || abs(y-.63)<.014) && dx>.16) kridlo=vec3(.022,.021,.017);
    } else if (prosklene || y>.497) {
      if (sparovani<.202 && abs(y-.777)>.017 && abs(y-.437)>.035) {
        vec3 pohled=normalize(vViewPosition)*mat3(viewMatrix);
        float nebe=smoothstep(-.24,.49,-pohled.y+.06*y);
        kridlo=mix(vec3(.032,.066,.074),vec3(.29,.397,.482),nebe);
        kridlo*=.61+.28*smoothstep(.1,.77,y)+.13*noise2(vec2(x,y)*8.);
        totalEmissiveRadiance+=vec3(.57,.311,.122)*noc*(prosklene ? .85 : .49)*(.42+.57*y);
        mapaLesku=.78;
      }
    } else if (sparovani<.17 && y>.117 && y<.412) {
      float uvnitr=min(.17-sparovani,min(y-.117,.412-y));
      kridlo*=uvnitr<.021 ? 1.41 : uvnitr<.043 ? .41 : .85;
    }
    if (abs(dx-.063)<.013 && abs(y-.43)<(prosklene ? .121 : .042)) {
      kridlo=vec3(.66,.411,.13);
      mapaLesku=.96;
    }
  }
  diffuseColor.rgb=kridlo;
} else if (patro.x < -19.5) {
  float tyc=abs(fract((misto.x+misto.z*.71)*6.7)-.5);
  if (tyc>.317 || patro.y>.98-tyc*.31) discard;
  diffuseColor.rgb*=.85+.22*noise2(misto.xz*71.)-.22*step(.24,tyc);
} else if (patro.x < -18.5) {
  vec2 vzor=vec2((patro.x+19.)*19.,patro.y);
  if (length(fract(vzor)-.5)>.36) discard;
  diffuseColor.rgb*=.74+.39*hash2(floor(vzor));
} else if (patro.x < -17.5) {
  vec2 listy=vec2((misto.x+misto.z*.71)*14.,misto.y*15.);
  float zrno=noise2(listy);
  if (patro.y>.64+zrno*.49) discard;
  diffuseColor.rgb*=.44+.79*zrno+.42*patro.y+.29*hash2(floor(listy*2.7));
} else if (patro.x < -15.5) {
  // Orientační tabulka jízdního řádu bez fiktivních názvů nebo časů.
  float x = abs(patro.x+16.)*4., y = patro.y;
  if (x>.918 || y<.03 || y>.97) diffuseColor.rgb = vec3(.08,.091,.102);
  else if (y>.81) diffuseColor.rgb = vec3(.013,.109,.338);
  else if (x<.81 && y>.1 && fract(y*16.) < .29) diffuseColor.rgb *= .32;
} else if (patro.x < -14.5) {
  // Piktogram autobusu.
  float x = abs(patro.x+15.)*4., y = patro.y;
  if (x>.92 || y<.04 || y>.96 || (x<.78 && y>.11 && y<.89)) diffuseColor.rgb = vec3(.86,.87,.82);
  if (x<.48 && y>.23 && y<.79) {
    diffuseColor.rgb = vec3(.016,.038,.061);
    if (x<.4 && y>.45 && y<.67) diffuseColor.rgb = vec3(.84);
    if (abs(x-.31)<.067 && y>.301 && y<.36) diffuseColor.rgb = vec3(.94,.88,.64);
  }
  if (abs(x-.31)<.075 && y>.17 && y<.24) diffuseColor.rgb = vec3(.018);
} else if (patro.x < -9.5) {
  totalEmissiveRadiance += vec3(1.34,.83,.31) * noc;
} else if (patro.x < -8.5) {
  if (fract(patro.y * 3.) < .36) diffuseColor.rgb = vec3(.87,.774,.62);
} else if (patro.x < -7.5) {
  if (fract(patro.y * 7.) > .18) discard;
} else if (patro.x < -6.5) {
  diffuseColor.rgb *= .79 + .29*noise2(vec2(patro.y*79.,misto.y*3.1));
  if (fract(patro.y * 4.2) < .045) diffuseColor.rgb *= .55;
} else if (patro.x < -5.5) {
  if (dal < 130.) {
    vec2 kvadr = vec2((misto.x + misto.z) * .64, misto.y * 1.8);
    kvadr.x += .5 * mod(floor(kvadr.y), 2.);
    vec2 hrana = abs(fract(kvadr)-.5);
    float jas = .17 * (hash2(floor(kvadr)) - .5) + .09 * (noise2(kvadr*9.) - .5);
    jas -= .24 * smoothstep(.44,.49,max(hrana.x,hrana.y));
    diffuseColor.rgb *= 1. + jas * (1.-smoothstep(45.,130.,dal));
  }
} else if (patro.x < -4.5) {
  if (fract(patro.y / 5.) > .56) discard;
  diffuseColor.rgb *= .81 + .19*noise2(misto.xz*43.);
} else if (dal < 140. && patro.x < -2.5) {
  float zmena = 0.;
  float zrno = (noise2(misto.xz * 35.) - .5) * (1.-smoothstep(8.,34.,dal));
  if (patro.x < -3.5) {
    vec2 m = vec2((patro.x+4.)*12.,patro.y*2.2);
    m.x += .5 * mod(floor(m.y), 2.);
    vec2 okraj = abs(fract(m)-.5);
    zmena = hash2(floor(m))*.18 - .09 - .26 * smoothstep(.425,.49,max(okraj.x,okraj.y)) + .29*zrno;
  } else {
    float bok = abs(patro.x+3.)*4.;
    float kola = smoothstep(.0,.11,min(abs(bok-.28),abs(bok-.71)));
    zmena = zrno*.51 + .23*(noise2(misto.xz*.78)-.5) + .085*kola - .06;
    zmena -= .27*smoothstep(.84,1.,bok);
    zmena += .093*smoothstep(.91,.95,bok);
  }
  diffuseColor.rgb *= 1. + zmena * (1. - smoothstep(52.,140.,dal));
}`;
