// Bod provozovny určuje využití přízemí, nikoliv všech pater. Ze stejné
// vektorové dlaždice stačí souřadnice, druh a vazba na obrys, bez názvů.
import { meze, vBudove } from './prostor.js?v=0e2b0245';
import { plocha } from './zastavba.js?v=0e2b0245';
import { rozlisObrysy } from './obrysy-mist.js?v=0e2b0245';

const haly=new Set(['ice_rink','sports_hall','sports_centre','fieldhouse','arena']);
const stravovani=new Set(['restaurant','cafe','fast_food','bar','pub','ice_cream']);
const prodej=new Set(['shop','grocery','clothing_store','bakery','butcher','pharmacy','hairdresser','alcohol_shop','books','florist']);
const velke=new Set(['supermarket','mall','department_store','hypermarket']);

export function provozBodu(t){
  if(t.indoor && t.indoor!=='no' || t.level!=null && Number(t.level)!==0 || t.layer<0) return;
  if(velke.has(t.class))return t.class;
  if(haly.has(t.class)) return t.class;
  if(stravovani.has(t.class)) return 'jidlo';
  if(!prodej.has(t.class) || ['vacant','closed','no','disused','kiosk'].includes(t.subclass)) return;
  if(velke.has(t.subclass)) return t.subclass;
  return t.class==='books' || t.subclass==='books' ? 'knihy' : 'obchod';
}

const zony=['','retail','industrial','garages','commercial','school','university','college','hospital','kindergarten'];
export const typZony=k=>Math.max(0,zony.indexOf(k));

// Zóna je slabší vodítko než účel konkrétní stavby. Použijeme ji jen
// u odpovídajícího půdorysu a výšky, nikoliv pro drobné stavby ve dvoře.
function doplnZeZony({zony:p,size:n,step,instituce},b){
  if(!p && !instituce || b.spodek || b.rodic || b.rodicTyp || b.sklenik || b.greenhouse ||
    b.kamen || b.diry?.length || b.pruceli?.presne || b.p.length>130 || b.p.length<3 ||
    b.typ && !['building','yes'].includes(b.typ) || b.subtype && b.subtype!=='other' ||
    b.tvar && !['flat','skillion'].includes(b.tvar))return;
  const {x0,x1,z0,z1}=meze(b.p);
  const x=(x0+x1)/2,z=(z0+z1)/2;
  const m2=plocha(b.p);
  if(instituce && m2>135 && b.h<=57 && !b.obchody && b.material!=='metal'){
    for(const a of instituce){
      if(x<a.x0 || x>a.x1 || z<a.z0 || z>a.z1 || !vBudove(a,x,z))continue;
      let n=0;
      for(const [u,v] of b.p)if(vBudove(a,u*.96+x*.04,v*.96+z*.04))n++;
      if(n<b.p.length*.8)continue;
      b.typ=a.druh;
      b.odhadZony=true;
      return;
    }
  }
  if(!p || !n || !step)return;
  const vzorek=(x,z)=>{
    const i=Math.round(x/step)+(n-1)/2,j=Math.round(z/step)+(n-1)/2;
    return i>=0 && j>=0 && i<n && j<n?p[i+n*j]:0;
  };
  const v=vzorek(x,z),zona=zony[v];
  if(!zona || v<5 && !vBudove(b,x,z))return;
  const patra=Math.max(b.levels||0,b.rozsahPater?.[0]||0);
  if(v>=5){
    // Pavilon ve tvaru L bývá mimo svůj střed, přesto celý leží
    // na školní parcele. Sportovní halu a známou prodejnu necháme být.
    if(m2<135 || b.h>57 || b.obchody?.length || b.material==='metal')return;
  }else if(zona==='retail'){
    if(m2<930 || b.h<3.6 || b.h>15 || patra>2 || b.sklonDmp>2.65)return;
  }else if(zona==='industrial'){
    if(m2<450 || b.h>18 || patra>1 || b.obchody?.length)return;
  }else if(zona==='garages'){
    if(m2<11 || m2>1250 || b.h>5.5 || patra>1 || b.obchody?.length)return;
  }else if(m2<950 || b.h<16 || patra>0 && patra<4 || !['glass','metal'].includes(b.material) && b.h<32)return;
  let uvnitr=0;
  for(const [a,c] of b.p)if(vzorek(.72*a+.28*x,.72*c+.28*z)===v)uvnitr++;
  if(uvnitr<.75*b.p.length)return;
  b.typ=zona;
  b.odhadZony=true;
}

// Přístavek naproti velkému školnímu či nemocničnímu pavilonu může
// sdílet stejný výškový pixel. Pokud má úzký členěný půdorys a souběžnou
// stěnu přes dvůr, nepřenášíme na něj automaticky výšku hlavní budovy.
// Účel samotného přístavku přitom zůstává neznámý.
function nizkaKridla(data){
  const hlavni=[];
  for(const b of data.buildings){
    if(b.spodek || b.rodic || b.p.length>100 || !['school','hospital','university','college'].includes(b.typ))continue;
    const m=plocha(b.p);
    if(m>580)hlavni.push({...meze(b.p),m,b});
    if(hlavni.length>=120)break;
  }
  if(!hlavni.length)return;
  let prace=135000;
  for(const b of data.buildings){
    if(b.typ && !['yes','building'].includes(b.typ) || b.subtype || b.levels || b.h!==5 ||
       b.dmp || b.openBuildings || b.rozsahPater || b.rodic || b.rodicTyp || b.pruceli || b.mereni ||
       b.obchody || b.spodek || b.diry || b.vyskaOSM || b.p.length<7 || b.p.length>36 || b.tvar)continue;
    const m=plocha(b.p);
    if(m<170 || m>1300)continue;
    const {x0,x1,z0,z1}=meze(b.p);
    if(m>.59*(x1-x0)*(z1-z0) || Math.max(x1-x0,z1-z0)**2<2.8*m)continue;
    for(const a of hlavni){
      if(--prace<=0)return;
      const mezera=Math.max(x0-a.x1,a.x0-x1,z0-a.z1,a.z0-z1);
      if(a.m<2.35*m || mezera<.3 || mezera>10)continue;
      const p=a.b.p;
      for(let i=0;i<p.length && !b.kridlo;i++){
        const [x,z]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-z);
        if(L<11)continue;
        const dx=(u-x)/L,dz=(v-z)/L;
        for(let j=0;j<b.p.length;j++){
          if(--prace<=0)return;
          const [k,l]=b.p[j],[r,s]=b.p[(j+1)%b.p.length];
          const U=(k-x)*dx+(l-z)*dz,V=(r-x)*dx+(s-z)*dz;
          const K=(k-x)*dz-(l-z)*dx,R=(r-x)*dz-(s-z)*dx;
          if(Math.min(Math.max(U,V),L)-Math.max(0,Math.min(U,V))<9 ||
             Math.abs(K-R)>.092*Math.abs(V-U) || Math.max(Math.abs(K),Math.abs(R))>11.5)continue;
          b.kridlo=true;
          break;
        }
      }
      if(b.kridlo)break;
    }
  }
}

// Pouze osamocený konec pěšiny mířící do stěny. Rozdělení linie na
// hranici dlaždic, křižovatka ani chodník souběžný s domem nejsou vchod.
function konce(data,vloz){
  const uzly=new Map(), klic=([x,z])=>Math.round(x*5)*32768+Math.round(z*5);
  for(const cesta of [...data.roads,...(data.tunely || [])]){
    const p=cesta.p;
    for(const bod of p){
      const k=klic(bod);
      uzly.set(k,uzly.has(k) ? 2 : 1);
    }
  }
  for(const t of data.roads){
    if(t.trida!=='path' || t.zakaz || t.bezPesich || t.most || t.p.length<2 ||
       !['footway','pedestrian','path'].includes(t.podtrida)) continue;
    for(const zacatek of [true,false]){
      const bod=zacatek ? t.p[0] : t.p.at(-1);
      if(uzly.get(klic(bod))!==1) continue;
      const [x,z]=bod,[u,v]=zacatek ? t.p[1] : t.p.at(-2), l=Math.hypot(u-x,v-z);
      if(l>=.55) vloz({x,z,typ:'cesta',dx:(u-x)/l,dz:(v-z)/l},true);
    }
  }
}

function prumet(b,q,r){
  const p=b.p;
  let nej;
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-z);
    if(L<2.2) continue;
    const dx=(u-x)/L,dz=(v-z)/L, s=(q.x-x)*dx+(q.z-z)*dz;
    const vzd=Math.abs((q.x-x)*dz-(q.z-z)*dx);
    if(s<.73 || s>L-.73 || vzd>=r) continue;
    if(q.typ==='cesta' && (Math.abs(dx*q.dx+dz*q.dz)>.74 || vBudove(b,q.x+q.dx*2.7,q.z+q.dz*2.7))) continue;
    r=vzd;
    nej={i,s,typ:q.typ};
  }
  return nej && {cena:r,b,bod:nej};
}

// Souřadnice se vážou až ke konečným půdorysům, včetně doplněných
// staveb. Jeden bod připadne nejvýše jednomu domu i při překryvu dílů.
export function priradProvoz(data){
  rozlisObrysy(data);
  const sit=new Map(), body=[];
  function vloz(q,vstup=false){
    if(body.length>=18000 || !Number.isFinite(q.x) || !Number.isFinite(q.z)) return;
    const k=Math.floor(q.x/40)*256+Math.floor(q.z/40);
    if(!sit.has(k)) sit.set(k,[]);
    const obj={q,vstup};
    sit.get(k).push(obj);
    body.push(obj);
  }
  for(const p of data.vstupy || []) if(['main','yes','staircase','home','shop'].includes(p.typ)) vloz(p,true);
  for(const p of data.haly || []){
    const typ=p.typ==='pitch' ? 'sports_hall' : p.typ;
    if(haly.has(typ)) vloz({...p,typ,budova:true});
  }
  // Velká prodejna se jinak v hustém obchodním centru často nedostane
  // mezi omezený počet bodů předávaných jednomu domu.
  for(const p of data.provozovny || []) if(velke.has(p.typ))vloz(p);
  for(const p of data.provozovny || []) if(!velke.has(p.typ))vloz(p);
  if(data.roads?.length) konce(data,vloz);
  let prace=440000;
  const celky=new Map();
  for(const b of data.buildings){
    if(!body.length || prace<=0) break;
    if(b.spodek || b.min_height || b.kamen || b.greenhouse || b.p.length>160 || b.p.length<3) continue;
    const m2=plocha(b.p);
    if(m2<15 || m2>125000) continue;
    const {x0,x1,z0,z1}=meze(b.p);
    for(let i=Math.floor((x0-2)/40);i<=Math.floor((x1+2)/40) && prace>0;i++)
      for(let j=Math.floor((z0-2)/40);j<=Math.floor((z1+2)/40) && --prace>0;j++){
        const pole=sit.get(i*256+j);
        if(!pole) continue;
        for(const a of pole){
          if(--prace<=0) break;
          const {q}=a;
          if(q.x<x0-2 || q.x>x1+2 || q.z<z0-2 || q.z>z1+2) continue;
          if(a.vstup){
            const vysledek=prumet(b,q,Math.min(a.cil?.cena ?? 2,q.typ==='cesta' ? 1.65 : 2));
            if(vysledek) a.cil=vysledek;
            continue;
          }
          if(!vBudove(b,q.x,q.z)) continue;
          const shoda=q.id!=null && String(b.id).startsWith(q.id+'/');
          const cena=shoda ? 0 : m2;
          if(!a.cil || a.cil.cena>cena) a.cil={b,cena,shoda,m2};
        }
      }
  }
  let vstupy=0,vstupyCesty=0,provozovny=0,halyBudov=0;
  for(const {q,cil,vstup} of body){
    if(!cil) continue;
    const {b,shoda,m2,bod}=cil;
    if(vstup){
      const pole=b.vchody ||= [];
      if(pole.length>=10 || pole.some(p=>p.i===bod.i && Math.abs(p.s-bod.s)<2.1)) continue;
      pole.push(bod);
      if(q.typ==='cesta') vstupyCesty++; else vstupy++;
    } else if(haly.has(q.typ)){
      // Posilovna může být jen jedním bytem ve vysokém domě. Hala
      // potřebuje dost prostoru, nebo přímo shodu s mapovým obrysem.
      const potvrzena=shoda || q.budova;
      if(m2>=220 && !b.diry?.length && (potvrzena || m2>=430 && b.h<=13 && !(b.levels>2))){
        if(!celky.get(b)?.potvrzena) celky.set(b,{typ:q.typ,potvrzena});
      }
    } else {
      const pole=b.obchody ||= [];
      if(pole.length>=12 || pole.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<1.9)) continue;
      pole.push({x:q.x,z:q.z,typ:q.typ});
      provozovny++;
      if(m2>115 && (shoda || b.h<=10 && !(b.levels>2)) && velke.has(q.typ)) celky.set(b,{typ:'retail'});
    }
  }
  for(const [b,{typ,potvrzena}] of celky){
    // Přestavěná nebo pronajatá průmyslová hala může mít stále
    // building=industrial i při výslovném sportovním využití budovy.
    const zmena=potvrzena && ['industrial','warehouse','hangar'].includes(b.typ);
    if(b.rodicTyp || b.typ && !zmena && !['building','yes','commercial','retail','supermarket'].includes(b.typ)) continue;
    if(typ!=='retail'){
      if(b.obchody?.length>=3) continue;
      halyBudov++;
    }
    b.typ=typ;
  }
  let obchodniDomy=0,odhadZony=0;
  nizkaKridla(data);
  for(const b of data.buildings){
    if(data.zony || data.instituce){
      doplnZeZony(data,b);
      if(b.odhadZony)odhadZony++;
    }
    if(b.spodek || b.kamen || b.greenhouse || b.rodicTyp || b.levels>5 ||
       b.rozsahPater?.[0]>5 || b.h>27 || b.h<3.4 ||
       b.typ && !['building','yes','retail','commercial','shop'].includes(b.typ) && !velke.has(b.typ))continue;
    const obchody=b.obchody||[];
    const velky=velke.has(b.typ)||obchody.some(o=>velke.has(o.typ));
    const shluk=obchody.filter(o=>o.typ!=='jidlo').length;
    if(!velky && shluk<4 && b.typ!=='retail')continue;
    // I supermarket může být v přízemí obytného bloku. Uprostřed
    // historické zástavby je dále vodítkem výrazné převýšení střechy.
    const centrum=shluk>=5 || ['mall','department_store'].includes(b.typ) ||
      obchody.some(o=>['mall','department_store'].includes(o.typ));
    if(!centrum && (b.h>12.5 || b.levels>2 || b.rozsahPater?.[0]>2) ||
        b.sklonDmp>2.65 && shluk<4 && !b.tvar)continue;
    const m2=plocha(b.p)-(b.diry||[]).reduce((s,p)=>s+plocha(p),0);
    if(m2<380 || !velky && m2<930 || b.typ!=='retail' && !velky && shluk<5 ||
       b.tvar && !['flat','skillion'].includes(b.tvar) || b.diry?.length && !velky) continue;
    b.obchodniDum=centrum?'centrum':'prodejna';
    obchodniDomy++;
  }
  delete data.zony;
  delete data.instituce;
  if(data.meta) Object.assign(data.meta,{vstupy,vstupyCesty,provozovny,halyBudov,obchodniDomy,odhadZony});
}
