// Syntetické půdorysy. Bez přístupu k síti, bez závislosti na verzi dat.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color} from '../assets/vendor/three-187/three.core.js';
import {doplnUcel} from '../assets/planeta/ucel-map.js';
import {zed} from '../assets/planeta/ucel.js';
import {oddelZvonice,zmerZvonici} from '../assets/planeta/zvonice.js';
import {sjednotRady} from '../assets/planeta/rady-domu.js';
import {modelDomu,okoliDomu,plocha} from '../assets/planeta/zastavba.js';
import {postavDomy} from '../assets/planeta/domy.js';
import {osazeni,typ} from '../assets/planeta/ctvrt.js';
import {indexBudov,vBudove} from '../assets/planeta/prostor.js';
import {sitStrechy} from '../assets/planeta/strechy.js';

const profil={region:'stred',stat:'CZE',valba:.78,fasady:[0xeee7d7,0xba8178],strechy:[0x88392b]};
const obdelnik=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
const kruh=(x,z,r)=>Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)]);
const rovina=()=>4;
const skoro=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' ≠ '+b);
const rotace=(p,t)=>p.map(([x,z])=>[x*Math.cos(t)-z*Math.sin(t),x*Math.sin(t)+z*Math.cos(t)]);
function model(s,meta={},teren=rovina) {
  const okoli=okoliDomu(s);
  return s.map(b=>modelDomu(b,{origin:[15,50],step:8,meta},profil,teren,okoli));
}
function sit(domy,detail,ulice=[]) {
  const body=[];
  postavDomy(domy,ulice,profil,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
    body.push({x,y,z,u,v});
  },k=>new Color(k),rovina,{strecha:indexBudov(domy),typ:()=>102,uCesty:(x,z,r)=>Math.abs(z+5)<r+2});
  assert(body.length>0 && body.length%3===0);
  return body;
}

test('Skrytá obálka se shodným ID přenese účel i na dvě západní věže mimo východní loď',()=>{
  const obrys={id:'91/1',p:obdelnik(-48,-24,96,48)};
  const s=[
    {id:'2/1',p:obdelnik(1,-12,44,24),h:54},
    {id:'2/2',p:obdelnik(-34,-12,35,24),h:54},
    ...[-12,12].flatMap((z,i)=>[
      {id:'3/'+i,p:kruh(-40,z,5),h:60},
      {id:'4/'+i,p:kruh(-40,z,3.8),h:65},
      {id:'5/'+i,p:kruh(-40,z,2.7),h:85},
    ]),
    {id:'2/3',p:obdelnik(45,28,21,11),h:20,typ:'apartments'},
  ];
  const poi={x:22,z:3,id:91,kostel:true,typ:'church'};
  doplnUcel(s,[poi,poi],[{...obrys,p:obdelnik(-300,10,50,12)},obrys]);
  assert(s.slice(0,-1).every(b=>b.rodicTyp==='church' && b.rodic==='omt/91/1'));
  const d=model(s);
  assert(!d.at(-1).zed && !s.at(-1).rodic);
  assert.equal(d.filter(v=>v.modelStrechy==='jehlan').length,2);
  for(const detail of [true,false]) {
    assert(sit(d.slice(0,-1),detail).every(b=>b.u<0));
  }
});

test('Výšková návaznost na polygonální mezikruží dovolí členěnou báň, závazná výška zůstane',()=>{
  const s=[
    {id:'2/a',p:obdelnik(-32,-13,64,26),h:48},
    {id:'3/a',p:kruh(0,0,7),h:61},
    {id:'4/a',p:kruh(0,0,6),spodek:61,h:64},
    {id:'5/a',p:kruh(0,0,4.7),h:98},
    {id:'6/a',p:kruh(18,0,2.1),spodek:49,h:78},
  ];
  doplnUcel(s,[{id:2,x:12,z:0,kostel:true,typ:'church'}],[]);
  const d=model(s), vez=d[3];
  assert(vez.lucerna && vez.modelStrechy==='onion');
  assert.equal(d[4].modelStrechy,'jehlan');
  const h=indexBudov(d);
  skoro(h(0,0),102);
  for(const t of sitStrechy(vez)) {
    const [x,z,v]=[0,1,2].map(i=>t.reduce((a,p)=>a+p[i]/3,0));
    assert(h(x,z)>=vez.y+v-1e-6);
  }
  assert(sit(d,true).some(b=>b.u< -32000));
});

const kostel=()=>({id:'c',typ:'church',h:5,p:[[-12,-5],[12,-5],[12,5],[-12,5],
  [-12,2.5],[-16,2.5],[-16,-2.5],[-12,-2.5]]});
const vyskopis={krok:1.75,nadZemi:(x,z)=>x< -12 ? 24-Math.abs(z) : 14-Math.abs(z)};

test('Věž potvrzená modelem povrchu rozdělí jedinou budovu bez ztráty nebo překryvu zastavěné plochy',()=>{
  for(const obracene of [true,false]) {
    const b=kostel();
    if(obracene) b.p.reverse();
    const puvod={...b}, s=[b],meta={dmpDomy:9};
    zmerZvonici(b,vyskopis);
    oddelZvonice(s,profil,meta);
    assert.equal(s.length,2);
    assert.equal(meta.zvonice,1);
    assert.equal(meta.dmpDomy,11);
    skoro(plocha(puvod.p),plocha(s[0].p)+plocha(s[1].p));
    const d=model(s);
    assert(d.every(q=>q.zdroj==='dmp'));
    assert.equal(d[1].zed,zed.zvonice);
    assert(d[1].vyska+d[1].hreben>21 && d[0].vyska+d[0].hreben<15);
    const h=indexBudov(d);
    for(let x=-18.25;x<15;x+=.5) for(let z=-6.25;z<6;z+=.5) {
      assert.equal(Number.isFinite(h(x,z)),vBudove(puvod,x,z));
    }
    for (const detail of [false,true]) assert(sit(d,detail).every(q=>q.u<0));
  }
});

test('Bez výškopisu je oddělená věž odhad, účel a otočení obrysu mají přednost před polohou',()=>{
  for (const uhel of [0,.83,Math.PI,4.8]) {
    const b=kostel(); b.p=rotace(b.p,uhel);
    const s=[b];
    oddelZvonice(s,profil,{});
    assert.equal(s.length,2);
    assert(model(s).every(q=>q.zdroj==='odhad'));
  }
  for(const udaje of [{typ:'house'},{mereni:true},{h:12},{spodek:1},{diry:[obdelnik(2,-2,2,2)]},{tvar:'flat'}]) {
    const s=[{...kostel(),...udaje}];
    oddelZvonice(s,profil,{});
    assert.equal(s.length,1);
  }
});

test('Předsíň bez významného převýšení ani další díl mapované stavby se nestanou věží',()=>{
  const s=[kostel()];
  zmerZvonici(s[0],{krok:1.75,nadZemi:(x,z)=>x< -15.75 && z< -2 ? 72 : 14});
  oddelZvonice(s,profil,{});
  assert.equal(s.length,1);
  const casti=[{...kostel(),rodic:'a'},{p:obdelnik(-16,-2.5,4,5),h:24,rodic:'a'}];
  oddelZvonice(casti,profil,{});
  assert.equal(casti.length,2);
});

function panel(i,b={}) {
  return {id:'byt/'+i,typ:'apartments',p:obdelnik(i*17,0,17,14),h:23.8+.17*i,levels:8,dmp:true,tvar:'flat',...b};
}

test('Sekce mají stejnou střechu, společnou úroveň parapetů a stále tři samostatné vchody',()=>{
  const s=[panel(0),panel(1),panel(2)], d=model(s),meta={};
  const styl=d.map(v=>v.styl);
  sjednotRady(d,s,meta);
  assert.deepEqual(meta,{rady:1,sekce:3});
  assert.deepEqual(d.map(v=>v.spoje.length),[1,2,1]);
  assert(d.every(q=>q.arch===typ.bytovy && !q.prodejna && q.styl===d[0].styl && q.y===d[0].y));
  assert.deepEqual(d.map(q=>q.stylSekce),styl);
  assert(d.every(q=>osazeni(q).krok===osazeni(d[0]).krok));
  const stena=[{x:-5,z:-5,dx:65,dz:0,len:65,w:4}];
  const body=sit(d,true,stena);
  for(let i=0;i<3;i++) assert(body.some(v=>v.x>17*i && v.x<17*(i+1) && v.z<0 && Math.abs(v.u+22)<.29));
  for (const detail of [false,true]) {
    const sitDomu=sit(d,detail,stena);
    for (const x of [17,34]) {
      const u=sitDomu.filter(v=>v.x===x && v.z===0 && v.y===d[0].y && v.u< -1000);
      assert(u.length>=2);
      assert(u.every(v=>v.u===u[0].u && v.v===u[0].v));
    }
  }
});

test('Šikmá řada funguje i v obráceném pořadí při zachování doložených barev, podlaží a odskoků',()=>{
  const s=[panel(0,{mereni:true,dmp:false}),panel(1,{h:24.11,dmp:false,mereni:true,omitka:0xbbaacc}),
    panel(2,{h:27,levels:9,dmp:false,mereni:true})];
  for(const b of s) b.p=rotace(b.p,.8);
  s[2].p.reverse();
  const d=model(s), vysky=d.map(b=>b.y);
  sjednotRady(d,s,{});
  assert(d.every(q=>q.rada?.delka===3));
  assert.deepEqual(d.map(b=>b.y),vysky);
  assert.equal(d[1].omitka,0xbbaacc);
  assert.equal(d[2].patra,9);
  assert(!d.some(b=>b.spoje));
  assert(sit(d,false).length>0);
});

test('Mezera, průchod, cizí funkce, samostatné střechy nebo nízké řadovky se nepřemosťují',()=>{
  for(const zmena of [{typ:'office'},{typ:'terrace'},{spodek:5},{tvar:'gabled'},
      {p:obdelnik(17.2,0,16.6,14)},{p:obdelnik(17.004,0,16.992,14)},
      {h:11,levels:3},{p:obdelnik(0,0,17,14)}]) {
    const s=[panel(0),panel(1,zmena),panel(2)],d=model(s);
    sjednotRady(d,s,{});
    assert(!d.some(b=>b.rada||b.spoje));
  }
});
