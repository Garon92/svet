// U samostatného kostela často existuje jediný půdorys bez dílčích
// objemů. Oddělit lze jen výstupek, jehož všechny čtyři rohy známe.
// Půdorysy s mapovanými částmi zpracovává místo toho ucel-map.js.
import { meze, vBudove } from './prostor.js?v=423d6fd3';
import { plocha } from './zastavba.js?v=423d6fd3';

const kostely=new Set(['church','chapel','basilica']);
const vzd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cisla=(a,b)=>a-b;
const kvantil=(a,q)=>a[Math.floor((a.length-1)*q)];

function kandidat(b) {
  if(!kostely.has(b.typ) || b.spodek || b.min_height || b.diry?.length || b.okraj ||
    b.p.length<8 || b.p.length>88 || b.levels>2 || b.mereni || b.zdroj==='vyska' ||
    b.vyskaOSM || b.h && b.h!==5 || b.vyskaStrechy || b.tvar==='flat') return;
  const m2=plocha(b.p);
  if(m2<82 || m2>2700) return;
  const p=b.p, n=p.length;
  const moznosti=[];
  for(let i=0;i<n;i++) {
    const [pred,a,u,v,c,po]=[-1,0,1,2,3,4].map(j=>p[(i+j+n)%n]);
    const sirka=vzd(u,v);
    if(sirka<2.8 || sirka>14 || Math.abs(vzd(a,c)/sirka-1)>.25) continue;
    const tx=(v[0]-u[0])/sirka,tz=(v[1]-u[1])/sirka;
    const bok=([x,z])=>(x-u[0])*tx+(z-u[1])*tz;
    if(Math.abs(bok(a))>.24*sirka || Math.abs(bok(c)-sirka)>.24*sirka ||
      bok(pred)>-.85 || bok(po)<sirka+.85) continue;
    const kolmo=([x,z])=>(z-u[1])*tx-(x-u[0])*tz;
    const znam=Math.sign(kolmo(a));
    const odCela=q=>znam*kolmo(q);
    const delka=(odCela(a)+odCela(c))*.5;
    if(delka<.49*sirka || delka>1.61*sirka || Math.abs(odCela(a)-odCela(c))>.45*sirka ||
      Math.abs(odCela(pred)-delka)>.37*sirka || Math.abs(odCela(po)-delka)>.37*sirka) continue;
    const l=Math.min(...p.map(bok)),r=Math.max(...p.map(bok));
    const hloubka=Math.max(...p.map(odCela)), rozpeti=r-l;
    if(Math.min(...p.map(odCela))<-.18*sirka || hloubka<1.17*rozpeti ||
      sirka<.22*rozpeti || sirka>.79*rozpeti || Math.abs(l+r-sirka)>.39*rozpeti) continue;
    const vez=[a,u,v,c], lod=p.filter((_,j)=>j!==(i+1)%n && j!==(i+2)%n);
    if(Math.abs(plocha(lod)+plocha(vez)-m2)>.001) continue;
    // Dolní odhad šířky vychází z obou ramen průčelí, nikoli z kaplí.
    const ramena=Math.min(rozpeti,bok(po)-bok(pred));
    moznosti.push({vez,lod,sirka,ramena,stred:Math.abs(l+r-sirka)/rozpeti,
      protazeni:hloubka/rozpeti,pomer:delka/sirka});
  }
  if(moznosti.length===1) return moznosti[0];
}

function vzorky(p,vrstvy) {
  const {x0,x1,z0,z1}=meze(p);
  const vysky=[], obrys={p};
  const krok=Math.max(.65,vrstvy.krok*.47,(x1-x0)/46,(z1-z0)/46);
  for(let x=x0+krok*.5;x<x1;x+=krok) for(let z=z0+krok*.5;z<z1;z+=krok) {
    if(!vBudove(obrys,x,z)) continue;
    const h=vrstvy.nadZemi(x,z);
    if(h>1.8 && h<120) vysky.push(h);
  }
  return vysky.sort(cisla);
}

// Výškopis využijeme ještě před uvolněním původních rastrů ČÚZK.
// Jediný vysoký pixel nestačí, vyšší musí být souvislá část výstupku.
export function zmerZvonici(b,vrstvy) {
  if(!vrstvy.nadZemi || !vrstvy.krok) return;
  const t=kandidat(b);
  if(!t) return;
  const lod=vzorky(t.lod,vrstvy),vez=vzorky(t.vez,vrstvy);
  if(lod.length<25 || vez.length<8) return;
  const hreben=kvantil(lod,.91), vrch=kvantil(vez,.93);
  b.zvoniceCZ=hreben>=5.1 && kvantil(vez,.61)>hreben+2.7 && vrch>1.28*hreben ?
    {hreben,vrch} : false;
}

export function oddelZvonice(buildings,profil,meta) {
  if(!meta || buildings.length>=18000) return;
  const skupiny=new Map();
  let vrcholy=0;
  for(const b of buildings) {
    if(b.rodic) skupiny.set(b.rodic,(skupiny.get(b.rodic)||0)+1);
    vrcholy+=b.p.length;
    if(b.diry) for(const otvor of b.diry) vrcholy+=otvor.length;
  }
  const nove=[];
  for(const b of buildings) {
    if(nove.length>=24 || buildings.length+nove.length>=18000 || vrcholy+2>112000) break;
    if(!kostely.has(b.typ) || b.zvoniceCZ===false || skupiny.get(b.rodic)>1 ||
        b.dmp || b.openBuildings || b.fotoVyska || b.zvoniceLod) continue;
    const t=kandidat(b);
    if(!t) continue;
    const cz=b.zvoniceCZ;
    if(!cz && (profil.region!=='stred' || t.protazeni<1.35 || t.pomer<.61 ||
      t.pomer>1.32 || t.stred>.22 || t.sirka<3.65)) continue;
    const hreben=cz ? cz.hreben : Math.min(20,Math.max(9,t.ramena*1.25));
    const vrch=cz ? cz.vrch : Math.max(hreben*1.62,hreben+t.sirka*1.22);
    const rodic=b.rodic || 'lod/'+b.id;
    // Po odebrání čelních rohů zůstane celá dosavadní plocha pokrytá.
    // Dělením se mění indexy, původní pozorování jednotlivých stěn zahodíme.
    delete b.pruceli;
    Object.assign(b,{p:t.lod,rodic,h:hreben,zvoniceLod:true,tvar:b.tvar || 'gabled',
      vyskaStrechy:Math.min(t.ramena*.44,hreben*.37)});
    const vez={id:b.id+'/zvonice',p:t.vez,rodic,rodicTyp:b.typ,typ:'bell_tower',
      h:vrch,tvar:'pyramidal',vyskaStrechy:Math.min(vrch-hreben+.6,t.sirka*.94,vrch*.31),
      omitka:b.omitka,barvaStrechy:b.barvaStrechy,materialStrechy:b.materialStrechy,zvoniceVez:true};
    if(cz) {
      vez.dmp=b.dmp=true;
      meta.dmpDomy=(meta.dmpDomy || 0)+2;
    }
    nove.push(vez);
    vrcholy+=2;
  }
  if(nove.length) {
    buildings.push(...nove);
    meta.zvonice=nove.length;
  }
}
