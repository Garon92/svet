// Odhad střechy se u běžných domů zastaví pod 27 metry, protože výš už stojí
// věžáky s plochou střechou. Loď katedrály je ale vysoká taky a končila rovně
// jako krabice. Mapa u ní uvádí celkovou výšku i s hřebenem, takže střechu
// uvnitř té výšky jen dokreslíme. Sklon je odhad podle kraje.
import { meze, vBudove } from './prostor.js?v=e7b9c999';
import { plocha } from './zastavba.js?v=e7b9c999';

const chramy=new Set(['church','chapel','basilica','cathedral','monastery','religious']);
// Výška střechy vůči šířce lodi a nejvyšší podíl z výšky celé stavby.
const strmost={
  stred:[.75,.45], sever:[.75,.45], zapad:[.6,.4],
  stredomori:[.24,.25], kolonie:[.24,.25], atlantik:[.24,.25],
  monzun:[.4,.3], vysocina:[.4,.3], tropy:[.4,.3],
};

const gotika=new Set(['FRA','BEL','NLD','LUX']);

// Šířka lodi z nejtěsnějšího obdélníku kolem půdorysu. Příčná loď a kaple
// obdélník rozšíří, proto ji hlídá i plocha dělená délkou.
export function sirkaLodi(p,m2) {
  let nej=Infinity, sirka=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const l=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);
    if(l<2) continue;
    const u=(p[i][0]-p[j][0])/l, v=(p[i][1]-p[j][1])/l;
    let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
    for(const [x,z] of p) {
      const a=x*u+z*v, b=z*u-x*v;
      a0=Math.min(a0,a); a1=Math.max(a1,a); b0=Math.min(b0,b); b1=Math.max(b1,b);
    }
    const s=(a1-a0)*(b1-b0);
    if(s<nej) { nej=s; sirka=Math.min(a1-a0,b1-b0,1.1*m2/Math.max(a1-a0,b1-b0)); }
  }
  return sirka;
}

export function strechyLodi(domy,profil,meta) {
  // Francouzská gotika má krov skoro stejně strmý jako česká. Anglická ne.
  const miry=profil.region==='zapad' && gotika.has(profil.stat) ? [.75,.42] : strmost[profil.region];
  if(!meta || !miry) return;
  const rody=new Map();
  for(const b of domy) {
    if(!chramy.has(b.typ) && !chramy.has(b.rodicTyp) || !(b.h>0) || b.kamen) continue;
    const id=b.rodic || b.id;
    if(!rody.has(id)) rody.set(id,[]);
    const m2=plocha(b.p);
    let obvod=0;
    for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) obvod+=Math.hypot(b.p[i][0]-b.p[j][0],b.p[i][1]-b.p[j][1]);
    rody.get(id).push({b,m2,kulatost:4*Math.PI*m2/(obvod*obvod || 1),...meze(b.p)});
  }
  let n=0;
  for(const casti of rody.values()) {
    // Kostel s kupolí je barokní nebo mladší a strmou gotickou střechu nemá.
    const kupole=casti.some(q=>q.b.vrsek==='kupole' || q.b.tvar==='dome');
    // Kdo zakreslil katedrálu do posledního dílu a střechu neuvedl, nejspíš
    // vynechal terasu. Po střeše se dá obejít Sevilla i milánský dóm.
    if(miry[0]<.3 && (profil.stat==='ESP' || profil.stat==='PRT' || casti.some(q=>q.m2>500 && !q.b.tvar && q.b.spodek>0 && q.b.h-q.b.spodek>=30)) &&
      casti.filter(q=>q.m2>150).length>6) continue;
    for(const k of casti) {
      const {b,m2}=k, T=b.h-(b.spodek || 0);
      if(b.tvar || b.tambur || b.drik || b.diry?.length || b.h<14 || T<2 || b.p.length>144 || b.sklonDmp<.7) continue;
      // Věž poznáme podle štíhlosti, její vršek řeší kostel() a vrsky.js.
      if(m2<150 || m2>6000 || T>(m2>350 ? 2.45 : 2.2)*Math.sqrt(m2)) continue;
      const sirka=sirkaLodi(b.p,m2);
      if(!(sirka>5 && sirka<46)) continue;
      // Podnož pod vyšší lodí zůstane rovná, ochozy bočních lodí se zvednou k ní.
      let bodu=0, zakryto=0;
      for(let i=0;i<64;i++) {
        const x=k.x0+(i%8+.5)/8*(k.x1-k.x0), z=k.z0+(Math.floor(i/8)+.5)/8*(k.z1-k.z0);
        if(!vBudove(b,x,z)) continue;
        bodu++;
        if(casti.some(q=>q!==k && q.b.h>b.h+1 && (q.b.spodek || 0)<b.h+3 && x>=q.x0 && x<=q.x1 && z>=q.z0 && z<=q.z1 && vBudove(q.b,x,z))) zakryto++;
      }
      if(!bodu || zakryto>.6*bodu) continue;
      // Díl posazený na nižší loď bývá v mapě střecha sama.
      const strme=kupole ? Math.min(.4,miry[0]) : miry[0];
      b.vyskaStrechy=b.spodek && T<=.9*sirka ? T : Math.min(strme*sirka,miry[1]*T);
      // Osmiboké křtitelnice a kaple mají jehlan, hřeben by na nich trčel do stran.
      b.tvar=b.p.length>=6 && k.kulatost>.86 ? 'pyramidal' : 'gabled';
      b.strechaLodi=true;
      n++;
    }
  }
  if(n) meta.strechyLodi=n;
}
