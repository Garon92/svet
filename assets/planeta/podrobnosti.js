// Jediný výběr pro aktuální okolí. Objemné rastry zůstávají ve workeru.
import { ceskyVyskopis, oblastCZ } from './cz-vyskopis.js?v=423d6fd3';
import { ceskeBudovy } from './rso.js?v=423d6fd3';
import { ceskeDomy, chranenaCast } from './domy-cz.js?v=423d6fd3';
import { LES, LOUKA, PARK, ZAHRADA, SAD } from './puda.js?v=423d6fd3';
import { openBuildings } from './open-buildings.js?v=423d6fd3';
import { evidenceBudov, evidenceMista, pouzijEvidenci } from './evidence.js?v=423d6fd3';
import { stariMesta } from './stari-mesta.js?v=423d6fd3';
import { chm } from './chm.js?v=423d6fd3';
import { gem15 } from './gem.js?v=423d6fd3';
import { atlas, najdi } from './oblasti.js?v=423d6fd3';
import { meze, vBudove } from './prostor.js?v=423d6fd3';
import { plocha } from './zastavba.js?v=423d6fd3';
import { srovnejPodklady } from './vodni-plochy.js?v=423d6fd3';
import { lhuta } from './sit.js?v=423d6fd3';

const vrstvy = new WeakMap();

// Mapzen na úrovni 13 v USA používá i holý terén NED/3DEP. Přepsáním
// družicovým GEM by se znovu objevily vrcholky budov, zejména v centrech.
// Okolní body pokryjí i ostrovy a pobřeží zjednodušené v mapě států.
export function oblastNED([lon,lat],staty) {
  if (lon>=-161 && lon<=-154.7 && lat>=18.8 && lat<=22.4 ||
      lon>=-67.4 && lon<=-65.1 && lat>=17.8 && lat<=18.6) return true;
  if (lon< -125 || lon> -66.8 || lat<24.3 || lat>49.4) return false;
  for (const [x,y] of [[0,0],[.04,0],[-.04,0],[0,.04],[0,-.04],[.09,0],[-.09,0],[0,.09],[0,-.09]]) {
    const stat=najdi(staty,[lon+x,lat+y]);
    if (stat) return stat.id==='USA';
  }
  // Území vzdálené od hranic s Mexikem a Kanadou při výpadku atlasu.
  return !staty && lat>=33 && (lat<41 || lon< -95 && lat<49) && (lon< -75 || lat>=39);
}

async function svetovyTeren(origin,signal,uspora,mereni) {
  // Národní měření už je v základní mapě výšek a nemá v horách díry.
  if (mereni) return;
  const [lon,lat]=origin;
  if (lon>=-161 && lon<=-65.1 && lat>=17.8 && lat<=49.4) {
    const {staty}=await atlas();
    if (oblastNED(origin,staty)) return {usgs3dep:true,bajty:0};
  }
  if (!uspora && !signal.aborted) return gem15(origin,signal);
}

// Rok stavby, účel a stavivo mění vzhled domů, ne jejich polohu. Na pomalém
// připojení proto obojí vynecháme a rozhodne tvar zástavby.
async function udajeODomech(origin,signal,cesko) {
  const {staty}=await atlas(), stat=cesko ? 'CZE' : najdi(staty,origin)?.id;
  if (evidenceMista(origin,stat)) return evidenceBudov(origin,signal,stat);
}
// Na širém moři se na stáří zástavby neptáme. Hrubé obrysy států mívají pobřeží o kus vedle.
async function stariZastavby(origin,signal) {
  const {staty}=await atlas(), [x,y]=origin;
  const poblizku=!staty || [-.3,0,.3].some(a=>[-.3,0,.3].some(b=>najdi(staty,[x+a,y+b])));
  if (poblizku) return stariMesta(origin,signal);
}

export async function podrobnosti(origin, uspora=false, jenKoruny=false, mereni=false, soused=false) {
  const nav=globalThis.navigator;
  if (nav?.onLine===false || nav?.connection?.saveData) return;
  // Údaje poskytují jen některé prohlížeče. Nehlášený údaj výkon neomezí.
  uspora ||= nav?.deviceMemory<=2 || nav?.hardwareConcurrency<=2 ||
    ['slow-2g','2g'].includes(nav?.connection?.effectiveType);
  // Soused se chystá osm vteřin předem, na pomalejší data může počkat.
  const cas=lhuta(soused ? 6000 : 3300);
  try {
    const cesko=oblastCZ(origin);
    const vysledky=await Promise.allSettled([
      !jenKoruny && (cesko ? ceskyVyskopis(origin,uspora) : !uspora && openBuildings(origin,cas.signal)),
      !jenKoruny && cesko && ceskeBudovy(origin,cas.signal),
      !jenKoruny && !cesko && svetovyTeren(origin,cas.signal,uspora,mereni),
      chm(origin,cas.signal,uspora),
      !jenKoruny && !uspora && udajeODomech(origin,cas.signal,cesko),
      !jenKoruny && !uspora && stariZastavby(origin,cas.signal),
    ]);
    const aktivni=vysledky.map(v=>v.value).filter(Boolean);
    if (!aktivni.length) return;
    return Object.assign({},...aktivni,{bajty:aktivni.reduce((n,r)=>n+r.bajty,0)});
  } catch { /* Zůstane světový podklad. */ }
  finally { cas.konec(); }
}

// Přechod mezi výškovými modely u státní hranice. Dva průchody spočítají
// vzdálenost od nejbližšího chybějícího vzorku v krocích herní sítě.
function blend(a,n) {
  for (let i=0;i<a.length;i++) {
    if (i%n) a[i]=Math.min(a[i],a[i-1]+1);
    if (i>=n) a[i]=Math.min(a[i],a[i-n]+1);
  }
  for (let i=a.length-1;i>=0;i--) {
    if (i%n<n-1) a[i]=Math.min(a[i],a[i+1]+1);
    if (i+n<a.length) a[i]=Math.min(a[i],a[i+n]+1);
  }
}

function prevyseni(h) {
  let a=Infinity, b=-Infinity;
  for (const v of h) { if (v<a) a=v; if (v>b) b=v; }
  return b-a;
}
// Kde v GEM-15 převažují díry, mají zbylé osamělé body chybu desítek metrů a na
// hřebenech by z nich trčely trny. Platí jen body, které mají kolem sebe aspoň
// polovinu platných sousedů. Ve velehorách zbývají i úzké pruhy bodů, proto se
// tam díváme na větší okolí.
export function vynechOsamele(ok, n, r=3) {
  const m=n+1, s=new Int32Array(m*m);
  for (let i=0;i<ok.length;i++) {
    const k=(Math.floor(i/n)+1)*m+i%n+1;
    s[k]=(ok[i] ? 1 : 0)+s[k-1]+s[k-m]-s[k-m-1];
  }
  for (let i=0;i<ok.length;i++) {
    if (!ok[i]) continue;
    const x=i%n, y=Math.floor(i/n), a=Math.max(0,x-r), b=Math.max(0,y-r), c=Math.min(n,x+r+1), d=Math.min(n,y+r+1);
    if (2*(s[d*m+c]-s[b*m+c]-s[d*m+a]+s[b*m+a]) < (c-a)*(d-b)) ok[i]=0;
  }
}

// U okraje díry občas zůstane jediný bod o desítky metrů výš než všechno kolem.
// Skutečná jehla by se v síti po osmi metrech nepoznala od chyby, proto ji
// srovnáme s okolím. Pojmenovaný štít zvedne až výška z mapy.
export function srazTrny(h, ok, n) {
  for (let j=3;j<n-3;j++) for (let i=3;i<n-3;i++) {
    const k=j*n+i;
    if (h[k]<h[k-1] || h[k]<h[k+1] || h[k]<h[k-n] || h[k]<h[k+n]) continue;
    let kolem=-Infinity, dira=false;
    for (let b=-3;b<=3;b++) for (let a=-3;a<=3;a++) {
      dira ||= !ok[k+b*n+a];
      if (Math.max(Math.abs(a),Math.abs(b))>1) kolem=Math.max(kolem,h[k+b*n+a]);
    }
    if (dira) for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) h[k+b*n+a]=Math.min(h[k+b*n+a],kolem+4);
  }
}

// GEM-15 nemá údaje pod sněhem, ve stínu skal, na vodě a pod vysokými domy.
// Díru zaplní základní výšky posunuté o rozdíl obou modelů na jejím okraji.
// Rozdíl přechází mezi okraji plynule, na hraně díry proto nevznikne schod.
export function zaplnDiry(zaklad, h, ok, n) {
  const patra=[];
  let d=new Float32Array(h.length), v=new Float32Array(h.length), m=n;
  for (let i=0;i<h.length;i++) if (ok[i]) { d[i]=h[i]-zaklad[i]; v[i]=1; }
  while (m>1 && v.includes(0)) {
    const p=(m+1)>>1, D=new Float32Array(p*p), V=new Float32Array(p*p);
    for (let i=0;i<d.length;i++) {
      const k=(Math.floor(i/m)>>1)*p+(i%m>>1);
      D[k]+=d[i]*v[i]; V[k]+=v[i];
    }
    for (let k=0;k<D.length;k++) if (V[k]) { D[k]/=V[k]; V[k]=1; }
    patra.push([d,v,m]);
    d=D; v=V; m=p;
  }
  for (let k=patra.length-1;k>=0;k--) {
    const [D,V,M]=patra[k], kraj=c=>Math.max(0,Math.min(m-1,c));
    for (let i=0;i<D.length;i++) {
      if (V[i]) continue;
      const x=(i%M-.5)/2, y=(Math.floor(i/M)-.5)/2, a=Math.floor(x), b=Math.floor(y), s=x-a, t=y-b;
      const cti=(p,q)=>d[kraj(q)*m+kraj(p)];
      D[i]=(1-t)*((1-s)*cti(a,b)+s*cti(a+1,b))+t*((1-s)*cti(a,b+1)+s*cti(a+1,b+1));
    }
    d=D; m=M;
  }
  // Několik průměrů srovná stopu čtverců, ze kterých se výplň skládala.
  for (let p=0;p<6;p++) for (let i=n+1;i<d.length-n-1;i++) {
    if (!ok[i] && i%n && i%n!==n-1) d[i]=(d[i-1]+d[i+1]+d[i-n]+d[i+n])/4;
  }
  return d;
}

export function zpresniTeren(data, jemne) {
  if (!jemne || data.meta?.zaloha) return;
  vrstvy.set(data,jemne);
  data.meta.podrobnostiBajty = jemne.bajty;
  if (jemne.plnaCHM) data.meta.plnaCHM=true;
  // Spojení s výškopisem USGS mají jen záložní dlaždice Mapzen.
  if (jemne.usgs3dep && !data.meta.mapterhorn) data.meta.usgs3dep=true;
  if (!jemne.teren) return;
  const {size:n,step,heights} = data;
  const h=new Float32Array(heights.length), ok=new Uint8Array(h.length);
  const c=(n-1)/2;
  for (let i=0;i<h.length;i++) {
    const v=jemne.teren((i%n-c)*step,(Math.floor(i/n)-c)*step);
    if (Number.isFinite(v)) { h[i]=v; ok[i]=8; }
  }
  if (jemne.gem) {
    // Pod věčným sněhem chybí většina bodů a zbylé mají u děr chybu až sto
    // metrů. Základní výškopis je tam hladší a přesnější.
    const hory=prevyseni(heights)>700;
    if (hory && ok.reduce((s,v)=>s+(v>0),0)<.5*ok.length) return;
    vynechOsamele(ok,n,hory ? 8 : 3);
  }
  if (!ok.some(Boolean)) return;
  if (jemne.gem) {
    if (ok.includes(0)) srovnejPodklady(data,h,ok);
    const rozdil=zaplnDiry(heights,h,ok,n);
    // Hladina moře zůstává v nule, jezero se posune i s břehy.
    for (let i=0;i<h.length;i++) if (ok[i] || data.cover?.[i]!==81) heights[i]+=rozdil[i];
    srazTrny(heights,ok,n);
  } else {
    if (ok.includes(0)) blend(ok,n);
    for (let i=0;i<h.length;i++) heights[i]+=(h[i]-heights[i])*ok[i]/8;
  }
  if (jemne.gem) data.meta.gem15=true;
  else data.meta.dmr5g=true;
}

// Medián horní části vzorků tlumí vliv okrajů střech, komínů a přesahů
// sousedních stromů. Na velkých půdorysech držíme počet vzorků omezený.
export function odhadStrechy(b, nadZemi, krok) {
  if (b.mereni || b.vyskaOSM || b.zdroj==='vyska' || b.levels || chranenaCast(b) ||
      b.fotoVyska || (b.h && b.h!==5)) return;
  const {x0,x1,z0,z1}=meze(b.p);
  const plochaM2=plocha(b.p);
  if (plochaM2<20 || x1-x0<3 || z1-z0<3) return;
  const nx=Math.min(11, Math.max(3,Math.floor((x1-x0)/krok)));
  const nz=Math.min(11, Math.max(3,Math.floor((z1-z0)/krok)));
  const vzorky=[];
  let uvnitr=0;
  for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
    const x=x0+(x1-x0)*(i+.5)/nx, z=z0+(z1-z0)*(j+.5)/nz;
    if (!vBudove(b,x,z)) continue;
    uvnitr++;
    const v=nadZemi(x,z);
    if (v>=2.2 && v<250) vzorky.push(v);
  }
  if (vzorky.length<4 || vzorky.length<uvnitr*.52) return;
  vzorky.sort((a,b)=>a-b);
  const q = f=>vzorky[Math.floor((vzorky.length-1)*f)];
  const v=q(.69);
  if (v>q(.30)*1.78+3 || (plochaM2<90 && v>22) || (plochaM2<210 && v>48)) return;
  if (['garage','garages','shed'].includes(b.typ) && v>8) return;
  return v;
}

function korunyCZ(data, nadZemi) {
  const {cover,size,step}=data;
  const c=(size**2-1)/2;
  return (x,z,chm)=>{
    const i=c+Math.round(x/step)+size*Math.round(z/step), t=cover[i], u=data.uziti?.[i];
    const zelen=t===10 || t===20 || t===30 || t===41 || t===95 ||
      u===LES || u===LOUKA || u===PARK || u===ZAHRADA || u===SAD;
    // DMP zahrnuje i domy. V běžné zástavbě musí korunu potvrdit CHM.
    // Budovy, silnice a hřiště se zvlášť vylučují při rozmisťování kmenů.
    if (!zelen && !(chm>=3 && (t===50 || !t))) return;
    const h=nadZemi(x,z);
    if (h===undefined || h>48 || (chm===0 && h<3)) return;
    const a=nadZemi(x-2,z), b=nadZemi(x+2,z), d=nadZemi(x,z-2), e=nadZemi(x,z+2);
    if (h<1.6 && Math.max(a,b,d,e)<1.9) return 0;
    if (h<2.8) return;
    const mez=h*.45+1.2;
    if ((Math.abs(h-a)<mez)+(Math.abs(h-b)<mez)+(Math.abs(h-d)<mez)+(Math.abs(h-e)<mez)<2) return;
    if (chm>=3 && (h<chm*.38 || h>chm*2.15+1)) return;
    // Pokud CHM ukazuje prázdné místo, doplníme jen vrcholek nerovné
    // koruny. Běžná plochá či rovnoměrně šikmá střecha tímto sítem neprojde.
    if (chm===0 || (chm==null && t===50)) {
      if (!(h>=4 && h>=Math.max(a,b,d,e)-1.2 && h-(a+b+d+e)/4>.85)) return;
    }
    return h;
  };
}

export function dokonciPodrobnosti(data) {
  const jemne = vrstvy.get(data);
  if (!jemne) return;
  vrstvy.delete(data);
  if (jemne.budova) {
    let pocet=0;
    for (const b of data.buildings) {
      const h=odhadStrechy(b,jemne.budova,4);
      if (h) { b.h=h; b.openBuildings=true; pocet++; }
    }
    if (pocet) data.meta.openBuildings=pocet;
  }
  if (jemne.nadZemi || jemne.rso) ceskeDomy(data,jemne);
  if (jemne.evidence) pouzijEvidenci(data,jemne);
  if (jemne.zastaveno) {
    data.meta.zastaveno=true;
    for (const b of data.buildings) {
      const {x0,x1,z0,z1}=meze(b.p), rok=jemne.zastaveno((x0+x1)/2,(z0+z1)/2);
      if (rok) b.zastavenoOd=rok;
    }
  }
  if (data.meta.dmp) data.koruna=korunyCZ(data,jemne.nadZemi);
  dokonciVypravu(data,data.meta,jemne);
}

// Stejná výška korun také na předpřipravených výpravách. V jejich
// původních stavebních a výškových datech nic neměníme.
export function dokonciVypravu(data, info, jemne) {
  if (!jemne?.koruna || !data.cover) return;
  const {size,step,cover}=data, c=(size**2-1)/2;
  const zaloha=data.koruna;
  const chm=jemne.koruna;
  // Hodnota 1–2 m není důkaz rozvinuté koruny, ale v souvislém
  // shluku pomůže odlišit nízké křoví od čistého trávníku.
  data.nizkaKoruna=(x,z)=>chm(x,z,false,true);
  data.nizkaZelen=chm.ker;
  info.chm=true;
  data.koruna=(x,z)=>{
    const t=cover[c+Math.round(x/step)+size*Math.round(z/step)];
    const h=chm(x,z,t===10 || t===95 || t===41);
    return zaloha?.(x,z,h) ?? h;
  };
}
