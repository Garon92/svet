// Posun osy U vybere materiál. Druhá složka zůstává v metrech.
// Na proskleném čele vikýře jsou místo metrů podíly šířky a výšky.
import { typ } from './ctvrt.js?v=03e5d8b3';

export const tasky=-3000, izolace=-8000, plech=-13000, bridlice=-18000, vikyr=-23000;
export const glazura=-28000;
export const otvorLucerny=-33000;
// Dál následují −38000 a −43000, fólie a tabule skleníku (sklenik.js).
// Kde se šikmá střecha kryje hlavně vlnitým nebo trapézovým plechem (odhad).
const zPlechu=new Set(('NGA GHA CIV BEN TGO SEN GMB GIN GNB SLE LBR CMR GAB GNQ COG COD CAF TCD MLI NER BFA MRT SDN SDS SOM DJI ERI ETH KEN UGA TZA RWA BDI '+
  'MWI ZMB ZWE MOZ AGO COM BWA NAM LSO SWZ HTI DOM JAM TTO GUY SUR BLZ HND NIC PAN CRI PHL PNG SLB VUT WSM TON FJI NCL PLW FSM KIR TLS NPL BGD MNG ISL').split(' '));
export function druhStrechy(d,profil) {
  if(d.schody) return -49;
  if((d.glazura || d.modelStrechy==='pagoda') &&
      (!d.materialStrechy || ['tile','tiles','roof_tiles','clay_tiles'].includes(d.materialStrechy))) return glazura;
  switch (d.materialStrechy) {
    case 'copper': case 'tin': case 'metal': case 'steel': case 'zinc': case 'metal_sheet':
    case 'corrugated_metal': return plech;
    case 'slate': case 'shingle': case 'wood_shingle': return bridlice;
    case 'tile': case 'tiles': case 'roof_tiles': case 'clay_tiles': return tasky;
    case 'concrete': case 'tar_paper': case 'asphalt': case 'gravel': case 'bitumen': return izolace;
  }
  if (d.arch===typ.hala || d.modelStrechy==='dome' || d.modelStrechy==='onion') return plech;
  if (!d.stit) return izolace;
  if (d.modelStrechy==='jehlan') return bridlice;
  const stat=profil.stat || profil.odhadJizdy;
  if (zPlechu.has(stat) && d.styl*17%1<.92) return plech;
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
  if (patro.x<-35500.) {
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
  } else if (patro.x<-30500.) {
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
  } else if (patro.x<-25200.) {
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
  } else if (patro.x<-21000.) {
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
    bool plech=patro.x<-10500. && patro.x>-15500.;
    bool bridlice=patro.x<-15500.;
    vec2 m=vec2(patro.x+(tasky ? 3000. : bridlice ? 18000. : plech ? 13000. : 8000.),patro.y);
    float skvrny=noise2(m*.39)+.47*noise2(m*1.22);
    float kryt=.785+.276*skvrny;
    mapaLesku=plech ? .48 : tasky ? .126 : bridlice ? .215 : .045;
    if (dal<245.) {
      vec2 radky=m*(tasky ? vec2(4.32,2.77) : bridlice ? vec2(3.21,4.27) : plech ? vec2(1.74,.19) : vec2(.93,.22));
      float ostrost=1.-smoothstep(.245,1.05,max(fwidth(radky.x),fwidth(radky.y)));
      if (bridlice) radky.x+=.5*mod(floor(radky.y),2.);
      vec2 d=fract(radky);
      float okraj;
      if (tasky) okraj=.138*cos(6.283*d.x)+.16*d.y-.406*smoothstep(.773,1.,d.y);
      else if (plech) {
        float spoj=min(d.x,1.-d.x);
        okraj=.39*(1.-smoothstep(.0,.051,spoj))-.42*(1.-smoothstep(.0,.123,abs(d.x-.096)));
      } else if (bridlice) {
        float hrana=d.y+.266*pow(abs(d.x-.5)*2.,3.);
        okraj=.17*d.y-.31*smoothstep(.78,.951,hrana)-.18*smoothstep(.91,.995,d.x);
      } else okraj=-.153*smoothstep(.95,.99,max(d.x,d.y))+.153*(noise2(m*19.)-.5);
      kryt+=ostrost*(1.-smoothstep(100.,245.,dal))*(okraj+.217*(hash2(floor(radky))-.5));
    }
    diffuseColor.rgb*=kryt;
  }
`;
