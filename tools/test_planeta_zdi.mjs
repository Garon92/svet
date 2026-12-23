import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ctiZdi, pripojZdi } from '../assets/planeta/zdi-mapa.js';
import { uzemi } from '../assets/planeta/zdi-uzemi.js';
import { postavHradby, rozdelPas, pruhZdi, pas } from '../assets/planeta/hradby.js';
import { plocha } from '../assets/planeta/zastavba.js';
import { rozlis, zed } from '../assets/planeta/ucel.js';
import { meze, vBudove } from '../assets/planeta/prostor.js';

const slozka=new URL('../data/planeta/zdi/',import.meta.url);
const profil={region:'stred',stat:'CZE'}, rovina=()=>200;
const obdelnik=(x,z,u,v)=>[[x,z],[u,z],[u,v],[x,v]];
const cesta=(p,w=1.8,trida='path')=>({p,w,trida});
const data=(o={})=>({roads:[],tunely:[],hradbyMapy:[],meta:{},...o});
function nacti(lon,lat) {
  const v={pruchody:[],hradby:[]};
  uzemi.forEach(([a,b,c,d],i)=>{
    if(a/100>lon+.018 || c/100<lon-.018 || b/100>lat+.012 || d/100<lat-.012) return;
    const f=fs.readFileSync(new URL(i+'.bin',slozka)), q=ctiZdi(f.buffer.slice(f.byteOffset,f.byteOffset+f.length),[lon,lat]);
    v.pruchody.push(...q.pruchody); v.hradby.push(...q.hradby);
  });
  return v;
}

test('Každé území má svůj soubor a žádný není větší, než hra přijme',()=>{
  const soubory=fs.readdirSync(slozka).filter(f=>f.endsWith('.bin'));
  assert.equal(soubory.length,uzemi.length);
  for(const [i,[a,b,c,d]] of uzemi.entries()) {
    assert.ok(a<=c && b<=d && a>=-18000 && c<=18000 && b>=-9000 && d<=9000,'území '+i);
    const {size}=fs.statSync(new URL(i+'.bin',slozka));
    assert.ok(size>12 && size<90000,i+'.bin má '+size+' B');
  }
});

test('Známé hradby a průchody jsou v datech na svém místě',()=>{
  const petrin=nacti(14.4014,50.0807), praha=nacti(14.4212,50.0865), avila=nacti(-4.7035,40.657), pulka=nacti(-30,30);
  assert.ok(petrin.hradby.length>20 && petrin.hradby.some(h=>h.plocha && h.vyska));
  assert.ok(praha.pruchody.filter(p=>!p.zakaz).length>200);
  assert.ok(praha.pruchody.every(p=>p.primo && p.p.length>1 && p.w>=1 && p.w<=8 && ['path','service'].includes(p.trida)));
  assert.ok(avila.hradby.some(h=>h.vyska===12));
  assert.deepEqual(pulka,{pruchody:[],hradby:[]});
  assert.equal(ctiZdi(new ArrayBuffer(4),[0,0]),undefined);
});

test('Průchody z mapy světa nahradí tytéž z dobrovolnického serveru a hradba není plot',()=>{
  const d={tunely:[{primo:true,p:[]},{vt:true,p:[]}],ploty:[{druh:'city_wall'},{druh:'hedge'}],meta:{}};
  pripojZdi(d,{pruchody:[{primo:true,nova:true,p:[[0,0],[5,0]]}],hradby:[{p:[[0,0],[9,0]]}]});
  assert.equal(d.tunely.filter(t=>t.primo).length,1);
  assert.ok(d.tunely[0].nova && d.tunely.some(t=>t.vt));
  assert.deepEqual(d.ploty.map(p=>p.druh),['hedge']);
  assert.equal(d.hradbyMapy.length,1);
  const bez={tunely:[{primo:true,p:[]}],meta:{}};
  pripojZdi(bez,undefined);
  assert.equal(bez.tunely.length,1);
});

test('Dlouhá zeď ve svahu kopíruje terén a nikde nevyroste do desítek metrů',()=>{
  const svah=(x,z)=>320-.32*x+3*Math.sin(z/25), p=pruhZdi([[0,0],[70,9],[140,-4],[250,30]],1.9);
  // Letecké měření dá zdi výšku stromů kolem ní.
  const d=data(), v=postavHradby([{id:7,p,h:36}],d,profil,svah);
  assert.ok(v.length>40 && v.every(b=>b.zidka && !b.spodek));
  for(const b of v) {
    const t=b.p.map(q=>svah(...q)), spad=Math.max(...t)-Math.min(...t);
    assert.ok(spad<2.6,'kus klesá o '+spad.toFixed(1)+' m');
    // Skutečná Hladová zeď má čtyři až šest metrů.
    assert.ok(b.hradVyska<=5.1 && b.hradVyska>3.5,'výška '+b.hradVyska);
  }
  assert.ok(Math.abs(v.reduce((s,b)=>s+plocha(b.p),0)-plocha(p))<.5);
  assert.equal(d.meta.hradby.domy,1);
});

test('Uzavřená hradba kolem hradu se rozdělí celá a dvůr zůstane volný',()=>{
  const kruh=(a,b)=>Array.from({length:24},(_,i)=>[a*Math.cos(i/12*Math.PI),b*Math.sin(i/12*Math.PI)]);
  const b={id:1,p:kruh(60,40),diry:[kruh(57.8,37.8)],h:5}, m2=plocha(b.p)-plocha(b.diry[0]);
  const v=postavHradby([b],data(),profil,(x)=>250+.1*x);
  assert.ok(v.length>8);
  assert.ok(Math.abs(v.reduce((s,q)=>s+plocha(q.p),0)-m2)<1);
  assert.ok(!v.some(q=>vBudove(q,0,0) || vBudove(q,40,0)));
  for(let i=0;i<48;i++) {
    const a=i/24*Math.PI+.03, x=58.6*Math.cos(a), z=38.6*Math.sin(a);
    assert.ok(v.some(q=>vBudove(q,x,z)),'mezera u '+x.toFixed(0)+', '+z.toFixed(0));
  }
});

test('Řada úzkých trubkových domů zůstane domy, stejně úzká volná zeď ne',()=>{
  const domy=Array.from({length:7},(_,i)=>({id:i,p:obdelnik(i*2.4,0,i*2.4+2.4,34),h:11}));
  assert.equal(postavHradby(domy,data(),{region:'monzun',stat:'VNM'},rovina),domy);
  const sama=postavHradby([{id:9,p:obdelnik(40,0,42.4,60),h:11}],data(),profil,rovina);
  assert.ok(sama.length>1 && sama.every(b=>b.zidka));
  // Známý účel nebo patra mají přednost před tvarem.
  for(const o of [{typ:'apartments'},{levels:3},{obchody:[1]}])
    assert.ok(!postavHradby([{id:9,p:obdelnik(40,0,42.4,60),h:11,...o}],data(),profil,rovina)[0].zidka);
});

test('Cesta napříč vysokou zdí má bránu, nízká zeď mezeru a stezka na ochozu nic',()=>{
  const cara={p:[[-60,0],[60,0]],diry:[],historicka:true,vyska:12};
  const skrz=cesta([[0,-40],[0,40]]), silnice=cesta([[30,-40],[30,40]],11,'minor'), ochoz=cesta([[-55,.3],[55,-.3]]), kPate=cesta([[-30,-40],[-30,-1]]);
  const v=postavHradby([],data({hradbyMapy:[cara],roads:[skrz,silnice,ochoz,kPate]}),profil,rovina);
  const nad=(x,z=0)=>v.filter(b=>vBudove(b,x,z));
  assert.equal(nad(0).length,1);
  assert.ok(nad(0)[0].spodek>=2.6 && nad(0)[0].spodek<4,'brána '+nad(0)[0].spodek);
  assert.equal(nad(30).length,0,'široká silnice potřebuje mezeru');
  for(const x of [-50,-30,-12,15,50]) assert.ok(nad(x).length===1 && !nad(x)[0].spodek,'plná zeď u '+x);
  const nizka=postavHradby([],data({hradbyMapy:[{...cara,historicka:false,vyska:2}],roads:[skrz]}),profil,rovina);
  assert.ok(!nizka.some(b=>vBudove(b,0,0)) && nizka.some(b=>vBudove(b,20,0)));
});

test('Hradba zakreslená jako dům i jako čára se nepostaví dvakrát',()=>{
  const dum={id:3,p:pruhZdi([[-50,0],[50,0]],2.4),h:14};
  const v=postavHradby([dum],data({hradbyMapy:[{p:[[-50,.2],[50,.2]],diry:[],historicka:true,vyska:8}]}),profil,rovina);
  assert.ok(Math.abs(v.reduce((s,b)=>s+plocha(b.p),0)-240)<1);
  assert.ok(v.every(b=>b.cimburi && b.hradVyska>5 && b.hradVyska<=8.01));
});

test('Zřícenina je nižší, nepravidelná a bez zubů, dům v trase hradby zůstane',()=>{
  const cara={p:[[-80,0],[80,0]],diry:[],historicka:true,zricenina:true}, vez={id:'věž',p:obdelnik(-5,-5,5,5),h:15};
  const v=postavHradby([vez],data({hradbyMapy:[cara]}),profil,rovina), kusy=v.filter(b=>b.zidka);
  assert.ok(v.includes(vez) && !kusy.some(b=>vBudove(b,0,0)));
  assert.ok(new Set(kusy.map(b=>b.h.toFixed(2))).size>2 && kusy.every(b=>b.h<4.8 && !b.cimburi));
});

test('Kusy hradby nemají okna a dostanou zdivo podle kraje',()=>{
  const cara={p:[[0,0],[40,0]],diry:[],historicka:true};
  const cechy=postavHradby([],data({hradbyMapy:[cara]}),profil,rovina)[0], maroko=postavHradby([],data({hradbyMapy:[cara]}),{region:'suche',stat:'MAR'},rovina)[0];
  assert.equal(cechy.zidka,zed.kamen);
  assert.equal(maroko.zidka,zed.omitka);
  assert.equal(rozlis(cechy,profil,null,60,7,0,{}).povrch,zed.kamen);
  const {w,L}=pas({p:pruhZdi([[0,0],[40,0]],2)});
  assert.ok(Math.abs(w-2)<.01 && Math.abs(L-40)<.01);
  assert.equal(rozdelPas(obdelnik(0,0,40,2),2,rovina,{limit:3}).length<=3,true);
  assert.ok(meze(cechy.p).x1>0);
});
