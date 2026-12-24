// Povrch svatyní: tašky, kvádry, kachle, dřevo, zlato i plech. Vzor kreslí shader v metrech
// podél zdi a po spádu střechy, zdálky ho nahradí průměrná barva.
import { lezici } from './snih.js?v=2d26f6f2';

export const kresba = `
  uniform vec4 pocasiZeme; uniform float sNoc;
  varying vec3 sVzor, sKde; varying vec3 sNorm;
  ${lezici('pocasiZeme')}
  float sNahoda(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  float sSum(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
    return mix(mix(sNahoda(i),sNahoda(i+vec2(1.,0.)),f.x),mix(sNahoda(i+vec2(0.,1.)),sNahoda(i+1.),f.x),f.y); }
  // Spára mezi dílky s periodou jedna, šířka se drží velikosti bodu obrazovky.
  float sSpara(float x, float w){ float b=max(fwidth(x),1e-4), k=.5-abs(fract(x)-.5); return (1.-smoothstep(w,w+b*1.4,k))*(1.-smoothstep(.22,.7,b)); }
  vec3 sBarva(vec3 c, out float lesk, out float svit){
    vec2 p=sVzor.xy; float k=floor(sVzor.z+.5); lesk=0.; svit=0.;
    float bod=max(fwidth(p.x),fwidth(p.y)), hruby=sSum(p*.37), jemny=sSum(p*3.1)*(1.-smoothstep(.06,.3,bod));
    c*=.9+.13*hruby+.07*jemny;
    if(k==1.){ float r=floor(p.y/.46), x=p.x/1.05+.5*mod(r,2.); c*=1.+(1.-smoothstep(.06,.4,bod))*.12*(sNahoda(vec2(floor(x),r))-.5); c*=1.-.2*max(sSpara(x,.012),sSpara(p.y/.46,.025)); }
    else if(k==4.){ float blizko=1.-smoothstep(.05,.2,bod), v=cos(6.2832*p.x/.3); c*=1.+blizko*(.16*v-.02); c*=1.-.3*sSpara(p.y/.34,.07)*blizko; c*=1.+(1.-smoothstep(.1,.5,bod))*.13*(sNahoda(floor(p/vec2(.3,.34)))-.5); }
    else if(k==5.){ vec2 q=p/vec2(.62,.8), i=floor(q); float n=sNahoda(i), blizko=1.-smoothstep(.12,.7,bod);
      vec3 b=n<.2?vec3(.75,.32,.3):n<.4?vec3(.25,.5,.62):n<.6?vec3(.86,.68,.3):n<.8?vec3(.36,.56,.34):vec3(.84,.74,.62); b*=b;
      vec2 f=abs(fract(q)-.5); float postava=smoothstep(.46,.3,f.x*(1.+f.y*.7)); c=mix(c,b,blizko*postava*.75); c*=1.-blizko*.45*(1.-postava); }
    else if(k==6.){ c*=1.-.28*sSpara(p.x/.21,.045); c*=1.+(1.-smoothstep(.05,.2,bod))*.16*(sNahoda(vec2(floor(p.x/.21),2.))-.5+.5*(sSum(vec2(p.x*26.,p.y*1.4))-.5)); }
    else if(k==7.){ float r=floor(p.y/.075), x=p.x/.24+.5*mod(r,2.), z=1.-smoothstep(.02,.09,bod); c*=1.+z*.24*(sNahoda(vec2(floor(x),r))-.5); c=mix(c,vec3(.55,.45,.36),.45*z*max(sSpara(x,.03),sSpara(p.y/.075,.09))); }
    else if(k==8.){ lesk=1.; c*=.94+.3*(sSum(p*8.)-.35)*(1.-smoothstep(.03,.12,bod))+.08*jemny; }
    else if(k==9.){ float b=max(fwidth(p.x),1e-3)/.62, s=abs(fract(p.x/1.24)-.5)*2.; c=mix(c,vec3(.42,.075,.05),smoothstep(.5-b,.5+b,s)*(1.-smoothstep(.4,1.4,b))+.5*smoothstep(.4,1.4,b)); }
    else if(k==10.){ float z=1.-smoothstep(.06,.34,bod); vec2 q=p/.66; q=vec2(q.x+q.y,q.x-q.y); vec2 f=abs(fract(q)-.5); float mriz=smoothstep(.36,.42,max(f.x,f.y)), hvezda=smoothstep(.2,.16,abs(f.x-f.y)+.35*(f.x+f.y)); c=mix(c,vec3(.86,.85,.78),z*.62*mriz); c=mix(c,vec3(.03,.1,.32),z*.6*hvezda); lesk=.22; }
    else if(k==11.){ float b=max(fwidth(p.y),1e-3)/.5, s=abs(fract(p.y/1.)-.5)*2.; c=mix(c,c*vec3(.66,.4,.32),(smoothstep(.5-b,.5+b,s)*(1.-smoothstep(.4,1.4,b))+.5*smoothstep(.4,1.4,b))*.8); c*=1.-.14*sSpara(p.y/.5,.03); }
    else if(k==12.){ float z=1.-smoothstep(.03,.16,bod); c*=1.+z*.5*(sSum(vec2(p.x*24.,p.y*2.2))-.5); c*=1.-.24*sSpara(p.y/.3+.2*sSum(vec2(p.x*3.,1.)),.12); }
    else if(k==13.){ vec2 m=p/.17; float mriz=max(sSpara(m.x,.15),sSpara(m.y,.15)), z=1.-smoothstep(.05,.14,bod); c*=mix(.86,.42+.85*mriz,z)*(1.-.5*sSpara(p.x/.86,.035)); svit=.2*(1.-z*mriz); }
    else if(k==14.){ float z=1.-smoothstep(.05,.2,bod); float mriz=max(sSpara(p.x/.3,.09),sSpara(p.y/.34,.08)); c=mix(c,c*1.9+.03,z*.6*mriz); lesk=.5*(1.-mriz); svit=.85*(1.-z*.7*mriz); }
    else if(k==15.){ c*=.86+.3*sSum(p*vec2(.9,.5)); c*=1.+.1*(sSum(vec2(p.x*7.,p.y*1.6))-.5); }
    else if(k==16.){ float z=1.-smoothstep(.08,.45,bod), y=fract(p.y/.62); c*=1.-z*(.34*smoothstep(.12,.0,y)+.12*smoothstep(.55,.62,y)*smoothstep(.8,.72,y)); c*=1.-.1*sSpara(p.x/.7,.05)*z; }
    else if(k==17.){ svit=1.2; }
    else if(k==19.||k==20.){ vec2 q=vec2(abs(p.x),p.y)*2.2; float z=1.-smoothstep(.05,.24,bod), v=sin(q.x*3.1+1.7*sin(q.y*2.3))*sin(q.y*3.1+1.7*sin(q.x*2.3)), zl=mix(.8,smoothstep(-.42,-.02,v),z);
      c=mix(k==19.?vec3(.3,.035,.03):vec3(.02,.075,.2),c*(1.18+.25*z*smoothstep(.1,.7,v)),zl); lesk=zl; }
    else if(k==18.){ lesk=.75; c*=1.-.14*sSpara(p.x/.6,.03); }
    return c;
  }`;

export function materialSvatyn(T, uniformy, opar) {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniformy);
    shader.vertexShader = 'attribute vec3 vzor; varying vec3 sVzor, sKde, sNorm;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n sVzor=vzor; sKde=(modelMatrix*vec4(position,1.)).xyz; sNorm=normal;');
    shader.fragmentShader = kresba + '\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sLesk, sSvit; diffuseColor.rgb=sBarva(diffuseColor.rgb,sLesk,sSvit); vec3 sN=normalize(sNorm);
        float sBily=max(pocasiZeme.y,leziSneh(sKde.y))*smoothstep(.42,.8,sN.y); diffuseColor.rgb=mix(diffuseColor.rgb,barvaSnehu(sSum(sVzor.xy*.7)),sBily); sLesk*=1.-sBily;`)
      .replace('#include <opaque_fragment>', `
        vec3 sPohled=normalize(sKde-cameraPosition), sOdraz=reflect(sPohled,sN);
        float sNebe=smoothstep(-.5,.7,sOdraz.y);
        outgoingLight*=1.+sLesk*(.8*sNebe-.12);
        outgoingLight+=sLesk*(1.-sNoc)*.1*sNebe*vec3(.8,.9,1.);
        outgoingLight+=sNoc*sSvit*vec3(1.,.62,.28)*.55;
        #include <opaque_fragment>`);
    opar?.(shader);
  };
  material.customProgramCacheKey = () => 'svatyne';
  return material;
}
