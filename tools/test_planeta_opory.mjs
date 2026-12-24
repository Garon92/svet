// Části budov, které podle mapy začínají až ve výšce: co pod nimi nic nemá, musí stát na zemi nebo na nižší střeše.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podepriDily, dosedniDily, obalka } from '../assets/planeta/opory.js';
import { meze } from '../assets/planeta/prostor.js';

const ctverec=(x,z,w,l=w)=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
let cislo=0;
const dil=(p,od,h,x={})=>({id:'d'+(++cislo),p,h,vyskaOSM:h,...(od ? {spodek:od} : {}),...x});
const cesta=(p,trida='minor',x={})=>({trida,w:6,p,...x});
const spodky=v=>v.map(b=>b.spodek||0);

test('Díl, pod kterým nic není, sáhne až na zem',()=>{
  const v=[dil(ctverec(0,0,20),16,80)]; assert.equal(podepriDily(v),1); assert.deepEqual(spodky(v),[0]);
  // Dům opodál ho nepodpírá.
  const w=[dil(ctverec(0,0,20),16,80),dil(ctverec(60,0,20),0,16)]; podepriDily(w); assert.deepEqual(spodky(w),[0,0]);
});

test('Díl nad nižší střechou dosedne na ni a zanoří se o kousek',()=>{
  const v=[dil(ctverec(0,0,30),0,10),dil(ctverec(0,0,20),14,40)]; podepriDily(v); assert.ok(Math.abs(v[1].spodek-9.7)<1e-9,v[1].spodek);
  // Leží-li na nízké střeše jen z třetiny, sáhne na zem.
  const w=[dil(ctverec(13,0,20),0,10),dil(ctverec(0,0,20),14,40)]; podepriDily(w); assert.equal(w[1].spodek,0);
});

test('Podepřené díly zůstanou, i když je drží až soused souseda',()=>{
  const v=[dil(ctverec(0,0,30),0,10),dil(ctverec(0,0,20),10,40),dil(ctverec(0,0,10),40,55),dil(ctverec(14,0,8,10),20,24)];
  assert.equal(podepriDily(v),0); assert.deepEqual(spodky(v),[0,10,40,20]);
  // Lávka mezi dvěma domy se jich jen dotýká.
  const w=[dil(ctverec(0,0,20),0,30),dil(ctverec(40,0,20),0,30),dil(ctverec(20,0,20,4),12,16)];
  assert.equal(podepriDily(w),0); assert.equal(w[2].spodek,12);
});

test('Díl nedrží na tom, co visí až nad ním',()=>{
  // Vysoká terasa stojí na vlastní věži vpravo. Nižší díl pod jejím krajem o nic opřený není.
  const v=[dil(ctverec(30,0,20),0,40),dil(ctverec(20,0,40,10),40,60),dil(ctverec(-2,0,10),16,30)]; podepriDily(v); assert.deepEqual(spodky(v),[0,40,0]);
});

test('Tenká střecha ve vzduchu je přístřešek, ne visící dům',()=>{
  const v=[dil(ctverec(0,0,20),5,6.5)]; assert.equal(podepriDily(v),0); assert.equal(v[0].spodek,5);
});

test('Několik visících dílů dostane společnou podnož',()=>{
  // Horní patro Angkor Vatu: galerie kolem dvora a věž uprostřed, mapa začíná ve 23 metrech.
  const v=[dil(ctverec(0,-20,44,4),23,30),dil(ctverec(0,20,44,4),23,30),dil(ctverec(-20,0,4,36),23,30),dil(ctverec(20,0,4,36),23,30),dil(ctverec(0,0,36),23,60,{material:'stone',rodicTyp:'temple'})];
  podepriDily(v);
  assert.equal(v.length,6); const nova=v[5];
  assert.ok(nova.h===23 && !nova.spodek && nova.material==='stone' && nova.rodicTyp==='temple'); assert.match(nova.id,/^podnoz\//);
  const m=meze(nova.p); assert.ok(m.x1-m.x0>=43.9 && m.z1-m.z0>=43.9,'podnož je pod celou plošinou');
  assert.deepEqual(spodky(v.slice(0,5)),[23,23,23,23,23]);
  // Dvě věže daleko od sebe jednu podnož nedostanou, sáhnou na zem každá sama.
  const w=[dil(ctverec(0,0,10),12,40),dil(ctverec(9,0,10),12,40),dil(ctverec(300,0,10),12,40)]; podepriDily(w); assert.equal(w[2].spodek,0);
});

test('Nad silnicí zeď nevyroste, díl stojí na sloupech',()=>{
  const silnice=[cesta([[-100,0],[100,0]])], v=[dil(ctverec(0,0,30,40),8,40)]; podepriDily(v,silnice);
  assert.equal(v[0].spodek,8); const sloupy=v.slice(1); assert.ok(sloupy.length>=3 && sloupy.every(s=>s.h===8 && s.id.startsWith('sloup/')));
  assert.ok(sloupy.every(s=>{ const m=meze(s.p); return Math.min(Math.abs(m.z0),Math.abs(m.z1))>3; }),'sloup nestojí v jízdním pruhu');
  // Pěšina ani silnice v tunelu nevadí.
  for(const c of [cesta([[-100,0],[100,0]],'path'),cesta([[-100,0],[100,0]],'minor',{tunel:true}),cesta([[-100,0],[100,0]],'minor',{most:true})]) { const w=[dil(ctverec(0,0,30,40),8,40)]; podepriDily(w,[c]); assert.equal(w[0].spodek,0); assert.equal(w.length,1); }
});

test('Na svahu mají díly jedné stavby společnou nulu',()=>{
  const dum=(b,zaklad,x={})=>[b,{p:b.p,...meze(b.p),podchod:!!b.spodek,vyska:b.h-(b.spodek||0),hreben:0,min:zaklad+(b.spodek||0),y:zaklad+b.h,...x}];
  // Podnož leží na 100 m, věž se kvůli svahu počítala od 103 m: mezi nimi byla třímetrová mezera.
  const podnoz=dum(dil(ctverec(0,0,40),0,12),100), vez=dum(dil(ctverec(0,0,16),12,50),103);
  assert.equal(dosedniDily([podnoz,vez]),1);
  assert.ok(vez[1].min<=112 && vez[1].min>111.9,vez[1].min); assert.ok(Math.abs(vez[1].y-vez[1].min-38)<1e-9,'výška věže se nemění');
  // Podnož vyšla o tři metry nižší, než uvádí mapa: věž dosedne na její skutečnou střechu.
  const nizsi=dum(podnoz[0],100,{y:109}), nad=dum(dil(ctverec(0,0,16),12,50),100); dosedniDily([nizsi,nad]); assert.ok(Math.abs(nad[1].min-108.96)<.01,nad[1].min);
  // Zanořená věž se naopak zvedne.
  const nizko=dum(dil(ctverec(0,0,16),12,50),97); dosedniDily([podnoz,nizko]); assert.ok(Math.abs(nizko[1].min-112)<.1,nizko[1].min);
  // Vzdálená stavba nerozhoduje a přístřešek se neposouvá.
  const sam=dum(dil(ctverec(200,0,16),12,50),103), strecha=dum(dil(ctverec(0,0,16),12,14),103,{pristresek:true}); assert.equal(dosedniDily([podnoz,sam,strecha]),0);
});

test('Obal bodů je vypuklý a obsahuje všechny body',()=>{
  const o=obalka([[0,0],[4,0],[4,4],[0,4],[2,2],[2,0],[1,3]]); assert.equal(o.length,4);
  const m2=o.reduce((s,[x,z],i)=>{ const [a,b]=o[(i+1)%o.length]; return s+x*b-a*z; },0)/2; assert.equal(m2,16);
});
