// Věci v rukou skutečných postav: deštník, taška, telefon, kufr a fotoaparát.
// Počátek každého tvaru je v místě, kde ho drží prsty. Osy jsou stejné jako
// u postavy: vpravo +X, nahoru +Y, dopředu −Z. Jednotkou je metr.
import { zaZady } from './zivot-modely.js?v=0e2abc97';
import { srovnejPocatek, ulice, uliceVrcholu, ztlumUlici, pridejSvetla } from './zivot-svetlo.js?v=0e2abc97';

// Jeden tvar z několika jednoduchých těles, barva je v každém vrcholu.
function skladacka(T) {
  const p=[], n=[], b=[], m=new T.Object3D(), bod=new T.Vector3(), c=new T.Color();
  function dil(geo,barva,x=0,y=0,z=0,uprav) {
    m.position.set(x,y,z); m.rotation.set(0,0,0); m.scale.set(1,1,1);
    uprav?.(m);
    m.updateMatrix();
    const kolmo=new T.Matrix3().getNormalMatrix(m.matrix), g=geo.index ? geo.toNonIndexed() : geo;
    c.set(barva);
    for(let i=0;i<g.attributes.position.count;i++) {
      bod.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrix);
      p.push(bod.x,bod.y,bod.z);
      bod.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(kolmo).normalize();
      n.push(bod.x,bod.y,bod.z);
      b.push(c.r,c.g,c.b);
    }
    geo.dispose();
  }
  function hotovo() {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(b,3));
    geo.computeBoundingSphere();
    return geo;
  }
  return {dil,hotovo};
}
// Tyč mezi dvěma body.
function tyc(T,dil,barva,a,b,r) {
  const A=new T.Vector3(...a), B=new T.Vector3(...b), d=B.clone().sub(A);
  dil(new T.CylinderGeometry(r,r,d.length(),6,1),barva,...A.add(B).multiplyScalar(.5).toArray(),
    m=>m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
}

export const DESTNIK=.8, KUFR=.88;
const tvary={
  // Osm polí napnutých mezi dráty. Mezi nimi je látka prohnutá dovnitř.
  destnik(T,dil) {
    const n=8, r=.53, p=[], radky=[[0,.17],[.34,.142],[.68,.082],[1,0]];
    const bod=(u,j)=>{
      const f=2*Math.PI*u/n, pole=Math.abs(u%1-.5)<.01, [s,y]=radky[j];
      const q=s*r*(pole ? .925-.05*s : 1);
      return [q*Math.sin(f),DESTNIK+y+(pole ? .012*s : 0),q*Math.cos(f)];
    };
    for(let u=0;u<n;u+=.5) for(let j=0;j<radky.length-1;j++) {
      const a=bod(u,j), b=bod(u+.5,j), c=bod(u+.5,j+1), d=bod(u,j+1);
      if(j) p.push(...a,...c,...b);
      p.push(...a,...d,...c);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.computeVertexNormals();
    dil(geo,'#ffffff');
    tyc(T,dil,'#4a4d50',[0,.05,0],[0,DESTNIK+.2,0],.0055);
    tyc(T,dil,'#1c1a19',[0,-.07,0],[0,.07,0],.0135);
    dil(new T.TorusGeometry(.026,.0115,6,8,Math.PI),'#1c1a19',0,-.07,-.026,m=>m.rotation.set(Math.PI,Math.PI/2,0));
  },
  // Plátěná taška se dvěma uchy, dole trochu širší nákupem.
  taska(T,dil) {
    const g=new T.BoxGeometry(.33,.37,.12,3,3,2), q=g.attributes.position;
    for(let i=0;i<q.count;i++) {
      const t=.5-q.getY(i)/.37, x=q.getX(i)/.165;
      q.setZ(i,q.getZ(i)*(.22+.95*Math.sin(Math.min(1,.12+t)*1.9))*(1-.3*x*x));
      q.setX(i,q.getX(i)*(.94+.08*t));
    }
    g.computeVertexNormals();
    dil(g,'#ffffff',0,-.455,0);
    for(const z of [-.013,.013]) {
      const body=[[-.085,-.28],[-.066,-.12],[-.03,-.022],[0,-.004],[.03,-.022],[.066,-.12],[.085,-.28]];
      for(let i=1;i<body.length;i++) tyc(T,dil,'#cfcac0',[body[i-1][0],body[i-1][1],z],[body[i][0],body[i][1],z],.0065);
    }
  },
  telefon(T,dil) {
    dil(new T.BoxGeometry(.073,.15,.0085),'#17191c');
    dil(new T.PlaneGeometry(.067,.142),'#5b748c',0,0,.0046);
  },
  // Kufr visí na madle, kolečka má dole na zadní straně. Celý se naklání s madlem.
  kufr(T,dil) {
    const g=new T.BoxGeometry(.37,.53,.225,4,5,2), q=g.attributes.position;
    for(let i=0;i<q.count;i++) {
      const x=q.getX(i)/.185, y=q.getY(i)/.265, z=q.getZ(i)/.1125, r=Math.max(0,Math.abs(x)+Math.abs(y)+Math.abs(z)-2);
      const s=1-.075*r;
      q.setXYZ(i,q.getX(i)*s,q.getY(i)*s,q.getZ(i)*(1-.12*r));
    }
    g.computeVertexNormals();
    dil(g,'#ffffff',0,-KUFR+.315,-.03);
    for(const x of [-.11,-.037,.037,.11]) dil(new T.BoxGeometry(.012,.44,.006),'#bdbdbd',x,-KUFR+.315,-.1435);
    for(const x of [-.07,.07]) tyc(T,dil,'#8d9194',[x,-KUFR+.56,.035],[x,-.012,.035],.0065);
    dil(new T.BoxGeometry(.165,.026,.026),'#1b1c1e',0,0,.028);
    for(const x of [-.145,.145]) for(const z of [-.09,.05])
      dil(new T.CylinderGeometry(.028,.028,.022,10),'#141414',x,-KUFR+.028,z,m=>m.rotation.set(0,0,Math.PI/2));
  },
  foto(T,dil) {
    dil(new T.BoxGeometry(.128,.082,.05),'#1b1c1e');
    dil(new T.BoxGeometry(.052,.024,.044),'#222326',0,.05,0);
    dil(new T.CylinderGeometry(.033,.035,.066,14),'#131415',.004,-.004,-.056,m=>m.rotation.set(Math.PI/2,0,0));
    dil(new T.CircleGeometry(.026,14),'#40566b',.004,-.004,-.0895,m=>m.rotation.set(0,Math.PI,0));
  },
};

// Kdo stojí těsně u kamery, by zakryl výhled, a proto se ztratí. Měří se od kvádru
// kolem celé postavy, aby zmizela najednou i s tím, co drží. Foťák zvednutý k očím
// je od kamery dál než jeho majitel a dřív po něm zůstával viset ve vzduchu.
export const zmizeniOsoby=`float zmizeniOsoby(mat4 vztah,float zady) {
  vec3 meritko=vec3(length(vztah[0].xyz),length(vztah[1].xyz),length(vztah[2].xyz));
  vec3 okraj=abs(-vztah[3].xyz*mat3(vztah)/(meritko*meritko)-vec3(0.,.887,0.))-vec3(.24,.887,.226);
  float videt=smoothstep(mix(.062,1.45,zady),mix(.48,1.95,zady),max(max(okraj.x,okraj.z),okraj.y));
  // Řídké tečky z člověka těsně u kamery by vypadaly jako vada obrazu.
  return zady>.5 && videt<.3 ? 0. : videt;
}
`;

export function rekvizity(T,scena,{pocet,svetla}) {
  const site={}, barva=new T.Color(), vysledek=new T.Matrix4();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'rekvizity';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.zZady=zaZady;
    pridejSvetla(T,shader,svetla);
    shader.vertexShader='uniform float zZady;\nattribute mat4 zMajitel;\nvarying float zViditelnost;\n'+zmizeniOsoby+ulice+uliceVrcholu+shader.vertexShader
      .replace('#include <project_vertex>',`#include <project_vertex>
        mat4 umisteni=modelMatrix*instanceMatrix;
        zViditelnost=min(zmizeniOsoby(modelViewMatrix*zMajitel,zZady),
          smoothstep(mix(.25,1.6,zZady),mix(.6,2.1,zZady),length(mvPosition.xyz)));
        zMisto=vec4((umisteni*vec4(position,1.)).xyz+zPocatek,length(mvPosition.xyz));
        zVenek=normalize(mat3(umisteni)*normal);
        zUlice=svetloUlice();`);
    shader.fragmentShader='varying float zViditelnost;\n'+ulice+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(zViditelnost<1. && zViditelnost<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))) discard;`)
      .replace('#include <aomap_fragment>',ztlumUlici);
  };
  function sit(druh) {
    const s=skladacka(T);
    tvary[druh](T,s.dil);
    const m=new T.InstancedMesh(s.hotovo(),mat,pocet);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,barva);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.geometry.setAttribute('zMajitel',new T.InstancedBufferAttribute(new Float32Array(16*pocet),16).setUsage(T.DynamicDrawUsage));
    m.count=0;
    m.name=druh;
    m.castShadow=druh!=='telefon';
    m.raycast=()=>{};
    m.onBeforeRender=srovnejPocatek(T);
    scena.add(m);
    return site[druh]=m;
  }
  return {
    site,
    zacni() { for(const m of Object.values(site)) m.count=0; },
    // Matice postavy a k ní místní poloha předmětu.
    pridej(druh,postava,mistni,odstin) {
      const m=site[druh]||sit(druh);
      if(m.count>=pocet) return;
      m.setMatrixAt(m.count,vysledek.multiplyMatrices(postava,mistni));
      postava.toArray(m.geometry.attributes.zMajitel.array,16*m.count);
      m.setColorAt(m.count++,barva.setRGB(odstin[0],odstin[1],odstin[2]));
    },
    hotovo() {
      for(const m of Object.values(site)) {
        if(!(m.visible=m.count>0)) continue;
        m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=m.geometry.attributes.zMajitel.needsUpdate=true;
        m.computeBoundingSphere();
      }
    },
    zrus() {
      for(const m of Object.values(site)) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); }
      mat.dispose();
    },
  };
}
