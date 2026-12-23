// Dlaždice skryjí obrys každé stavby, která má v mapě aspoň jeden vlastní díl.
// Když je tím dílem jen věž, kupole nebo přístavek, zbylo by ze stavby prázdné
// místo: v Segovii věž bez katedrály, z Louvru pár pavilonů. Kde díly pokryjí
// méně než polovinu půdorysu, nakreslíme proto i obrys.
import { meze, vBudove } from './prostor.js?v=9b8b4e4d';
import { plocha } from './zastavba.js?v=9b8b4e4d';

const bunka=64, sit=16;
// Obrys stadionu má uprostřed hřiště a to musí zůstat volné.
const otevrene=new Set(['stadium','pitch','track']);
const kryje=(a,b)=>a.x1>b.x0 && a.x0<b.x1 && a.z1>b.z0 && a.z0<b.z1;

// Díl stojí uvnitř těla a často s ním má společnou zeď. Kousek ho rozšíříme,
// jinak by se dvě stěny ve stejné rovině při pohybu přebíjely.
export function rozsir(p,o) {
  let s=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  if(s<0) o=-o;
  return p.map(([x,z],i)=>{
    const [a,b]=p[(i+p.length-1)%p.length], [c,d]=p[(i+1)%p.length];
    const k=Math.hypot(x-a,z-b) || 1, l=Math.hypot(c-x,d-z) || 1;
    const u=(z-b)/k+(d-z)/l, v=(a-x)/k+(x-c)/l, q=2*o/Math.max(.5,u*u+v*v);
    return [x+u*q,z+v*q];
  });
}

// Obrys nese výšku celé stavby. Bývá to výška věže nebo věžáku, který je v mapě
// zvlášť, a tělo pod ním je nižší. O kolik, mapa neříká, je to odhad.
export function vyskaTela(h,m2,casti) {
  let telo=h, zastaveno=0, objem=0, nejvyssi=0;
  for(const {b,m2:dil} of casti) {
    if(b.spodek>=4) {
      // Nástavba začíná tam, kde tělo končí.
      if(b.h>=h-1 && b.spodek>=.5*h) telo=Math.min(telo,b.spodek);
      continue;
    }
    zastaveno+=dil;
    objem+=dil*b.h;
    if(dil>=6) nejvyssi=Math.max(nejvyssi,b.h);
    // Věžák s vlastním půdorysem stojí na nízké podnoži.
    if(h>40 && b.h>=.8*h && dil>=.08*m2) return 8;
  }
  if(h>40 && zastaveno>=.25*m2 && h>2.2*objem/zastaveno) return objem/zastaveno;
  if(h>14 && Math.abs(nejvyssi-h)<=1.5) return Math.max(6,.45*h);
  return telo;
}

export function doplnTela(domy,obrysy,pozemky=[]) {
  const seznam=[], bunky=new Map();
  const projdi=(o,fn)=>{
    for(let i=Math.floor(o.x0/bunka);i<=Math.floor(o.x1/bunka);i++)
      for(let j=Math.floor(o.z0/bunka);j<=Math.floor(o.z1/bunka);j++) fn(i*4096+j);
  };
  for(const b of obrysy) {
    const m2=plocha(b.p)-(b.diry || []).reduce((s,p)=>s+plocha(p),0);
    // Velká mešita v Mekce má v obrysu i otevřené nádvoří s Ka'bou.
    if(b.spodek || !(b.h>=2.5) || m2<40 || m2>90000) continue;
    const k={b,m2,...meze(b.p),casti:new Set()};
    seznam.push(k);
    projdi(k,i=>{ if(bunky.has(i)) bunky.get(i).push(k); else bunky.set(i,[k]); });
  }
  if(!seznam.length) return 0;
  const zapis=b=>{
    const m=meze(b.p);
    let d;
    projdi(m,i=>{ for(const k of bunky.get(i) || []) if(kryje(m,k)) k.casti.add(d??={b,...m,m2:plocha(b.p)}); });
  };
  for(const b of domy) zapis(b);
  const volne=pozemky.filter(q=>otevrene.has(q.typ) && q.p?.length>2).map(q=>({...q,...meze(q.p)}));
  let n=0;
  const pohlcene=new Set();
  // Menší obrys první. Větší kolem něj už pak ví, co je zastavěné.
  for(const k of seznam.sort((a,b)=>a.m2-b.m2)) {
    const casti=[...k.casti], hriste=volne.filter(q=>kryje(q,k));
    let bodu=0, zem=0, nahore=0, volno=0;
    for(let i=0;i<sit;i++) for(let j=0;j<sit;j++) {
      const x=k.x0+(i+.5)/sit*(k.x1-k.x0), z=k.z0+(j+.5)/sit*(k.z1-k.z0);
      if(!vBudove(k.b,x,z)) continue;
      bodu++;
      if(hriste.some(q=>vBudove(q,x,z))) volno++;
      const nad=casti.filter(d=>x>=d.x0 && x<=d.x1 && z>=d.z0 && z<=d.z1 && vBudove(d.b,x,z));
      if(nad.some(d=>!(d.b.spodek>=4))) zem++;
      else if(nad.length) nahore++;
    }
    // Vršky bez spodku podkládá ucel-map.js, ten zná výšku, ve které začínají.
    if(bodu<6 || zem+nahore>=.5*bodu || nahore>=.15*bodu || volno>.08*bodu) continue;
    const uvnitr=casti.filter(d=>d.m2<=k.m2 && vBudove(k.b,(d.x0+d.x1)/2,(d.z0+d.z1)/2));
    const telo={...k.b,h:vyskaTela(k.b.h,k.m2,uvnitr),telo:true};
    for(const {b} of uvnitr) {
      if(b.telo) continue;
      if(!(b.spodek>=4)) {
        // Nižší díl by zůstal celý schovaný uvnitř.
        if(b.h<=telo.h+.3) { pohlcene.add(b); continue; }
        b.p=rozsir(b.p,.12);
      }
      b.naTele=telo.id;
    }
    domy.push(telo);
    zapis(telo);
    n++;
  }
  if(pohlcene.size) {
    let i=0;
    for(const b of domy) if(!pohlcene.has(b)) domy[i++]=b;
    domy.length=i;
  }
  return n;
}

// Věž, pavilon i nástavba patří ke stejné stavbě. Mají stejný účel jako tělo…
export function ucelDilu(domy) {
  const tela=new Map();
  for(const b of domy) if(b.telo && (b.typ || b.rodicTyp)) tela.set(b.id,b.typ || b.rodicTyp);
  if(tela.size) for(const b of domy) if(b.naTele && !b.typ && !b.rodicTyp && tela.has(b.naTele)) b.rodicTyp=tela.get(b.naTele);
}

// …i stejnou omítku a okna.
export function sladTela(domy) {
  const tela=new Map();
  for(const d of domy) if(d.telo) tela.set(d.telo,d);
  if(tela.size) for(const d of domy) {
    const t=d.naTele && tela.get(d.naTele);
    if(!t) continue;
    d.styl=t.styl;
    d.omitka??=t.omitka;
    if(d.zed || t.zed) continue;
    d.arch=t.arch;
    d.znaky=t.znaky;
    if(t.povrch) d.povrch=t.povrch; else delete d.povrch;
  }
}
