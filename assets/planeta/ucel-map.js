// Vrstva budov OpenMapTiles často nese pouze render_height. Bod využití
// pochází ze stejné dlaždice. Nepřenášíme názvy ani se neptáme další služby.
import { meze, vBudove } from './prostor.js?v=52053080';
import { provozBodu } from './provoz.js?v=52053080';
import { plocha } from './zastavba.js?v=52053080';

const bohosluzby={christian:'church',muslim:'mosque',jewish:'synagogue',buddhist:'temple',
  hindu:'temple',taoist:'temple',shinto:'shrine',sikh:'temple'};
const tridy=new Set(['museum','theatre','monument','memorial','castle','school','university','college',
  'kindergarten','library','hospital','townhall','courthouse','cinema','stadium','hotel','parking',
  'government','tower','lighthouse','attraction','industrial','supermarket','station','fuel']);

export function vyznam(t) {
  if(t.class==='place_of_worship' || t.subclass==='place_of_worship') {
    const k=t.subclass;
    return Object.hasOwn(bohosluzby,k) ? bohosluzby[k] : 'religious';
  }
  if(tridy.has(t.subclass)) return t.subclass;
  if(tridy.has(t.class)) return t.class;
}

export function bodyStaveb(vrstva,bod,box,cile,provozovny) {
  if(!vrstva || vrstva.length>52000) return;
  for(let i=0;i<vrstva.length && (cile.length<4200 || provozovny?.length<6400);i++) {
    const f=vrstva.feature(i);
    if(f.type!==1) continue;
    const t=f.properties, typ=vyznam(t), provoz=provozovny && provozBodu(t);
    if(!provoz && !typ || t.indoor && t.indoor!=='no' || t.level<0) continue;
    const p=f.loadGeometry()[0]?.[0];
    if(!p) continue;
    const [x,z]=bod(p,vrstva.extent);
    if(x<box[0] || z<box[1] || x>=box[2] || z>=box[3]) continue;
    if(provoz && provozovny.length<6400) provozovny.push({x,z,id:f.id,typ:provoz});
    if(!typ || cile.length>=4200) continue;
    cile.push({x,z,id:f.id,typ,kostel:t.class==='place_of_worship'||t.subclass==='place_of_worship'});
  }
}

const rozmer=64, klic=(x,z)=>Math.floor(x/rozmer)*256+Math.floor(z/rozmer);
const obsahuje=(c,x,z)=>x>=c.x0 && x<=c.x1 && z>=c.z0 && z<=c.z1 && vBudove(c.b,x,z);
function prvek(b) {
  const box=meze(b.p);
  return {...box,b,m2:plocha(b.p),x:(box.x0+box.x1)*.5,z:(box.z0+box.z1)*.5};
}

// Díl nedostane účel vedlejšího domu jen kvůli jedné hraně na hranici
// pozemku. U věžiček na obvodu stačí dvojice vnitřních rohů.
function spada(d,celek) {
  if(d===celek) return true;
  if(d.m2>celek.m2*1.1 || d.x<celek.x0-2 || d.x>celek.x1+2 || d.z<celek.z0-2 || d.z>celek.z1+2) return false;
  if(obsahuje(celek,d.x,d.z)) return true;
  if(d.m2>20 || !d.b.spodek) return false;
  let n=0;
  for (const [x,z] of d.b.p) if(obsahuje(celek,x,z) && ++n>=2) return true;
  return false;
}

function rodina(k,casti,typ) {
  const rodic='omt/'+k.b.id;
  for(const d of casti) {
    d.b.rodic=rodic;
    if(typ) d.b.rodicTyp=typ;
  }
}

// Zvonice se zastřešuje až v nejvyšším článku. Překrývající se nižší
// kvádr dostane samotný dřík, vrchní mezikruží už není dalším patrem.
function kostel(k,casti,typ) {
  rodina(k,casti,typ);
  const veze=casti.filter(d=>d.b.h>=17 && d.m2<230 && d.b.h>1.82*Math.sqrt(d.m2));
  for (const d of casti) {
    const {b,m2}=d, h=b.h-(b.spodek || 0);
    if (b.tvar) continue;
    if (m2<8 && b.h>13 && h>3) {
      b.tvar='pyramidal'; b.vyskaStrechy=Math.min(h*.59,8);
    } else if (veze.includes(d) && (!b.spodek || h>=11 && b.p.length>=6)) {
      let nahore=false, spodek=0;
      let mezikruzi=false;
      for(const q of veze) {
        if(d===q || q.m2<6 || !obsahuje(q,d.x,d.z)) continue;
        if(q.b.h>b.h+1) nahore=true;
        else if(q.b.h<b.h-.7) {
          spodek=Math.max(spodek,q.b.h);
          if(q.b.spodek && q.b.h-q.b.spodek<5 && q.m2>m2 && q.b.p.length>=6) mezikruzi=true;
        }
      }
      if(!nahore && b.spodek && h>2.7*Math.sqrt(m2)) {
        // Samostatně mapovaný sanktusník nad křížením lodí.
        b.tvar='pyramidal';
        b.vyskaStrechy=h*.74;
      } else if(!nahore && h>24 && (b.p.length>=6 || h>3.1*Math.sqrt(m2))) {
        b.tvar='pyramidal';
        b.vyskaStrechy=spodek ? Math.min(h-spodek,.49*h) : .307*h;
        if(mezikruzi && m2>32 && b.p.length>=6 && b.vyskaStrechy>12) b.ban=true;
      }
    } else if (m2>125 && h>12 && m2<5700 && b.p.length<=64 && !b.spodek) {
      // Obálka pootočené lodi neudává poměr stran. Využijeme také
      // nejdelší hranu půdorysu vůči jeho ploše.
      const protahla=(d.x1-d.x0)**2+(d.z1-d.z0)**2>m2*3.1 || b.p.some(([x,z],i)=>{
        const [u,v]=b.p[(i+1)%b.p.length];
        return (u-x)**2+(v-z)**2>m2*1.94;
      });
      if(protahla && (typ==='church' || typ==='religious')) {
        b.tvar='gabled';
        b.vyskaStrechy=Math.min(h*.32,.72*m2/Math.max(d.x1-d.x0,d.z1-d.z0)+h*.085);
      }
    }
  }
}

const infraznacky=new Set(['attraction','parking','station','fuel','hotel','supermarket','monument','memorial']);
export function doplnUcel(domy,body,obrysy) {
  if(!domy.length || (!body.length && !obrysy.length)) return;
  const bunky=new Map();
  const uvnitr=(d,fn)=>{
    for(let i=Math.floor(d.x0/rozmer);i<=Math.floor(d.x1/rozmer);i++) {
      for(let j=Math.floor(d.z0/rozmer);j<=Math.floor(d.z1/rozmer);j++) fn(i*256+j);
    }
  };
  let limit=210000;
  for(const b of domy) {
    if(!limit) break;
    const d=prvek(b);
    uvnitr(d,i=>{
      if(!limit) return;
      if(!bunky.has(i)) bunky.set(i,[]);
      bunky.get(i).push(d);
      limit--;
    });
  }
  let dotazy=280000;
  const prunik=k=>{
    const casti=new Set();
    uvnitr(k,i=>{
      const list=bunky.get(i);
      if(!list) return;
      for(const d of list) {
        if(--dotazy<=0 || casti.size>=220) break;
        if(!casti.has(d) && spada(d,k)) casti.add(d);
      }
    });
    return [...casti];
  };
  // U staveb s dílčími objemy bývá identifikátor bodu shodný s vnějším
  // obrysem hide_3d. Samotný bod často leží jen v jedné z několika lodí.
  const obalky=new Map();
  for (const b of obrysy) {
    const id=String(b.id).split('/')[0];
    if(!obalky.has(id)) obalky.set(id,[]);
    obalky.get(id).push(b);
  }
  // Některé trojrozměrné modely mají jako building:part jen vyhlídkové
  // patro a střechu. Je-li pod nimi jediný přesně dosedající vysoký obrys,
  // představuje chybějící tělo věže. Široké převisy a mosty jej nezískají.
  let rozpoctu=125000;
  for(const b of obrysy){
    if(rozpoctu<=0)break;
    if(b.spodek || b.h<10 || b.diry?.length || b.p.length>64)continue;
    const k=prvek(b);
    if(k.m2<3 || k.m2>475 || b.h<Math.sqrt(k.m2)*1.74 ||
       Math.max(k.x1-k.x0,k.z1-k.z0)>31 || !obsahuje(k,k.x,k.z))continue;
    const okolo=bunky.get(klic(k.x,k.z));
    if(!okolo)continue;
    let doseda,zaklad=false;
    for(const d of okolo){
      if(--rozpoctu<=0)break;
      if(!obsahuje(d,k.x,k.z))continue;
      if(!d.b.spodek || d.b.spodek<b.h-1){zaklad=true;break;}
      if(Math.abs(d.b.spodek-b.h)<=.76 && d.m2>k.m2*.21 && d.m2<k.m2*1.72 &&
        d.b.h>d.b.spodek && Math.hypot(d.x-k.x,d.z-k.z)<Math.sqrt(k.m2)*.35) doseda=d;
    }
    if(!doseda || zaklad || rozpoctu<=0)continue;
    // Půdorys na rozhraní buněk může mít sloupy v sousední buňce.
    // Nestačí prohlédnout jen tu, do níž padl střed střechy.
    uvnitr(k,id=>{
      if(zaklad || rozpoctu<=0)return;
      for(const d of bunky.get(id)||[]){
        if(--rozpoctu<=0)break;
        if(!d.b.spodek && d.x>=k.x0 && d.x<=k.x1 && d.z>=k.z0 && d.z<=k.z1 && obsahuje(k,d.x,d.z)){
          zaklad=true;break;
        }
      }
    });
    if(zaklad || rozpoctu<=0)continue;
    const drik={...b,typ:b.typ||'tower',tvar:'flat',drik:true};
    domy.push(drik);
    const cast={...k,b:drik};
    uvnitr(cast,id=>bunky.get(id)?.push(cast));
  }
  const pouzite=new Set();
  for(const p of body) {
    if(dotazy<=0) break;
    if(p.kostel && p.id!=null) {
      const obalka=obalky.get(String(p.id))?.find(b=>vBudove(b,p.x,p.z));
      if(obalka && pouzite.has(obalka)) continue;
      if(obalka && plocha(obalka.p)<22000) {
        const k=prvek(obalka), casti=prunik(k);
        if(casti.length) {
          pouzite.add(obalka);
          kostel(k,casti,p.typ);
          continue;
        }
      }
    }
    const skupina=[];
    for (const d of bunky.get(klic(p.x,p.z)) || []) {
      if(--dotazy<=0) break;
      if(!obsahuje(d,p.x,p.z)) continue;
      const shoda=p.id!=null && String(d.b.id).startsWith(p.id+'/');
      // Různé oddělené obrysy sdílejí f.id. Shoda ID bez polohy nestačí.
      // Letmý bod obchodu nebo pamětní desky neurčuje účel celého domu.
      if(!shoda && (infraznacky.has(p.typ) || d.m2<24 || d.m2>6500 || d.b.spodek)) continue;
      skupina.push({d,shoda});
    }
    if(!skupina.length) continue;
    skupina.sort((a,b)=>Number(b.shoda)-Number(a.shoda) || b.d.m2-a.d.m2);
    const k=skupina[0].d;
    if(p.kostel && !k.b.rodicTyp) {
      const hlavni=skupina.reduce((a,{d})=>d.m2>a.m2 && d.m2<6500 ? d : a,k);
      hlavni.b.typ=p.typ;
      kostel(hlavni,prunik(hlavni),p.typ);
    } else if(!k.b.typ && !k.b.rodicTyp) {
      k.b.typ=p.typ==='station' ? 'train_station' : p.typ==='fuel' ? 'canopy' : p.typ;
    }
  }
  // Ostatní obálky hide_3d jen vážou podpěry, překlady a střechy.
  for(const b of obrysy) {
    if(dotazy<=0) break;
    if(pouzite.has(b)) continue;
    const k=prvek(b);
    if(k.m2>12500) continue;
    const casti=prunik(k).filter(d=>!d.b.rodic);
    if(casti.length<2) continue;
    const stejne=casti.length>=3 && casti[0].b.omitka!=null &&
      casti.every(d=>d.b.omitka===casti[0].b.omitka && !d.b.typ);
    if(!stejne && !casti.some(d=>d.b.spodek)) continue;
    rodina(k,casti);
    for(const d of casti) d.b.dilOMT=true;
  }
}
