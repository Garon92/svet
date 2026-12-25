// Štěrkové, mlatové a hliněné cesty. Kameny a hlínu mají ve skenu (skeny.js), tady vzniká jen to,
// co v něm být nemůže: rozdrolený okraj, udusané koleje a prorostlá krajnice. Rozměry jsou v metrech.
export const kresbaSypke=`
  // Příčná poloha je −1 až 1. Jak rychle se mění, prozradí polovinu šířky pásu.
  float napric=(patro.x+typPovrchu)*2.381;
  vec2 naX=dFdx(misto.xz), naY=dFdy(misto.xz);
  float dvojice=naX.x*naY.y-naX.y*naY.x, zmenaX=dFdx(napric), zmenaY=dFdy(napric);
  vec2 spad=vec2(naY.y*zmenaX-naX.y*zmenaY,naX.x*zmenaY-naY.x*zmenaX)/(abs(dvojice)<1.e-9 ? 1.e-9 : dvojice);
  float pulka=clamp(1./max(.01,length(spad)),.35,8.), odOsy=abs(napric)*pulka;
  float dalka=1.-smoothstep(45.,130.,dal), drobne=1.-smoothstep(8.,28.,dal);
  float hrana=pulka-odOsy-min(1.,pulka)*dalka*(.17*noise2(misto.xz*.9)+.09*noise2(misto.xz*3.7));
  // Poslední decimetry se drolí po kamíncích.
  if(hrana<0. || drobne>0. && noise2(misto.xz*31.)>.24+smoothstep(0.,.17,hrana)+1.-drobne) discard;
  // Auto má kola metr a půl od sebe. Pěšina je vyšlapaná uprostřed, široká ulice v několika stopách.
  float kolej=dalka*(1.-(pulka<1. ? smoothstep(.2,.9,abs(napric)) : pulka<2.3 ? smoothstep(.15,.4,abs(odOsy-.74)) :
    smoothstep(.05,.22,abs(abs(napric)-.42))));
  float krajnice=dalka*(1.-smoothstep(.03,.4,hrana));
  silaSterku=1.12-.42*kolej;
  diffuseColor.rgb*=1.+.17*(noise2(misto.xz*.23)-.5)+.12*(noise2(misto.xz*1.3)-.5)+.07*kolej+.25*zrnko*(1.-.8*zapniSkeny);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.8,.62),.8*krajnice);
`;
