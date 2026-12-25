import { modelZivota } from './zivot-modely.js?v=0e2abc97';
import { vozy, hmotnostVozu } from './zivot-vozy.js?v=0e2abc97';
import { model } from './zivot-nahrada.js?v=0e2abc97';

// Stejná geometrie, světla i lak jako u právě převzaté instance na ulici.
export function modelRidice(T,vuz) {
  const typ=vuz.druh==='dodavka'||vuz.druh==='terenni' ? vuz.druh : 'auto';
  const cas={value:0},noc={value:0};
  const sit=model('auta')?.vuzRidice(T,vuz,typ,cas,noc) || modelZivota(T,typ,1,cas,noc,vuz.vlevo,vuz.druh,.5,vuz.stat);
  const a=sit.geometry.attributes;
  const r=sit.userData.polomerKola || vozy[vuz.druh]?.[3] || (typ==='dodavka' ? .353 : .365);
  const barva=vuz.barva;
  let faze=barva*6.28;
  if(typ==='auto') sit.setMatrixAt(0,new T.Matrix4().makeScale(sirka(barva),1,delka(barva)));
  sit.count=1;
  sit.userData.noc=0;
  sit.userData.krok=(dt,rychlost,rejdy,brzdi=0)=>{
    cas.value+=dt;
    noc.value=Number(sit.userData.noc)||0;
    faze=(faze+rychlost*dt/r)%(2*Math.PI);
    a.zivot.setXYZ(0,faze,vuz.stari||0,barva);
    a.provozZ.setXYZW(0,-rejdy,0,sit.userData.podoba ? rychlost : 0,Number(brzdi));
    a.zivot.needsUpdate=a.provozZ.needsUpdate=true;
  };
  sit.userData.krok(0,0,0);
  return sit;
}

// Zůstává jen předávací lístek. Žádné odkazy na staré sítě, trasy či scénu.
// Při načtení sousedního výřezu lze takto zaparkovat i tam převzatý vůz.
const prevzate=new WeakMap();
let cislo=0;
const rozmery={dodavka:[4.79,1.872,2.075,.353,2.923],terenni:[4.64,1.87,1.773,.365,2.66]};
const sirka=barva=>.987+.026*((barva*7)%1);
const delka=barva=>.982+.036*((barva*13)%1);
const vzd=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2+(b.y==null ? 0 : (a.y-b.y)**2);

export function riditelnaAuta(zaparkujNaMape) {
  const videt=[], totoznost=new WeakMap();
  let vypnuto=false;
  function okoli(p,dosah=12) {
    const vysledek=[];
    for(const o of videt) {
      if(vzd(o,p)>dosah**2) continue;
      const druh=o.druh||o.typ, [l,w,h,polomerKola,r]=vozy[druh]||rozmery[druh];
      let vuz=totoznost.get(o);
      if(!vuz) {
        vuz={id:++cislo,typ:o.typ,druh,barva:o.barva,stoji:!!o.stoji,vlevo:o.vlevo,stat:o.stat,
          polomerKola,rozvor:vozy[druh]?r*delka(o.barva):r,stari:o.stari,motor:o.motor,
          hmotnost:hmotnostVozu(druh,o.motor,o.stari,o.barva),
          delka:vozy[druh]?l*delka(o.barva):l,sirka:vozy[druh]?w*sirka(o.barva):w,vyska:h};
        totoznost.set(o,vuz);
      }
      vuz.x=o.x; vuz.y=o.y; vuz.z=o.z;
      vuz.smer=Math.atan2(o.dx,-o.dz)+(o.uhyb||0);
      vuz.sklon=o.podelny; vuz.naklon=o.pricny||0;
      vuz.rychlost=o.stoji ? 0 : o.jizda;
      vysledek.push(vuz);
    }
    return vysledek.sort((a,b)=>vzd(a,p)-vzd(b,p));
  }

  function prevez(vuz) {
    const i=videt.findIndex(o=>vuz && totoznost.get(o)===vuz);
    if(i<0) return false;
    const o=videt[i], sit=o.zobrazenaSit, j=o.poradiSite;
    prevzate.set(vuz,{barva:o.barva,druh:o.druh||o.typ,stari:o.stari,motor:o.motor,vlevo:o.vlevo,stat:o.stat});
    o.prevzaty=true;
    videt.splice(i,1);
    // Odstraň instanci hned, i kdyby se hra v témže snímku zastavila.
    const n=--sit.count;
    if(j!==n) {
      for(const a of [sit.instanceMatrix,sit.geometry.attributes.zivot,sit.geometry.attributes.provozZ]) {
        a.copyAt(j,a,n);
        a.needsUpdate=true;
      }
      const soused=videt.find(o=>o.zobrazenaSit===sit && o.poradiSite===n);
      if(soused) soused.poradiSite=j;
    }
    sit.visible=n>0;
    o.zobrazenaSit=null;
    return true;
  }

  function zaparkuj(vuz,p,smer=p?.smer) {
    const zaznam=prevzate.get(vuz);
    if(vypnuto||!zaznam||![p?.x,p?.z,smer].every(Number.isFinite)) return false;
    const {druh}=zaznam;
    const o={typ:'stani',stoji:true,auto:true,trasa:{plaz:false},vuz:vozy[druh],...zaznam,
      x:p.x,z:p.z,vyskaStani:Number.isFinite(p.y)?p.y:undefined, dx:Math.sin(smer),dz:-Math.cos(smer),
      ujeto:0,krok:0,rychlost:0,velikost:1,sit:'stani:'+druh};
    zaparkujNaMape(o,vuz);
    prevzate.delete(vuz);
    totoznost.set(o,vuz);
    Object.assign(vuz,{typ:'stani',x:p.x,y:p.y,z:p.z,stoji:true,smer,rychlost:0});
    return true;
  }
  return {
    api:{okoli,prevez,zaparkuj},
    zacni(){videt.length=0;},
    pridej(o,sit,poradi,sklon) {
      if(!o.druh&&!rozmery[o.typ]) return;
      o.zobrazenaSit=sit; o.poradiSite=poradi; o.podelny=sklon;
      videt.push(o);
    },
    zrus(){vypnuto=true;videt.length=0;},
  };
}
