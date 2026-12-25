// Nezávislé na síti i aktuálním vydání dlaždic.
import { vikyr } from '../assets/planeta/krytina.js';
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { atributyBudovy, okoliDomu, modelDomu, vyberSektory } from '../assets/planeta/zastavba.js';
import { postavDomy } from '../assets/planeta/domy.js';
import { indexBudov, vBudove } from '../assets/planeta/prostor.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { cestaZMapy } from '../assets/planeta/ulice.js';

const obrys = (x=0,z=0,r=5) => [[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
const profil={...oblast([14.42,50.08],'online'),region:'stred',valba:.63};
const data={origin:[14.42,50.08],meta:{}};
const model=(b,h=()=>10,okolni)=>modelDomu({p:obrys(),id:277,...b},data,profil,h,okolni);
const blizko=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);

test('Sektory zachovají malé blízké domy i vedle velkých vzdálených bloků a započítají dvory',()=>{
  const blizke = Array.from({length:6000},(_,i)=>({id:i,p:obrys(i%100*8,i%60*11,2)}));
  const okraj = {p:obrys(1240,1210,40),h:90,diry:[obrys(1240,1210)]};
  const seznam=[okraj,...blizke];
  const m=vyberSektory(seznam,6500,24004);
  assert.deepEqual(m,{vse:6001,vynechano:1,vnitrek:0,vrcholy:24000});
  assert.equal(seznam.length,6000);
  assert.ok(!seznam.includes(okraj));
});

test('Vlastnosti budovy oddělují výšku, podlaží, model, barvu a spodní hranu',()=>{
  const vstup=atributyBudovy({height:'9.7 m',render_height:25,render_min_height:3,colour:'#ac7','roof:colour':'#112233'});
  const d=model(vstup);
  assert.equal(d.vyskaOSM,9.7);
  assert.equal(d.omitka,0xaacc77);
  assert.equal(d.barvaStrechy,0x112233);
  assert.equal(d.min,13);
  assert.equal(d.y,19.7);
  assert.equal(model(atributyBudovy({render_height:8})).zdroj,'model');
  assert.equal(model(atributyBudovy({'building:levels':4})).zdroj,'patra');
  assert.equal(model({overture:true,h:20,mereni:true,material:'glass'}).povrch,1);
});

test('Odvození výšky z okolí ponechá přímou značku, malou stavbu i samostatné číslo beze změny',()=>{
  const oblast = Array.from({length:30},(_,i)=>({h:i<18?5:12,p:obrys(i*11%100,20)}));
  const okoli = okoliDomu(oblast);
  const odhad=b=>model({h:5,...b},()=>2,okoli);
  assert.equal(odhad({}).zdroj,'okoli');
  assert.equal(odhad({mereni:true}).vyskaOSM,5);
  // Kůlna nebo stánek není vysoký jako dům, sousedé o něm nic neřeknou.
  const kulna=odhad({p:obrys(0,0,2)});
  assert.deepEqual([kulna.zdroj,kulna.vyska>2.4 && kulna.vyska<3.4],['odhad',true]);
  assert.equal(odhad({p:obrys(600)}).zdroj,'model');
  assert.ok(model({h:15,tvar:'flat'},(x,z)=>x>0&&z>0?16:10).y===25);
});

test('Otevřený dvůr nemá strop, na ochozu lze přistát a pod zvýšenou částí projít',()=>{
  const d=model({h:13,spodek:4,diry:[obrys(0,0,2)]});
  const f=indexBudov([d]);
  assert.ok(!vBudove(d,1,1));
  assert.equal(f(1,1),-Infinity);
  assert.equal(f.strop(1,1,10),Infinity);
  assert.equal(f(4,4),23);
  assert.equal(f(4,4,10),-Infinity);
  assert.equal(f(4,4,13),23);
  assert.equal(f.strop(4,4,10),14);
  let plocha=0;
  const body=[];
  postavDomy([d],[],profil,true,(x,y,z,c,u)=>{if(u < -1000)body.push([x,z]);},k=>new Color(k),()=>10);
  for(let i=0;i<body.length;i+=3) {
    const [[a,b],[x,z],[s,t]]=body.slice(i,i+3);
    plocha+=Math.abs((x-a)*(t-b)-(z-b)*(s-a))/2;
    assert.ok(vBudove(d,(a+x+s)/3,(b+z+t)/3));
  }
  blizko(plocha,84);
});

test('Výška sedla podle mapy i obě pořadí stěn souhlasí s kolizemi',()=>{
  for(const p of [obrys(),obrys().reverse()]) {
    const d=model({p,h:16,vyskaStrechy:3,tvar:'gabled'});
    const f=indexBudov([d]);
    blizko(f(0,0),26);
    const body=[];
    postavDomy([d],[],profil,false,(x,y,z,c,u)=>{if(u < -1000 && Math.abs(u-vikyr)>2)body.push([x,y,z]);},k=>new Color(k),()=>10);
    assert.equal(body.length,12);
    for(let i=0;i<body.length;i+=3) {
      const [x,y,z]=[0,1,2].map(k=>(body[i][k]+body[i+1][k]+body[i+2][k])/3);
      blizko(f(x,z),y);
    }
  }
});

test('Šířka ulice zůstává v metrech a provoz dostane skutečný směr i omezení',()=>{
  const cesta=cestaZMapy({class:'primary',oneway:-1,width:'8.2',foot:'no',brunnel:'bridge'});
  assert.equal(cesta.w,8.2);
  assert.equal(cesta.jednosmerka,-1);
  assert.ok(cesta.bezPesich && cesta.most);
  assert.ok(cestaZMapy({class:'primary',lanes:3}).w>9);
  assert.equal(cestaZMapy({class:'rail'}),null);
});

test('Složitý obrys, dvůr, mansarda i báň sdílí stejné plochy střechy pro vykreslení a přistání',()=>{
  const vez=Array.from({length:8},(_,i)=>[4*Math.cos(i*Math.PI/4),4*Math.sin(i*Math.PI/4)]);
  for (const [b,obsah] of [
    [{p:[[0,0],[12,0],[12,4],[4,4],[4,12],[0,12]],tvar:'hipped',spodek:2},80],
    [{p:obrys(0,0,9),diry:[obrys(0,0,5)],tvar:'mansard'},224],
    [{tvar:'onion'},100], [{tvar:'dome'},100], [{tvar:'mansard',spodek:2},100],
    [{p:vez,h:80,vyskaStrechy:22,tvar:'pyramidal'},32*Math.SQRT2],
  ]) {
    const d=model({h:15,vyskaStrechy:4,...b}), f=indexBudov([d]);
    assert.ok(d.modelStrechy);
    if (b.h===80) {
      assert.equal(d.fialy,true);
      blizko(d.y,68);
      blizko(f(0,0),90);
    }
    const body=[];
    postavDomy([d],[],profil,false,(x,y,z,c,u)=>{if(u < -1000)body.push([x,y,z]);},k=>new Color(k),()=>10);
    let plocha=0;
    for(let i=0;i<body.length;i+=3) {
      const [x,y,z]=[0,1,2].map(k=>(body[i][k]+body[i+1][k]+body[i+2][k])/3);
      blizko(f(x,z),y);
      const [[a,,b],[u,,v],[s,,t]]=body.slice(i,i+3);
      plocha+=Math.abs((u-a)*(t-b)-(v-b)*(s-a))/2;
    }
    blizko(plocha,obsah);
    if (b.diry) assert.equal(f(0,0),-Infinity);
  }
});

test('Počet běžných podlaží nezahrnuje střechu, přímá výška ano',()=>{
  const b={levels:3,vyskaStrechy:4,tvar:'gabled'};
  const d=model(b), bez=model({...b,tvar:'flat'});
  blizko(d.y,bez.y);
  assert.equal(d.patra,3);
  assert.equal(d.hreben,4);
  const m=model({...b,h:13,mereni:true});
  blizko(m.y+m.hreben,23);
  const podkrovi=model({h:60,spodek:44,vyskaStrechy:16,tvar:'pyramidal'});
  blizko(podkrovi.min,podkrovi.y);
  const f=indexBudov([podkrovi]);
  blizko(f(0,0),70);
  blizko(f.strop(0,0,10),54);
});

test('Odhad výšky okolní zástavby ustoupí konkrétní výšce, patrům i fotkám domu',()=>{
  const seSiti=b=>modelDomu({p:obrys(),id:77,...b},{...data,vyskyDomu:()=>20},profil,()=>0);
  assert.equal(seSiti({}).zdroj,'ghsl');
  assert.equal(seSiti({h:5,mereni:true}).zdroj,'vyska');
  assert.equal(seSiti({levels:3}).zdroj,'patra');
  assert.equal(seSiti({h:13,fotoVyska:true}).zdroj,'snimky');
  assert.notEqual(seSiti({typ:'garage'}).zdroj,'ghsl');
});
