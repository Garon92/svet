// Domy rozříznuté hranou mapové dlaždice se musí zase spojit. Bez sítě.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipPolygon } from '../assets/vendor/vektor/vektor.js';
import { slepSvy } from '../assets/planeta/svy-dlazdic.js';
import { plocha } from '../assets/planeta/zastavba.js';

// Každá dlaždice má vlastní zaokrouhlení souřadnic, jako ve skutečné mapě.
const X=[-1000,.3,1000], Z=[-1000,-.7,1000];
function rozrez(domy,{x=X,z=Z,krok=.38}={}) {
  const kusy=[];
  for(let i=0;i<x.length-1;i++) for(let j=0;j<z.length-1;j++) {
    const box=[x[i],z[j],x[i+1],z[j+1]];
    const zaokrouhli=p=>p.map(([a,b])=>[x[i]+Math.round((a-x[i])/krok)*krok,z[j]+Math.round((b-z[j])/krok)*krok]);
    const orez=p=>clipPolygon(zaokrouhli(p),box).filter(([a,b],k,q)=>a!==q[(k+1)%q.length][0] || b!==q[(k+1)%q.length][1]);
    domy.forEach((d,k)=>{
      const p=orez(d.p);
      if(p.length<3 || plocha(p)<1) return;
      const {p:_,diry,...info}=d, kus={id:k+'/'+i+'/'+j,...info,p};
      const dvory=diry?.map(orez).filter(q=>q.length>2 && plocha(q)>1);
      if(dvory?.length) kus.diry=dvory;
      kusy.push(kus);
    });
  }
  return kusy;
}
const slep=kusy=>slepSvy(kusy,X.slice(1,-1),Z.slice(1,-1));
const cista=b=>plocha(b.p)-(b.diry || []).reduce((s,p)=>s+plocha(p),0);
const obdelnik=(x,z,l,w)=>[[x,z],[x+l,z],[x+l,z+w],[x,z+w]];
const natoc=(p,u)=>p.map(([x,z])=>[x*Math.cos(u)-z*Math.sin(u),x*Math.sin(u)+z*Math.cos(u)]);

test('Rozříznutý dům je po slepení zase jeden a na rovné zdi nemá zlom',()=>{
  for(const p of [obdelnik(-9,20,18,11),natoc(obdelnik(-14,-6,30,12),.37),obdelnik(-7,-9,16,19),
      [[-12,15],[14,15],[14,24],[3,24],[3,40],[-12,40]]]) {
    const kusy=rozrez([{p,h:9}]), pocet=kusy.length;
    assert.ok(pocet>1);
    assert.equal(slep(kusy),pocet-1);
    assert.equal(kusy.length,1);
    assert.ok(Math.abs(plocha(kusy[0].p)/plocha(p)-1)<.05);
    assert.equal(kusy[0].p.length,p.length,'na švu nezůstaly body navíc');
    assert.equal(kusy[0].h,9);
  }
});

test('Dvůr, vidlice a dům kolem dvora se spojí i s otvorem',()=>{
  // Dvůr leží přes hranu, prstenec se rozpadne na dvě podkovy a dvůr na dva kusy.
  const blok={p:obdelnik(-20,10,44,40),diry:[obdelnik(-8,20,19,17)],h:18};
  const kusy=rozrez([blok]);
  assert.equal(kusy.length,2);
  slep(kusy);
  assert.equal(kusy.length,1);
  assert.equal(kusy[0].diry.length,1);
  assert.ok(Math.abs(cista(kusy[0])/cista(blok)-1)<.04);
  // Podkova s nohama přes hranu, na jedné straně jsou dvě samostatné špičky.
  const podkova=[[-30,10],[12,10],[12,18],[-20,18],[-20,30],[12,30],[12,38],[-30,38]];
  for(const p of [podkova,podkova.map(([x,z])=>[-x,z])]) {
    const k=rozrez([{p,h:12}]);
    slep(k);
    assert.equal(k.length,1);
    assert.ok(!k[0].diry && Math.abs(plocha(k[0].p)/plocha(p)-1)<.04);
  }
});

test('Řadové domy a patra věže se nespojí mezi sebou, jen každý se svou polovinou',()=>{
  const rada=[0,1,2,3].map(i=>({p:obdelnik(-6,20+i*7,13,7),h:i%2 ? 8 : 8.4}));
  const kusy=rozrez(rada);
  slep(kusy);
  assert.equal(kusy.length,4);
  for(const b of kusy) assert.ok(Math.abs(plocha(b.p)-91)<8);
  const osmiuhelnik=r=>Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4+.39),r*Math.sin(i*Math.PI/4+.39)]);
  const vez=[{p:osmiuhelnik(30),h:60,spodek:46},{p:osmiuhelnik(28),h:110,spodek:60},{p:osmiuhelnik(6),h:134,spodek:110}];
  const dily=rozrez(vez);
  assert.equal(dily.length,12);
  slep(dily);
  assert.equal(dily.length,3);
  for(const v of vez) {
    const b=dily.find(b=>b.h===v.h);
    assert.ok(Math.abs(plocha(b.p)/plocha(v.p)-1)<.05);
  }
});

test('Dům bez protějšku a dva různé domy u hrany zůstanou beze změny',()=>{
  const kusy=[{id:'a',p:obdelnik(-12,20,12.3,9),h:7},{id:'b',p:obdelnik(.3,60,10,9),h:7},
    {id:'c',p:obdelnik(-8,100,8.3,9),h:7},{id:'d',p:obdelnik(.3,100,8,9),h:11},
    {id:'e',p:[[.3,150],[-9,156],[-9,144]],h:7}];
  const pred=JSON.stringify(kusy);
  assert.equal(slep(kusy),0);
  assert.equal(JSON.stringify(kusy),pred);
  assert.equal(slepSvy([],[0],[0]),0);
});
