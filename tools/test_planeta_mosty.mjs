import test from 'node:test';
import assert from 'node:assert/strict';
import { cestaZMapy } from '../assets/planeta/ulice.js';
import { pripravMosty, konstrukce } from '../assets/planeta/mosty.js';
import { mostniPole, urciPrechody } from '../assets/planeta/mostni-pole.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { vyberSektory } from '../assets/planeta/zastavba.js';

const teren=x=>Math.abs(x)<74 ? -3 : 3;
function trasa(subclass,z=0,delka=160) {
  const typ=subclass==='rail' ? 'rail' : 'path';
  return {...cestaZMapy({class:typ,subclass,brunnel:'bridge'}),p:[[-delka/2,z],[delka/2,z]]};
}

function geometrie(trasa,detail) {
  let delka=0,pocet=0,vrch=-Infinity;
  for(let i=1;i<trasa.p.length;i++){
    const [x,z]=trasa.p[i-1],[u,v]=trasa.p[i],len=Math.hypot(u-x,v-z);
    konstrukce({x,z,dx:u-x,dz:v-z,len,i,delka,trasa,w:trasa.w},teren,detail,(x,y,z,c)=>{
      assert.ok(Number.isFinite(x+y+z+c));
      vrch=Math.max(vrch,y);
      pocet++;
    },c=>c);
    delka+=len;
  }
  assert.equal(pocet%3,0);
  assert.ok(pocet>0 && pocet<60000);
  return vrch;
}

test('Krátká lávka se zachová při omezení výřezu. Kolmá pěšina pod ní se nezvedne',()=>{
  const t=trasa('footway',0,24), kriz=trasa('footway',0,24);
  t.most=kriz.most=false;
  kriz.p=[[0,-12],[0,12]];
  const pole=[kriz,t,{p:[[-120,25],[150,25]],w:12}];
  urciPrechody(pole,[[[-12,-1],[-12,1],[12,1],[12,-1]]]);
  assert.ok(t.zObrysu && t.most && !kriz.most);
  vyberSektory(pole,1,6);
  assert.deepEqual(pole,[t]);
});

test('Dvoukolejný most se souběžnou pěší lávkou i při protisměru',()=>{
  const a=trasa('rail'), b=trasa('rail',3.8), l=trasa('footway',-3.54);
  b.p.reverse();
  const t=[a,b,l];
  assert.ok(a.koleje && a.bezPesich && a.zakaz);
  assert.equal(cestaZMapy({class:'rail',subclass:'rail',brunnel:'tunnel'}),null);
  assert.equal(cestaZMapy({class:'rail',subclass:'disused'}),null);
  assert.equal(pripravMosty(t,teren),3);
  mostniPole(t,teren);
  assert.ok(a.prihrada && b.prihrada && l.priTrati && !l.koleje && !l.zavesy);
  assert.ok(Math.abs(a.druhaKolej+3.8)<.001 && Math.abs(b.druhaKolej+3.8)<.001);
  assert.ok(l.w>=1.6 && l.w<3.4);
  for(const detail of [true,false]){
    assert.ok(geometrie(a,detail)>11 && geometrie(b,detail)>11);
    assert.ok(geometrie(l,detail)<10);
  }
  for(const [j,h] of l.niveleta.entries()) {
    assert.ok(Math.abs(h-a.niveleta[j])<.001);
    assert.ok(Math.abs(h-b.niveleta.at(-j-1))<.001);
  }
});

test('Lávka přes celé široké koryto, chůze oběma směry a most bez vymyšlených lan',()=>{
  const cyklo=trasa('cycleway',0,272);
  pripravMosty([cyklo],teren);
  mostniPole([cyklo],teren);
  assert.ok(cyklo.zavesy.pole>148 && cyklo.zavesy.pole<175);
  assert.ok(geometrie(cyklo,true)>30);
  const jinde=trasa('footway',860,272);
  jinde.p=jinde.p.map(([x,z])=>[z,x+460]);
  const reka=(_,z)=>teren(z-460);
  pripravMosty([jinde],reka);
  mostniPole([jinde],reka);
  for (const k of ['delka','pole','vyska']) assert.ok(Math.abs(jinde.zavesy[k]-cyklo.zavesy[k]) < 1e-8);
  const size=41, data={size,step:8,heights:Float32Array.from({length:size**2},(_,i)=>teren((i%size-20)*8)),domy:[],trasy:[cyklo]};
  for(const s of [-1,1]){
    const h=pohyb(data,[-s*143,0],90*s,assert.fail);
    for(let i=0;i<5900;i++) h.krok(1/60,0,1,0,true);
    assert.ok(h.p.x*s>137 && !h.p.leti && h.p.stoji);
  }
  const silnice={...trasa('cycleway',4,272),trida:'primary',w:8};
  const bok=trasa('cycleway',0,272);
  pripravMosty([silnice,bok],teren);
  mostniPole([silnice,bok],teren);
  assert.ok(!bok.zavesy && !silnice.zavesy);
});

test('Pěší most se širokou klenbou, úzká lávka a pilíře jezu mají odlišné konstrukce',()=>{
  const a=trasa('pedestrian'), b=trasa('footway',11), c=trasa('footway',-8);
  a.w=10; c.zakaz=true;
  const t=[a,b,c];
  const domy=[-28,28].map(x=>({h:6,p:[[x-3,-14],[x+3,-14],[x+3,-2],[x-3,-2]]}));
  const zed={typ:'service',h:4,p:[[79,-9],[79,89],[82,89],[82,-9]]}, dum={...zed,levels:1};
  pripravMosty(t,teren);
  mostniPole(t,teren,[...domy,zed,dum]);
  assert.ok(a.klenba && !b.klenba && !b.jez && c.jez && c.zakaz);
  assert.ok(domy.every(b=>b.typ==='dam' && b.tvar==='flat'));
  assert.ok(zed.typ==='retaining_wall' && dum.typ==='service');
  for(const u of t) geometrie(u,true);
});
