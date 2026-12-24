import test from 'node:test';
import assert from './tvrzeni.mjs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { najdiKere, vzrustKeru, zahonyUDomu, STALEZELENY, OPADAVY } from '../assets/planeta/kere.js';
import { podStromy, strom } from '../assets/planeta/vegetace.js';
import { rozdelPatra } from '../assets/planeta/patro-lesa.js';
import { prekazky } from '../assets/planeta/prekazky.js';
import { DIL } from '../assets/planeta/prostor.js';

const TRAVA=0x5f7a45, ASFALT=0x86868a, STRECHA=0xa65f45, rovina=()=>10;
const klic=(a,b)=>a+','+b;
// Živý plot podél osy x, vedle dům, auto na silnici, vysoký strom a jediný bod šumu.
const plot=(x,z)=>Math.abs(z-20)<1.1 && x>-40 && x<40;
const dum=(x,z)=>x>50 && x<64 && z>-7 && z<7;
const auto=(x,z)=>Math.abs(x+60)<1.2 && Math.abs(z)<2.4;
const strom15=(x,z)=>Math.hypot(x,z+50);
function scena({profil,teren=rovina,...o}={}) {
  const vyska=(x,z)=>plot(x,z) ? 2 : dum(x,z) ? 3 : auto(x,z) ? 2 : strom15(x,z)<5 ? 15 : strom15(x,z)<6.2 ? 3 : Math.abs(x-30.5)<.5 && Math.abs(z+29.2)<.5 ? 1 : 0;
  const barva=(x,z)=>dum(x,z) ? STRECHA : Math.abs(x+60)<4 ? ASFALT : TRAVA;
  const meta={};
  const dily=najdiKere({origin:[14.5,50],nizkaZelen:vyska,orto:barva,meta,...o},{strecha:(x,z)=>dum(x,z)?18:-1e9,teren,klic,profil});
  const v=[];
  for(const [id,d] of dily || []) for(let i=0;i<d.length;i+=5) v.push({id,x:d[i],z:d[i+1],h:d[i+2],druh:d[i+3],odstin:d[i+4]});
  return {v,meta,dily};
}

test('Živý plot z mapy korun vyroste v celé délce a nikde jinde',()=>{
  const {v,meta}=scena();
  assert.equal(meta.kere,v.length);
  assert.ok(v.length>40 && v.length<110,'keřů '+v.length);
  for(const k of v) assert.ok(Math.abs(k.z-20)<1.7 && Math.abs(k.x)<41.7,'keř mimo plot '+k.x+' '+k.z);
  for(let x=-38;x<38;x+=4) assert.ok(v.some(k=>k.x>=x && k.x<x+4),'mezera v plotu u '+x);
  // Dvoumetrový plot nemá metrové ani třímetrové keře.
  assert.ok(v.every(k=>k.h>=1.4 && k.h<=2.3));
});

test('Díl dostane jen své keře a zná stálezelené i opadavé',()=>{
  const {v}=scena();
  for(const k of v) assert.equal(k.id,klic(Math.floor(Math.round(k.x*10)/10/DIL),Math.floor(k.z/DIL)).replace('-0','0'));
  assert.ok(v.some(k=>k.druh===STALEZELENY) && v.some(k=>k.druh===OPADAVY));
  assert.ok(v.every(k=>k.odstin>=0 && k.odstin<=1));
});

test('Bez zeleně na snímku keř nevznikne, snímek bez listí ale nic nezakáže',()=>{
  // Totéž auto na trávě by samo o sobě prošlo, na asfaltu ho zeleň vyloučí.
  assert.ok(!scena().v.some(k=>Math.abs(k.x+60)<4));
  const jaro=scena({orto:()=>0x8a7f70}).v;
  assert.ok(jaro.filter(k=>Math.abs(k.z-20)<1.7).length>40);
  const bezSnimku=scena({orto:null}).v;
  assert.ok(bezSnimku.filter(k=>Math.abs(k.z-20)<1.7).length>40);
  // V poušti listí neopadá: šedohnědé místo na snímku je zídka nebo písek, ne holý keř.
  assert.equal(scena({orto:()=>0x8a7f70,origin:[-3,16.8]}).v.length,0);
  assert.ok(scena({origin:[-3,16.8]}).v.length>40);
  // Ani bez snímku nesmí keř na střechu a na obvod vysoké koruny.
  for(const v of [jaro,bezSnimku]) assert.ok(!v.some(k=>dum(k.x,k.z) || strom15(k.x,k.z)<7));
});

test('Nad hranicí lesa, na stěně ani ve žlutém písku keř nevyroste',()=>{
  const suche={leden:12,cervenec:30,srazky:60}, vlhke={leden:-1,cervenec:19,srazky:530};
  const kolik=o=>scena(o).v.filter(k=>Math.abs(k.z-20)<1.7).length;
  assert.ok(kolik({profil:{hranice:500,podnebi:vlhke}})>40);
  assert.equal(kolik({profil:{hranice:5,podnebi:vlhke}}),0);
  // Výška hry se měří od místní hladiny.
  assert.equal(kolik({profil:{hranice:500,podnebi:vlhke},waterLevel:600}),0);
  assert.ok(kolik({teren:x=>50+.5*x,profil:{podnebi:vlhke}})>40);
  assert.equal(kolik({teren:x=>50+.9*x,profil:{podnebi:vlhke}}),0);
  // Písek i suchá tráva mají stejný poměr barev. V poušti se věří jen zeleni.
  const pisek=()=>0x9a9468;
  assert.ok(kolik({orto:pisek,profil:{podnebi:vlhke}})>40);
  // Zežloutlá půlka plotu zůstane i vedle zelené.
  const zloutne=scena({orto:x=>x<0 ? pisek() : TRAVA,profil:{podnebi:vlhke}}).v.filter(k=>Math.abs(k.z-20)<1.7);
  assert.ok(zloutne.filter(k=>k.x<-3).length>18 && zloutne.filter(k=>k.x>3).length>18);
  assert.equal(kolik({orto:pisek,origin:[-3,16.8],profil:{podnebi:suche}}),0);
  assert.ok(kolik({origin:[-3,16.8],profil:{podnebi:suche}})>40);
});

test('Velikost a počet keřů určuje podnebí',()=>{
  const tundra=vzrustKeru({pas:'tundra',podnebi:{leden:-30,cervenec:6,srazky:250}});
  const poust=vzrustKeru({pas:'sucho',podnebi:{leden:12,cervenec:34,srazky:20}});
  const polopoust=vzrustKeru({pas:'sucho',podnebi:{leden:8,cervenec:30,srazky:170}});
  assert.ok(tundra.vyska<.35 && tundra.podil===1);
  assert.ok(poust.vyska<.5 && poust.podil<.1);
  assert.ok(polopoust.vyska>poust.vyska && polopoust.podil>3*poust.podil && polopoust.podil<1);
  assert.deepEqual(vzrustKeru({pas:'mirne',podnebi:{leden:-1,cervenec:19,srazky:530}}),{vyska:1,podil:1});
  assert.deepEqual(vzrustKeru(),{vyska:1,podil:1});
  // V tundře se zmenší i keře z mapy korun, jinde ukazuje mapa skutečnou výšku.
  const nejvyssi=pas=>Math.max(...scena({profil:{pas,podnebi:{leden:-30,cervenec:6,srazky:400}}}).v.map(k=>k.h));
  assert.ok(nejvyssi('tundra')<.8 && nejvyssi('sever')>1.4);
});

test('Bez podrobné mapy korun se nic nehádá a moře zůstane prázdné',()=>{
  assert.equal(najdiKere({origin:[0,0]},{strecha:()=>-1e9,teren:rovina,klic}),undefined);
  const v=najdiKere({origin:[0,0],nizkaZelen:()=>2},{strecha:()=>-1e9,teren:()=>-3,klic});
  assert.equal(v.size,0);
});

const p=[[0,0],[20,0],[20,10],[0,10]];
const bytovka=(o={})=>({p,x0:0,x1:20,z0:0,z1:10,vyska:14,bytovy:true,vchody:[{i:0,s:10}],...o});
const zahony=(d,o={})=>{
  const s=zahonyUDomu([d],{teren:rovina,volno:()=>true,...o}), v=[];
  for(let i=0;i<s.length;i+=5) v.push({x:s[i],z:s[i+1],h:s[i+2],druh:s[i+3]});
  return v;
};

test('Záhony stojí venku u zdi a vchod zůstane volný',()=>{
  let celkem=0;
  for(let k=0;k<40;k++) {
    // Pokaždé jiný dům, obrys v obou směrech.
    const posun=k*30, q=p.map(([x,z])=>[x+posun,z]), d=bytovka({p:k%2 ? q.toReversed() : q,x0:posun,x1:posun+20,vchody:[{i:k%2 ? 2 : 0,s:10}]});
    for(const r of zahony(d)) {
      const x=r.x-posun, vne=Math.max(-x,x-20,-r.z,r.z-10);
      assert.ok(vne>.9 && vne<1.6,'odstup '+vne);
      assert.ok(!(r.z<0 && Math.abs(x-10)<1.8),'keř ve vchodu');
      assert.ok(r.h>.5 && r.h<1.8);
      celkem++;
    }
  }
  assert.ok(celkem>200 && celkem<1600,'keřů '+celkem);
});

test('Záhony nedostane hala, hradba, obchod ani místo se známou zelení',()=>{
  const pocet=o=>{ let n=0; for(let k=0;k<12;k++) n+=zahony(bytovka({p:p.map(([x,z])=>[x+k*30,z]),x0:k*30,x1:k*30+20,...o})).length; return n; };
  assert.ok(pocet({})>40);
  assert.equal(pocet({bytovy:false}),0);
  for(const o of [{zed:47},{clanek:true},{podchod:true},{prodejna:true},{vyska:2}]) assert.equal(pocet(o),0,JSON.stringify(o));
  assert.equal(zahony(bytovka(),{ker:()=>0}).length,0);
  assert.equal(zahony(bytovka(),{volno:()=>false}).length,0);
});

const oblast={stromy:['listnac','smrk'],dalsiStromy:{20:'ker',21:'ker',22:'ker'},pas:'mirne'};
test('Model keře stojí na zemi, je oblý a zdálky levný',()=>{
  for(const pas of ['mirne','tropy','sucho']) for(const typ of [20,21]) {
    const [dal,blizko]=[false,true].map(d=>strom(typ,d,{...oblast,pas}));
    for(const g of [dal,blizko]) {
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      assert.ok(min.y>-.08 && min.y<.05,'spodek '+min.y);
      assert.ok(max.y>1.1 && max.y<1.6,'vrchol '+max.y);
      const b=g.attributes.position;
      let uZeme=0;
      for(let i=0;i<b.count;i++) if(Math.hypot(b.getX(i),b.getZ(i))>.6 && b.getY(i)<.1) uZeme++;
      assert.ok(uZeme>=(g===blizko ? 10 : 5),'listí visí, u země jen '+uZeme);
      assert.ok(max.x>.8 && max.x<1.5 && max.z>.8 && max.z<1.5,'šířka '+max.x+' '+max.z);
      // Osvětlení má jít po celé kopuli, žádný trs nesmí mířit dovnitř.
      const n=g.attributes.normal;
      let ven=0;
      for(let i=0;i<n.count;i++) if(n.getX(i)*b.getX(i)+n.getZ(i)*b.getZ(i)>=-1e-6) ven++;
      assert.ok(ven/n.count>.85,'ven '+ven/n.count);
    }
    assert.ok(blizko.index.count/3<=60);
    assert.ok(dal.index.count<blizko.index.count*.45);
    // Stálezelený si v zimě nechá listí.
    assert.equal(blizko.attributes.opada.getX(0),typ===20 ? -2 : -1);
  }
});

// Poloměr obrysu shora v každém ze 24 směrů.
function obrys(g) {
  const p=g.attributes.position, r=new Float32Array(24);
  for(let i=0;i<p.count;i++) {
    const k=Math.floor((Math.atan2(p.getZ(i),p.getX(i))/(2*Math.PI)+1)*24)%24;
    r[k]=Math.max(r[k],Math.hypot(p.getX(i),p.getZ(i)));
  }
  return r;
}
test('Divoký keř je nepravidelný, okrasný oblý a bez záhonu není',()=>{
  for(const [pas,kod] of [['mirne',-1.5],['sever',-1.5],['more',-2.5],['savana',-2.5],['tropy',-2.5],['sucho',-2.5]]) {
    const g=strom(22,true,{...oblast,pas});
    assert.equal(g.attributes.opada.getX(0),kod,pas);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>-.1 && g.boundingBox.max.y<2);
    g.dispose();
  }
  const rozptyl=typ=>{const r=obrys(strom(typ,true,oblast));return Math.max(...r)/Math.min(...r);};
  assert.ok(rozptyl(22)>1.25*rozptyl(21),rozptyl(22)+' proti '+rozptyl(21));
  // Záhon s hlínou patří jen k okrasným, poznají se posunutou texturou.
  const data={oblast:{...oblast},size:5,step:8,heights:new Float32Array(25).fill(1)}, stiny=podStromy(data);
  const zahon=typ=>{const s=new T.Group();stiny.pridej(s,[0,1,0,1,0,typ,.5]);return Math.max(...s.children[0].geometry.attributes.uv.array)>4;};
  assert.deepEqual([20,21,22].map(zahon),[true,true,false]);
  stiny.zrus();
});

test('Keře mizí s nízkým patrem a nebrání chůzi',()=>{
  const les=[5,10,5,1,0,20,.5, 7,10,5,1,0,21,.5, 9,10,5,1,0,0,.5, 13,10,5,1,0,22,.5];
  const skupiny=[...rozdelPatra(les,undefined,true)];
  assert.deepEqual(skupiny.map(s=>[s.typ,s.male]),[[20,true],[21,true],[0,false],[22,true]]);
  const k=prekazky({oblast});
  k.pridej('a',les);
  assert.equal(k.naraz(5,5,10.5),false);
  assert.equal(k.naraz(7,5,10.5),false);
  assert.equal(k.naraz(9,5,10.5),true);
  assert.equal(k.naraz(13,5,10.5),false);
});
