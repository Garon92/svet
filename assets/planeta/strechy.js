// Nepravidelné půdorysy, věže a báně. Souřadnice jsou [x,z,výška nad okapem].
// Jediná síť pro vykreslení, pohyb i vrstvu původu. Po zániku domu se uvolní.
import { ShapeUtils, Vector2 } from '../vendor/three-187/three.core.js';
import { krov, stityKrovu, hrebenKrovu } from './krov.js?v=423d6fd3';

const ulozene = new WeakMap();
// Rozvržený krov se počítá z obrysu a uložených voleb. Při stavbě domu ho čte víc míst za sebou,
// pamatovat si stačí poslední.
let posledni, rozvrzeny;
export function krovDomu(d) {
  if (posledni!==d) { rozvrzeny=krov(d.p,d.krov); posledni=d; }
  return rozvrzeny;
}
export const sklonKrovu = d => d.hreben/krovDomu(d).rozpon;
// Svahy všech krovů drží jediné pole čísel na dům, jinak by deset tisíc střech zabralo stovky
// megabajtů. Každý svah: počet vrcholů, výška nad okapem jako h + hx·x + hz·z a vrcholy obrysu.
const svahyDomu = new WeakMap(), hrebeny = new WeakMap();
export function ulozKrov(d,k) {
  const m=d.hreben/k.rozpon, {c,s}=k.z, ven=[];
  for (const {telo,r:[a,b,e]} of k.plochy) {
    ven.push(telo.length,m*e,m*(a*c-b*s),m*(a*s+b*c));
    for (const [u,v] of telo) ven.push(u*c-v*s,u*s+v*c);
  }
  svahyDomu.set(d,ven);
  hrebeny.set(d,hrebenKrovu(k).flatMap(({bod,typ})=>[...bod,typ]));
  return ven;
}
// Hřeben hlavní hmoty: x, z a druh konce, dvakrát.
export function hrebenDomu(d) {
  if (!hrebeny.has(d)) ulozKrov(d,krovDomu(d));
  return hrebeny.get(d);
}
export const svahyKrovu = d => svahyDomu.get(d) || ulozKrov(d,krovDomu(d));
// Hrany půdorysu, nad kterými stojí štít.
export function hranyStitu(d) {
  const k=krovDomu(d);
  return k.stitove ??= new Set(stityKrovu(k).flatMap(s=>s.hrany));
}
// Výška krovu nad okapem, mimo střechu nula.
function vyskaKrovu(d,x,z) {
  const a=svahyKrovu(d);
  let nej=0;
  for (let i=0;i<a.length;) {
    const n=a[i], od=i+4, konec=od+2*n, h=a[i+1]+a[i+2]*x+a[i+3]*z;
    i=konec;
    if (h<=nej) continue;
    let strana=0, uvnitr=true;
    for (let j=od,k=konec-2;j<konec && uvnitr;k=j,j+=2) {
      const s=(a[j]-a[k])*(z-a[k+1])-(a[j+1]-a[k+1])*(x-a[k]);
      if (Math.abs(s)<1e-7) continue;
      if (strana && s*strana<0) uvnitr=false; else strana=s;
    }
    if (uvnitr) nej=h;
  }
  return nej;
}
const kriz = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1]);
const delka2 = (a,b) => (a[0]-b[0])**2 + (a[1]-b[1])**2;
const hrana = (i,j) => i>j ? i*65536+j : j*65536+i;

// Earcut může ve starém městském bloku vytvořit dlouhé úzké trojúhelníky.
// Ve vypuklém čtyřúhelníku preferujeme kratší úhlopříčku. Nikdy neměníme
// obrys, vnitřní prstence ani strany použité jen jedním trojúhelníkem.
function zkratDiagonaly(p, troj) {
  for (let k=0; k<4; k++) {
    const okraje = new Map(), zmena = new Set();
    for (const t of troj) {
      for (let i=0; i<3; i++) {
        const a=t[i], b=t[(i+1)%3], c=t[(i+2)%3];
        const id=hrana(a,b), soused=okraje.get(id);
        if (!soused) { okraje.set(id,{t,c}); continue; }
        if (zmena.has(soused.t)) continue;
        const d=soused.c;
        if (delka2(p[c],p[d]) >= delka2(p[a],p[b])*.99 ||
            kriz(p[c],p[d],p[a])*kriz(p[c],p[d],p[b]) >= -1e-8) continue;
        t[0]=a; t[1]=d; t[2]=c;
        soused.t[0]=b; soused.t[1]=c; soused.t[2]=d;
        zmena.add(t);
        zmena.add(soused.t);
        break;
      }
    }
    if (!zmena.size) break;
  }
}

// Výška hřebene roste se vzdáleností od okapu včetně hran dvora.
// U každé vnitřní hrany uložíme jediný společný vrchol pro oba svahy.
function hrebety(d, vloz) {
  const prstence = [d.p,...(d.diry || [])];
  const [vne,...uvnitr] = prstence.map(r => r.map(([x,z]) => new Vector2(x,z)));
  const troj = ShapeUtils.triangulateShape(vne,uvnitr);
  const p = prstence.flat().map(([x,z])=>[x,z,0]);
  zkratDiagonaly(p,troj);
  const hrany = new Map(), vysky = [];
  for (const t of troj) for (let k=0; k<3; k++) {
    const a=t[k], b=t[(k+1)%3], id=hrana(a,b);
    if (!hrany.has(id)) { hrany.set(id,null); continue; }
    const x=(p[a][0]+p[b][0])/2, z=(p[a][1]+p[b][1])/2;
    let dist=Infinity;
    for (const r of prstence) for (let i=0,j=r.length-1;i<r.length;j=i++) {
      const [u,v]=r[i], dx=r[j][0]-u, dz=r[j][1]-v;
      const f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz || 1)));
      dist=Math.min(dist,(x-u-f*dx)**2+(z-v-f*dz)**2);
    }
    const m=[x,z,Math.sqrt(dist)];
    vysky.push(m[2]);
    hrany.set(id,m);
  }
  vysky.sort((a,b)=>a-b);
  const hloubka=Math.max(.15,vysky[Math.floor(vysky.length*.83)] || 1);
  for (const m of hrany.values()) if (m) {
    const pomer=Math.min(1,m[2]/hloubka);
    m[2]=d.hreben*(d.modelStrechy==='mansard' ? 1-(1-pomer)**2 : pomer);
  }
  for (const t of troj) {
    const m = t.map((a,i)=>hrany.get(hrana(a,t[(i+1)%3])));
    const vrcholy = m.filter(Boolean).length;
    if (vrcholy===3) {
      for (let i=0;i<3;i++) vloz(p[t[i]],m[i],m[(i+2)%3]);
      vloz(...m);
    } else if (vrcholy===2) {
      const i=m.indexOf(null), j=(i+1)%3, k=(i+2)%3;
      vloz(p[t[i]],p[t[j]],m[j]);
      vloz(p[t[i]],m[j],m[k]);
      vloz(p[t[k]],m[k],m[j]);
    } else if (vrcholy===1) {
      const i=m.findIndex(Boolean), j=(i+1)%3, k=(i+2)%3;
      vloz(p[t[i]],m[i],p[t[k]]);
      vloz(m[i],p[t[j]],p[t[k]]);
    } else {
      const [a,b,c] = t.map(k=>p[k]);
      const stred = [(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,d.hreben];
      vloz(a,b,stred); vloz(b,c,stred); vloz(c,a,stred);
    }
  }
}

const tvary = {
  dome: [[.97,.25],[.84,.54],[.58,.81],[.26,.96]],
  onion: [[.98,.22],[.88,.42],[.61,.56],[.28,.67],[.13,.77],[.065,.91]],
  // Vysoká měděná báň s lucernou. Pásy 4 jsou pozlacené, 5 jsou
  // obloukové otvory mezi sloupky. Profil vychází z výšky horního dílu.
  // Hladká báň velkého chrámu, táž s kamennou lucernou a baculatá cibule.
  // Lucerna zabírá horní třetinu celé výšky. Cibule přesahuje svůj krček.
  kupole: [[.985,.174],[.94,.342],[.866,.5],[.766,.643],[.643,.766],[.5,.866],[.342,.94],[.174,.985]],
  kupoleLucerna: [[.99,.09],[.955,.205],[.885,.32],[.78,.425],[.64,.515],[.47,.588],[.3,.635],[.208,.654],
    [.172,.662],[.16,.835,5],[.206,.842],[.198,.856],[.13,.905],[.055,.945],[.045,.965,4],[.02,.975,4]],
  cibule: [[.93,.02],[1.06,.13],[1.12,.26],[1.08,.4],[.93,.54],[.68,.66],[.4,.765],[.19,.85],[.075,.92],[.035,.945,4]],
  lucerna: [[.984,.019,4],[.88,.114],[.71,.168],[.486,.213],
    [.467,.227,4],[.455,.384,5],[.50,.393,4],[.61,.438],
    [.65,.486],[.61,.525],[.44,.55],[.29,.587],[.24,.607,4],
    [.227,.712,5],[.284,.731,4],[.325,.76],[.276,.793],
    [.128,.835],[.043,.886],[.093,.904,4],[.051,.925,4],[.019,.946]],
  jehlan: [[.67,.08],[.34,.57],[.21,.63],[.18,.72]],
  mansarda: [[.61,.77]],
  // Kruhový pavilon. Vyložené okraje kryjí tmavé dřevěné bubny.
  // Oproti ostatním tvarům má v půdorysu i dvojici skutečných převisů.
  pagoda: [[.993,.011,4],[.921,.026],[.796,.088],[.675,.169],[.619,.243],
    [.616,.281,3],[.613,.303,4],[.61,.327,3],[.834,.353,3],
    [.839,.368,4],[.77,.381],[.653,.409],[.498,.469],[.436,.534],
    [.433,.577,3],[.429,.598,4],[.425,.62,3],[.613,.649,3],
    [.62,.663,4],[.52,.679],[.357,.735],[.22,.813],[.105,.897],
    [.063,.91,4],[.054,.924,4],[.048,.965,4],[.022,.98,4]],
};
// Báň s malovaným vzorem má tytéž obrysy, jen víc prstenců, aby pruhy nebyly zubaté.
tvary.malovana=[[1,0],...tvary.cibule.slice(0,-1)].flatMap(([r,h],i,a)=>{
  if(!i) return [];
  const [q,g]=a[i-1];
  return [[(q+r)/2,(g+h)/2],[r,h]];
});
tvary.malovana.push([.035,.945,4]);
const zlataSpicka=new Set(['cibule','malovana']);

// Dvojice vodorovných řezů valby. Kratší hrany tvoří boky, délka
// hřebene vychází ze skutečné šířky křídel. Týž postup umí mansardu
// s lomeným sklonem i pultovou střechu s jediným spádem.
export function rohy(d) {
  return Array.from({length:4},(_,i)=>d.p[(d.osa+i)%4]);
}
const vzdalenost=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mezi=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// U víceboké lodi nebo lichoběžníkového odkapu určuje výšku jediná
// souřadnice kolmá na hřeben. Zachováme i krátké hrany závěru a štít
// skutečně vyplní prostor mezi římsou a svahy až k hřebeni.
export function sikmyPrurez(b,celek,m2) {
  const p=b.p, pult=b.tvar==='skillion';
  if(p.length>32 || b.diry?.length || !pult && b.tvar!=='gabled' && b.tvar!=='round') return;
  let nx=0, nz=0, l=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const r=vzdalenost(p[i],p[j]);
    if(r<=l) continue;
    l=r; nx=(p[i][1]-p[j][1])/l; nz=(p[j][0]-p[i][0])/l;
  }
  if(l<.2) return;
  if(Number.isFinite(b.smerStrechy)) {
    nx=-Math.sin(b.smerStrechy*Math.PI/180);
    nz=Math.cos(b.smerStrechy*Math.PI/180);
  } else {
    if(b.orientaceStrechy==='across') [nx,nz]=[-nz,nx];
    if(pult && celek) {
      let sum=0;
      for(const [x,z] of p) sum+=(x-celek.x)*nx+(z-celek.z)*nz;
      if(sum>0) { nx=-nx; nz=-nz; }
    }
  }
  let a=Infinity,bx=-Infinity,c=Infinity,d=-Infinity;
  for(const [x,z] of p) {
    const u=x*nx+z*nz,v=x*nz-z*nx;
    a=Math.min(a,u); bx=Math.max(bx,u);
    c=Math.min(c,v); d=Math.max(d,v);
  }
  if(bx-a<.25 || !pult && m2<(bx-a)*(d-c)*.76) return;
  return [nx,nz,a,bx-a];
}

function profilStitu(d) {
  const [nx,nz,min,delka]=d.svah;
  const v=d.hreben, sedlo=d.modelStrechy==='sedloSlozene';
  const valena=d.modelStrechy==='valena';
  const body=d.p.map(([x,z])=>{
    const u=Math.max(0,Math.min(1,(x*nx+z*nz-min)/delka));
    return [x,z,v*(valena ? 4*u*(1-u) : sedlo ? 1-Math.abs(2*u-1) : u),u];
  });
  return {body, sedlo, valena};
}

function vrcholNaHrebeni(a,b,hreben) {
  const t=(.5-a[3])/(b[3]-a[3]);
  return [...mezi(a,b,t),hreben,.5];
}
// Všechny trojúhelníky i štíty rozdělíme ve stejných rovinách.
// Díky tomu valená střecha sleduje i seříznuté rohy haly.
const pasu=12;
function rezKlenby(a,b,u,h){
  return [...mezi(a,b,(u-a[3])/(b[3]-a[3])),4*h*u*(1-u),u];
}
function valenaStrecha(p,h,vloz){
  for(let k=1;k<pasu;k++){
    const u=k/pasu;
    if(p.every(t=>t[3]>=u)) continue;
    if(p.every(t=>t[3]<=u)) break;
    const leva=[],prava=[];
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[j],b=p[i];
      if((a[3]-u)*(b[3]-u)<0){
        const q=rezKlenby(a,b,u,h);
        leva.push(q); prava.push(q);
      }
      if(b[3]<=u) leva.push(b);
      if(b[3]>=u) prava.push(b);
    }
    for(let i=2;i<leva.length;i++) vloz(leva[0],leva[i-1],leva[i]);
    p=prava;
  }
  for(let i=2;i<p.length;i++) vloz(p[0],p[i-1],p[i]);
}
function sikmeSvahy(d,vloz) {
  const {body,sedlo,valena}=profilStitu(d);
  const troj=ShapeUtils.triangulateShape(d.p.map(([x,z])=>new Vector2(x,z)),[]);
  for(const t of troj) {
    const [a,b,c]=t.map(i=>body[i]);
    if(valena){ valenaStrecha([a,b,c],d.hreben,vloz); continue; }
    if(!sedlo || Math.min(a[3],b[3],c[3])>=.5 || Math.max(a[3],b[3],c[3])<=.5) {
      vloz(a,b,c); continue;
    }
    const leva=[], prava=[];
    for(let i=0,j=2;i<3;j=i++) {
      const e=body[t[j]], f=body[t[i]];
      if((e[3]-.5)*(f[3]-.5)<0) {
        const q=vrcholNaHrebeni(e,f,d.hreben);
        leva.push(q); prava.push(q);
      }
      if(f[3]<=.5) leva.push(f);
      if(f[3]>=.5) prava.push(f);
    }
    for(const p of [leva,prava]) for(let i=2;i<p.length;i++) vloz(p[0],p[i-1],p[i]);
  }
}

// Hrany složitějšího půdorysu, nad kterými stojí celý štít s vrcholem poblíž středu.
export function celeStity(d) {
  const {body,sedlo}=profilStitu(d), v=[];
  if(sedlo) for(let i=0,j=body.length-1;i<body.length;j=i++) {
    const a=body[j], b=body[i], t=(.5-a[3])/(b[3]-a[3]);
    if((a[3]-.5)*(b[3]-.5)<0 && a[2]<.3 && b[2]<.3 && t>.4 && t<.6) v.push([a,b]);
  }
  return v;
}

// Svislé plochy jsou pouze stěny. Kolizní síť nad půdorysem je neobsahuje.
export function vyplneStitu(d,vloz) {
  const {body,sedlo,valena}=profilStitu(d);
  function pas(a,b) {
    const spodni=p=>[p[0],p[1],0,p[3]];
    if(a[2]>.0001) vloz(spodni(a),a,b);
    if(b[2]>.0001) vloz(b,spodni(b),spodni(a));
  }
  for(let i=0,j=body.length-1;i<body.length;j=i++) {
    const a=body[j], b=body[i];
    if(valena){
      let posledni=a;
      for(let k=1;k<pasu;k++){
        const u=(b[3]>a[3] ? k : pasu-k)/pasu;
        if((a[3]-u)*(b[3]-u)>=0) continue;
        const q=rezKlenby(a,b,u,d.hreben);
        pas(posledni,q);
        posledni=q;
      }
      pas(posledni,b);
    } else if(sedlo && (a[3]-.5)*(b[3]-.5)<0) {
      const q=vrcholNaHrebeni(a,b,d.hreben);
      pas(a,q); pas(q,b);
    } else pas(a,b);
  }
}
function valba(d,vloz) {
  const [a,b,c,e]=rohy(d), v=d.hreben;
  const delka=vzdalenost(a,b)+vzdalenost(e,c), sirka=vzdalenost(a,e)+vzdalenost(b,c);
  const k=Math.min(.46,.51*sirka/delka);
  const levy=mezi(a,e,.5), pravy=mezi(b,c,.5);
  const x=[...mezi(levy,pravy,k),v], z=[...mezi(pravy,levy,k),v];
  let p=[a,b,c,e].map(([x,z])=>[x,z,0]);
  if (d.modelStrechy==='pult') {
    p[2][2]=p[3][2]=v;
    vloz(p[0],p[1],p[2]); vloz(p[2],p[3],p[0]);
    return;
  }
  if (d.modelStrechy==='mansardaHreben') {
    const druha=p.map((q,i)=>[...mezi(q,i===0 || i===3 ? x : z,.36),v*.72]);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      vloz(p[i],p[j],druha[j]); vloz(p[i],druha[j],druha[i]);
    }
    p=druha;
  }
  vloz(p[0],p[1],x); vloz(p[1],z,x);
  vloz(p[1],p[2],z);
  vloz(p[2],p[3],z); vloz(p[3],x,z);
  vloz(p[3],p[0],x);
}

// Vikýř vyřízneme přímo do svahu. Spodek pod oknem ani stěna pod stříškou
// nezůstává překrytá původním trojúhelníkem. Hráč stojí na stejném povrchu.
// Čtvrtá a pátá složka vrcholu jsou lokální souřadnice zaskleného čela.
function podkrovi(d,vloz) {
  const [a,b,c,e]=rohy(d);
  const L=mezi(a,e,.5), R=mezi(b,c,.5), h=d.hreben;
  const delka=vzdalenost(L,R);
  const pocet=Math.min(4,Math.max(1,Math.floor(delka/5.6)));
  const pul=Math.min(.11,.88/delka);
  const hmota=(a,b,c,e,k)=>{vloz(a,b,c,k);vloz(c,e,a,k);};
  function svah(a,b,oken) {
    const bod=(x,y,v=y)=>[...mezi(mezi(a,b,x),mezi(L,R,x),y),h*v];
    const plocha=(l,r,y,z)=>hmota(bod(l,y),bod(r,y),bod(r,z),bod(l,z));
    let zacatek=0;
    for (let j=0;j<oken;j++) {
      const stred=(j+.5)/oken, l=stred-pul, r=stred+pul;
      const odkud=.21, kam=odkud+Math.min(.48,1.79/h);
      plocha(zacatek,l,0,1); plocha(l,r,0,odkud); plocha(l,r,kam,1);
      const vyska=kam-.046;
      const x=[...bod(l,odkud),0,0], z=[...bod(r,odkud),1,0];
      const u=[...bod(l+pul*.045,odkud+.02,vyska),0,1], v=[...bod(r-pul*.045,odkud+.02,vyska),1,1];
      const m=bod(l,kam), n=bod(r,kam);
      hmota(x,z,v,u,2);
      vloz(x,u,m,1); vloz(z,v,n,1);
      hmota(u,v,n,m);
      zacatek=r;
    }
    plocha(zacatek,1,0,1);
  }
  svah(a,b,pocet);
  svah(e,c,d.styl>.68 ? pocet : 0);
}

// Trojúhelníky krovu. Ke každému vrcholu patří místo na svahu v metrech: podél okapu a od okapu
// nahoru, řady tašek tak leží na každé ploše správně.
function sitKrovu(d,vloz) {
  const a=svahyKrovu(d), cx=(d.x0+d.x1)/2, cz=(d.z0+d.z1)/2;
  for (let i=0;i<a.length;) {
    const [n,h,hx,hz]=[a[i],a[i+1],a[i+2],a[i+3]], l=Math.hypot(hx,hz) || 1, sikmo=Math.sqrt(1+l*l)/l, body=[];
    for (let j=i+4;j<i+4+2*n;j+=2) {
      const x=a[j], z=a[j+1], y=h+hx*x+hz*z;
      body.push([x,z,y,(hx*(z-cz)-hz*(x-cx))/l,y*sikmo]);
    }
    for (let j=2;j<n;j++) vloz(body[0],body[j-1],body[j],6);
    i+=4+2*n;
  }
}

export function sitStrechy(d) {
  if (ulozene.has(d)) return ulozene.get(d);
  const troj = [];
  function vloz(a,b,c,material) {
    const s = kriz(a,b,c);
    if (Math.abs(s)>1e-8) {
      const t=s<0 ? [a,b,c] : [b,a,c];
      if (material) t.material=material;
      troj.push(t);
    }
  }
  const profil = d.lucerna ? tvary.lucerna : tvary[d.bane || d.modelStrechy];
  if (d.krov) { sitKrovu(d,vloz); return troj; }
  if (d.svah) sikmeSvahy(d,vloz);
  else if (d.modelStrechy==='vikyre') podkrovi(d,vloz);
  else if (d.osa!=null) valba(d,vloz);
  else if (profil) {
    const x=(d.x0+d.x1)/2, z=(d.z0+d.z1)/2;
    let rada=d.p.map(([u,v])=>[u,v,0]);
    for (const [r,h,material] of profil) {
      const vyssi=d.p.map(([u,v])=>[x+(u-x)*r, z+(v-z)*r, h*d.hreben]);
      for (let i=0, j=rada.length-1; i<rada.length; j=i++) {
        if(material===5) {
          const a=[...rada[j],0,0], b=[...rada[i],1,0];
          const c=[...vyssi[i],1,1], e=[...vyssi[j],0,1];
          vloz(a,b,c,material); vloz(a,c,e,material);
          continue;
        }
        // U vysokých středoevropských věží přidáme na obvodu stylizované
        // fiály. Jejich základna vyplňuje právě jeden původní lichoběžník.
        if (d.fialy && i%2===0 && (r===.67 || r===.21)) {
          const prstenec=[rada[j],rada[i],vyssi[i],vyssi[j]];
          const a=(rada[j][0]+vyssi[i][0]+rada[i][0]+vyssi[j][0])*.25;
          const b=(rada[j][1]+vyssi[i][1]+rada[i][1]+vyssi[j][1])*.25;
          const vrchol=[a,b,d.hreben*(h+(r===.67 ? .315 : .16))];
          const sokl=prstenec.map(([u,v])=>[a+(u-a)*.64,b+(v-b)*.64,d.hreben*(h+.033)]);
          for (let k=0;k<4;k++) {
            const l=(k+1)%4;
            vloz(prstenec[k],prstenec[l],sokl[l]);
            vloz(prstenec[k],sokl[l],sokl[k]);
            vloz(sokl[k],sokl[l],vrchol);
          }
          continue;
        }
        vloz(rada[j],rada[i],vyssi[i],material);
        vloz(rada[j],vyssi[i],vyssi[j],material);
      }
      rada=vyssi;
    }
    const spicka=[x,z,d.hreben];
    for (let i=0,j=rada.length-1; i<rada.length; j=i++) vloz(rada[j],rada[i],spicka,d.modelStrechy==='pagoda' || d.lucerna || zlataSpicka.has(d.bane) ? 4 : 0);
  } else hrebety(d,vloz);
  ulozene.set(d,troj);
  return troj;
}

// Krajní meze trojúhelníků po čtyřech číslech. Dotaz na výšku podle nich přeskočí skoro celou
// střechu, milimetr navíc pokryje toleranci na hranách.
const kraje = new WeakMap();
function krajeSite(sit) {
  let m = kraje.get(sit);
  if (!m) {
    m = new Float64Array(4*sit.length);
    sit.forEach(([a,b,c],i) => m.set([Math.min(a[0],b[0],c[0])-.001,Math.max(a[0],b[0],c[0])+.001,Math.min(a[1],b[1],c[1])-.001,Math.max(a[1],b[1],c[1])+.001],4*i));
    kraje.set(sit,m);
  }
  return m;
}

export function vyskaStrechy(d,x,z) {
  if (d.krov) return vyskaKrovu(d,x,z);
  const v=[x,z];
  // U převisů leží první průsečík shora na nejvyšším prstenci.
  const sit=sitStrechy(d), m=krajeSite(sit), shora=d.modelStrechy==='pagoda' || d.lucerna || zlataSpicka.has(d.bane);
  for (let i=0;i<sit.length;i++) {
    const k=shora ? sit.length-1-i : i;
    if (x<m[4*k] || x>m[4*k+1] || z<m[4*k+2] || z>m[4*k+3]) continue;
    const [a,b,c]=sit[k];
    const s=kriz(a,b,c), u=kriz(v,b,c)/s, t=kriz(a,v,c)/s;
    if (u>=-1e-7 && t>=-1e-7 && u+t<=1+1e-7) return u*a[2]+t*b[2]+(1-u-t)*c[2];
  }
  return 0;
}
