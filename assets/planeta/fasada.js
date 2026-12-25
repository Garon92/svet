import { kresbaObrubniku } from './znaceni.js?v=ee586d93';
import { povrchStrechy } from './krytina.js?v=ee586d93';
import { okno } from './okna.js?v=ee586d93';
import { rozmery } from './ctvrt.js?v=ee586d93';
import { parapetKod } from './parapet.js?v=ee586d93';
import { MALA_SIRKA, MALA_VYSKA } from './slepa-pole.js?v=ee586d93';
import { kresbaDveri } from './dvere.js?v=ee586d93';
import { zdivo } from './ornament.js?v=ee586d93';
import { kresbaChodniku } from './dlazba.js?v=ee586d93';
import { metryZdi, razZdi, doplnkyZdi } from './mistni-raz.js?v=ee586d93';
import { kresbaSypke } from './sypke-cesty.js?v=ee586d93';
import { kresbaPlotu } from './plot-kresba.js?v=ee586d93';
import { otvorBalkonu, predekBalkonu, dalkaBalkonu } from './balkony.js?v=ee586d93';

const c = v => Number.isInteger(v) ? v+'.' : String(v);
// Kolik pixelu kryje vodorovný pás u stropní desky (podíl patra, záporný leží pod stropem)
// a svislý pás podle vzdálenosti od kraje pole. Kolem hrany tak nevznikají schody.
const vPatre=(a,b)=>`pas(${c(a)},${c(b)},rozhrani,hrana.y)`;
const odKraje=(a,b)=>`pas(${c(a)},${c(b)},kraj,hrana.x)`;
// Římsa vystupující o kus před zeď. Sama je světlejší a pod sebe vrhá stín podle výšky slunce.
const rimsa=(a,b,vystup,jas=.07)=>`{
      float k_=${vPatre(a,b)};
      zed*=1.+${c(jas)}*k_;
      primeSvetlo*=1.-kryje*(1.-k_)*stinPasu(${c(a)},${c(b)},rozhrani,kSlunci.y*${c(vystup)}/metrPatra,hrana.y);
      rozptylene*=1.-.34*kryje*(1.-k_)*pas(${c(+(a-.022).toFixed(3))},${c(a)},rozhrani,hrana.y);
    }`;
// Totéž pro svislý pilíř na hranici polí. Stín padá na stranu odvrácenou od slunce.
const pilir=(pul,vystup,jas=.05)=>`{
      float k_=${odKraje(-pul,pul)};
      zed*=1.+${c(jas)}*k_;
      primeSvetlo*=1.-.8*kryje*(1.-k_)*stinPasu(-${c(pul)},${c(pul)},uvOkna.x-step(.5,uvOkna.x),kSlunci.x*${c(vystup)}/metrPole,hrana.x);
      rozptylene*=1.-.2*kryje*${odKraje(pul,+(pul+.018).toFixed(3))};
    }`;

// Jedna síť se společným materiálem pro zdi, doplňky i povrchy ulic.
// Na střeše jsou souřadnice v metrech podél a napříč spádem.
// Na cestě je U normalizovaná šířka kolem -3/-4 a V délka od začátku trasy.
// -1 doplněk, -5 čára, -6 kámen, -7 dveře, -8 zábradlí, -9 markýza, -10 lucerna.
// Hodnoty pod -17 se používají pro podrobnosti přízemí a zahrad.
export const fasada=`
  float sparaChodniku=0., skenPlotu=0., silaSterku=1.;
if (patro.x>=0. && dal<1640.) {
  float poleX=naStene.x, kodTypu=floor(naStene.z+.5);
  float druh=floor(mod(kodTypu,64.)*.5);
  float struktura=druh>=28. ? druh-27. : 0.;
  if(struktura>0.)druh=0.;
  // Příznaky slohu z modelu domu (sloh.js) a náhodné číslo společné celému domu.
  float znaky=floor(posunFoto.x*100.+.5), losDomu=posunFoto.y*.1, kodOkna=floor(losDomu+.0004);
  // Tisíce nesou dělení a rám okna podle země (okna-zeme.js), zbytek je náhodné číslo domu.
  losDomu=clamp(floor((losDomu-kodOkna)*1000.+.5),0.,999.)*.001;
  int ramOkna=int(kodOkna<-.5 ? kodOkna+64. : kodOkna), deleniOkna=ramOkna%9;
  ramOkna/=9;
  // Nad bity slohu je kód prázdných a malých polí (slepa-pole.js).
  int kodPoli=int(znaky*.0078125);
  znaky-=128.*float(kodPoli);
  bool zabradliOken=mod(znaky,2.)>.5, okeniceDomu=mod(floor(znaky*.5),2.)>.5, oblouky=mod(floor(znaky*.25),2.)>.5;
  bool hladky=mod(floor(znaky*.125),2.)>.5, pruhy=mod(floor(znaky*.0625),2.)>.5;
  bool hrazdeni=mod(floor(znaky*.03125),2.)>.5, kostra=znaky>63.5;
  // Obklad obyčejného domu (stavivo-kraje.js): 1 režné cihly, 2 prkna, 3 kámen. Tvar oken zůstává podle domu.
  float obklad=kostra ? mod(floor(znaky*.25),4.) : 0.;
  if(obklad>.5) oblouky=hladky=pruhy=hrazdeni=kostra=false;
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
  // Rozdíl sousedních pixelů má zblízka chybu i deset procent. Stačí na volbu jemnosti
  // vzorů, ale nesmí z něj vycházet rozměr okna (mira-sten.js).
  vec3 dxMisto=dFdx(misto), dyMisto=dFdy(misto);
  float dxU=dFdx(poleX), dyU=dFdy(poleX), dxV=dFdx(cisloPatra), dyV=dFdy(cisloPatra);
  ${otvorBalkonu}
  vec2 modul=vec2(poleX,cisloPatra);
  vec2 klic=floor(modul), uvOkna=fract(modul);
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
  float druhOken=druh;
  if(obklad>.5)druh=obklad<1.5 ? 2. : obklad<2.5 ? 3. : 17.;
  bool moderni=druh==20. && sirka>.62;
  // Ozdoby kolem oken patří jen tam, kde okno je. V zemi, u dveří ani vedle průchodu není.
  int pole=zasahB>1 ? 2 : kodPoli==0 || vyloha || zaber ? 0 : druhPole(klic,kodPoli);
  bool sOknem=cisloPatra>0. && !vstup && pole!=2;
  bool zdobena=!zaber && (druh==6. || druh==11. || druh==20. && !moderni || druh==23.);
  // Okenice i rámy mají v celém domě stejnou barvu.
  bool rolety=!zaber && !vyloha && okeniceDomu && deleniOkna!=8;
  float pul=vyloha ? .409 : sirka*.5;
  ${parapetKod}
  if(pole==1){ pul*=${MALA_SIRKA}; spodek=vrsek-vyska*${MALA_VYSKA}; }
  bool oblouk=oblouky && !vyloha && (druh==9. || parter && (druh==6. || druh==23. || druh==20. && !moderni));
  // Klenutý otvor je u krajů nižší než uprostřed.
  float vrchol=vrsek, klenba=(oblouk || druh==27. && !vyloha) && !zaber ? (druh==27. ? .055 : min(vyska*.36,pul*.74)) : 0.;
  vrsek-=klenuti(dx,pul,klenba);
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
  vec2 velikostPixelu=vec2(abs(dxU)+abs(dyU),abs(dxV)+abs(dyV));
  if(dalkove>0. && cisloPatra>0. && !vstup) {
    vec2 filtr=clamp(.48*velikostPixelu,vec2(.015),vec2(.48));
    float svit=(1.-smoothstep(pul-filtr.x,pul+filtr.x,dx))*
      smoothstep(spodek-filtr.y,spodek+filtr.y,y)*(1.-smoothstep(vrsek-filtr.y,vrsek+filtr.y,y));
    float prumer=smoothstep(.6,1.8,max(filtr.x,filtr.y)*4.);
    float pokryti=2.*pul*max(.0,vrsek-spodek)*(1.-float(kodPoli&15)*.0625);
    if(pole==2) svit=0.;
    float svetlo=mix(rozsviceno*svit,pokryti*(kancelar?.23:.36),prumer);
    float videt=dalkove*(1.-smoothstep(1120.,1640.,dal));
    totalEmissiveRadiance+=teplotaSvetla*svetlo*noc*videt;
    vec3 odlesk=kancelar?vec3(.105,.175,.235):vec3(.075,.106,.129);
    diffuseColor.rgb=mix(diffuseColor.rgb,odlesk,videt*mix(svit,pokryti,prumer)*.78);
    ${dalkaBalkonu}
  }
  if(dal<630.) {
  vec3 zed=diffuseColor.rgb, zarPredB=totalEmissiveRadiance;
  float blizko=1.-smoothstep(45.,160.,dal);
  ${metryZdi}
  // Šířka pixelu v podílech pole a patra, vzdálenost od stropní desky, od kraje pole a od osy okna.
  vec2 hrana=clamp(vec2(length(vec2(dxU,dyU)),length(vec2(dxV,dyV))),vec2(1.e-5),vec2(1.));
  float rozhrani=y-step(.5,y), strop=floor(cisloPatra+.5), kraj=.5-dx, odOsy=uvOkna.x-.5;
  // O kolik metrů ustoupí po zdi stín předmětu, který vystupuje o metr. V noci svítí měsíc proti slunci.
  vec3 kSvetlu=slunce.y<0. ? -slunce : slunce;
  vec2 kSlunci=clamp(vec2(dot(podel,kSvetlu),kSvetlu.y)/max(.12,dot(nZdi,kSvetlu)),vec2(-4.),vec2(4.));
  float kryje=1.-smoothstep(150.,330.,dal);

  // Omítka v metrech: mapy po dešti a tahy hladítkem ze společné textury, která se v dálce
  // sama zprůměruje. Druhý vzorek je protažený svisle pro stékance. Každý dům má jinou část.
  vec2 naPlose=vec2(podelZdi,misto.y), zdivo=vec2(modul.x,misto.y*.31), dxZdi=vec2(dot(podel,dxMisto),dxMisto.y), dyZdi=vec2(dot(podel,dyMisto),dyMisto.y);
  const vec2 svisly=vec2(.23,.019);
  vec3 mapy=textureGrad(zrno,naPlose*.085+losDomu*vec2(7.3,3.1),dxZdi*.085,dyZdi*.085).rgb;
  vec3 stopy=textureGrad(zrno,naPlose*svisly+losDomu*vec2(5.7,9.1),dxZdi*svisly,dyZdi*svisly).rgb;
  bool zdena=druh==2. || druh==3. || druh==4. || druh==9. || druh==11. || druh==17. || druh==21. || druh==27. || kostra;
  bool omitnuta=!zdena && druh!=1. && druh!=5. && druh!=18. && druh!=19. && struktura==0.;
  bool stukPrizemi=druh==11. && parter && losBarev<.4;
  // Natřená prkna a plech jsou hladké, zrno omítky by z nich udělalo krepový papír.
  zrnoZdi=stukPrizemi ? .16 : druh==3. || druh==4. || struktura>1.5 ? .1 : zdena || struktura>0. ? 1. : druh==1. ? .1 : .16+.84*pow(fract(losDomu*61.7),3.);
  zed*=.985+.17*(mapy.r-.5)-.07*blizko*smoothstep(.55,.8,stopy.r);
  float jemne=1.-smoothstep(.02,.1,pixel);
  if(struktura>0. && jemne>0.){
    if(struktura==1.)zed*=1.+.27*jemne*(noise2(zdivo*39.)-.5);
    else if(struktura==4.){
      zed*=.93+jemne*(.13*cos(modul.x*131.)-.18*smoothstep(.90,.99,fract(modul.x*3.1)));
    }else {
      float pruh=struktura==2. ? misto.y*4.4 : modul.x*12.;
      zed*=1.+jemne*(.05*cos(pruh*6.283185)-.21*smoothstep(.86,.99,fract(pruh)));
    }
  }
  bool nateraSokl=omitnuta && !zaber && !pasObchodu && !zdobena && druh!=10. && !(hrazdeni && losDomu>=.58) && fract(losDomu*53.3)<.86;
  if (cisloPatra<.6) {
    if(nateraSokl){
      // Sokl: beton, nebo tmavší nátěr v barvě domu. Jeho horní hrana je o kousek předsazená.
      float vys=min(((druh==7. ? .52 : .26)+.4*fract(losDomu*71.1))/metrPatra,spodek-.085), k_=nad(cisloPatra,vys,hrana.y);
      vec3 barva=fract(losDomu*53.3)<.4 ? vec3(.3,.288,.265) : zed*.62;
      zed=mix(zed,barva*(1.+.3*(mapy.g-.5)),k_);
      zed*=1.+.2*pas(vys-.008,vys,cisloPatra,hrana.y);
    }
    // Ostřik od země. Nahoře nerovný, u chodníku nejsilnější.
    float ostrik=exp(-max(0.,cisloPatra*metrPatra)*4.)*(.25+.9*mapy.r);
    zed*=1.-(omitnuta || druh==5. ? .3 : .22)*ostrik;
  }
  if (moderni) {
    ${pilir(.056,.1)}
    ${rimsa(-.069,0,.12,.04)}
    if(parter && sOknem) zed*=1.-pas(-.365,.365,odOsy,hrana.x)*pas(0.,.086,y,hrana.y)*(.82-.36*pulsy(.291,poleX*11.,hrana.x*11.));
  } else if (druh==23.) {
    if(losBarev<.6) ${pilir(.045,.06,.13)}
    if(strop<2. || losBarev<.3) ${rimsa(-.02,.042,.14,.11)}
    if(strop==2.) ${rimsa(-.14,-.086,.2,.1)}
    float patroPalace=floor(cisloPatra);
    if(sOknem && patroPalace>.5) {
      // Hlavní patro má nad okny štíty, trojúhelníkové nebo obloukové, vyšší patra jen rovnou římsu.
      float sir=pul+.061, d=min(1.,dx/sir), dole=vrsek+.052, tl=.021, sirka_=pas(-sir,sir,odOsy,hrana.x);
      float stitu=step(patroPalace,1.5)*step(dole+.15,1.), tvar=losBarev<.45 ? sqrt(max(0.,1.-d*d)) : losBarev<.72 && mod(klic.x,2.)<.5 ? sqrt(max(0.,1.-d*d)) : 1.-d;
      float vrch=dole+tl+.082*tvar*stitu, pole_=stitu*sirka_*pas(dole+tl,vrch,y,hrana.y);
      float k_=max(sirka_*pas(dole,dole+tl,y,hrana.y),stitu*sirka_*pas(vrch,vrch+tl*1.25,y,hrana.y));
      zed=mix(zed,vec3(.864,.78,.681),.7*k_);
      primeSvetlo*=1.-.85*kryje*(1.-k_)*sirka_*pas(dole-kSlunci.y*.14/metrPatra,dole,y,hrana.y);
      primeSvetlo*=1.-.85*kryje*(1.-k_)*pole_*pas(vrch-kSlunci.y*.1/metrPatra,vrch,y,hrana.y);
      rozptylene*=1.-.22*kryje*(1.-k_)*pole_;
    }
  } else if (druh==25.) {
    // Novostavba: hladká omítka, spára u stropu a u části domů tmavá pole mezi okny.
    zed*=1.-.26*${vPatre(0,.012)};
    if(pruhy && sOknem && mod(klic.x+step(.5,uvOkna.x),2.)<.5)
      zed=mix(zed,losBarev<.5 ? vec3(.052,.056,.06) : losBarev<.8 ? vec3(.21,.115,.055) : vec3(.36,.35,.33),
        .86*(1.-pas(-pul,pul,odOsy,hrana.x))*pas(spodek,vrsek,y,hrana.y));
    if(losBarev>.4) zed*=1.-.3*nad(cisloPatra,1.,hrana.y);
  } else if (druh==26.) {
    // Činžák z let 1921 až 1960: škrábaná omítka, sokl a jedna římsa nad přízemím.
    float drobne=ostre(pixel*70.);
    zed*=.955;
    if(drobne>0.) zed*=1.+.13*drobne*(noise2(naPlose*70.)-.5);
    if(strop==1.) ${rimsa(-.035,-.004,.08,.08)}
  } else if (druh==24.) {
    zed*=1.-.357*${vPatre(-.14,.066)};
    zed=mix(zed,vec3(.594,.526,.419),.48*${odKraje(-.038,.038)});
    if(sOknem) zed*=1.-pas(-pul,pul,odOsy,hrana.x)*pas(vrsek+.053,vrsek+.117,y,hrana.y)*(.71-.48*pulsy(.713,odOsy*17.,hrana.x*17.));
  } else if (druh==18. || druh==19.) {
    // Pásy školních oken s vyšším parapetem a vodorovné kancelářské
    // průčelí. Mezi okny pokračují stejné hliníkové příčle.
    bool kancelar=druh==19.;
    if (sOknem) {
      float k_=pas(spodek-.037,vrsek+.067,y,hrana.y);
      zed=mix(zed,(kancelar ? vec3(.034,.051,.056) : vec3(.27,.29,.26))*(1.+(kancelar ? .53 : .17)*${odKraje(-.033,.033)}),.8*k_);
    }
    zed*=1.+.22*${vPatre(0,.03)}-.46*${vPatre(-.07,0)};
    if (!kancelar) zed*=1.-.39*${odKraje(-.019,.019)};
  } else if (druh==20.) {
    // Úřad nebo škola z přelomu století. Pilastry a římsu v každém patře má jen část z nich.
    if(losBarev<.45) ${pilir(.054,.07,.13)}
    if(strop<2. || losBarev<.25) ${rimsa(-.012,.052,.12,.1)}
  } else if (druh==21.) {
    vec2 cihly=vec2(poleX*11.,misto.y*9.);
    cihly.x+=.5*mod(floor(cihly.y),2.);
    vec2 spary=abs(fract(cihly)-.5);
    zed*=.86+jemne*(.28*hash2(floor(cihly))-.27*smoothstep(.417,.478,max(spary.x,spary.y)));
    zed=mix(zed,vec3(.132,.043,.018),.72*max(${odKraje(-.048,.048)},${vPatre(-.124,0)}));
    zed*=1.-.58*${vPatre(-.07,0)};
  } else if (druh==22.) {
    // Pavlač: za sloupky a zábradlím leží ve stínu stropu zapuštěná zeď.
    float k_=max(${odKraje(-.09,.09)},${vPatre(-.051,.083)});
    zed*=mix(.526+.41*smoothstep(.02,.58,1.-y),1.11,k_);
  } else if (druh==1.) {
    zed=mix(zed,vec3(.112,.147,.175),.8);
    zed*=1.-.54*${vPatre(-.035,.03)};
  } else if (druh==2. || druh==11. || druh==27.) {
    if(druh==27.){
      // Pilíře mezi velkými okny a cihelný vlys pod stropem.
      ${pilir(.07,.1,.08)}
      zed*=1.+${vPatre(-.07,0)}*(.05-.22*pulsy(.5,uvOkna.x*15.,hrana.x*15.))-.3*${vPatre(-.1,-.07)};
    }
    // Cihly 24 × 7,5 cm drží řady skenu (skeny.js). Spáry i odstíny se zdálky slijí do průměru.
    vec2 cihly=vec2(podelZdi/.24,misto.y/.075), naCihlu=max(vec2(1.e-4),vec2(pixelX/.24,pixelY/.075));
    cihly.x+=.5*mod(floor(cihly.y),2.);
    float spary=max(pulsy(.86,cihly.y+.07,naCihlu.y),pulsy(.95,cihly.x+.025,naCihlu.x));
    vec3 ci=zed*(.79+.42*mix(.5,hash2(floor(cihly)),ostre(max(naCihlu.x,naCihlu.y))));
    zed=mix(ci,mix(vec3(.3,.265,.23),zed*1.35,.35),spary*.6);
    // Překlad z cihel postavených na výšku.
    if (sOknem) zed*=1.-pas(-pul-.052,pul+.052,odOsy,hrana.x)*pas(vrsek+.01,vrsek+.082,y,hrana.y)*(.39-.28*pulsy(.14,poleX*29.,hrana.x*29.));
  } else if (druh==3.) {
    // Vodorovná prkna. Spodní hrana každého vrhá stín na další.
    float prkna=misto.y*6.2;
    zed*=.86+.28*mix(.5,noise2(vec2(poleX*1.6,prkna*5.)),ostre(pixelY*31.))-.26*pulsy(.86,prkna,max(1.e-4,pixelY*6.2));
  } else if (druh==4.) {
    zed*=1.+.117*cos(poleX*163.)*ostre(hrana.x*26.);
    zed*=1.-.45*max(nad(cisloPatra,.29,hrana.y),${vPatre(-.06,0)});
  } else if (druh==7. || druh==15. || druh==10.) {
    if(druh!=7. || !hladky) {
      // Spáry mezi panely, u rohových spojů s tenkým světlým okrajem.
      zed*=1.-.36*max(${odKraje(-.007,.007)},${vPatre(-.007,.007)})+.05*${vPatre(.007,.03)};
    }
    if (druh==7. && !zaber) {
      // Barevné pruhy procházejí přes všechna podlaží a mají v celém domě jednu barvu.
      float dil=mod(klic.x+floor(losBarev*5.),5.);
      if(pruhy && dil<2.){
        vec3 nater=losBarev<.22 ? vec3(.63,.25,.11) : losBarev<.46 ? vec3(.68,.45,.13) : losBarev<.64 ? vec3(.25,.36,.19) :
          losBarev<.82 ? vec3(.2,.31,.41) : vec3(.33,.34,.34);
        zed=mix(zed,nater,hladky ? .7 : .4);
      }
      // Větrací okénka sklepů má jen část domů.
      if(cisloPatra<.3 && losOken<.5)
        zed*=1.-pas(-.169,.169,odOsy,hrana.x)*pas(.067,.148,cisloPatra,hrana.y)*(.87-.39*pulsy(.7,uvOkna.x*19.,hrana.x*19.));
    }
    if (druh==10.) {
      vec2 keramika=abs(fract(vec2(poleX*18.,misto.y*15.))-.5);
      zed*=1.-.23*jemne*smoothstep(.419,.489,max(keramika.x,keramika.y));
    }
  } else if (druh==9.) {
    zed*=.935+.42*(mapy.r-.5)+.2*(mapy.g-.5);
    zed*=1.-.2*${vPatre(-.1,-.043)}*step(1.5,strop);
    if(pruhy) {
      // Jemenský věžový dům: mezi patry bílý klikatý vlys z vápna.
      float zub=-.067+.026*(4.*abs(fract(poleX*5.+.25)-.5)-1.), cary=max(max(${vPatre(-.112,-.103)},${vPatre(-.031,-.022)}),1.-smoothstep(.007,.007+hrana.y,abs(rozhrani-zub)));
      zed=mix(zed,vec3(.72,.7,.64)*(.9+.2*mapy.r),cary*step(.5,strop)*.92);
    }
  } else {
    // Obyčejný dům má římsu nejvýš nad přízemím. U každého patra ji mají jen zdobnější domy.
    float l=fract(losDomu*37.9);
    if(druh==5. || l<(druh==6. ? .34 : .06) || strop==1. && l<(druh==6. || druh==14. ? .8 : druh==0. || druh==13. ? .32 : .14))
      ${rimsa(-.04,-.005,.08,.09)}
  }
  if (druh==16.) {
    // Statek s bílými pásy a bílým orámováním oken. Zeď bez okna rám nemá.
    zed=mix(zed,vec3(.95,.86,.744),.78*step(.5,strop)*${vPatre(-.07,.084)});
    if (sOknem) zed=mix(zed,vec3(.95,.885,.726),.83*pas(-pul-.063,pul+.063,odOsy,hrana.x)*pas(spodek-.07,vrsek+.066,y,hrana.y));
  }
  if (zdobena) {
    if (parter && (druh!=11. || losBarev<.4)) {
      // Přízemí z kvádrů se zapuštěnými spárami. Řadové domy ho mívají omítnuté nabílo.
      if(druh==11.) zed=vec3(.86,.84,.78)*(.985+.14*(mapy.r-.5));
      vec2 bloky=vec2(poleX*2.61,y*7.), sirkaSpar=max(vec2(1.e-4),vec2(hrana.x*2.61,hrana.y*7.));
      bloky.x+=.5*mod(floor(bloky.y),2.);
      float sparovani=max(pulsy(.965,bloky.x,sirkaSpar.x),pulsy(.92,bloky.y,sirkaSpar.y));
      zed=(druh==11. ? zed : mix(zed,vec3(.36,.291,.221),.36))*(.928-.3*sparovani);
    } else if (druh==6.) {
      // Podokenní pás nad přízemím.
      zed*=1.-.17*pas(1.,1.089,cisloPatra,hrana.y)+.11*pas(1.089,1.136,cisloPatra,hrana.y);
      primeSvetlo*=1.-kryje*pas(1.089-kSlunci.y*.08/metrPatra,1.089,cisloPatra,hrana.y);
    }
    if (druh==6. && !parter && sOknem) {
      // Rovná římsa nad oknem na dvou konzolách.
      float sirka_=pul+.082, nX=pas(-sirka_,sirka_,odOsy,hrana.x), k_=nX*pas(vrsek+.082,vrsek+.108,y,hrana.y);
      zed=mix(zed,vec3(.85,.765,.626)*1.06,.62*k_);
      zed=mix(zed,vec3(.85,.765,.626),.4*pas(-pul-.03,pul+.03,odOsy,hrana.x)*pas(vrsek+.03,vrsek+.082,y,hrana.y));
      primeSvetlo*=1.-kryje*(1.-k_)*pas(-sirka_,sirka_,odOsy+kSlunci.x*.07/metrPole,hrana.x)*pas(vrsek+.082-kSlunci.y*.14/metrPatra,vrsek+.082,y,hrana.y);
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
  if (druh==17. || cisloPatra<-.048 && !nateraSokl) {
    // Místní lomový kámen na fasádě, případně kamenná podezdívka ve svahu.
    vec2 radky=vec2(modul.x*5.,misto.y*3.09);
    radky.x+=.53*mod(floor(radky.y),2.);
    vec2 spara=abs(fract(radky)-.5);
    float barvaKamene=.1*hash2(floor(radky));
    float malta=smoothstep(.417,.494,max(spara.y,spara.x*.94))*ostre(pixel*9.);
    zed=mix(zed,vec3(.31,.244,.191),cisloPatra<0. ? .62 : .28);
    zed*=.83+.24*hash2(floor(radky))-.34*malta*blizko+barvaKamene;
  }
  ${razZdi}
  ${doplnkyZdi}
  if (sOknem && !roleta && pred.a>.004) {
    bool bezLemu=druh==1. || druh==4. || druh==7. || druh==10. || druh==18. || druh==19. || druh==25. || druh==26. || druh==27. ||
      (druh==0. || druh==2. || druh==8. || druh==12. || druh==13. || druh==14. || druh==15.) && fract(losDomu*83.1)>.4;
    float lem=zdobena ? .046 : bezLemu ? 0. : .033;
    float bile=druh==25. ? .42 : druh==27. ? .35 : druh==7. || druh==3. || druh==11. ? .95 : druh==9. || druh==21. ? .25 : .74;
    vec3 ram=vyloha || moderni || druh==1. || druh==10. || druh==19. ? vec3(.067,.08,.088) :
      losOken<bile ? vec3(.74,.725,.68) : druh==25. || druh==27. || losOken>.93 ? vec3(.052,.057,.061) : vec3(.159,.083,.04);
    if(ramOkna>0 && !vyloha && !moderni) ram=ramOkna==1 ? vec3(.74,.73,.69) : ramOkna==2 ? vec3(.37,.38,.375) : ramOkna==3 ? vec3(.052,.049,.047) : vec3(.159,.083,.04);
    // Otvor ve zdi je o rám větší než sklo. U klenutého se do výškové hrany promítne i její sklon.
    float P=pul+.019, pata=spodek-.019, hranaK=hrana.y, vrchOtvoru=vrchol+.019, oblostOtvoru=klenba>0. ? klenba+.019 : 0.;
    if(klenba>0.) hranaK+=hrana.x*min(3.,klenba*dx/(pul*pul*sqrt(max(.04,1.-dx*dx/(pul*pul)))));
    float horniHrana=vrchOtvoru-klenuti(dx,P,oblostOtvoru);
    vec3 spaleta=zed;
    if(lem>0.) {
      float k_=pas(-P-lem,P+lem,odOsy,hrana.x)*min(nad(pata-.4*lem,y,hrana.y),nad(y,vrchOtvoru+lem-klenuti(dx,P+lem,klenba>0. ? oblostOtvoru+lem : 0.),hranaK));
      vec3 barva=druh==9. ? pruhy ? vec3(.74,.72,.66) : zed*.82 : druh==21. ? vec3(.17,.06,.03) : mix(zed,vec3(.823,.741,.593),zdobena ? .88 : .43);
      zed=mix(zed,barva,k_);
      if(zdobena) spaleta=barva;
    }
    if(druh!=1. && druh!=19. && !otevreno) {
      // Parapet: úzká deska před zdí, která pod sebou drží stín.
      float s=P+.03, vys=.018, k_=pas(-s,s,odOsy,hrana.x)*pas(pata-vys,pata,y,hrana.y);
      zed=mix(zed,zdobena || losOken>.45 ? spaleta*1.12 : vec3(.37,.375,.37),k_*.9);
      primeSvetlo*=1.-kryje*(1.-k_)*pas(-s,s,odOsy+kSlunci.x*.04/metrPole,hrana.x)*pas(pata-vys-kSlunci.y*.08/metrPatra,pata-vys,y,hrana.y);
      rozptylene*=1.-.35*kryje*pas(-s,s,odOsy,hrana.x)*pas(pata-vys-.03,pata-vys,y,hrana.y);
    }
    float kOtvor=pas(-P,P,odOsy,hrana.x)*min(nad(pata,y,hrana.y),nad(y,horniHrana,hranaK));
    if (kOtvor>0.) {
      // Okno je zapuštěné ve zdi. Paprsek od oka dopadne buď na sklo v hloubce zapusteni,
      // nebo dřív na ostění, nadpraží či parapet. Dál od domu hloubka zmizí.
      float zapusteni=(vyloha ? .1 : druh==1. || druh==19. ? .03 : druh==3. || druh==10. ? .06 : druh==4. || druh==7. || druh==18. ? .1 :
        zdobena || druh==5. || druh==9. || druh==17. || druh==20. || druh==21. || druh==27. ? .24 : .15)*(1.-smoothstep(60.,125.,dal));
      vec2 metry=vec2(metrPole,metrPatra), dovnitr=-vec2(dot(podel,kOku),kOku.y)/(max(.07,dot(nZdi,kOku))*metry);
      vec2 naSkle=vec2(odOsy,y)+dovnitr*zapusteni, stin=kSlunci*zapusteni/metry;
      float vrsekSkla=vrchol-klenuti(min(abs(naSkle.x),pul),pul,klenba), vrchSkla=vrchOtvoru-klenuti(min(abs(naSkle.x),P),P,oblostOtvoru);
      float kSkla=clamp(pas(-P,P,naSkle.x,hrana.x)*min(nad(pata,naSkle.y,hrana.y),nad(naSkle.y,vrchSkla,hranaK))/max(.004,kOtvor),0.,1.);
      vec3 otvor=spaleta;
      float leskOtvoru=0., prime=1., okoli=1.;
      if(kSkla<1.) {
        // Kudy paprsek vyjde: do boku, nahoru, nebo dolů. Plocha má vlastní sklon ke slunci.
        vec2 smer=vec2(dovnitr.x<0. ? -1. : 1.,dovnitr.y<0. ? -1. : 1.);
        float bok=(smer.x*P-odOsy)/(smer.x*max(1.e-4,abs(dovnitr.x))), svisle_=((smer.y>0. ? horniHrana : pata)-y)/(smer.y*max(1.e-4,abs(dovnitr.y)));
        float t=clamp(min(bok,svisle_),0.,max(1.e-4,zapusteni));
        bool zBoku=bok<svisle_;
        vec2 kde=vec2(odOsy,y)+(dovnitr+kSlunci/metry)*t;
        prime=max(0.,zBoku ? -smer.x*kSlunci.x : -smer.y*kSlunci.y)*step(abs(kde.x),P+.002)*step(kde.y,horniHrana+.002);
        okoli=(zBoku ? .84 : smer.y>0. ? .62 : 1.1)*(1.-.22*t/max(1.e-3,zapusteni));
      }
      if(kSkla>0.) {
        vec3 vRamu=ram*.93;
        float leskRamu=.06, kTabule=pas(-pul,pul,naSkle.x,hrana.x)*min(nad(spodek,naSkle.y,hrana.y),nad(naSkle.y,vrsekSkla,hranaK));
        if (kTabule>0.) {
          // Sklo se počítá v místě, kam paprsek dopadne, a do vlastních proměnných.
          float sirkaPixelu=max(hrana.x,hrana.y), dx=abs(naSkle.x), y=naSkle.y, vrsek=vrsekSkla, mapaLesku=0.;
          vec2 uvOkna=vec2(naSkle.x+.5,naSkle.y);
          vec3 zed=vec3(0.), zarOkna=vec3(0.);
          if(deleniOkna==8 && !vyloha && fract(nahoda*5.13+losDomu*3.7)<.72) {
            // Plná okenice z plechu nebo prken, dvě křídla na závěsech a příčné lišty. Dům má jednu barvu.
            float l=fract(losDomu*19.7), kridlo=abs(naSkle.x)*metrPole, vys=naSkle.y*metrPatra, pul_=pul*metrPole;
            vec3 natr=l<.26 ? vec3(.12,.17,.2) : l<.42 ? vec3(.05,.15,.12) : l<.62 ? vec3(.19,.1,.05) : l<.74 ? vec3(.33,.32,.29) : l<.88 ? vec3(.09,.19,.31) : vec3(.23,.055,.04);
            float lista=min(abs(kridlo-pul_*.5)*3.,min(abs(vys-spodek*metrPatra-.16),abs(vrsek*metrPatra-vys-.16)));
            natr*=.9+.24*fract(l*41.+floor(kridlo/.13)*.37)*(1.-smoothstep(.02,.07,pixel))-.14*smoothstep(.45,.8,mapy.r);
            natr*=1.+.16*(1.-smoothstep(.02,.035+pixel,lista));
            zed=mix(natr,natr*.22,1.-smoothstep(.006,.014+pixel,kridlo));
            mapaLesku=.07;
          } else {
          ${okno}
          }
          vRamu=mix(vRamu,zed,kTabule);
          leskRamu=mix(leskRamu,mapaLesku,kTabule);
          totalEmissiveRadiance+=zarOkna*(kTabule*kSkla*kOtvor);
        }
        // Stín nadpraží a ostění na rámu a za sklem, v koutech je i méně světla z oblohy.
        float vSlunci=pas(-P,P,naSkle.x+stin.x,hrana.x)*nad(naSkle.y+stin.y,vrchOtvoru-klenuti(min(abs(naSkle.x+stin.x),P),P,oblostOtvoru),hranaK);
        float odRohu=min((P-abs(naSkle.x))*metrPole,(vrchSkla-naSkle.y)*metrPatra);
        prime=mix(prime,mix(1.,vSlunci,.85),kSkla);
        okoli=mix(okoli,1.-.4*exp(-max(0.,odRohu)/max(.01,zapusteni*.7))*step(.01,zapusteni),kSkla);
        otvor=mix(otvor,vRamu,kSkla);
        leskOtvoru=leskRamu*kSkla;
      }
      zed=mix(zed,otvor,kOtvor);
      mapaLesku=mix(mapaLesku,leskOtvoru,kOtvor);
      primeSvetlo=mix(primeSvetlo,prime,kOtvor);
      rozptylene=mix(rozptylene,okoli,kOtvor);
      // Zrno omítky na rám ani sklo nepatří, na jejich rozhraní by se třpytilo.
      zrnoZdi*=1.-kOtvor*kSkla;
      float hZabradli=(y-spodek)/(vrsek-spodek);
      if(zabradliOken && !parter && hZabradli<.37) {
        // Kované zábradlí francouzského okna v líci zdi. Zdálka splyne do jedné plochy.
        float mriz=pulsy(.7,uvOkna.x*26.+.35,hrana.x*26.);
        if(hZabradli>.345 || hZabradli<.035 || abs(hZabradli-.29)<.008) mriz=mix(1.,.4,smoothstep(120.,260.,dal));
        zed=mix(zed,vec3(.017,.019,.021),mriz*kOtvor);
        mapaLesku*=1.-mriz;
      }
    }
    if (rolety && pul*metrPole<.82) {
      // Křídlo okenice je široké jako půl okna, široká okna je proto nemají a vedle úzkého musí mít místo.
      // Lamely užší než pixel zůstanou jako průměr.
      float od=P+lem+.006, sirkaKridla=min(pul*.95,.494-od), do_=od+sirkaKridla;
      if(sirkaKridla>pul*.6) {
        float k_=pas(od,do_,dx,hrana.x)*pas(spodek-.01,vrsek+.01,y,hrana.y);
        vec3 natr=losBarev<.34 ? vec3(.024,.115,.075) : losBarev<.56 ? vec3(.15,.068,.031) : losBarev<.78 ? vec3(.19,.275,.31) : vec3(.6,.59,.55);
        float lamely=.66+.4*pulsy(.36,y*31.,hrana.y*31.);
        float obruba=1.-pas(od+.016,do_-.016,dx,hrana.x)*pas(spodek+.014,vrsek-.014,y,hrana.y)*(1.-pas(.5*(spodek+vrsek)-.009,.5*(spodek+vrsek)+.009,y,hrana.y));
        vec2 posunStinu=kSlunci*.045/vec2(metrPole,metrPatra);
        primeSvetlo*=1.-kryje*(1.-k_)*(1.-kOtvor)*pas(od,do_,abs(odOsy+posunStinu.x),hrana.x)*pas(spodek-.01,vrsek+.01,y+posunStinu.y,hrana.y);
        zed=mix(zed,natr*mix(lamely,.92,obruba),k_);
        zrnoZdi*=1.-.94*k_;
      }
    }
  }
  zed=zed*pred.a+pred.rgb;
  mapaLesku*=leskZaTim;
  ${predekBalkonu}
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
} else if (patro.x < -85.6) {${kresbaPlotu}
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
    ${kresbaSypke}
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
} else if (patro.x < -68.5) {
  // Barva na letištní ploše. Pneumatiky ji sedřou nejdřív na hrbolcích.
  float drobne=noise2(misto.xz*23.), flek=noise2(misto.xz*.31);
  float sedrena=smoothstep(.6,.84,.72*drobne+.36*flek)*(1.-smoothstep(9.,40.,dal));
  diffuseColor.rgb*=.86+.1*flek+.05*noise2(misto.xz*3.1);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.137,.14),.42*sedrena);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.045,.048),.66*stopyGumy((patro.x+69.)*100.,patro.y));
} else if (patro.x < -64.5 && patro.x > -65.5) {
  // Vzletová dráha: patro.x nese metry od osy, patro.y metry od bližšího prahu.
  float o=(patro.x+65.)*100., t=patro.y, bodu=max(fwidth(o),1.e-3);
  float hrubost=noise2(misto.xz*37.)-.5, mista=noise2(misto.xz*.21)-.5;
  diffuseColor.rgb*=1.+.34*hrubost*(1.-smoothstep(7.,30.,dal))+.13*mista*(1.-smoothstep(90.,260.,dal));
  // Asfalt se klade v pruzích, beton má spáry i napříč.
  vec2 pole=vec2(o,t)/7.5, kraje=(.5-abs(fract(pole+.5)-.5))*7.5;
  float beton=smoothstep(.19,.27,dot(vColor.rgb,vec3(.2126,.7152,.0722)));
  float spary=max(1.-smoothstep(.02,.03+bodu,kraje.x),beton*(1.-smoothstep(.02,.03+fwidth(t),kraje.y)))*(1.-smoothstep(25.,75.,dal));
  diffuseColor.rgb*=(1.-.3*spary)*(1.+.07*(hash2(vec2(floor(pole.x+.5),floor(pole.y*mix(.13,1.,beton)+.5)))-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.026,.028),.7*stopyGumy(o,t));
} else if (patro.x < -63.5) {
  // Hala. Vodorovně pole mezi nosníky, svisle metry nad zemí. Výšku a číslo haly nese každý vrchol.
  float poli=floor(patro.y*.125), v=(patro.y-poli*8.-1.5)*4., x=(.5+(patro.x-floor(patro.x+.5))*1.25)*poli, f=fract(x), i=floor(x);
  float vyska=max(2.8,posunFoto.x), los=floor(posunFoto.y*100.+.5), druhHaly=hash2(vec2(los,3.7)), barvaVrat=hash2(vec2(los,9.1));
  float rx=fwidth(x)*6.2, ry=fwidth(v), roz=max(rx,ry), jemne=1.-smoothstep(.04,.22,roz), hrube=1.-smoothstep(.25,1.6,roz);
  vec3 zdi=diffuseColor.rgb, kov=zdi;
  if(patro.x<-67.5){
    // Posuvná vrata hangáru: křídla po dvou polích, v nich pás oken a dole kolejnice.
    float vrch=vyska-max(.9,vyska*.13), kridlo=x*.5, kf=fract(kridlo), kraj=min(kf,1.-kf)*12.4;
    float odKraje=min(x,poli-x)*6.2;
    vec3 barvaVrat3=barvaVrat<.42 ? vec3(.5,.53,.55) : barvaVrat<.62 ? vec3(.09,.19,.36) : barvaVrat<.8 ? vec3(.6,.6,.57) : vec3(.17,.31,.36);
    zdi*=1.+.13*jemne*cos(f*139.);
    if(odKraje>.7 && v<vrch){
      zdi=barvaVrat3*(1.+.1*cos(f*92.)*jemne)*(.94+.1*mod(floor(kridlo),2.));
      zdi*=1.-.45*(1.-smoothstep(.035,.06+rx,kraj))*hrube;
      zdi*=1.-.2*smoothstep(.47,.49,abs(fract(v/3.1)-.5))*jemne;
      float o=(v-2.1)/1.25, tab=abs(fract(f*4.)-.5);
      if(o>0. && o<1. && kraj>.5){
        zdi=mix(vec3(.06,.085,.1),vec3(.26,.33,.38),clamp(o*.6+.4*hash2(vec2(floor(x*4.),los)),0.,1.));
        zdi=mix(zdi,barvaVrat3*.8,smoothstep(.44,.46,tab)*hrube);
        mapaLesku=.6;
        totalEmissiveRadiance+=vec3(1.,.86,.62)*noc*.42*step(.35,hash2(vec2(floor(kridlo),los+3.)));
      }
      if(v<.16) zdi*=.35;
    }
    if(v>vrch && v<vrch+.22) zdi*=.4;
    zdi*=.66+.34*smoothstep(-.1,.7,v);
    if(v>vyska-.17) zdi*=.62;
    diffuseColor.rgb=zdi;
    mapaLesku=max(mapaLesku,.26);
    zrnoZdi=.06;
  } else if(patro.x<-66.5){
    // Odbavovací hala: dole plášť s dveřmi a vraty na zavazadla, nad ním vysoké prosklené patro.
    float rim=max(.7,min(1.7,vyska*.1)), sokl=min(4.3,vyska*.42), sirka=6.2, odSloupu=min(f,1.-f)*sirka;
    vec2 t=vec2(f*4.,(v-sokl)/2.15);
    vec2 kraje=(.5-abs(fract(t)-.5))*vec2(1.55,2.15);
    float okno=hash2(vec2(i*4.+floor(t.x)+los*.13,floor(t.y))), je=hash2(vec2(i,los+poli*.61));
    vec3 hlinik=vec3(.56,.58,.59);
    if(v>sokl && v<vyska-rim){
      // V tabulích se zrcadlí obloha, u stropu jsou vidět světla haly a na podlaze lidé a sedačky.
      float patra=fract((v-sokl)/4.3), vnitrek=smoothstep(.0,.25,patra)*(.6+.4*okno);
      zdi=mix(vec3(.028,.042,.05),vec3(.17,.235,.28),.3+.34*smoothstep(sokl,vyska,v)+.24*(okno-.5)*jemne);
      zdi+=vec3(.05,.045,.035)*step(.86,patra)*step(.3,fract(x*2.6))*jemne;
      zdi=mix(zdi,hlinik*.72,(1.-smoothstep(.028,.04+max(rx,ry)*.8,min(kraje.x,kraje.y)))*(.35+.65*jemne)*hrube);
      totalEmissiveRadiance+=vec3(1.,.9,.72)*noc*(.2+.42*vnitrek)*(.75+.25*step(.2,okno));
      mapaLesku=.86;
    } else if(v<=sokl){
      vec2 k=(.5-abs(fract(vec2(f*3.,v/1.43))-.5))*vec2(2.07,1.43);
      zdi=mix(zdi*.92,vec3(.36,.37,.375),.35)*(1.-.32*(1.-smoothstep(.012,.02+max(rx,ry),min(k.x,k.y)))*jemne);
      float od=abs(f-.5)*sirka;
      if(je<.3){
        // Vrata na kufry a vozíky.
        if(od<2.05 && v<3.35) zdi=hlinik*.5;
        if(od<1.9 && v<3.2) zdi=vec3(.42,.435,.44)*(1.-.3*smoothstep(.36,.48,abs(fract(v*5.)-.5))*jemne);
      } else if(je>.58 && od<2.45 && v<2.75){
        zdi=mix(vec3(.05,.07,.08),vec3(.2,.26,.3),.4+.3*okno);
        zdi=mix(zdi,hlinik*.7,1.-smoothstep(.035,.05+rx,min(abs(od),min(abs(od-1.2),abs(od-2.4)))));
        mapaLesku=.7;
        totalEmissiveRadiance+=vec3(1.,.9,.72)*noc*.55;
      }
      totalEmissiveRadiance+=vec3(1.,.86,.62)*noc*.16*exp(-2.2*length(vec2(od*.4,v-3.7)));
    }
    // Sloupy před sklem a plechová atika.
    zdi=mix(zdi,vec3(.62,.63,.63),(1.-smoothstep(.13,.16+rx,odSloupu))*step(v,vyska-rim)*hrube);
    if(v>=vyska-rim) zdi=mix(zdi,vec3(.6,.62,.63),.6)*(1.-.25*(1.-smoothstep(0.,.12,v-vyska+rim)));
    zdi*=.7+.3*smoothstep(-.1,.8,v);
    diffuseColor.rgb=zdi;
    mapaLesku=max(mapaLesku,.3);
    zrnoZdi=v<sokl ? .1 : .03;
  } else if(patro.x<-65.5){
    // Kabina řídicí věže. Sklo jde dokola, vyšší kabina má víc podlaží s pásy oken.
    float pater=max(1.,floor(vyska/4.4+.3)), h=vyska/pater, u=mod(v,h), podlazi=floor(v/h), dole=pater>1.5 && podlazi<pater-.5 ? 1.15 : .85;
    float tab=(.5-abs(fract(x*4.)-.5))*1.55, pult=1.-smoothstep(dole,dole+.7,u);
    vec3 plast=vec3(.6,.62,.63);
    zdi=mix(zdi,plast,.6)*(1.-.25*(1.-smoothstep(.01,.03+ry,min(u,h-u))));
    if(u>dole && u<h-.62){
      zdi=mix(vec3(.022,.05,.055),vec3(.12,.2,.215),smoothstep(dole,h,u)*.8+.2*hash2(vec2(floor(x*4.),podlazi+los)));
      zdi=mix(zdi,vec3(.035),.6*pult);
      zdi=mix(zdi,plast*.55,(1.-smoothstep(.035,.05+rx,tab))*(.4+.6*jemne)*hrube);
      mapaLesku=.88;
      // V noci je v kabině přítmí, aby řídící viděli ven.
      totalEmissiveRadiance+=vec3(.42,.72,.8)*noc*(podlazi>pater-1.5 ? .1+.16*pult : .3*step(.4,hash2(vec2(floor(x),podlazi+los))));
    }
    diffuseColor.rgb=zdi;
    mapaLesku=max(mapaLesku,.3);
    zrnoZdi=.04;
  } else {
  bool panely=druhHaly>.5 && druhHaly<.76, sokl=druhHaly>=.76;
  float podezdivka=sokl ? min(vyska*.45,1.3+1.6*hash2(vec2(los,5.3))) : .35;
  // Trapézový plech má svislé vlny, panely vodorovné spáry po metru a barevný pruh pod střechou.
  if(panely){
    float spara=abs(fract(v*.93)-.5);
    zdi*=1.-.28*smoothstep(.485,.497,spara)*jemne;
    if(v>vyska-1.15) zdi=mix(zdi,(barvaVrat<.3 ? vec3(.05,.12,.27) : barvaVrat<.5 ? vec3(.36,.05,.035) : barvaVrat<.7 ? vec3(.1,.11,.12) : barvaVrat<.85 ? vec3(.05,.2,.1) : zdi*.55),.92);
  } else zdi*=1.+.15*jemne*cos(f*139.)+.05*(noise2(vec2(x*2.1,v*.3))-.5);
  if(v<podezdivka) {
    vec3 beton=mix(vec3(.31,.305,.29),zdi,sokl ? .25 : .1);
    vec2 blok=vec2(x*15.5+.5*mod(floor(v*5.),2.),v*5.), k=abs(fract(blok)-.5);
    zdi=beton*(sokl ? 1.+.12*(hash2(floor(blok))-.5)*jemne-.2*smoothstep(.45,.49,max(k.x,k.y))*jemne : 1.);
  }
  zdi*=1.-.22*(1.-smoothstep(.006,.012+rx*.16,min(f,1.-f)))*hrube;
  // Okenní pás pod střechou, u panelových hal jen někde.
  float dole=vyska-1.95, okna=step(4.4,vyska)*step(panely ? .84 : .24,hash2(vec2(los,1.9)));
  if(okna>.5 && v>dole && v<vyska-.95 && f>.06 && f<.94){
    float t=(v-dole), pricka=abs(fract(f*6.)-.5);
    zdi=mix(vec3(.07,.095,.105),vec3(.3,.38,.43),clamp(t+.35*(hash2(vec2(i*6.+floor(f*6.),los))-.5),0.,1.));
    zdi*=1.-.7*smoothstep(.455,.475,pricka)*hrube;
    mapaLesku=.55;
    totalEmissiveRadiance+=vec3(.9,.83,.66)*noc*.3*step(.62,hash2(vec2(i,los+2.)));
  }
  // Vrata a u velkých panelových hal rampy pro kamiony.
  float strana=hash2(vec2(poli,los+4.)), je=hash2(vec2(i,los+poli*.37)), od=abs(f-.5)*6.2;
  bool rampa=panely && vyska>6. && strana>.52 && je<.8, vrata=!rampa && poli>1.5 && je<(strana>.5 ? .34 : .13);
  if(rampa){
    float vrch=4.1;
    if(od<1.85 && v>.7 && v<vrch+.45) zdi=vec3(.028)*(1.+.5*step(1.75,od));
    if(od<1.38 && v>1.15 && v<vrch) zdi=mix(vec3(.6,.61,.6),vec3(.42),smoothstep(.44,.48,abs(fract((v-1.15)*1.65)-.5))*jemne);
    if(od<1.6 && v>.25 && v<=1.15) zdi=vec3(.1,.095,.085)*(1.+.8*step(abs(od-1.2),.16)*step(.5,fract(v*4.)));
  } else if(vrata){
    float vrch=min(vyska*.72,3.3+1.1*hash2(vec2(los,7.7)));
    vec3 plechu=barvaVrat<.3 ? vec3(.45,.46,.46) : barvaVrat<.5 ? vec3(.06,.13,.26) : barvaVrat<.64 ? vec3(.62,.62,.59) : barvaVrat<.76 ? vec3(.06,.17,.1) : barvaVrat<.88 ? vec3(.28,.06,.04) : vec3(.16,.17,.18);
    if(od<1.98 && v<vrch+.12) zdi=kov*.45;
    if(od<1.86 && v<vrch) {
      zdi=plechu*(1.-.24*smoothstep(.36,.48,abs(fract(v*(druhHaly>.4 ? 1.9 : 8.))-.5))*(druhHaly>.4 ? jemne : 1.-smoothstep(.02,.1,roz)));
      zdi*=.93+.12*noise2(vec2(x*7.,v*2.));
      if(v<.12) zdi*=.4;
    }
    // Vedle vrat bývají malé dveře.
    if(abs(f-.9)*6.2<.47 && v<2.12) zdi=abs(f-.9)*6.2<.42 && v<2.06 ? plechu*.8 : vec3(.2);
    totalEmissiveRadiance+=vec3(1.,.8,.5)*noc*.22*exp(-3.*length(vec2(od*.6,v-vrch-.35)));
  }
  // Šmouhy od okapu a bláto u země.
  zdi*=1.-.13*smoothstep(.55,.9,noise2(vec2(x*9.,v*.12)))*(1.-smoothstep(0.,vyska,vyska-v))*hrube;
  zdi*=.62+.38*smoothstep(-.1,.75,v);
  if(v>vyska-.17) zdi*=.62;
  diffuseColor.rgb=mix(zdi,mix(zdi,kov*.86,.6),smoothstep(417.,736.,dal));
  mapaLesku=max(mapaLesku,panely ? .24 : .17);
  zrnoZdi=v<podezdivka ? 1. : .06;
  }
} else if (patro.x < -61.5) {
  // Skleník. Vodorovně jde pole po poli, svisle metry nad zemí.
  float kod=floor(.5-patro.x), poli=floor(patro.y*.125), v=(patro.y-poli*8.-.5)*2., x=(.5+(patro.x+kod)*1.25)*poli, f=fract(x);
  bool tabule=kod>62.5;
  float sirka=tabule ? 4. : 2.4, rx=fwidth(x)*sirka, ry=fwidth(v), jemne=1.-smoothstep(.08,.5,max(rx,ry));
  vec3 zaklad=diffuseColor.rgb;
  zrnoZdi=.05;
  // Rostliny prosvítají dole, nahoře je jen rozptýlené světlo.
  float list=.55*noise2(vec2(x*sirka*1.1,v*1.4))+.45*noise2(vec2(x*sirka*3.7,v*4.1)+7.);
  float zelen=(1.-smoothstep(1.5,2.9,v+1.3*(list-.5)))*(.55+.6*list*jemne);
  float sloupek=min(f,1.-f)*sirka;
  if(tabule){
    vec2 t=vec2(f*4.,v/1.55);
    float okno=hash2(floor(vec2(x*4.,t.y))+31.), kraj=min(abs(fract(t.x)-.5)*-1.+.5,(.5-abs(fract(t.y)-.5))*1.55);
    vec3 uvnitr=mix(vec3(.3,.36,.35),vec3(.055,.105,.05),clamp(zelen,0.,1.));
    diffuseColor.rgb=mix(uvnitr,vec3(.5,.6,.66),.3+.24*(okno-.5)*jemne+.12*smoothstep(1.,6.,v));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.64,.63),.8*(1.-smoothstep(.018,.03+max(rx,ry),kraj))*jemne);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.68,.67),(1.-smoothstep(.05,.07+rx,sloupek))*(1.-smoothstep(.4,2.,rx)));
    mapaLesku=.82;
  }else{
    // Fólie je mléčná, u oken na bocích bývá síť proti hmyzu.
    float sit=step(.98,zaklad.r/max(.001,zaklad.g))*smoothstep(.95,1.05,v)*(1.-smoothstep(2.15,2.25,v));
    diffuseColor.rgb=mix(zaklad*(.9+.16*(noise2(vec2(x*9.,v*.6))-.5)*jemne),zaklad*vec3(.42,.52,.3),.55*clamp(zelen,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.24,.2)*(.8+.4*list),.6*sit);
    diffuseColor.rgb*=1.-.3*(1.-smoothstep(.03,.05+rx,sloupek))*(1.-smoothstep(.3,1.5,rx));
    diffuseColor.rgb*=1.-.16*(1.-smoothstep(.008,.02+ry,abs(fract(v*1.25)-.5)*.8))*jemne;
    mapaLesku=.3;
  }
  // Blátem potřísněný spodek a nízká podezdívka.
  diffuseColor.rgb=mix(vec3(.2,.18,.15)*(.85+.3*list),diffuseColor.rgb,smoothstep(.0,tabule ? .42 : .7,v-(tabule ? .3 : .02)+.2*(list-.5)*jemne));
} else if (patro.x < -51.5) {
  // Naskládané kontejnery. Každý má svou barvu, svislé prolisy a rohové sloupky, na čele dveře.
  float kod=floor(.5-patro.x), celo=step(56.5,kod), poli=floor(patro.y*.125), vrstev=kod-50.-5.*celo;
  vec2 p=vec2(clamp(.5+(patro.x+kod)*1.25,0.,.9999)*poli,clamp(patro.y-poli*8.-4.,0.,.9999)*vrstev), k=fract(p);
  float los=hash2(floor(p)+floor(diffuseColor.r/max(.001,diffuseColor.g)*61.)), sirka=mix(12.19,2.44,celo), x=k.x*sirka, rozmazani=fwidth(p.x)*sirka;
  vec3 kov=los<.2 ? vec3(.21,.036,.03) : los<.34 ? vec3(.43,.1,.035) : los<.52 ? vec3(.034,.09,.25) : los<.62 ? vec3(.03,.125,.075) :
    los<.75 ? vec3(.32,.33,.34) : los<.86 ? vec3(.6,.6,.57) : los<.94 ? vec3(.52,.31,.05) : vec3(.11,.3,.46);
  float jemne=1.-smoothstep(.05,.16,rozmazani), hrany=min(min(x,sirka-x)*1.1,min(k.y,1.-k.y)*2.59);
  kov*=1.+.2*jemne*cos(x*mix(22.4,10.3,celo))+.22*(noise2(vec2(p.x*sirka*.9,p.y*1.3)+los*40.)-.5);
  if(celo>.5 && abs(x-1.22)<.022) kov*=.3;
  if(celo>.5 && min(abs(abs(x-1.22)-.24),abs(abs(x-1.22)-.76))<.018) kov=mix(kov,vec3(.42),.8*jemne);
  kov*=1.-.38*(1.-smoothstep(.05,.11,hrany))*(1.-smoothstep(.1,.5,rozmazani));
  kov*=hrany<.028 ? .3 : 1.;
  diffuseColor.rgb=mix(kov,vec3(.2,.17,.15),smoothstep(.45,1.4,fwidth(p.x)));
  mapaLesku=.22; zrnoZdi=.2;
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
  // Lemování šikmin štítu. Okna podkroví staví domy.js podle šířky štítu.
  float x=abs(patro.x+26.)*5., y=patro.y;
  float kraj=1.-x-y;
  if(kraj<.068 || y<.049) diffuseColor.rgb=vec3(.84,.777,.634);
  if(kraj<.021 || abs(y-.098)<.014) diffuseColor.rgb*=.57;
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
  } else if(posunFoto.x>.005) {${kresbaDveri}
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
  // Návěstidla na letišti mají vlastní barvu, pouliční lampy svítí teple.
  totalEmissiveRadiance += (patro.x < -10.2 ? diffuseColor.rgb*2.6 : vec3(1.34,.83,.31)) * noc;
} else if (patro.x < -8.5) {
  if (fract(patro.y * 3.) < .36) diffuseColor.rgb = vec3(.87,.774,.62);
} else if (patro.x < -7.5) {
  // Prut nesmí být užší než pixel, jinak se zábradlí z dálky rozpadne na čárky. Ještě dál splyne se zdí za sebou
  // do jedné barvy: rastr by pás vysoký pár pixelů také rozsekal.
  float prut=patro.y*7., naPrut=fwidth(prut);
  if (naPrut>.6) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.29,.26),mix(.34,.72,smoothstep(.6,1.7,naPrut)));
  else if (fract(prut)>max(.18,naPrut*1.1)) discard;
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
${kresbaChodniku}  } else {
    float bok = abs(patro.x+3.)*4.;
    float kola = smoothstep(.0,.11,min(abs(bok-.28),abs(bok-.71)));
    zmena = zrno*.51 + .23*(noise2(misto.xz*.78)-.5) + .085*kola - .06;
    zmena -= .27*smoothstep(.84,1.,bok);
    zmena += .093*smoothstep(.91,.95,bok);
  }
  diffuseColor.rgb *= 1. + zmena * (1. - smoothstep(52.,140.,dal));
} else if (patro.x > -2.5 && patro.x < -1.5) {${kresbaObrubniku}
}`;
