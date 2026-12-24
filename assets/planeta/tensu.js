// Japonský hrad. V mapě je to jen obrys s výškou, takže Himedži stálo ve hře jako
// holý hranol. Hlavní věž dostane kamennou podezdívku a zužující se bílá patra se
// širokými střechami. Obrys a výška jsou z mapy, počet a poměry pater jsou odhad
// podle dochovaných hradů: Himedži má ze 46 metrů 15 metrů podezdívky.
import { meze, omez, vBudove } from './prostor.js?v=b0e06344';
import { plocha } from './zastavba.js?v=b0e06344';

const stred=b=>{ const m=meze(b.p); return [(m.x0+m.x1)/2,(m.z0+m.z1)/2]; };

// Obdélník ve směru nejdelší hrany se stejnou plochou jako obrys
export function obdelnik(p) {
  let c=1, s=0, nej=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const x=p[i][0]-p[j][0], z=p[i][1]-p[j][1], l=Math.hypot(x,z);
    if(l>nej) { nej=l; c=x/l; s=z/l; }
  }
  const u=p.map(([x,z])=>x*c+z*s), v=p.map(([x,z])=>z*c-x*s);
  const u0=Math.min(...u), u1=Math.max(...u), v0=Math.min(...v), v1=Math.max(...v);
  const m=Math.min(1,Math.sqrt(plocha(p)/((u1-u0)*(v1-v0) || 1))), a=(u0+u1)/2, b=(v0+v1)/2;
  return {x:a*c-b*s,z:a*s+b*c,a:(u1-u0)*m,b:(v1-v0)*m,c,s};
}
const rohy=(o,a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[o.x+(u*o.c-v*o.s)/2,o.z+(u*o.s+v*o.c)/2]);

// Dlaždice mají buď změřenou výšku s podezdívkou, nebo počet pater krát 3,66 m.
// Patro hradní věže je vyšší než bytové, a podezdívku do pater nikdo nepočítá.
export function vyskaVeze(h,m2,vlozene) {
  if(!h || h===5) return omez(9+.5*Math.sqrt(m2),14,24);
  const pater=Math.round(h/3.66), zPater=h===Math.ceil(pater*3.66);
  if(zPater && (pater<7 || vlozene)) return pater*5.1*1.3;
  return zPater ? h*1.22 : h;
}

export function patraVeze(b,celkem) {
  // Hirošima má podezdívku v mapě jako výšku, ve které věž začíná.
  const o=obdelnik(b.p), podezdivka=b.spodek>0 ? b.spodek : celkem*(celkem>=38 ? .31 : .21), rodic=`tensu/${b.id}`;
  Object.assign(b,{h:podezdivka,hradVyska:podezdivka,typ:'pedestal',tvar:'flat',omitka:0xa19b8f,material:'stone',rodic});
  delete b.levels; delete b.vyskaOSM; delete b.spodek;
  const vez=celkem-podezdivka, n=omez(Math.round(vez/5.7),2,5), nahore=omez(.4+.03*(5-n),.4,.5), dily=[];
  const strmost=.62, vrsek=Math.min(.24*vez,strmost*.5*(o.b*.9*nahore+3)), patro=(vez-vrsek)/n;
  for(let i=0;i<n;i++) {
    const m=.92*(1-(1-nahore)*i/(n-1)), a=Math.max(4.4,o.a*m), s=Math.max(4,o.b*m), okap=podezdivka+(i+1)*patro, presah=omez(.09*s+.5,1.1,2.1);
    dily.push({id:`${b.id}/patro${i}`,p:rohy(o,a,s),spodek:podezdivka+i*patro,h:okap,typ:'mixed_use',hrad:'hrad',tvar:'flat',omitka:0xf3f0e8,
      pruceli:{roztec:2.4,sirka:.34,vyska:.27,odhad:true},rodic});
    dily.push({id:`${b.id}/strecha${i}`,p:rohy(o,a+2*presah,s+2*presah),spodek:okap-.45,h:okap-.15+strmost*(.5*s+presah),typ:'roof',
      tvar:'hipped',vyskaStrechy:strmost*(.5*s+presah),materialStrechy:'roof_tiles',barvaStrechy:b.barvaStrechy ?? 0x6a7277,rodic});
  }
  return dily;
}

export function japonskeHrady(domy,hrady,meta) {
  let vezi=0;
  const patri=(b,sidlo)=>{ b.sidlo=sidlo; return b; };
  const stoji=[];
  for(const h of hrady) {
    if(h.hrad==='palac' || h.hrad==='zricenina' || stoji.some(q=>Math.hypot(q[0]-h.x,q[1]-h.z)<150)) continue;
    const blizko=domy.map(b=>({b,m:stred(b)})).filter(({b,m})=>Math.hypot(m[0]-h.x,m[1]-h.z)<110 &&
      (!b.typ || ['castle','museum','tower','attraction','monument'].includes(b.typ)) && !b.diry?.length);
    let nej;
    for(const {b,m} of blizko) {
      const m2=plocha(b.p), {a,b:s}=obdelnik(b.p);
      const pod=vBudove(b,h.x,h.z) && b.typ==='castle';
      if(b.spodek>.45*b.h || m2<(pod ? 95 : 180) || m2>1800 || Math.max(a,s)>(pod ? 2.1 : 1.75)*Math.min(a,s)) continue;
      // Ósaka má v sobě ještě tři menší obrysy, každý o pár pater vyšší.
      const uvnitr=blizko.filter(q=>q.b!==b && Math.hypot(q.m[0]-m[0],q.m[1]-m[1])<5 && plocha(q.b.p)<m2 && vBudove(b,...q.m));
      const vrch=Math.max(b.h || 5,...uvnitr.map(q=>q.b.h || 5));
      if(vrch<17 && !(pod && vrch===5)) continue;
      // Věž stojí v parku. Dům mezi ostatními vysokými domy hrad není.
      if(!pod && blizko.filter(q=>q.b!==b && !uvnitr.includes(q) && q.b.h>=14 && Math.hypot(q.m[0]-m[0],q.m[1]-m[1])<90).length>1) continue;
      const vaha=vrch+(pod ? 20 : 0);
      if(!nej || vaha>nej.vaha) nej={b,m,m2,uvnitr,vrch,vaha};
    }
    if(!nej) continue;
    for(const q of nej.uvnitr) domy.splice(domy.indexOf(q.b),1);
    const sidlo='sidlo/'+nej.b.id;
    domy.push(...patraVeze(nej.b,vyskaVeze(nej.vrch,nej.m2,nej.uvnitr.length)).map(b=>patri(b,sidlo)));
    patri(nej.b,sidlo);
    stoji.push(nej.m);
    vezi++;
    // Menší věže a chodby kolem mají stejné bílé zdi a malá okna.
    for(const {b,m} of blizko) if(b!==nej.b && !nej.uvnitr.some(q=>q.b===b) && Math.hypot(m[0]-nej.m[0],m[1]-nej.m[1])<75 && (!b.h || b.h<16) && plocha(b.p)<900) {
      patri(b,sidlo).hrad='hrad'; b.omitka??=0xf0ece2; b.pruceli??={roztec:3.2,sirka:.24,vyska:.27,odhad:true};
      if(!b.tvar && plocha(b.p)>12) { b.tvar=b.p.length===4 ? 'hipped' : 'gabled'; b.vyskaStrechy=omez(.31*obdelnik(b.p).b,1,3.4); b.materialStrechy??='roof_tiles'; b.barvaStrechy??=0x6a7277; }
    }
  }
  if(vezi && meta) meta.hrady={hrady:vezi,strechy:0,veze:vezi,vysky:vezi,cimburi:0};
}
