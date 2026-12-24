import { karoserie, skutr, riksa, vozy } from './zivot-vozy.js?v=f868bafc';
import { autobus, dodavka } from './zivot-autobusy.js?v=f868bafc';
import { priroda, pohybPrirody } from './zivot-priroda.js?v=f868bafc';
import { clovek, lide, pohybLidi } from './zivot-lide.js?v=f868bafc';
// Jedna geometrie pro každý druh postavy, zvířete nebo vozu. Dopředu míří −Z.
// Všechny instance sdílejí geometrii i materiál. Každý vrchol zná kloub, kolem
// kterého se otáčí. Rozdílné fáze kroků a zbarvení počítá grafická karta.
const tmava = 0x182333, bila = 0xfff9e3, kov = 0x92acbc, sklo = 0x23556e;
const zlata = 0xffb71e;
const plet = -1, lak = -2, pruhy = -3, svetlo = -4;

export function stavebnice(T,zdalky=false) {
  const pozice = [], barvy = [], klouby = [], povrchy = [], index = [];
  const c = new T.Color(), bod = new T.Vector3(), q = new T.Quaternion(), osa = new T.Vector3(0, 1, 0);
  const koule = new T.SphereGeometry(1, zdalky?6:8, zdalky?3:5), bedna = new T.BoxGeometry(2, 2, 2);
  const kabina = bedna.clone();
  const roh = kabina.attributes.position;
  for (let i = 0; i < roh.count; i++) {
    if (roh.getY(i) > 0) roh.setZ(i, roh.getZ(i) < 0 ? -.67 : .87);
  }
  const valec = new T.CylinderGeometry(1, 1, 1, zdalky?5:10), kuzel = new T.CylinderGeometry(.13, 1, 1, 6);
  let kost = [0, 0, 0, 0];
  function kloub(id = 0, x = 0, y = 0, z = 0) { kost = [x, y, z, id]; }
  function dil(geo, rgb, x, y, z, w, h, d) {
    c.setHex(rgb < 0 ? 0xffffff : rgb);
    const p = geo.attributes.position, k = pozice.length / 3;
    for (let i = 0; i < p.count; i++) {
      bod.fromBufferAttribute(p, i);
      bod.set(bod.x * w, bod.y * h, bod.z * d).applyQuaternion(q);
      pozice.push(x + bod.x, y + bod.y, z + bod.z);
      c.toArray(barvy, barvy.length);
      klouby.push(...kost);
      povrchy.push(Math.max(0, -rgb));
    }
    for (const i of geo.index.array) index.push(k + i);
  }
  function prvek(geo) {
    return (rgb, x, y, z, w, h, d, sklon = 0, otoceni = 0) => {
      q.setFromEuler(new T.Euler(sklon, 0, otoceni));
      dil(geo, rgb, x, y, z, w, h, d);
    };
  }
  function tyc(rgb, a, b, r, spicka = false) {
    bod.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const delka = bod.length();
    q.setFromUnitVectors(osa, bod.normalize());
    dil(spicka ? kuzel : valec, rgb, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, delka, r);
  }
  // Eliptické vodorovné průřezy odspodu nahoru. Sousední kroužky
  // sdílejí vrcholy, takže stínování rukávu nemá vodorovné švy.
  function profil(rgb,patra,n=8) {
    const prvni=pozice.length/3;
    c.setHex(rgb<0 ? 0xffffff : rgb);
    for(let i=0;i<patra.length;i++) {
      const [y,rx,rz,x=0,z=0]=patra[i];
      for(let j=0;j<n;j++) {
        const a=2*Math.PI*j/n, k=prvni+n*i+j, dalsi=prvni+n*i+(j+1)%n;
        pozice.push(x+rx*Math.sin(a),y,z+rz*Math.cos(a));
        c.toArray(barvy,barvy.length);
        klouby.push(...kost);
        povrchy.push(Math.max(0,-rgb));
        if(i) index.push(k-n,dalsi-n,k,dalsi-n,dalsi,k);
      }
    }
    const posledni=pozice.length/3-n;
    for(let i=1;i<n-1;i++) {
      index.push(prvni,prvni+i+1,prvni+i,posledni,posledni+i,posledni+i+1);
    }
  }
  // Každé pole deštníku má vlastní plochu, spodní stranu a oblouk
  // mezi paprsky. Vrcholy ve středu i na lemu následují úchop levé ruky.
  function destnik() {
    kloub(21,-.222,1.116,-.367);
    tyc(tmava,[-.222,1.014,-.379],[-.222,1.19,-.359],.019);
    tyc(kov,[-.222,1.15,-.364],[-.119,2.214,-.18],.008);
    if(zdalky) {
      profil(-18,[[1.89,.59,.59,-.119,-.18],[2.114,.346,.346,-.119,-.18],[2.179,.036,.036,-.119,-.18]],8);
      return;
    }
    const vrchol=(i,j,spodek)=>{
      const r=j/4, u=i*Math.PI/8, hrana=i%2;
      pozice.push(-.119+Math.cos(u)*r*.59,
        2.179-.299*r*r+.065*hrana*r**4-spodek*.009,-.18+Math.sin(u)*r*.59);
      const jas=spodek ? .32 : .92+.08*hrana;
      barvy.push(jas,jas,jas);
      klouby.push(...kost);
      povrchy.push(18);
    };
    for(let i=0;i<16;i++) for(let j=0;j<4;j++) for(let dolni=0;dolni<2;dolni++) {
      const k=pozice.length/3;
      vrchol(i,j,dolni); vrchol(i,j+1,dolni); vrchol(i+1,j+1,dolni); vrchol(i+1,j,dolni);
      if(dolni) { index.push(k,k+1,k+2); if(j) index.push(k,k+2,k+3); }
      else { index.push(k,k+2,k+1); if(j) index.push(k,k+3,k+2); }
    }
  }
  // Zkosené hrany kapoty a střechy. Každá stěna má vlastní normálu.
  function plech(rgb,x,y,z,w,h,d) {
    const rohy = [[-1,-.925],[-.85,-1],[.85,-1],[1,-.925],[1,.925],[.85,1],[-.85,1],[-1,.925]];
    const patra = [[.944,-1],[1,-.68],[1,.63],[.918,1]];
    function vrchol(i,j) {
      const [u,v] = rohy[i%8], [k,b] = patra[j];
      pozice.push(x+w*k*u,y+b*h,z+d*(1-(1-k)*.54)*v);
      c.setHex(rgb<0 ? 0xffffff : rgb).toArray(barvy,barvy.length);
      klouby.push(...kost);
      povrchy.push(Math.max(0,-rgb));
    }
    for (let j=0;j<3;j++) for(let i=0;i<8;i++) {
      const k = pozice.length/3;
      vrchol(i,j); vrchol(i,j+1); vrchol(i+1,j+1); vrchol(i+1,j);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    const k=pozice.length/3;
    for (let i=0;i<8;i++) vrchol(i,3);
    for (let i=1;i<7;i++) index.push(k,k+i+1,k+i);
  }
  function obruc(rgb, z, r) {
    const kolo = new T.TorusGeometry(1, .063, 5, 24).rotateY(Math.PI/2);
    prvek(kolo)(rgb,0,.34,z,r,r,r);
    kolo.dispose();
  }
  function list(lic,rub,body) {
    const [a,b,d]=body;
    const nahoru=(b[2]-a[2])*(d[0]-a[0])>(b[0]-a[0])*(d[2]-a[2]);
    for(let i=0;i<2;i++) {
      const k=pozice.length/3;
      c.setHex(i ? rub : lic);
      for(const bod of body) {
        pozice.push(...bod);
        c.toArray(barvy,barvy.length);
        klouby.push(...kost);
        povrchy.push(0);
      }
      for(let j=2;j<body.length;j++) {
        if(nahoru!==!!i) index.push(k,k+j-1,k+j);
        else index.push(k,k+j,k+j-1);
      }
    }
  }
  // Pravidelná síť z průřezů. Křivky sousedních řad mají společné
  // normály, což vyhlazuje přechod mezi blatníkem a bokem karoserie.
  function pas(rgb,rady,rub=false) {
    const n=rady[0].length;
    c.setHex(rgb<0 ? 0xffffff : rgb);
    for(let i=0;i<rady.length;i++) for(let j=0;j<n;j++) {
      const k=pozice.length/3;
      pozice.push(...rady[i][j]);
      c.toArray(barvy,barvy.length);
      klouby.push(...kost);
      povrchy.push(Math.max(0,-rgb));
      if(!i || !j) continue;
      if(rub) index.push(k-1-n,k-1,k-n,k-1,k,k-n);
      else index.push(k-1-n,k-n,k-1,k-1,k-n,k);
    }
  }
  function spoj() {
    const g = new T.BufferGeometry();
    g.setIndex(index);
    for (const [jmeno, data, n] of [['position', pozice, 3], ['color', barvy, 3], ['kloub', klouby, 4], ['povrchZ', povrchy, 1]]) {
      g.setAttribute(jmeno, new T.Float32BufferAttribute(data, n));
    }
    g.computeVertexNormals();
    for (const geo of [koule, bedna, kabina, valec, kuzel]) geo.dispose();
    return g;
  }
  return { zdalky, pas, list, destnik, profil, plech, oval: prvek(koule), box: prvek(bedna), okna: prvek(kabina), kloub, tyc, obruc, spoj };
}

// Rozvor 1,07 m. Šlapky, nohy i výplet se animují podle ujeté vzdálenosti.
function cyklista({ box, oval, tyc, kloub, obruc }) {
  for (const z of [-.535,.535]) {
    kloub(z<0 ? 19 : 6,0,.34,z);
    obruc(tmava,z,.32);
    obruc(kov,z,.291);
    for (let i=0; i<8; i++) {
      const y = .3*Math.sin(i*Math.PI/8), dz = .3*Math.cos(i*Math.PI/8);
      tyc(kov,[0,.34-y,z-dz],[0,.34+y,z+dz],.004);
    }
    tyc(tmava,[-.06,.34,z],[.06,.34,z],.029);
    box(0xe4a92e,0,.55,z,.021,.045,.009);
  }
  kloub();
  tyc(kov,[-.126,.346,.03],[.126,.346,.03],.031);
  const sedlo = [0,.9,.16], stred = [0,.346,.03], hlava = [0,.805,-.409];
  for (const [a,b] of [[sedlo,stred],[stred,hlava],[sedlo,hlava],[stred,[0,.34,.535]],[sedlo,[0,.34,.535]]]) {
    tyc(0xd95d2c,a,b,.027);
  }
  tyc(kov,[0,.34,-.535],[0,1.04,-.37],.023);
  tyc(tmava,[-.29,1.04,-.37],[.29,1.04,-.37],.018);
  tyc(tmava,[.069,.34,.525],[.069,.414,.03],.009);
  tyc(tmava,[.069,.313,.525],[.069,.277,.03],.009);
  tyc(kov,[.063,.346,.03],[.075,.346,.03],.075);
  box(svetlo,0,.948,-.446,.042,.024,.044);
  box(0xd52f21,0,.805,.181,.036,.026,.034);
  oval(kov,-.153,1.075,-.37,.036,.029,.036);
  tyc(bila,[0,.603,.058],[0,.463,.005],.04);
  tyc(0xb72d46,[0,.603,.058],[0,.632,.07],.026);
  box(tmava,0,.928,.156,.095,.037,.106);
  oval(0x273650,0,.986,.166,.15,.123,.14);
  oval(lak,0,1.216,-.013,.191,.312,.128,-.69);
  oval(plet,0,1.498,-.235,.123,.149,.124);
  oval(tmava,0,1.53,-.242,.13,.111,.142);
  oval(bila,0,1.581,-.241,.143,.088,.181,.12);
  box(sklo,0,1.507,-.345,.119,.036,.034);
  for(const s of [-1,0,1]) oval(tmava,.056*s,1.666-.009*Math.abs(s),-.25,.017,.007,.084,-.057);
  oval(plet,0,1.463,-.354,.018,.02,.026);
  oval(0x2b4051,0,1.327,.071,.142,.197,.082,-.69);
  box(0xade0bd,0,1.369,.137,.103,.015,.013,-.69);
  for (const s of [-1,1]) {
    const x = .113*s;
    kloub();
    tyc(lak,[s*.14,1.354,-.116],[s*.222,1.156,-.162],.067);
    tyc(plet,[s*.222,1.156,-.162],[s*.236,1.045,-.367],.048);
    oval(tmava,.236*s,1.049,-.369,.044,.042,.059);
    oval(plet,.113*s,1.488,-.221,.017,.031,.023);
    tyc(tmava,[.123*s,1.55,-.181],[.077*s,1.39,-.285],.01);
    tyc(0xe9eb80,[.145*s,1.387,-.102],[.12*s,1.269,.162],.016);
    // Místní souřadnice nohou od kyčle a kolena. Polohu kloubů dopočítá shader.
    for (const i of [10,11]) {
      kloub(s*i,x,0,0);
      tyc(i===10 ? 0x273650 : plet,[x,0,0],[x,-.43,0],i===10 ? .071 : .053);
    }
    kloub(s*13,x,0,0);
    tyc(kov,[x,0,0],[x,-.159,0],.014);
    kloub(s*12,x,0,0);
    oval(bila,x,0,-.04,.061,.052,.129);
    box(tmava,x,-.055,0,.051,.014,.049);
  }
}

function savec({ oval, tyc, kloub }, hroch) {
  const kuze = hroch ? 0x8e6e74 : pruhy, nozka = hroch ? .515 : .939;
  oval(kuze, 0, hroch ? .91 : 1.18, .078, hroch ? .674 : .363, hroch ? .68 : .394, hroch ? 1.225 : .872);
  for (const s of [-1, 1]) for (const p of [-1, 1]) {
    const x = s * (hroch ? .343 : .178), z = p * (hroch ? .72 : .484) + .079;
    kloub(s * p, x, nozka + .22, z);
    oval(kuze, x, nozka, z, hroch ? .243 : .165, .365, hroch ? .251 : .194);
    tyc(kuze, [x, nozka, z], [x, .104, z - .016], hroch ? .187 : .069);
    oval(tmava, x, .087, z - .039, hroch ? .219 : .093, .089, hroch ? .213 : .118);
  }
  kloub(8, 0, 1.22, hroch ? 1.21 : .884);
  tyc(tmava, [0, 1.23, hroch ? 1.23 : .889], [0, .74, hroch ? 1.41 : 1.009], .031);
  oval(tmava, 0, .741, hroch ? 1.41 : 1.013, .059, .177, .054);
  if (hroch) {
    kloub(3, 0, .966, -.754);
    oval(kuze, 0, 1.053, -1.039, .537, .522, .482);
    oval(0xb88782, 0, .987, -1.472, .526, .302, .383);
    oval(0x6a484b, 0, .708, -1.417, .456, .139, .329);
    for (const s of [-1, 1]) {
      oval(kuze, s * .314, 1.409, -1.251, .145, .145, .136);
      oval(tmava, s * .358, 1.443, -1.354, .05, .051, .043);
      oval(kuze, s * .411, 1.486, -.885, .085, .141, .072, -.2, -s * .51);
      oval(0x583f4a, s * .247, 1.207, -1.632, .081, .04, .063);
      tyc(bila, [s * .359, .681, -1.602], [s * .351, .863, -1.72], .059, true);
    }
  } else {
    kloub(7, 0, 1.244, -.544);
    oval(pruhy, 0, 1.507, -.693, .212, .578, .269, -.485);
    oval(tmava, 0, 1.693, -.502, .082, .507, .118, -.58);
    oval(pruhy, 0, 1.849, -1.073, .193, .19, .38, -.62);
    oval(tmava, 0, 1.678, -1.329, .15, .137, .151);
    for (const s of [-1, 1]) {
      oval(pruhy, s * .104, 2.101, -.916, .058, .141, .073, .13, -s * .395);
      oval(tmava, s * .168, 1.858, -1.109, .032, .036, .037);
    }
  }
}

function ptak({ oval, tyc, kloub }, volavka) {
  const y = volavka ? .383 : .213;
  for (const s of [-1, 1]) {
    const x = s * .056;
    kloub(s, x, y, 0);
    tyc(volavka ? tmava : zlata, [x, y, 0], [x, .019, -.019], .012);
    tyc(zlata, [x, .016, .005], [x, .016, -.087], .015);
    kloub();
    oval(volavka ? bila : tmava, .093 * s, y + .048, .052, .044, .079, .235, -.155);
  }
  oval(bila, 0, y, 0, .118, .118, .235);
  kloub(9, 0, y, -.122);
  const krk = volavka ? .296 : .128;
  tyc(bila, [0, y, -.117], [0, y + krk, -.172], volavka ? .043 : .066);
  oval(bila, 0, y + krk, -.193, .068, .075, .1);
  tyc(volavka ? tmava : zlata, [0, y + krk, -.237], [0, y + krk - .025, volavka ? -.483 : -.384], .034, true);
  for (const s of [-1, 1]) oval(tmava, s * .062, y + krk + .01, -.215, .013, .013, .013);
}

const animace = `
attribute vec4 kloub;
attribute vec4 provozZ;
attribute vec3 zivot;
attribute float povrchZ;
uniform float zCas;
// Obě části nohy mají stejnou délku, koleno leží na ose spojnice kyčel–pedál.
vec2 pedaly(float i, float s) {
  vec2 h=vec2(.986,.166);
  float a=zivot.x*.43;
  vec2 p=vec2(.397,.03)+s*.159*vec2(cos(a),-sin(a));
  if(i<13. && s<0.) p=mix(p,vec2(.126,.157),provozZ.z);
  vec2 d=p-h;
  vec2 k=(p+h)*.5+normalize(vec2(-d.y,d.x))*sqrt(max(0.,.43*.43-.25*dot(d,d)));
  return i==10.?h:i==11.?k:i==12.?p:vec2(.346,.03);
}
mat3 pohybZ(){
  float i=abs(kloub.w), s=sign(kloub.w), cas=zCas+zivot.z*20.;
  float a=0., b=0.;
  float krok=sin(zivot.x)*zivot.y;
  if(i==1.) a=s*krok*.42;
  if(i==4.) a=s*krok*.42-.51*pow(max(0.,cos(zivot.x)*s),2.)*zivot.y;
  if(i==2.) a=-s*krok*.38;
  if(i==3.) b=.27*sin(cas*.92);
  if(i==5.) a=.82*smoothstep(-.2,.62,sin(cas*.91));
  if(i==6. || i==19.) a=-zivot.x;
  if(i==19.) b=provozZ.x;
  if(i==14.) a=.16+smoothstep(-.4,.4,sin(cas*.84))*(1.59+.42*sin(cas*4.2));
  if(i==10.||i==11.){
    vec2 d=pedaly(i+1.,s)-pedaly(i,s);
    a=atan(-d.y,-d.x);
  }
  if(i==13.) a=-zivot.x*.43+(s>0.?3.14159265:0.);
  if(i==7.) a=-1.52*smoothstep(-.46,.75,sin(cas*.83));
  if(i==8.) b=.78*sin(cas*3.);
  if(i==9.) a=-1.2*pow(max(0.,sin(cas*3.)),5.);
  float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  return mat3(cb,0.,-sb, sb*sa,ca,cb*sa, sb*ca,-sa,cb*ca);
}`;

// Při pohledu přes rameno by kolemjdoucí u kamery zakryl půl obrazu.
// Z vlastních očí naopak člověka na dosah ruky vidět chceme.
export const zaZady = { value: 0 };

function uprav(shader, cas, jeClovek, zPrirody) {
  shader.uniforms.zCas = cas;
  const vlasy=jeClovek ? `
    if(povrchZ==8. && postojZ.z>.5)
      lokalni.xz*=1.-.26*smoothstep(1.642,1.687,lokalni.y);` : '';
  const uprava=jeClovek ? 'transformed=clovekZ(transformed);' : zPrirody ? 'transformed=telo(transformed);' :
    `if(abs(kloub.w)>=10. && abs(kloub.w)<14.) transformed.yz+=pedaly(abs(kloub.w),sign(kloub.w));
     if(abs(kloub.w)==20.) {
       transformed.z+=sign(kloub.w)*provozZ.z*.481;
       transformed.x+=sign(position.x)*provozZ.z*.054;
     }
     if(kloub.w==27. && fract(zivot.z*23.4)>.294) transformed=vec3(0.,.71,.51);`;
  shader.vertexShader = (jeClovek ? pohybLidi : zPrirody ? pohybPrirody : animace) + '\n' + shader.vertexShader
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal=pohybZ()*objectNormal;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 lokalni=position;
      ${vlasy}
      if((povrchZ==11. || povrchZ==12.) && fract(.217*(zCas+zivot.z*13.7))<.024) lokalni.y=mix(lokalni.y,1.619,.9);
      transformed=kloub.xyz+pohybZ()*(lokalni-kloub.xyz);
      ${uprava}`);
}

// Okno funguje jako řez kabinou. Podle polohy oka a lokálního paprsku
// vykreslíme stín opěrky, hlavu a ramena. Stovky dalších průhledných
// ploch a sedících postav by na telefonu prodražily každý průjezd.
export const parametrySkla=`
varying vec3 zOko;
varying vec2 zAuto;
uniform vec4 zSedadlo;
`;
export const sedadla=parametrySkla+`
float elipsoid(vec3 p, vec3 smer, vec3 delitel) {
  p*=delitel;
  smer*=delitel;
  p+=smer*max(0.,-dot(p,smer)/dot(smer,smer));
  return 1.-smoothstep(.73,1.12,dot(p,p));
}
vec3 pruhled(vec3 sklo) {
  if(zSedadlo.x==0. || dot(zOko,zOko)>55.*55.) return sklo;
  vec3 smer=normalize(zPoloha-zOko);
  float sedici=0., stin=0., tvar=0.;
  bool linka=zSedadlo.w>1.5;
  for(int j=0;j<2;j++) {
    vec3 misto=zSedadlo.xyz;
    if(j==1) misto.x=-misto.x;
    // V autobusu a minibusu testujeme nejbližší řadu vůči průsečíku
    // s rovinou sedadel. Při pohledu z boku se hlavy míjejí s rámy.
    float rada=0.;
    if(zSedadlo.w>.5) {
      float delka=(misto.x-zPoloha.x)/max(.17,abs(smer.x))*sign(smer.x);
      float roztec=linka?1.013:.98;
      rada=clamp(floor(.5+(zPoloha.z+clamp(delka,0.,1.4)*smer.z-misto.z)/roztec),0.,linka?6.:2.);
      misto.z+=rada*roztec;
      if(linka && j==1 && rada==0.) continue;
    }
    float r=fract(zAuto.y*87.231+rada*.791+float(j)*.43);
    vec3 q=zPoloha-misto;
    stin=max(stin,elipsoid(q+vec3(0.,.356,-.17),smer,vec3(4.71,2.77,10.)));
    stin=max(stin,elipsoid(q+vec3(0.,.07,-.172),smer,vec3(8.7,9.,12.)));
    if(zSedadlo.w<0. || ((j==1 || rada>0.) && r>(linka?.72:.41))) continue;
    q.y+=.063*(r-.5);
    float hlava=elipsoid(q,smer,vec3(9.1,7.4,8.4));
    float ramena=elipsoid(q+vec3(0.,.42,0.),smer,vec3(4.52,3.15,6.6));
    sedici=max(sedici,max(hlava,ramena));
    tvar=max(tvar,hlava*elipsoid(q+vec3(.008,.045,.054),smer,vec3(10.,10.4,11.)));
  }
  vec3 pozadi=mix(sklo,vec3(.011,.022,.036),stin*.57);
  vec3 silueta=mix(vec3(.009,.014,.019),vec3(.091,.059,.046),tvar);
  return mix(pozadi,silueta+sklo*.075,sedici*.89);
}`;

// Barva laku podle znaku vozu, vyblednutí a prach podle stáří. Totéž auto má
// stejný odstín v kreslené i převedené podobě a také po převzetí hráčem.
export const lakVozu=`if(povrchZ==5.) {
          float f=fract(zivot.z*17.);
          vColor.rgb=f<.21 ? vec3(.89,.895,.876) : f<.35 ? vec3(.421,.456,.484) :
            f<.49 ? vec3(.034,.042,.053) : f<.585 ? vec3(.154,.166,.183) :
            f<.646 ? vec3(.149,.198,.213) : f<.706 ? vec3(.368,.271,.187) :
            f<.75 ? vec3(.096,.174,.159) : f<.83 ? vec3(.584,.044,.032) :
            f<.87 ? vec3(.206,.017,.024) : f<.929 ? vec3(.017,.095,.229) :
            f<.964 ? vec3(.098,.301,.469) : vec3(.751,.365,.061);
          vColor.rgb*=.855+.27*fract(zivot.z*97.);
          // Pomalé blednutí laku a více prachu u prahů.
          float vek=smoothstep(4.,28.,zivot.y);
          vColor.rgb=mix(vColor.rgb,vec3(.39,.376,.353),vek*.126);
          vColor.rgb=mix(vColor.rgb,vec3(.154,.122,.083),(.07+.22*vek)*(1.-smoothstep(.21,.56,position.y)));
        }`;

// Stejná animace ve stínovém průchodu, aby nohy ani kopyta neodskakovala od stínů.
export function modelZivota(T, typ, pocet, cas, noc, vlevo = false, typVozu='sedan', paleta=.5, stat, zdalky=false) {
  const m = stavebnice(T,zdalky);
  const zPrirody=!!priroda[typ];
  if(zPrirody) priroda[typ](m);
  else if (typ === 'zebra' || typ === 'hroch') savec(m, typ === 'hroch');
  else if (typ === 'racek' || typ === 'volavka') ptak(m, typ === 'volavka');
  else if (typ==='stani' && typVozu==='dodavka') dodavka(m);
  else if (typ==='stani' && typVozu==='terenni') karoserie(m,'suv','terenni',stat);
  else if (['auto','stani','zaliv'].includes(typ)) karoserie(m,typVozu,typ,stat);
  else if (typ==='skutr') skutr(m);
  else if (typ==='riksa') riksa(m);
  else if (typ==='terenni') karoserie(m,'suv',typ,stat);
  else if (typ === 'autobus') autobus(m,vlevo);
  else if (typ === 'dodavka') dodavka(m);
  else if (typ === 'kolo') cyklista(m);
  else clovek(m, typ);
  const geo = m.spoj();
  const jeClovek=lide.has(typ);
  if(jeClovek) geo.setAttribute('gestoZ',new T.InstancedBufferAttribute(new Float32Array(pocet*4),4).setUsage(T.DynamicDrawUsage));
  if(jeClovek) geo.setAttribute('vzhledZ',new T.InstancedBufferAttribute(new Float32Array(pocet*4),4).setUsage(T.DynamicDrawUsage));
  const vozidloSeSklem=['autobus','dodavka','auto','skutr','riksa','terenni','stani','zaliv'].includes(typ);
  for(const jmeno of jeClovek ? ['levaZ','pravaZ','postojZ'] : ['provozZ']) {
    geo.setAttribute(jmeno,new T.InstancedBufferAttribute(new Float32Array(pocet*4),4).setUsage(T.DynamicDrawUsage));
  }
  const stav = new T.InstancedBufferAttribute(new Float32Array(pocet * 3), 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('zivot', stav);
  const rozmery={
    autobus:[1.23,1.47,4.14], dodavka:[1.014,1.06,2.4], terenni:[1.02,.92,2.13],
    skutr:[.35,.8,.904], riksa:[.756,.94,1.36], kolo:[.315,.875,.914], zebra:[.38,.83,1.39], hroch:[.65,.83,1.4],
    liska:[.143,.33,.41], kapybara:[.235,.31,.598], tapir:[.38,.6,1.02],
    ara:[.091,.139,.24], holub:[.072,.125,.17], pevec:[.046,.102,.107],
    tukan:[.095,.137,.2],zoborozec:[.126,.165,.247],malpa:[.127,.251,.161],racekMorsky:[.094,.109,.245],
    kachna:[.113,.129,.247], pes:[.162,.317,.423], motyl:[.05,.02,.025], morfo:[.05,.02,.025],
    racek:[.15,.22,.38], volavka:[.22,.42,.41]
  };
  const karoserieVozu=typ==='auto'||typ==='stani'||typ==='zaliv' ? vozy[typVozu] : null;
  const obalka=new T.Vector3(...(rozmery[typ] || (jeClovek ? [.24,.887,.226] : [.946,.814,2.03])));
  const misto=new T.Vector4(0,0,0,0);
  if(karoserieVozu) {
    const [l,w,h,,,,b]=karoserieVozu;
    obalka.set(w/2,h/2,l/2);
    misto.set(w*.208,h-(typVozu==='minibus'?.482:.344),l*b+.213,typVozu==='minibus'?1:0);
  } else if(typ==='autobus') misto.set(.59,1.838,-3.18,2);
  else if(typ==='dodavka'||typVozu==='dodavka') misto.set(.411,1.599,-1.272,0);
  else if(typ==='terenni'||typVozu==='terenni') misto.set(.398,1.358,-.412,0);
  if(!vlevo) misto.x*=-1;
  if(typ==='stani'||typ==='zaliv') misto.w=-1;
  const mat = vozidloSeSklem ? new T.MeshPhongMaterial({vertexColors:true,shininess:54,specular:0x171b21}) :
    new T.MeshLambertMaterial({vertexColors:true});
  mat.customProgramCacheKey=()=>jeClovek ? 'chodci' : vozidloSeSklem ? 'karoserie' : zPrirody ? 'priroda' : 'zvirata';
  mat.onBeforeCompile = (shader) => {
    uprav(shader, cas, jeClovek, zPrirody);
    shader.uniforms.zNoc = noc;
    shader.uniforms.zPaleta={value:paleta};
    shader.uniforms.zObalka={value:obalka};
    if(jeClovek) shader.uniforms.zZady=zaZady;
    shader.uniforms.zSedadlo={value:misto};
    const signal = vozidloSeSklem ? `zBrzdi=provozZ.w;
       zOko=misto+vec3(0.,zObalka.y,0.);
       zPoloha=position;
       zAuto=zivot.yz;
       zOdbocuje=step(.5,provozZ.y*sign(position.x))*step(.47,fract(zCas*1.52+zivot.z));` : '';
    const odev=jeClovek ? `
      zVarianta=zivot.z;
      float typUcesu=fract(zivot.z*47.);
      if(vzhledZ.w>=1.) typUcesu*=.845;
      if(povrchZ==8. || (povrchZ>=41. && povrchZ<=44.)) vColor.rgb=typUcesu<.32 ? vec3(.022,.012,.01) :
        typUcesu<.58 ? vec3(.107,.043,.018) : typUcesu<.71 ? vec3(.25,.083,.026) :
        typUcesu<.87 ? vec3(.42,.247,.111) : vec3(.295,.274,.261);
      if(povrchZ==45.) vColor.rgb=vec3(.039,.071,.086);
      if(povrchZ==25. && vzhledZ.z<.724) {
        float f=fract(zivot.z*131.);
        vColor.rgb=f<.24 ? vec3(.021,.039,.068) : f<.55 ? vec3(.043,.092,.147) :
          f<.74 ? vec3(.13,.129,.15) : f<.86 ? vec3(.31,.24,.135) : vec3(.056,.076,.059);
      }
      if(povrchZ==24. && vzhledZ.z<.601)
        vColor.rgb=mix(vec3(.048,.067,.095),vec3(.119,.136,.164),fract(zivot.z*47.));
      if(povrchZ==46. || ((povrchZ==2. || povrchZ==24.) && vzhledZ.z<=.415)) {
        float f=fract(zivot.z*13.);
        vColor.rgb=f<.21 ? vec3(.066,.099,.156) : f<.44 ? vec3(.038,.049,.056) :
          f<.635 ? vec3(.219,.073,.068) : f<.846 ? vec3(.119,.124,.071) :vec3(.425,.272,.114);
      }
      if(povrchZ==54.) {
        float u=fract(zivot.z*169.);
        vColor.rgb=u<.33 ? vec3(.024,.072,.118):u<.55?vec3(.334,.078,.044):u<.783?vec3(.254,.177,.084):vec3(.102,.208,.184);
      }
      if(povrchZ==47.) vColor.rgb=vec3(.017,.027,.039);` : '';
    const textilie=jeClovek?'varying float zVarianta;\n':'', zady=jeClovek?'zZady':'0.';
    shader.vertexShader = textilie+(jeClovek?'uniform float zZady;\n':'')+(vozidloSeSklem?parametrySkla:'')+'uniform float zPaleta; uniform vec3 zObalka; varying vec3 zPoloha; varying float zPovrch, zBrzdi, zOdbocuje, zViditelnost;\n' + shader.vertexShader
      .replace('#include <color_vertex>', `#include <color_vertex>
        zPoloha=position+vec3(0.,0.,.096*zivot.z);
        zPovrch=povrchZ;
        // Při průchodu kamerou nezakryje celé zorné pole vnitřek dodávky.
        mat4 vztah=modelViewMatrix*instanceMatrix;
        vec3 meritko=vec3(length(vztah[0].xyz),length(vztah[1].xyz),length(vztah[2].xyz));
        vec3 misto=-vztah[3].xyz*mat3(vztah)/(meritko*meritko);
        misto.y-=zObalka.y;
        vec3 okraj=abs(misto)-zObalka;
        zViditelnost=smoothstep(mix(.062,1.45,${zady}),mix(.48,1.95,${zady}),max(max(okraj.x,okraj.z),okraj.y));
        // Řídké tečky z člověka těsně u kamery by vypadaly jako vada obrazu.
        if(${zady}>.5 && zViditelnost<.3) zViditelnost=0.;
        ${signal}
        if(povrchZ>=30. && povrchZ<=35.) {
          bool samec=zivot.z<.5;
          if(povrchZ==30.) vColor.rgb=samec ? vec3(.46,.416,.349) : vec3(.409,.216,.088);
          if(povrchZ==31.) vColor.rgb=samec ? vec3(.009,.106,.063) : vec3(.356,.195,.093);
          if(povrchZ==32.) vColor.rgb=samec ? vec3(1.,.592,.038) : vec3(.658,.195,.027);
          if(povrchZ==33.) vColor.rgb=samec ? vec3(.17,.042,.024) : vec3(.396,.238,.108);
          if(povrchZ==34.) vColor.rgb=samec ? vec3(.966,.899,.801) : vec3(.391,.227,.098);
          if(povrchZ==35.) vColor.rgb=samec ? vec3(.329,.311,.278) : vec3(.146,.068,.018);
        }
        if(povrchZ==36. || povrchZ==37.) {
          vColor.rgb=zivot.z<.23 ? vec3(.063,.048,.038) : zivot.z<.55 ?
            vec3(.914,.682,.369) : zivot.z<.79 ? vec3(.558,.195,.046) : vec3(.23,.081,.026);
          if(povrchZ==37.) vColor.rgb*=.517;
        }
        bool plavky=fract(zivot.z*73.)<.31;
        if(povrchZ==1. || povrchZ==24. || povrchZ==25. || (povrchZ==48. && plavky)) {
          // Lineární RGB. Část losování zůstává stejná v každém prostředí.
          float t=fract(zivot.z*117.83);
          if(fract(zivot.z*313.5)>.174) t=pow(t,mix(.24,3.38,zPaleta));
          vec3 a=mix(vec3(.058,.018,.009),vec3(.187,.064,.029),clamp(t*3.,0.,1.));
          vec3 b=mix(vec3(.187,.064,.029),vec3(.467,.194,.097),clamp(t*3.-1.,0.,1.));
          vec3 c=mix(vec3(.467,.194,.097),vec3(.932,.569,.37),clamp(t*3.-2.,0.,1.));
          vColor.rgb=(t<.33333 ? a:t<.66667 ? b:c)*mix(.87,1.121,fract(zivot.z*163.));
        }
        if(povrchZ==51.) vColor.rgb=vec3(.895,.853,.74);
        if((povrchZ==48. && !plavky) || povrchZ==49. || povrchZ==50.) {
          float f=fract(zivot.z*(povrchZ==50. ? 19.:41.));
          vec3 vzor=f<.21 ? vec3(.016,.413,.507) : f<.376 ? vec3(.974,.103,.071) :
              f<.545 ? vec3(.029,.107,.361) : f<.671 ? vec3(.771,.402,.015) :
              f<.78 ? vec3(.052,.302,.183) : f<.91 ? vec3(.464,.027,.169) : vec3(.376,.231,.535);
          if(povrchZ==49. && !plavky) vzor=fract(zivot.z*57.)<.6 ? vec3(.014,.036,.076) : vzor*.56;
          vColor.rgb=vzor;
        }
        if(povrchZ==8.) {
          float f=fract(zivot.z*47.);
          vColor.rgb=f<.32 ? vec3(.022,.012,.01) : f<.58 ? vec3(.107,.043,.018) :
            f<.71 ? vec3(.25,.083,.026) : f<.87 ? vec3(.42,.247,.111) : vec3(.295,.274,.261);
        }
        if(povrchZ==9.) {
          float f=fract(zivot.z*131.);
          vColor.rgb=f<.24 ? vec3(.021,.039,.068) : f<.55 ? vec3(.043,.092,.147) :
            f<.74 ? vec3(.13,.129,.15) : f<.86 ? vec3(.31,.24,.135) : vec3(.056,.076,.059);
        }
        if(povrchZ==10.) {
          float f=fract(zivot.z*61.);
          vColor.rgb=f<.4 ? vec3(.879,.778,.654) : f<.75 ? vec3(.062,.092,.102) : vec3(.67,.328,.085);
        }
        if(povrchZ==11.) vColor.rgb=vec3(.88,.82,.77);
        if(povrchZ==12.) vColor.rgb=vec3(.022,.017,.016);
        ${lakVozu}
        if(povrchZ==53.) vColor.rgb=vec3(.614,.752,.863);
        if(povrchZ==6.) vColor.rgb=vec3(.44,.015,.008);
        if(povrchZ==16.) {
          float f=fract(zivot.z*16.);
          vColor.rgb=f<.316 ? vec3(.022,.18,.39) : f<.56 ? vec3(.04,.33,.31) :
            f<.77 ? vec3(.94,.41,.026) : vec3(.56,.036,.051);
        }
        if(povrchZ==17.) vColor.rgb=vec3(.497,.161,.015);
        if(povrchZ==56.) {
          float i=fract(zivot.z*73.);
          vColor.rgb=i<.435 ? vec3(.008,.123,.065) : i<.719 ? vec3(.013,.015,.022) :
             i<.828 ? vec3(.027,.126,.26) : vec3(.458,.036,.012);
        }
        if(povrchZ==18.) {
          float f=fract(zivot.z*97.);
          vColor.rgb*=f<.23 ? vec3(.015,.046,.09) : f<.45 ? vec3(.77,.066,.032) :
            f<.66 ? vec3(.054,.274,.296) : f<.86 ? vec3(.198,.088,.227) : vec3(.94,.44,.038);
        }
        if(povrchZ==2.) vColor.rgb=mix(mix(vec3(.017,.32,.366),vec3(.56,.084,.043),step(.28,zivot.z)),
             mix(vec3(.148,.173,.434),vec3(.73,.391,.055),step(.78,zivot.z)),step(.55,zivot.z));
        if(povrchZ==2.) {
          float f=fract(zivot.z*31.);
          if(f<.41) vColor.rgb=f<.1 ? vec3(.022,.048,.083) : f<.21 ? vec3(.84,.78,.63) :
            f<.31 ? vec3(.091,.218,.14) : vec3(.38,.09,.19);
        }
        ${odev}`);
    const brzdovaSvetla = vozidloSeSklem ? `
        if(zPovrch==53.) totalEmissiveRadiance+=vec3(.561,.763,.972)*(.61+.96*zNoc);
        if(zPovrch==6.) totalEmissiveRadiance+=vec3(.97,.03,.004)*(.68*zNoc+1.63*zBrzdi);
        if(zPovrch==17.) totalEmissiveRadiance+=vec3(1.87,.635,.019)*zOdbocuje;` : '';
    shader.fragmentShader = textilie+'varying vec3 zPoloha; varying float zPovrch, zBrzdi, zOdbocuje, zViditelnost; uniform float zNoc;\n'+(vozidloSeSklem?sedadla+'\n':'') + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(zViditelnost<1. && zViditelnost<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))) discard;
        ${jeClovek?`
        if(zPovrch==2. || zPovrch==54.) {
          float styl=fract(zVarianta*76.5);
          float x=zPoloha.x*15.+zPoloha.z*12.;
          float y=zPoloha.y*14.;
          float vzor=styl<.163 ? step(.63,fract(y)) :
            styl<.283 ? .58*step(.69,fract(x))+.42*step(.69,fract(y)) :
            styl<.361 ? 1.-smoothstep(.102,.172,length(fract(vec2(x,y))-.5)) : 0.;
          float kryti=1.-smoothstep(.05,.46,fwidth(x)+fwidth(y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.831,.724),kryti*vzor*.58);
        }`:''}
        if(zPovrch==7. || zPovrch==15.){
          float vyskaOkna=zPoloha.y-(zPovrch==15. ? .53 : 0.);
          float f=smoothstep(.86,1.54,vyskaOkna);
          float pas=abs(fract(zPoloha.x*.46+zPoloha.z*.51-.48*zPoloha.y)-.5);
          diffuseColor.rgb=mix(vec3(.016,.039,.051),vec3(.116,.178,.207),f)
            +vec3(.044,.067,.079)*(1.-smoothstep(.043,.112,pas));
          ${vozidloSeSklem?'diffuseColor.rgb=pruhled(diffuseColor.rgb);':''}
        }
        if(zPovrch==3.){
          float p=zPoloha.z*40.+5.*sin(4.5*zPoloha.y+zPoloha.z*3.+zPoloha.x);
          if(zPoloha.y<.72) p=zPoloha.y*49.+zPoloha.z*7.;
          if(zPoloha.y>1.41 && zPoloha.z<-.21) p=zPoloha.y*40.-zPoloha.z*14.;
          float v=smoothstep(-.18,.18,sin(p));
          diffuseColor.rgb=mix(vec3(.021,.016,.02),vec3(.96,.91,.814),mix(v,.54,smoothstep(.72,2.4,fwidth(p))));
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(zPovrch==4.) totalEmissiveRadiance+=vec3(1.,.86,.52)*zNoc;
        ${brzdovaSvetla}`);
    if(vozidloSeSklem) shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      // Jemný přechod oblohy a odraz na skle pod ostrým úhlem.
      if(zPovrch==5. || zPovrch==7. || zPovrch==15.) {
        vec3 pohled=normalize(vViewPosition);
        vec3 odraz=inverseTransformDirection(reflect(-pohled,normal),viewMatrix);
        float fresnel=pow(1.-clamp(dot(normal,pohled),0.,1.),3.);
        vec3 barvaOblohy=mix(vec3(.045,.065,.074),vec3(.43,.664,.83),smoothstep(-.05,.41,odraz.y));
        float patina=1.-.56*smoothstep(4.,29.,zAuto.x);
        float odlesk=zPovrch==5. ? (.028+.29*fresnel)*patina : .089+.59*fresnel;
        diffuseColor.rgb=mix(diffuseColor.rgb,barvaOblohy,odlesk*(1.-.56*zNoc));
      }
    `);
  };
  const sit = new T.InstancedMesh(geo, mat, pocet);
  if(jeClovek) {
    // Paprsek encyklopedie nezná pohyb z vertex shaderu. Odstraníme z něj
    // průsečíky se schovaným deštníkem nebo zimním oblečením.
    const paprsek=sit.raycast, {kloub,postojZ}=geo.attributes;
    sit.raycast=function(raycaster,zasahy) {
      let n=zasahy.length;
      paprsek.call(this,raycaster,zasahy);
      for(let j=n;j<zasahy.length;j++) {
        const zasah=zasahy[j], id=Math.abs(kloub.getW(zasah.face.a));
        if(id===21 && postojZ.getW(zasah.instanceId)<.5 || (id===22||id===23) && postojZ.getZ(zasah.instanceId)<.5 ||
           id===25 && stav.getZ(zasah.instanceId)*59%1>=.44) continue;
        zasahy[n++]=zasah;
      }
      zasahy.length=n;
    };
  }
  sit.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  sit.customDepthMaterial.customProgramCacheKey=mat.customProgramCacheKey;
  sit.customDepthMaterial.onBeforeCompile = (shader) => uprav(shader, cas, jeClovek, zPrirody);
  sit.castShadow = true;
  sit.count = 0;
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return sit;
}
