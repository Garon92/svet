// Městské hradby a dlouhé zdi. Mapa vede takovou zeď jako jeden dlouhý dům, takže měla
// rovný vršek a dole ve svahu vyrostla do desítek metrů (Hladová zeď na Petříně).
// Tady se rozdělí na kusy, které kopírují terén, a v místě cest dostane brány.
import { meze, omez, vBudove, uvnitr, generator } from './prostor.js?v=1d1dc64e';
import { plocha } from './zastavba.js?v=1d1dc64e';
import { zed } from './ucel.js?v=1d1dc64e';

const OKRAJ=1276, NEJVIC=1100;

// Plocha pásu je šířka krát délka, polovina obvodu je jejich součet.
export function pas(b) {
  let m2=plocha(b.p), h=0;
  for(const p of [b.p,...(b.diry || [])]) {
    if(p!==b.p) m2-=plocha(p);
    for(let i=0,j=p.length-1;i<p.length;j=i++) h+=Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1])/2;
  }
  const w=(h-Math.sqrt(Math.max(0,h*h-4*m2)))/2;
  return {w,L:h-w,m2};
}

// Vyšší zeď musí být tlustší. Půl metru unese dva metry, dva metry pět, šest metrů dvacet.
export const unese=w=>1.6+1.3*w**1.5;
const naTloustku=h=>omez(((h-1.6)/1.3)**(2/3) || 0,.7,4.4);

// Úzký dlouhý půdorys bez účelu je zeď. Trubkové domy v Hanoji jsou stejně úzké, stojí ale
// v řadě s dalšími. Zeď má aspoň po jedné straně volno.
export function jeZed(b,q,kolem) {
  if(!(q.w<2.6 && q.L>=12*q.w && q.L>=10 || q.w<1.4 && q.L>=7*q.w && q.L>=6)) return false;
  if(b.rodic || b.rodicTyp || b.spodek>0 || b.min_height>0 || b.greenhouse || b.kamen || b.nosnikMostu || b.dilOMT || b.h>=30 && q.L<30*q.w || b.levels>2 || b.obchody?.length) return false;
  if(b.typ && !['yes','building','wall','castle','ruins','historic','unclassified','unknown','other'].includes(b.typ)) return false;
  let vedle=0, celkem=0;
  for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) {
    const [x,z]=b.p[j], dx=b.p[i][0]-x, dz=b.p[i][1]-z, l=Math.hypot(dx,dz);
    if(l<1.5*q.w) continue;
    for(let t=1.5;t<l;t+=3) for(const k of [-1,1]) {
      const u=x+dx*t/l-dz/l*k*.9, v=z+dz*t/l+dx/l*k*.9;
      if(uvnitr(b.p,u,v)) continue;
      celkem++;
      if(kolem(u,v).some(d=>d!==b && vBudove(d,u,v))) vedle++;
    }
  }
  return vedle<=.45*celkem;
}

// Prstenec bodů [x, z, švy]: třetí číslo říká, že hrana od bodu dál je jen řez mezi kusy.
const delky=p=>{ let s=0; const v=[0]; for(let i=0;i<p.length;i++) { const q=p[(i+1)%p.length]; v.push(s+=Math.hypot(q[0]-p[i][0],q[1]-p[i][1])); } return v; };

// Střed příčky musí být uprostřed zdi. U švu rozpojeného prstence by jinak
// vedla podél líce a oddělila vnější obrys od vnitřního.
function naStred(p,x,z,mezera) {
  for(let i=0;i<p.length;i++) {
    if(p[i][2]) continue;
    const [u,v]=p[i], q=p[(i+1)%p.length], a=q[0]-u, c=q[1]-v, t=omez(((x-u)*a+(z-v)*c)/(a*a+c*c || 1),0,1);
    if((x-u-a*t)**2+(z-v-c*t)**2<mezera*mezera) return false;
  }
  return true;
}

// Příčka z bodu na obrysu k nejbližší protější stěně. Vrátí tu, která pás nejlíp půlí,
// a výškový rozdíl terénu podél jeho osy.
function pricka(p,w,teren) {
  const s=delky(p), S=s[p.length], krok=Math.max(1.4,Math.min(4,S/48));
  let nej, min=Infinity, max=-Infinity;
  const vyska=(x,z)=>{ const h=teren(x,z); if(h<min) min=h; if(h>max) max=h; };
  for(let i=0;i<p.length;i++) {
    // Spád počítáme až do konců pásu, příčky u nich už nevedou.
    if(s[i+1]-s[i]<1.6*w+.5) vyska((p[i][0]+p[(i+1)%p.length][0])/2,(p[i][1]+p[(i+1)%p.length][1])/2);
    if(p[i][2]) continue;
    const [x,z]=p[i], [u,v]=p[(i+1)%p.length], l=s[i+1]-s[i], n=Math.max(1,Math.round(l/krok));
    for(let k=0;k<n;k++) {
      const t=(k+.5)/n, ax=x+(u-x)*t, az=z+(v-z)*t, sa=s[i]+l*t;
      let b;
      for(let j=0;j<p.length;j++) {
        if(j===i || p[j][2]) continue;
        const [c,d]=p[j], q=p[(j+1)%p.length], e=q[0]-c, f=q[1]-d, m=e*e+f*f;
        if(m<1e-6) continue;
        const r=omez(((ax-c)*e+(az-d)*f)/m,0,1), bx=c+e*r, bz=d+f*r, o=Math.hypot(ax-bx,az-bz), sb=s[j]+(s[j+1]-s[j])*r;
        const oblouk=Math.min(Math.abs(sa-sb),S-Math.abs(sa-sb));
        if(o>2.3*w+.6 || o<.2*w || oblouk<1.6*w+.8 || b && o>=b.o) continue;
        b={o,oblouk,j,r,bx,bz};
      }
      if(!b) continue;
      const mx=(ax+b.bx)/2, mz=(az+b.bz)/2;
      vyska(mx,mz);
      const cena=Math.abs(b.oblouk-S/2)+1.6*b.o;
      if((!nej || cena<nej.cena) && uvnitr(p,mx,mz) && naStred(p,mx,mz,.3*Math.min(b.o,w))) nej={cena,i,t,a:[ax,az],j:b.j,b:[b.bx,b.bz]};
    }
  }
  return nej && {...nej,spad:max-min};
}

function rozpul(p,{i,j,a,b}) {
  const cast=(i,j,a,b)=>{
    const v=[[...a,p[i][2]]];
    for(let k=(i+1)%p.length,n=0;n<=p.length;k=(k+1)%p.length,n++) { v.push(p[k]); if(k===j) break; }
    v.push([...b,true]);
    return v.filter((q,k)=>{ const r=v[(k+1)%v.length]; return Math.hypot(q[0]-r[0],q[1]-r[1])>.03; });
  };
  return [cast(i,j,a,b),cast(j,i,b,a)];
}

// Kus smí po délce klesnout nejvýš o metr a kousek. Rovná zeď zůstane v dlouhých dílech.
export function rozdelPas(p,w,teren,{spad=1.15,nejdel=26,nejkrat=3.4,limit=NEJVIC}={}) {
  const hotovo=[], fronta=[p.map(([x,z,s])=>[x,z,s])];
  while(fronta.length) {
    const q=fronta.pop();
    if(q.length<3) continue;
    const L=delky(q)[q.length]/2-w;
    const rez=hotovo.length+fronta.length<limit && L>Math.max(nejkrat,1.7*w) && pricka(q,w,teren);
    if(!rez || L<=nejdel && rez.spad<=spad) { hotovo.push(q); continue; }
    const casti=rozpul(q,rez);
    if(casti.some(c=>c.length<3)) hotovo.push(q); else fronta.push(...casti);
  }
  return hotovo;
}

// Prstenec s dírou rozřízneme nejkratší příčkou, zbude jediný dlouhý pás.
function rozpojit(b) {
  let p=b.p.map(q=>[...q]);
  for(const dira of b.diry || []) {
    let nej={o:Infinity};
    p.forEach((q,i)=>dira.forEach((r,j)=>{ const o=Math.hypot(q[0]-r[0],q[1]-r[1]); if(!q[2] && o<nej.o) nej={o,i,j}; }));
    if(!(nej.o<30)) continue;
    let d=[...dira.slice(nej.j),...dira.slice(0,nej.j)].map(q=>[...q]);
    const smer=r=>r.reduce((s,q,i)=>s+q[0]*r[(i+1)%r.length][1]-r[(i+1)%r.length][0]*q[1],0);
    if(smer(p)*smer(d)>0) d=[d[0],...d.slice(1).reverse()];
    const a=p[nej.i];
    p=[...p.slice(0,nej.i),[a[0],a[1],true],...d,[d[0][0],d[0][1],true],[...a],...p.slice(nej.i+1)];
  }
  return p;
}

// Čára z mapy dostane tloušťku. Uzavřená hradba nemá na švu zuby.
export function pruhZdi(cara,w) {
  const c=cara.filter((q,i)=>!i || Math.hypot(q[0]-cara[i-1][0],q[1]-cara[i-1][1])>.4), n=c.length;
  if(n<2) return;
  const kruh=n>3 && Math.hypot(c[0][0]-c[n-1][0],c[0][1]-c[n-1][1])<.5, vlevo=[], vpravo=[];
  for(let i=0;i<n;i++) {
    const a=c[i ? i-1 : kruh ? n-2 : 0], b=c[i], d=c[i<n-1 ? i+1 : kruh ? 1 : i];
    const smer=(p,q)=>{ const x=q[0]-p[0], z=q[1]-p[1], l=Math.hypot(x,z); return l>.01 ? [x/l,z/l] : null; };
    const u=smer(a,b) || smer(b,d), v=smer(b,d) || u;
    let x=-(u[1]+v[1]), z=u[0]+v[0], l=Math.hypot(x,z);
    if(l<.3) { x=-u[1]; z=u[0]; l=1; }
    const k=Math.min(1.7,1/Math.max(.2,(x*-u[1]+z*u[0])/l))*w/2/l;
    vlevo.push([b[0]+x*k,b[1]+z*k]); vpravo.push([b[0]-x*k,b[1]-z*k]);
  }
  vlevo[n-1][2]=kruh; vpravo.reverse(); vpravo[n-1][2]=kruh;
  return [...vlevo,...vpravo];
}

// Průnik kusu s polorovinou k≤c. Nová hrana je řez, ne líc zdi.
function orizni(p,nx,nz,c) {
  const v=[];
  for(let i=0;i<p.length;i++) {
    const a=p[i], b=p[(i+1)%p.length], k=a[0]*nx+a[1]*nz-c, l=b[0]*nx+b[1]*nz-c;
    const prusecik=()=>{ const t=k/(k-l); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; };
    if(k<=0) { if(l>0) { v.push(a,[...prusecik(),true]); } else v.push(a); }
    else if(l<=0) v.push([...prusecik(),a[2]]);
  }
  const q=v.filter((a,i)=>{ const b=v[(i+1)%v.length]; return Math.hypot(a[0]-b[0],a[1]-b[1])>.02; });
  return q.length>2 && plocha(q)>.05 ? q : null;
}

const osa=p=>{ let nej=0, u=[1,0]; for(let i=0;i<p.length;i++) { const a=p[i], b=p[(i+1)%p.length], l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(!a[2] && l>nej) { nej=l; u=[(b[0]-a[0])/l,(b[1]-a[1])/l]; } } return u; };

// Bod o kousek dál po cestě. Na jejím konci zůstane stát.
function poCeste(t,i,s) {
  for(;;) {
    const [x,z]=t.p[i-1], [u,v]=t.p[i], l=Math.hypot(u-x,v-z);
    if(s>=0 && s<=l || s<0 && i===1 || s>l && i===t.p.length-1) { const k=l ? omez(s/l,0,1) : 0; return [x+(u-x)*k,z+(v-z)*k]; }
    if(s<0) { i--; s+=Math.hypot(t.p[i][0]-t.p[i-1][0],t.p[i][1]-t.p[i-1][1]); } else { s-=l; i++; }
  }
}
// Cesta musí vést z jedné strany zdi na druhou. Stezka po ochozu ani schody nahoru bránu neotevřou.
function skrz(c,x,z,ux,uz,w,napric) {
  const s=((x-c.x)*uz-(z-c.z)*ux)/(c.dx*uz-c.dz*ux), d=w/napric+1.8;
  const strana=([a,b])=>(a-x)*-uz+(b-z)*ux, a=strana(poCeste(c.t,c.i,s-d)), b=strana(poCeste(c.t,c.i,s+d));
  return a*b<0 && Math.min(Math.abs(a),Math.abs(b))>.32*w;
}

function brany(p,cesty,w) {
  const m=meze(p), [ux,uz]=osa(p), x=(m.x0+m.x1)/2, z=(m.z0+m.z1)/2;
  for(const c of cesty) {
    if(c.x0>m.x1 || c.x1<m.x0 || c.z0>m.z1 || c.z1<m.z0) continue;
    const napric=Math.abs(c.dx*uz-c.dz*ux);
    if(napric<.42) continue;
    const nx=-c.dz, nz=c.dx, k=c.x*nx+c.z*nz, r=c.r;
    const stred=[[nx,nz,k+r],[-nx,-nz,r-k],[c.dx,c.dz,c.x*c.dx+c.z*c.dz+c.l+.4],[-c.dx,-c.dz,.4-c.x*c.dx-c.z*c.dz]].reduce((q,[a,b,d])=>q && orizni(q,a,b,d),p);
    if(!stred || !skrz(c,x,z,ux,uz,w,napric)) continue;
    const zbytek=[orizni(p,nx,nz,k-r),orizni(p,-nx,-nz,-k-r)].filter(Boolean);
    const otvor=[[nx,nz,k+r],[-nx,-nz,r-k]].reduce((q,[a,b,d])=>q && orizni(q,a,b,d),p);
    return [...zbytek.flatMap(q=>brany(q,cesty,w)),...(otvor ? [{p:otvor,cesta:c}] : [])];
  }
  return [{p}];
}

function sitCest(data) {
  const bunky=new Map();
  for(const t of [...data.roads,...(data.tunely || [])]) {
    if(t.most || !t.p || t.koleje && t.tunel) continue;
    const r=omez((t.w || 2)/2+.45,1.15,5.5), vyska=t.koleje ? 5.6 : t.trida==='path' ? 2.75 : 4.1;
    for(let i=1;i<t.p.length;i++) {
      const [x,z]=t.p[i-1], [u,v]=t.p[i], l=Math.hypot(u-x,v-z);
      if(l<.05) continue;
      const q={t,i,x,z,l,r,vyska,siroka:t.w>8.5,dx:(u-x)/l,dz:(v-z)/l,x0:Math.min(x,u)-r,x1:Math.max(x,u)+r,z0:Math.min(z,v)-r,z1:Math.max(z,v)+r};
      for(let a=Math.floor(q.x0/40);a<=Math.floor(q.x1/40);a++) for(let b=Math.floor(q.z0/40);b<=Math.floor(q.z1/40);b++) {
        const k=a*4096+b;
        if(bunky.has(k)) bunky.get(k).push(q); else bunky.set(k,[q]);
      }
    }
  }
  return m=>{
    const v=new Set();
    for(let a=Math.floor(m.x0/40);a<=Math.floor(m.x1/40);a++) for(let b=Math.floor(m.z0/40);b<=Math.floor(m.z1/40);b++) for(const q of bunky.get(a*4096+b) || []) v.add(q);
    return [...v];
  };
}

function sitDomu(domy) {
  const bunky=new Map(), nic=[];
  for(const b of domy) {
    const m=meze(b.p);
    for(let i=Math.floor((m.x0-1)/40);i<=Math.floor((m.x1+1)/40);i++) for(let j=Math.floor((m.z0-1)/40);j<=Math.floor((m.z1+1)/40);j++) {
      const k=i*4096+j;
      if(bunky.has(k)) bunky.get(k).push(b); else bunky.set(k,[b]);
    }
  }
  return (x,z)=>bunky.get(Math.floor(x/40)*4096+Math.floor(z/40)) || nic;
}

const kameny=[0xb7aa92,0xa99c86,0xc2b69e,0x9f9480], omitky=[0xc9c1b1,0xb9b0a2,0xd2cabb,0xbfb39d], cihly=[0xa8593f,0x9c5140,0xb06a4c];
// Hradby z cihel, dusané hlíny nebo šedých cihel poznáme podle kraje, ne podle mapy.
function zdivo({region,stat,odhadJizdy},los) {
  stat??=odhadJizdy;
  const vyber=b=>b[Math.floor(los*b.length)];
  if(stat==='MAR') return {barva:vyber([0xc48a66,0xb97f5c,0xcb9773]),povrch:zed.omitka};
  if(region==='suche') return {barva:vyber([0xcfb083,0xc3a070,0xd8bd92]),povrch:zed.kamen};
  if(['CHN','KOR','PRK','VNM','MNG'].includes(stat)) return {barva:vyber([0x8d8880,0x99938a,0x857f77]),povrch:zed.kamen};
  if(['NLD','BEL','DNK','POL','LTU','LVA'].includes(stat)) return {barva:vyber(cihly),povrch:zed.cihla};
  return {barva:vyber(kameny),povrch:zed.kamen};
}

export function postavHradby(budovy,data,profil,teren) {
  const mapa=data.hradbyMapy || [], domy=budovy.filter(b=>b.p?.length>2), rozmery=new Map();
  const mira=b=>{ if(!rozmery.has(b)) rozmery.set(b,pas(b)); return rozmery.get(b); };
  const kolem=sitDomu(domy), nove=[], pryc=new Set();
  const uzke=domy.filter(b=>{ const q=mira(b); return q.w<9 && q.L>3.5*q.w && q.L>8; });
  let pocet=0;
  const kusy=[];
  const pridej=(p,w,h,o)=>{
    // V dálce stačí delší kusy, jinak by jedna hradba v horách vyčerpala celý rozpočet.
    const m=meze(p.map(q=>q)), dalka=Math.hypot(omez(0,m.x0,m.x1),omez(0,m.z0,m.z1));
    for(const q of rozdelPas(p,w,teren,{spad:dalka>420 ? 2.4 : 1.15,nejkrat:dalka>420 ? 7 : 3.4,limit:NEJVIC-kusy.length})) kusy.push({p:q,h,w,...o});
  };
  // Tutéž hradbu mívá mapa zároveň jako dům. Dům pak dostane její vlastnosti, čára zmizí.
  const znacky=new Map();
  const vlastni=data.pamatky?.some(p=>p.id==='velkaZed') ? [] : mapa;
  for(const [i,h] of vlastni.entries()) {
    const los=generator(['hradba',Math.round(h.p[0][0]/40),Math.round(h.p[0][1]/40)])();
    const q=h.plocha ? pas(h) : null;
    const vychozi=h.zricenina ? 2.3+1.3*los : h.operna ? 4.5 : h.historicka ? 7 : 4.6;
    const w=q ? q.w : h.sirka || naTloustku(h.vyska || vychozi);
    const vyska=Math.max(.6,Math.min(h.vyska || (q ? Math.min(vychozi,1.15*unese(w)) : vychozi),q ? 1.6*unese(w) : 30));
    let shoda=0, celkem=0, dum;
    for(let k=0;k<h.p.length;k++) {
      const a=h.p[k], b=h.p[k+1] || (h.plocha ? h.p[0] : null);
      if(!b) break;
      for(const t of [.02,.35,.68]) {
        const x=a[0]+(b[0]-a[0])*t, z=a[1]+(b[1]-a[1])*t;
        if(Math.max(Math.abs(x),Math.abs(z))>1270) continue;
        celkem++;
        const d=kolem(x,z).find(d=>uzke.includes(d) && uBudovy(d,x,z,1.1));
        if(d) { shoda++; dum=d; }
      }
    }
    if(celkem && shoda>.5*celkem) { znacky.set(dum,{...h,vyska:h.vyska ? vyska : 0,los}); continue; }
    const pasy=h.plocha ? [rozpojit(h)] : vyrezCary(h.p).map(c=>pruhZdi(c,w)).filter(Boolean);
    for(const p of pasy) pridej(p,w,vyska,{...zdivo(profil,los),zricenina:h.zricenina,zuby:!h.zricenina && !h.operna && vyska>=3.6 && w>=1.1,id:'hradba/'+i,los,cizi:true});
  }
  for(const b of uzke) {
    const q=mira(b), h=znacky.get(b);
    if(!h && !jeZed(b,q,kolem)) continue;
    const los=generator(['zed',b.id])(), strop=unese(q.w), zname=b.vyskaOSM || (b.h!==5 ? b.h : 0);
    const kamenna=h || b.typ==='castle' || b.zricenina || q.w>=1.3 && q.L>=55;
    // Letecké měření míří na koruny stromů kolem zdi, proto rozhoduje i tloušťka.
    const vyska=Math.max(.7,Math.min(h?.vyska || zname || (kamenna ? Math.min(5.2,strop) : 2.3),(h ? 1.15 : 1)*strop));
    pryc.add(b);
    pridej(rozpojit(b),q.w,vyska,{...(kamenna ? zdivo(profil,los) : {barva:b.omitka ?? omitky[Math.floor(los*omitky.length)],povrch:zed.omitka}),
      zricenina:b.zricenina && !h || h?.zricenina,zuby:!!(h ? !h.zricenina && !h.operna : b.cimburi) && vyska>=3 && q.w>=1.1,id:b.id,los});
  }
  const cesty=kusy.length ? sitCest(data) : null;
  // Bránu, věž nebo dům ve zdi má mapa zvlášť. Kus, který do nich zasahuje, tam skončí.
  const vDome=(x,z)=>kolem(x,z).some(d=>!pryc.has(d) && vBudove(d,x,z));
  for(let i=0;i<kusy.length;i++) {
    const k=kusy[i];
    if(!k.cizi || k.drobny) continue;
    const [ux,uz]=osa(k.p), m=meze(k.p), x=(m.x0+m.x1)/2, z=(m.z0+m.z1)/2, l=Math.max(...k.p.map(([a,b])=>Math.abs((a-x)*ux+(b-z)*uz)));
    if(l<4 || kusy.length>=NEJVIC || ![-.9,-.6,-.3,0,.3,.6,.9].some(t=>vDome(x+ux*l*t,z+uz*l*t))) continue;
    const casti=rozdelPas(k.p,k.w,teren,{nejdel:4.6,limit:NEJVIC-kusy.length});
    kusy.splice(i,1,...casti.map(p=>({...k,p,drobny:true})));
  }
  for(const k of kusy) {
    const m=meze(k.p), x=(m.x0+m.x1)/2, z=(m.z0+m.z1)/2;
    if(Math.max(Math.abs(x),Math.abs(z))>1278) continue;
    if(k.cizi && vDome(x,z)) continue;
    if(teren(x,z)<=.05) continue;
    for(const {p,cesta} of brany(k.p,cesty(m),k.w)) {
      let h=k.h, spodek=0;
      if(k.zricenina) h=Math.max(.5,h*(.72+.5*generator(['zub',Math.round(p[0][0]*3),Math.round(p[0][1]*3)])()));
      if(cesta) {
        if(cesta.siroka || h<cesta.vyska+.75 || k.zricenina) { pocet++; continue; }
        spodek=cesta.vyska;
        pocet++;
      }
      const svy=p.flatMap((q,i)=>q[2] ? [i] : []);
      nove.push({id:k.id+'/kus'+nove.length,p:p.map(([a,b])=>[a,b]),typ:'wall',h:h+.001,hradVyska:h+.001,tvar:'flat',omitka:k.barva,zidka:k.povrch,
        ...(spodek ? {spodek} : {}),...(k.zuby ? {cimburi:true} : {}),...(svy.length ? {svy} : {}),...(k.zricenina ? {zricenina:true} : {})});
    }
  }
  if(!nove.length) return budovy;
  if(data.meta) data.meta.hradby={kusy:nove.length,brany:pocet,domy:pryc.size,mapa:vlastni.length-znacky.size};
  return [...budovy.filter(b=>!pryc.has(b)),...nove];
}

function uBudovy(b,x,z,mezera) {
  if(vBudove(b,x,z)) return true;
  for(let i=0,j=b.p.length-1;i<b.p.length;j=i++) {
    const [u,v]=b.p[j], a=b.p[i][0]-u, c=b.p[i][1]-v, t=omez(((x-u)*a+(z-v)*c)/(a*a+c*c || 1),0,1);
    if((x-u-a*t)**2+(z-v-c*t)**2<mezera*mezera) return true;
  }
  return false;
}

// Hradba bývá v mapě přes několik kilometrů. Kusy mimo výřez světa vynecháme.
function vyrezCary(p) {
  const ven=[];
  let kus=null;
  for(let i=1;i<p.length;i++) {
    const [x,z]=p[i-1], dx=p[i][0]-x, dz=p[i][1]-z;
    let a=0, b=1;
    for(const [q,d] of [[x,dx],[z,dz]]) {
      if(Math.abs(d)<1e-9) { if(Math.abs(q)>OKRAJ) a=2; continue; }
      const s=(-OKRAJ-q)/d, t=(OKRAJ-q)/d;
      a=Math.max(a,Math.min(s,t)); b=Math.min(b,Math.max(s,t));
    }
    if(a>=b) { kus=null; continue; }
    if(!kus || a>0) ven.push(kus=[[x+dx*a,z+dz*a]]);
    kus.push([x+dx*b,z+dz*b]);
    if(b<1) kus=null;
  }
  return ven;
}
