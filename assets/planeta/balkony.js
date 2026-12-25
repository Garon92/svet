// Kresba balkonů v průčelí. Balkon není geometrie, ale otvor v rovině zdi: paprsek od oka jím projde
// a dopadne na zadní zeď, bok, strop nebo podlahu. Zadní zeď se kreslí stejně jako každá jiná, jen
// s posunutými souřadnicemi, takže má vlastní okna i klimatizace. Zábradlí, markýzy a zasklení leží
// v rovině průčelí před ní. Funguje to zblízka i z dálky a nestojí to žádné trojúhelníky.
// Které domy balkony mají, rozhoduje balkony-zeme.js.
import { omez } from './prostor.js?v=423d6fd3';

// Kód do jednoho bajtu (mira-sten.js): druh + 1, polí na byt, průběžný, plný parapet, první byt o pole užší.
export const kodBalkonu = b => b ? b.druh + 1 | omez(b.poli, 2, 5) - 2 << 3 | (b.vcelku ? 32 : 0) | (b.plny ? 64 : 0) | (b.posun ? 128 : 0) : 0;

// Číslo prvního pole zdi. Hranice bytů leží na násobcích počtu polí, u užšího prvního bytu
// začíná zeď o pole dál. Ten poznáme podle toho, že jeho pořadí je násobek osmi.
export function zacatekBalkonu(b, zacatek) {
  if (!b.vcelku) return zacatek;
  const krok = b.poli * (b.posun ? 8 : 1);
  return Math.floor(zacatek / krok) * krok + (b.posun ? 1 : 0);
}

export const HLOUBKA = 1.15, DESKA = .2, PARAPET = 1.02;
const m = v => v.toFixed(3);

// Před kresbou oken: najde místo, kam paprsek dopadne, a posune tam souřadnice pole a patra.
// Čte derivace dxMisto, dyMisto, dxU, dyU, dxV a dyV spočítané z původních souřadnic.
export const otvorBalkonu = `
  int kodBalkonu=poleX<468. && cisloPatra>=.5 ? int(miraZdi.z+.5) : 0, zasahB=0, druhB=(kodBalkonu&7)-1;
  bool plnyB=(kodBalkonu&64)!=0;
  float kBalkon=0., vB=0., uB=0., lB=0., rB=1., deskaB=.07, parapetB=.34, slunceB=1., rozptylB=1., losB=0., poleB=1., patroMB=3., naBytB=1.;
  vec2 hranaB=vec2(1.);
  if(kodBalkonu>0) {
    vec3 nB=normalize(vNormal)*mat3(viewMatrix), okoB=normalize(vViewPosition)*mat3(viewMatrix);
    if(dot(okoB,nB)<0.) nB=-nB;
    vec3 podelB=vec3(-nB.z,0.,nB.x);
    if(dot(podelB,dxMisto)*dxU+dot(podelB,dyMisto)*dyU<0.) podelB=-podelB;
    hranaB=clamp(vec2(length(vec2(dxU,dyU)),length(vec2(dxV,dyV))),vec2(1.e-5),vec2(1.));
    vec2 metryB=vec2(clamp(miraZdi.x,.9,9.),clamp(miraZdi.y,2.,9.));
    naBytB=float(2+((kodBalkonu>>3)&3));
    float byt=floor(poleX/naBytB), patroB=floor(cisloPatra);
    poleB=metryB.x; patroMB=metryB.y;
    uB=poleX-byt*naBytB; vB=cisloPatra-patroB;
    deskaB=${m(DESKA)}/patroMB; parapetB=${m(PARAPET)}/patroMB;
    // Průběžný balkon dělí mezi byty jen tenká zástěna, samostatný zabírá jedno pole.
    if((kodBalkonu&32)!=0) {
      lB=((kodBalkonu&128)!=0 && mod(byt,8.)<.5 ? 1. : 0.)+.05/poleB; rB=naBytB-.05/poleB;
    } else { lB=1.05; rB=1.95; }
    losB=hash2(vec2(byt+3.,patroB*7.+1.));
    kBalkon=patroB<.5 ? 0. : pas(lB,rB,uB,hranaB.x)*nad(vB,1.-deskaB,hranaB.y);
    float hloubkaB=${m(HLOUBKA)}*(1.-smoothstep(380.,620.,dal));
    // Za plným parapetem nic vidět není, okna se tam nemusí počítat.
    if(kBalkon>0. && plnyB && vB+hranaB.y<parapetB) zasahB=2;
    else if(kBalkon>0. && hloubkaB>.01) {
      vec2 dovnitrB=-vec2(dot(podelB,okoB),okoB.y)/(max(.07,dot(nB,okoB))*metryB);
      float bokB=abs(dovnitrB.x)<1.e-4 ? 1.e4 : ((dovnitrB.x>0. ? rB : lB)-uB)/dovnitrB.x;
      float svisleB=abs(dovnitrB.y)<1.e-4 ? 1.e4 : ((dovnitrB.y>0. ? 1.-deskaB : 0.)-vB)/dovnitrB.y;
      float t=max(0.,min(hloubkaB,min(bokB,svisleB)));
      zasahB=t>hloubkaB-1.e-4 ? 1 : bokB<svisleB ? 2 : dovnitrB.y>0. ? 3 : 4;
      vec2 kam=vec2(uB,vB)+dovnitrB*t;
      // Slunce dosáhne jen tam, odkud paprsek k němu vyjde otvorem nad parapetem. V noci svítí měsíc.
      vec3 kSv=slunce.y<0. ? -slunce : slunce;
      vec2 kSl=clamp(vec2(dot(podelB,kSv),kSv.y)/max(.12,dot(nB,kSv)),vec2(-4.),vec2(4.)), venB=kam+kSl*t/metryB;
      slunceB=pas(lB,rB,venB.x,hranaB.x+.01)*pas(plnyB ? parapetB : parapetB*.12,1.-deskaB,venB.y,hranaB.y+.01);
      if(zasahB==2) slunceB*=clamp((dovnitrB.x>0. ? -1. : 1.)*kSl.x,0.,1.4);
      else if(zasahB==3) slunceB=0.;
      else if(zasahB==4) slunceB*=clamp(kSl.y,0.,1.4);
      // Čím hlouběji a výš pod stropem, tím méně oblohy je z místa vidět.
      rozptylB=zasahB==3 ? .5 : zasahB==4 ? .85 : mix(1.,(zasahB==1 ? .74 : .7)-.24*smoothstep(.35,1.,kam.y),t/${m(HLOUBKA)});
      poleX=byt*naBytB+clamp(kam.x,.001,naBytB-.001); cisloPatra=patroB+clamp(kam.y,.001,.999);
    }
  }
`;

// Zdálka zbude z balkonu tmavý pás nad parapetem, nejdál jen o něco tmavší zeď.
export const dalkaBalkonu = `
    if(kodBalkonu>0 && cisloPatra>=1.) {
      float odB=plnyB ? parapetB : parapetB*.35;
      float k_=pas(lB,rB,uB,hranaB.x)*pas(odB,1.-deskaB,vB,hranaB.y);
      k_=mix(k_,(rB-lB)/naBytB*(1.-deskaB-odB),smoothstep(.45,1.1,max(hranaB.y,hranaB.x*.4)));
      diffuseColor.rgb*=1.-videt*k_*(druhB==1 ? .3 : .46);
    }
`;

// Po oknech: světlo uvnitř a potom všechno, co leží v rovině průčelí.
export const predekBalkonu = `
  if(kodBalkonu>0) {
    if(kBalkon>0.) {
      // Podlaha je z dlaždic, strop a boky mají barvu domu.
      if(zasahB>1) zed*=zasahB==4 ? .78 : .97;
      zed=mix(diffuseColor.rgb,zed,kBalkon);
      primeSvetlo=mix(1.,primeSvetlo*slunceB,kBalkon); rozptylene=mix(1.,rozptylene*rozptylB,kBalkon);
    }
    float kPred=0., leskPred=0., horni=patroMB-${m(DESKA)};
    // Natřený beton desky a parapetu, trochu světlejší než omítka.
    vec3 bilaB=mix(diffuseColor.rgb,vec3(.7,.685,.64),.62), barvaPred=bilaB, zarOkenB=totalEmissiveRadiance-zarPredB;
    float vysB=vB*patroMB, sirB=uB*poleB, hB=hranaB.y*patroMB, wB=hranaB.x*poleB, vOtvoru=pas(lB,rB,uB,hranaB.x);
    float losPatro=hash2(vec2(floor(losDomu*991.),5.));
    if(vOtvoru>0. && cisloPatra>=1.) {
      if(druhB==1 && losB>.16) {
        // Zasklený balkon: rám po devadesáti centimetrech, ve skle se odráží obloha.
        float ramy=max(pulsy(.93,sirB/.9,wB/.9),max(pas(horni-.07,horni,vysB,hB),pas(${m(PARAPET)},${m(PARAPET+.06)},vysB,hB)));
        float k_=pas(${m(PARAPET)},horni,vysB,hB);
        barvaPred=mix(vec3(.13,.175,.21),losPatro<.7 ? vec3(.7,.7,.68) : vec3(.2,.19,.18),ramy);
        kPred=k_*mix(.52,1.,ramy); leskPred=.5*(1.-ramy)*k_;
      } else if(druhB==2 && losB>.12) {
        barvaPred=losPatro<.5 ? vec3(.06,.063,.066) : vec3(.42,.42,.4);
        kPred=max(pulsy(.86,sirB/.13,wB/.13),pulsy(.94,vysB/.55,hB/.55))*nad(vysB,horni,hB);
      } else if(druhB==3 && losB>.42) {
        // Markýza visí od stropní desky. Celý dům ji mívá v podobné barvě.
        float dolu=mix(.55,1.75,fract(losB*17.3)), odst=fract(losPatro*3.7+.25*step(.75,fract(losB*5.1))*floor(losB*9.));
        vec3 latka=odst<.3 ? vec3(.055,.2,.11) : odst<.52 ? vec3(.62,.27,.07) : odst<.76 ? vec3(.62,.52,.36) : odst<.88 ? vec3(.3,.05,.045) : vec3(.12,.19,.34);
        latka=mix(latka,vec3(.68,.66,.6),step(.45,fract(losPatro*9.1))*pulsy(.5,sirB/.32,wB/.32));
        kPred=pas(horni-dolu,horni+.02,vysB,hB)*pas(lB+.04,rB-.04,uB,hranaB.x);
        barvaPred=latka*(1.+.1*sin(sirB*3.1+losB*40.));
      }
      if(plnyB) {
        float k_=nad(vysB,${m(PARAPET)},hB);
        vec3 c_=mix(diffuseColor.rgb,bilaB,step(.5,losPatro)*.8)*(1.-.16*pas(${m(PARAPET-.05)},${m(PARAPET)},vysB,hB));
        barvaPred=mix(barvaPred,c_,k_); leskPred*=1.-k_; kPred=max(kPred,k_);
      } else {
        // Zábradlí. Zdálka tyčky splynou v poloprůhledný pás.
        float k_=max(pulsy(.8,sirB/.12,wB/.12),max(pas(${m(PARAPET-.05)},${m(PARAPET)},vysB,hB),pas(.06,.1,vysB,hB)))*nad(vysB,${m(PARAPET)},hB);
        barvaPred=mix(barvaPred,losPatro<.6 ? vec3(.05,.053,.056) : vec3(.55,.55,.53),k_); leskPred*=1.-k_; kPred=max(kPred,k_);
        if(fract(losB*31.7)<.13) {
          // Prádlo nebo koberec přes zábradlí, jen u některých bytů.
          float l_=(lB+rB)*.5*poleB+(fract(losB*77.)-.5)*(rB-lB)*poleB*.5;
          vec3 pradlo=losB<.3 ? vec3(.62,.6,.56) : losB<.55 ? vec3(.36,.1,.09) : losB<.8 ? vec3(.12,.2,.36) : vec3(.55,.42,.2);
          k_=pas(l_-.42,l_+.42,sirB,wB)*pas(.24,${m(PARAPET+.02)},vysB,hB);
          barvaPred=mix(barvaPred,pradlo,k_); leskPred*=1.-k_; kPred=max(kPred,k_);
        }
      }
      kPred*=vOtvoru;
    }
    // Hrana stropní desky po celé šířce balkonu. První leží nad přízemím.
    float hranaD=vOtvoru*nad(1.-deskaB,vB,hranaB.y);
    barvaPred=mix(barvaPred,bilaB,hranaD); leskPred*=1.-hranaD; kPred=max(kPred,hranaD);
    zed=mix(zed,barvaPred,kPred);
    primeSvetlo=mix(primeSvetlo,1.,kPred); rozptylene=mix(rozptylene,1.,kPred);
    mapaLesku=mix(mapaLesku,leskPred,kPred);
    totalEmissiveRadiance=zarPredB+zarOkenB*(1.-kPred*(druhB==1 ? .55 : 1.));
  }
`;
