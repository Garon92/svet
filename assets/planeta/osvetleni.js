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
    const p=[x,z,y,h,podleMapy,0,0,podleMapy && h===vyska];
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

// Široké městské tahy osvětluje užší stožár s výložníkem nad jízdním
// pruhem. U pěších cest a v parku zůstane nízká lucerna. Osa je důležitá
// i pro společnou světelnou mapu a pro záblesk v dálce.
export function natocLampu(p,ulice){
  const [x,z]=p,vyskaZMapy=p[7];
  let blizko=Infinity, rameno;
  for(const u of ulice||[]){
    if(u.most || !(u.w>=4) || !['primary','secondary','trunk','motorway','tertiary'].includes(u.trida))continue;
    const t=Math.max(0,Math.min(1,((x-u.x)*u.dx+(z-u.z)*u.dz)/u.len**2));
    const a=u.x+t*u.dx-x,b=u.z+t*u.dz-z,d=Math.hypot(a,b);
    const okraj=d-u.w*.5;
    if(okraj<-.4 || okraj>3.1 || d>=blizko)continue;
    blizko=d;
    const delka=Math.min(d-.4,1.16+.085*u.w);
    rameno=[a*delka/d,b*delka/d,u.w];
  }
  if(!rameno)return;
  if(!vyskaZMapy)p[3]=Math.min(10,6.1+rameno[2]*.31);
  if(p[3]<5)return;
  p[5]=rameno[0];p[6]=rameno[1];
}

export function stozar(x,y,z,h,dx,dz,bod,barva){
  const d=Math.hypot(dx,dz),a=dx/d,b=dz/d;
  // Profil výložníku a těla svítidla v rovině kolmé na vozovku.
  const profily=[[0,0,.118,.118],[0,.57,.118,.118],[0,.68,.084,.084],
    [0,h-1.28,.052,.052],[.08*d,h-.63,.059,.048],[.25*d,h-.28,.09,.04],
    [.50*d,h-.14,.13,.04],[d-.34,h-.10,.087,.032]];
  function roh(u,v,w,c,sklo){
    bod(x+a*u-b*w,y+v,z+b*u+a*w,barva(c),sklo?-10:-1,0);
  }
  function pas(A,B,c,sklo=false){
    for(let i=0;i<4;i++)for(const [v,k] of [[A,0],[A,1],[B,0],[B,0],[A,1],[B,1]]){
      const j=(i+k)%4;
      roh(v[0]+(j<2?1:-1)*v[2],v[1],(j===0||j===3?1:-1)*v[3],c,sklo);
    }
  }
  for(let i=1;i<profily.length;i++)pas(profily[i-1],profily[i],i===1?0x666d6e:0x9ca5a5);
  pas([d,h-.19,.28,.105],[d,h-.13,.395,.178],0xfff6d5,true);
  pas([d,h-.13,.395,.178],[d,h,.293,.123],0x526265);
  for(const [v,w,r] of [[h-.19,.105,.28],[h,.123,.293]])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
    roh(d+i*r,v,w*j,v===h?0x718283:0xfff5df,v!==h);
}

// I při vzdálenosti, ve které je sklo lucerny menší než pixel, zůstává
// vidět zdroj světla. Celá síť má jediný průchod a respektuje zakrytí.
export function zareLamp(T,scena,lampy,noc,letiste) {
  if(!lampy?.length && !letiste?.length) return;
  const barvy=[[1,.92,.74],[.12,1,.42],[1,.13,.08],[.14,.36,1],[1,.9,.7]];
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([...(lampy||[]).flatMap(([x,z,y,h,,dx=0,dz=0])=>[x+dx,y+h-((dx||dz) ? .16 : .47),z+dz]),...(letiste||[]).flatMap(([x,y,z])=>[x,y,z])],3));
  // Lampy svítí teple. Návěstidla mají bílou, zelenou, červenou a modrou a jsou menší,
  // reflektory nad stojánkou naopak větší.
  g.setAttribute('barvaSvetla',new T.Float32BufferAttribute([...(lampy||[]).flatMap(()=>[1,.774,.42,1]),...(letiste||[]).flatMap(([,,,druh])=>[...barvy[druh],druh===4?1.7:.42])],4));
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{noc},
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec4 barvaSvetla;
      varying vec3 odstin;
      varying float sila;
      void main(){
        odstin=barvaSvetla.rgb;
        vec4 p=modelViewMatrix*vec4(position,1.);
        float d=-p.z;
        // Čelo skla je přibližně 22 cm před osou lucerny.
        p.xyz-=normalize(p.xyz)*.31;
        gl_Position=projectionMatrix*p;
        #include <logdepthbuf_vertex>
        gl_PointSize=clamp(1200.*barvaSvetla.a*projectionMatrix[1][1]/max(1.,d),4.,120.);
        sila=(1.-smoothstep(600.,1020.,d))*smoothstep(.2,2.,d);
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      uniform float noc;
      varying vec3 odstin;
      varying float sila;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float a=exp(-174.*r)*.89+exp(-19.*r)*.167;
        gl_FragColor=vec4(odstin,a*sila*noc);
      }`,
  });
  const soubor=new T.Points(g,m);
  soubor.renderOrder=10;
  soubor.userData.druh='svetla';
  soubor.raycast=()=>{};
  scena.add(soubor);
  return soubor;
}
