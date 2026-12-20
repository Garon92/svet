import test from 'node:test';
import assert from 'node:assert/strict';
import { pruchody } from '../assets/planeta/pruchody.js';
import { podhled, indexBudov } from '../assets/planeta/prostor.js';
import { pohyb } from '../assets/planeta/pohyb.js';
import { zed } from '../assets/planeta/ucel.js';

function ulice(){
  const p=[[-6,-5],[6,-5],[6,5],[-6,5]];
  const vez={p,x0:-6,x1:6,z0:-5,z1:5,y:31,min:3.5,vyska:26};
  const horni={...vez,podchod:true,min:31,y:35};
  const vstup={trida:'path',podtrida:'pedestrian',w:8,p:[[-38,0],[-6,0]],most:true,niveleta:[5,5]};
  const vystup={trida:'path',podtrida:'pedestrian',w:2.8,p:[[6,0],[31,0]]};
  const spoj={trida:'path',podtrida:'pedestrian',w:2.8,p:[[-6,0],[6,0]]};
  return {domy:[vez,horni],trasy:[vstup,vystup],tunely:[spoj],size:17,step:8,
    heights:new Float32Array(17*17).fill(5)};
}
test('Navazující pěší cesty pod mosteckou věží mají po obou stranách průchozí oblouk',()=>{
  const d=ulice(),[vez,horni]=d.domy;
  assert.equal(pruchody(d.domy,d.trasy,d.tunely,()=>5),1);
  assert.equal(vez.zed,zed.vez);
  assert.equal(horni.zed,zed.kamen);
  assert.equal(d.trasy.at(-1).pruchod,true);
  const index=indexBudov(d.domy);
  assert.equal(index(0,0),35);
  assert.equal(index(0,0,5),-Infinity);
  assert.equal(index(0,3.8,5),31);
  assert.equal(index.strop(0,0,5),vez.min);
  assert.ok(index.strop(0,1.9,5)<vez.min);
  assert.equal(podhled(vez,0,3),3.5);
  for(const s of [-1,1]){
    const f=pohyb(d,[-15*s,0],s*90,assert.fail);
    for(let i=0;i<600;i++){
      f.krok(1/60,0,1,0,true);
      assert.ok(f.p.stoji && !f.p.leti);
    }
    assert.ok(f.p.x*s>15);
  }
  const f=pohyb(d,[0,0],0,assert.fail);
  f.jetpack();f.krok(2,0,0,1,false);
  assert.ok(f.p.y>6 && f.p.y+1.81<=vez.min+.0001);
});
test('Boční pilíře zůstanou pevné a přerušený nebo skutečně podzemní tunel nedostane portál',()=>{
  const d=ulice();
  pruchody(d.domy,d.trasy,d.tunely,()=>5);
  const f=pohyb(d,[0,0],0,assert.fail);
  f.krok(2,0,1,0,true);
  assert.ok(f.p.z< -1.6 && f.p.z> -d.domy[0].pruchod.r);
  for(const zmena of [d=>d.trasy.pop(),d=>d.tunely[0].zakaz=true,d=>d.tunely[0].p.splice(1,0,[.1,2]),
    d=>d.domy[0].diry=[[[0,0],[2,1],[1,2]]],d=>d.domy[0].podchod=true,d=>d.domy[0].y=7]){
    const q=ulice();zmena(q);
    assert.equal(pruchody(q.domy,q.trasy,q.tunely,()=>5),0);
  }
  const q=ulice();
  assert.equal(pruchody(q.domy,q.trasy,q.tunely,x=>x+8),0);
});
