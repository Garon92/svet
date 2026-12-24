// Posun osy U vybere materiál. Druhá složka zůstává v metrech.
// Na proskleném čele vikýře jsou místo metrů podíly šířky a výšky.
import { typ } from './ctvrt.js?v=91dc935f';

export const tasky=-3000, izolace=-8000, plech=-13000, bridlice=-18000, vikyr=-23000;
export const glazura=-28000;
export const otvorLucerny=-33000;
// Dál následují −38000 a −43000, fólie a tabule skleníku (sklenik.js).
// Betonová terasa teplých krajů a střecha skládaná z tabulí vlnitého plechu.
export const terasa=-48000, vlnovka=-53000;
const TERASY=new Set(['suche','stredomori','tropy','monzun','vysocina','kolonie']);
// Kde se šikmá střecha kryje hlavně vlnitým nebo trapézovým plechem (odhad).
const zPlechu=new Set(('NGA GHA CIV BEN TGO SEN GMB GIN GNB SLE LBR CMR GAB GNQ COG COD CAF TCD MLI NER BFA MRT SDN SDS SOM DJI ERI ETH KEN UGA TZA RWA BDI '+
  'MWI ZMB ZWE MOZ AGO COM BWA NAM LSO SWZ HTI DOM JAM TTO GUY SUR BLZ HND NIC PAN CRI PHL PNG SLB VUT WSM TON FJI NCL PLW FSM KIR TLS NPL BGD MNG ISL').split(' '));
export function druhStrechy(d,profil) {
  if(d.schody) return -49;
  if((d.glazura || d.modelStrechy==='pagoda') &&
      (!d.materialStrechy || ['tile','tiles','roof_tiles','clay_tiles'].includes(d.materialStrechy))) return glazura;
  switch (d.materialStrechy) {
    case 'corrugated_metal': return vlnovka;
    case 'copper': case 'tin': case 'metal': case 'steel': case 'zinc': case 'metal_sheet': return plech;
    case 'slate': case 'shingle': case 'wood_shingle': return bridlice;
    case 'tile': case 'tiles': case 'roof_tiles': case 'clay_tiles': return tasky;
    case 'concrete': case 'tar_paper': case 'asphalt': case 'gravel': case 'bitumen': return izolace;
  }
  if (d.arch===typ.hala || d.modelStrechy==='dome' || d.modelStrechy==='onion') return plech;
  const stat=profil.stat || profil.odhadJizdy;
  if (!d.stit) return TERASY.has(profil.region) && stat!=='USA' ? terasa : izolace;
  if (d.modelStrechy==='jehlan') return bridlice;
  if (zPlechu.has(stat) && d.styl*17%1<.92) return vlnovka;
  // V Kalifornii prozradí tašku její barva na leteckém snímku, jinak bývá na střeše asfaltový šindel.
  if (stat==='USA' && profil.region==='kolonie') return d.krytina!=null ? (d.krytina>>16&255)>1.42*(d.krytina>>8&255) ? tasky : bridlice : d.styl<.35 ? tasky : bridlice;
  if ((d.arch===typ.veranda || d.arch===typ.bungalov) && profil.region!=='stredomori' && d.styl>.23) return plech;
  // Vlnitý plech na jižní polokouli, asfaltový šindel v Severní Americe.
  if (profil.region==='zapad' && ['AUS','NZL','ZAF','NAM','BWA'].includes(profil.stat) && d.styl>.4) return plech;
  if (profil.region==='zapad' && ['USA','CAN'].includes(profil.stat)) return bridlice;
  if (profil.region==='vysocina' || (profil.region==='sever' && d.styl>.43)) return plech;
  if (d.arch===typ.radovy || profil.region==='vychod' || profil.region==='sever') return bridlice;
  return tasky;
}

// Pálená taška je na leteckých snímcích vybledlá. Opar přidá všem barvám totéž
// a šikmé světlo ubere sytost: červená ku zelené tam vychází 1,5 až 2,4, na
// fotkách z ulic 3,1. Jas se nemění a střech bez červené se úprava netýká.
const hladce=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t);};
export function sytaTaska({r,g,b}) {
  const p=r/Math.max(g,.004), m=b/Math.max(g,.004), k=hladce(1.25,1.75,p)*(1-hladce(.95,1.15,m));
  const P=p+k*.62*Math.max(0,3-p), M=m+k*(Math.min(m,.66)-m);
  const G=(.3*r+.59*g+.11*b)/(.3*P+.59+.11*M), strop=k ? Math.min(1,.56/Math.max(.001,P*G)) : 1, s=1+k*(strop-1);
  return {r:P*G*s,g:G*s,b:M*G*s};
}
const naSvetlo=v=>v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4, zeSvetla=v=>v<=.0031308 ? 12.92*v : 1.055*v**(1/2.4)-.055;
export function syta(rgb) {
  const c=sytaTaska({r:naSvetlo((rgb>>16)/255),g:naSvetlo((rgb>>8&255)/255),b:naSvetlo((rgb&255)/255)});
  return [c.r,c.g,c.b].reduce((s,v)=>s*256+Math.round(255*Math.min(1,Math.max(0,zeSvetla(v)))),0);
}
export const taskaZeSnimku=`
vec3 sytaTaska(vec3 c){
  float p=c.r/max(c.g,.004), m=c.b/max(c.g,.004), k=smoothstep(1.25,1.75,p)*(1.-smoothstep(.95,1.15,m));
  p+=k*.62*max(0.,3.-p); m=mix(m,min(m,.66),k);
  float g=dot(c,vec3(.3,.59,.11))/(.3*p+.59+.11*m);
  return vec3(p,1.,m)*g*mix(1.,min(1.,.56/max(.001,p*g)),k);
}
`;

export const povrchStrechy=`
  if (patro.x<-35500. && patro.x>-45500.) {
    // Skleník. Podél lodi v metrech, napříč jedna loď na dvě jednotky, od žlabu přes hřeben ke žlabu.
    bool tabule=patro.x<-40500.;
    float u=patro.x+(tabule ? 43000. : 38000.), v=abs(mod(patro.y,2.)-1.), ru=fwidth(u), rv=fwidth(patro.y);
    float pricle=abs(fract(u*(tabule ? .91 : .42))-.5)*(tabule ? 1.1 : 2.38), jemne=1.-smoothstep(.1,.6,ru);
    diffuseColor.rgb*=.93+.1*noise2(vec2(u*.23,floor(patro.y*.5)*7.))+(tabule ? .07*(hash2(floor(vec2(u*.91,patro.y*2.)))-.5)*jemne : .08*(noise2(vec2(u*1.9,patro.y*2.))-.5)*jemne);
    // Příčky, světlý hřeben a žlab mezi loděmi.
    diffuseColor.rgb*=1.+(tabule ? .22 : -.13)*(1.-smoothstep(.012,.03+ru,pricle))*jemne;
    float zlab=1.-smoothstep(.05,.08+rv,1.-v), siroke=1.-smoothstep(.25,.9,rv);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.51,.49)*(tabule ? 1.1 : .55),.75*zlab*siroke);
    mapaLesku=tabule ? .8 : .34;
  } else if (patro.x<-30500. && patro.x>-35500.) {
    float x=abs(patro.x+32999.5)*2.;
    float y=patro.y;
    float okraj=min(min(.65-x,y-.085),.768+.153*sqrt(max(0.,1.-x*x*2.37))-y);
    if(okraj>0.) {
      diffuseColor.rgb=vec3(.014,.019,.016)*(.8+.41*step(.22,fract(x*3.)));
    } else {
      diffuseColor.rgb*=x>.81 ? .64 : 1.24;
      if(abs(y-.128)<.027 || y>.948 || -okraj<.024) diffuseColor.rgb=vec3(.67,.391,.113);
      mapaLesku=.434;
    }
  } else if (patro.x<-25200. && patro.x>-30500.) {
    // Podélné válce a krátké přesahy glazovaných tašek. Věž používá
    // místní obvodovou souřadnici, aby žebra sledovala každý svah.
    vec2 radky=vec2((patro.x+28000.)*3.2,patro.y*3.75);
    vec2 d=fract(radky);
    vec2 ostrost=1.-smoothstep(vec2(.26),vec2(.81),fwidth(radky));
    float oblouk=cos(6.283*d.x);
    float vlna=ostrost.x*(.282*oblouk-.108*sin(d.x*12.566));
    float hrana=ostrost.y*(.15*d.y-.29*smoothstep(.72,.995,d.y));
    diffuseColor.rgb*=.872+.17*noise2(misto.xz*.48)+vlna+hrana;
    mapaLesku=.325+.159*vlna;
  } else if (patro.x<-21000. && patro.x>-25200.) {
    // Čelo vikýře je součástí sítě střechy. Rám i světlík jsou symetrické.
    float okraj=abs(patro.x+23000.-.5);
    float h=patro.y;
    if(okraj<.32 && h>.159 && h<.874) {
      diffuseColor.rgb=vec3(.16,.104,.074);
      if(okraj>.019 && okraj<.288 && h>.202 && h<.844 && abs(h-.618)>.021) {
        diffuseColor.rgb=mix(vec3(.055,.078,.099),vec3(.28,.387,.473),h);
        mapaLesku=.84;
        totalEmissiveRadiance+=vec3(.56,.284,.089)*noc*.61;
      }
    }
  } else {
    bool tasky=patro.x>-5500.;
    bool vlnovka=patro.x<-50500., terasa=patro.x<-45500. && !vlnovka;
    bool plech=patro.x<-10500. && patro.x>-15500.;
    bool bridlice=patro.x<-15500. && patro.x>-20500.;
    vec2 m=naStene.xy;
    vec2 hustota=(tasky ? vec2(4.32,2.77) : bridlice ? vec2(3.21,4.27) : plech ? vec2(1.74,.19) : terasa ? vec2(.29,.31) : vlnovka ? vec2(1.18,.43) : vec2(.93,.22)), radky=m*hustota;
    vec2 ex=dFdx(radky), ey=dFdy(radky), bodu=sqrt(ex*ex+ey*ey);
    float skvrny=noise2(m*.39)+.47*noise2(m*1.22);
    float kryt=.785+.276*skvrny;
    vymysl=kryt/.988;
    // Déšť kreslí na šikmé střeše svislé šmouhy.
    if(tasky || bridlice || plech || vlnovka) kryt+=.13*(noise2(vec2(m.x*1.9,m.y*.17))-.5)*ostre(1.9*max(length(vec2(dFdx(m.x),dFdy(m.x))),.001));
    mapaLesku=plech ? .48 : vlnovka ? .4 : tasky ? .126 : bridlice ? .215 : .045;
    if (dal<620.) {
      // Tabule vlnitého plechu má po celé ploše jednu barvu. Pás lepenky nebo falcovaného
      // plechu je dlouhý, ostrou hranu má jen k sousedovi a po délce se barva mění plynule.
      // Tašková střecha je skoro celá stejná, ze snímku bere jen nádech.
      vec2 velky=vlnovka ? vec2(1.18,.43) : plech ? vec2(.87,.38) : tasky || bridlice || terasa ? vec2(1.12) : vec2(.93,.44);
      vec2 mira=vec2(length(vec2(dFdx(m.x),dFdy(m.x))),length(vec2(dFdx(m.y),dFdy(m.y))))*velky;
      zPrvku=1.-smoothstep(.24,.5,max(mira.x,mira.y));
      verne=tasky || bridlice ? .34 : plech ? .6 : terasa ? 1. : .8;
      // Flek na betonu nemá rovný kraj. Čtení ze snímku proto jen rozvlníme, skvrny a mapy
      // tím dostanou členitý okraj místo rozmazaného.
      if(terasa) prvek=.95*(vec2(noise2(m*1.9),noise2(m*1.9+17.3))-.5)+.62*(vec2(noise2(m*5.3+3.1),noise2(m*5.3+41.))-.5);
      else if(!tasky && !bridlice){
        vec2 q=m*velky, kraj=(.5-abs(fract(q)-.5))/max(vec2(.0001),mira);
        prvek=(floor(q)+.5)/velky-m;
        if(!vlnovka){ prvek.y=.3*(noise2(m*1.9+17.3)+noise2(m*5.3+41.)-1.); kraj.y=kraj.x; }
        uvnitrPrvku=smoothstep(0.,1.,min(kraj.x,kraj.y));
      }
    }
    if (dal<245.) {
      // Řadě, na kterou nezbudou dva body obrazu, by se vzor slil do oblouků. Slábne
      // proto včas, každý směr zvlášť, a zůstane po něm jeho průměr.
      vec2 ostrost=1.-smoothstep(vec2(.19),vec2(.47),bodu);
      if (bridlice) radky.x+=.5*mod(floor(radky.y),2.);
      vec2 d=fract(radky);
      float okraj, los=hash2(floor(radky))-.5, zrnko=noise2(m*19.)-.5;
      zrnko*=ostre(19.*max(length(dFdx(m)),length(dFdy(m))));
      if (tasky) {
        float vlna=cos(6.283*d.x);
        okraj=ostrost.x*.138*vlna+ostrost.y*(.16*d.y-.406*smoothstep(.773,1.,d.y)-.034);
        reliefStrechy=.008*ostrost.x*vlna;
      } else if (plech || vlnovka) {
        // Stojatá drážka, u vlnitého plechu překrytý okraj tabule. Tenká čára zdálky zeslábne, nerozpadne se.
        float spoj=min(d.x,1.-d.x), siroka=.051+bodu.x, stin=.123+bodu.x;
        float falc=(1.-smoothstep(0.,siroka,spoj))*.051/siroka;
        okraj=ostrost.x*(plech ? 1. : .45)*(.39*falc-.42*(1.-smoothstep(0.,stin,abs(d.x-.096)))*.123/stin+.031);
        reliefStrechy=(plech ? .012 : .006)*ostrost.x*falc;
        if(vlnovka){
          float vln=m.x*11.8, vlna=cos(6.283*vln), vlnek=1.-smoothstep(.19,.47,bodu.x*10.);
          float presah=(1.-smoothstep(0.,.035+bodu.y,d.y))*.035/(.035+bodu.y);
          okraj+=.13*vlnek*vlna-.5*ostrost.y*(presah-.0175);
          reliefStrechy+=.005*vlnek*vlna;
          // Tabule jsou různě staré. Rez začíná u hřebíků a spojů, natřená střecha rezne míň.
          float stari=hash2(floor(radky)+31.7), rez=smoothstep(.52,.83,.5*stari+.62*noise2(m*vec2(1.6,.7)+9.)+.14*presah);
          float natreno=smoothstep(.02,.2,max(vColor.b,vColor.g)-vColor.r);
          rez*=(.75-.5*natreno)*max(ostrost.x*ostrost.y,.4);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.62,.45),rez);
          kryt+=.12*los*ostrost.x*ostrost.y;
          mapaLesku*=1.-.7*rez;
        }
      } else if (bridlice) {
        float hrana=d.y+ostrost.x*.266*pow(abs(d.x-.5)*2.,3.);
        okraj=ostrost.y*(.17*d.y-.31*smoothstep(.78,.951,hrana)-.023)-ostrost.x*ostrost.y*.18*smoothstep(.91,.995,d.x);
        reliefStrechy=-.003*ostrost.y*d.y;
      } else if (terasa) {
        // Potěr po polích, spáry a mapy po vyschlé vodě.
        vec2 kraj=min(d,1.-d), sire=.006+bodu;
        vec2 spara=(1.-smoothstep(vec2(0.),sire,kraj))*.006/sire;
        float louze=noise2(m*.23+5.3)+.3*noise2(m*.9);
        okraj=.12*zrnko-.34*max(spara.x,spara.y)-.12*smoothstep(.66,.74,louze)+.07*smoothstep(.8,.95,louze);
        los*=.42;
      } else {
        vec2 sire=.045+bodu, spoj=smoothstep(1.-sire,vec2(1.),d)*.045/sire;
        okraj=-.2*max(spoj.x,spoj.y)+.153*zrnko;
        los*=.6;
      }
      kryt+=(1.-smoothstep(100.,245.,dal))*(okraj+.217*los*ostrost.x*ostrost.y);
    }
    diffuseColor.rgb*=kryt;
  }
`;
