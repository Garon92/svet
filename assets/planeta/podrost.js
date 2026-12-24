import * as T from '../vendor/three-187/three.module.js';
import { tropickeRostliny } from './dzungle.js?v=0e2b0245';
import { generator } from './prostor.js?v=0e2b0245';
import { lezici } from './snih.js?v=0e2b0245';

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
  if(typ===14) {
    // Směs klasů s prohnutými listy. Vysoký trs má dole zelené listy,
    // nad nimi štíhlé stonky různých výšek. Všechna stébla rostou z půdy.
    for(let i=0;i<81;i++){
      const a=i*2.39, r=1.38*Math.sqrt(rng());
      const x=Math.cos(a)*r,z=Math.sin(a)*r,h=.46+rng()*.57;
      const c=[0x86b945,0xbcc951,0xb9c75d,0x95ab40][i%4];
      vyhon(h*.72,.012+.023*rng(),a,.13,.06+.32*rng(),c,0,x,z,-.052,.42);
      if(i%4===0) {
        const v=h+.071;
        vyhon(v,.006,a,.092,.03,0x88903e,0,x,z,-.03);
        const xx=x+.108*Math.cos(a),zz=z+.108*Math.sin(a);
        for(const s of [-1,1])vyhon(.131,.018,a+s*1.41,.016,.018,0xc3b45e,.8,xx,zz,v-.082);
      }
    }
  }else if(typ===16) {
    // Lodyhy s páry protilehlých lístků v podrostu a při okraji lesa.
    for(let i=0;i<7;i++){
      const a=i*2.39, h=.52+rng()*.8, r=.19+.36*rng();
      const c=i%2?0x44732c:0x68843b;
      vyhon(h,.009,a,r,0,c);
      for(let j=2;j<=6;j++)for(const s of [-1,1]){
        const t=j/7;
        vyhon(.082,.069,a+s*1.17,.113,.14,c,t,r*t*Math.cos(a),r*t*Math.sin(a),h*t,.17);
      }
    }
  }else if(typ===13){
    for(let i=0;i<48;i++){
      const a=i*2.39, r=.79*Math.sqrt(rng());
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      const v=.07+rng()*.16;
      vyhon(v,.006+rng()*.011,a+.41,.058,.081,i%3?0x74953b:0x9ca74b,0,x,z,-.038,.114);
    }
  }else if(typ>=8) tropickeRostliny(typ,bod,rng);
  else if(typ<=2){
    // Zrno / rýže, vysoké široké listy kukuřice a žluté květenství.
    const n=typ===1?6:14;
    for(let j=0;j<n;j++){
      const a=j*2.39, x=(rng()-.5)*(typ===1?.37:.56),z=(rng()-.5)*1.13;
      const vyska=(.78+.36*rng())*[tropy?.84:1,1.78,1.26][typ], c=typ===0&&!tropy ? 0xb9a153 : 0x749132;
      for(const u of [0,1.57]){
        const r=typ===1?.018:.007;
        const dx=r*Math.cos(u),dz=r*Math.sin(u);
        const l=[x-dx,-.06,z-dz],p=[x+dx,-.06,z+dz];
        const e=[x-.72*dx,vyska,z-.72*dz],f=[x+.72*dx,vyska,z+.72*dz];
        bod(l,c,.4);bod(p,c,.4);bod(e,c,1,1);
        bod(e,c,1,1);bod(p,c,.4);bod(f,c,.9,1);
      }
      for(let j=0;j<(typ===1 ? 7 : 3);j++){
        const t=.16+j*(typ===1?.089:.18);
        vyhon(vyska*(typ===1?.061:.28),typ===1?.066:.018,a+j*2.86,.13,typ===1?.37:.11,c,t,x,z,vyska*t,vyska*.75);
      }
      if(typ===2) for(let j=0;j<3;j++) bochanek(x+.055*Math.cos(j*2.1),vyska-.028*j,z+.06*Math.sin(j*2.1),.019,.027,0xffc91c,5,1);
      else bochanek(x,vyska,z,typ===1?.024:.014,.085,typ===1 ? 0xcbb576 : 0xdec174,4,1);
    }
  } else if(typ===3) {
    for(let i=0;i<21;i++) vyhon(.15+.3*rng(),.012+rng()*.024,i*2.4,.16,.18*rng(),i%3?0x52742b:0x819442,0,0,0,-.045,.39);
    if(!tropy) for(let i=0;i<4;i++) {
      const x=.14*Math.cos(i*1.72),z=.12*Math.sin(i*1.72),v=.29+.13*rng();
      vyhon(v,.009,i,.02,0,0x54672a,0,x,z);
      bochanek(x,v,z,.032,.024,i%2?0xfafad2:0xe9a32f,5,1);
    }
  } else if(typ===4) {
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
    for(let i=0;i<6;i++) bochanek(.6*rng()-.3,.018,.43*rng()-.2,.052+.138*rng(),.05+.12*rng(),i%3 ? 0x918679:0x676056);
  } else if(typ===6) {
    for(let i=0;i<3;i++){
      const h=.085+rng()*.093,x=.12*i,z=.22*rng();
      bochanek(x,h*.22,z,.021,h*.78,0xe5cc92);
      bochanek(x,h,z,.064+.023*rng(),.051,0x98532a,8);
    }
  } else {
    // Mrtvé dřevo a listový opad.
    for(let i=0;i<21;i++) {
      const x=rng()-.5,z=rng()-.5;
      vyhon(.016,.038,i*2.4,.087,.015,i%4?0x845326:0xd19a38,0,x,z,.021,.027);
    }
    for(let j=0;j<4;j++) bochanek(.18*j,.033,.039*j,.049,.048,0x483525,5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pozice,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(barvy,3));
  geo.setAttribute('zila',new T.Float32BufferAttribute(zily,1));
  geo.setAttribute('vaha',new T.Float32BufferAttribute(vahy,1));
  geo.setAttribute('rust',new T.Float32BufferAttribute(new Float32Array(vahy.length).fill(typ<=2?1:typ<5||typ===14||typ===16?.61:typ===13?.39:typ===8||typ===9||typ===12||typ===15?.34:0),1));
  geo.computeVertexNormals();
  // Spodní strana listu také propouští světlo.
  const norm=geo.attributes.normal;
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
export function detaily(scena, oblast, cas, sezona, vitr, snih, posunVetru) {
  const tropy=oblast.pas==='tropy', skupiny=new Map(), objekt=new T.Object3D();
  const barva=new T.Color(), chodec={value:new T.Vector3()};
  const indexy=new WeakMap(), dosah={value:0};
  let posledni='', spinave=true;
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{cas,vitr,sezona,snih,posunVetru,chodec,dosah});
    shader.vertexShader=`attribute float vaha, rust, zila, dosahDruhu;
      uniform vec3 chodec;
      varying float zilnatina, viditelnost;
      uniform float cas, vitr, dosah;
      uniform vec2 posunVetru;
      uniform vec4 snih;
      uniform vec3 sezona;
      ${lezici('snih')}
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      zilnatina=zila;
      vec3 stred=instanceMatrix[3].xyz;
      float faze=dot(stred.xz,posunVetru);
      float vlneni=sin(cas*2.56-faze*.68)+.35*sin(5.2*cas+(rust>.9?0.:position.z*7.)-faze*1.18);
      float vzdal=distance(cameraPosition,(modelMatrix*vec4(stred,1.)).xyz);
      float polomer=min(dosahDruhu,dosah);
      float blizko=1.-smoothstep(.59*polomer,polomer,vzdal);
      float tvar=rust>.9 ? 1. : min(1.,vaha);
      float ohyb=position.y>.06 ? tvar*position.y*.076*vitr*vlneni/(1.+.62*position.y) : 0.;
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
        if(rust>.9 && color.r>color.g) vColor.rgb=mix(vColor.rgb,vec3(.165,.228,.039),sezona.x*.68+sezona.y*.41);
      }
      // Pod sněhem zmizí tráva skoro celá, kameny dostanou čepici.
      float podSnehem=leziSneh(stred.y);
      if(rust>.0) transformed.y*=1.-.74*podSnehem;
      vColor.rgb=mix(vColor.rgb,barvaSnehu(.6),max(snih.y*max(.0,normal.y),podSnehem*(rust>.0 ? .5 : smoothstep(.25,.75,normal.y))));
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
      const sit=new T.InstancedMesh(trsPodrostu(typ,tropy),material,typ<3?1230:typ===9?124:typ===12?630:490);
      // Dlouhé pole trávy může narazit na rozpočet instancí ještě
      // před nominálním dohledem. Hranici zjemníme i v tomto případě.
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
  return {krok,obnov(){spinave=true;},zrus(){
    for(const sit of skupiny.values()){sit.removeFromParent();sit.dispose();sit.geometry.dispose();}
    material.dispose();
  }};
}
