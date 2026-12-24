// Čtení mapy dlouhých stínů v shaderech. Soubor je zvlášť, protože ho přes horizont.js čte
// i pracovní vlákno a to nemá kvůli jednomu textu načítat celou knihovnu Three.js.

// Podíl stínu v bodě p s normálou n. Hledá se kousek před plochou, zeď ani střecha pak nestíní
// samy sebe. Čtyři nejbližší body se porovnají každý zvlášť, hrana stínu proto leží přesně.
export const stinKod = `
uniform highp sampler2D stropStinu;
uniform vec4 osaStinu;    // směr ke světlu, převýšení paprsku na metr, strana mapy
uniform vec4 miraStinu;   // dno, rozsah, podíl světla zachycený řídkou korunou, bodů na stranu
uniform vec2 stredStinu;  // střed mapy, jde za hráčem
uniform float silaStinu;  // zmizí pod mraky a se sluncem těsně nad obzorem
float dlouhyStin(vec3 p, vec3 n, float odstup){
  if(silaStinu<.01) return 0.;
  float bod=osaStinu.w/miraStinu.w;
  p.xz+=n.xz*1.5*bod-stredStinu;
  odstup+=1.8*bod;
  vec2 r=vec2(dot(p.xz,osaStinu.xy)+odstup,dot(p.xz,vec2(-osaStinu.y,osaStinu.x)));
  float okraj=osaStinu.w*.5-max(abs(r.x),abs(r.y));
  if(okraj<bod) return 0.;
  vec2 t=(r/osaStinu.w+.5)*miraStinu.w-.5, f=fract(t);
  ivec2 i=ivec2(t);
  vec4 a=texelFetch(stropStinu,i,0), b=texelFetch(stropStinu,i+ivec2(1,0),0), c=texelFetch(stropStinu,i+ivec2(0,1),0), d=texelFetch(stropStinu,i+1,0);
  const vec2 v=vec2(65280.,255.)/65535.;
  vec4 plne=vec4(dot(a.rg,v),dot(b.rg,v),dot(c.rg,v),dot(d.rg,v)), ridke=vec4(dot(a.ba,v),dot(b.ba,v),dot(c.ba,v),dot(d.ba,v));
  float y=p.y+.25+odstup*osaStinu.z, ostrost=1./clamp(1.2*osaStinu.z*bod,.25,.8);
  plne=clamp((plne*miraStinu.y+miraStinu.x-y)*ostrost+.5,0.,1.);
  ridke=clamp((ridke*miraStinu.y+miraStinu.x-y)*ostrost+.5,0.,1.)*miraStinu.z;
  plne=max(plne,ridke);
  plne.xy=mix(plne.xz,plne.yw,f.x);
  return mix(plne.x,plne.y,f.y)*smoothstep(0.,60.,okraj)*silaStinu;
}`;
