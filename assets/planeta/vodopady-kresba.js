// Kreslení vodopádů: padající voda, pěna pod ní, vodní tříšť a duha.
// Světlo, vítr i opar sdílí s oblohou a vodou, síť připravil vodopady.js.
import * as T from '../vendor/three-187/three.module.js';
import { zaklad } from './obloha.js?v=9bdad19e';
import { podilKod } from './opar.js?v=9bdad19e';

// Duha leží 42° od místa, kam padá stín pozorovatele. Uvnitř je fialová.
const spolecne = `
uniform vec4 o_les;
vec3 denniSvetlo(){
  vec3 s=mix(vec3(.016,.039,.096),vec3(1.),den);
  return s*mix(vec3(1.),vec3(1.,.68,.54),teplo)*(1.-mraky*.36);
}
vec3 duha(vec3 dir){
  float a=degrees(acos(clamp(dot(dir,-sun),-1.,1.)));
  vec3 x=(vec3(42.,41.3,40.6)-a)/vec3(.62,.6,.66);
  vec3 y=(vec3(50.4,51.5,52.7)-a)/vec3(1.1,1.1,1.2);
  float cisto=den*(1.-mraky*mraky)*smoothstep(.02,.14,sun.y);
  return (exp(-x*x)+.16*exp(-y*y))*cisto;
}
vec3 vOparu(vec3 rgb,vec3 dir){
  vec3 barva=mix(vzduch(normalize(vec3(dir.x,max(0.,dir.y),dir.z))),o_les.rgb,o_les.a);
  return mix(rgb,barva,podilOparu(cameraPosition,bod));
}`;

const vystup = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;

function opona(uniforms) {
  return new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec4 tok;
      attribute float druh;
      varying vec3 bod, kolmo;
      varying vec4 proud;
      varying float pena;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        bod=world.xyz; kolmo=normal; proud=tok; pena=druh;
        gl_Position=projectionMatrix*viewMatrix*world;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying vec3 bod, kolmo;
      varying vec4 proud;
      varying float pena;
      ${zaklad}${podilKod}${spolecne}
      void main(){
        #include <logdepthbuf_fragment>
        vec3 dir=normalize(bod-cameraPosition);
        // Vzorek se veze s vodou: místo výšky používá čas od hrany, prameny
        // se proto při zrychlování samy protahují.
        float u=proud.x, t=proud.y-cas, k=proud.w;
        float zavoj=sum(vec2(u*.105+19.,t*.62));
        float pramen=sum(vec2(u*.47+zavoj*1.1,t*1.55+7.));
        float vlakno=sum(vec2(u*1.7+pramen*1.3,t*2.9));
        float kapky_=sum(vec2(u*5.3+vlakno,t*5.6+31.));
        // Zblízka se prameny rozpadnou na jednotlivé kapky.
        float zblizka=1.-smoothstep(9.,46.,distance(bod,cameraPosition));
        if(zblizka>.01)kapky_=mix(kapky_,.55*kapky_+.45*sum(vec2(u*17.+vlakno,t*15.)),zblizka);
        float trsy=.31*zavoj+.30*pramen+.23*vlakno+.16*kapky_;
        // Skála pod vodou proud trvale dělí na užší prameny.
        float skala=sum(vec2(u*.23+3.,5.))*.6+sum(vec2(u*.9,11.))*.4;
        float hustota=k*(1.12+.3*skala)-.62*(1.-k)*(1.-skala);
        float alfa=smoothstep(.98-hustota*.95,1.42-hustota*.95,trsy+.36);
        alfa*=smoothstep(.04,.62,proud.z+(pramen-.5)*.5*(1.-proud.z));
        float hrana=1.-smoothstep(.1,1.15,proud.y+.8*(vlakno-.5));
        vec3 bila=mix(vec3(.46,.58,.63),vec3(.93,.965,.985),smoothstep(.27,.63,trsy));
        // Na hraně je silný proud ještě hladký a prosvítá zelenou barvou.
        vec3 sklo=mix(vec3(.10,.27,.25),vec3(.52,.68,.66),smoothstep(.35,.75,trsy));
        vec3 rgb=mix(bila,sklo,hrana*smoothstep(.55,1.,k)*.72);
        if(pena>1.5){
          // Potok je tmavý a odráží nebe, zbělá jen v peřejích.
          float pruhy=.40*sum(vec2(u*.55+3.,t*.9))+.34*sum(vec2(u*1.9+pramen,t*2.1))+.26*kapky_;
          float bile=smoothstep(1.02-k*.78,1.34-k*.72,pruhy+.34);
          vec3 vlna=normalize(kolmo*sign(kolmo.y)+vec3(pramen-.5,0.,vlakno-.5)*.55), odraz=reflect(dir,vlna);
          float lesk=.05+.6*pow(1.-clamp(dot(-dir,vlna),0.,1.),4.);
          vec3 tmava=mix(vec3(.055,.085,.078),vec3(.12,.18,.165),zavoj)*denniSvetlo();
          rgb=mix(tmava,vzduch(normalize(vec3(odraz.x,abs(odraz.y)+.05,odraz.z))),lesk);
          float bok=clamp(dot(normalize(kolmo*sign(kolmo.y)),sun)*.55+.55,.3,1.);
          rgb=mix(rgb,mix(vec3(.52,.62,.66),vec3(.9,.94,.96),vlakno)*denniSvetlo()*bok,bile);
          alfa=smoothstep(.02,.42,proud.z+(pramen-.5)*.34)*mix(.78,.97,bile)*smoothstep(0.,.2,k);
          gl_FragColor=vec4(vOparu(rgb,dir),clamp(alfa,0.,1.));
          if(gl_FragColor.a<.012)discard;${vystup}
          return;
        }
        if(pena>.5){
          vec2 p=(bod+pocatek).xz;
          float a=sum(p*.34-vec2(cas*.21,cas*.13)), b=sum(p*1.25+vec2(cas*.42,-cas*.37)), c=sum(p*4.1-vec2(cas*.9,cas*.5));
          float bubliny=.42*a+.34*b+.24*c;
          alfa=smoothstep(.95-k*.62,1.34-k*.62,bubliny+.30)*smoothstep(0.,.45,proud.z);
          rgb=mix(vec3(.60,.74,.76),vec3(.93,.97,.98),smoothstep(.35,.7,bubliny));
        }
        vec3 n=normalize(kolmo);
        if(dot(n,dir)>0.)n=-n;
        // Voda rozptyluje světlo dovnitř, stinná strana proto není tmavá.
        float osvit=clamp(dot(n,sun)*.62+.5,0.,1.);
        vec3 stin=mix(vec3(.50,.60,.70),vec3(1.),smoothstep(.12,.72,osvit));
        rgb*=denniSvetlo()*mix(stin,vec3(.86),mraky*mraky);
        rgb+=duha(dir)*.1*smoothstep(.6,2.4,proud.y)*(1.-pena);
        gl_FragColor=vec4(vOparu(rgb,dir),clamp(alfa,0.,1.));
        if(gl_FragColor.a<.012)discard;${vystup}
      }`,
  });
}

function trist(uniforms) {
  return new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float cas, vitr;
      uniform vec2 smerVetru;
      attribute vec4 pata, let_;
      varying vec3 bod;
      varying vec2 misto;
      varying float sila, vek, zem;
      void main(){
        float z=fract(cas/let_.y+let_.z), r=pata.w*(.5+.9*z);
        vec3 stred=pata.xyz+vec3(0.,r*.42+let_.x*pow(z,.8),0.);
        stred.xz+=smerVetru*z*(.25+vitr)*(2.+let_.x*.22);
        vec3 svet=(modelMatrix*vec4(stred,1.)).xyz;
        float d=distance(svet,cameraPosition);
        misto=position.xy; vek=let_.z*61.; zem=(modelMatrix*vec4(pata.xyz,1.)).y;
        sila=2.4*let_.w*smoothstep(0.,.14,z)*pow(1.-z,1.1)*smoothstep(r*.45,r*1.7,d);
        vec3 vpravo=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 nahoru=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        svet+=(vpravo*position.x+nahoru*position.y)*r*step(.003,sila);
        bod=svet;
        gl_Position=projectionMatrix*viewMatrix*vec4(svet,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying vec3 bod;
      varying vec2 misto;
      varying float sila, vek, zem;
      ${zaklad}${podilKod}${spolecne}
      void main(){
        #include <logdepthbuf_fragment>
        float r=length(misto);
        if(r>1.)discard;
        float n=.5*sum(misto*1.9+vek+vec2(0.,-cas*.12))+.31*sum(misto*4.3+vek*1.7+vec2(cas*.1,-cas*.2))+.19*sum(misto*9.7+vek*2.3);
        float alfa=sila*(1.-smoothstep(.15,1.,r+(n-.5)*.9))*(.45+.95*n)*smoothstep(-.4,3.2,bod.y-zem);
        if(alfa<.004)discard;
        vec3 dir=normalize(bod-cameraPosition);
        float proti=pow(max(0.,dot(dir,sun)),6.);
        vec3 rgb=vec3(.86,.915,.95)*denniSvetlo()*(1.+.35*proti*den);
        rgb+=duha(dir)*.62;
        gl_FragColor=vec4(vOparu(rgb,dir),min(.9,alfa));${vystup}
      }`,
  });
}

// Přidá vodopády do scény. Vrací jejich místa pro zvuk.
export function vodopady(scena,data,uniformy) {
  const v = data.vodopady;
  if (!v?.pole.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(v.body,3));
  geo.setAttribute('tok',new T.BufferAttribute(v.tok,4));
  geo.setAttribute('druh',new T.BufferAttribute(v.druh,1));
  geo.setIndex(new T.BufferAttribute(v.pole,1));
  geo.computeVertexNormals();
  const voda = new T.Mesh(geo,opona(uniformy));
  Object.assign(voda.userData,{ druh:'vodopad', predmety:v.predmety });
  voda.renderOrder = 9;
  scena.add(voda);
  if (!v.mlha.length) return;
  const kusy = new T.InstancedBufferGeometry(), n = v.mlha.length/8;
  kusy.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  kusy.setIndex([0,1,2,0,2,3]);
  const zasobnik = new T.InstancedInterleavedBuffer(v.mlha,8);
  kusy.setAttribute('pata',new T.InterleavedBufferAttribute(zasobnik,4,0));
  kusy.setAttribute('let_',new T.InterleavedBufferAttribute(zasobnik,4,4));
  kusy.instanceCount = n;
  const mlha = new T.Mesh(kusy,trist(uniformy));
  mlha.frustumCulled = false;
  mlha.renderOrder = 10;
  mlha.raycast = () => {};
  mlha.userData.druh = 'trist';
  scena.add(mlha);
}
