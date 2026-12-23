// Tělo stavby z obrysu, který dlaždice skryly, protože stavba má v mapě vlastní díl.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rozsir, vyskaTela, doplnTela, ucelDilu, sladTela } from '../assets/planeta/tela.js';
import { doplnUcel } from '../assets/planeta/ucel-map.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { modelDomu, plocha } from '../assets/planeta/zastavba.js';

let cislo=0;
const kvadr=(a,b,x=0,z=0)=>[[x-a/2,z-b/2],[x+a/2,z-b/2],[x+a/2,z+b/2],[x-a/2,z+b/2]];
const dil=(p,h,vic={})=>({id:'d'+cislo++,p,h,...vic});
const profil=oblast([-4.12,40.95],'online',{},1000);

test('Katedrála s jedinou zakreslenou věží dostane i svou loď', () => {
  // Segovia: v mapě je z katedrály vidět jen věž, obrys 105 × 50 metrů je skrytý.
  const vez=dil(kvadr(12,12,-46,18),88), domy=[vez], obrys=dil(kvadr(105,50),33);
  assert.equal(doplnTela(domy,[obrys]),1);
  const telo=domy.find(b=>b.telo);
  assert.equal(telo.id,obrys.id);
  assert.equal(telo.h,33);
  assert.equal(vez.naTele,telo.id);
  assert.equal(obrys.telo,undefined,'obrys pro účel stavby zůstal beze změny');
  assert.ok(plocha(vez.p)>144 && plocha(vez.p)<155,'věž vyčnívá ze společné zdi, stěny se nepřebíjejí');
});

test('Stavba zakreslená po dílech, stadion ani nesmyslný obrys tělo nedostane', () => {
  const bez=(domy,obrys,pozemky=[])=>{ const pred=JSON.stringify(domy); assert.equal(doplnTela(domy,[obrys],pozemky),0); assert.equal(JSON.stringify(domy),pred); };
  // Dvě poloviny domu pokrývají celý půdorys.
  bez([dil(kvadr(20,30,-10,0),20),dil(kvadr(20,30,10,0),24)],dil(kvadr(40,30),24));
  // Vršek bez spodku podkládá ucel-map.js.
  bez([dil(kvadr(30,20),60,{spodek:30})],dil(kvadr(40,30),60));
  // Tribuna kolem hřiště
  bez([dil(kvadr(100,12,0,-60),18)],dil(kvadr(120,140),25),[{typ:'pitch',p:kvadr(68,105)}]);
  bez([dil(kvadr(4,4),9)],dil(kvadr(6,6),9));
  bez([dil(kvadr(9,9),9)],dil(kvadr(600,600),9));
  bez([dil(kvadr(9,9),9)],dil(kvadr(60,60),1));
  assert.equal(doplnTela([],[]),0);
});

test('Výška těla se odhadne podle dílů, které jsou v mapě zvlášť', () => {
  const casti=(...d)=>d.map(b=>({b,m2:plocha(b.p)}));
  // Obrys nese výšku věže, samotná budova je nižší.
  assert.ok(Math.abs(vyskaTela(40,3000,casti(dil(kvadr(10,10),40)))-18)<.01);
  // Věžák stojí na nízké podnoži.
  assert.equal(vyskaTela(120,4000,casti(dil(kvadr(25,25),118))),8);
  // Nástavba začíná tam, kde tělo končí.
  assert.equal(vyskaTela(30,2000,casti(dil(kvadr(8,8),30,{spodek:21}))),21);
  // Většina půdorysu je nízká, výška obrysu patří věži jinde.
  assert.ok(vyskaTela(90,1000,casti(dil(kvadr(20,20),12)))<13);
  assert.equal(vyskaTela(22,2000,casti(dil(kvadr(8,8),6))),22);
});

test('Nízký díl schovaný v těle zmizí, vyšší a nástavba zůstanou', () => {
  const nizky=dil(kvadr(10,10,-20,0),6), vyssi=dil(kvadr(10,10,20,0),25), nastavba=dil(kvadr(6,6),26,{spodek:14}), cizi=dil(kvadr(20,20,90,0),12);
  const domy=[nizky,vyssi,nastavba,cizi];
  assert.equal(doplnTela(domy,[dil(kvadr(70,40),14)]),1);
  assert.ok(!domy.includes(nizky) && domy.includes(vyssi) && domy.includes(nastavba));
  assert.equal(vyssi.naTele,nastavba.naTele);
  assert.equal(cizi.naTele,undefined);
  assert.equal(plocha(nastavba.p),36,'nástavba nestojí ve zdi těla, nerozšiřuje se');
});

test('Rozšíření obrysu funguje pro oba směry a nic nepřevrátí', () => {
  const L=[[0,0],[20,0],[20,8],[8,8],[8,20],[0,20]];
  for(const p of [L,[...L].reverse()]) {
    const r=rozsir(p,.12);
    assert.ok(Math.abs(plocha(r)-plocha(L)-.12*80)<.2,String(plocha(r)-plocha(L)));
    for(let i=0;i<p.length;i++) assert.ok(Math.hypot(r[i][0]-p[i][0],r[i][1]-p[i][1])<.2);
  }
});

test('Díly převezmou účel i zdi těla', () => {
  const vez=dil(kvadr(12,12,-46,18),40), domy=[vez], obrys=dil(kvadr(105,50),20,{omitka:0xccbb99});
  doplnTela(domy,[obrys]);
  doplnUcel(domy,[{x:0,z:0,id:null,typ:'museum',hlavni:true}],[obrys]);
  ucelDilu(domy);
  const telo=domy.find(b=>b.telo);
  assert.equal(telo.typ,'museum');
  assert.ok(vez.rodicTyp==='museum' || vez.typ==='museum',String(vez.rodicTyp));
  const modely=domy.map(b=>modelDomu(b,{meta:{},step:8},profil,()=>0));
  sladTela(modely);
  const [v,t]=[modely.find(d=>d.naTele),modely.find(d=>d.telo)];
  assert.ok(v && t);
  assert.equal(v.omitka,t.omitka);
  assert.equal(v.styl,t.styl);
});
