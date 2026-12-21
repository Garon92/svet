// Mapa a doplněné stožáry sdílejí index. Odhad nemůže vytlačit ani
// zdvojit skutečně zakreslenou řadu lamp na protější straně ulice.
export function lucerny(data,teren,strecha,dil) {
  const svetla=[], blizko=new Map();
  function pridej(x,z,vyska,podleMapy=false) {
    const y=teren(x,z);
    if(!(y>0) || strecha(x,z)>y) return false;
    const h=vyska>=2.2 && vyska<=18?vyska:4.36;
    const a=Math.floor(x/24),b=Math.floor(z/24);
    for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++) {
      for(const svetlo of blizko.get(i*1024+j)||[]) {
        const r=podleMapy?1.4:svetlo[4]?23:12;
        if((svetlo[0]-x)**2+(svetlo[1]-z)**2<r*r) return false;
      }
    }
    const p=[x,z,y,h,podleMapy];
    const k=a*1024+b;
    if(!blizko.has(k)) blizko.set(k,[]);
    blizko.get(k).push(p);
    svetla.push(p);
    (dil(x,z).lampy??=[]).push(p);
    return true;
  }
  for(const p of data.lampy||[]) pridej(p.x,p.z,p.h,true);
  if(data.meta) data.meta.lampyMapa=svetla.length;
  return {pridej,svetla};
}

// I při vzdálenosti, ve které je sklo lucerny menší než pixel, zůstává
// vidět zdroj světla. Celá síť má jediný průchod a respektuje zakrytí.
export function zareLamp(T,scena,lampy,noc) {
  if(!lampy?.length) return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(lampy.flatMap(([x,z,y,h])=>[x,y+h-.47,z]),3));
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{noc},
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying float sila;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float d=-p.z;
        // Čelo skla je přibližně 22 cm před osou lucerny.
        p.xyz-=normalize(p.xyz)*.31;
        gl_Position=projectionMatrix*p;
        #include <logdepthbuf_vertex>
        gl_PointSize=clamp(1200.*projectionMatrix[1][1]/max(1.,d),4.,120.);
        sila=(1.-smoothstep(600.,1020.,d))*smoothstep(.2,2.,d);
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      uniform float noc;
      varying float sila;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float a=exp(-174.*r)*.89+exp(-19.*r)*.167;
        gl_FragColor=vec4(1.,.774,.42,a*sila*noc);
      }`,
  });
  const soubor=new T.Points(g,m);
  soubor.renderOrder=10;
  soubor.userData.druh='svetla';
  soubor.raycast=()=>{};
  scena.add(soubor);
  return soubor;
}
