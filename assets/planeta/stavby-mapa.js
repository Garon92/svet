// Rok, sloh, účel, střecha a počet pater známých staveb celého světa. Soubory sestavuje
// tools/build_planeta_stavby.py z OpenStreetMap a Wikidat. Leží přímo u hry,
// takže nezávisí na serverech dobrovolníků.
import { uzemi } from './stavby-uzemi.js?v=27da7ac0';
import { zMapy, meze, vBudove } from './prostor.js?v=27da7ac0';

const KROK=1e-5, MEZ=1290, bunka=64;
// Pořadí určuje build_planeta_stavby.py.
const druhy=['','museum','theatre','townhall','courthouse','palace','government','library','train_station','arts_centre',
  'university','school','hospital','hotel','bank','cinema','villa','office','commercial','apartments','house','industrial'];
const slohy=['','gotika','romanika','renesance','baroko','klasicismus','historismus','secese','artdeco','moderna','brutalismus','soucasny','lidovy','hrazdeny','dreveny'];
const strechy=['','flat','gabled','hipped','pyramidal','mansard','gambrel','half-hipped','dome','onion','round','skillion'];
const materialy=['','brick','stone','plaster','glass','concrete','wood','metal'];

// Čísla mají po sedmi bitech a poloha se počítá od předchozí stavby.
export function ctiStavby(buf,origin) {
  const b=new Uint8Array(buf), vysledek=[];
  if(b.length<6 || b[0]!==83 || b[1]!==49) return vysledek;
  const n=new DataView(buf).getUint32(2,true);
  let i=6, x=0, y=0;
  const krok=()=>{ let r=0, m=1, c; do { c=b[i++]; r+=(c&127)*m; m*=128; } while(c>127 && i<b.length); return r%2 ? -(r+1)/2 : r/2; };
  const dva=()=>{ i+=2; return b[i-2]|b[i-1]<<8; };
  const okraj=MEZ/110574/KROK, sirka=okraj/Math.cos(origin[1]*Math.PI/180);
  const cx=origin[0]/KROK, cy=origin[1]/KROK;
  for(let k=0;k<n && i<b.length;k++) {
    x+=krok(); y+=krok();
    const s={m2:2**(b[i++]/12)}, f=b[i++];
    if(f&1) { const c=b[i++]; if(c&31) s.druh=druhy[c&31]; if(c&32) s.pamatka=true; }
    if(f&2) s.rok=dva();
    if(f&4) s.sloh=slohy[b[i++]];
    if(f&8) s.tvar=strechy[b[i++]];
    if(f&16) s.material=materialy[b[i++]];
    if(f&32) { const c=dva(); s.krytina=(c>>11)*527+23>>6<<16 | ((c>>5&63)*259+33>>6)<<8 | (c&31)*527+23>>6; }
    if(f&64) s.patra=b[i++];
    if(f&128) s.vyska=dva()/10;
    if(Math.abs(x-cx)>sirka || Math.abs(y-cy)>okraj) continue;
    [s.x,s.z]=zMapy(origin,[x*KROK,y*KROK]);
    vysledek.push(s);
  }
  return vysledek;
}

export async function stavbyMapy(origin,signal) {
  const dx=.0118/Math.cos(origin[1]*Math.PI/180), dy=.0118;
  const soubory=uzemi.flatMap(([a,b,c,d],i)=>a/100<=origin[0]+dx && c/100>=origin[0]-dx && b/100<=origin[1]+dy && d/100>=origin[1]-dy ? [i] : []);
  return (await Promise.all(soubory.map(async i=>{
    const url=new URL('../../data/planeta/stavby/'+i+'.bin',import.meta.url);
    url.search=new URL(import.meta.url).search;
    const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!r.ok || Number(r.headers.get('content-length'))>90000) throw new Error('Údaje o známých stavbách nejsou dostupné.');
    return ctiStavby(await r.arrayBuffer(),origin);
  }))).flat();
}

const chramy=new Set(['church','chapel','basilica','cathedral','temple','mosque','synagogue','religious','shrine','pagoda','stupa','place_of_worship']);
const neurcite=new Set(['yes','building','public','civic','attraction','commercial','office','residential','apartments','retail','mixed_use','entertainment']);
const verejne=new Set(['museum','theatre','townhall','courthouse','palace','government']);
// Průčelí má několik podob, slohů je víc.
const podoba={gotika:'palac',romanika:'palac',renesance:'palac',baroko:'palac',historismus:'palac',klasicismus:'klasicismus',
  secese:'secese',artdeco:'artdeco',moderna:'moderni',brutalismus:'moderni',soucasny:'moderni'};

// Údaj o jedné stavbě. Co hra zná z podrobnější mapy nebo z evidence, zůstává,
// jen účel a rok známé stavby bývají spolehlivější než úřední odhad.
export function doplnStavbu(b,s) {
  if(chramy.has(b.typ) || b.rodicSubtype==='religious' || b.subtype==='religious') return;
  if(s.druh) {
    if(verejne.has(s.druh)) b.verejna=s.druh;
    if(!b.typ || neurcite.has(b.typ) && verejne.has(s.druh)) b.typ=s.druh;
  }
  if(s.rok) { b.rok=s.rok; delete b.rokZMapy; }
  if(s.pamatka) b.pamatka=true;
  if(podoba[s.sloh]) b.sloh=podoba[s.sloh];
  if(s.sloh==='lidovy') b.pamatka=true;
  if(s.sloh==='hrazdeny') b.hrazdeny=true;
  if(s.sloh==='dreveny') b.material??='wood';
  if(s.sloh==='brutalismus') b.material??='concrete';
  if(s.sloh==='soucasny') b.novostavba=true;
  if(s.material) b.material??=s.material;
  if(s.tvar) b.tvar??=s.tvar;
  if(s.krytina!=null) b.barvaStrechy??=s.krytina;
  if(s.patra && (!b.levels || b.rsoPatra)) b.levels=s.patra;
  // Dlaždice neznámou výšku uvádí jako pět metrů.
  if(s.vyska>5.5 && b.h===5 && !b.mereni && !(b.vyskaOSM>0)) b.vyskaOSM=s.vyska;
  b.znama=true;
}

const obsah=p=>{ let s=0; for(let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[i][0]*p[j][1]; return s/2; };
function teziste(p) {
  const [ox,oz]=p[0];
  let s=0, x=0, z=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const a=p[j][0]-ox, b=p[j][1]-oz, c=p[i][0]-ox, d=p[i][1]-oz, k=a*d-c*b;
    s+=k; x+=(a+c)*k; z+=(b+d)*k;
  }
  return Math.abs(s)<.01 ? [ox,oz] : [ox+x/s/3,oz+z/s/3];
}

// Stavbu poznáme podle těžiště a plochy půdorysu. Čísla prvků se v dlaždicích
// liší od mapy. Stavbě složené z dílů patří všechny díly uvnitř obrysu.
export function pripojStavby(data,stavby) {
  if(!stavby?.length) return 0;
  const bunky=new Map(), zarad=(b,obrys)=>{
    if(b.p.length<3 || b.kamen || b.greenhouse || !obrys && b.spodek>0) return;
    const m2=Math.abs(obsah(b.p)), diry=(b.diry || []).reduce((s,p)=>s+Math.abs(obsah(p)),0);
    if(m2<45) return;
    const [x,z]=teziste(b.p), k=Math.floor(x/bunka)*4096+Math.floor(z/bunka);
    if(!bunky.has(k)) bunky.set(k,[]);
    bunky.get(k).push({b,m2,cista:m2-diry,x,z,obrys,...meze(b.p)});
  };
  for(const b of data.buildings) zarad(b,false);
  for(const b of data.obrysyStaveb || []) zarad(b,true);
  const pary=[];
  for(const s of stavby) {
    const okoli=omezeni(s.m2), i=Math.floor(s.x/bunka), j=Math.floor(s.z/bunka);
    for(let a=i-1;a<=i+1;a++) for(let c=j-1;c<=j+1;c++) for(const k of bunky.get(a*4096+c) || []) {
      const d=Math.hypot(k.x-s.x,k.z-s.z), pomer=Math.min(rozdil(k.m2,s.m2),rozdil(k.cista,s.m2));
      if(d<okoli && pomer<.42) pary.push({s,k,cena:d/okoli+pomer});
    }
  }
  const hotovo=new Set(), obsazeno=new Set();
  let n=0;
  for(const {s,k} of pary.sort((a,b)=>a.cena-b.cena)) {
    if(hotovo.has(s) || obsazeno.has(k)) continue;
    hotovo.add(s);
    obsazeno.add(k);
    n++;
    if(!k.obrys) { doplnStavbu(k.b,s); continue; }
    for(const b of data.buildings) {
      const [x,z]=b.p[0];
      if(x<k.x0-1 || x>k.x1+1 || z<k.z0-1 || z>k.z1+1) continue;
      const [a,c]=teziste(b.p);
      if(!vBudove(k.b,a,c)) continue;
      // Výška, patra a tvar střechy platí celku, díly mívají vlastní.
      doplnStavbu(b,{...s,patra:0,vyska:0,tvar:undefined});
    }
  }
  return n;
}
// Rok, sloh nebo jméno „nové“ stavby známe často jen u jednoho dílu. Platí pro celou.
const klice=['rok','sloh','novostavba','pamatka'];
export function sdilejStavbu(domy) {
  pripojDily(domy);
  const celky=new Map();
  for(const b of domy) {
    const k=b.telo ? b.id : b.naTele || b.rodic;
    if(!k || !b.typ || !klice.some(q=>b[q])) continue;
    const c=celky.get(k);
    if(!c || c.typ===b.typ && c.p.length<b.p.length) celky.set(k,b);
  }
  if(celky.size) for(const b of domy) {
    const v=celky.get(b.naTele || b.rodic || b.telo && b.id);
    if(!v || v===b || (b.typ || b.rodicTyp) !== v.typ) continue;
    for(const q of klice) if(v[q]) b[q]??=v[q];
    if(v.znama) b.znama=true;
  }
}
// Díl bez účelu, který nad známou stavbou visí nebo se jí dotýká a má v mapě tutéž
// barvu, k ní patří. Muzeum NEMO nebo Guggenheimovo muzeum mapa skládá právě z takových.
function pripojDily(domy) {
  const zname=domy.filter(b=>b.typ && !chramy.has(b.typ) && (b.znama || verejne.has(b.typ) || b.verejna) && !b.spodek && b.p.length>2).map(b=>({b,...meze(b.p)}));
  if(!zname.length) return;
  const dily=domy.filter(b=>!b.typ && !b.rodicTyp && !b.rodic && !b.naTele && !b.kamen && !b.hrad && b.p.length>2 && (b.spodek>2 || b.omitka!=null));
  for(let kolo=0;kolo<3;kolo++) {
    let pribylo=false;
    for(const b of dily) {
      if(b.rodicTyp) continue;
      const m=meze(b.p);
      const v=zname.find(v=>m.x0<v.x1+1 && m.x1>v.x0-1 && m.z0<v.z1+1 && m.z1>v.z0-1 &&
        (b.omitka!=null && b.omitka===v.b.omitka || b.spodek>2 && b.omitka==null) && dotykaSe(b.p,v.b));
      if(!v) continue;
      b.rodicTyp=v.b.typ || v.b.rodicTyp;
      for(const q of klice) if(v.b[q]) b[q]??=v.b[q];
      b.znama=true;
      // Další díl se může dotýkat jen tohohle.
      if(b.omitka!=null) zname.push({b,...m});
      pribylo=true;
    }
    if(!pribylo) break;
  }
}
function dotykaSe(p,b) {
  return p.some(([x,z],i)=>{
    const [u,w]=p[(i+1)%p.length];
    return [[x,z],[(x+u)/2,(z+w)/2]].some(([x,z])=>vBudove(b,x,z) || b.p.some(([c,d],k)=>{
      const [e,f]=b.p[(k+1)%b.p.length], dx=e-c, dz=f-d, t=Math.max(0,Math.min(1,((x-c)*dx+(z-d)*dz)/(dx*dx+dz*dz || 1)));
      return Math.hypot(x-c-t*dx,z-d-t*dz)<.8;
    }));
  });
}
const omezeni=m2=>Math.min(16,3.5+.07*Math.sqrt(m2));
const rozdil=(a,b)=>Math.abs(Math.log(Math.max(1,a)/b));
