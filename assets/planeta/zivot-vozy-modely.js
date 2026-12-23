// Auta se skutečnými tvary z balíku data/planeta/vozy.bin. Rozměry, kola, světla,
// lak i řízení zůstávají podle tabulky v zivot-vozy.js, mění se jen síť a materiál.
// Autory modelů uvádí docs/planeta-zivot.md. Značky a nápisy odstranil už převod.
import { stahniBalik, rozdily, rozdily8, indexy, normaly } from './zivot-balik.js?v=6d1aad8a';
import { vozy, tabulka } from './zivot-vozy.js?v=6d1aad8a';
import { sedadla, parametrySkla, lakVozu } from './zivot-modely.js?v=6d1aad8a';
import { svetlaUlice, svetlaRidice, pridejSvetla, srovnejPocatek, ulice, uliceVrcholu, ztlumUlici, stinBezPruhu } from './zivot-svetlo.js?v=6d1aad8a';

// [tvar v balíku, nejnižší a nejvyšší stáří]. Starší auta tak vypadají starší.
const podoby={
  male:[['male_a',0,17],['male_b',11,40],['male_c',19,40]],
  sedan:[['sedan_a',0,13],['sedan_b',10,40]],
  kombi:[['kombi_a',0,10],['kombi_b',0,40]],
  suv:[['suv_a',0,8],['suv_b',0,11],['suv_c',3,40],['suv_d',8,40]],
  mpv:[['mpv_a',0,40]],
  kupe:[['kupe_a',0,40]],
  pickup:[['pickup_a',0,40]],
  mikro:[['mpv_a',0,40]],
  klasik:[['sedan_c',0,40]],
  fastback:[['fastback_a',0,40]],
  minibus:[['minibus_a',0,40]],
  dodavka:[['dodavka_a',0,15],['dodavka_b',9,40]],
  terenni:[['terenni_a',0,40]],
};
// Kde má model světlomety: vzdálenost od osy vozu a výška v metrech modelu. Jen tahle
// část v noci svítí, stejně lesklá lišta nárazníku ani mlhovka ne.
const lampy={
  male_a:[.38,.78,.6,.85], male_b:[.3,.71,.53,.67], male_c:[.32,.75,.6,.75], sedan_a:[.51,.8,.65,.76],
  sedan_b:[.38,.75,.58,.75], kombi_a:[.5,.86,.53,.68], kombi_b:[.51,.8,.65,.76], suv_a:[.5,.8,.78,.9],
  suv_b:[.5,.82,.825,.945], suv_c:[.5,.87,.73,.94], suv_d:[.45,.83,.65,.87], mpv_a:[.5,.82,.85,1.065],
  kupe_a:[.36,.81,.585,.77], terenni_a:[.47,.74,.715,.93], pickup_a:[.47,.74,.715,.93], sedan_c:[.38,.79,.55,.77],
  fastback_a:[.48,.84,.6,.82], dodavka_a:[.45,.93,1.035,1.2], minibus_a:[.45,.93,1.035,1.2], dodavka_b:[.54,.9,.78,1.11],
};
// Délka, šířka, výška a poloměr kola vozů, které nejsou v tabulce osobních aut.
const uzitkove={dodavka:[4.79,1.872,2.075,.353],terenni:[4.64,1.87,1.773,.365]};
const rozmery=druh=>vozy[druh]||uzitkove[druh];

// Tentýž vůz má na ulici, na parkovišti i pod řidičem stejnou podobu.
export function podobaVozu(druh,znak,stari=11) {
  const vse=podoby[druh];
  if(!vse) return null;
  const mozne=vse.filter(([,od,do_])=>stari>=od && stari<=do_);
  const vyber=mozne.length ? mozne : vse;
  return vyber[Math.floor(znak*397.13%1*vyber.length)][0];
}

let balik, slib;
const tvary=new Map();
export const mameVozy=()=>!!balik;
export function nactiVozy() {
  slib ||= stahniBalik('vozy.bin').then(b=>{
    if(b.hlava.verze!==1 || !b.hlava.auta) throw new Error('Balík aut má jinou verzi');
    for(const vse of Object.values(podoby)) for(const [jm] of vse) {
      if(b.hlava.auta[jm]?.urovne?.length!==2) throw new Error('V balíku aut chybí '+jm);
    }
    balik=b;
  });
  // Po výpadku sítě smí další výprava zkusit stažení znovu.
  slib.catch(()=>{ slib=null; });
  return slib;
}
// Tvary aut z okolí rozbalí po jednom, mezi nimi počká na volnou chvíli.
export async function pripravTvary(auta,stat,volno) {
  const potreba=new Set(auta.map(o=>o.druh+':'+podobaVozu(o.druh,o.barva,o.stari)));
  for(const klic of potreba) for(const daleko of [false,true]) {
    if(!await volno()) return;
    tvarVozu(...klic.split(':'),daleko,stat);
  }
}
// Pro testy a pro návrat ke kresleným tvarům.
export function zapomen() { balik=slib=undefined; tvary.clear(); }
export function vlozBalik(b) { balik=b; tvary.clear(); }

// Třídy povrchu z převodu: lak, sklo, plast, chrom, pryž, disk, reflektor,
// zadní světlo, vnitřek, směrovka, tónované sklo, tabulka, čirý kryt, spára. Chrom,
// reflektor a kryt mají o jedničku jiné číslo podle toho, jestli patří světlometu.
const povrch=[5,7,0,63,0,63,3,6,0,17,7,0,59,0];
const barvy=[[1,1,1],[1,1,1],[.027,.029,.032],[.66,.68,.70],[.02,.02,.022],[.5,.5,.52],[.86,.88,.9],
  [.42,.012,.009],[.006,.006,.007],[.62,.2,.02],[1,1,1],[.8,.8,.77],[1,1,1],[.004,.004,.005]];
const PLAST=2, CHROM=3, BILE=6, CERV=7, INT=8, CIRE=12, GUMA=[.021,.021,.023];

// Rostoucí pole společné sítě. Karoserie, kola i tabulky se kreslí jedním voláním.
function skladacka() {
  const p=[], n=[], b=[], k=[], z=[], ix=[];
  function vrchol(x,y,w,nx,ny,nz,[r,g,m],id=0,kloub) {
    p.push(x,y,w); n.push(nx,ny,nz); b.push(r,g,m); z.push(id);
    if(kloub) k.push(...kloub); else k.push(0,0,0,0);
    return z.length-1;
  }
  return {vrchol,ix,p,n,b,k,z};
}

// Kolo jako rotační těleso. Líc disku je mělká miska, ramena do ní kreslí
// shader. Bod profilu: hloubka od líce v metrech, díl poloměru, povrch.
const ALU=62;
function kolo(s,x,z,r,sirka,podrobne) {
  // Přední kola zatáčejí kolem svislé osy uprostřed své šířky.
  const bok=Math.sign(x), kloub=[x-bok*sirka*.5,r,z,z<0?19:6], n=podrobne?22:11;
  const pasy=podrobne ? [
    [[.026,0],[.019,.61],ALU],[[.019,.61],[.004,.665],ALU],
    [[.004,.665],[.001,.705],0],[[.001,.705],[-.003,.85],0],[[-.003,.85],[.016,.975],0],
    [[.016,.975],[.034,1],0],[[.034,1],[sirka-.03,1],0],[[sirka-.03,1],[sirka,.86],0],[[sirka,.86],[sirka-.03,.2],0]] :
    [[[.02,0],[.004,.67],ALU],[[.002,.67],[.008,.965],0],[[.008,.965],[sirka-.01,1],0],[[sirka-.01,1],[sirka-.02,.3],0]];
  // Kolmice úseku profilu; na sousedních úsecích téhož povrchu se zprůměrují.
  const kolmo=pasy.map(([a,b])=>{
    const d=b[0]-a[0], q=(b[1]-a[1])*r, l=Math.hypot(d,q)||1;
    return [-q/l,d/l];   // směrem ven z líce, směrem od osy
  });
  for(const [i,[a,b,id]] of pasy.entries()) {
    const konce=[a,b].map((q,j)=>{
      const m=j?i+1:i-1, soused=pasy[m];
      let [u,v]=kolmo[i];
      if(soused && soused[2]===id && q[1]>0) { u+=kolmo[m][0]; v+=kolmo[m][1]; }
      const l=Math.hypot(u,v)||1;
      return [...q,u/l,v/l];
    });
    const prvni=s.z.length, barva=id===ALU?[.6,.61,.63]:GUMA.map(c=>c*(i===pasy.length-1?.4:1));
    for(let j=0;j<=n;j++) {
      const f=2*Math.PI*j/n, cy=Math.cos(f), cz=Math.sin(f);
      for(const [d,q,u,v] of konce) s.vrchol(x+bok*(-d),r+q*r*cy,z+q*r*cz,bok*u*1,v*cy,v*cz,barva,id,kloub);
      if(!j) continue;
      const e=prvni+2*j;
      if(a[1]>0) s.ix.push(...(bok>0 ? [e-2,e-1,e+0,e+0,e-1,e+1] : [e-2,e+0,e-1,e+0,e+1,e-1]));
      else s.ix.push(...(bok>0 ? [e-2,e-1,e+1] : [e-2,e+1,e-1]));
    }
  }
}

// Vlastní tabulka: jen formát země, bez skutečných značek a čísel.
function spz(s,[z,y,sklon,stred=0],format,podrobne) {
  const t=Math.sign(z), {w,h,zluta,modra}=format, l=Math.hypot(1,sklon);
  // Bod tabulky: vpravo při čelním pohledu, nahoru a kolmo od karoserie.
  function obdelnik(x,u,a,b,vys,barva) {
    const i=s.z.length;
    for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const v=u+q*b;
      s.vrchol(stred+t*(x+p*a),y+(v-sklon*vys)/l,z+t*(vys+sklon*v)/l,0,-sklon/l,t/l,barva);
    }
    s.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  obdelnik(0,0,w,h,.004,[.02,.021,.023]);
  obdelnik(0,0,w-.007,h-.007,.0062,zluta?[.78,.44,.05]:[.82,.82,.79]);
  if(!podrobne) return;
  if(modra) obdelnik(-w+.026,0,.018,h-.007,.0084,[.012,.075,.3]);
  for(let j=0;j<6;j++) {
    const x=(j-2.32)*w*.238, m=[.02,.021,.024];
    obdelnik(x,0,w*.036,h*.42,.0084,m);
    obdelnik(x+w*.05,(j%2?1:-1)*h*.3,w*.034,h*.12,.0084,m);
  }
}

// Drobné čočky a světelné pásky hrubá síť nemá. Auto v dálce proto dostane na každý
// světlomet ještě plošku, položenou těsně před povrch podrobného modelu.
function lampyZdalky(s,u,[x,y,a,b],[sx,sy,zz]) {
  const p=rozdily(balik.kus(u.p),u.v,3,undefined,balik.hlava.krok), ix=indexy(balik.kus(u.i),u.v);
  let z=0;
  for(let t=0;t<ix.length;t+=3) {
    const [i,j,k]=[3*ix[t],3*ix[t+1],3*ix[t+2]], ux=p[j]-p[i], uy=p[j+1]-p[i+1], vx=p[k]-p[i], vy=p[k+1]-p[i+1], d=ux*vy-uy*vx;
    if(Math.abs(d)<1e-9) continue;
    const g=((x-p[i])*vy-(y-p[i+1])*vx)/d, h=(ux*(y-p[i+1])-uy*(x-p[i]))/d;
    if(g>=0 && h>=0 && g+h<=1) z=Math.min(z,p[i+2]+g*(p[j+2]-p[i+2])+h*(p[k+2]-p[i+2]));
  }
  for(const t of [-1,1]) {
    const i=s.z.length;
    for(const [q,r] of [[1,-1],[-1,-1],[-1,1],[1,1]]) s.vrchol((t*x+q*a)*sx,(y+r*b)*sy,zz(z)-.02,0,0,-1,barvy[BILE],4);
    s.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
}

// Podběhy sítě nemají vnitřní stěnu a nad koly by prosvítala ulice za autem. Zavře je
// tmavá svislá deska v ose vozu, u pickupu pod dnem korby.
function prepazka(s,zp,zn,r,korba) {
  const i=s.z.length;
  for(const [y,z] of [[.9*r,zp-r-.17],[1.75*r,zp-r-.17],[2*r+.13,zp-.65*r],
    [2*r+(korba?.07:.13),zn+.65*r],[1.75*r,zn+r+.17],[.9*r,zn+r+.17]]) s.vrchol(0,y,z,1,0,0,[.008,.008,.009],0);
  for(let j=1;j<5;j++) s.ix.push(i,i+j,i+j+1);
}

// Zvětší model na rozměry vozu z tabulky, doplní kola a tabulky. Bez Three.js,
// výsledek jsou jen pole čísel společná pro celou návštěvu.
export function tvarVozu(druh,podoba,daleko,stat) {
  const formaty=[tabulka(stat,false),tabulka(stat,true)];
  const klic=[druh,podoba,+daleko,...formaty.map(f=>[f.w,+f.zluta,+f.modra])].join('/');
  if(tvary.has(klic)) return tvary.get(klic);
  const {hlava,kus}=balik, a=hlava.auta[podoba], u=a.urovne[+daleko], [L,W,H,R]=rozmery(druh);
  const [z0,z1,bok,strecha]=a.meze, sx=W/2/bok, sy=H/strecha, sz=L/(z1-z0), stred=(z0+z1)/2;
  const zz=z=>(z-stred)*sz;
  const p=rozdily(kus(u.p),u.v,3,undefined,hlava.krok), n=normaly(rozdily8(kus(u.n),u.v,2),u.v);
  const c=kus(u.c), ao=rozdily8(kus(u.a),u.v,1), ix=indexy(kus(u.i),u.v);
  // Obrys světlometů pod čirým krytem a koncových svítilen na každém boku.
  // Vnitřek se do něj dokreslí v shaderu, proto místo barvy nese polohu.
  const svitilna=i=>(c[i]===CIRE||c[i]===CERV) && p[3*i+1]>.5 && Math.abs(p[3*i])>.36 ? 2*(c[i]===CERV)+(p[3*i]>0) : -1;
  const obrysy=[0,1,2,3].map(()=>[9,-9,9,-9]);
  for(let i=0;i<u.v;i++) if(svitilna(i)>=0) {
    const m=obrysy[svitilna(i)], x=Math.abs(p[3*i]), y=p[3*i+1];
    m[0]=Math.min(m[0],x); m[1]=Math.max(m[1],x); m[2]=Math.min(m[2],y); m[3]=Math.max(m[3],y);
  }
  const s=skladacka(), [l0,l1,l2,l3]=lampy[podoba];
  const sviti=(x,y,z)=>z<z0+(z1-z0)*.3 && Math.abs(x)>=l0 && Math.abs(x)<=l1 && y>=l2 && y<=l3;
  for(let i=0;i<u.v;i++) {
    // Červená odrazka v předním nárazníku by v noci svítila jako koncové světlo.
    const x=p[3*i], y=p[3*i+1], t=c[i]===CERV && p[3*i+2]<0 ? PLAST : c[i], stin=.18+.82*ao[i]/31;
    const nx=n[3*i]/sx, ny=n[3*i+1]/sy, nz=n[3*i+2]/sz, l=Math.hypot(nx,ny,nz)||1;
    let barva=barvy[t].map(v=>v*(t===INT?1:stin));
    if(t===CIRE || t===CERV) {
      const m=obrysy[svitilna(i)];
      barva=m ? [(Math.abs(x)-m[0])/(m[1]-m[0]),(y-m[2])/(m[3]-m[2]),1] : [.5,.5,0];
    }
    const lampa=(t===CHROM||t===BILE||t===CIRE) && sviti(x,y,p[3*i+2]);
    s.vrchol(x*sx,y*sy,zz(p[3*i+2]),nx/l,ny/l,nz/l,barva,povrch[t]+lampa);
  }
  for(const i of ix) s.ix.push(i);
  if(daleko) lampyZdalky(s,a.urovne[0],[(l0+l1)/2,(l2+l3)/2,Math.min(.13,(l1-l0)*.36),Math.min(.06,(l3-l2)*.3)],[sx,sy,zz]);
  const [zp,zn,rm,lic]=a.kola, r=rm*sy;
  for(const z of [zp,zn]) for(const t of [-1,1]) kolo(s,t*lic*sx,zz(z),r,Math.min(.235,.62*r),!daleko);
  prepazka(s,zz(zp),zz(zn),r,druh==='pickup');
  for(const [i,[z,y,sklon,x=0]] of a.spz.entries()) spz(s,[zz(z),y*sy,sklon*sz/sy,x*sx],formaty[i],!daleko);
  // Kabina: přední a zadní konec skel, spodní a horní hrana bočních oken a hlava řidiče.
  const [k0,k1,dole,nahore,sedi]=a.okna;
  const v={druh,r,pomer:R/r,rozmery:[L,W,H],kabina:[zz(k0),zz(k1),dole*sy,nahore*sy,zz(sedi)],
    position:new Float32Array(s.p), normal:bajty(s.n), color:barevne(s.b), kloub:new Float32Array(s.k),
    povrchZ:new Uint8Array(s.z), index:s.z.length>65535?new Uint32Array(s.ix):new Uint16Array(s.ix)};
  tvary.set(klic,v);
  return v;
}
// Normály a barvy po čtyřech bajtech, čtvrtý jen zarovnává.
function bajty(a) {
  const ven=new Int8Array(a.length/3*4);
  for(let i=0;i<a.length/3;i++) for(let j=0;j<3;j++) ven[4*i+j]=Math.round(a[3*i+j]*127);
  return ven;
}
function barevne(a) {
  const ven=new Uint8Array(a.length/3*4).fill(255);
  for(let i=0;i<a.length/3;i++) for(let j=0;j<3;j++) ven[4*i+j]=Math.round(Math.max(0,Math.min(1,a[3*i+j]))*255);
  return ven;
}

// Dlažba a dvě čáry pod autem na vyznačeném stání.
export function stani(T,pocet) {
  const s=skladacka();
  function plocha(y,z,a,b,barva) {
    const i=s.z.length;
    for(const [p,q] of [[-1,-1],[-1,1],[1,1],[1,-1]]) s.vrchol(p*a,y,z+q*b,0,1,0,barva);
    s.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  plocha(-.005,0,1.17,2.52,[.176,.171,.169]);
  for(const t of [-1,1]) plocha(0,t*2.41,1.088,.042,[.77,.72,.6]);
  const geo=new T.BufferGeometry();
  geo.setIndex(s.ix);
  geo.setAttribute('position',new T.Float32BufferAttribute(s.p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(s.b,3));
  const sit=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true}),pocet);
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sit.receiveShadow=true;
  sit.count=0;
  sit.raycast=()=>{};
  sit.name='Plocha stání';
  return sit;
}

const kolemOsy=`
attribute vec4 kloub, provozZ;
attribute vec3 zivot;
attribute float povrchZ;
uniform float zCas, zKolo;
// Zadní kola se točí, přední se navíc natáčejí podle řízení.
mat3 kolemOsy() {
  if(kloub.w<1.) return mat3(1.);
  float a=-zivot.x*zKolo, b=kloub.w>18. ? provozZ.x : 0.;
  float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  return mat3(cb,0.,-sb, sb*sa,ca,cb*sa, sb*ca,-sa,cb*ca);
}
`;
const pohyb='transformed=kloub.xyz+zOsa*(position-kloub.xyz);';

// Stálé údaje vozu a trojúhelníku se v rozích neliší, přesto je po interpolaci
// zaokrouhlujeme. Kvalifikátor flat by na některých čipech zpomalil kreslení.
const spolecne=`
varying vec3 zPoloha;
varying vec4 zKolem, zStav;
uniform vec3 zObalka;
${ulice}
`;

const vrchol=`
  zPoloha=position;
  zKolem=vec4((position.yz-kloub.yz)/max(.1,kloub.y),provozZ.z,fract(zivot.z*53.7));
  zAuto=zivot.yz;
  float sviti=step(.5,provozZ.y*sign(position.x))*step(.47,fract(zCas*1.52+zivot.z));
  mat4 vztah=modelViewMatrix*instanceMatrix;
  vec3 meritko=vec3(length(vztah[0].xyz),length(vztah[1].xyz),length(vztah[2].xyz));
  zOko=-vztah[3].xyz*mat3(vztah)/(meritko*meritko);
  vec3 okraj=abs(zOko-vec3(0.,zObalka.y,0.))-zObalka;
  zStav=vec4(povrchZ,provozZ.w,sviti,smoothstep(.062,.48,max(max(okraj.x,okraj.z),okraj.y)));
  // Světlomet míří dopředu, i když má kryt šikmý.
  if(povrchZ==59. || povrchZ==60.) zKolem.xyz=-normalize(vztah[2].xyz);
  mat4 umisteni=modelMatrix*instanceMatrix;
  zMisto=vec4((umisteni*vec4(position,1.)).xyz+zPocatek,length(vztah[3].xyz));
  zVenek=normalize(mat3(umisteni)*normal);
  zUlice=svetloUlice();
`;

const kresba=`
// Jedna uvnitř tvaru (záporná vzdálenost), nula venku, přechod je široký dva obrazové body.
float uvnitr(float d,float px) { return 1.-smoothstep(-px,px,d); }
// Protější okna kabiny: paprsek, který jimi projde, ukáže ulici za autem.
float skrz(vec3 smer) {
  vec3 p=zPoloha;
  float tx=((smer.x>0. ? 1. : -1.)*zObalka.x*.78-p.x)/(abs(smer.x)<.001 ? .001 : smer.x);
  float tz=((smer.z>0. ? zKabina.y : zKabina.x)-p.z)/(abs(smer.z)<.001 ? .001 : smer.z);
  float t=min(tx>.05 ? tx : 99.,tz>.05 ? tz : 99.);
  float y=p.y+smer.y*t;
  return smoothstep(zKabina.z,zKabina.z+.05,y)*(1.-smoothstep(zKabina.w-.09,zKabina.w,y));
}
// Disk kola. Vrací odstín, zakrytí a výšku nad dnem mezi rameny. Při rychlé
// jízdě ramena splynou, starší auta mají plný kryt s okénky u obruče.
vec3 disk() {
  vec2 q=zKolem.xy;
  float r=length(q), a=atan(q.y,q.x), px=max(fwidth(q.x),fwidth(q.y))*.8+.0015;
  float druh=zAuto.x>15. ? 3. : floor(zKolem.w*3.);
  float n=druh<.5 ? 5. : druh<1.5 ? 10. : druh<2.5 ? 7. : 9.;
  float k=abs(fract(a*n/6.28318+.5)-.5)*6.28318/n*r;
  // Kladné číslo je vzdálenost dovnitř kovu, záporné do mezery.
  float kraj;
  if(druh<.5) kraj=mix(.055,.034,r/.62)-abs(k-mix(.006,.09,smoothstep(.12,.62,r)));
  else if(druh<1.5) kraj=mix(.034,.027,r/.62)-k;
  else if(druh<2.5) kraj=mix(.072,.046,r/.62)-k;
  else kraj=max(abs(r-.49)-.052,.045-k);
  kraj=max(kraj,max((druh>2.5 ? .24 : .13)-r,r-.612));
  float rozmaz=smoothstep(1.6,6.,abs(zKolem.z));
  float plny=mix(smoothstep(-px,px,kraj),r<.13||r>.612 ? 1. : druh>2.5 ? .82 : .45,rozmaz);
  float matice=length(vec2(abs(fract(a*5./6.28318)-.5)*6.28318/5.*r,r-.088));
  float odstin=1.-.7*uvnitr(matice-.015,px)*(1.-rozmaz);
  odstin*=1.-.5*uvnitr(abs(r-.612)-.006,px+.002);
  odstin*=.72+.28*smoothstep(.06,.4,r);
  return vec3(odstin,plny,smoothstep(0.,.05,kraj)*(1.-rozmaz));
}
// Vnitřek světlometu pod čirým krytem: tmavé pouzdro a v něm dvě vyleštěné misky s baňkou,
// u novějších aut dvě skleněné čočky v kovovém prstenci.
// Vrací barvu, sílu světla v noci, zrcadlivý podíl a hloubku v metrech.
vec3 svetlomet(vec2 u,out float zrcadlo,out float hloubka) {
  float d=9.;
  for(int i=0;i<2;i++) d=min(d,length((u-vec2(i==0 ? .3 : .69,.47))*vec2(2.6,1.45))/(i==0 ? .62 : .7));
  float px=fwidth(d)+.01, ostre=1.-smoothstep(.12,.5,px), miska=uvnitr(d-1.,px);
  if(zAuto.x<13.) {
    float cocka=uvnitr(d-.7,px);
    zrcadlo=mix(.55*miska,.3,cocka);
    hloubka=(d<.7 ? -.05*d*d : .03*min(d,1.))*ostre;
    return vec3(mix(mix(.03,.3,miska),.05,cocka),miska*(1.-cocka),cocka);
  }
  float jadro=uvnitr(d-.26,px), lem=uvnitr(abs(d-1.)-.06,px);
  zrcadlo=max(.8*miska*(1.-jadro),.3*lem);
  hloubka=.034*min(d*d,1.)*ostre;
  return vec3(mix(mix(.035,.2,miska),.55,max(.4*lem,jadro)),miska,jadro);
}
// Reflektor bez krytu: plošky natočené k oku září víc, zbytek jen prosvítá.
vec3 lampa(float sila,float k) {
  return vec3(1.,.95,.84)*(.22+k*k*k)*(sila*zNoc+.2*zJede*step(zAuto.x,11.));
}
// Koncová svítilna: tmavě červené sklo, u novějších aut světelné pásky,
// u starších nahoře brzdové a dole oranžové a čiré políčko.
vec4 svitilna(vec3 u) {
  if(u.z<.5) return vec4(.3,.012,.008,.5);
  float px=fwidth(u.y)+.01, rastr=.86+.14*sin(u.x*95.)*sin(u.y*60.);
  if(zAuto.x>14.) {
    vec3 c=mix(vec3(.42,.012,.009),vec3(.3,.01,.008),step(.62,u.y));
    float dole=uvnitr(u.y-.3,px);
    c=mix(c,u.x>.52 ? vec3(.62,.2,.02) : vec3(.5,.49,.47),dole);
    c*=1.-.6*uvnitr(min(abs(u.y-.3),abs(u.y-.62))-.012,px);
    return vec4(c*rastr,1.-dole);
  }
  float pasek=uvnitr(min(abs(u.y-.78),abs(u.y-.42))-.05,px)*smoothstep(.02,.1,u.x)*(1.-smoothstep(.92,1.,u.x));
  float couvani=uvnitr(abs(u.y-.14)-.07,px)*(1.-smoothstep(.45,.5,u.x));
  vec3 c=mix(vec3(.17,.006,.006)*rastr,vec3(.62,.028,.02),pasek);
  return vec4(mix(c,vec3(.42,.41,.4),couvani),.22+pasek-.2*couvani);
}
`;

// Materiál všech převedených aut má jediný program. Rozdíly nesou uniformy.
function material(T,{cas,noc,svetla,misto,obalka,kabina,kolo,jede}) {
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:260,specular:0x0b0b0c,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'vozy-modely';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{zCas:cas,zNoc:noc,zKolo:kolo,zObalka:{value:obalka},zSedadlo:{value:misto},
      zKabina:{value:kabina},zJede:{value:jede}});
    pridejSvetla(T,shader,svetla);
    shader.vertexShader=kolemOsy+parametrySkla+spolecne+uliceVrcholu+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        if(povrchZ==5.) { float zastinen=vColor.r; ${lakVozu} vColor.rgb*=zastinen; }
        ${vrchol}`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        mat3 zOsa=kolemOsy();
        objectNormal=zOsa*objectNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        ${pohyb}`)
      .replace('#include <shadowmap_vertex>',stinBezPruhu(.075,.1));
    shader.fragmentShader='uniform float zNoc, zJede;\nuniform vec4 zKabina;\n'+spolecne+sedadla+kresba+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(zStav.w<1. && zStav.w<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))) discard;
        int povrch=int(zStav.x+.5);
        // povlak = čirý lak nebo sklo s odrazem podle úhlu, kov = zrcadlivý podíl,
        // celem = jak moc je ploška natočená k oku
        float povlak=0., kov=0., pruzor=0., vyska=0., celem=abs(dot(normalize(vNormal),normalize(vViewPosition)));
        vec3 zar=vec3(0.);
        if(!gl_FrontFacing) { diffuseColor.rgb=vec3(.008); povrch=0; }
        else if(povrch==5) povlak=1.-.5*smoothstep(8.,29.,zAuto.x);
        else if(povrch==7) {
          pruzor=skrz(normalize(zPoloha-zOko))*.42;
          vec3 sklo=vec3(.014,.017,.019);
          diffuseColor.rgb=pruhled(sklo);
          // Přes sedadla a posádku na druhou stranu vidět není.
          pruzor*=1.-smoothstep(.0005,.004,distance(diffuseColor.rgb,sklo));
          povlak=1.;
        }
        else if(povrch==63) kov=.72;
        else if(povrch==64) { kov=.72; zar=lampa(1.9,celem); }
        else if(povrch==62) {
          vec3 d=disk();
          float r=length(zKolem.xy), kotouc=smoothstep(.2,.22,r)*(1.-smoothstep(.43,.45,r));
          diffuseColor.rgb=mix(vec3(.014+.05*kotouc),vec3(.37,.375,.385)*d.x*vColor.g/.61,d.y);
          kov=.42*d.y;
          vyska=d.z*.012;
        }
        else if(povrch==59 || povrch==60) {
          vec3 s=svetlomet(vColor.rg,kov,vyska);
          diffuseColor.rgb=s.x*vec3(.95,.98,1.);
          if(povrch==60) zar=vec3(1.,.95,.84)*max(s.y*.45,s.z)*(2.6*zNoc+.34*zJede*step(zAuto.x,11.));
          povlak=1.;
        }
        else if(povrch==3) kov=.42;
        else if(povrch==4) { kov=.42; zar=lampa(2.1,celem); }
        else if(povrch==6) {
          vec4 s=svitilna(vColor.rgb);
          diffuseColor.rgb=s.rgb;
          povlak=1.4;
          // Odrazky v nárazníku samy nesvítí.
          zar=vec3(.97,.03,.006)*max(0.,s.a)*step(.48,zPoloha.y)*(.8*zNoc+1.9*zStav.y);
        }
        else if(povrch==17) povlak=1.;
        if(povrch==17 || (povrch==4||povrch==60||povrch==64||povrch==6) && abs(zPoloha.x)>zObalka.x*.8 && zPoloha.y>.5)
          zar+=vec3(1.9,.63,.02)*zStav.z;`)
      .replace('#include <normal_fragment_maps>',`
        if(povrch==62 || povrch==59 || povrch==60) {
          // Zaoblené hrany ramen a dno misky jen ohnou normálu, tvar zůstává plochý.
          if(povrch!=62) normal=normalize(normal*.35+zKolem.xyz);
          vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition), u=cross(b,normal), v=cross(normal,a);
          float d=dot(a,u);
          normal=normalize(abs(d)*normal-sign(d)*clamp(dFdx(vyska)*u+dFdy(vyska)*v,-abs(d),abs(d)));
        }`)
      .replace('#include <specularmap_fragment>','float specularStrength=povrch==0 ? .12 : 1.+kov*9.;')
      .replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
        if(povrch==0) material.specularShininess=14.;
        else if(kov>0.) material.specularShininess=90.;
        material.diffuseColor*=1.-kov;`)
      .replace('#include <aomap_fragment>',ztlumUlici)
      .replace('#include <envmap_fragment>',`
        outgoingLight+=zar;
        if(povlak>0. || kov>0.) {
          vec3 zrak=normalize(vViewPosition)*mat3(viewMatrix), ven=normal*mat3(viewMatrix);
          float sikmo=pow(1.-clamp(dot(ven,zrak),0.,1.),4.4);
          // Skutečná obloha je proti stínu ulice jasnější, než ji ukáže obrazovka.
          vec3 obraz=okoliSkla(zMisto.xyz,ven,reflect(-zrak,ven))*(1.-.6*zUlice.y)*1.35;
          if(kov>0.) outgoingLight+=(povrch==59 || povrch==60 ? vec3(.5) : diffuseColor.rgb)*obraz*(kov+(1.-kov)*sikmo)*1.4;
          if(povrch==59 || povrch==60) {
            // Nad vnitřkem leží hladký kryt a zrcadlí ulici po svém.
            ven=normalize(vNormal)*mat3(viewMatrix);
            sikmo=pow(1.-clamp(dot(ven,zrak),0.,1.),4.4);
            obraz=okoliSkla(zMisto.xyz,ven,reflect(-zrak,ven))*(1.-.6*zUlice.y)*1.35;
          }
          if(povlak>0.) {
            if(povrch==7) outgoingLight=mix(outgoingLight,okoliSkla(zMisto.xyz,-zrak,-zrak),pruzor);
            // Metalický podklad pod čirým lakem vrací kus oblohy ve své barvě.
            else if(povrch==5) outgoingLight+=diffuseColor.rgb*obraz*.22;
            outgoingLight=mix(outgoingLight,obraz,min(1.,povrch==7 ? .1+.9*sikmo : (.06+.94*sikmo)*povlak));
          }
        }`);
  };
  return mat;
}

// Síť se stejnými vstupy jako kreslená: matice, fáze kol, stáří, znak a provoz.
// Sklad drží vrcholy společné pro jedoucí a zaparkovaná auta jedné krajiny.
export function vuzZModelu(T,{typ,druh,podoba,pocet,cas,noc,vlevo,stat,daleko=false,svetla=svetlaUlice(T),sklad}) {
  const v=tvarVozu(druh,podoba,daleko,stat);
  let data=sklad?.get(v);
  if(!data) {
    data={index:new T.BufferAttribute(v.index,1),
      position:new T.BufferAttribute(v.position,3),
      normal:new T.BufferAttribute(v.normal,4,true),
      color:new T.BufferAttribute(v.color,4,true),
      kloub:new T.BufferAttribute(v.kloub,4),
      povrchZ:new T.BufferAttribute(v.povrchZ,1)};
    sklad?.set(v,data);
  }
  const geo=new T.BufferGeometry(), {index,...vrcholy}=data;
  geo.setIndex(index);
  for(const [jm,a] of Object.entries(vrcholy)) geo.setAttribute(jm,a);
  geo.setAttribute('provozZ',new T.InstancedBufferAttribute(new Float32Array(pocet*4),4).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('zivot',new T.InstancedBufferAttribute(new Float32Array(pocet*3),3).setUsage(T.DynamicDrawUsage));
  const [L,W,H]=v.rozmery, [k0,k1,dole,nahore,sedi]=v.kabina, stoji=typ==='stani', bus=druh==='minibus';
  // Skříňová dodávka má za sedadly plnou stěnu, skrz vidět není.
  const kabina=new T.Vector4(k0,k1,dole,druh==='dodavka'?dole:nahore);
  const misto=new T.Vector4((vlevo?1:-1)*W*.208,nahore-.2,sedi,stoji ? -1 : bus ? 1 : 0);
  const kolo={value:v.pomer};
  const mat=material(T,{cas,noc,misto,kabina,svetla,obalka:new T.Vector3(W/2,H/2,L/2),kolo,jede:stoji?0:1});
  const sit=new T.InstancedMesh(geo,mat,pocet);
  sit.onBeforeRender=srovnejPocatek(T);
  sit.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  sit.customDepthMaterial.customProgramCacheKey=mat.customProgramCacheKey;
  sit.customDepthMaterial.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{zCas:cas,zKolo:kolo});
    shader.vertexShader=kolemOsy+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      mat3 zOsa=kolemOsy();
      ${pohyb}`);
  };
  sit.castShadow=sit.receiveShadow=true;
  sit.count=0;
  sit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  Object.assign(sit.userData,{podoba,polomerKola:v.r,kolo});
  return sit;
}

// Auto pod řidičem. Kola se otáčejí podle skutečného poloměru modelu a osvětlení
// se po přejezdu do sousedního výřezu vezme z nové krajiny.
export function vuzRidice(T,vuz,typ,cas,noc) {
  const {svetla,obnov}=svetlaRidice(T);
  const podoba=podobaVozu(vuz.druh,vuz.barva,vuz.stari);
  const sit=vuzZModelu(T,{typ,druh:vuz.druh,podoba,pocet:1,cas,noc,vlevo:vuz.vlevo,stat:vuz.stat,svetla});
  const puvodni=sit.onBeforeRender;
  sit.userData.kolo.value=1;
  sit.count=1;
  sit.onBeforeRender=(...v)=>{ puvodni(...v); obnov(); };
  return sit;
}
