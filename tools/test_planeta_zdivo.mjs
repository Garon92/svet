// Nezávislé na dostupnosti dlaždic. Půdorysy i záběry jsou syntetické.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { doplnUcel, bodyStaveb, vyznam } from '../assets/planeta/ucel-map.js';
import { zed } from '../assets/planeta/ucel.js';
import { bezOtvoru } from '../assets/planeta/zdivo.js';
import { typ, upravPruceli, osazeni } from '../assets/planeta/ctvrt.js';
import { postavDomy, stavebniBarva } from '../assets/planeta/domy.js';
import { atributyBudovy, modelDomu, okoliDomu, plocha } from '../assets/planeta/zastavba.js';
import { sitStrechy, vyskaStrechy, hrebenDomu } from '../assets/planeta/strechy.js';
import { povrch, indexBudov } from '../assets/planeta/prostor.js';
import { rozbor, spojRozvrhy } from '../assets/planeta/okenni-rytmus.js';
import { fasada } from '../assets/planeta/fasada.js';
import { druhStrechy, glazura } from '../assets/planeta/krytina.js';

const praha={stat:'CZE',region:'stred',valba:.64,fasady:[0xd8d0bb],strechy:[0x953629]};
const asie={...praha,stat:'CHN',region:'zapad'};
const rovina=()=>11;
const data={step:8,origin:[14,50],meta:{}};
const obrys=(x=0,z=0,w=14,h=10)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
const oval=(x,z,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
const model=(b,okolni,profil=praha,teren=rovina)=>modelDomu({p:obrys(),id:'k',h:12,...b},data,profil,teren,okolni);
const skoro=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' ≠ '+y);
function vykresli(d, detail, dalsi=[], teren=rovina) {
  const b=[];
  const okoli={strecha:indexBudov([d,...dalsi]),uCesty:()=>false,typ:()=>102};
  postavDomy([d],[{x:-3,z:-5,dx:25,dz:0,len:25,w:5}],praha,detail,(x,y,z,c,u=-1,v=0,jas=1)=>{
    assert([x,y,z,c.r,c.g,c.b,u,v,jas].every(Number.isFinite));
    b.push({x,y,z,u,v});
  },k=>new Color(k),teren,okoli);
  assert.equal(b.length%3,0);
  return b;
}
const bezBytu=body=>assert(!body.some(q=>q.u>=0),'Na konstrukci se dostal materiál pokojů');
const druh=(u,k)=>Math.abs(u+k)<.49;
const stena=(body,osa,t)=>body.filter((p,i)=>{
  const j=i-i%3;
  return [body[j],body[j+1],body[j+2]].every(p=>Math.abs(p[osa]-t)<1e-7);
});

test('Svatostánek z OMT spojí loď, hranol, podstavec a špičku i bez rodičovské vrstvy',()=>{
  const soubor=[
    {id:'1/a',p:obrys(-9,-12,56,24),h:20},
    {id:'2/a',p:obrys(-8,-5,52,10),h:48},
    {id:'3/a',p:obrys(-8,-11,10,10),h:55},
    {id:'4/a',p:obrys(-8,-11,10,10),h:58,spodek:55},
    {id:'5/a',p:oval(-3,-6,3.8,8),h:80},
    {id:'6/a',p:obrys(-8,-11,1,1),h:67,spodek:53},
    {id:'1/b',p:obrys(-25,17,14,9),h:10},
  ];
  const bod={id:27,x:22,z:0,typ:'church',kostel:true};
  doplnUcel(soubor,[bod],[]);
  const okoli=okoliDomu(soubor);
  const domy=soubor.map(b=>model(b,okoli));
  assert.equal(domy[1].zed,zed.lod);
  assert.equal(domy[2].zed,zed.zvonice);
  assert.equal(domy[4].modelStrechy,'jehlan');
  skoro(domy[4].hreben,22);
  assert.equal(domy[5].clanek,true);
  assert(!domy[4].fialy);
  assert(!soubor[6].rodic && !domy[6].zed);
  for (const detail of [true,false]) {
    for(const d of domy.slice(0,6)) bezBytu(vykresli(d,detail));
    const b=vykresli(domy[2],detail).filter(q=>druh(q.u,zed.zvonice));
    assert.equal(b.length,24);
    assert(b.every(q=>Math.floor(q.v/8)===1),'Jediný pár zvonových otvorů na stěně');
  }
});

test('Děděný účel Overture zachová dvorům a zvýšeným článkům stejný typ jako čelům',()=>{
  for (const b of [
    {rodicTyp:'church',p:obrys(0,0,31,20),diry:[obrys(7,6,9,8)],h:26},
    {rodicSubtype:'religious',p:obrys(0,0,9,10),h:54},
    {typ:'monument',h:22,levels:4},{typ:'silo',h:29},{typ:'parking',h:17},
    {typ:'warehouse',h:11},{typ:'service',p:obrys(0,0,.8,17),h:17},
    {p:[[-.2,0],[.2,0],[6.2,6],[5.8,6]],h:15},{spodek:20,h:22.3},
  ]) {
    const d=model({overture:true,pruceli:{roztec:2.4,hrana:0,presne:true},...b});
    assert(d.zed && !d.pruceli && !d.prodejna);
    for(const detail of [false,true]) bezBytu(vykresli(d,detail));
  }
  assert(!model({typ:'apartments',h:54,levels:17}).zed);
});

test('Přiřazení POI vyžaduje polohu na obrysu a ověřuje druh bodu',()=>{
  assert.equal(vyznam({class:'place_of_worship',subclass:'muslim'}),'mosque');
  assert.equal(vyznam({class:'place_of_worship',subclass:'christian'}),'church');
  assert.equal(vyznam({class:'restaurant'}),undefined);
  const dukazy=[];
  const vrstva={length:3,extent:4096,feature:i=>({type:1,id:725,
    properties:{class:'attraction',indoor:i===1},loadGeometry:()=>[[{x:10*i+1,y:3}]]})};
  bodyStaveb(vrstva,p=>[p.x,p.y],[0,0,20,20],dukazy);
  assert.equal(dukazy.length,1);
  const budovy=[{id:'725/a',p:obrys(0,0,7,7)},{id:'725/b',p:obrys(8,0,7,7)},
    {id:'899/a',p:obrys(0,0,14,14)}];
  doplnUcel(budovy,dukazy,[]);
  assert.equal(budovy[0].typ,'attraction');
  assert(!budovy[1].typ && !budovy[2].typ);
});

test('Kruhová asijská stavba funguje s Esri, s třídou Overture i jen s POI a obrysem',()=>{
  const p=oval(0,0,14,19);
  for(const b of [
    {typ:'attraction'}, {typ:'attraction',tvar:'pyramidal',osmBudova:true},
    {subtype:'entertainment',tvar:'pyramidal',overture:true},
  ]) {
    const d=model({...b,p,h:38},null,asie);
    assert.equal(d.zed,zed.pavilon);
    assert.equal(d.modelStrechy,'pagoda');
    assert.equal(druhStrechy(d,asie),glazura);
    skoro(d.y+d.hreben,49);
    for (const detail of [false,true]) bezBytu(vykresli(d,detail));
    const strecha=indexBudov([d]);
    skoro(strecha((d.x0+d.x1)/2,(d.z0+d.z1)/2),49);
    // Vespod může ve stejné vodorovné poloze ležet další prstenec.
    for(const t of sitStrechy(d)) {
      const [x,z,h]=[0,1,2].map(i=>t.reduce((s,p)=>s+p[i]/3,0));
      assert(vyskaStrechy(d,x,z)>=h-1e-7);
      assert(strecha(x,z)>=d.y+h-1e-7);
    }
    assert(sitStrechy(d).length<1200);
  }
  assert(!model({p,h:38,typ:'office',levels:10},null,asie).zed);
  assert.notEqual(model({p,h:38,typ:'attraction'}).modelStrechy,'pagoda');
});

test('Skrytá obálka váže samostatný plášť, pult a vyšší střechu k jedné výšce',()=>{
  const skupina=[
    {id:'t',p:obrys(0,0,29,12),h:9,omitka:0xb22222},
    {id:'s',p:obrys(0,-1.2,29,4),h:11,spodek:9},
    {id:'r',p:obrys(1,2,27,8),h:17,spodek:11,omitka:0xc07e32},
  ];
  doplnUcel(skupina,[],[{id:'celek',p:obrys(-2,-2,32,19)}]);
  const okoli=okoliDomu(skupina);
  const [a,b,c]=skupina.map(q=>model(q,okoli,asie,(x,z)=>3+.04*x+.07*z));
  assert.equal(a.zed,zed.pavilon);
  assert.equal(b.modelStrechy,'pult');
  skoro(a.y,b.min);
  skoro(b.y+b.hreben,c.min);
  skoro(c.min,c.y);
  for(const d of [a,b,c]) bezBytu(vykresli(d,true));
});

test('Spodní a horní hrana samotného přesahu přesně splývají i na zlomkové výšce terénu',()=>{
  for (const zem of [6.503183358179117,14.9627,1821.1437839,-5.752867007]) {
    for (const spodek of [2.4,6,9,15.8]) {
      const d=model({h:spodek+2,spodek,tvar:'skillion',vyskaStrechy:2},null,asie,()=>zem);
      assert.equal(d.min,zem+spodek);
      assert(d.y>=d.min);
      skoro(d.y,d.min);
      skoro(d.vyska,0);
    }
  }
});

test('Nepravidelné sedlo i pult zachovají plochu a výšku ze všech trojúhelníků',()=>{
  const p=[[0,0],[40,0],[43,2],[44,6],[41,11],[0,11]];
  for(const obrys of [p,[...p].reverse()]) for(const tvar of ['gabled','skillion']) {
    const d=model({p:obrys,h:24,tvar,vyskaStrechy:10,typ:'church',smerStrechy:180});
    assert(d.svah);
    const strecha=indexBudov([d]);
    let obsah=0;
    for(const t of sitStrechy(d)) {
      const [x,z,h]=[0,1,2].map(i=>t.reduce((s,p)=>s+p[i]/3,0));
      skoro(strecha(x,z),d.y+h);
      obsah+=plocha(t);
    }
    skoro(obsah,plocha(obrys));
    const s=stena(vykresli(d,false),'x',0);
    assert(s.some(b=>druh(b.u,48) && b.y>d.y+4));
  }
  // Samostatnému domu složí střechu krov, části většího celku zůstává jednoduché sedlo.
  for(const orientaceStrechy of ['across','along']) {
    const [x,z,,u,v]=hrebenDomu(model({tvar:'gabled',orientaceStrechy,vyskaStrechy:2,p:obrys(0,0,14,9)}));
    assert.equal(Math.abs(x-u)>Math.abs(z-v),orientaceStrechy==='along');
  }
  const f=indexBudov([model({tvar:'skillion',smerStrechy:0,h:10,vyskaStrechy:4})]);
  assert(f(5,.1)<f(5,9.9));
});

test('Tvar terénu pod dlouhou zdí se odečte i v nejnižší hraně mřížky',()=>{
  const heights=new Float32Array(81).fill(25);
  heights[4*9+4]=8;
  const teren=povrch({step:8,size:9,heights});
  const b=model({p:obrys(-22,0,47,10),h:9,tvar:'flat'},null,praha,teren);
  assert(b.min<8);
  const body=stena(vykresli(b,false,[],teren),'z',0);
  assert(body.some(v=>v.y<8));
  skoro(b.y,34);
});

test('Sousední štít je slepý a výlohy jsou jen do ulice',()=>{
  const d=model({typ:'retail',h:13,tvar:'flat'}), soused=model({p:obrys(14,0,15,12),h:7});
  for(const detail of [true,false]) {
    const body=vykresli(d,detail,[soused]);
    const bok=stena(body,'x',14);
    bezBytu(bok);
    assert(bok.some(q=>druh(q.u,bezOtvoru(d))));
    assert(stena(body,'z',0).some(q=>q.u>=0 && Math.floor(q.u/512)%2));
    assert(!stena(body,'z',10).some(q=>q.u>=0 && Math.floor(q.u/512)%2));
  }
});

test('Slepé boky má jen dům s jasným průčelím. Členitá budova ani zámek bez oken nezůstanou',()=>{
  // Jediná dlouhá stěna, vzadu samé třímetrové výstupky (tak je v mapě zámek Orlík).
  const zubaty=[[0,0],[30,0]];
  for(let x=30;x>0;x-=6) zubaty.push([x,12],[x-3,12],[x-3,15],[x-6,15]);
  zubaty.push([0,12]);
  const dum=(p,navic)=>({...model({p,h:13,tvar:'flat'}),arch:typ.mestsky,styl:.1,...navic});
  const okna=(d,osa,t,detail)=>stena(vykresli(d,detail),osa,t).some(q=>q.u>=0 && q.u<32768);
  for(const detail of [false,true]) {
    const prosty=dum(obrys(0,0,30,12));
    assert(okna(prosty,'z',0,detail) && okna(prosty,'z',12,detail));
    assert(!okna(prosty,'x',30,detail),'Štít prostého domu zůstává slepý');
    assert(okna(dum(obrys(0,0,30,12),{hrad:'zamek'}),'x',30,detail),'Zámek má okna i na boku');
    assert(okna(dum(obrys(0,0,30,12),{arch:typ.palac}),'x',30,detail),'Palác má okna i na boku');
    const d=dum(zubaty);
    for(const [osa,t] of [['z',0],['z',12],['z',15],['x',30],['x',0]])
      assert(okna(d,osa,t,detail),`Stěna ${osa}=${t} členité budovy je bez oken`);
  }
  // Na úskok užší než dva metry se okno nevejde.
  const uzky=[[0,0],[30,0],[30,12],[16,12],[16,13.9],[14.1,13.9],[14.1,12],[0,12]];
  assert(!okna(dum(uzky,{hrad:'zamek'}),'z',13.9,true));
});

test('Stejný index stěny ve dvoře nesmí převzít plnou uliční zeď',()=>{
  const d=model({p:obrys(0,0,32,28),diry:[obrys(6,7,18,14)],typ:'apartments',
    pruceli:{plne:[0]},h:14,levels:4,tvar:'flat'});
  for(const detail of [false,true]) {
    const body=vykresli(d,detail);
    const zed=stena(body,'z',0), dvur=stena(body,'z',7);
    bezBytu(zed);
    assert(zed.length>=6);
    assert(dvur.some(v=>v.u>=0 && v.u<32768));
  }
});

test('Ve svahu se skryje jen část přízemí, ostatní okna mají společnou výšku',()=>{
  const teren=x=>10+.27*x;
  const d=model({typ:'apartments',h:12,levels:4,tvar:'flat'},null,praha,teren);
  for(const detail of [false,true]) {
    const bok=stena(vykresli(d,detail,[],teren),'z',10);
    const odkryte=bok.filter(v=>v.u>=0 && v.u<32768), vZemi=bok.filter(v=>v.u>=32768);
    assert(odkryte.length && vZemi.length);
    assert(Math.max(...odkryte.map(v=>v.x))<=Math.min(...vZemi.map(v=>v.x))+.001);
    for (const v of [...odkryte,...vZemi]) {
      skoro((d.y-v.y)/osazeni(d).krok,osazeni(d).patra+osazeni(d).posun-v.v);
    }
  }
});

test('Odůvodněné plné stěny vyžadují dvojici nezávislých pohledů a neshodu nepřenesou',()=>{
  const b={p:obrys(-7,-16,14,6),h:9,tvar:'flat'};
  const obraz=x=>{
    const sirka=512,vyska=320;
    const detail=new Uint8ClampedArray(sirka*vyska*4);
    for(let i=0;i<detail.length;i+=4) detail.set([177+((i/4)%24),170,161,255],i);
    return {x,z:0,smer:0,zaber:Math.PI/2,sirka,vyska,pomer:vyska/sirka,odchylka:2,detail};
  };
  const mer=(k,od=0)=>rozbor(k,b,{hrana:0,od,doM:14});
  const a=mer(obraz(-3)), c=mer(obraz(3));
  assert(a?.plna && c?.plna);
  assert(!spojRozvrhy([a]) && !spojRozvrhy([a,a]));
  assert(!mer(obraz(0),4) && !mer({...obraz(0),odchylka:9}));
  const vysledek=spojRozvrhy([a,c]);
  assert.deepEqual(vysledek.plne,[0]);
  const d=model({...b,pruceli:vysledek});
  for(const detail of [true,false]) bezBytu(stena(vykresli(d,detail),'z',-16));
  const okna={sila:.66,roztec:3,hrana:0};
  assert(!spojRozvrhy([a,c,okna]).plne);
  assert.deepEqual(spojRozvrhy([a,c,{...okna,hrana:1}]).plne,[0]);
  assert.equal(upravPruceli({plne:[NaN,-1,1.9,8]},b.p),undefined);
});

test('Podlaží ČSÚ, sklon DMP a nepřepsaná původní výška postupují nezávisle',()=>{
  const b={rso:true,rsoPatra:true,levels:3,h:10.1,dmp:true};
  const d=model({...b,sklonDmp:2.9});
  assert.equal(d.patra,3);
  assert(d.stit && d.rsoPatra && d.vyska>=7.65-1e-6);
  skoro(d.y+d.hreben,21.1);
  assert.equal(model({...b,sklonDmp:.3}).stit,false);
  const odhad=model({h:23,rozsahPater:[6,8],mereni:true});
  assert(odhad.patra>=6 && odhad.patra<=8);
  assert.deepEqual(odhad.rozsahPater,[6,8]);
  skoro(odhad.y+odhad.hreben,34);
});

test('Závěsná stěna, škola, kancelář, obřadní sál a dům v tropech mají různé profily',()=>{
  const domy=[model({material:'glass'}),model({typ:'school'}),model({typ:'office',h:11}),
    model({typ:'civic'}),model({h:5},null,{...praha,region:'monzun',stat:'IND'})];
  assert.deepEqual(domy.map(d=>d.arch),[typ.sklo,typ.skola,typ.kancelare,typ.ustav,typ.bungalov]);
  for(const d of domy) {
    const o=osazeni(d);
    assert(Number.isFinite(o.modul+o.krok+o.patra));
  }
  assert(!fasada.includes('undefined'));
  assert(!/\bfloat cast\b/.test(fasada));
});

test('Tlumení zdiva zachová vstupní hodnotu i běžné odstíny',()=>{
  assert.equal(stavebniBarva(0xafb4b1),0xafb4b1);
  const z=atributyBudovy({building:'tower',colour:'firebrick',height:'36 m'});
  // „firebrick“ je barva pálené cihly, ne svítivá červená z obrazovky.
  assert.equal(model(z).omitka,0x97413a);
  const c=stavebniBarva(z.omitka);
  assert((c>>16)-(c&255)<110 && (c>>8&255)>75);
  assert.equal(stavebniBarva(0xff0000)>>>24,0);
});
