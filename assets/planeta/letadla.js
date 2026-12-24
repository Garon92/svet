// Zaparkovaná letadla. Tvar je z letadlo-tvar.js, okna, dveře, spáry i nátěr kreslí shader
// podle místa na trupu, a tak drží ostré hrany zblízka a z dálky se neslijí v tečky.
import { povrch } from './prostor.js?v=32f0e40e';
import { mlhaStinu, silaVMlze } from './opar.js?v=32f0e40e';
import { pridejSvetla, srovnejPocatek, ulice, uliceVrcholu, ztlumUlici, stinBezPruhu } from './zivot-svetlo.js?v=32f0e40e';
import { prameny } from './horizont.js?v=32f0e40e';
import { TYPY, pudorys, tvarLetadla } from './letadlo-tvar.js?v=32f0e40e';
import { nater } from './letadla-natery.js?v=32f0e40e';

const POPISY = {
  uzky: ['Dopravní letadlo', 'V řadě sedí tři a tři lidé a mezi nimi vede jedna ulička. Dohromady se jich vejde kolem 180.'],
  siroky: ['Velké dopravní letadlo', 'Uvnitř jsou dvě uličky a místo asi pro 300 lidí. Doletí i přes oceán.'],
  velky: ['Čtyřmotorové letadlo', 'Má čtyři motory a nad přídí druhé patro. Patří k největším dopravním letadlům.'],
  region: ['Menší dopravní letadlo', 'Vozí kolem osmdesáti lidí na kratší cesty. Motory má vzadu u ocasu.'],
  turbo: ['Vrtulové dopravní letadlo', 'Pohánějí ho dvě vrtule. Stačí mu kratší dráha než velkým tryskovým letadlům.'],
  tryskac: ['Malý tryskáč', 'Sveze jen několik lidí. Motory má vzadu vedle ocasu.'],
  soukromy: ['Soukromý tryskáč', 'Sveze asi patnáct lidí a doletí i přes oceán. Uvnitř bývají křesla, stolky a postel.'],
  vrtule: ['Sportovní letadlo', 'Vejdou se do něj čtyři lidé. V takových letadlech se učí noví piloti.'],
};
const PUVOD = 'Místo, směr a velikost hra odhadla z leteckého snímku. Teď tam může stát jiné letadlo. Typ je odhad a barvy jsou vymyšlené.';

const spolecne = `
varying vec4 zPoloha, zZnak;
varying vec3 zDilu, zTrupu, zOcasu, zDruha;
`;
const natahni = `
attribute vec4 zBarvy, zZnaky;
uniform vec4 zTrup;
uniform vec2 zRezy;
// Delší verze téhož letadla má vložený kus trupu před křídlem a za ním.
float posunTrupu(float o) { return o<zRezy.x ? -zZnaky.z : o>zRezy.y ? zZnaky.w : 0.; }
`;
const vrchol = `
  float odPridi=position.z+.5*zTrup.z, zPosun=posunTrupu(odPridi);
  transformed.z+=zPosun;`;
const kresba = `
uniform vec4 zTrup, zOkna, zDvere, zKokpit;
uniform vec3 zOcas;
uniform vec4 zPlan, zPlan2;
float hrana(float v,float px) { return smoothstep(-px,px,v); }
float pasmo(float v,float a,float b,float px) { return hrana(v-a,px)*(1.-hrana(v-b,px)); }
// Čára široká w metrů z dálky slábne, místo aby se rozpadla.
float cara(float d,float w,float px) { return (1.-smoothstep(w*.5,w*.5+px,abs(d)))*min(1.,w/px); }
float ramecek(vec2 p,vec2 pul,float r,float w,float px) {
  vec2 q=abs(p)-pul+r;
  return cara(length(max(q,0.))+min(max(q.x,q.y),0.)-r,w,px);
}
float nahoda(vec2 p) { return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
`;
const barvy = `
  int dil=int(zPoloha.w+.5);
  float povlak=0., kov=0., los=zZnak.y, natazeni=zZnak.z+zZnak.w, vzorTrupu=floor(zZnak.x/16.+.01), vzorOcasu=zZnak.x-16.*vzorTrupu;
  vec3 zar=vec3(0.);
  float R=zTrup.x, y=zPoloha.y-zTrup.y, s=zPoloha.z, L=zTrup.z+natazeni, bok=abs(zPoloha.x);
  float px=clamp(max(fwidth(s),max(fwidth(zPoloha.y),fwidth(zPoloha.x))),.002,9.), ph=clamp(fwidth(zDilu.x),.0005,.5);
  // Část letadel se chystá k odletu, v noci mají rozsvícená okna.
  float sviti=step(.42,fract(los*7.31))*noc;
  vec3 c=zDilu;
  if(dil==1) {
    c=zTrupu;
    povlak=1.;
    int vzor=int(vzorTrupu+.5);
    if(vzor==1) {
      float z=s-(L*.77-1.7*y);
      c=mix(mix(c,zDruha,pasmo(z,-1.1*R,-.55*R,px)),zOcasu,hrana(z,px));
    } else if(vzor==2) {
      float kraj=y+(.34-.9*smoothstep(.72,1.,s/L))*R;
      c=mix(mix(zOcasu,zDruha,hrana(kraj,px)),c,hrana(kraj-.11*R,px));
    } else if(vzor==3) {
      c=mix(c,zOcasu,pasmo(y,.16*R,.74*R,px));
      c=mix(c,zDruha,pasmo(y,.0,.09*R,px));
    } else if(vzor==4) c=mix(c,zOcasu,hrana(y+.5*R,px));
    else if(vzor==5) {
      float z=y+(.95-2.1*smoothstep(.3,.93,s/L))*R;
      c=mix(mix(zOcasu,zDruha,hrana(z,px)),c,hrana(z-.16*R,px));
    } else if(vzor==6) {
      kov=.55; povlak=.35;
      c=vec3(.47,.48,.49);
      c=mix(c,zOcasu,pasmo(y,.22*R,.66*R,px)*.96);
      c=mix(c,zDruha,pasmo(y,.05*R,.15*R,px));
    }
    // Spodek trupu bývá šedý a ušpiněný.
    if(vzor!=2 && vzor!=4) c*=1.-.3*(1.-smoothstep(-.78*R,-.6*R,y));
    float zblizka=1.-smoothstep(.02,.07,px);
    if(zblizka>0.) {
      float zebro=(fract(s/2.13)-.5)*2.13, pas=(fract((y+.31*R)/(.74*R))-.5)*.74*R;
      c*=1.-zblizka*(.13*cara(zebro,.008,px)+.09*cara(pas,.008,px));
      c*=1.-.05*zblizka*nahoda(floor(vec2(s*.9,y*.4+20.)));
    }
    float strana=step(.38*R,bok);
    // Okna cestujících. Zdálky zbude jen tmavší linka.
    float od=zOkna.x, po=zOkna.y+natazeni;
    if(strana>0. && s>od-.4 && s<po+.4 && zOkna.w>0.) {
      float u=(s-od)/zOkna.w, i=floor(u+.5), fx=(u-i)*zOkna.w, fy=y-zOkna.z*R, m=min(1.,zOkna.w/.5);
      float d=length(max(abs(vec2(fx,fy))-vec2(.05,.1)*m,0.))-.068*m;
      float kryje=1.-smoothstep(-.4*px,.6*px+.004,d), slito=smoothstep(.13,.34,px);
      kryje=mix(kryje,.4*(1.-smoothstep(.1,.18+px,abs(fy))),slito);
      kryje*=step(od-.2,i*zOkna.w+od)*step(i*zOkna.w+od,po+.2)*step(.7,abs(s-zDvere.x))*step(.7,abs(s-zDvere.y-natazeni));
      float n=nahoda(vec2(i+(zPoloha.x>0.?61.:0.),floor(los*997.)));
      c=mix(c,c*.8,(1.-slito)*(1.-smoothstep(.02,.035+px,abs(d-.02))));
      vec3 sklo=mix(vec3(.02,.024,.028),vec3(.42,.42,.4),step(.8,n)*(1.-slito));
      c=mix(c,sklo,kryje);
      zar+=vec3(1.,.8,.52)*.62*kryje*sviti*mix(step(n,.62),.62,slito);
    }
    // Obrys dveří a nouzových východů nad křídlem.
    if(strana>0.) {
      float prah=zTrup.w-zTrup.y, sirka=R>2.3 ? .53 : .42, k=0.;
      k=ramecek(vec2(s-zDvere.x,y-prah-.93),vec2(sirka,.93),.13,.026,px);
      if(zDvere.y>0.) k=max(k,ramecek(vec2(s-zDvere.y-natazeni,y-prah-.93),vec2(sirka,.93),.13,.026,px));
      float stred=zZnak.z;
      if(zDvere.z>0.) k=max(k,ramecek(vec2(s-zDvere.z-stred,y-zOkna.z*R+.12),vec2(.27,.5),.1,.02,px));
      if(zDvere.w>0.) k=max(k,ramecek(vec2(s-zDvere.w-stred*step(zDvere.w,.5*zTrup.z),y-zOkna.z*R+.12),vec2(.27,.5),.1,.02,px));
      c*=1.-.62*k;
    }
    // Skla kokpitu: dvě přední, za rohem dvě boční na každé straně.
    float vyska=(y-zKokpit.y)/(zKokpit.z-zKokpit.y), konec=zKokpit.x-.5*vyska;
    float kokpit=pasmo(y,zKokpit.y,zKokpit.z,px)*(1.-hrana(s-konec,px));
    if(kokpit>0.) {
      float ram=max(cara(bok,.07,px),max(cara(bok-zKokpit.w+.12*vyska,.075,px),cara(s-konec+1.02,.075,px)*step(zKokpit.w,bok)));
      kokpit*=1.-ram;
      c=mix(c,vec3(.012,.015,.018),kokpit);
      zar+=vec3(.5,.62,.75)*.05*kokpit*sviti;
      povlak=mix(povlak,1.3,kokpit); kov*=1.-kokpit;
    }
  } else if(dil==2) {
    float t=zDilu.x, w=clamp((zPoloha.y-zOcas.y)/(zOcas.x-zOcas.y),0.,1.), p=max(px/(zOcas.x-zOcas.y),.002);
    int vzor=int(vzorOcasu+.5);
    c=zOcasu;
    povlak=1.;
    if(vzor==1) c=mix(c,zDruha,hrana(t*.6-w*.85+.12,p));
    else if(vzor==2) c=mix(c,zDruha,pasmo(fract(t*.8-w*1.1+.1),.12,.38,p)*step(.03,w));
    else if(vzor==3) c=mix(c,zDruha,1.-hrana(length(vec2((t-.5)*.78,w-.56))-.17,p));
    else if(vzor==4) c=mix(mix(c,zTrupu,hrana(w-.34,p)),zDruha,hrana(w-.67,p));
    else if(vzor==5) c=mix(c,zDruha,smoothstep(.05,.95,w));
    else if(vzor==6) c=mix(c,zDruha,1.-hrana(t-.42-.24*sin(w*4.2+.3),p));
    else if(vzor==7) c=mix(mix(zTrupu,c,1.-hrana(length(vec2((t-.5)*.78,w-.58))-.2,p)),zDruha,1.-hrana(w-.12,p));
    c*=1.-.45*cara(t-.7,.006,ph)*step(.06,w);
    povlak*=1.-smoothstep(.78,1.,t);
    // Směrovku v noci osvětlují světla v ocasních plochách.
    zar+=c*.3*sviti*smoothstep(0.,.3,w);
  } else if(dil==3) {
    float t=zDilu.x, barevne=fract(los*3.7);
    c=barevne<.52 ? zTrupu : barevne<.78 ? zOcasu : vec3(.42,.43,.44);
    povlak=.9;
    c*=1.-.4*max(cara(t-.4,.006,ph),cara(t-.63,.006,ph));
    // Leštěný náběh vstupu a ohřátá tryska.
    float hrdlo=(1.-hrana(t-.055,ph))*step(.0001,zDvere.y+zDvere.z), tryska=hrana(t-.86,ph);
    c=mix(mix(c,vec3(.66,.67,.68),hrdlo),vec3(.2,.19,.18),tryska);
    kov=max(hrdlo*.8,tryska*.35); povlak*=1.-max(hrdlo,tryska);
  } else if(dil==4) {
    float r=zDilu.x, u=zDilu.y;
    if(zDilu.z>.5) c=mix(vec3(.05),vec3(.7),(1.-hrana(abs(fract(u-r*2.2)-.5)-.07,max(.01,fwidth(r)*2.)))*step(.04,r));
    else {
      float list=abs(fract(u*24.+r*1.3)-.5)*2., daleko=smoothstep(.05,.3,px);
      c=vec3(.1,.105,.11)*mix(.28+1.1*list,.75,daleko)*(1.-.45*smoothstep(.75,1.,r));
      kov=.22*(1.-daleko);
    }
  } else if(dil==5) {
    float t=zDilu.x, naOcase=step(L*.76,s), x=bok/max(1.,zOcas.z);
    // Spáry křídla se počítají z jeho půdorysu, po trojúhelnících by byly klikaté.
    if(naOcase<.5 && zPlan2.w>0.) {
      float zlom=zPlan2.x, uZlomu=zPlan.z-zPlan.y*(zlom-R)+.02*zlom;
      float tetiva=bok<zlom ? zPlan.z-zPlan.y*max(0.,bok-R)+.02*bok : mix(uZlomu,zPlan2.y,clamp((bok-zlom)/(zPlan2.z-zlom),0.,1.));
      t=clamp((s-zZnak.z-zPlan.x-zPlan.y*(bok-R))/tetiva,0.,1.);
      ph=max(.0005,px/tetiva);
    }
    c=vec3(.43,.45,.47)*(zDilu.z>.5 ? 1. : .8);
    povlak=.5;
    float nabeh=1.-hrana(t-.045,ph);
    c=mix(c,vec3(.68,.69,.7),nabeh); kov=.55*nabeh;
    float klapka=naOcase>.5 ? .7 : .73, k=cara(t-klapka,.005,ph)*step(.13,x)+cara(t-.135,.004,ph)*(1.-naOcase);
    // Klapky dělí mezery, vedle nich je křidélko a nad nimi rušiče vztlaku.
    if(naOcase<.5) {
      k+=step(klapka,t)*(cara(bok-.31*zOcas.z,.05,px)+cara(bok-.7*zOcas.z,.05,px)+cara(bok-.93*zOcas.z,.05,px));
      k+=step(.58,t)*step(t,klapka)*step(.16,x)*step(x,.7)*(cara(t-.58,.004,ph)+.7*cara((fract(bok/(.107*zOcas.z))-.5)*.107*zOcas.z,.04,px));
    }
    c*=1.-.5*min(1.,k);
    c*=1.-.05*nahoda(floor(vec2(bok*.7,t*6.)));
    povlak*=1.-smoothstep(.75,1.,t);
  } else if(dil==6) { c=fract(los*5.3)<.62 ? zOcasu : zTrupu; povlak=1.-smoothstep(.6,1.,zDilu.x); }
  else if(dil==7) {
    float r=zDilu.x, naboj=1.-hrana(r-.62,max(.01,fwidth(r)));
    c=mix(vec3(.022,.022,.023),vec3(.36,.37,.38)*(.55+.45*step(.2,r)),naboj);
  } else if(dil==9) zar=c*(.12+2.6*sviti);
  else if(dil==10) {
    // Sportovní letadlo: kabina se skly dokola a barevné pruhy po bocích.
    c=zTrupu; povlak=1.;
    float v=zPoloha.y, cele=s<2.62 ? 1. : 0.;
    int vzor=int(vzorTrupu+.5);
    float vlna=v-1.18-.05*sin(s*1.3), pruh=vzor%3==0 ? pasmo(vlna,0.,.13,px) : vzor%3==1 ? 1.-hrana(v-1.06-.035*s,px) : pasmo(v-.09*s,.72,.93,px);
    c=mix(c,zOcasu,pruh);
    c=mix(c,zDruha,vzor%3==2 ? 0. : pasmo(vlna,.17,.21,px));
    float sklo=max(hrana(v-1.72,px)*pasmo(s,1.86,2.6,px)*(1.-hrana(bok-.5-.1*(2.2-v),px)),
      step(.3,bok)*pasmo(v,1.62,2.1-.12*step(3.2,s),px)*max(pasmo(s,2.18+.5*(v-1.62),3.12,px),max(pasmo(s,3.2,3.96,px),pasmo(s,4.04,4.62-.7*(v-1.62),px))));
    c=mix(c,vec3(.018,.022,.026),sklo);
    c*=1.-.5*ramecek(vec2(s-2.72,v-1.46),vec2(.46,.66),.1,.016,px)*step(.3,bok)*(1.-sklo);
    povlak=mix(povlak,1.3,sklo);
  } else c=zDilu;
  if(!gl_FrontFacing) { c*=.25; povlak=kov=0.; }
  diffuseColor.rgb=c;
`;

function material(T, svetla, typ) {
  const t = TYPY[typ], R = t.R, [rp, rz] = t.rezy || [-1e3, 1e4];
  const mat = new T.MeshPhongMaterial({ shininess: 190, specular: 0x0b0b0c });
  const uniformy = {
    zTrup: { value: new T.Vector4(R, t.osa, t.L, t.prah || 0) },
    zRezy: { value: new T.Vector2(rp, rz) },
    zOkna: { value: new T.Vector4(...(t.okna || [0, 0, 0, 0])) },
    zDvere: { value: new T.Vector4(...(t.dvere || [0, 0, 0, 0])) },
    zKokpit: { value: new T.Vector4(...kokpit(t)) },
    zOcas: { value: new T.Vector3(t.vyska, t.osa + .8 * R, t.rozpeti / 2) },
    zPlan: { value: new T.Vector4(t.nos * t.L, t.sip, t.tetiva, 0) },
    zPlan2: { value: new T.Vector4(t.zlom * t.rozpeti / 2, t.spicka, t.rozpeti / 2 - (t.winglet || 0) * .42, t.male ? 0 : 1) },
  };
  mat.userData.uniformy = uniformy;
  mat.customProgramCacheKey = () => 'letadla';
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniformy);
    pridejSvetla(T, shader, svetla);
    shader.vertexShader = 'attribute vec4 misto;\n' + spolecne + natahni + ulice + uliceVrcholu + `
      vec3 rozbal(float v) { vec3 c=vec3(floor(v/65536.),floor(mod(v/256.,256.)),mod(v,256.))/255.; return c*(c*(c*.305306+.682171)+.012523); }
      ` + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${vrchol}
        zPoloha=vec4(position.xy,odPridi+zZnaky.z+zPosun,misto.w);
        zDilu=misto.xyz;
        zTrupu=rozbal(zBarvy.x); zOcasu=rozbal(zBarvy.y); zDruha=rozbal(zBarvy.z);
        zZnak=zZnaky;
        mat4 umisteni=modelMatrix*instanceMatrix;
        zMisto=vec4((umisteni*vec4(transformed,1.)).xyz+zPocatek,length((modelViewMatrix*instanceMatrix*vec4(transformed,1.)).xyz));
        zVenek=normalize(mat3(umisteni)*normal);
        zUlice=svetloUlice();`)
      .replace('#include <shadowmap_vertex>', stinBezPruhu(.09, .16));
    shader.fragmentShader = spolecne + ulice + kresba + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${barvy}`)
      .replace('#include <specularmap_fragment>', 'float specularStrength=povlak>0. ? 1.+kov*9. : .15+kov*9.;')
      .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
        if(povlak<=0. && kov<=0.) material.specularShininess=14.;
        else if(kov>0.) material.specularShininess=90.;
        material.diffuseColor*=1.-.75*kov;`)
      .replace('#include <aomap_fragment>', ztlumUlici)
      .replace('#include <envmap_fragment>', `
        outgoingLight+=zar;
        if(povlak>0. || kov>0.) {
          vec3 zrak=normalize(vViewPosition)*mat3(viewMatrix), ven=normal*mat3(viewMatrix);
          float sikmo=pow(1.-clamp(dot(ven,zrak),0.,1.),4.4);
          vec3 obraz=okoliSkla(zMisto.xyz,ven,reflect(-zrak,ven))*(1.-.6*zUlice.y)*1.25;
          if(kov>0.) outgoingLight+=diffuseColor.rgb*obraz*kov*1.25;
          outgoingLight=mix(outgoingLight,obraz,min(1.,(.035+.8*sikmo)*povlak));
        }`);
  };
  return mat;
}
// Konec bočních skel od přídě, jejich spodní a horní hrana nad osou a půlka čelních skel.
function kokpit(t) {
  if (!t.R) return [0, 0, 1, 1];
  if (t.kokpit) { const [konec, od, po] = t.kokpit; return [konec, od * t.R, po * t.R, 1.05]; }
  const dole = .36 * t.R, vyska = Math.min(.68, .34 * t.R + .06);
  return [Math.min(4.5, 1.98 * t.R + .1), dole, dole + vyska, Math.min(1, .5 * t.R)];
}

const tvary = new Map();
function tvar(typ, uroven) {
  const klic = typ + uroven;
  if (!tvary.has(klic)) {
    const { position, normal, color, dil, index } = tvarLetadla(typ, uroven), misto = new Float32Array(dil.length * 4);
    for (let i = 0; i < dil.length; i++) misto.set([color[3 * i], color[3 * i + 1], color[3 * i + 2], dil[i]], 4 * i);
    tvary.set(klic, { position, normal, misto, index });
  }
  return tvary.get(klic);
}

export function sitLetadel(T, typ, uroven, pocet, svetla) {
  const { position, normal, misto, index } = tvar(typ, uroven), detail = uroven > 1, geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(position, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geo.setAttribute('misto', new T.BufferAttribute(misto, 4));
  geo.setAttribute('zBarvy', new T.InstancedBufferAttribute(new Float32Array(pocet * 4), 4).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('zZnaky', new T.InstancedBufferAttribute(new Float32Array(pocet * 4), 4).setUsage(T.DynamicDrawUsage));
  geo.setIndex(new T.BufferAttribute(index, 1));
  const mat = material(T, svetla, typ), sit = new T.InstancedMesh(geo, mat, pocet);
  sit.onBeforeRender = srovnejPocatek(T);
  sit.name = 'Letadla ' + typ;
  sit.receiveShadow = true;
  sit.castShadow = detail;
  if (detail) {
    sit.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    sit.customDepthMaterial.customProgramCacheKey = () => 'letadla';
    sit.customDepthMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, mat.userData.uniformy);
      shader.vertexShader = natahni + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vrchol}`);
    };
  }
  sit.count = 0;
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sit.userData.objev = { id: 'letadlo', nazev: POPISY[typ][0], popis: POPISY[typ][1], puvod: PUVOD };
  return sit;
}
export function zapisLetadlo(sit, matice, o) {
  const i = sit.count++;
  sit.setMatrixAt(i, matice);
  sit.geometry.attributes.zBarvy.array.set(o.barvy, 4 * i);
  sit.geometry.attributes.zZnaky.array.set(o.znaky, 4 * i);
}

// Jak letadlo stojí: kola na zemi vpředu i vzadu, do strany se rovná podle hlavního podvozku.
export function postavLetadlo(T, a, teren) {
  const t = TYPY[a.typ], c = Math.cos(a.smer), s = Math.sin(a.smer), m = a.meritko, [kolo, vzadu] = t.male ? [1.27, 3.6 / t.L] : t.hlavni, vpredu = t.male ? .95 : t.predni * t.L;
  const naZemi = (vpravo, odPridi) => { const v = (t.L / 2 - odPridi) * m; return teren(a.x + c * v - s * vpravo * m, a.z + s * v + c * vpravo * m); };
  const osa1 = t.L * vzadu, y0 = naZemi(0, vpredu), l = naZemi(-kolo, osa1), p = naZemi(kolo, osa1), y1 = (l + p) / 2;
  const sklon = Math.atan2(y0 - y1, (osa1 - vpredu) * m), naklon = Math.atan2(p - l, 2 * kolo * m), o = new T.Object3D();
  // Čumák modelu míří k −Z, na mapě se směr měří od východu k jihu.
  o.rotation.set(sklon, Math.atan2(-c, -s), naklon, 'YXZ');
  o.scale.setScalar(m);
  o.position.set(a.x, y1 + (y0 - y1) * (osa1 - t.L / 2) / (osa1 - vpredu), a.z);
  o.updateMatrix();
  return o.matrix;
}

export function letadla(T, scena, data, uspora, svetla, svetlo) {
  const mista = data.letadla?.mista;
  if (!mista?.length) return null;
  const teren = povrch(data), stat = data.oblast?.stat, skupina = new T.Group(), site = new Map();
  const letadla = mista.map(a => ({ ...a, matice: postavLetadlo(T, a, teren), ...nater(a, stat) }));
  // Podrobný tvar mají jen nejbližší letadla, prostřední do několika set metrů a nejhrubší zbytek.
  const blizko = uspora ? 90 : 170, stredne = uspora ? 240 : 420, nejvic = uspora ? 4 : 12, posledni = new T.Vector3(1e9, 0, 0);
  for (const typ of new Set(letadla.map(a => a.typ))) {
    const pocet = letadla.filter(a => a.typ === typ).length;
    for (const uroven of [2, 1, 0]) {
      const sit = sitLetadel(T, typ, uroven, uroven > 1 ? Math.min(nejvic, pocet) : pocet, svetla);
      site.set(typ + uroven, sit);
      skupina.add(sit);
    }
  }
  const stiny = stinyLetadel(T, letadla, teren, svetla, uspora ? null : svetlo);
  skupina.add(...stiny.site);
  scena.add(skupina);
  function krok(p) {
    stiny.krok(p);
    if ((p.x - posledni.x) ** 2 + (p.z - posledni.z) ** 2 < 9) return;
    posledni.set(p.x, 0, p.z);
    for (const a of letadla) a.dalka = Math.hypot(a.x - p.x, a.z - p.z);
    letadla.sort((a, b) => a.dalka - b.dalka);
    for (const sit of site.values()) sit.count = 0;
    let podrobnych = 0, zmena = false;
    for (const a of letadla) {
      const uroven = a.dalka < blizko && podrobnych < nejvic ? 2 : a.dalka < stredne ? 1 : 0;
      if (uroven > 1) podrobnych++;
      if (!!a.hruby !== !uroven) { a.hruby = !uroven; zmena = true; }
      zapisLetadlo(site.get(a.typ + uroven), a.matice, a);
    }
    for (const sit of site.values()) {
      sit.visible = sit.count > 0;
      if (!sit.visible) continue;
      const { zBarvy, zZnaky } = sit.geometry.attributes;
      sit.instanceMatrix.needsUpdate = zBarvy.needsUpdate = zZnaky.needsUpdate = true;
      sit.computeBoundingSphere();
    }
    if (zmena) stiny.spoj();
  }
  function zrus() {
    skupina.removeFromParent();
    for (const sit of site.values()) { sit.dispose(); sit.geometry.dispose(); sit.material.dispose(); sit.customDepthMaterial?.dispose(); }
    stiny.zrus();
  }
  return { krok, zrus, skupina, pocet: letadla.length };
}

// Stín letadla dál od hráče, kam nedosáhne stínová mapa. Obrys trupu, křídel a ocasu se
// promítá na zem podle slunce přímo v shaderu. Síť pod ním opakuje trojúhelníky terénu,
// vzdálenému stínu stačí několik velkých dílků.
const BUNKA = 8, dilkuStinu = t => t.male ? 6 : t.L < 33 ? 8 : 12;
export function stinyLetadel(T, letadla, teren, svetla, svetlo) {
  const site = [], slunce = new T.Vector3(.3, .8, .4), minule = new T.Vector3();
  const mapa = { value: svetlo?.shadow.matrix || new T.Matrix4() }, sila = { value: 0 };
  let dalsi = 0;
  for (const typ of new Set(letadla.map(a => a.typ))) {
    const vse = letadla.filter(a => a.typ === typ), geo = new T.BufferGeometry(), dilku = dilkuStinu(TYPY[typ]), bodu = (dilku + 1) ** 2;
    const pole = (jmeno, n) => { const p = new T.BufferAttribute(new Float32Array(vse.length * bodu * n), n); geo.setAttribute(jmeno, p); return p; };
    pole('position', 3).setUsage(T.DynamicDrawUsage); pole('naLetadle', 2).setUsage(T.DynamicDrawUsage);
    const kurz = pole('kurz', 4);
    vse.forEach((a, k) => {
      a.stin = { geo, od: k * bodu, dilku };
      for (let i = 0; i < bodu; i++) kurz.setXYZW(k * bodu + i, Math.cos(a.smer), Math.sin(a.smer), a.pred, a.zad);
    });
    geo.setIndex(new T.BufferAttribute(new Uint32Array(vse.length * dilku * dilku * 6), 1).setUsage(T.DynamicDrawUsage));
    geo.userData.letadla = vse;
    const mat = new T.ShaderMaterial({ ...mlhaStinu(T), transparent: true, depthWrite: false, vertexShader: VRCHOL_STINU, fragmentShader: STIN });
    Object.assign(mat.uniforms, tvarStinu(T, TYPY[typ]), { zMapa: mapa, zMapaSila: sila, zPocatek: { value: new T.Vector3() } });
    for (const j of ['siluety', 'datumVysky', 'zakryti', 'detailSvetla', 'slunce', 'oparOblohy', 'noc']) mat.uniforms[j] = svetla[j];
    const sit = new T.Mesh(geo, mat);
    sit.onBeforeRender = (g, s) => mat.uniforms.zPocatek.value.copy(s.position).negate();
    sit.frustumCulled = false;
    sit.raycast = () => {};
    sit.name = 'Stíny letadel';
    sit.renderOrder = 1;
    site.push(sit);
  }
  function spoj() {
    for (const { geometry: geo } of site) {
      const index = geo.index.array;
      let n = 0;
      for (const { hruby, stin: { od, dilku } } of geo.userData.letadla) {
        const k = hruby ? dilku > 8 ? 4 : dilku / 2 : 1, dolu = k * (dilku + 1);
        for (let j = 0; j < dilku; j += k) for (let i = 0; i < dilku; i += k) { const b = od + j * (dilku + 1) + i, d = b + dolu; index.set([b, d, b + k, b + k, d, d + k], n); n += 6; }
      }
      geo.setDrawRange(0, n);
      geo.index.needsUpdate = true;
    }
  }
  function poloz(a) {
    const t = TYPY[a.typ], { geo, dilku } = a.stin, b = t.rozpeti / 2 + 1.2, m = a.meritko, c = Math.cos(a.smer), s = Math.sin(a.smer);
    const h = Math.max(.16, Math.abs(slunce.y)), zn = slunce.y < 0 ? -1 : 1, vk = t.hornokridly || t.male ? t.vyska : t.osa + 1.5;
    // Posun stínu na metr výšky v osách letadla: doprava a dozadu.
    const kx = -zn * (slunce.x * -s + slunce.z * c) / h, ko = zn * (slunce.x * c + slunce.z * s) / h;
    const xx = [Math.min(-b + Math.min(0, kx * vk), kx * t.vyska - 1), Math.max(b + Math.max(0, kx * vk), kx * t.vyska + 1)];
    const oo = [-1.5 + Math.min(0, ko * t.vyska), t.L + a.pred + a.zad + 1.5 + Math.max(0, ko * t.vyska)];
    const [X, Z] = [(o, x) => a.x + (c * (t.L / 2 + a.pred - o) - s * x) * m, (o, x) => a.z + (s * (t.L / 2 + a.pred - o) + c * x) * m].map(f => oo.flatMap(o => xx.map(x => f(o, x))));
    const [x0, z0] = [X, Z].map(v => Math.floor(Math.min(...v) / BUNKA)), krok = Math.ceil(Math.max(Math.max(...X) / BUNKA - x0, Math.max(...Z) / BUNKA - z0) / dilku) * BUNKA;
    const { position, naLetadle } = geo.attributes;
    for (let j = 0, k = a.stin.od; j <= dilku; j++) for (let i = 0; i <= dilku; i++, k++) {
      const x = x0 * BUNKA + i * krok, z = z0 * BUNKA + j * krok, dx = (x - a.x) / m, dz = (z - a.z) / m;
      position.setXYZ(k, x, teren(x, z) + .03, z);
      naLetadle.setXY(k, c * dz - s * dx, t.L / 2 + a.pred - c * dx - s * dz);
    }
    position.needsUpdate = naLetadle.needsUpdate = true;
  }
  letadla.forEach(poloz);
  spoj();
  function krok() {
    sila.value = svetlo?.castShadow ? svetlo.shadow.intensity : 0;
    slunce.copy(svetla.slunce.value);
    if (minule.distanceToSquared(slunce) > 2e-4) { minule.copy(slunce); dalsi = letadla.length; }
    // Slunce se posouvá pomalu. Sítě se za ním dostaví po několika, ne všechny v jednom snímku.
    for (let k = 0; k < 12 && dalsi > 0; k++) poloz(letadla[--dalsi]);
  }
  return { site, krok, spoj, zrus() { for (const s of site) { s.geometry.dispose(); s.material.dispose(); } } };
}
const VRCHOL_STINU = `
  #include <common>
  #include <fog_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  attribute vec2 naLetadle;
  attribute vec4 kurz;
  uniform mat4 zMapa;
  varying vec2 misto, vMape, delsi;
  varying vec3 paprsek;
  varying float zastineno;
  uniform vec3 zPocatek;
  uniform float noc;
  ${prameny}
  void main() {
    misto=naLetadle;
    delsi=kurz.zw;
    vec4 svet=modelMatrix*vec4(position,1.), mvPosition=viewMatrix*svet;
    vMape=(zMapa*svet).xy;
    // Slunce v osách letadla: doprava, nahoru, dozadu.
    vec3 k=slunce.y<0. ? -slunce : slunce;
    paprsek=vec3(-k.x*kurz.y+k.z*kurz.x,k.y,-k.x*kurz.x-k.z*kurz.y);
    zastineno=slunce.y>.02 && zakryti<.98 && length(mvPosition.xyz)<532. ? stinOkoli(svet.xyz+zPocatek,vec3(0.,1.,0.)) : 0.;
    gl_Position=projectionMatrix*mvPosition;
    #include <logdepthbuf_vertex>
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      // Hrubší síť vzdálené země leží o pár centimetrů jinde, stín proto dostane malý náskok.
      vFragDepth=1.+gl_Position.w*.9985;
    #endif
    #include <fog_vertex>
  }`;
const STIN = `
  #include <fog_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  uniform vec4 zTelo, zKridlo, zHrana, zVyskovka, zKyl, zMotor, zKola;
  uniform float zMapaSila, zakryti, noc;
  uniform vec3 slunce;
  uniform vec2 zRezy;
  varying vec2 misto, vMape, delsi;
  varying vec3 paprsek;
  varying float zastineno;
  // Vložený kus trupu nemá křídlo ani ocas, měří se k nejbližšímu řezu.
  float bezVlozky(float o) {
    float u=o-delsi.x;
    return u-delsi.y>zRezy.y ? u-delsi.y : min(u>=zRezy.x ? u : min(o,zRezy.x),zRezy.y);
  }
  float uvnitr(float v,float od,float po,float px) { return smoothstep(od-px,od+px,v)*(1.-smoothstep(po-px,po+px,v)); }
  // Obrys trupu: oblá příď a zužující se ocas.
  float sirka(float o) { return sqrt(clamp(o/zTelo.w*(2.-o/zTelo.w),0.,1.))*step(o,zTelo.w)+step(zTelo.w,o)*(1.-.92*pow(clamp((o-zTelo.z*.68)/(zTelo.z*.32),0.,1.),1.7)); }
  float kridlo(vec2 p,vec2 k,float strana,vec4 a,vec4 h,float posun,float px) {
    // a: náběžná hrana u trupu, šíp, tětiva u trupu, tětiva na konci; h: půlka rozpětí, výška, vzepětí, začátek
    float x=(p.x*strana-k.x*strana*(h.y-h.z*h.w))/(1.+k.x*strana*h.z);
    if(x<0. || x>h.x+px) return 0.;
    float o=p.y-posun-k.y*(h.y+h.z*(x-h.w)), nabeh=a.x+a.y*(x-h.w);
    return uvnitr(o,nabeh,nabeh+mix(a.z,a.w,clamp((x-h.w)/(h.x-h.w),0.,1.)),px)*(1.-smoothstep(h.x-px,h.x+px,x));
  }
  void main() {
    #include <logdepthbuf_fragment>
    float px=clamp(max(fwidth(misto.x),fwidth(misto.y))*.7,.03,2.);
    vec2 k=-paprsek.xz/max(.16,paprsek.y);
    // Každá část letadla stíní z jiné výšky, svůj stín má proto posunutý jinak.
    vec2 t=misto-k*zTelo.y;
    float delka=zTelo.z+delsi.x+delsi.y, siroko=zTelo.x*sirka(bezVlozky(t.y))*sqrt(1.+k.x*k.x);
    float s=(1.-smoothstep(siroko-px,siroko+px,abs(t.x)))*step(0.,t.y)*step(t.y,delka);
    for(int i=0;i<2;i++) {
      float q=i==0 ? 1. : -1.;
      s=max(s,kridlo(misto,k,q,zKridlo,zHrana,delsi.x,px));
      s=max(s,kridlo(misto,k,q,vec4(zVyskovka.x,.58,zVyskovka.z,zVyskovka.z*.38),vec4(zVyskovka.y,zVyskovka.w,0.,0.),delsi.x+delsi.y,px));
      if(zMotor.z>0.) {
        vec2 e=misto-k*(zMotor.z*1.5+.4)-vec2(q*zMotor.x,zMotor.y+delsi.x);
        s=max(s,(1.-smoothstep(zMotor.z-px,zMotor.z+px,abs(e.x)/sqrt(1.+k.x*k.x)))*uvnitr(e.y,0.,zMotor.w,px));
      }
    }
    if(abs(k.x)>.03) {
      float v=misto.x/k.x, o=misto.y-k.y*v-delsi.x-delsi.y, w=(v-zKyl.z)/(zKyl.w-zKyl.z);
      s=max(s,uvnitr(w,0.,1.,px/abs(k.x)/(zKyl.w-zKyl.z))*uvnitr(o,zKyl.x+w*(zKyl.w-zKyl.z)*.95,zKyl.x+zKyl.y*mix(1.,1.24,w),px));
    }
    // Blízko hráče padá stín ze stínové mapy, na jejím kraji se oba vystřídají.
    vec2 okraj=min(vMape,1.-vMape);
    float mapa=zMapaSila*smoothstep(0.,.14,min(okraj.x,okraj.y));
    float den=slunce.y>0. ? smoothstep(.03,.12,slunce.y)*.54 : .22*smoothstep(.03,.12,-slunce.y);
    float primy=s*den*(1.-zakryti)*(1.-zastineno)*(1.-mapa);
    // Pod břichem a u kol je tma i bez slunce.
    vec2 d=vec2(misto.x,max(.7*zTelo.w-misto.y,max(0.,misto.y-delka+.2*zTelo.z)))/(zTelo.x*1.25);
    float pod=exp(-dot(d,d))*clamp(1.5*zTelo.x/zTelo.y,0.,1.)*.4;
    vec2 a=vec2(abs(misto.x)-zKola.x,misto.y-delsi.x-zKola.y), b=vec2(misto.x,misto.y-zKola.z);
    float u=zKola.w*zKola.w*2.6;
    pod=max(pod,.62*max(exp(-dot(a,a)/u),exp(-dot(b,b)/u*1.7)));
    float alfa=1.-(1.-primy)*(1.-pod);
    if(alfa<.004) discard;
    gl_FragColor=vec4(.026,.031,.046,alfa);
    ${silaVMlze}
  }`;
function tvarStinu(T, t) {
  const p = pudorys(t), v = a => ({ value: new T.Vector4(...a) });
  return { zRezy: { value: new T.Vector2(...(t.rezy || [-1e3, 1e4])) }, zTelo: v(p.telo), zKridlo: v(p.kridlo), zHrana: v(p.hrana), zVyskovka: v(p.vyskovka), zKyl: v(p.kyl), zMotor: v(p.motor), zKola: v(p.kola) };
}
