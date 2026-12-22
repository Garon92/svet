// Jediný výběr pro aktuální okolí. Objemné rastry zůstávají ve workeru.
import { ceskyVyskopis, oblastCZ } from './cz-vyskopis.js?v=7eec9d6c';
import { ceskeBudovy } from './rso.js?v=7eec9d6c';
import { ceskeDomy, chranenaCast } from './domy-cz.js?v=7eec9d6c';
import { LES, LOUKA, PARK, ZAHRADA, SAD } from './puda.js?v=7eec9d6c';
import { openBuildings } from './open-buildings.js?v=7eec9d6c';
import { chm } from './chm.js?v=7eec9d6c';
import { gem15 } from './gem.js?v=7eec9d6c';
import { atlas, najdi } from './oblasti.js?v=7eec9d6c';
import { meze, vBudove } from './prostor.js?v=7eec9d6c';
import { plocha } from './zastavba.js?v=7eec9d6c';
import { srovnejPodklady } from './vodni-plochy.js?v=7eec9d6c';
import { lhuta } from './sit.js?v=7eec9d6c';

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

export async function podrobnosti(origin, uspora=false, jenKoruny=false, mereni=false) {
  const nav=globalThis.navigator;
  if (nav?.onLine===false || nav?.connection?.saveData) return;
  // Údaje poskytují jen některé prohlížeče. Nehlášený údaj výkon neomezí.
  uspora ||= nav?.deviceMemory<=2 || nav?.hardwareConcurrency<=2 ||
    ['slow-2g','2g'].includes(nav?.connection?.effectiveType);
  const cas=lhuta(3300);
  try {
    const cesko=oblastCZ(origin);
    const vysledky=await Promise.allSettled([
      !jenKoruny && (cesko ? ceskyVyskopis(origin,uspora) : !uspora && openBuildings(origin,cas.signal)),
      !jenKoruny && cesko && ceskeBudovy(origin,cas.signal),
      !jenKoruny && !cesko && svetovyTeren(origin,cas.signal,uspora,mereni),
      chm(origin,cas.signal,uspora),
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
  if (!ok.some(Boolean)) return;
  if (jemne.gem) {
    if (ok.includes(0)) srovnejPodklady(data,h,ok);
    const rozdil=zaplnDiry(heights,h,ok,n);
    // Hladina moře zůstává v nule, jezero se posune i s břehy.
    for (let i=0;i<h.length;i++) if (ok[i] || data.cover?.[i]!==81) heights[i]+=rozdil[i];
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
  info.chm=true;
  data.koruna=(x,z)=>{
    const t=cover[c+Math.round(x/step)+size*Math.round(z/step)];
    const h=chm(x,z,t===10 || t===95 || t===41);
    return zaloha?.(x,z,h) ?? h;
  };
}
