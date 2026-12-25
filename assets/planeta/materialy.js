// Mikroreliéf a povětrnostní vrstva jsou společné pro povrch terénu,
// průčelí, střešní krytinu i pruhy vozovek. Vše v metrech.
export const povetrnost = `
// Plocha viděná shora je vršek i tehdy, když má síť otočené pořadí vrcholů.
float svisle=normalize(vNormal*mat3(viewMatrix)).y;
float horni=(vViewPosition*mat3(viewMatrix)).y>0. ? abs(svisle) : max(0.,svisle);
float blizkost=1.-smoothstep(21.,86.,dal);
float nerovnost=0.;
// Natřený rám okna (lesk .06, viz okna.js) nemá zrno omítky.
float drsne=smoothstep(0.,.012,abs(mapaLesku-.06));
float ledNaZemi=pocasiZeme.y, bila=0.;
float zvlhceni=pocasiZeme.x;
vec2 plochaSveta=misto.xz+posun;
vec2 sour=plochaSveta + vec2(.63,.91)*misto.y;
#ifdef STAVBY
  // Na zdi běží vzor podél stěny a svisle. Půdorysné souřadnice by ho natáhly do šikmých čar.
  if(patro.x>=0.){
    vec3 nZdi=normalize(vNormal*mat3(viewMatrix));
    sour=vec2(dot(plochaSveta,vec2(nZdi.z,-nZdi.x)),misto.y);
  }
#endif
vec3 makroDetail=texture2D(zrno,sour/18.).rgb;
vec3 mikroDetail=texture2D(zrno,sour/1.53).rgb;
float detailKamene=mikroDetail.g-.5;
float lesk=0.;
#ifdef STAVBY
  bool silnice=patro.x>-3.4 && patro.x< -2.6;
  bool chodnik=patro.x>-4.4 && patro.x< -3.6;
  bool parkoviste=abs(patro.x+90.)<.48;
  bool dlazbaCesty=patro.x< -75.5 && patro.x> -80.5;
  bool draha=patro.x< -64.5 && patro.x> -65.5 || patro.x< -68.5 && patro.x> -69.5;
  // Výplně polygonů mohou mít v datech opačné pořadí vrcholů.
  if(parkoviste || chodnik || silnice || dlazbaCesty || draha) horni=abs(normalize(vNormal*mat3(viewMatrix)).y);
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
      float spina=dal<86. ? praskliny(m,.013+.0013*dal) : 0.;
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
      nerovnost-=.0061*sparaChodniku*(1.-smoothstep(3.,9.,dal));
      diffuseColor.rgb*=1.+blizkost*(.21*detailKamene-.15*sparaChodniku);
      lesk=.044+zvlhceni*.36;
    }
  } else if (parkoviste) {
    // Mimo vozovku zůstává sníh souvislý i tam, kde chybí podélná osa.
    diffuseColor.rgb*=1.+blizkost*(.19*detailKamene+.14*(makroDetail.g-.5));
    lesk=.064+zvlhceni*.35;
  } else if (draha) {
    diffuseColor.rgb*=1.+blizkost*(.2*detailKamene+.08*(makroDetail.g-.5));
    lesk=.07+zvlhceni*.42;
  } else if (strecha) {
    // Vlny tašek a drážky plechu nese kresba krytiny (krytina.js), plochá střecha je bez nich.
    nerovnost+=reliefStrechy+.003*detailKamene;
    lesk=.086+zvlhceni*.21;
  } else {
    drsne*=zrnoZdi;
    nerovnost+=.0023*detailKamene*(1.-mapaLesku)+reliefStrechy;
    diffuseColor.rgb*=1.+blizkost*(1.-mapaLesku)*(.15+.85*drsne)*(.138*detailKamene+.147*(makroDetail.r-.5));
    lesk=.018;
  }
  diffuseColor.rgb*=1.-zvlhceni*(horni*.18+.08);
  float nahore=smoothstep(.47,.86,horni+.34*(makroDetail.b-.5));
  float stopy=silnice ? .73-.55*smoothstep(.07,.22,abs(abs((patro.x+3.)*4.)-.62)) : 0.;
  // Ležící sníh. Z vozovky ho odhrnuli ke kraji, na vedlejších ulicích zůstal ujetý
  // mezi kolejemi. Chodník je prošlapaný, na střeše leží souvisle.
  float lezici=leziSneh(misto.y);
  if(lezici>.004){
    float pres=abs((patro.x+(silnice?3.:4.))*4.), misty=texture2D(zrno,plochaSveta/460.,3.6).g;
    float kraj=smoothstep(.7,.97,pres+.3*(makroDetail.r-.5));
    if(silnice){
      // Zbytky se táhnou ve směru jízdy.
      float zbytky=mix(texture2D(zrno,vec2(pres*.31+.17*step(-3.,patro.x),patro.y*.009)).g,.54,smoothstep(40.,190.,dal));
      kraj=smoothstep(.74,.96,pres+.24*(zbytky-.5));
      float ujety=smoothstep(.5,.58,misty)*(.78-stopy*.6);
      // V krutém mrazu sůl nepůsobí a vozovka zůstane pod uježděným sněhem.
      ujety=max(ujety,zamrz.w*(.8-.42*stopy+.3*(zbytky-.5)));
      diffuseColor.rgb*=1.-.22*lezici;
      lezici*=max(ujety,max(.84*kraj,.46*smoothstep(.45,.78,zbytky)-stopy*.12));
    }else if(chodnik) lezici*=mix(max(.24+.5*smoothstep(.4,.66,misty),.7*zamrz.w),.95,kraj);
    // Z dráhy pluhy a kartáče odmetou sníh hned.
    else if(draha) lezici*=.06+.5*smoothstep(.56,.8,misty+.3*(makroDetail.g-.5));
    else if(parkoviste || dlazbaCesty) lezici*=max(.34+.6*smoothstep(.36,.62,misty+.3*(makroDetail.g-.5)),.78*zamrz.w);
  }
  float napadlo=smoothstep(.08,.84,max(ledNaZemi*(.71+.29*makroDetail.g)-stopy*.53,lezici*(.8+.2*makroDetail.g)));
  bila=nahore*napadlo;
  diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(makroDetail.r),bila);
#else
  // Spáry dlažby naruší pravidelnost při pohledu ze strany.
  // Spára užší než pár bodů obrazovky by se v reliéfu rozpadla na čárky.
  nerovnost-=.006*sparaZeme*dlazba*reliefSpar;
  nerovnost+=.018*(makroDetail.b-.5)+.0075*(mikroDetail.r-.5);
  lesk=.012+(druhZeme==3. || druhZeme==5. ? 0. : .067)*dlazba+.11*zvlhceni;
  vec3 listi=mix(vec3(.33,.22,.11),vec3(.67,.295,.052),makroDetail.b);
  float zelen=step(diffuseColor.r*1.1,diffuseColor.g)*step(diffuseColor.b*1.3,diffuseColor.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,listi*.56,zelen*(sezona.y*.26+sezona.z*.23)*(1.-poprasek));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.14,.91),zelen*sezona.x);
  bila=poprasek;
#endif
// Tabule skla je hladká. Zrno omítky by na ní rozházelo odlesky do teček.
// Sníh zasype vlny plechu, tašky i spáry.
nerovnost=(nerovnost+.0027*detailKamene)*(1.-smoothstep(.2,.45,mapaLesku))*(.12+.88*drsne)*(1.-.82*bila);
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
mapaLesku=clamp(max(mapaLesku,lesk)*(1.-.72*max(ledNaZemi,bila)),0.,1.);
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
