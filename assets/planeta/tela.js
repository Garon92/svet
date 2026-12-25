// Dlaždice skryjí obrys každé stavby, která má v mapě aspoň jeden vlastní díl.
// Když je tím dílem jen věž, kupole nebo přístavek, zbylo by ze stavby prázdné
// místo: v Segovii věž bez katedrály, z Louvru pár pavilonů. Kde díly pokryjí
// méně než polovinu půdorysu, nakreslíme proto i obrys. Když pokryjí víc, zbývá
// obvykle nízké křídlo, vstupní hala nebo podnož věžáku. Ty doplníme jako nízkou část.
import { meze, vBudove } from './prostor.js?v=12371438';
import { plocha } from './zastavba.js?v=12371438';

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

// Výška nezakreslené části. Podnož věžáku ji v mapě někdy má, jinak je to odhad
// podle nejnižšího dílu na zemi.
export function vyskaPodnoze(h,casti) {
  const zem=casti.filter(({b,m2})=>!(b.spodek>=2) && m2>=20 && b.h>=2.5).map(({b})=>b.h);
  if(!zem.length) return 0;
  const nejnizsi=Math.min(...zem);
  if(h!==5 && h>=2.5 && h<=.75*nejnizsi) return h;
  return nejnizsi<=4.6 ? nejnizsi : Math.min(8,Math.max(3.9,.42*nejnizsi));
}

// Kudy vede cesta, tam je dvůr nebo průjezd, ne nízké křídlo.
function vedeCesta(cesty,k,zbytek) {
  for(const c of cesty) {
    if(c.most || c.x1<k.x0 || c.x0>k.x1 || c.z1<k.z0 || c.z0>k.z1) continue;
    let delka=0;
    for(let i=1;i<c.p.length;i++) {
      const [ax,az]=c.p[i-1], [bx,bz]=c.p[i], n=Math.min(400,Math.ceil(Math.hypot(bx-ax,bz-az)));
      for(let j=0;j<n;j++) if(zbytek(ax+(j+.5)/n*(bx-ax),az+(j+.5)/n*(bz-az)) && ++delka>=7) return true;
    }
  }
  return false;
}

export function doplnTela(domy,obrysy,pozemky=[],cesty=[]) {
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
  const trasy=cesty.map(c=>({p:c.p,most:c.most,...meze(c.p)}));
  const volne=pozemky.filter(q=>otevrene.has(q.typ) && q.p?.length>2).map(q=>({...q,...meze(q.p)}));
  let n=0;
  const pohlcene=new Set();
  // Menší obrys první. Větší kolem něj už pak ví, co je zastavěné.
  for(const k of seznam.sort((a,b)=>a.m2-b.m2)) {
    const casti=[...k.casti], hriste=volne.filter(q=>kryje(q,k));
    let bodu=0, zem=0, nahore=0, volno=0;
    const zbylo=new Uint8Array(sit*sit);
    for(let i=0;i<sit;i++) for(let j=0;j<sit;j++) {
      const x=k.x0+(i+.5)/sit*(k.x1-k.x0), z=k.z0+(j+.5)/sit*(k.z1-k.z0);
      if(!vBudove(k.b,x,z)) continue;
      bodu++;
      if(hriste.some(q=>vBudove(q,x,z))) volno++;
      const nad=casti.filter(d=>x>=d.x0 && x<=d.x1 && z>=d.z0 && z<=d.z1 && vBudove(d.b,x,z));
      if(nad.some(d=>!(d.b.spodek>=4))) zem++;
      else if(nad.length) nahore++;
      else zbylo[i*sit+j]=1;
    }
    // Vršky bez spodku podkládá ucel-map.js, ten zná výšku, ve které začínají.
    if(bodu<6 || nahore>=.15*bodu || volno>.08*bodu) continue;
    const chybi=1-(zem+nahore)/bodu, nizka=chybi<=.5;
    if(nizka && (chybi<.07 || chybi*k.m2<60)) continue;
    const uvnitr=casti.filter(d=>d.m2<=k.m2 && vBudove(k.b,(d.x0+d.x1)/2,(d.z0+d.z1)/2));
    const h=nizka ? vyskaPodnoze(k.b.h,uvnitr) : vyskaTela(k.b.h,k.m2,uvnitr);
    if(nizka) {
      const zbytek=(x,z)=>{
        const i=Math.floor((x-k.x0)/(k.x1-k.x0)*sit), j=Math.floor((z-k.z0)/(k.z1-k.z0)*sit);
        return i>=0 && i<sit && j>=0 && j<sit && !!zbylo[i*sit+j] && vBudove(k.b,x,z) && !casti.some(d=>vBudove(d.b,x,z));
      };
      if(!h || vedeCesta(trasy,k,zbytek)) continue;
    }
    const telo={...k.b,h,telo:true};
    if(nizka) { telo.podnoz=h; telo.dilyTela=uvnitr.map(d=>d.b); }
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

// Úřední evidence i seznamy staveb znají výšku a patra celé stavby. Podnož mrakodrapu
// by podle nich měla padesát pater, proto si nízká část nechá svou výšku. V Česku ji
// místo odhadu změří laser, a to jen mimo vyšší díly (domy-cz.js).
const celaStavba=['levels','rozsahPater','rsoPatra','evidencePatra','vyskaOSM','okap','fotoVyska','mereni','openBuildings'];
export function vratPodnoze(domy) {
  for(const b of domy) {
    if(!b.podnoz) continue;
    for(const k of celaStavba) delete b[k];
    b.tvar??='flat';
    if(!b.dmp) b.h=b.podnoz;
    // Dvě střechy ve stejné výšce by se při pohybu přebíjely.
    if(b.dilyTela?.some(d=>Math.abs(d.h-b.h)<.25)) b.h-=.4;
    delete b.dilyTela;
  }
}

// Věž, pavilon i nástavba patří ke stejné stavbě. Mají stejný účel jako tělo…
export function ucelDilu(domy) {
  const tela=new Map();
  for(const b of domy) if(b.telo && (b.typ || b.rodicTyp)) tela.set(b.id,b.typ || b.rodicTyp);
  if(tela.size) for(const b of domy) if(b.naTele && !b.typ && !b.rodicTyp && tela.has(b.naTele)) b.rodicTyp=tela.get(b.naTele);
  // Nízká část naopak patří k tomu, co na ní stojí.
  const dily=new Map();
  for(const b of domy) if(b.naTele && (b.typ || b.rodicTyp)) dily.set(b.naTele,b.typ || b.rodicTyp);
  for(const b of domy) if(b.podnoz && !b.typ && !b.rodicTyp && dily.has(b.id)) b.rodicTyp=dily.get(b.id);
}

// …i stejnou omítku a okna.
export function sladTela(domy) {
  const tela=new Map();
  for(const d of domy) if(d.telo) tela.set(d.telo,d);
  // Nízké křídlo má zdi podle největšího dílu, ostatní díly si nechají svůj vzhled.
  const hlavni=new Map();
  for(const d of domy) if(d.naTele && tela.get(d.naTele)?.podnoz) {
    const m2=plocha(d.p);
    if(!(hlavni.get(d.naTele)?.m2>=m2)) hlavni.set(d.naTele,{d,m2});
  }
  for(const [id,{d}] of hlavni) {
    const t=tela.get(id);
    t.styl=d.styl; t.omitka=d.omitka; t.barva=d.barva;
    if(!d.zed && !t.zed) { t.arch=d.arch; t.znaky=d.znaky; t.stylOken=d.stylOken; for(const k of ['povrch','obklad']) if(d[k]) t[k]=d[k]; else delete t[k]; }
    tela.delete(id);
  }
  if(tela.size) for(const d of domy) {
    const t=d.naTele && tela.get(d.naTele);
    if(!t) continue;
    d.styl=t.styl;
    d.omitka??=t.omitka;
    if(d.zed || t.zed) continue;
    d.arch=t.arch;
    d.znaky=t.znaky;
    d.stylOken=t.stylOken;
    for(const k of ['povrch','obklad']) if(t[k]) d[k]=t[k]; else delete d[k];
  }
}
