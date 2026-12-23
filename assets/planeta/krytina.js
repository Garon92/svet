// Posun osy U vybere materiál. Druhá složka zůstává v metrech.
// Na proskleném čele vikýře jsou místo metrů podíly šířky a výšky.
import { typ } from './ctvrt.js?v=b41c4def';

export const tasky=-3000, izolace=-8000, plech=-13000, bridlice=-18000, vikyr=-23000;
export const glazura=-28000;
export const otvorLucerny=-33000;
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
  if ((d.arch===typ.veranda || d.arch===typ.bungalov) && profil.region!=='stredomori' && d.styl>.23) return plech;
  // Vlnitý plech na jižní polokouli, asfaltový šindel v Severní Americe.
  if (profil.region==='zapad' && ['AUS','NZL','ZAF','NAM','BWA'].includes(profil.stat) && d.styl>.4) return plech;
  if (profil.region==='zapad' && ['USA','CAN'].includes(profil.stat)) return bridlice;
  if (profil.region==='vysocina' || (profil.region==='sever' && d.styl>.43)) return plech;
  if (d.arch===typ.radovy || profil.region==='vychod' || profil.region==='sever') return bridlice;
  return tasky;
}

export const povrchStrechy=`
  if (patro.x<-30500.) {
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
