// V panelových domech může mít každý vchod vlastní půdorys. Neslučujeme
// je, protože mohou mít různá podlaží, průchody i kolize. Rozpoznáváme
// opakované sekce se společnou stěnou, nikoli libovolné blízké domy.
import { typ } from './ctvrt.js?v=ee586d93';
import { plocha } from './zastavba.js?v=ee586d93';
import { znakyPanelu } from './sloh.js?v=ee586d93';

const stred=a=>a.sort((x,y)=>x-y)[a.length>>1];
const soucasne=new Set(['apartments','residential','dormitory']);
// Bytový dům může být i řadový činžák, ten si své průčelí nechá.
const panelove=new Set([typ.bytovy,typ.omitka,typ.letovisko]);
const odhad=new Set(['odhad','ghsl','okoli','podobne','patra','dmp','openBuildings']);
// Oba konce skutečně společné hrany musejí sedět na stejných bodech.
// Při zaokrouhlení by tenká spára po odebrání obou zdí prosvítala.
const bod=([x,z])=>x+','+z;

function sekce(d,b) {
  if(!panelove.has(d.arch) || d.zed || d.podchod || d.diry || d.clanek || d.kamen || d.sklenik || d.hospodarska ||
    d.stit && !odhad.has(d.zdroj) ||
    d.vyska+d.hreben<10.5 || d.vyska>80 || d.p.length>18 || d.p.length<4 ||
    b.tvar && b.tvar!=='flat' || b.sklonDmp>=1.65 && b.tvar!=='flat' ||
    b.typ && !soucasne.has(b.typ) || b.material && !['concrete','plaster','panels'].includes(b.material)) return;
  const bytovy=soucasne.has(b.typ);
  if(!bytovy && (d.arch!==typ.bytovy || d.vyska<15)) return;
  const a=plocha(d.p);
  if(a<82 || a>637) return;
  const n=d.patra || Math.round(d.vyska/3.03);
  if(n<4) return;
  return {d,b,a,n,bytovy,x:(d.x0+d.x1)*.5,z:(d.z0+d.z1)*.5,spoje:[]};
}

// Jemné odchylky stejného povlaku na snímku vyhladíme. Odlišné barvy
// nebo přímo uvedený druh krytiny si ponechá příslušná část.
function povlak(rada) {
  const vzorky=rada.map(v=>v.d.krytina).filter(Number.isInteger);
  if(vzorky.length<2 || rada.some(v=>v.d.barvaStrechy!=null || v.d.materialStrechy)) return;
  let rgb=0;
  for(const bit of [0,8,16]) {
    const odstiny=vzorky.map(c=>(c>>bit)&255);
    if(Math.max(...odstiny)-Math.min(...odstiny)>35) return;
    rgb+=stred(odstiny)<<bit;
  }
  return rgb;
}

function spoj(a,b) {
  const u=a.dil,v=b.dil;
  if(u===v || Math.min(u.a,v.a)<.69*Math.max(u.a,v.a) ||
     Math.abs(u.n-v.n)>1 || Math.abs(u.d.y-v.d.y)>4.4) return;
  const sx=(a.v[1]-a.u[1])/a.delka,sz=(a.u[0]-a.v[0])/a.delka;
  // Těžiště protilehlých sekcí se musejí nacházet na opačných stranách
  // celé stěny. Překryvy nebo odsazení o půl domu vytvoří jiný blok.
  const od=t=>(t.x-a.u[0])*sx+(t.z-a.u[1])*sz;
  const du=od(u),dv=od(v);
  if(du*dv>=0 || Math.min(Math.abs(du),Math.abs(dv))<3.6 ||
    Math.abs((v.x-u.x)*sz-(v.z-u.z)*sx)>a.delka*.24 ||
    u.a<Math.abs(du)*a.delka*1.35 || v.a<Math.abs(dv)*a.delka*1.35) return;
  const s={a,b,sx,sz};
  u.spoje.push(s); v.spoje.push(s);
}

function pruh(spoj,stat) {
  const {sx,sz}=spoj;
  const casti=new Set(),styky=new Set(),fronta=[spoj];
  while(fronta.length && casti.size<48) {
    const s=fronta.pop();
    if(styky.has(s) || Math.abs(sx*s.sx+sz*s.sz)<.978 || s.a.dil.hotovo || s.b.dil.hotovo) continue;
    styky.add(s);
    for (const {dil} of [s.a,s.b]) if(!casti.has(dil)) {
      casti.add(dil);
      for(const q of dil.spoje) fronta.push(q);
    }
  }
  if(casti.size<2) return;
  const rada=[...casti];
  const dolozene=rada.filter(v=>v.bytovy).length;
  if(rada.length===2 && (dolozene<2 || rada.some(v=>v.n<6))) return;
  if(!dolozene && (rada.length<3 || rada.some(v=>v.d.stit))) return;
  const prvni=rada.reduce((a,b)=>a.x<b.x || a.x===b.x && a.z<b.z ? a : b);
  const vysky=rada.map(v=>v.d.y);
  const patra=stred(rada.map(v=>v.n));
  const stejna=rada.every(v=>v.n===patra);
  const hladina=stejna && Math.max(...vysky)-Math.min(...vysky)<.87 &&
    rada.every(v=>odhad.has(v.d.zdroj) && !v.d.stit) ? stred(vysky) : null;
  const krok=hladina==null ? null : stred(rada.map(v=>v.d.vyska/patra));
  const zaklad=prvni.d.styl;
  const osa={sx,sz,x:rada.reduce((s,v)=>s+v.x,0)/rada.length,z:rada.reduce((s,v)=>s+v.z,0)/rada.length,
    polovina:spoj.a.delka*.5,roztec:stred(rada.map(v=>v.a))/spoj.a.delka,
    delka:rada.length,krok,krytina:povlak(rada)};
  for(const v of rada) {
    const {d,b}=v;
    v.hotovo=true;
    d.rada=osa;
    d.arch=typ.bytovy;
    delete d.obklad;
    // Původní náhodnost zůstane pro obyvatele, světla, rolety i květiny.
    d.stylSekce=d.styl;
    d.styl=zaklad;
    d.znaky=znakyPanelu(zaklad,stat);
    d.stylOken=prvni.d.stylOken;
    if(!d.obchody?.length) delete d.prodejna;
    if(d.stit && !b.tvar && odhad.has(d.zdroj)) {
      // U počtu podlaží byla střecha k výšce přičtena navíc.
      if(d.zdroj==='dmp' || d.zdroj==='openBuildings' || d.zdroj==='podobne' && !d.podlePodlazi) {
        d.vyska+=d.hreben; d.y+=d.hreben;
      }
      d.hreben=0;
      d.stit=false;
      delete d.osa; delete d.sedlo; delete d.svah; delete d.krov; delete d.modelStrechy;
    }
    if(hladina!=null) d.y=hladina;
    if(!d.patra) d.patra=v.n;
  }
  for(const s of styky) {
    const a=s.a.dil.d,b=s.b.dil.d;
    if(a.stit || b.stit || Math.abs(a.y-b.y)>.0001) continue;
    // Vynecháme dva zbytečné vnitřní líce. Ostatní hrany, oba vstupy
    // a samostatné půdorysy ve výškovém indexu zůstávají na svém místě.
    (a.spoje??=[]).push(s.a.i);
    (b.spoje??=[]).push(s.b.i);
  }
  return rada.length;
}

export function sjednotRady(domy,buildings,meta,stat) {
  const hrany=new Map(),dily=[];
  let k=0;
  for(const b of buildings) {
    if(b.p.length<3) continue;
    const d=domy[k++];
    if(!d || d.p!==b.p) continue;
    const dil=sekce(d,b);
    if(!dil) continue;
    dily.push(dil);
    for(let i=0;i<d.p.length;i++) {
      const u=d.p[i],v=d.p[(i+1)%d.p.length];
      const delka=Math.hypot(u[0]-v[0],u[1]-v[1]);
      if(delka<7 || delka>27) continue;
      const m=bod(u),n=bod(v);
      const klic=m<n ? m+':'+n : n+':'+m;
      const h={dil,i,u,v,delka};
      const soused=hrany.get(klic);
      if(soused) spoj(h,soused);
      else hrany.set(klic,h);
    }
  }
  let rady=0,sekceCelkem=0;
  // Nejprve přímé řady, rohová sekce nezahájí další řadu napříč.
  dily.sort((a,b)=>b.spoje.length-a.spoje.length);
  for (const v of dily) if(!v.hotovo) for (const s of v.spoje) {
    const n=pruh(s,stat);
    if(n) { rady++; sekceCelkem+=n; break; }
  }
  if(rady && meta) Object.assign(meta,{rady,sekce:sekceCelkem});
}
