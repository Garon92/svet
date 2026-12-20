// Jediný výběr pro aktuální okolí. Objemné rastry zůstávají ve workeru.
import { ceskyVyskopis, oblastCZ } from './cz-vyskopis.js?v=8a021b73';
import { openBuildings } from './open-buildings.js?v=8a021b73';
import { chm } from './chm.js?v=8a021b73';
import { gem15 } from './gem.js?v=8a021b73';
import { meze, vBudove } from './prostor.js?v=8a021b73';
import { plocha } from './zastavba.js?v=8a021b73';

const vrstvy = new WeakMap();

export async function podrobnosti(origin, uspora=false, jenKoruny=false) {
  const nav=globalThis.navigator;
  if (nav?.onLine===false || nav?.connection?.saveData) return;
  // Údaje poskytují jen některé prohlížeče. Nehlášený údaj výkon neomezí.
  uspora ||= nav?.deviceMemory<=2 || nav?.hardwareConcurrency<=2 ||
    ['slow-2g','2g'].includes(nav?.connection?.effectiveType);
  const kontrola=new AbortController(), cas=setTimeout(()=>kontrola.abort(), 3300);
  try {
    const cesko=oblastCZ(origin);
    const vysledky=await Promise.allSettled([
      !jenKoruny && (cesko ? ceskyVyskopis(origin,uspora) : !uspora && openBuildings(origin,kontrola.signal)),
      !jenKoruny && !cesko && !uspora && gem15(origin,kontrola.signal),
      chm(origin,kontrola.signal,uspora),
    ]);
    const aktivni=vysledky.map(v=>v.value).filter(Boolean);
    if (!aktivni.length) return;
    return Object.assign({},...aktivni,{bajty:aktivni.reduce((n,r)=>n+r.bajty,0)});
  } catch { /* Zůstane světový podklad. */ }
  finally { clearTimeout(cas); kontrola.abort(); }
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

export function zpresniTeren(data, jemne) {
  if (!jemne || data.meta?.zaloha) return;
  vrstvy.set(data,jemne);
  data.meta.podrobnostiBajty = jemne.bajty;
  if (jemne.plnaCHM) data.meta.plnaCHM=true;
  if (!jemne.teren) return;
  const {size:n,step,heights} = data;
  const h=new Float32Array(heights.length), ok=new Uint8Array(h.length);
  const c=(n-1)/2;
  for (let i=0;i<h.length;i++) {
    const v=jemne.teren((i%n-c)*step,(Math.floor(i/n)-c)*step);
    if (Number.isFinite(v)) { h[i]=v; ok[i]=8; }
  }
  if (!ok.some(Boolean)) return;
  if (ok.includes(0)) blend(ok,n);
  for (let i=0;i<h.length;i++) heights[i]+=(h[i]-heights[i])*ok[i]/8;
  if (jemne.gem) data.meta.gem15=true;
  else data.meta.dmr5g=true;
}

// Medián horní části vzorků tlumí vliv okrajů střech, komínů a přesahů
// sousedních stromů. Na velkých půdorysech držíme počet vzorků omezený.
export function odhadStrechy(b, nadZemi, krok) {
  if (b.mereni || b.vyskaOSM || b.zdroj==='vyska' || b.levels || b.spodek || b.min_height ||
      b.greenhouse || b.kamen || b.fotoVyska || (b.h && b.h!==5) || b.p.length<3) return;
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
  return (x,z)=>{
    const t=cover[c+Math.round(x/step)+size*Math.round(z/step)];
    // DMP zahrnuje i všechny domy. Ve městech je proto zásadní ověřit,
    // že jde o skutečnou zeleň, a zachovat filtr půdorysů ve workeru.
    if (![10,20,30,41,95].includes(t)) return;
    const h=nadZemi(x,z);
    if (h===undefined || h>48) return;
    const a=nadZemi(x-2,z), b=nadZemi(x+2,z), u=nadZemi(x,z-2), v=nadZemi(x,z+2);
    if (h<1.6 && Math.max(a,b,u,v)<1.9) return 0;
    if (h<2.8) return;
    const souhlas = n=>Math.abs(h-n)<h*.55+1.5;
    if (Number(souhlas(a))+Number(souhlas(b))+Number(souhlas(u))+Number(souhlas(v))<2) return;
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
  if (jemne.nadZemi && data.meta.dmr5g) {
    data.meta.dmp = true;
    data.koruna=korunyCZ(data,jemne.nadZemi);
    data.meta.dmpDomy=0;
    for (const b of data.buildings) {
      const h=odhadStrechy(b,jemne.nadZemi,jemne.krok);
      if (h) { b.h=h; b.dmp=true; data.meta.dmpDomy++; }
    }
  }
  dokonciVypravu(data,data.meta,jemne);
}

// Stejná výška korun také na předpřipravených výpravách. V jejich
// původních stavebních a výškových datech nic neměníme.
export function dokonciVypravu(data, info, jemne) {
  if (!jemne?.koruna || !data.cover) return;
  const {size,step,cover}=data, c=(size**2-1)/2;
  const zaloha=data.koruna;
  const chm=jemne.koruna;
  info.chm=true;
  data.koruna=(x,z)=>{
    const t=cover[c+Math.round(x/step)+size*Math.round(z/step)];
    const h=chm(x,z,t===10 || t===95 || t===41);
    return h ?? zaloha?.(x,z);
  };
}
