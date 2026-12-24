// Jediný atlas pro všechny druhy. Každý lístek a každý úkrojek palmového
// listu se kreslí při sestavení krajiny. Nepotřebujeme obrázky ani síť.
import * as T from '../vendor/three-187/three.module.js';
import { dosahPatra } from './patro-lesa.js?v=0e2b0245';
import { druhStromu } from './skladba.js?v=0e2b0245';
import { mlhaStinu, silaVMlze } from './opar.js?v=0e2b0245';
import { generator, povrch } from './prostor.js?v=0e2b0245';
import { lezici } from './snih.js?v=0e2b0245';

const druhy = {
  // výška nasazení koruny, poloměr, svislý poloměr, odstíny listí
  prales:   [8.6, 6.4, 5.2, [0x367944, 0x519443, 0x76ad41]],
  ovocny:   [2.78, 2.67, 1.65,[0x417332, 0x6a9c35, 0xa2be55]],
  listnac:  [5.4, 4.8, 4.3, [0x477f2c, 0x619634, 0x91b543]],
  briza:    [6.8, 3.2, 4.6, [0x669131, 0x8db642, 0xb6cb58]],
  akacie:   [4.9, 6.1, 1.65,[0x658033, 0x93a53d, 0xa2b24a]],
  oliva:    [2.4, 2.8, 2.2, [0x75874d, 0x94a365, 0xb7bf88]],
  ker:      [.64, 1.6, .9,  [0x7b8436, 0xa39e4e, 0xb6ac5a]],
  borovice: [6.8, 4.6, 2.6, [0x346543, 0x457a39, 0x759448]],
  smrk:     [6.5, 3, 5.9,   [0x214f43, 0x37734e, 0x558455]],
  cypris:   [5.2, 1.3, 4.6, [0x2d5239, 0x476d41, 0x54844a]],
  palma:    [9.4, 4, 1.4,   [0x518237, 0x78a930, 0xa9cb4d]],
  baobab:   [9.2, 3.6, 1.2, [0x4c7434, 0x6b8f3f, 0x8aa84f]],
};

function nakresliListi() {
  const platno = document.createElement('canvas');
  platno.width = platno.height = 1024;
  const g = platno.getContext('2d'), nahoda = generator('porost-listy');
  const jas = v => { const t = Math.round(v); return 'rgb('+t+','+t+','+t+')'; };
  // Dvě rozdílné větve s trsy drobných lístků. Světlejší vrcholy překrývají
  // hlubší vrstvy, mezery při okraji nechávají prosvítat oblohu.
  for (let varianta = 0; varianta < 2; varianta++) {
    g.save();
    g.translate(256 + varianta * 512, 256);
    g.scale(.89,.89);
    for (let i = 0; i < 84; i++) {
      const a = i * 2.4, r = Math.sqrt(nahoda()) * (122 + 78 * nahoda());
      const x = Math.cos(a)*r, y = Math.sin(a)*r;
      const ton = 96 + 96 * nahoda() - y * .19 + i * .39;
      const velikost = 28 + nahoda() * (varianta ? 18 : 32);
      for (let j = 0; j < 54; j++) {
        const u = nahoda()*6.28, d = velikost*Math.sqrt(nahoda());
        const l = 3.4 + nahoda()*7.8;
        g.fillStyle = jas(ton + nahoda()*49 - 24);
        g.beginPath();
        g.ellipse(x+d*Math.cos(u),y+d*Math.sin(u),l,l*(.28+nahoda()*.38),u+nahoda(),0,Math.PI*2);
        g.fill();
      }
    }
    g.restore();
  }
  // Spodní polovina. Lístky podél středové osy se místy rozestupují.
  g.save();
  g.translate(256, 512);
  for (const s of [-1, 1]) for (let i = 0; i < 43; i++) {
    if ((i + 2*s) % 8 === 0) continue;
    const t = i/43, y = 494 - t * 458;
    const dx = s * (185 + 52 * nahoda()) * Math.sin(Math.PI * (t*.89+.04))**.61;
    const dy = (y-12) * (.16 + nahoda()*.15);
    g.fillStyle = jas(145 + nahoda()*109);
    g.beginPath();
    g.moveTo(0,y);
    g.quadraticCurveTo(dx*.8, y-dy*.31, dx, y-dy);
    g.quadraticCurveTo(dx*.8, y-dy*.31-7.5, 0, y-9);
    g.fill();
  }
  g.fillStyle = '#edeabe';
  g.beginPath(); g.moveTo(-9,512); g.lineTo(0,4); g.lineTo(9,512); g.fill();
  g.restore();

  // Silueta jehličnanu. Drobné větévky směřují od kmene dolů.
  g.save();
  g.beginPath();
  g.rect(625,530,391,482);
  g.clip();
  // Necháme prázdný pás mezi jehličím a kůrou i v menších úrovních
  // textury, jinak se u špičky smrku vykreslí kousek vedlejšího kmene.
  g.translate(215,0);
  g.scale(.79,1);
  g.fillStyle=jas(157);
  g.beginPath();
  g.moveTo(767,535);g.lineTo(776,730);g.lineTo(755,740);g.fill();
  for (let i = 0; i < 135; i++) {
    const t = nahoda(), y = 553 + 359*t, r = (i%2 ? 1 : -1)*(4 + t*(118+104*nahoda()));
    const sklon = 21 + nahoda()*37, v = 124 + nahoda()*94;
    for (let j = 0; j < 40; j++) {
      const u = j/40;
      g.fillStyle = jas(v+nahoda()*36);
      g.beginPath();
      g.ellipse(768+r*u, y+sklon*u+nahoda()*15, 3+nahoda()*4,4+nahoda()*(11+12*t),
        Math.sign(r)*(.1+nahoda()*.55),0,Math.PI*2);
      g.fill();
    }
  }
  g.restore();
  // Podélné trhliny a světlejší šupiny kůry.
  g.fillStyle='#d5cec2';
  g.fillRect(512, 512, 86, 86);
  for (let i=0; i<270; i++) {
    g.fillStyle = jas(80+nahoda()*175);
    g.fillRect(514+nahoda()*79,514+nahoda()*73,.5+nahoda(),1+nahoda()*9);
  }
  // Volný pruh mezi palmou, kůrou a smrkem. Pootočený záhon s ohnutými
  // listy a klasy dovoluje použít stejné čtyři vrcholy pro stovky stébel.
  g.save();
  g.translate(516,610);
  g.rotate(Math.PI/2);
  g.scale(1,-1);
  for (let i=0; i<207; i++) {
    const x = 12+nahoda()*375, u = (nahoda()-.5)*44;
    const h = (13+nahoda()*57)*Math.min(1,x/103,(400-x)/106)*(.87+.13*Math.cos(.17*x));
    g.fillStyle = jas(142+nahoda()*110);
    g.beginPath();
    g.moveTo(x-1.6,0);
    g.quadraticCurveTo(x-1.5,h*.72,x+u,h);
    g.quadraticCurveTo(x+1.6,h*.68,x+1.6,0);
    g.fill();
    if (i%9===0) {
      g.fillStyle='#ffedb9';
      g.beginPath();
      g.ellipse(x+u,h,1.9,5,-u*.035,0,Math.PI*2);
      g.fill();
    }
  }
  g.restore();
  return platno;
}

// Při přeletu do sousedního výřezu oba světy krátce existují současně.
// Podklad se kreslí jen jednou a poslední odchod ho zase uvolní.
let podklad, pocet = 0;
export function atlasListi() {
  podklad ??= nakresliListi();
  const textura = new T.CanvasTexture(podklad);
  textura.name = 'Listy a jehličí';
  pocet++;
  function uvolni() {
    textura.removeEventListener('dispose', uvolni);
    if (--pocet === 0) podklad = null;
  }
  textura.addEventListener('dispose', uvolni);
  return textura;
}

// Holé větvičky opadaného stromu. Úseky spočteme jednou a každou úroveň textury
// nakreslíme zvlášť. Tenká čárka tak v dálce jen zesvětlá, nezmizí celá koruna.
export function vetveni() {
  const los=generator('zimni-vetvicky'), useky=[];
  const roste=(x,y,uhel,delka,sirka,rad)=>{
    for(let i=0;i<4;i++) {
      uhel+=(los()-.5)*.42-Math.sin(uhel)*.05;
      const a=x+Math.sin(uhel)*delka/4, b=y+Math.cos(uhel)*delka/4;
      if(a<.02 || a>.98 || b>.98 || b<.01) return;
      useky.push([x,y,a,b,sirka*(1-.1*i)]);
      x=a; y=b;
      if(rad<3 && (i || rad)) roste(x,y,uhel+(((i+rad)%2 ? 1 : -1))*(.45+los()*.5),delka*(.42+los()*.24),sirka*.55,rad+1);
    }
  };
  for(const [x,u,d] of [[.5,-.1,.94],[.47,-.6,.8],[.53,.55,.82],[.45,-1.1,.56],[.55,1.12,.56]]) roste(x,.015,u,d,.0085,0);
  return useky;
}
export function vetvicky() {
  const useky=vetveni(), urovne=[];
  for(let n=512;n>=1;n>>=1) {
    const c=document.createElement('canvas');
    c.width=c.height=n;
    const g=c.getContext('2d');
    g.lineCap='round';
    // V nejmenších úrovních už větvičky nejsou znát, zbude rovnoměrný závoj.
    if(n<=16) { g.globalAlpha=.17; g.fillStyle='#fff'; g.fillRect(0,0,n,n); }
    else for(const [x,y,a,b,s] of useky) {
      const w=s*n;
      // Čára tenčí než pixel zprůhlední pomaleji, než by odpovídalo ploše.
      g.globalAlpha=Math.min(1,w**.7);
      g.lineWidth=Math.max(1,w);
      g.strokeStyle='#fff';
      g.beginPath(); g.moveTo(x*n,(1-y)*n); g.lineTo(a*n,(1-b)*n); g.stroke();
    }
    urovne.push(c);
  }
  const t=new T.CanvasTexture(urovne[0]);
  t.name='Zimní větvičky';
  t.mipmaps=urovne;
  t.generateMipmaps=false;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
// V mírné zimě opadá jen část druhů, ostatní zůstanou zelené. Sezóna nese podíl
// opadavých, vybraný strom proto projde celým podzimem i zimou.
export const opadKoruny=`
float opadStromu(float los, vec3 sezona){
  float podil=max(sezona.x,max(sezona.y,sezona.z));
  return podil<.001 ? 1. : fract(los*7.13+.31)<podil ? 1./podil : 0.;
}
`;
export const zimniKoruna=`
bool bezListi=opadavost*sezona.z>.58 && vMapUv.y>.5, holaKoruna=bezListi;
if(holaKoruna){
  // Větvička tenčí než bod obrazovky se do něj promítne jen zčásti. Bez zesílení by se
  // koruna ve třiceti metrech rozpadla na tečky. Trs viděný skoro z hrany naopak zmizí,
  // slil by se v prkno.
  vec2 naBod=vMapUv*2.*vec2(textureSize(vetvicky,0)), vx=dFdx(naBod), vy=dFdy(naBod);
  float uroven=log2(max(1.,abs(vx.x*vy.y-vx.y*vy.x)/max(1e-3,max(length(vx),length(vy)))));
  float zHrany=abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)));
  diffuseColor.a=min(1.,texture2D(vetvicky,vMapUv*2.).a*(1.+.62*uroven))*smoothstep(.08,.34,zHrany);
}`;

// Bezindexové opakování vrcholů by výrazně zdražilo zejména palmové listy.
// Kmeny i listy proto sdílejí indexovanou síť, materiál a stínový průchod.
// Výška je normalizovaná na modelovou hodnotu 12 m a poloměr na
// 4 m. Spodní větve plynule navážou na kmen pod skutečnou korunou.
const nasazeni=[.16,.33,.49,.63,0,.54,.16,.34,.28];

// U dopočítaných stromů na okraji měření se výběr druhu řídí také
// sousedy. Na malé ploše s několika průsvitnými podzimními korunami
// omezíme podíl smrků. Změnu provedeme před výpočtem stínů a kolizí.
export function sousedniKoruny(les,oblast){
  const info=oblast.snimky?.fotovegetace;
  if(!(info?.jaro || info?.podzim))return;
  const smrk=oblast.stromy.indexOf('smrk'),listnac=oblast.stromy.indexOf('listnac');
  if(smrk<0 || listnac<0)return;
  const mereni=info.objekty.filter(b=>b.prusvit && b.koruna3d?.pokryti>.48);
  if(mereni.length<3)return;
  for(let i=0;i<les.length;i+=7) {
    if(les[i+5]!==smrk || Math.abs(les[i])>200 || Math.abs(les[i+2])>200)continue;
    let podpora=0,n=0;
    for(const b of mereni) {
      const d=(b.x-les[i])**2+(b.z-les[i+2])**2;
      if(d>22**2)continue;
      podpora+=(1-d/22**2)*b.jistota;
      n++;
    }
    if(n>=3 && podpora>1.18+les[i+6]*1.3)les[i+5]=listnac;
  }
}

function upravFotokorunu(typ,body,uv) {
  if(!(typ>=10 && typ<10+nasazeni.length))return;
  let od=Infinity,doY=-Infinity,r=0;
  for(let i=0;i<body.length;i+=3) {
    const j=i/3*2;
    if(uv[j]>.50 && uv[j]<.584 && uv[j+1]>.416 && uv[j+1]<.5)continue;
    od=Math.min(od,body[i+1]);doY=Math.max(doY,body[i+1]);
    r=Math.max(r,Math.hypot(body[i],body[i+2]));
  }
  if(!(r>0 && doY>od))return;
  const ker=typ===14,vrch=ker?2:12,zac=nasazeni[typ-10]*vrch;
  const uprava=body=>{
    for(let i=0;i<body.length;i+=3) {
      const y=body[i+1];
      body[i+1]=y<od && od>0 ? y*zac/od : Math.min(vrch,zac+(vrch-zac)*(y-od)/(doY-od));
      const s=(ker?1.32:4.7)/r;
      body[i]*=s;body[i+2]*=s;
    }
  };
  uprava(body);
  return uprava;
}

// Měníme pouze data instancí, pro které existují měření z odpovídající
// části roku. Koruny v bezprostředním okolí dostanou slabší lokální odhad.
export function prusvitKorun(geo,info,dil,indexy) {
  if(!info)return;
  const prostor=dil.fotoStromy?.length && indexy.some(i=>info.objekty[dil.fotoStromy[i/7]]?.koruna3d);
  if(!prostor && !geo.userData.opada)return;
  const krok=prostor?4:3;
  let pole,obal;
  for(const [j,i] of indexy.entries()){
    const b=info.objekty[dil.fotoStromy?.[i/7]];
    const t=b?.koruna3d;
    const x=dil.les[i],z=dil.les[i+2];
    if(!b && (!(info.jaro||info.podzim)||Math.abs(x)>200||Math.abs(z)>200))continue;
    const vliv=k=>{
      if(b?.prusvit?.[k])return b.prusvit[k].podil;
      if(!info[k])return 0;
      let vzd=100;
      for(const q of info.objekty)if(q.prusvit?.[k])vzd=Math.min(vzd,Math.hypot(q.x-x,q.z-z));
      return info[k]*Math.max(0,Math.min(.91,(88-vzd)/55));
    };
    const opada=geo.userData.opada && b?.druh!=='ker' && b?.druh!=='plot';
    const jaro=opada?vliv('jaro'):0,podzim=opada?vliv('podzim'):0;
    if(!(jaro||podzim||t))continue;
    if(!pole){
      pole=new Float32Array(indexy.length*krok);
      for(let n=0;n<pole.length;n+=krok)pole[n]=Number(geo.userData.opada);
    }
    pole[krok*j+1]=jaro;pole[krok*j+2]=podzim;
    if(t){
      obal??=new Float32Array(indexy.length*4);
      pole[krok*j+3]=geo.userData.nasazeni;
      obal[4*j]=t.spodek;obal[4*j+1]=t.vrsek;
      obal[4*j+2]=Math.min(.6,t.prusvit*.74+(1-t.hustota)*.36)*t.pokryti*(b.prusvit?.44:1);
      obal[4*j+3]=b.od/b.vyska;
    }
  }
  if(!pole)return;
  const kopie=geo.clone();
  kopie.setAttribute('opada',new T.InstancedBufferAttribute(pole,krok));
  if(obal)kopie.setAttribute('obal',new T.InstancedBufferAttribute(obal,4));
  return kopie;
}

export function strom(druhyTyp, detail, oblast) {
  const druh = druhStromu(oblast,Number(druhyTyp));
  const sLianami=druhyTyp===6 || druhyTyp===17, okrasa=druhyTyp===20 || druhyTyp===21, krovi=druhyTyp===5 || druhyTyp===14 || okrasa;
  const alej=druhyTyp===8 || druhyTyp>=10 && druhyTyp<=13;
  const ridke=alej && oblast.snimky?.fotovegetace?.objekty.some(b=>b.prusvit);
  const sad=druh==='ovocny';
  const [v, r, h, barvy] = sLianami ? [10.1,5.3,4.7,[0x155130,0x29753a,0x87a83b]] :
    okrasa ? [.62,1,.72,druhyTyp===20 ? oblast.pas==='tropy' ? [0x1f5427,0x35742f,0x468338] : [0x2c4c25,0x42692f,0x527a39] :
      oblast.pas==='sucho' ? [0x5b6c33,0x7b8c46,0x8d9a55] : [0x45692a,0x628b36,0x759c40]] :
    krovi ? [.48,1.35,.86,oblast.pas==='tropy'?[0x1c4e27,0x316c2c,0x58922d]:[0x33551f,0x5d7826,0x88aa3c]] :
    alej ? [6.15,4.78,3.8,oblast.pas==='tropy'?[0x21562e,0x346d38,0x69923a]:[0x315e25,0x517735,0x74983a]] :
    druhy[druh];
  const body = [], odstiny = [], normaly = [], uv = [], index = [], trsy = [];
  const nahoda = generator(['porost', druh]);
  const palma = druh === 'palma', vejir = palma && oblast.palma === 'vejir', datle = palma && !vejir && (oblast.pas === 'sucho' || oblast.palma === 'datle');
  const jehlici = druh === 'smrk' || druh === 'cypris';
  const kura = new T.Color(druh === 'prales' ? 0x655440 : druh === 'briza' ? 0xdfddce : palma ? 0x957457 : druh === 'akacie' ? 0x695343 : druh === 'baobab' ? 0xa58d7c : 0x6f5d4b);
  const sirka = sad ? .174 : druh === 'ker' ? .062 : druh === 'prales' ? .382 : palma && !datle ? .23 : .315;
  const barva = barvy.map(b => new T.Color(b)), suchyList = new T.Color(.4,.31,.19);
  function bod(x, y, z, nx, ny, nz, c, jas, u, v) {
    body.push(x,y,z);
    const delka = Math.hypot(nx,ny,nz) || 1;
    normaly.push(nx/delka,ny/delka,nz/delka);
    odstiny.push(c.r*jas,c.g*jas,c.b*jas);
    uv.push(u,v);
  }
  function plocha(a,b,c,d) { index.push(a,b,c, c,b,d); }
  // Konce větévek zůstanou připojené i v bezlisté koruně. Trojúhelník
  // s rozšířenou patou tu nahrazuje mnohem dražší válcovou síť.
  function vyhon(x,y,z,a,b,c,r,ton,sila) {
    const i=body.length/3,dx=a-x,dz=c-z,k=r/(Math.hypot(dx,dz)||1);
    for(const s of [-1,1])bod(x+s*dz*k,y,z-s*dx*k,dx,.58,dz,ton,sila,.54+.02*s,.425);
    bod(a,b,c,dx,.88,dz,ton,sila*1.1,.54,.49);
    index.push(i,i+1,i+2);
  }
  function vetev(x,y,z, a,b,c, dolni, horni, n) {
    const prvni = body.length/3;
    // Průřez kolmý na osu zachová tloušťku i u téměř vodorovných větví.
    const osa = new T.Vector3(a-x, b-y, c-z).normalize();
    const prava = new T.Vector3(osa.y, -osa.x, 0).normalize();
    const zadni = new T.Vector3().crossVectors(prava, osa);
    const smer = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const t = 2*Math.PI*i/n;
      smer.copy(prava).multiplyScalar(Math.cos(t)).addScaledVector(zadni,Math.sin(t));
      const {x:dx, y:dy, z:dz} = smer;
      const j = prvni + i*2, k = prvni + (i+1)%n*2;
      const jas = .69+nahoda()*.45;
      bod(x+dx*dolni,y+dy*dolni,z+dz*dolni,dx,dy,dz,kura,jas*.69,.51+i/n*.067,.425);
      bod(a+dx*horni,b+dy*horni,c+dz*horni,dx,dy,dz,kura,jas,.51+i/n*.067,.49);
      plocha(j,j+1,k,k+1);
    }
  }

  // Orientace i normály každého trsu se rozbíhají od větve. Při pohledu
  // shora zůstává mezi hranami listí stejný reliéf jako při chůzi.
  function trs(x,y,z, w,vyska, a,sklon, c,sila,typ) {
    const dx = Math.cos(a), dz = Math.sin(a);
    const prvni = body.length/3;
    trsy.push({x,y,z,w,vyska,a,sklon});
    for (const j of [-1,1]) for (const i of [-1,1]) {
      const bx = dx*i*w - dz*j*sklon, bz = dz*i*w + dx*j*sklon;
      const u = typ === 2 ? .607 + (i+1)*.195 : (typ + .5 + i*.472)/2;
      const v = (typ === 2 ? .25 : .75) + j*.236;
      bod(x+bx, y+j*vyska, z+bz, bx+x*.34, w*(.88+.48*j), bz+z*.34,
        c,sila*(1+.34*j),u,v);
    }
    if (detail && !krovi && !jehlici && Math.abs(sklon) < .8*w && (druh!=='prales' || vyska>h*.25 && sklon>0)) {
      // Vyklenutý střed rozbíjí rovné průsečnice mezi sousedními trsy.
      const stred = body.length/3, k = Math.sin(x*3+y*2+z)*.27*w;
      bod(x-dz*k,y+w*.06,z+dx*k,x*.39,w,z*.39,c,sila,
        (typ+.5)/2,.75);
      index.push(prvni,prvni+1,stred, prvni+1,prvni+3,stred,
        prvni+3,prvni+2,stred, prvni+2,prvni,stred);
    } else plocha(prvni,prvni+1,prvni+2,prvni+3);
  }

  const x = palma ? datle ? .13 : druhyTyp===15?.51:1.15 : .04*v;
  const vrchol = jehlici ? v+h*.68 : v;
  if (druh === 'baobab') {
    // Lahvovitý kmen drží tloušťku skoro až pod korunu.
    if (detail) {
      vetev(0,-.24,0,0,4.6,0,1.5,1.42,9);
      vetev(0,4.6,0,0,v-.5,0,1.42,.86,9);
    } else vetev(0,-.24,0,0,v-.5,0,1.52,.9,5);
  } else if (detail && !krovi) {
    vetev(0,-.24,0,x*.62,vrchol*.46,0,sirka*1.12,sirka*.74,7);
    vetev(x*.62,vrchol*.46,0,x,vrchol,0,sirka*.74,sirka*(palma ? .61 : .32),6);
  } else if(!krovi) vetev(0,-.24,0,x,vrchol,0,sirka,.5*sirka,3);

  if(krovi && oblast.kapradi) {
    // Mezipatro pod vrchními korunami. Celý ohnutý list je v atlasu,
    // blízká sítka podrostu k němu přidává jednotlivé čepele.
    for(let i=0;i<6;i++) {
      const a=i*2.39,dx=Math.cos(a),dz=Math.sin(a);
      const vyska=.65+i*.23,delka=2.1-.19*i;
      const kroky=i<5?2:1;
      for(let j=0;j<=kroky;j++) {
        const f=j/kroky,y=.037+vyska*f+2.55*f*(1-f);
        for(const str of [-1,1]) {
          const s=.45*str;
          bod(dx*f*delka+s*dz,y+.19*s,dz*f*delka-s*dx,
            dx*f,1-.42*f,dz*f,barva[(i+1)%3],.53+.67*f,.25+str*.246,.006+f*.49);
        }
        const k=body.length/3;
        if(j)plocha(k-4,k-3,k-2,k-1);
      }
    }
  } else if(okrasa) {
    // Hustý keř až k zemi. Drobné trsy leží na kopuli a svítí jako jeden celek:
    // normály míří od středu keře a odstín se mění jen s výškou.
    const kulisa=detail ? 2 : 1;
    for(let i=0;i<kulisa;i++) trs(0,.5,0,.78,.52,i*1.57+.4,.06,barva[0],.55,i%2);
    const patra=detail ? [[8,.25,.8,.42,.36,.08],[8,.6,.83,.4,.36,.2],[6,.93,.56,.39,.34,.75],[3,1.14,.2,.38,.31,1.2]] :
      [[5,.36,.76,.62,.46,.1],[4,.88,.46,.58,.45,.75]];
    for(const [n,Y,polomer,w,vys,sklon] of patra) for(let i=0;i<n;i++) {
      const a=(i+.43*n)*6.283/n+.6*(nahoda()-.5), ca=Math.cos(a), sa=Math.sin(a), R=polomer*(.87+.24*nahoda()), S=sklon+.3*(nahoda()-.5);
      const y0=Y+.1*(nahoda()-.5), otoc=1.1*(nahoda()-.5), co=Math.cos(otoc), so=Math.sin(otoc), zrc=nahoda()<.5 ? -1 : 1, typ=(i+n)%2, tun=nahoda(), prvni=body.length/3;
      for(const q of [-1,1]) for(const s of [-1,1]) {
        const t=(s*co-q*so*.8)*w, o=(q*co+s*so*.8)*vys, ven=R-Math.sin(S)*o, y=Math.max(-.05,y0+Math.cos(S)*o);
        const x=ca*ven-sa*t, z=sa*ven+ca*t;
        bod(x,y,z,x,.3+1.25*Math.max(0,y-.25),z,barva[tun<.3 ? 2 : 1],(.54+.37*Math.min(1,y/1.15))*(.95+.1*tun),(typ+.5+zrc*s*.46)/2,.75+q*.23);
      }
      plocha(prvni,prvni+1,prvni+2,prvni+3);
    }
  } else if(krovi) {
    // Mnoho nízkých, překrývajících se keřů musí být levnějších než
    // jeden rozvětvený strom. Obvod keře tvoří nakloněné trsy.
    for(let i=0;i<(detail?7:3);i++) {
      const a=i*2.39,t=nahoda(),k=.33+t*.35;
      trs(k*Math.sin(a),.78+.42*t,k*Math.cos(a),r*(.38+.55*t),
        .49+.41*nahoda(),a,.29,barva[i%3],.58+.21*t,i%2);
    }
  } else if (druh === 'baobab') {
    // Krátké silné větve a řídké ploché trsy, mezi nimi je vidět obloha.
    for (let i = 0; i < (detail ? 7 : 4); i++) {
      const a = i*2.4, d = r*(.55+.4*nahoda()), dx = Math.cos(a)*d, dz = Math.sin(a)*d;
      const y = v+h*(.3+.75*nahoda()), w = r*(detail ? .4 : .6);
      if (detail || i<2) vetev(dx*.15,v-.9,dz*.15,dx*.86,y-.12,dz*.86,.38,.09,detail ? 4 : 3);
      trs(dx,y,dz,w,h*.42,a+1.57,w*.74,barva[i%3],.92,i%2);
      if (detail) trs(dx*.95,y+.24,dz*.95,w*.86,h*.33,a+.5,-w*.66,barva[(i+1)%3],1.04,(i+1)%2);
    }
  } else if (palma) {
    // Listy vyrůstají ve spirále: spodní visí podél kmene, horní stojí vzhůru. Kmen
    // vějířové palmy končí kulatou korunou z krátkých řapíků.
    const foto=druhyTyp===15;
    const dilu = detail ? foto?7:5 : foto?3:2;
    for (let i = 0; i < (detail ? foto?22:16 : foto?12:8); i++) {
      const a = i*2.4, dx = Math.cos(a), dz = Math.sin(a);
      const u = (i%7)/6, tuhost = datle ? .55 : 1, mira = vejir ? .62 : 1;
      const delka = r*mira*(.5+.54*Math.sin(.28+u*2.89)+nahoda()*.14);
      const zdvih = mira*((datle?8.4:7.3)*u-3.68+nahoda()*.72), oblouk = mira*tuhost*(5.4+2.25*u);
      const sirka = vejir ? detail?.95:1.3 : foto ? detail?.46:.96 : detail?.62:1.1;
      // Nejstarší listy usychají a visí hnědé, než opadnou.
      const ton = u<.1 ? suchyList : barva[Math.floor(u*2.8)];
      trsy.push({a,u,delka,zdvih,oblouk});
      for (let j = 0; j <= dilu; j++) {
        const t = j/dilu, y = v+t*zdvih+oblouk*t*(1-t);
        for (const s of [-1,1]) {
          const bok=s*sirka+.37*Math.sin(a*5)*t*t;
          bod(x+dx*delka*t+dz*bok,y+s*sirka*.47*Math.sin(t*4+a),dz*delka*t-dx*bok,
            dx*t,1-t*.58,dz*t,ton,(foto?.5:.62) + t*.46,.25+s*.246,.006+t*.49);
        }
        const k = body.length/3;
        if (j) plocha(k-4,k-3,k-2,k-1);
      }
      if(foto && detail){
        // Jednotlivé úkrojky se podél hlavní osy ohýbají vlastní vahou.
        for(let l=1;l<15;l++)for(const s of [-1,1]){
          const t=(l+.19*s)/16,y=v+t*zdvih+oblouk*t*(1-t);
          const bok=.37*Math.sin(a*5)*t*t;
          const X=x+dx*delka*t+dz*bok,Z=dz*delka*t-dx*bok;
          const w=(.52+.22*Math.sin(l*2.2+s))*Math.sin(Math.PI*t)**.52;
          vyhon(X,y,Z,X+w*(dz*s+.45*dx),y-w*(.62+.53*t),Z+w*(.45*dz-dx*s),.104,
            ton,.79+.41*t);
        }
      }
    }
  } else if (sad && detail) {
    // Po řezu roste několik kosterních větví do stran. Koruna začíná
    // níž a zůstává uprostřed otevřená, i zespoda jsou vidět rozsochy.
    for(let i=0;i<5;i++) {
      const a=i*2.4, dx=Math.cos(a), dz=Math.sin(a);
      const vyska=1.28+.18*i, ohyb=2.25+.47*nahoda();
      const lom=.69+.35*nahoda();
      vetev(x*.66,vyska,0,dx*lom,ohyb,dz*lom,.087,.054,4);
      for(const s of [-1,1]){
        const u=a+s*.38,d=r*(s>0?.71:.37),b=Math.cos(u)*d,c=Math.sin(u)*d;
        const y=ohyb+.65+.61*nahoda()+(s<0?.45:0);
        vetev(dx*lom,ohyb,dz*lom,b,y,c,.048,.019,3);
        const ton=barva[(i+(s>0?0:1))%3];
        trs(b,y,c,1.51,1.13,u+.74,.74,ton,1.04,i%2);
        trs(b,y+.18,c,1.32,.81,u+2.03,-1.12,ton,.96,1-i%2);
      }
    }
  } else if (jehlici) {
    for (let i = 0; i < (detail ? 5 : 3); i++) {
      trs(x*.55,v,0, r*1.24,h,i*1.89,.04*i,barva[i%3],1.04,2);
    }
    if (detail) for (let i = 0; i < 17; i++) {
      const t = i/17, a = i*2.4, w = r*(1-t*.7);
      trs(w*Math.cos(a)*.56,v+h*(1.46*t-.58),w*Math.sin(a)*.56,
        w*.73,h*.18,a+1.57,w*.61,barva[i%3],.93+t*.4,i%2);
    }
  } else {
    const rozlozita = druh === 'akacie' || druh === 'borovice';
    const y = v+h*.33;
    if (detail) {
      // Nepravidelná koruna sestává ze spodních větví a stoupajícího středu.
      for (let i = 0; i < (sLianami?7:9); i++) {
        const a = i*2.4, t = i/(sLianami?7:9), vzdalenost = r*(.62 + nahoda()*.16 - t*t*.55);
        const dx = Math.cos(a)*vzdalenost, dz = Math.sin(a)*vzdalenost;
        const dy = y + h*((t-.5)*(rozlozita ? .62 : 1.25) + nahoda()*.22);
        // Vysoké tropické koruny mají drobnější převisy, zejména
        // ve spodním patře. Jediná větev nezabere celou šířku stromu.
        const w = r*(.48+nahoda()*.21)*(druh==='prales' ? .61+t*.29 : 1);
        if (i<7) {
          const t = druh==='prales' ? .59+.034*i : alej ? .58+.041*i : .43+.044*i;
          const k = t < .46 ? t/.46*.62 : .62+(t-.46)*.38/.54;
          if (rozlozita && i<5 || !sLianami && !rozlozita && i<2) {
            const bx = dx*.55+.42*Math.sin(a), bz = dz*.51-.31*Math.cos(a), by = v*t+(dy-v*t)*.46;
            vetev(x*k,v*t,0,bx,by,bz,sirka*.51,sirka*.28,3);
            vetev(bx,by,bz,dx,dy,dz,sirka*.28,sirka*.074,3);
          } else vetev(x*k,v*t,0,dx,dy,dz,sirka*.45,sirka*.08,3);
          if(ridke) {
            // Při pohledu skrz jarní korunu je vidět i jemné větvení.
            for(let s=-1;s<=1;s++){
              const b=a+s*.92;
              const bx=dx+.74*Math.cos(b),bz=dz+.74*Math.sin(b);
              const by=dy+.97+.51*Math.sin(a*3+b);
              vetev(dx,dy,dz,bx,by,bz,.045,.024,3);
              for(const u of [-.64,.64]){
                const d=.39+.46*Math.cos(b+u)**2;
                const X=bx+d*Math.cos(b+u),Y=by+.53+d*.61,Z=bz+d*Math.sin(b+u);
                vetev(bx,by,bz,X,Y,Z,.024,.013,3);
                for(const m of [-1,0,1]){
                  const f=b+u+.87*m,q=.34+.17*Math.sin(7*f);
                  vyhon(X,Y,Z,X+Math.cos(f)*q,Y+.57+.31*Math.cos(f*5),Z+Math.sin(f)*q,
                    .028,kura,1.21);
                }
              }
            }
          }
        }
        const c = barva[Math.floor(t*2.99)];
        for (let j = 0; j < 3; j++) {
          const sklon = j===2 ? .97*w : j===1 ? -.34*w : .19*w;
          const trop=druh==='prales';
          const u=a+j*1.73, rozptyl=trop ? w*.29 : 0;
          // Spodní listy na rozsoše tlumí průhled holými větvemi.
          const spodni=j===2 && !rozlozita && i<6;
          const bliz=spodni?.69:1, dole=spodni?dy-h*(.27+.11*t):dy;
          trs(dx*bliz+rozptyl*Math.cos(u),dole,dz*bliz+rozptyl*Math.sin(u),w,
            h*(spodni?.39:j===2?.14:trop?.48+.2*t:.66),u,sklon,c,(spodni?.61:.84)+.34*t,(i+j)%2);
          if(trop && j===1 && !sLianami){
            trs(dx*1.14,dy-.29*h,dz*1.14,w*.49,h*.17,u+.71,.34*w,c,.92+.31*t,i%2);
          }
        }
      }
    } else {
      for (let i = 0; i < 3; i++) {
        trs(x,y,0,r*1.25,h*1.25,i*2.17,(i-1)*r*.34,barva[1],1.04,i%2);
      }
      trs(x,y+.28*h,0,r*1.3,h*.1,.14,r*1.26,barva[2],.97,1);
    }
  }
  if(sLianami) {
    // Liána je pevně spojena s korunou ve stejném modelu v obou LOD.
    // Nezmenšuje se s rostlinami u nohou ani při změně polohy kamery.
    const odstin=new T.Color(0x596339);
    for(let j=0;j<2;j++) {
      const n=detail?6:3, smer=.41+2.55*j;
      const ax=Math.cos(smer),az=Math.sin(smer),l=j?2.36:1.75;
      const krivka=t=>[ax*(l+.31*Math.sin(t*7))+.22*Math.sin(t*9+j),
        v+.36-t*(j?6.8:9.6),az*l+.15*Math.sin(t*13+j)];
      const prvni=body.length/3, [bx,by,bz]=krivka(0);
      for(const s of [-1,1]) {
        bod(x,v+s*.124,0,az,s*.41,-ax,kura,.84,.562,.46);
        bod(bx,by+s*.067,bz,az,s*.41,-ax,kura,.84,.562,.46);
      }
      plocha(prvni,prvni+1,prvni+2,prvni+3);
      for(let str=0;str<(detail?2:1);str++) {
        const prvni=body.length/3;
        for(let i=0;i<=n;i++) {
          const t=i/n,[x,y,z]=krivka(t);
          for(const s of [-1,1]) {
            const r=s*(.057-.027*t);
            bod(x+(str?az:ax)*r,y,z+(str?-ax:az)*r,ax*s,.45,az*s,odstin,.74+.24*s,.551+.015*s,.461);
          }
          if(i)plocha(prvni+2*i-2,prvni+2*i-1,prvni+2*i,prvni+2*i+1);
        }
      }
      if(detail)for(let k=1;k<6;k+=2) {
        const [x,y,z]=krivka(k/6);
        trs(x,y,z,.22,.33,k,.24,barva[(j+k)%3],.91,k%2);
      }
    }
  }
  if (detail && !sLianami && !krovi && !sad && !palma && !['akacie','borovice','baobab'].includes(druh)) {
    // Kořenové náběhy a drobné rozvětvení. Limit 190 trojúhelníků na instanci.
    for(let i=0;i<(jehlici?5:3);i++){
      const a=i*2.39,dx=Math.cos(a),dz=Math.sin(a);
      vetev(.03,.81,0,sirka*3.1*dx,-.16,sirka*3.1*dz,sirka*.63,sirka*.14,3);
    }
    if(jehlici)for(let i=0;i<11;i++){
      const a=i*2.39,t=i/11,delka=r*(1.09-.86*t),by=v-h*.54+t*h*.96;
      vetev(x*.58,by,0,delka*Math.cos(a),by-.25,delka*Math.sin(a),sirka*.38,sirka*.04,3);
    }
  }
  let vrch=0,okraj=0;
  if(krovi)for(let i=0;i<body.length;i+=3){vrch=Math.max(vrch,body[i+1]);okraj=Math.max(okraj,Math.hypot(body[i],body[i+2]));}
  const uprava=upravFotokorunu(druhyTyp,body,uv);
  const geo = new T.BufferGeometry();
  geo.userData.opada=['ovocny','listnac','briza','ker'].includes(druh);
  geo.userData.nasazeni=nasazeni[druhyTyp-10]||0;
  // Podle těchto údajů postaví koruny-zblizka.js strom z větviček na stejném místě.
  if(detail && !(krovi && oblast.kapradi))Object.assign(geo.userData,{trsy,tvar:{v:krovi?vrch:v,r:krovi?okraj:r,h,x,barvy:barva,kura,vejir,datle},uprava});
  for (const [jmeno, data, n] of [['position',body,3],['color',odstiny,3],['normal',normaly,3],['uv',uv,2]]) {
    geo.setAttribute(jmeno,new T.Float32BufferAttribute(data,n));
  }
  geo.setAttribute('opada',new T.Float32BufferAttribute(new Float32Array(body.length/3).fill(druhyTyp===20?-2:krovi?-1:Number(geo.userData.opada)),1));
  geo.setIndex(index);
  return geo;
}

// Měkký stín pod korunou nad povrchem je nezávislý na slunci. Krátká
// síť sleduje sklon svahu. Všechny stromy jednoho dílu sdílí jeden objekt.
// Keře v dálce mizí podle úrovně detailu. Záhon pod nimi se přitom změní v jejich
// zelený obrys, jinak by shora zbyly jen tmavé skvrny hlíny.
export function podStromy(data, noc={value:0}, dosah={value:dosahPatra(2)}, sezona={value:new T.Vector3()}, snih={value:new T.Vector4(0,0,99999,0)}) {
  const teren = povrch(data), mlha=mlhaStinu(T);
  const material = new T.ShaderMaterial({
    ...mlha, uniforms:{...mlha.uniforms,noc,dosah,sezona,snih,sucho:{value:['sucho','step'].includes(data.oblast?.pas)?1:0}}, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:`
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      varying vec2 misto;
      varying float daleko, bila;
      uniform float dosah;
      uniform vec4 snih;
      ${lezici('snih')}
      void main(){
        misto=uv;
        bila=max(snih.y,leziSneh(position.y));
        daleko=smoothstep(.64*dosah,dosah,distance(cameraPosition,(modelMatrix*vec4(position,1.)).xyz));
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      varying vec2 misto;
      varying float daleko, bila;
      uniform float noc, sucho;
      uniform vec3 sezona;
      void main(){
      #include <logdepthbuf_fragment>

        // Okrasný keř roste ze záhonu hlíny, ne z trávníku ani z dlažby.
        bool zahon=misto.x>4.;
        vec2 m=zahon ? misto-vec2(8.,0.) : misto;
        float r=dot(m,m);
        float stin=.3*exp(-4.3*r)+.4*exp(-96.*r);
        gl_FragColor=vec4(.045,.072,.052,stin);
        if(zahon) {
          float okraj=r+.16*sin(5.*atan(m.y,m.x)+3.)+.08*sin(11.*atan(m.y,m.x));
          vec3 hlina=mix(vec3(.2,.155,.11),vec3(.35,.28,.205),smoothstep(.1,.9,r));
          float trs=.5+.27*sin(m.x*9.+3.*sin(m.y*5.))+.23*sin(m.y*11.-2.*m.x);
          vec3 listi=mix(vec3(.13,.215,.075),vec3(.33,.45,.16),trs);
          listi=mix(listi,mix(vec3(.22,.23,.13),vec3(.43,.43,.26),trs),.7*sucho);
          listi=mix(listi,mix(vec3(.3,.17,.07),vec3(.55,.36,.12),trs),.8*sezona.y);
          listi=mix(listi,mix(vec3(.2,.17,.14),vec3(.36,.31,.26),trs),smoothstep(.2,.7,sezona.z));
          vec3 zeme=mix(mix(hlina,listi,daleko),vec3(.74,.78,.84),bila*(.62+.3*trs));
          gl_FragColor=vec4(zeme*(1.-.96*noc),.9*(1.-smoothstep(.62-.12*daleko,.95-.12*daleko,okraj)));
        }
        ${silaVMlze}
      }`
  });
  const polomer = data.oblast.stromy.map(d => d === 'palma' ? 2.85 : druhy[d][1]*1.12);
  polomer[3]=druhy.ovocny[1]*1.12;
  for(const [typ,d] of Object.entries(data.oblast.dalsiStromy||{}))
    polomer[typ]=+typ===20 || +typ===21 ? 1.5 : d==='palma' ? 2.85 : druhy[d][1]*1.12;
  return {
    pridej(skupina, les, fotoStromy) {
      if (!les.length) return;
      const body = [], uv = [], index = [];
      for (let i=0; i<les.length; i+=7) {
        if (les[i+5] === 2 || les[i+5] === 7) continue;
        const id=fotoStromy?.[i/7];
        const strom=id!=null && data.oblast.snimky.fotovegetace.objekty[id];
        const zahon=les[i+5]===20 || les[i+5]===21;
        const x = les[i], z = les[i+2], r = strom ? strom.polomer : polomer[les[i+5]]*les[i+3];
        const t=strom?.koruna3d;
        const natahni=t && (t.protazeni>1.015 || Math.hypot(t.posunX,t.posunZ)>.035);
        const c=natahni?Math.cos(t.uhel):1,s=natahni?Math.sin(t.uhel):0;
        const q=natahni?t.protazeni:1;
        const k = body.length/3;
        for (let b=-1; b<=1; b++) for (let a=-1; a<=1; a++) {
          const u=x+r*(c*a/q+s*b*q)+(natahni?t.posunX:0);
          const v=z+r*(c*b*q-s*a/q)+(natahni?t.posunZ:0);
          body.push(u,teren(u,v)+.055,v);
          uv.push(zahon ? a+8 : a,b);
        }
        for (const j of [0,1,3,4]) index.push(k+j,k+j+3,k+j+1,k+j+1,k+j+3,k+j+4);
      }
      if (!body.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(body,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(index);
      const m = new T.Mesh(geo,material);
      m.raycast = () => {};
      skupina.add(m);
    },
    zrus() { material.dispose(); },
  };
}

// Lehké, nepravidelné trsy se širšími listy u paty a světlejšími špičkami.
export function trava(oblast,vysoka=false) {
  const geo = new T.BufferGeometry(), body = [], odstiny = [], normaly = [], uv = [];
  const sucho = ['savana','sucho','step'].includes(oblast.pas);
  const od = new T.Color(sucho ? 0x796f26 : vysoka ? 0x507427 : 0x395b20);
  const vrch = new T.Color(sucho ? 0xffdb71 : vysoka ? 0xd7d66c : 0xb9cd59);
  const index = [];
  for (let i=0; i<(vysoka?4:3); i++) {
    const a=i*2.15, x=Math.cos(a), z=Math.sin(a);
    const k=body.length/3;
    for (const t of vysoka?[0,.56,1]:[0,1]) for (const s of [-1,1]) {
      const bok = vysoka?[.29,-.48,.67,-.17][i]+t*t*.16:[.11,-.29,.34][i]+t*.05;
      const delka=vysoka?[1.23,.99,.84,.83][i]*(.95+.13*t):[.58,.46,.39][i];
      const vyska=vysoka?-.135+t*(1.12+.19*Math.sin(i*1.59)+s*.103):-.052+t*(.46+i*.027);
      body.push(x*s*delka+z*bok,vyska,z*s*delka-x*bok);
      const sklon=vysoka?.21+.49*t:.6;
      normaly.push(z*sklon,Math.sqrt(1-sklon*sklon),-x*sklon);
      od.clone().lerp(vrch,t*.79).toArray(odstiny,odstiny.length);
      uv.push((516+t*77)/1024, (213-s*200)/1024);
    }
    index.push(k,k+1,k+2,k+2,k+1,k+3);
    if(vysoka)index.push(k+2,k+3,k+4,k+4,k+3,k+5);
  }
  geo.setIndex(index);
  geo.setAttribute('opada',new T.Float32BufferAttribute(new Float32Array(body.length/3).fill(-2),1));
  for (const [jmeno, data, n] of [['position',body,3],['color',odstiny,3],['normal',normaly,3],['uv',uv,2]]) {
    geo.setAttribute(jmeno,new T.Float32BufferAttribute(data,n));
  }
  return geo;
}
