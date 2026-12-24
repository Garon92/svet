// Mrakodrap s odskoky mívá v mapě každý stupeň jako úzký pruh kolem vyššího jádra
// a zkosený roh jako samostatný klín. Sám o sobě by takový díl vypadal jako kamenná
// věž nebo sloup bez oken. Patří ale k jádru a má mít i jeho okna.
import { generator, meze, uvnitr } from './prostor.js?v=8977c18a';
import { obycejna, jeReprezentacni, trida } from './ucel.js?v=8977c18a';

const BUNKA=32, ODSTUPY=[.8,3,6];
const klic=(x,z)=>Math.floor(x/BUNKA)*4096+Math.floor(z/BUNKA);
const svetska=b=>b.h>0 && !b.kamen && !b.greenhouse && !b.hrad && !b.vezHradu && !b.sidlo &&
  (obycejna(b) || jeReprezentacni(trida(b)));

function obsah(p) {
  let s=0;
  for (let i=0,j=p.length-1;i<p.length;j=i++) s+=p[j][0]*p[i][1]-p[j][1]*p[i][0];
  return s/2;
}

// Díl bez vlastní barvy převezme tu, kterou má v mapě většina budovy. Když ji nemá žádný,
// dostanou všechny aspoň stejný odstín. Jinak je z muzea o osmi dílech slepenec osmi domů.
export function barvyCelku(buildings) {
  const celky=new Map();
  for (const b of buildings) {
    if (!b.rodic) continue;
    if (!celky.has(b.rodic)) celky.set(b.rodic,{dily:0,zdi:0,barvy:new Map()});
    const k=celky.get(b.rodic), barva=b.omitka ?? b.barva;
    const zdi=Math.max(0,(b.h || 3)-(b.spodek || 0))*Math.sqrt(Math.abs(obsah(b.p)));
    k.dily++;
    k.zdi+=zdi;
    if (Number.isInteger(barva)) k.barvy.set(barva,(k.barvy.get(barva) || 0)+zdi);
  }
  for (const [rodic,k] of celky) {
    if (k.dily<2) { celky.delete(rodic); continue; }
    const [barva]=[...k.barvy].find(([,zdi])=>zdi>=.4*k.zdi) || [];
    celky.set(rodic,{omitka:barva,odstin:generator(['odstin',rodic])()});
  }
  return b=>celky.get(b.rodic);
}

// Vrátí hledání: k dílu věžáku najde hlavní hmotu, podle které se má řídit vzhled.
// `pruh` značí úzký díl, který by bez jádra dostal stěnu věže nebo sloupu.
export function jadraVezaku(buildings) {
  const mrizka=new Map(), celky=new Map(), vrcholy=new Map();
  for (const b of buildings) if (b.rodic && b.h>(vrcholy.get(b.rodic) || 0)) vrcholy.set(b.rodic,b.h);
  // Věžák má jiná okna než jeho nízká podnož. Nižší budova je celá z jednoho kusu.
  const celek=b=>b.rodic && (vrcholy.get(b.rodic)<45 ? '' : b.h>=24 ? 'vez ' : 'podnoz ')+b.rodic;
  // Štíhlý mrakodrap bývá v mapě poskládaný z úzkých dílů a dost velké jádro nemá žádný z nich.
  // Okna mu dáme podle součtu podobně vysokých dílů, které stojí na zemi vedle sebe.
  const slozene=new Map();
  for (const b of buildings) {
    if (!svetska(b) || b.h<24 && !b.rodic) continue;
    const m2=Math.abs(obsah(b.p));
    if (b.rodic && b.h>=24 && vrcholy.get(b.rodic)>=45 && !(b.spodek>.3*b.h)) {
      const m=meze(b.p), s=slozene.get(b.rodic);
      if (!s) slozene.set(b.rodic,{...m,dily:[[b.h,m2]],b,nej:m2});
      else {
        s.dily.push([b.h,m2]); s.x0=Math.min(s.x0,m.x0); s.x1=Math.max(s.x1,m.x1); s.z0=Math.min(s.z0,m.z0); s.z1=Math.max(s.z1,m.z1);
        if (m2>s.nej) { s.nej=m2; s.b=b; }
      }
    }
    if (m2<130) continue;
    const m=meze(b.p), rozpeti=Math.min(m.x1-m.x0,m.z1-m.z0);
    if (rozpeti<8) continue;
    const k={b,m2,rozpeti,x:(m.x0+m.x1)/2,z:(m.z0+m.z1)/2}, id=celek(b);
    if (id && !(celky.get(id)?.m2>=m2)) celky.set(id,k);
    if (b.h<24) continue;
    for (let x=Math.floor(m.x0/BUNKA);x<=Math.floor(m.x1/BUNKA);x++) {
      for (let z=Math.floor(m.z0/BUNKA);z<=Math.floor(m.z1/BUNKA);z++) {
        const id=x*4096+z;
        if (!mrizka.has(id)) mrizka.set(id,[]);
        mrizka.get(id).push(k);
      }
    }
  }
  // Dva díly nad sebou jsou patka a věž (Saint-Sulpice), mrakodrap jich má vedle sebe víc.
  const podobne=b=>{
    let m2=0, n=0;
    for (const [h,plocha] of slozene.get(b.rodic)?.dily || []) if (h>=.75*b.h) { m2+=plocha; n++; }
    return n>3 ? m2 : 0;
  };
  for (const [rodic,s] of slozene) if (!celky.has('vez '+rodic) && podobne(s.b)>=180)
    celky.set('vez '+rodic,{b:s.b,m2:podobne(s.b),rozpeti:Math.min(s.x1-s.x0,s.z1-s.z0),x:(s.x0+s.x1)/2,z:(s.z0+s.z1)/2});
  return (b,m2)=>{
    if (!svetska(b)) return;
    // Hlavní hmoty jedné budovy sdílejí okna, i když je mapa dělí po výšce.
    const spolecna=celky.get(celek(b));
    if (m2>=130 || b.h<24 || !mrizka.size && !slozene.size) return spolecna;
    if (spolecna && podobne(b)>=180) return {...spolecna,pruh:true};
    // Věž, která nad okolí vyčnívá, zůstane věží. Pod šedesát metrů předepíše vzhled jen
    // velká hmota téže budovy, ne vyšší činžák vedle ani patka kostelní věže (Saint-Sulpice).
    // Nárožní věže Národního muzea mapa k budově nehlásí, stojí ale uvnitř jejího půdorysu.
    const m=meze(b.p), cx=(m.x0+m.x1)/2, cz=(m.z0+m.z1)/2;
    const jeJadro=j=>(j.m2>=300 || j.b.h>=100) &&
      (j.b.h>=62 || b.rodic && j.b.rodic===b.rodic || uvnitr(j.b.p,cx,cz));
    const najdi=(x,z)=>mrizka.get(klic(x,z))?.find(j=>j.b!==b && j.b.h>=.85*b.h && jeJadro(j) && uvnitr(j.b.p,x,z));
    const smer=obsah(b.p)<0 ? -1 : 1, dotyk=new Map();
    let obvod=0;
    for (let i=0;i<b.p.length;i++) {
      const [x,z]=b.p[i], [u,v]=b.p[(i+1)%b.p.length], l=Math.hypot(u-x,v-z);
      if (l<.4) continue;
      const nx=(v-z)/l*smer, nz=(x-u)/l*smer, n=Math.max(1,Math.round(l/2.5));
      obvod+=l;
      for (let k=0;k<n;k++) {
        const t=(k+.5)/n;
        for (const o of ODSTUPY) {
          const j=najdi(x+(u-x)*t+nx*o,z+(v-z)*t+nz*o);
          if (!j) continue;
          dotyk.set(j,(dotyk.get(j) || 0)+l/n);
          break;
        }
      }
    }
    let nej=null, nejvic=Math.max(1.5,obvod*.15);
    for (const [j,d] of dotyk) if (d>=nejvic) { nej=j; nejvic=d; }
    // Rohový kousek mezi dvěma pruhy se jádra dotýká jen špičkou.
    if (!nej) for (const [x,z] of b.p) for (let k=0;k<8 && !nej;k++) nej=najdi(x+3.2*Math.cos(k*Math.PI/4),z+3.2*Math.sin(k*Math.PI/4));
    return nej ? {...(celky.get(celek(nej.b)) || nej),pruh:true} : spolecna;
  };
}
