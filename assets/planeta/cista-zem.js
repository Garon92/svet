// Čistá zem mezi domy. Letecká fotka na ní má stíny ze dne focení a kus střech a zdí, které
// se na snímku naklonily stranou. Hra má vlastní slunce i domy, obojí by tam tedy bylo dvakrát
// a země by zůstala černá. Podle výškové mapy najdeme, kam ten den svítilo slunce, stín
// zesvětlíme na barvu osvětlené země a pod střechy doplníme barvu z okolí.
import { PUL } from './vyskova-mapa.js?v=bfd31c0c';
import { linearni, obrazovkove, zpetOdstin } from './letecky-mapa.js?v=bfd31c0c';

const RAD = Math.PI/180, JAS = [.2126,.7152,.0722];
// Od jaké shody stínů s tmavou zemí směru slunce věříme.
const SHODA = .07;
// Krytí výsledku: 0 je místo pod střechou, 255 místo bez snímku. Mezi nimi stojí, kolik světla
// proti osvětlené zemi mělo místo na snímku, celé světlo má hodnotu PLNE.
const PLNE = 247;
const hladce = (a,b,x) => { const t = Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
const jasBarvy = (b,o) => JAS[0]*linearni[b[o]|0]+JAS[1]*linearni[b[o+1]|0]+JAS[2]*linearni[b[o+2]|0];

// Strop stínu: pro každý bod výška, pod kterou na něj ze směru (sx,sz) slunce nesvítí.
// Postupuje se po řadách od slunce, každá vezme strop předchozí o kousek níž.
export function stropStinu(V,n,krok,sx,sz,sklon,S=new Float32Array(n*n)) {
  S.set(V);
  const podel = Math.abs(sx)>=Math.abs(sz), hlavni = podel ? sx : sz, a = podel ? 1 : n, b = podel ? n : 1;
  const posun = (podel ? sz : sx)/Math.abs(hlavni), pokles = krok*Math.hypot(1,posun)*sklon, cely = Math.floor(posun), f = posun-cely;
  const kr = hlavni>0 ? -1 : 1, od = Math.max(0,-cely), po = Math.min(n,n-cely-1);
  for(let q=hlavni>0 ? n-2 : 1;q>=0 && q<n;q+=kr) {
    for(let r=od,k=q*a+od*b,z=(q-kr)*a+(od+cely)*b;r<po;r++,k+=b,z+=b) {
      const s = S[z]*(1-f)+S[z+b]*f-pokles;
      if(s>S[k]) S[k] = s;
    }
  }
  return S;
}

// Kde na obloze stojí slunce v dané šířce: deklinace podle roku, hodinový úhel podle dne.
export function polohaSlunce(sirka,dekl,hod) {
  const f = sirka*RAD, d = dekl*RAD, h = hod*RAD;
  return [Math.atan2(-Math.cos(d)*Math.sin(h),Math.cos(f)*Math.sin(d)-Math.sin(f)*Math.cos(d)*Math.cos(h)),
    Math.asin(Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(h))];
}
// Čtvercový kus buněk s d× hrubším krokem: výšky a logaritmus jasu volné země, jinde NaN.
function kHledani({V,Z,B,W,n,krok},d,od,kolik) {
  const m = kolik/d, v = new Float32Array(m*m), z = new Float32Array(m*m), L = new Float32Array(m*m).fill(NaN);
  let zeme = 0, domu = 0;
  for(let j=0,k=0;j<m;j++) for(let i=0;i<m;i++,k++) {
    const roh = (od+j*d)*n+od+i*d, stred = roh+(d>>1)*(n+1);
    v[k] = V[stred]; z[k] = Z[stred];
    if(v[k]-z[k]>1.5) domu++;
    let s = 0, p = 0;
    for(let b=0;b<d;b++) for(let a=0;a<d;a++) { const o = roh+b*n+a; if(W[o]) { s += jasBarvy(B,3*o); p++; } }
    if(2*p>d*d) { L[k] = Math.log(s/p+.01); zeme++; }
  }
  return {v,z,L,m,krok:krok*d,S:new Float32Array(m*m),dost:domu>.06*m*m && zeme>.15*m*m};
}
// Směr slunce ve chvíli focení: zkoušejí se polohy, které v té šířce mohou nastat, a vyhraje ta,
// jejíž stíny domů nejlíp sednou na tmavou zem. Fotí se od dopoledne do krátce po poledni.
export function slunceFotky(b,sirka) {
  function skore({v,z,L,m,krok,S},dekl,hod) {
    const [azimut,vyska] = polohaSlunce(sirka,dekl,hod);
    if(vyska<.3) return null;
    stropStinu(v,m,krok,Math.sin(azimut),-Math.cos(azimut),Math.tan(Math.min(vyska,1.5)),S);
    let a = 0, na = 0, c = 0, nc = 0, cc = 0;
    for(let k=0;k<L.length;k++) { const l = L[k]; if(l!==l) continue; c += l; cc += l*l; nc++; if(S[k]>z[k]+.5) { a += l; na++; } }
    if(na<60 || nc-na<200) return null;
    const rozptyl = Math.sqrt(Math.max(1e-6,cc/nc-(c/nc)**2)), rozdil = (c-a)/(nc-na)-a/na;
    const bezne = 1-.012*Math.max(0,hod-24)-.012*Math.max(0,-36-hod);
    return {dekl,hod,azimut,vyska,skore:bezne*rozdil/rozptyl*Math.sqrt(na*(nc-na))/nc};
  }
  const hrube = kHledani(b,2,0,b.n);
  let nej = null;
  for(let d=-22;d<=22;d+=11) for(let h=-48;h<=36;h+=12) { const s = skore(hrube,d,h); if(s && !(nej?.skore>=s.skore)) nej = s; }
  if(!nej) return null;
  // Přesný směr stačí najít uprostřed výřezu, pokud tam stojí dost domů.
  const stred = kHledani(b,1,b.n/4,b.n/2), jemne = stred.dost ? stred : kHledani(b,1,0,b.n);
  nej = skore(jemne,nej.dekl,nej.hod) || nej;
  for(const o of [6,3,1.5]) for(let q=0,zmena=true;q<3 && zmena;q++) {
    zmena = false;
    for(const [e,f] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const s = skore(jemne,Math.max(-23.4,Math.min(23.4,nej.dekl+e*o)),Math.max(-52,Math.min(48,nej.hod+f*o)));
      if(s && s.skore>nej.skore) { nej = s; zmena = true; }
    }
  }
  return nej;
}

// Kam na snímku zasahuje střecha a zeď: půdorys a všechny jeho polohy cestou k posunuté střeše.
export function naklonDomu(domy,{n,krok,dx,dz}) {
  const M = new Uint8Array(n*n), X = [], a0 = dx/krok+n/2-.5, b0 = dz/krok+n/2-.5;
  function vypln(prstence,u,v) {
    let a = Infinity, b = -Infinity;
    for(const p of prstence) for(const [,z] of p) { if(z<a) a = z; if(z>b) b = z; }
    const j1 = Math.min(n-1,Math.floor(b/krok+b0+v));
    for(let j=Math.max(0,Math.ceil(a/krok+b0+v));j<=j1;j++) {
      const z = (j-b0-v)*krok;
      X.length = 0;
      for(const p of prstence) for(let i=0,k=p.length-1;i<p.length;k=i++) {
        const z1 = p[i][1], z2 = p[k][1];
        if((z1>z)!==(z2>z)) X.push((p[k][0]-p[i][0])*(z-z1)/(z2-z1)+p[i][0]);
      }
      if(X.length>2) X.sort((c,d)=>c-d); else if(X[0]>X[1]) X.reverse();
      for(let q=1;q<X.length;q+=2) {
        const i0 = Math.max(0,Math.ceil(X[q-1]/krok+a0+u)), i1 = Math.min(n-1,Math.floor(X[q]/krok+a0+u));
        for(let k=j*n+i0;k<=j*n+i1;k++) M[k] = 1;
      }
    }
  }
  for(const d of domy) {
    if(d.podchod) continue;
    const u = (d.naklon?.[0]||0)*d.vyska/krok, v = (d.naklon?.[1]||0)*d.vyska/krok, okraj = Math.hypot(u,v)+1;
    if(d.x1/krok+a0+okraj<0 || d.x0/krok+a0-okraj>n || d.z1/krok+b0+okraj<0 || d.z0/krok+b0-okraj>n) continue;
    const prstence = d.diry?.length ? [d.p,...d.diry] : [d.p], kroku = Math.ceil(okraj-1.5);
    vypln(prstence,0,0);
    if(kroku<1) continue;
    vypln(prstence,u,v);
    // Vysoká věž se nakloní o desítky bodů, tam stačí pruh za každou hranou.
    if(kroku<=d.p.length+2) for(let s=1;s<kroku;s++) vypln(prstence,u*s/kroku,v*s/kroku);
    else for(let i=0,k=d.p.length-1;i<d.p.length;k=i++) { const [a,b] = d.p[k], [c,e] = d.p[i], x = u*krok, z = v*krok; vypln([[[a,b],[c,e],[c+x,e+z],[a+x,b+z]]],0,0); }
  }
  return M;
}
// Rozšíří masku o r bodů do všech stran: nejdřív po řadách, potom po sloupcích.
export function rozsir(M,n,r=1) {
  let A = M;
  for(const [a,b] of [[1,n],[n,1]]) {
    const C = new Uint8Array(n*n);
    for(let j=0;j<n;j++) {
      for(let i=0,k=j*b,od=-1e9;i<n;i++,k+=a) { if(A[k]) od = i; if(i-od<=r) C[k] = 1; }
      for(let i=n-1,k=j*b+(n-1)*a,od=1e9;i>=0;i--,k-=a) { if(A[k]) od = i; if(od-i<=r) C[k] = 1; }
    }
    A = C;
  }
  return A;
}

// Doplní barvu do míst s nulovou váhou: váženým průměrem se zmenší až na jeden bod a cestou
// zpět si prázdná místa berou barvu z hrubší úrovně. „od“ vynechá nejjemnější úrovně, vyjde
// tedy hladký průměr okolí.
export function dopln(B,W,n,od=0) {
  const patra = [[B,W,n]];
  while(patra.at(-1)[2]>1) {
    const [b,w,m] = patra.at(-1), q = m>>1, c = new Float32Array(3*q*q), v = new Float32Array(q*q);
    for(let j=0;j<m;j++) for(let i=0,k=j*m,o0=(j>>1)*q;i<m;i++,k++) {
      const h = w[k];
      if(!h) continue;
      const o = (i>>1)+o0;
      v[o] += h; c[3*o] += h*b[3*k]; c[3*o+1] += h*b[3*k+1]; c[3*o+2] += h*b[3*k+2];
    }
    for(let o=0;o<v.length;o++) if(v[o]) { const h = 1/v[o]; c[3*o] *= h; c[3*o+1] *= h; c[3*o+2] *= h; v[o] = Math.min(1,v[o]); }
    patra.push([c,v,q]);
  }
  let [r,,m] = patra.at(-1);
  for(let u=patra.length-2;u>=0;u--) {
    const [b,w,s] = patra[u], c = new Float32Array(3*s*s);
    for(let j=0;j<s;j++) {
      const j0 = Math.max(0,(j-1)>>1)*m, j1 = Math.min(m-1,(j+1)>>1)*m, g = j&1 ? .25 : .75;
      for(let i=0,k=j*s;i<s;i++,k++) {
        const h = u<od ? 0 : w[k], K = 3*k;
        if(h>=1) { c[K] = b[K]; c[K+1] = b[K+1]; c[K+2] = b[K+2]; continue; }
        const i0 = Math.max(0,(i-1)>>1), i1 = Math.min(m-1,(i+1)>>1), f = i&1 ? .25 : .75;
        const A = 3*(i0+j0), C = 3*(i1+j0), D = 3*(i0+j1), E = 3*(i1+j1), z = 1-h, p = (1-f)*(1-g)*z, q = f*(1-g)*z, o = (1-f)*g*z, l = f*g*z;
        c[K] = r[A]*p+r[C]*q+r[D]*o+r[E]*l+b[K]*h;
        c[K+1] = r[A+1]*p+r[C+1]*q+r[D+1]*o+r[E+1]*l+b[K+1]*h;
        c[K+2] = r[A+2]*p+r[C+2]*q+r[D+2]*o+r[E+2]*l+b[K+2]*h;
      }
    }
    r = c; m = s;
  }
  return r;
}

// Z bodů snímku složí dvakrát hrubší buňky. Barvu dají jen body, které nekryje střecha.
function bunky({rgba,n,krok,dx,dz},kryto,{H,zem,n:sirkaMapy,krok:krokMapy}) {
  const m = n>>1, N = m*m, b = {n:m,krok:2*krok,B:new Float32Array(3*N),W:new Float32Array(N),V:new Float32Array(N),Z:new Float32Array(N),druh:new Uint8Array(N)};
  const osa = d => Int32Array.from({length:m},(_,i) => Math.max(0,Math.min(sirkaMapy-1,Math.floor(((i+.5-m/2)*2*krok-d+PUL)/krokMapy)))), u = osa(dx), v = osa(dz);
  for(let j=0,o=0;j<m;j++) for(let i=0;i<m;i++,o++) {
    let r = 0, g = 0, a = 0, volnych = 0, krytych = 0, platnych = 0;
    for(let q=0;q<4;q++) {
      const k = (2*j+(q>>1))*n+2*i+(q&1);
      if(rgba[4*k+3]<200) continue;
      platnych++;
      if(kryto[k]) { krytych++; continue; }
      r += rgba[4*k]; g += rgba[4*k+1]; a += rgba[4*k+2]; volnych++;
    }
    const q = u[i]+v[j]*sirkaMapy;
    b.V[o] = H[q]; b.Z[o] = zem[q];
    b.druh[o] = platnych<2 ? BEZ_SNIMKU : krytych>1 ? POD_STRECHOU : 0;
    if(b.druh[o]) continue;
    b.W[o] = 1;
    b.B[3*o] = r/volnych; b.B[3*o+1] = g/volnych; b.B[3*o+2] = a/volnych;
  }
  return b;
}
const POD_STRECHOU = 1, BEZ_SNIMKU = 2;

// Vodu kreslí hra sama a do barvy břehu nepatří. Hloubka se čte po šesti metrech.
function bezVody({W,n,krok},{dx,dz},hloubka) {
  for(let j=0;j<n;j+=2) for(let i=0;i<n;i+=2)
    if(hloubka((i+1-n/2)*krok-dx,(j+1-n/2)*krok-dz)>0) { const k = i+j*n; W[k] = W[k+1] = W[k+n] = W[k+n+1] = 0; }
}

// Pod korunou na snímku zem není, jen listí. Kolem jednotlivého stromu pod ní pokračuje zem
// z okolí, v souvislém lese leží lesní půda. Vrátí barvu a jako krytí sílu, s jakou platí.
export const KORUNA = 2.6;
export function podKorunami({n,krok,B,W},{dx,dz},koruna,puda) {
  const N = n*n, K = new Uint8Array(N), ven = new Uint8Array(4*N);
  let korun = 0;
  for(let j=0,k=0;j<n;j++) for(let i=0;i<n;i++,k++)
    if(koruna((i+.5-n/2)*krok-dx,(j+.5-n/2)*krok-dz)>=KORUNA) { K[k] = 1; korun++; }
  if(!korun) return ven;
  // Kraj koruny je na snímku tmavý i kousek za ní.
  const kolem = rozsir(K,n), volna = new Float32Array(N);
  for(let k=0;k<N;k++) if(!kolem[k]) volna[k] = W[k];
  const zem = dopln(B,volna,n), podil = prumerKolem(K,n,Math.round(16/krok));
  for(let k=0;k<N;k++) {
    if(!kolem[k]) continue;
    const les = zem[3*k]+zem[3*k+1]+zem[3*k+2]>0 ? hladce(.55,.9,podil[k]) : 1;
    for(let c=0;c<3;c++) ven[4*k+c] = zem[3*k+c]*(1-les)+puda[c]*les+.5;
    ven[4*k+3] = K[k] ? 255 : 150;
  }
  // Barva pokračuje i za okraj korun, při vyhlazení textury by k nim jinak přitekla černá.
  for(let k=0;k<N;k++) if(!kolem[k]) for(let c=0;c<3;c++) ven[4*k+c] = zem[3*k+c]+.5;
  return ven;
}
// Podíl jedniček ve čtverci o straně 2r+1 kolem každé buňky.
function prumerKolem(M,n,r) {
  const S = new Uint32Array((n+1)*(n+1)), P = new Float32Array(n*n);
  for(let j=0;j<n;j++) for(let i=0,s=0;i<n;i++) { s += M[i+j*n]; S[(j+1)*(n+1)+i+1] = S[j*(n+1)+i+1]+s; }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const a = Math.max(0,i-r), b = Math.min(n,i+r+1), c = Math.max(0,j-r)*(n+1), d = Math.min(n,j+r+1)*(n+1);
    P[i+j*n] = (S[d+b]-S[d+a]-S[c+b]+S[c+a])/((b-a)*(d-c)/(n+1));
  }
  return P;
}

// Barva půdy v souvislém lese: hrabanka z listí je hnědá, pod jehličnany leží rezavé jehličí
// a mech, v suchých krajích světlá opadanka a v pralese tmavá vlhká hlína.
const PUDY = {tropy:[98,80,62],savana:[136,115,85],sucho:[146,125,97],step:[130,112,82],more:[130,110,84]};
export function lesniPuda({pas,stromy=[],prales}={}) {
  if(prales) return [90,73,57];
  if(PUDY[pas]) return PUDY[pas];
  const jehlicnatych = stromy.filter(s => s==='smrk' || s==='borovice').length/Math.max(1,stromy.length);
  return [114,95,74].map((v,c) => Math.round(v*(1-.75*jehlicnatych)+[96,86,62][c]*.75*jehlicnatych));
}

// Vrátí barvu čisté země v buňkách po dvou bodech snímku. Ostrou kresbu do nich vrátí až
// shader ze samotné fotky, podle krytí pozná, jak moc ji má zesvětlit. S lesy {koruna, puda}
// je v druhé polovině textury zem pod korunami.
export function cistaZem(domy,obraz,mapa,sirka,voda,lesy) {
  const b = bunky(obraz,rozsir(naklonDomu(domy,obraz),obraz.n),mapa), {n,B,W,V,Z,druh} = b, N = n*n;
  if(voda) bezVody(b,obraz,voda);
  const slunce = slunceFotky(b,sirka), svetlo = new Float32Array(N).fill(1), ven = new Uint8Array(4*N);
  let podil = null;
  if(slunce?.skore>=SHODA) {
    // Výška domu bývá odhad. Pruh proto o kus přesáhne, rozhodne až jas samotného bodu.
    const vyssi = new Float32Array(N), pruh = new Uint8Array(N);
    for(let k=0;k<N;k++) vyssi[k] = Z[k]+1.25*(V[k]-Z[k]);
    const S = stropStinu(vyssi,n,b.krok,Math.sin(slunce.azimut),-Math.cos(slunce.azimut),Math.tan(Math.max(.3,Math.min(1.5,slunce.vyska-.07))));
    for(let k=0;k<N;k++) if(S[k]>Z[k]+.6) pruh[k] = 1;
    podil = zesvetli(b,rozsir(pruh,n),svetlo);
  }
  const zem = dopln(B,W,n), zpet = obraz.odstiny && zpetOdstin(obraz.odstiny), pod = lesy?.koruna && podKorunami(b,obraz,lesy.koruna,lesy.puda);
  for(let k=0;k<N;k++) {
    const z = W[k] ? B : zem;
    for(let c=0;c<3;c++) { const v = z[3*k+c]+.5|0; ven[4*k+c] = zpet ? zpet[c][v] : v; }
    ven[4*k+3] = druh[k]===BEZ_SNIMKU ? 255 : druh[k] ? 0 : Math.round(PLNE*Math.max(.16,svetlo[k]));
  }
  const body = new Uint8Array(8*N);
  body.set(ven);
  if(pod) body.set(pod,4*N);
  return {body,n,krok:b.krok,dx:obraz.dx,dz:obraz.dz,
    zprava:slunce && {azimut:Math.round((slunce.azimut/RAD+360)%360),vyska:Math.round(slunce.vyska/RAD),shoda:+slunce.skore.toFixed(2),stin:podil}};
}

// Stín převede na barvu osvětlené země kolem a do „svetlo“ zapíše, kolik ho na snímku měl.
// Vrátí, jak světlý je na snímku stín proti slunci.
function zesvetli({B,W,n,krok,druh},pruh,svetlo) {
  const N = n*n, jasy = new Float32Array(N), w = new Float32Array(N);
  for(let k=0;k<N;k++) if(W[k]) { jasy[k] = jasBarvy(B,3*k); if(!pruh[k]) w[k] = 1; }
  // Osvětlená zem: bez pruhů stínu a bez míst o hodně tmavších než okolí, to jsou stíny domů,
  // které v mapě chybí, a stromy.
  const prumer = dopln(B,w,n,4);
  for(let k=0;k<N;k++) if(w[k] && jasy[k]<.55*jasBarvy(prumer,3*k)) w[k] = 0;
  const svetla = dopln(B,w,n), pomery = new Float32Array(N), pocty = new Uint32Array(80);
  let tmavych = 0, podil = 0;
  for(let k=0;k<N;k++) {
    if(!W[k]) continue;
    const r = pomery[k] = Math.max(.001,jasy[k]/Math.max(.002,jasBarvy(svetla,3*k)));
    if(pruh[k] && r<.8) { pocty[Math.floor(r*100)]++; tmavych++; }
  }
  if(tmavych<100) return null;
  for(let i=0,c=0;i<80;i++) { c += pocty[i]; if(c>=tmavych/2) { podil = (i+.5)/100; break; } }
  // Kde domy v mapě chybí, prozradí stín jen jeho tma. Hledá se ve vzdálenosti do 25 metrů.
  const kolem = new Uint8Array(N), mez = Math.min(.85,.5+.5*podil), tma = Math.min(mez,1.2*podil+.04), stin = new Float32Array(N);
  for(let k=0;k<N;k++) if(pruh[k] || druh[k]===POD_STRECHOU) kolem[k] = 1;
  const okoli = rozsir(kolem,n,Math.round(25/krok));
  for(let k=0;k<N;k++) {
    const r = pomery[k];
    w[k] = 0;
    if(!r) continue;
    if(pruh[k]) stin[k] = 1-hladce(mez,Math.min(1,mez+.2),r);
    else if(r<tma && okoli[k] && B[3*k+1]<1.12*Math.max(B[3*k],B[3*k+2])+3) stin[k] = 1;
    if(stin[k]>.9) w[k] = 1;
  }
  // Průměrná barva stínu v okolí a o kolik víc v něm chybí které barvy než na slunci.
  const tmava = dopln(B,w,n,2), u = [0,0,0], q = [0,0,0], a = [0,0,0], b = [0,0,0];
  for(let k=0;k<N;k++) if(w[k]) for(let c=0;c<3;c++) { a[c] += linearni[B[3*k+c]|0]; b[c] += linearni[svetla[3*k+c]|0]; }
  const jasOdstinu = v => JAS[0]*v[0]+JAS[1]*v[1]+JAS[2]*v[2], pomer = jasOdstinu(a)/Math.max(1e-6,jasOdstinu(b));
  const odstin = a.map((v,c) => Math.max(.6,Math.min(1.6,b[c]/Math.max(1e-6,v)*pomer)));
  for(let k=0;k<N;k++) {
    const s = stin[k], o = 3*k;
    if(!s) continue;
    const Lc = jasBarvy(svetla,o);
    for(let c=0;c<3;c++) { u[c] = linearni[tmava[o+c]|0]*odstin[c]; q[c] = linearni[svetla[o+c]|0]; }
    const Lu = Lc/Math.max(1e-5,jasOdstinu(u)), zelen = hladce(.02,.2,1-Math.max(u[0],u[2])/Math.max(1e-5,u[1])), zeStinu = .35+.5*zelen;
    // Asfalt a beton bývají skoro šedé. Nádech odrazu od fasád a aut proto zčásti ubereme, hlína zůstane.
    const seda = .45*(1-zelen)*(1-hladce(1.5,2.2,q[0]/Math.max(1e-5,q[2])));
    const kresba = Math.max(.5,Math.min(1.25,jasy[k]/Math.max(1e-4,jasBarvy(tmava,o))))**.7;
    for(let c=0;c<3;c++) {
      const barva = (q[c]*(1-zeStinu)+u[c]*Lu*zeStinu)*(1-seda)+Lc*seda;
      B[o+c] = B[o+c]*(1-s)+s*obrazovkove(Math.min(1,kresba*barva));
    }
    svetlo[k] = Math.min(1,jasy[k]/Math.max(1e-4,jasBarvy(B,o)));
    W[k] = 1-.4*s;
  }
  return podil;
}
