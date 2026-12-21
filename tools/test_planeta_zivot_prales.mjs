import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/vendor/three-187/three.module.js';
import { zivot } from '../assets/planeta/zivot.js';
import { prekazky } from '../assets/planeta/prekazky.js';
import { teplotaOkoli, teplotaProOdev } from '../assets/planeta/zivot-teplota.js';
import { postavCloveka, paletaMista } from '../assets/planeta/zivot-lide.js';
import { modelZivota } from '../assets/planeta/zivot-modely.js';

const prales=(origin=[-60.145,-2.613],stat='BRA')=>{
  const size=97;
  return {size,step:8,waterLevel:0,origin,domy:[],trasy:[],
    oblast:{stat,pas:'tropy',biom:1,prales:true,stromy:['prales','palma'],dalsiStromy:{6:'prales'}},
    kod:new Uint8Array(size**2).fill(10),heights:new Float32Array(size**2).fill(107)};
};
const p={x:0,y:107,z:0,smer:0};
function les(typ=0,velikost=1.5) {
  const hodnoty=[];
  for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++) hodnoty.push(i*11,107,j*11,velikost,0,typ,0);
  return new Float32Array(hodnoty);
}

test('Tukan, malpy a větev se objeví jen na skutečně přítomném vysokém kmeni. Po odletu nezůstanou ve vzduchu',()=>{
  const d=prales(),s=new T.Group(),svet=zivot(T,s,d,'online',false);
  const stromy=prekazky(d), m=new T.Matrix4();
  const tukan=s.getObjectByName('tukan'), malpa=s.getObjectByName('malpa'),vetve=s.getObjectByName('Větve pod korunami');
  const prazdno=()=>[tukan,malpa,vetve].every(v=>v.count===0);
  svet.krok(1,p,14);
  assert.ok(prazdno());
  stromy.pridej('les',les(1));
  svet.krok(2,p,14);
  assert.ok(prazdno());
  stromy.pridej('les',les(0,.64));
  svet.krok(3,p,14);
  assert.ok(prazdno());
  stromy.pridej('les',les());
  let prelet=0,sed=0;
  for(let i=0;i<221;i++) {
    svet.krok(4+i*.1,p,14);
    assert.ok(tukan.count>=1 && malpa.count>=2 && vetve.count>=2);
    for(let j=0;j<vetve.count;j++) {
      vetve.getMatrixAt(j,m);
      const [x,y,z]=m.elements.slice(12);
      const k=stromy.kmen(x,z,.1);
      assert.ok(k && k.y+2<y && y<k.y+k.h);
    }
    if(tukan.geometry.attributes.provozZ.getY(0)) prelet++;
    else sed++;
  }
  assert.ok(prelet>0 && sed>0);
  svet.krok(28,p,23);
  assert.ok(prazdno());
  stromy.odeber('les');
  svet.krok(29,p,14);
  assert.ok(prazdno());
  svet.zrus();
  assert.equal(s.children.length,0);
});

test('Vhodný deštný les na Borneu a v Konžské pánvi má jiný výběr než Amazonie. Neznámá poloha ani holina nestačí',()=>{
  for(const [bod,stat,ano] of [[[115.29,1.76],'IDN',true],[[16,-.7],'COG',true],[[115.29,1.76],null,false],
    [[20,27],'LBY',false],[[141,-4],'PNG',false],[[28,-32],'ZAF',false]]) {
    for(const pokryv of [10,60]) {
      const d=prales(bod,stat),s=new T.Group();
      d.kod.fill(pokryv);
      prekazky(d).pridej('les',les(6));
      const svet=zivot(T,s,d,'online',true);
      svet.krok(2,p,11);
      assert.equal(!!s.getObjectByName('zoborozec')?.count,ano && pokryv===10);
      assert.ok(!s.getObjectByName('tukan') && !s.getObjectByName('malpa'));
      svet.zrus();
    }
  }
});

test('Přirozený tepelný rozdíl nížiny a hor, místní teplota i přechod od sněhu ke slunci rozhodují o oděvu',()=>{
  const d=prales([9.4247,.3956],'GAB');
  const vedro=teplotaOkoli(d,{},14);
  assert.ok(vedro>26);
  assert.ok(teplotaOkoli(d,{},14,3000)<vedro-15);
  assert.ok(teplotaOkoli(d,{},3)<vedro-4);
  assert.equal(teplotaOkoli(d,{zdroj:{teplota:18.9}},14),18.9);
  assert.equal(teplotaProOdev(d,{snih:true,pocasi:'jasno',voda:0},14),vedro);
  assert.ok(teplotaProOdev(d,{pocasi:'snih'},14)<2);
  const m=modelZivota(T,'cesta',1,{value:0},{value:0});
  for(let i=0;i<80;i++) {
    const o={typ:'cesta',krok:1,barva:i/80};
    postavCloveka(m,0,o,.5,2,{},vedro);
    assert.ok(m.geometry.attributes.vzhledZ.getZ(0)>.79);
    postavCloveka(m,0,o,.5,2,{},-5);
    assert.ok(m.geometry.attributes.vzhledZ.getZ(0)<.1);
  }
  m.dispose();m.geometry.dispose();m.material.dispose();m.customDepthMaterial.dispose();
});

test('Umělecká paleta se mění plynule. Nezávisí na hranicích, národnosti ani počasí',()=>{
  const a=prales([9,17],'GAB'),b=prales([110,-17],'AUS');
  assert.equal(paletaMista(a),paletaMista(b));
  assert.equal(paletaMista(a),paletaMista({...a,oblast:{stat:null}}));
  let p=paletaMista(a);
  for(let i=170;i<=630;i++) {
    const q=paletaMista({origin:[-60,i*.1]});
    assert.ok(q>=0 && q<=1 && Math.abs(p-q)<.005);
    p=q;
  }
});
