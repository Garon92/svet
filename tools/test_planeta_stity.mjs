// Okna ve štítech a barva pálených střech ze snímku.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { oknaStitu } from '../assets/planeta/domy.js';
import fs from 'node:fs';
import { syta, sytaTaska, tasky, izolace, plech, bridlice, terasa, vlnovka } from '../assets/planeta/krytina.js';
import { typ } from '../assets/planeta/ctvrt.js';

// Štít na východní straně domu 10 × w metrů, hřeben vede od západu k východu.
const dum=(w,hreben,vic={})=>({x0:-5,x1:5,z0:-w/2,z1:w/2,hreben,vyska:6,styl:.4,arch:typ.vila,...vic});
const okna=(d,strecha)=>oknaStitu(d,[5,-d.z1],[5,d.z1],20,strecha);

test('Široký štít má dvě okna a okénko na půdu, úzký jedno a nízký žádné',()=>{
  assert.deepEqual([okna(dum(12,5.5)).length,okna(dum(7,3.4)).length,okna(dum(9,1.4)).length,okna(dum(4,4)).length],[3,1,0,0]);
  for(const w of [5,6,7,8,9,11,14]) for(const h of [2.1,2.8,3.6,4.5,6]) for(const styl of [.02,.3,.61,.97]) {
    for(const o of okna(dum(w,h,{styl}))) for(const s of [-1,1]) {
      // Horní rohy i s rámem leží pod šikminou, spodek nad okapem.
      const bokem=Math.abs(o.z+o.ez*o.q*s), nad=o.y+o.h-20;
      assert.ok(bokem<w/2*(1-nad/h)-.3,`šířka ${w}, výška ${h}: roh ${bokem.toFixed(2)} m od osy`);
      assert.ok(o.y>20.2 && o.x===5);
    }
  }
});

test('Okno ve štítu kouká ven a do zdi souseda se nedává',()=>{
  for(const o of okna(dum(12,5.5))) assert.ok(o.nx>.99);
  const naZapade=oknaStitu(dum(12,5.5),[-5,-6],[-5,6],20);
  assert.ok(naZapade.length===3 && naZapade.every(o=>o.nx<-.99));
  assert.equal(okna(dum(12,5.5),x=>x>5 ? 24 : 26).length,0);
  assert.equal(okna(dum(12,5.5),x=>x>5 ? 17 : 26).length,3,'nízká garáž vedle oknu nevadí');
  for(const vic of [{arch:typ.hala},{arch:typ.chram},{zed:30},{kamen:true},{modelStrechy:'mansarda'},{povrch:4}])
    assert.equal(okna(dum(12,5.5,vic)).length,0,JSON.stringify(vic));
});

// Prvky krytiny hledá shader podle metrů na střeše. Kdyby se kód rozložil špatně, tabule
// by ležely jinde na každé střeše a barvu by braly od souseda.
test('Kód krytiny se rozloží na metry střechy u každého druhu',()=>{
  const shader=fs.readFileSync('assets/planeta/povrchy.js','utf8'), [,vzorec]=shader.match(/naStene=uv\.x<-100\. \? vec4\((.+?),uv\.y,/);
  const metry=new Function('x','return '+vzorec.replaceAll('uv.x','x').replaceAll('floor','Math.floor').replace(/(\d)\.(?!\d)/g,'$1'));
  for(const kod of [tasky,izolace,plech,bridlice,terasa,vlnovka]) for(const u of [-480,-3.2,0,.01,77.5,480]) assert.ok(Math.abs(metry(kod+u)-u)<1e-9,kod+' '+u);
});

test('Vybledlá taška ze snímku dostane sytost jako na fotkách z ulice, jas a šedé střechy zůstanou',()=>{
  const jas=c=>.3*c.r+.59*c.g+.11*c.b, pomer=c=>c.r/c.g;
  // Změřené mediány: Žižkov (ČÚZK), Florencie a Dubrovník (Esri).
  const zizkov=sytaTaska({r:.402,g:.216,b:.175}), florencie=sytaTaska({r:.381,g:.246,b:.138}), dubrovnik=sytaTaska({r:.571,g:.258,b:.141});
  assert.ok(pomer(zizkov)>2.4 && pomer(zizkov)<3, pomer(zizkov).toFixed(2));
  assert.ok(pomer(florencie)>1.9 && pomer(florencie)<2.6, pomer(florencie).toFixed(2));
  assert.ok(pomer(dubrovnik)>2.5 && pomer(dubrovnik)<3, pomer(dubrovnik).toFixed(2));
  assert.ok(Math.abs(jas(zizkov)-jas({r:.402,g:.216,b:.175}))<.002);
  assert.ok(Math.max(...Object.values(sytaTaska({r:.9,g:.45,b:.3})))<=.561);
  for(const c of [0x808488,0x6b6358,0x9aa7a0,0x3c4046]) assert.equal(syta(c),c);
  const c=syta(0xb0887c); assert.ok((c>>16)-(c&255)>0xb0-0x7c+20);
});
