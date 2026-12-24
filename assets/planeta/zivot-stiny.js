// Jediný průchod pro kontaktní stíny a odlesky světel na silnici. Rovina se přizpůsobí
// podélnému i příčnému sklonu. Stíny neúčinkují při fotografickém průzkumu.
import { mlhaStinu, silaVMlze } from './opar.js?v=b0e06344';

const rozmery={
  autobus:[3.02,9.49], dodavka:[2.59,5.67], kolo:[.85,2.38],
  skutr:[.96,2.5], terenni:[2.57,5.24], riksa:[1.86,3.54], auto:[2.44,4.91],
  volavka:[.53,.81], racek:[.49,.67], zebra:[1.47,2.84], lavicka:[1.25,1.3],
  holub:[.35,.49], pevec:[.23,.38], pes:[.64,1.26], tapir:[1.54,2.67], kapybara:[.79,1.63], liska:[.54,1.12],
};
const chodec=[1.11,1.34];

export function kontaktniStiny(T,scena,teren,uspora) {
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    ...mlhaStinu(T), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:`
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      varying vec2 misto;
    varying vec3 vrstva;
    void main() {
      misto=uv*2.-1.;
      vrstva=instanceColor;
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>

    }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      varying vec2 misto;
    varying vec3 vrstva;
    void main() {
      #include <logdepthbuf_fragment>

      if(vrstva.g>0.) {
        float u=misto.y*.5+.5;
        float d=(abs(misto.x)-vrstva.b)/(u*.42+.133);
        float kuzel=exp(-d*d)*smoothstep(0.,.144,u)*(1.-smoothstep(.19,1.,u));
        gl_FragColor=vec4(.978,.897,.714,kuzel*vrstva.g);
        ${silaVMlze}
        return;
      }
      vec2 u=misto*misto;
      float okraj=dot(u,u);
      float stred=dot(misto,misto);
      float a=.44*(1.-smoothstep(.07,.96,okraj))+.56*(1.-smoothstep(0.,.61,stred));
      gl_FragColor=vec4(.028,.033,.049,a*vrstva.r);
      ${silaVMlze}
    }`,
  });
  const limit=uspora ? 60 : 160;
  const sit=new T.InstancedMesh(geo,material,limit), matice=new T.Object3D(), barva=new T.Color();
  sit.name='Kontaktní stíny';
  sit.frustumCulled=false;
  sit.count=0;
  sit.raycast=()=>{};
  sit.setColorAt(0,barva);
  sit.instanceColor.setUsage(T.DynamicDrawUsage);
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scena.add(sit);
  return {
    zacni(){sit.count=0;},
    pridej(o,y,vpredu,vzadu,d,velikost,noc=0) {
      if(sit.count>=limit || o.dalka>68**2 || o.typ==='hroch') return;
      const [sirka,delka]=rozmery[o.typ] || (o.auto ? rozmery.auto : chodec);
      const r=o.auto ? .75 : .295;
      const zleva=teren(o.x+o.dz*r,o.z-o.dx*r,o.most), zprava=teren(o.x-o.dz*r,o.z+o.dx*r,o.most);
      matice.position.set(o.x,y+.018,o.z);
      matice.rotation.set(Math.atan2(vpredu-vzadu,2*d),Math.atan2(-o.dx,-o.dz),Math.atan2(zprava-zleva,2*r),'YXZ');
      matice.scale.set(o.vuz ? o.vuz[1]+.63 : sirka*velikost,1,o.vuz ? o.vuz[0]+.82 : delka*velikost);
      matice.updateMatrix();
      sit.setMatrixAt(sit.count,matice.matrix);
      const sila=(o.auto ? .45 : .325)*Math.min(1,(68**2-o.dalka)/2350);
      sit.setColorAt(sit.count++,barva.setRGB(sila,0,0));
      if(!o.auto || o.stoji || o.kolo || noc<.14 || o.dalka>45**2 || sit.count>=limit) return;
      // Dva krátké kužely, u skútru jeden. Svahem se řídí jejich osa.
      // Přes velký schod, hranu nábřeží či mostu světlo neprotahujeme.
      const od=o.vuz ? o.vuz[0]*.49 : delka*.426;
      const k=o.typ==='skutr'?4.1:6.86;
      const vyska=a=>teren(o.x+a*o.dx,o.z+a*o.dz,o.most);
      const prvni=vyska(od),druhy=vyska(od+k),stred=vyska(od+.5*k);
      if(Math.min(prvni,druhy)<=0 || Math.abs(druhy-prvni)>k*.16 ||
         Math.abs(stred-(prvni+druhy)/2)>.135) return;
      matice.position.set(o.x+(od+.5*k)*o.dx,stred+.036,o.z+(od+.5*k)*o.dz);
      matice.rotation.x=Math.atan2(druhy-prvni,k);
      matice.scale.set(5.71,1,k);
      matice.updateMatrix();
      sit.setMatrixAt(sit.count,matice.matrix);
      sit.setColorAt(sit.count++,barva.setRGB(0,.274*noc*(1-o.dalka/45**2),o.typ==='skutr'?0:sirka*.081));
    },
    hotovo(){
      sit.visible=sit.count>0;
      if(sit.visible) sit.instanceColor.needsUpdate=sit.instanceMatrix.needsUpdate=true;
    },
    zrus(){sit.removeFromParent(); sit.dispose(); geo.dispose(); material.dispose();},
  };
}
