// Mikroreliéf a povětrnostní vrstva jsou společné pro povrch terénu,
// průčelí, střešní krytinu i pruhy vozovek. Vše v metrech.
export const povetrnost = `
float horni=max(.0,normalize(vNormal*mat3(viewMatrix)).y);
float blizkost=1.-smoothstep(21.,86.,dal);
float nerovnost=0.;
// Natřený rám okna (lesk .06, viz okna.js) nemá zrno omítky.
float drsne=smoothstep(0.,.012,abs(mapaLesku-.06));
float ledNaZemi=pocasiZeme.y;
float zvlhceni=pocasiZeme.x;
vec2 plochaSveta=misto.xz+posun;
vec2 sour=plochaSveta + vec2(.63,.91)*misto.y;
vec3 makroDetail=texture2D(zrno,sour/18.).rgb;
vec3 mikroDetail=texture2D(zrno,sour/1.53).rgb;
float detailKamene=mikroDetail.g-.5;
float lesk=0.;
#ifdef STAVBY
  bool silnice=patro.x>-3.4 && patro.x< -2.6;
  bool chodnik=patro.x>-4.4 && patro.x< -3.6;
  bool parkoviste=abs(patro.x+90.)<.48;
  bool dlazbaCesty=patro.x< -75.5 && patro.x> -80.5;
  // Výplně polygonů mohou mít v datech opačné pořadí vrcholů.
  if(parkoviste || chodnik || silnice || dlazbaCesty) horni=abs(normalize(vNormal*mat3(viewMatrix)).y);
  bool strecha=patro.x< -100.;
  if (silnice || chodnik) {
    // Mřížky u obrubníků, opravy asfaltu a nepravidelné praskliny.
    float napric=(patro.x+(silnice?3.:4.))*4.;
    float obruba=smoothstep(.72,.99,abs(napric));
    if(silnice){
      float z=patro.y+8.*step(0.,napric);
      float y=mod(z+3.,23.)-11.5;
      float sirka=abs(abs(napric)-.853);
      vec2 m=plochaSveta+vec2(.21)*makroDetail.r+.048*mikroDetail.rr;
      float lom=abs(noise2(m*.97)-.53);
      float spina=(1.-smoothstep(.002,.021,lom))*smoothstep(.46,.79,makroDetail.b);
      vec2 oprava=abs(fract(vec2(napric*1.6,z*.105)+.026*mikroDetail.rb)-.5);
      float zasah=smoothstep(.20,.224,oprava.x)*(1.-smoothstep(.29,.32,oprava.y));
      float tmave=zasah*step(.77,hash2(floor(vec2(napric*1.6,z*.105))));
      float prach=obruba*(.32+.81*makroDetail.r);
      diffuseColor.rgb*=1.+blizkost*(.39*detailKamene-.55*spina-.26*tmave-.24*prach);
      diffuseColor.rgb+=blizkost*prach*vec3(.039,.022,.008);
      if(sirka<.061 && abs(y)<.29 && dal<52.){
        float otvory=step(.51,fract((y+.22)*20.))*step(sirka,.046)*step(abs(y),.226);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.088,.084,.076)*(1.-otvory*.89),blizkost);
        nerovnost-=otvory*.004;
      }
      nerovnost-=.0058*spina+.002*tmave;
      lesk=.083+zvlhceni*(.24+.52*obruba);
    } else {
      vec2 mriz=vec2((patro.x+4.)*12.,patro.y*2.2);
      mriz.x+=.5*mod(floor(mriz.y),2.);
      vec2 spary=abs(fract(mriz)-.5);
      float spoj=smoothstep(.412,.486,max(spary.x,spary.y));
      nerovnost-=.0061*spoj;
      diffuseColor.rgb*=1.+blizkost*(.21*detailKamene-.15*spoj);
      lesk=.044+zvlhceni*.36;
    }
  } else if (parkoviste) {
    // Mimo vozovku zůstává sníh souvislý i tam, kde chybí podélná osa.
    diffuseColor.rgb*=1.+blizkost*(.19*detailKamene+.14*(makroDetail.g-.5));
    lesk=.064+zvlhceni*.35;
  } else if (strecha) {
    nerovnost+=.008*sin(patro.x*25.)+.003*detailKamene;
    lesk=.086+zvlhceni*.21;
  } else {
    nerovnost+=.0023*detailKamene*(1.-mapaLesku);
    diffuseColor.rgb*=1.+blizkost*(1.-mapaLesku)*(.15+.85*drsne)*(.138*detailKamene+.147*(makroDetail.r-.5));
    lesk=.018;
  }
  diffuseColor.rgb*=1.-zvlhceni*(horni*.18+.08);
  float nahore=smoothstep(.47,.86,horni+.34*(makroDetail.b-.5));
  float stopy=silnice ? .73-.55*smoothstep(.07,.22,abs(abs((patro.x+3.)*4.)-.62)) : 0.;
  float napadlo=smoothstep(.08,.84,ledNaZemi*(.71+.29*makroDetail.g)-stopy*.53);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.824,.917)*(.73+.41*makroDetail.r),nahore*napadlo);
#else
  // Kamenné spáry naruší pravidelnost při pohledu ze strany.
  vec2 rez=mat2(.949,-.316,.316,.949)*plochaSveta*vec2(4.25,5.25);
  rez.x+=.5*mod(floor(rez.y),2.);
  vec2 spary=abs(fract(rez)-.5);
  float ryha=smoothstep(.416,.487,max(spary.x,spary.y));
  nerovnost-=.006*ryha*dlazba;
  nerovnost+=.018*(makroDetail.b-.5)+.0075*(mikroDetail.r-.5);
  lesk=.012+.067*dlazba+.11*zvlhceni;
  vec3 listi=mix(vec3(.33,.22,.11),vec3(.67,.295,.052),makroDetail.b);
  float zelen=step(diffuseColor.r*1.1,diffuseColor.g)*step(diffuseColor.b*1.3,diffuseColor.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,listi*.56,zelen*(sezona.y*.26+sezona.z*.23)*(1.-poprasek));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.14,.91),zelen*sezona.x);
#endif
// Tabule skla je hladká. Zrno omítky by na ní rozházelo odlesky do teček.
nerovnost=(nerovnost+.0027*detailKamene)*(1.-smoothstep(.2,.45,mapaLesku))*(.12+.88*drsne);
if(zvlhceni>.035 && horni>.84 && dal<140.){
  float tvar=makroDetail.b+.26*(mikroDetail.r-.5)+.23*(makroDetail.r-.5);
  float kaluze=smoothstep(.54,.635,tvar)*smoothstep(.9,.99,horni)*zvlhceni;
  vec2 bunka=floor(plochaSveta*2.);
  vec2 vlna=fract(plochaSveta*2.)-.5;
  float postup=fract(casPovrchu*1.58+hash2(bunka));
  float polomer=length(vlna);
  float dopad=cos(81.*(polomer-.5*postup))*(1.-smoothstep(.01,.08,abs(polomer-.46*postup)))*
    (1.-postup)*step(.45,hash2(bunka+1.));
  nerovnost=mix(nerovnost,.0014*dopad+.0006*detailKamene,kaluze);
  diffuseColor.rgb*=1.-.33*kaluze;
  lesk=mix(lesk,.96,kaluze);
}
mapaLesku=clamp(max(mapaLesku,lesk)*(1.-.72*ledNaZemi),0.,1.);
`;

// Gradient pole výšek v tečné rovině bez dalšího atributu pro tangenty.
// Derivace mají smysl jen tam, kde je rozlišení alespoň několik pixelů.
export const jemnyRelief = `
vec3 osax=dFdx(-vViewPosition);
vec3 osay=dFdy(-vViewPosition);
vec3 bx=cross(osay,normal);
vec3 by=cross(normal,osax);
float jakobian=dot(osax,bx);
vec3 gradient=sign(jakobian)*(dFdx(nerovnost)*bx+dFdy(nerovnost)*by);
normal=normalize(normal-gradient*min(blizkost/max(abs(jakobian),1.e-9),.43/max(length(gradient),1.e-9)));
`;
