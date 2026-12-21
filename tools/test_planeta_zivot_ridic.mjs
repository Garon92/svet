import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { modelRidice } from '../assets/planeta/zivot-ridic.js';
import { vozy } from '../assets/planeta/zivot-vozy.js';

function ulice() {
  const size=65;
  const data={origin:[14,50],step:8,size,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
    domy:[],oblast:{vlevo:false,stat:'CZE',biom:4,pas:'mirne'},populace:new Float32Array(32*32).fill(6200),
    stani:Array.from({length:72},(_,i)=>({x:i*3-108,z:20,dx:0,dz:1})),
    trasy:[{p:[[-188,0],[188,0]],w:7.8,id:1,trida:'secondary'}]};
  const scena=new T.Group();
  return {scena,...zivot(T,scena,data,'online',false)};
}
const p={x:0,y:3,z:18,smer:.2};

test('Volba auta respektuje dohled, rozměry, vzdálenost a totožnost skutečně vykreslené instance',()=>{
  const svet=ulice(), {auta}=svet;
  assert.deepEqual(auta.okoli(p),[]);
  svet.krok(1,p,8);
  const vozidla=auta.okoli(p,180);
  assert.ok(vozidla.some(o=>o.stoji)&&vozidla.some(o=>!o.stoji));
  let d=0;
  for(const o of vozidla) {
    const vzd=Math.hypot(o.x-p.x,o.z-p.z,o.y-p.y);
    assert.ok(vzd>=d && vzd<=180);
    assert.ok(o.sirka>1.55 && o.delka>3 && o.vyska>1 && Number.isFinite(o.rychlost));
    d=vzd;
  }
  assert.ok(auta.okoli(p).every(o=>Math.hypot(o.x-p.x,o.z-p.z)<=12));
  assert.equal(auta.okoli({...p,y:43}).length,0);
  const vuz=vozidla[0];
  assert.equal(auta.prevez({...vuz}),false);
  assert.equal(auta.zaparkuj(vuz,p),false);
  const n=()=>svet.scena.children.reduce((sum,m)=>sum+m.count,0);
  const pocet=n();
  for(const [i,o] of vozidla.entries()) {
    assert.equal(auta.prevez(o),true);
    assert.equal(n(),pocet-i-1);
    assert.equal(auta.prevez(o),false);
    assert.ok(!auta.okoli(p,180).includes(o));
  }
  svet.krok(1.05,p,8);
  assert.ok(!auta.okoli(p,180).some(o=>vozidla.includes(o)));
  svet.zrus();
  assert.equal(auta.zaparkuj(vuz,p),false);
});

test('Vůz lze vrátit po načtení sousedního výřezu. Neobjeví se dvakrát a lze jej znovu převzít',()=>{
  const a=ulice();
  a.krok(1,p,8);
  const vuz=a.auta.okoli(p,180).find(o=>!o.stoji);
  const {barva,druh,id}=vuz;
  assert.ok(a.auta.prevez(vuz));
  a.zrus();
  const b=ulice(), q={x:6,y:3,z:39,smer:-1.6};
  assert.ok(!b.auta.zaparkuj(vuz,{z:1},0));
  assert.ok(b.auta.zaparkuj(vuz,q));
  assert.ok(!b.auta.zaparkuj(vuz,q));
  b.krok(2,p,19);
  const [o]=b.auta.okoli(q,3);
  assert.equal(o,vuz);
  assert.ok(o.stoji && o.rychlost===0 && o.typ==='stani');
  assert.equal(o.id,id);
  assert.equal(o.barva,barva);
  assert.equal(o.druh,druh);
  assert.ok(Math.abs(o.smer-q.smer)<1e-6);
  assert.ok(b.auta.prevez(o));
  assert.ok(b.auta.zaparkuj(o,p,Math.PI));
  b.krok(2.2,p,21);
  assert.deepEqual(b.auta.okoli(q,3),[]);
  assert.equal(b.auta.okoli(p,1)[0],o);
  b.zrus();
});

test('Převzaté modely mají vlastní lak, otáčení náprav a řízení předních kol',()=>{
  for(const druh of [...Object.keys(vozy),'dodavka','terenni']) {
    const m=modelRidice(T,{barva:.394,druh});
    assert.ok(m.isInstancedMesh && m.count===1);
    const {provozZ,zivot}=m.geometry.attributes;
    const za=zivot.getX(0);
    m.userData.noc=.8;
    m.userData.krok(.05,11,-.342,true);
    assert.notEqual(zivot.getX(0),za);
    assert.ok(Math.abs(zivot.getZ(0)-.394)<1e-6);
    assert.ok(Math.abs(provozZ.getX(0)-.342)<1e-6);
    assert.equal(provozZ.getW(0),1);
    m.dispose(); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial.dispose();
  }
});

test('Slepá ulička k domům není zkratkou pro průjezd, pěšina ani vjezd na parkoviště nenahrazují vyústění',()=>{
  const size=65;
  const trasy=[{p:[[-187,0],[0,0],[108,0],[190,0]],w:5.5,id:1,trida:'minor'},
    {p:[[0,-128],[0,128]],w:7.8,id:2,trida:'secondary'},
    {p:[[-187,0],[-187,55]],w:2,id:3,trida:'path'},
    {p:[[190,0],[190,53]],w:4.8,id:4,trida:'service',podtrida:'parking_aisle'}];
  for(const propojeno of [false,true]) {
    if(propojeno) trasy.push({p:[[108,-128],[108,128]],w:7.8,id:5,trida:'secondary'});
    const scena=new T.Group();
    const hra=zivot(T,scena,{origin:[14,50],step:8,size,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
      domy:[],oblast:{vlevo:false,stat:'CZE',biom:4,pas:'mirne'},populace:new Float32Array(32*32).fill(22500),trasy},'online',false);
    let stred=0;
    for(let i=0;i<300;i++) {
      hra.krok(i*.2,p,8);
      for(const m of scena.children) for(let j=0;j<m.count;j++) {
        if(m.userData.objev.id!=='auto') continue;
        const matice=new T.Matrix4();
        m.getMatrixAt(j,matice);
        const [x,,z]=matice.elements.slice(12);
        if(Math.abs(z)>3 || Math.abs(x)<4 || Math.abs(x-108)<4) continue;
        assert.ok(x>0 && x<108,'Za poslední křižovatkou nesmí kroužit průjezdná doprava');
        stred++;
      }
    }
    assert.equal(stred>0,propojeno);
    hra.zrus();
  }
});

test('Řidiči brzdí i před přesahem šikmo zaparkovaného vozu a před řízeným autem. Na jiném patře se neovlivní',async()=>{
  const { doprava, pripravVuz }=await import('../assets/planeta/zivot-doprava.js');
  function brzdi(z,y,smer,parkovani) {
    const o={typ:'auto',trasa:{trida:'minor'},x:0,z:0,y:2,dx:1,dz:0,rychlost:8,jizda:8,volne:8};
    pripravVuz(o);
    const hrac={x:7.5,z,y,smer,ridi:true,delkaVozu:4.7,sirkaVozu:1.9};
    const vuz={...hrac,ridi:false,dx:Math.sin(smer),dz:-Math.cos(smer)};
    doprava([o],[],parkovani?{leti:true}:hrac,.05,false,0,parkovani?[vuz]:[]);
    return o.brzdeni;
  }
  for(const zpet of [true,false]) {
    assert.ok(brzdi(0,2,Math.PI/2,zpet));
    assert.ok(brzdi(2.95,2,Math.PI/4,zpet));
    assert.ok(!brzdi(2.95,2,Math.PI/2,zpet));
    assert.ok(!brzdi(0,7,Math.PI/4,zpet));
  }
});

test('Venkovská silnice bez chodníků a cesta se závorou pro auta zachovávají místní omezení',()=>{
  const size=65;
  for(const usek of [
    {trida:'secondary',kraje:{1:[0,0]}},
    {trida:'service',zakaz:true},
    {trida:'service',zakaz:true,chuzePovolena:true},
    {trida:'service',zakaz:true,chuzePovolena:true,bezPesich:true},
  ]) {
    const data={origin:[14,50],step:8,size,heights:new Float32Array(size**2).fill(3),kod:new Uint8Array(size**2).fill(50),
      domy:[],oblast:{vlevo:false,stat:'CZE',biom:4,pas:'mirne'},populace:new Float32Array(32*32).fill(22500),
      trasy:[{p:[[-187,0],[187,0]],w:7.5,id:1,...usek}]};
    const s=new T.Group(),svet=zivot(T,s,data,'online',false);
    svet.krok(1,p,8);
    const lide=s.children.filter(m=>m.name!=='kolo' && m.userData.objev.id==='chodec' && m.count);
    assert.equal(lide.length>0,!!usek.chuzePovolena && !usek.bezPesich);
    if(usek.zakaz) {
      assert.equal(svet.auta.okoli(p,185).length,0);
      assert.ok(s.children.every(m=>!m.count || m.name!=='kolo' && m.userData.objev.id!=='auto'));
    }
    svet.zrus();
  }
});

test('Časté přesedání zachová lak a jedinou instanci téhož auta',()=>{
  const s=ulice();
  s.krok(0,p,14);
  const vuz=s.auta.okoli(p)[0],lak=vuz.barva;
  for(let i=1;i<=38;i++) {
    assert.ok(s.auta.prevez(vuz));
    const q={x:i-19,y:3,z:43,smer:.2*i};
    assert.ok(s.auta.zaparkuj(vuz,q));
    s.krok(i*.12,q,14);
    const vozy=s.auta.okoli(q,170);
    assert.equal(vozy.filter(v=>v.id===vuz.id).length,1);
    assert.equal(vozy[0],vuz);
    assert.equal(vuz.barva,lak);
  }
  s.zrus();
});
