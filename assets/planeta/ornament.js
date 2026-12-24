// Geometrie v zdivo.js nese polohu mezi patou stavby a římsou. Na
// rozdíl od obytné větve zde není cyklus podlaží, model pokoje ani výloh.
import { zed } from './ucel.js?v=15fba436';

export const zdivo=`
  float kod=floor(.5-patro.x);
  float poli=floor(patro.y*.125);
  float y=patro.y-poli*8.-4.;
  float u=clamp(.5+(patro.x+kod)*1.25,0.,.99999);
  float x=fract(u*poli), dx=abs(2.*x-1.);
  vec3 zdi=diffuseColor.rgb;
  vec3 normalZdi=normalize(vNormal)*mat3(viewMatrix);
  vec2 m=vec2(dot(misto.xz,vec2(-normalZdi.z,normalZdi.x)),misto.y);
  vec2 rozmazani=fwidth(m);
  float blizko=1.-smoothstep(.067,.37,max(rozmazani.x,rozmazani.y));
  float jemne=1.-smoothstep(.023,.16,max(rozmazani.x,rozmazani.y));
  float stiny=.83+.25*noise2(m*vec2(.31,.18));
  stiny-=.125*smoothstep(.72,.93,noise2(m*vec2(1.7,.16)))*blizko;
  if (kod==${zed.omitka}. || kod==${zed.beton}.) {
    if (kod==${zed.beton}.) {
      vec2 dil=vec2(x,fract(m.y*.319));
      float spara=min(.5-abs(dil.x-.5),.5-abs(dil.y-.5));
      stiny*=1.-.24*(1.-smoothstep(.0,.012,spara))*blizko;
      stiny+=.061*hash2(vec2(floor(u*poli),floor(m.y*.319)));
    }
  } else if (kod==${zed.drevo}. || kod==${zed.plech}. || kod==${zed.silo}.) {
    float hranol=kod==${zed.drevo}. ? m.x*5. : m.x*8.83;
    float spoj=fract(hranol);
    stiny+=.17*jemne*cos(hranol*6.283);
    stiny-=.22*jemne*step(.91,spoj);
    if(kod!=${zed.drevo}.) {
      if(fract(m.y*.64)<.053) stiny*=.7;
      mapaLesku=.2;
    } else stiny+=.32*jemne*(noise2(m*vec2(51.,2.))-.5);
  } else if(kod!=${zed.pavilon}. && kod!=${zed.svetlik}. && kod!=${zed.parkovani}. && kod!=${zed.galerie}.) {
    bool cihla=kod==${zed.cihla}. || (zdi.r>zdi.g*2.7 && zdi.r>zdi.b*3.1);
    vec2 meritko=cihla ? vec2(3.91,12.1) :
      kod==${zed.podstavec}. || kod==${zed.hradba}. ? vec2(.91,2.1) : vec2(1.58,3.55);
    vec2 bloky=m*meritko;
    bloky.x+=.51*mod(floor(bloky.y),2.);
    vec2 d=abs(fract(bloky)-.5);
    float spara=smoothstep(.429,.492,max(d.y,d.x*.96));
    float rastr=cihla ? jemne : blizko;
    stiny+=rastr*(.219*(hash2(floor(bloky))-.5)-.28*spara);
    if(cihla) zdi=mix(zdi,vec3(.373,.314,.248),.38*rastr*spara);
  }
  zdi*=stiny;
  zdi*=.59+.41*smoothstep(-.02,.101,y);
  zdi*=1.-.31*smoothstep(.942,.999,y);
  if(kod==${zed.zvonice}. || kod==${zed.vez}. || kod==${zed.lod}. || kod==${zed.oblouk}.) {
    bool zvon=kod==${zed.zvonice}., vez=kod==${zed.vez}.;
    bool kruh=kod==${zed.oblouk}.;
    float roh=min(u,1.-u);
    if (roh<.063 || (!zvon && !vez && dx>.878)) zdi*=dx>.93 ? 1.16 : .71;
    if (zvon || vez) {
      // Dřík zůstává plný až na štěrbinu. Dvojice otvorů se žaluziemi
      // tvoří i u vysoké věže jediné zvonové patro.
      if(abs(y-.665)<.008 || abs(y-.933)<.011) zdi*=1.24;
      if(abs(y-.653)<.004 || abs(y-.912)<.006) zdi*=.52;
      if (dx<.054 && abs(y-.428)<.039) {
        zdi*=dx<.031 && abs(y-.428)<.031 ? .075 : 1.3;
      }
    }
    float vzd=zvon ? abs(dx-.269)/.209 : vez ? dx/.113 : dx/.473;
    float patka=zvon ? .696 : vez ? .773 : kruh ? .305 : .343;
    float vys=(y-patka)/(zvon ? .198 : vez ? .109 : .534);
    float hlava=kruh ? sqrt(max(0.,1.-vzd*vzd)) :
      sqrt(max(0.,1.-vzd*(vzd+.89)/1.89));
    float otvor=min(min(1.-vzd,vys*6.),(1.-.239*(1.-hlava)-vys)*6.);
    if (otvor>-.177) {
      zdi*=otvor<-.096 ? 1.35 : .65;
      if (otvor>0.) {
        vec3 sklo;
        if (zvon || vez) {
          float lamela=.47+.47*smoothstep(.16,.91,fract(m.y*4.05))*blizko;
          sklo=vec3(.069,.051,.041)*lamela;
          if(vzd<.059 && !vez) sklo*=.51;
        } else {
          // Kruhová kružba a olověné pásky. Jen mírné tónované světlo
          // prochází vitráží, bez náhodně rozsvícených bytů.
          vec2 vitraz=vec2(x*19.,vys*56.);
          vec2 vzor=vec2(vitraz.x+vitraz.y,vitraz.x-vitraz.y)*.71;
          float vklad=hash2(floor(vzor));
          sklo=mix(vec3(.026,.045,.059),vec3(.117,.18,.21),vklad);
          if(vklad>.84) sklo=mix(sklo,vec3(.14,.038,.023),.72*blizko);
          if (min(fract(vzor.x),fract(vzor.y))<.09) sklo*=1.-.56*jemne;
          float rozeta=length(vec2(vzd,(vys-.784)*5.31));
          bool zebro=abs(vzd-.374)<.047 && vys<.728 || abs(rozeta-.516)<.063 ||
            (abs(vys-.659)<.009 && rozeta>.55) || (kruh && vzd<.035);
          if(zebro) sklo=vec3(.284,.249,.201);
          else {
            totalEmissiveRadiance+=sklo.bgr*noc*.511;
            mapaLesku=.21;
          }
        }
        zdi=sklo*(.38+.62*smoothstep(.0,.117,otvor));
      }
    }
  } else if(kod==${zed.pavilon}.) {
    // Vrchní malovaná vaznice, sloupy a členěné dřevěné výplně.
    // Japonské svatyně mají přírodní dřevo, pestře malované jsou jen červené stavby.
    float malba=step(zdi.g*2.,zdi.r);
    vec3 zlato=mix(zdi*.62,vec3(.654,.396,.09),malba), drevo=zdi;
    if(y>.772) {
      zdi=vec3(.023,.109,.131)*(.81+.3*noise2(m*3.1));
      float lem=abs(fract((y-.772)*14.)-.5);
      if (lem>.412 || abs(sin(x*12.566)+cos(y*86.))<.16) zdi=mix(zdi,zlato,.79);
      if (malba<.5) zdi=drevo*(lem>.412 ? .5 : .84+.16*noise2(vec2(m.x*.8,m.y*22.)));
    } else if(y<.128) {
      zdi=vec3(.53,.484,.413)*(.83+.31*step(.04,fract(m.y*2.1)));
    } else if(dx>.784) {
      zdi*=.65+.65*max(0.,1.-abs(dx-.914)*11.);
      if(y>.701 || y<.182) zdi=zlato*.74;
    } else {
      float pole=fract(x*5.);
      if(y>.356 && y<.705 && pole>.117 && pole<.883) {
        vec2 vzor=fract(vec2(pole*3.,y*16.));
        bool mrizka=abs(vzor.x-.5)>.411 || abs(vzor.y-.5)>.431;
        zdi=mix(vec3(.041,.045,.039),vec3(.258,.153,.049),mrizka ? .81 : .0);
      } else {
        zdi*=.69+.38*step(.12,pole);
        if(pole<.034 || abs(y-.352)<.011) zdi=mix(zdi,zlato,.63);
      }
    }
  } else if(kod==${zed.sal}. || kod==${zed.sloup}. || kod==${zed.podstavec}. || kod==${zed.hradba}.) {
    if(kod==${zed.sal}. && y>.141 && y<.834) {
      float cleneni=abs(dx-.711);
      zdi*=cleneni<.104 ? 1.15 : cleneni<.157 ? .54 : .825;
      if(dx<.223 && y>.31 && y<.692) zdi*=.31+.46*step(.71,fract(x*21.));
    }
    if(kod==${zed.sloup}. && y>.09 && y<.929) zdi*=.84+.19*sin(u*3.1416)+.084*cos(u*18.85)*blizko;
    if(abs(y-.11)<.019 || abs(y-.915)<.022) zdi*=1.26;
    if(abs(y-.141)<.013 || abs(y-.874)<.017) zdi*=.64;
  } else if(kod==${zed.galerie}.) {
    // Velké desky obkladu, prosklené vstupní podlaží a místy úzké svislé okno.
    vec2 deska=vec2(m.x*.36+.5*mod(floor(m.y*.61),2.),m.y*.61), okraj=abs(fract(deska)-.5);
    zdi*=.95+.1*hash2(floor(deska));
    zdi*=1.-.42*blizko*smoothstep(.478,.494,max(okraj.x,okraj.y*.98));
    float pole=floor(u*poli), los=hash2(vec2(pole,floor(poli)+3.)), pric=fract(u*poli*4.);
    bool foyer=y>.018 && y<.262 && (los<.68 || poli<2.5), okno=!foyer && y>.36 && y<.82 && los>.79 && dx<.17;
    if(foyer || okno) {
      float sloupek=okno ? step(.13,dx) : step(.462,abs(pric-.5));
      float pas=okno ? step(.47,abs(fract(y*9.)-.5)) : step(.246,y)+step(y,.03);
      vec3 sklo=mix(vec3(.052,.071,.083),vec3(.205,.262,.297),smoothstep(.02,.27,y));
      zdi=mix(sklo,vec3(.115,.121,.127),clamp(sloupek+pas,0.,1.)*max(.35,blizko));
      if(sloupek+pas<.5) { mapaLesku=.17; totalEmissiveRadiance+=vec3(.92,.74,.48)*noc*.24*(.6+.4*los); }
    }
    if(y>.962) zdi*=.72;
  } else if(kod==${zed.svetlik}. || kod==${zed.vetrani}. || kod==${zed.parkovani}.) {
    bool garaz=kod==${zed.parkovani}.;
    float v=garaz ? fract(m.y*.336) : y;
    if(v>.635 && v<.851 && dx<.83) {
      if(kod==${zed.vetrani}. || garaz) zdi*=.13+.14*step(.61,fract(m.y*9.));
      else {
        zdi=mix(vec3(.086,.113,.124),vec3(.341,.426,.48),smoothstep(.64,.85,v));
        if(fract(x*6.)<.061) zdi*=.28;
        mapaLesku=.31;
      }
    } else {
      zdi*=.92+.094*sin(m.x*26.)*jemne;
      if(dx>.97 || v>.937) zdi*=.59;
    }
  }
  diffuseColor.rgb=mix(zdi,diffuseColor.rgb,smoothstep(417.,736.,dal));
`;
