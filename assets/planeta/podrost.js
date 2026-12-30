import * as T from '../vendor/three-187/three.module.js';
import { tropickeRostliny } from './dzungle.js?v=fd36928f';
import { generator } from './prostor.js?v=fd36928f';
import { lezici } from './snih.js?v=fd36928f';

// Tvar různých trsů, listů, plodů a kamenů vznikne jednou pro všechny
// instance. Přibyde až do vzdálenosti desítek metrů od chodce.
export function trsPodrostu(typ,tropy) {
  const rng=generator(['blizko',typ,tropy]);
  const pozice=[],barvy=[],vahy=[],zily=[];
  const bod=(p,c,s=1,v=0,zila=2)=>{
    pozice.push(...p);
    const rgb=new T.Color(c);
    barvy.push(rgb.r*s,rgb.g*s,rgb.b*s);
    vahy.push(v); zily.push(zila);
  };
  function vyhon(v, sirka, a, vychylka, ohyb, c, k=0, x=0, z=0, y=0, sklon=0) {
    const dx=Math.cos(a), dz=Math.sin(a);
    const misto=(t,r)=>{
      const od=vychylka*t+ohyb*t*t;
      return [x+dx*od-dz*r,y+t*(v+sklon*(1-t)),z+dz*od+dx*r];
    };
    const h=misto(0,-sirka*.18),d=misto(0,sirka*.18);
    const l=misto(.6,-sirka),p=misto(.6,sirka),e=misto(1,0);
    bod(h,c,.37,k,-.18);bod(l,c,.88,k+.44,-1);bod(d,c,.54,k,.18);
    bod(d,c,.54,k,.18);bod(l,c,.88,k+.44,-1);bod(p,c,.71,k+.44,1);
    bod(l,c,.88,k+.44,-1);bod(p,c,.71,k+.44,1);bod(e,c,1.27,k+1,0);
  }
  function bochanek(x,y,z,r,h,c,n=6,m=0) {
    const vrch=[x+r*.08,y+h,z-r*.14], spodek=[x,y-h*.51,z];
    const kruh=Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n;
      return [x+r*Math.cos(a),y+h*(rng()-.5)*.27,z+r*Math.sin(a)];
    });
    for(let i=0;i<n;i++) {
      const od=kruh[i],doBodu=kruh[(i+1)%n], svetlo=.61+.34*rng();
      bod(od,c,svetlo,m);bod(vrch,c,1.18,m);bod(doBodu,c,svetlo,m);
      bod(od,c,.65,m);bod(doBodu,c,.76,m);bod(spodek,c,.3,m);
    }
  }
  // Oblázek nebo balvan: koule s několika uraženými ploškami, zpola v zemi.
  function kamen(x,z,r,jemny) {
    const zlomy=Array.from({length:jemny ? 9 : 5},()=>{
      const a=rng()*6.283, y=rng()*1.7-.7, v=Math.sqrt(Math.max(0,1-y*y));
      return [v*Math.cos(a),y,v*Math.sin(a),.62+.24*rng()];
    });
    const sire=.78+.5*rng(), nizky=.5+.3*rng(), a=rng()*6.283, zaklad=new T.IcosahedronGeometry(1,jemny ? 2 : 1).attributes.position;
    const vrchol=new T.Vector3();
    for(let i=0;i<zaklad.count;i++) {
      vrchol.fromBufferAttribute(zaklad,i);
      for(const [p,q,s,d] of zlomy) { const pres=vrchol.x*p+vrchol.y*q+vrchol.z*s-d; if(pres>0) { vrchol.x-=pres*p; vrchol.y-=pres*q; vrchol.z-=pres*s; } }
      const X=vrchol.x*sire*r, Z=vrchol.z*r, y=(vrchol.y*nizky+.16)*r;
      // Zespodu je kámen tmavší, kde se dotýká země.
      bod([x+X*Math.cos(a)-Z*Math.sin(a),y,z+X*Math.sin(a)+Z*Math.cos(a)],0xffffff,.62+.38*Math.min(1,Math.max(0,y/(r*.45))),0,3);
    }
  }
  if(typ===16) {
    // Lodyhy s páry protilehlých lístků v podrostu a při okraji lesa. Ke špičce se listy zmenšují.
    for(let i=0;i<7;i++){
      const a=i*2.39, h=.52+rng()*.8, r=.19+.36*rng();
      const c=i%2?0x4a6b33:0x647a40;
      vyhon(h,.007,a,r,0,c);
      for(let j=2;j<=8;j++)for(const s of [-1,1]){
        const t=j/8.6, m=1.25-.75*t;
        vyhon(.035*m,.029*m,a+s*(1.05+.3*rng()),.07*m,.05*m,c,t,r*t*Math.cos(a),r*t*Math.sin(a),h*t,.06*m);
      }
    }
  }else if(typ>=8) tropickeRostliny(typ,bod,rng);
  else if(typ===4) {
    for(let i=0;i<12;i++){
      const a=i*2.4, r=.24+rng()*.42, h=.25+.27*rng(), c=i%2 ? 0x407330 : 0x6a8929;
      vyhon(h,tropy?.087:.017,a,.11,r,c,0,0,0,-.06,.87);
      if(!tropy) for(let j=2;j<8;j++){
        const t=j/8, od=.11*t+r*t*t;
        for(const str of [-1,1]) vyhon(.04,.023,a+str*1.24,.091,.025,c,t,
          od*Math.cos(a),od*Math.sin(a),t*(h+.87*(1-t))-.06);
      }
    }
  } else if(typ===5){
    // Dva větší kameny a kolem nich drobné. Barvu jim dá až země pod nimi.
    for(let i=0;i<7;i++) {
      const velky=i<2, a=i*2.4, od=velky ? .16*i : .2+.24*rng();
      kamen(od*Math.cos(a),od*Math.sin(a),velky ? .12+.09*rng() : .03+.05*rng(),velky);
    }
  } else if(typ===6) {
    for(let i=0;i<3;i++){
      const h=.085+rng()*.093,x=.12*i,z=.22*rng();
      bochanek(x,h*.22,z,.021,h*.78,0xe5cc92);
      bochanek(x,h,z,.064+.023*rng(),.051,0x98532a,8);
    }
  } else {
    // Listový opad a spadlá větev. Kroutí se po zemi, ke špičce se tenčí a má pár větviček.
    for(let i=0;i<21;i++) {
      const x=rng()-.5,z=rng()-.5;
      vyhon(.012,.026,i*2.4,.06,.012,[0x7a5836,0x8e6c46,0x664a30,0xa88448][i%4],0,x,z,.016,.02);
    }
    const klacek=(x,z,a,delka,r,n)=>{
      let od=[x,r,z];
      for(let i=0;i<n;i++) {
        a+=(rng()-.5)*.55;
        const dx=Math.cos(a),dz=Math.sin(a),l=delka/n,r0=r*(1-.8*i/n),r1=r*(1-.8*(i+1)/n),kam=[od[0]+l*dx,r1+.02*rng(),od[2]+l*dz];
        const prstenec=(p,q)=>[[p[0],p[1]+q,p[2]],[p[0]-dz*q*.87,p[1]-q*.5,p[2]+dx*q*.87],[p[0]+dz*q*.87,p[1]-q*.5,p[2]-dx*q*.87]];
        const A=prstenec(od,r0),B=prstenec(kam,r1);
        for(let j=0;j<3;j++) {
          const k=(j+1)%3,s=[1.05,.5,.85][j];
          bod(A[j],0x5a4836,s);bod(A[k],0x5a4836,s);bod(B[j],0x5a4836,s);
          bod(A[k],0x5a4836,s);bod(B[k],0x5a4836,s);bod(B[j],0x5a4836,s);
        }
        if(n>3 && i) klacek(kam[0],kam[2],a+(i%2?.8:-.7),delka*.34,r1*.7,2);
        od=kam;
      }
    };
    klacek(-.5,-.2,.45,1.15,.017,5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pozice,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(barvy,3));
  geo.setAttribute('zila',new T.Float32BufferAttribute(zily,1));
  geo.setAttribute('vaha',new T.Float32BufferAttribute(vahy,1));
  geo.setAttribute('rust',new T.Float32BufferAttribute(new Float32Array(vahy.length).fill(typ===4||typ===16?.61:typ===8||typ===9||typ===12||typ===15?.34:0),1));
  geo.computeVertexNormals();
  const norm=geo.attributes.normal;
  if(typ===5) {
    // Sousední plošky kamene sdílejí normálu, jen velké zlomy zůstanou znát.
    const soucty=new Map(), klic=i=>[0,1,2].map(q=>Math.round(pozice[3*i+q]*4000)).join();
    for(let i=0;i<norm.count;i++) {
      const k=klic(i), v=soucty.get(k) || new T.Vector3();
      soucty.set(k,v.add(new T.Vector3().fromBufferAttribute(norm,i)));
    }
    for(const v of soucty.values()) v.normalize();
    for(let i=0;i<norm.count;i++) {
      const v=new T.Vector3().fromBufferAttribute(norm,i).multiplyScalar(.45).add(soucty.get(klic(i))).normalize();
      norm.setXYZ(i,v.x,v.y,v.z);
    }
    return geo;
  }
  // Spodní strana listu také propouští světlo.
  for(let i=0;i<norm.count;i++){
    const v=new T.Vector3().fromBufferAttribute(norm,i);
    v.y=Math.abs(v.y)+.42;
    v.normalize();
    norm.setXYZ(i,v.x,v.y,v.z);
  }
  return geo;
}

// Index vzniká jednou na podrobný díl. Jeho uvolněním zmizí i index.
// Zhruba 20 000 rostlin na díl není třeba procházet při každém kroku.
export function roztridByliny(body) {
  const mapa=new Map();
  for(let i=0;i<body.length;i+=7) {
    const id=Math.floor(body[i]/16)*65536+Math.floor(body[i+2]/16);
    if(!mapa.has(id))mapa.set(id,[]);
    mapa.get(id).push(i);
  }
  return mapa;
}

export function dosahBylin(uroven,prales) {
  return uroven===2 ? 46 : uroven===1 ? 32 : prales ? 22 : 0;
}

// Prolnutí končí před hranou výběru, včetně rezervy pro obě kamery.
// Obnovu vyžádá pohyb o čtyři metry nebo příchod podrobného dílu.
export function detaily(scena, oblast, cas, sezona, vitr, snih, posunVetru, zemPod) {
  const tropy=oblast.pas==='tropy', skupiny=new Map(), objekt=new T.Object3D();
  const barva=new T.Color(), chodec={value:new T.Vector3()};
  const indexy=new WeakMap(), dosah={value:0};
  let posledni='', spinave=true;
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{cas,vitr,sezona,snih,posunVetru,chodec,dosah,...zemPod});
    shader.vertexShader=`attribute float vaha, rust, zila, dosahDruhu;
      uniform vec3 chodec;
      varying float zilnatina, viditelnost;
      uniform float cas, vitr, dosah;
      uniform vec2 posunVetru;
      uniform vec4 snih;
      uniform vec3 sezona;
      ${zemPod ? 'uniform sampler2D zemBarva;\n      uniform vec4 snimek;' : ''}
      ${lezici('snih')}
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      zilnatina=zila;
      bool kamen=zila>2.5;
      vec3 stred=instanceMatrix[3].xyz;
      float faze=dot(stred.xz,posunVetru);
      float vlneni=sin(cas*2.56-faze*.68)+.35*sin(5.2*cas+position.z*7.-faze*1.18);
      float vzdal=distance(cameraPosition,(modelMatrix*vec4(stred,1.)).xyz);
      float polomer=min(dosahDruhu,dosah);
      float blizko=1.-smoothstep(.59*polomer,polomer,vzdal);
      float ohyb=position.y>.06 ? min(1.,vaha)*position.y*.076*vitr*vlneni/(1.+.62*position.y) : 0.;
      transformed.xz+=ohyb*vec2(dot(posunVetru,instanceMatrix[0].xz),dot(posunVetru,instanceMatrix[2].xz));
      // Zvětšuje se pouze průhlednost sítě. Listy, kořeny i plodiny
      // zachovávají vůči zemi stejnou výšku za chůze i při příletu.
      viditelnost=blizko;
      // Stéblo těsně u objektivu by přeťalo celý obraz.
      viditelnost*=smoothstep(.65,1.65,distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(position,1.)).xyz));
      if(rust>.0){
        // Trs před nohama se ohne od postavy. V pohledu přes rameno
        // přikrčíme také vysoké stonky mezi postavou a objektivem.
        vec2 od=stred.xz-chodec.xz;
        if(dot(od,od)<30. && abs(stred.y-chodec.y)<2.){
          vec2 oko=cameraPosition.xz-(modelMatrix*vec4(chodec,1.)).xz;
          float s=clamp(dot(od,oko)/max(.01,dot(oko,oko)),.0,1.);
          vec2 bok=od-oko*s;
          float uhyb=1.-smoothstep(.19,.89,length(bok));
          vec2 pres=vec2(dot(bok,instanceMatrix[0].xz),dot(bok,instanceMatrix[2].xz));
          transformed.xz+=pres/max(.22,length(pres))*uhyb*.38*max(.0,transformed.y);
          transformed.y*=1.-.56*uhyb;
        }
        vColor.rgb*=mix(vec3(1.),vec3(.69,1.23,.84),sezona.x);
        vColor.rgb*=mix(vec3(1.),vec3(1.48,.77,.48),sezona.y);
        transformed.y*=1.-rust*(.79*sezona.z+.41*sezona.y+.24*sezona.x);
        vColor.rgb=mix(vColor.rgb,vec3(.135,.115,.061),sezona.z*.85);
        ${zemPod ? `// Bylina nesvítí víc než porost kolem ní, jinak by v lese vypadala jako rozsvícená.
        vec2 pod=(stred.xz-snimek.xy)/snimek.z;
        vec3 zem=max(textureLod(zemBarva,vec2(.5+pod.x,.5-pod.y),0.).rgb,vec3(.004));
        float okolo=dot(zem,vec3(.2126,.7152,.0722)), vlastni=max(.01,dot(vColor.rgb,vec3(.2126,.7152,.0722)));
        vColor.rgb=mix(vColor.rgb,zem*vlastni/okolo,.28*snimek.w)*mix(1.,clamp(1.9*okolo/vlastni,.3,1.),.85*snimek.w);` : ''}
      }
      ${zemPod ? `if(kamen){
        // Kámen je kus zdejší skály: odstín má podle země kolem, na trávě je šedý.
        vec2 kde=(stred.xz-snimek.xy)/snimek.z;
        vec3 g=mix(vec3(.24,.22,.19),max(textureLod(zemBarva,vec2(.5+kde.x,.5-kde.y),0.).rgb,vec3(.02)),snimek.w);
        float jas=dot(g,vec3(.2126,.7152,.0722));
        vec3 skala=mix(mix(vec3(jas),g,.7),vec3(1.08,1.,.9)*clamp(jas,.12,.3)*1.3,smoothstep(0.,.07,(g.g-g.r)/(g.g+g.r)));
        vColor.rgb=skala*vColor.rgb*(.62+.55*fract(stred.x*7.31+stred.z*3.17));
      }` : ''}
      // Byliny pod sněhem zmizí, z velkých kamenů vykoukne vršek s čepicí.
      float podSnehem=leziSneh(stred.y);
      vColor.rgb=mix(vColor.rgb,barvaSnehu(.6),max(snih.y*max(.0,normal.y),kamen ? podSnehem*smoothstep(.1,.6,normal.y) : 0.));
      if(kamen) transformed.y-=.1*podSnehem/length(instanceMatrix[1].xyz);
      else { float zbyde=1.-smoothstep(.06,.3,podSnehem); transformed*=zbyde; transformed.y-=1.-zbyde; }
    `);
    shader.fragmentShader='varying float zilnatina, viditelnost;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      if(viditelnost<1. && viditelnost<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
      if(abs(zilnatina)<=1.){
        float blizko=1.-smoothstep(3.,11.,length(vViewPosition));
        float stred=1.-smoothstep(.015,.093,abs(zilnatina));
        float zebro=.039*sin(123.*zilnatina)+.066*sin(58.*zilnatina+17.*vViewPosition.y);
        diffuseColor.rgb*=1.+blizko*(.31*stred+zebro-.17*abs(zilnatina));
      }
      normal*=faceDirection;
    `);
  };
  function priprav(typ){
    if(!skupiny.has(typ)){
      const sit=new T.InstancedMesh(trsPodrostu(typ,tropy),material,typ===9?124:typ===12?630:490);
      // Hustý podrost může narazit na rozpočet instancí ještě před
      // nominálním dohledem. Hranici zjemníme i v tomto případě.
      const mez=new T.InstancedBufferAttribute(new Float32Array(1),1,false,sit.instanceMatrix.count);
      sit.geometry.setAttribute('dosahDruhu',mez);
      sit.raycast=()=>{};
      sit.receiveShadow=true;
      sit.frustumCulled=false;
      sit.count=0;
      scena.add(sit);
      skupiny.set(typ,sit);
    }
    return skupiny.get(typ);
  }
  function krok(p,kresli,vyska,uroven){
    chodec.value.copy(p);
    const limit=dosahBylin(uroven,oblast.prales);
    dosah.value=limit;
    const nad=vyska>limit+12;
    const k=[Math.round(p.x/4),Math.round(p.z/4),nad,limit].join('/');
    if(!spinave && k===posledni) return;
    spinave=false; posledni=k;
    for(const sit of skupiny.values()) sit.count=0;
    if(limit && !nad) {
      const body=[],r=limit+8;
      const x0=Math.floor((p.x-r)/16),x1=Math.floor((p.x+r)/16);
      const z0=Math.floor((p.z-r)/16),z1=Math.floor((p.z+r)/16);
      for(const dil of kresli.values()) {
        const a=dil.detailZeme;
        if(!a?.length)continue;
        if(!indexy.has(a))indexy.set(a,roztridByliny(a));
        const mapa=indexy.get(a);
        for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
          const bunky=mapa.get(x*65536+z);
          if(!bunky)continue;
          for(const i of bunky) {
            const d=(a[i]-p.x)**2+(a[i+2]-p.z)**2;
            if(d<r*r) body.push({a,i,d});
          }
        }
      }
      body.sort((a,b)=>a.d-b.d);
      for(const {a,i,d} of body){
        const typ=a[i+5],sit=priprav(typ),n=sit.count;
        if(n>=sit.instanceMatrix.count) continue;
        objekt.position.fromArray(a,i);
        objekt.rotation.y=a[i+4];
        objekt.scale.setScalar(a[i+3]);
        objekt.updateMatrix(); sit.setMatrixAt(n,objekt.matrix);
        const sila=a[i+6];
        sit.setColorAt(n,barva.setRGB(.63+.62*sila,.68+.58*sila,.88+.2*sila));
        sit.count++;sit.userData.posledni=d;
      }
    }
    for(const sit of skupiny.values()) {
      sit.visible=sit.count>0;
      const mez=sit.geometry.attributes.dosahDruhu;
      const hranice=sit.count<sit.instanceMatrix.count?limit:Math.max(3,Math.sqrt(sit.userData.posledni)-5);
      mez.setX(0,hranice);mez.needsUpdate=true;
      sit.instanceMatrix.needsUpdate=true;
      if(sit.instanceColor) sit.instanceColor.needsUpdate=true;
      sit.castShadow=uroven>1;
    }
  }
  // Prázdná síť bylin. Hra ji nakreslí stranou, ať je shader hotový dřív, než k nějakým dojdeš.
  return {krok,vzor(){priprav(4).setColorAt(0,barva);},obnov(){spinave=true;},zrus(){
    for(const sit of skupiny.values()){sit.removeFromParent();sit.dispose();sit.geometry.dispose();}
    material.dispose();
  }};
}
