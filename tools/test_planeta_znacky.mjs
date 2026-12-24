// Údaje o domech z OpenStreetMap: jednotný zápis značek a dotaz na celý výřez. Bez sítě.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { budovyOSM, ctverceOSM, dotazOSM, doplnOSM, ctiOSM } from '../assets/planeta/osm-budovy.js';
import { druhStavby, rokStavby, smisenyDum, stavivo, tvarStrechy } from '../assets/planeta/znacky-domu.js';
import { atributyBudovy, modelDomu, okoliDomu } from '../assets/planeta/zastavba.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { doMapy, metry } from '../assets/planeta/prostor.js';

test('Různá slova pro totéž stavivo, střechu a účel dostanou jednu podobu, nejasná zůstanou bez hodnoty',()=>{
  assert.deepEqual(['bricks','sandstone','stucco','Reinforced Concrete','steel','adobe','brick;stone','vinyl','glass'].map(stavivo),
    ['brick','stone','plaster','concrete','metal','mud','brick','wood','glass']);
  assert.deepEqual(['yes','porcelain_stoneware','',undefined,7].map(stavivo),[undefined,undefined,undefined,undefined,undefined]);
  assert.deepEqual(['gabled','double_pitch','side_hipped','monopitch','cone','flat_mansard','half_hipped'].map(tvarStrechy),
    ['gabled','gabled','hipped','skillion','pyramidal','mansard','half-hipped']);
  assert.deepEqual(['unknown','many','complex_regular','sawtooth',undefined].map(tvarStrechy),Array(5).fill(undefined));
  assert.deepEqual(['terrace_house','tenement','mixed_use','school','commercial;residential','x','<b>'].map(druhStavby),
    ['terrace','apartments','residential','school','commercial',undefined,undefined]);
  assert.deepEqual(['mixed_use','residential;commercial','retail;apartments','apartments','commercial',undefined].map(smisenyDum),[true,true,true,false,false,false]);
});

test('Rok stavby se čte z přesného data, desetiletí i století',()=>{
  assert.deepEqual(['1905','1905-04-12','1930s','~1880','C19','mid C18','late 19th century','before 1900','1850..1870','c. 1720'].map(rokStavby),
    [1905,1905,1935,1880,1850,1750,1885,1880,1850,1720]);
  assert.deepEqual(['','neznámý','12','3500','19055',null,undefined].map(rokStavby),Array(7).fill(undefined));
  assert.equal(rokStavby(1925),1925);
});

test('Neznámý tvar střechy nechá rozhodnout kraj, místo aby dům dostal plochou',()=>{
  const profil={...oblast([14.42,50.08],'online'),region:'stred',stat:'CZE',valba:.63}, okoli=okoliDomu([]);
  const obrys=[[0,0],[12,0],[12,9],[0,9]], sedlo=shape=>Array.from({length:60},(_,id)=>
    modelDomu({id,p:obrys,...atributyBudovy({building:'house','building:levels':'1','roof:shape':shape})},{origin:[14,50],meta:{},step:8},profil,()=>200,okoli)).filter(d=>d.stit).length;
  assert.equal(sedlo('flat'),0);
  assert.equal(sedlo('pitched'),60);
  assert.ok(sedlo('unknown')>30);
  assert.equal(sedlo('unknown'),sedlo(undefined));
  // Podkroví v mapě znamená šikmou střechu vždycky.
  const podkrovi=Array.from({length:60},(_,id)=>modelDomu({id,p:obrys,...atributyBudovy({building:'house','building:levels':'1','roof:levels':'1'})},{origin:[14,50],meta:{},step:8},profil,()=>200,okoli));
  assert.ok(podkrovi.every(d=>d.stit));
});

test('Devět čtverců pokryje celý výřez kdekoli na světě a soused jich šest zná',()=>{
  for(const [x,y] of [[14.4213,50.0877],[-118.3519,34.0733],[179.9991,-17.8],[-179.9983,65.9],[36.8179,-1.2831],[25.7,71.17],[0.0019,51.4781]]) {
    const ctverce=ctverceOSM([x,y]);
    assert.equal(ctverce.length>=6,true);
    for(const [dx,dz] of [[0,0],[1280,1280],[-1280,1280],[1280,-1280],[-1280,-1280],[1280,0],[0,1280],[700,-1280]]) {
      const [a,b]=doMapy([x,y],dx,dz);
      // Čtverec přes 180. poledník služba neumí, chybí tam nejvýš jeden sloupec.
      if(Math.abs(Math.abs(a)-180)<.03) continue;
      assert.ok(ctverce.some(([w,s,e,n])=>a>=w-1e-9 && a<=e+1e-9 && b>=s-1e-9 && b<=n+1e-9),[x,y,dx,dz].join(' '));
    }
    if(Math.abs(x)>179) continue;
    const zde=new Set(ctverce.map(c=>dotazOSM(c,'EU'))), kolik=m=>ctverceOSM([x,y],m).filter(c=>zde.has(dotazOSM(c,'EU'))).length;
    assert.deepEqual([kolik([0,0]),kolik([1,0]),kolik([0,-1]),kolik([1,1]),kolik([3,0])],[9,6,6,4,0]);
  }
});

test('Dotaz chce jen domy s užitečným údajem, žádné adresy a jen pole, která server zná',()=>{
  const eu=new URL(dotazOSM([14,50,14.01,50.01],'EU')).searchParams, asie=new URL(dotazOSM([85,27,85.01,27.01],'AS')).searchParams;
  for(const q of [eu,asie]) {
    assert.match(q.get('where'),/building NOT IN \('yes','building'\) OR building_levels IS NOT NULL/);
    assert.match(q.get('where'),/amenity IN \('place_of_worship'/);
    assert(!/addr|name|owner|osm_id/.test(q.get('outFields')+q.get('where')));
    assert.equal(q.get('resultType'),'tile');
  }
  // Mimo Evropu a Severní Ameriku vrstvy tahle pole nemají a server by odmítl celý dotaz.
  assert(!/roof_colour|roof_levels|man_made|historic|min_height/.test(asie.get('where')+asie.get('outFields')));
  assert(/roof_levels/.test(eu.get('where')));
});

// Zpráva FeatureCollectionPBuffer s n shodnými domy 20 × 20 m od místa 14° v. d., 50° s. š.
function pbf(n,dalsi=false,posun=[14,50],zacatek=[0,0]) {
  const cislo=v=>v<128 ? [v] : [v%128|128,...cislo(Math.floor(v/128))];
  const msg=(k,...t)=>{ const a=t.flat(); return [8*k+2,...cislo(a.length),...a]; }, text=(k,s)=>msg(k,...Buffer.from(s));
  const double=(k,v)=>{ const a=Buffer.alloc(8); a.writeDoubleLE(v); return [8*k+1,...a]; }, zig=v=>cislo(v<0 ? -2*v-1 : 2*v);
  const pole=['building','start_date','roof_levels'], hodnoty=['mixed_use','1905','1'], body=[...zacatek,280,0,0,180,-280,0,0,-180].flatMap(zig);
  const prvek=msg(15,...hodnoty.map(h=>msg(1,text(1,h))),msg(2,msg(2,[5]),msg(3,body)));
  return new Uint8Array(msg(2,msg(1,[7*8,3],msg(8,[8,...cislo(4326)]),...(dalsi ? [[9*8,1]] : []),
    msg(12,msg(2,double(1,1e-6),double(2,1e-6)),msg(3,double(1,posun[0]),double(2,posun[1]))),...pole.map(k=>msg(13,text(1,k))),...Array(n).fill(prvek))));
}
const odpoved=b=>new Response(b,{headers:{'content-type':'application/x-protobuf'}});

test('Přeplněný čtverec se rozdělí na čtvrtiny, výpadek jednoho ostatní nezdrží',async t=>{
  const plochy=[];
  let poradi=0;
  t.mock.method(globalThis,'fetch',async url=>{
    const [w,s,e,n]=new URL(url).searchParams.get('geometry').split(',').map(Number);
    plochy.push((e-w)*(n-s));
    const i=poradi++;
    if(i===3) return new Response('',{status:503});
    return odpoved(pbf(1,i===0));
  });
  const domy=await budovyOSM([14,50],undefined,'EU');
  assert.equal(plochy.length,13);
  assert.ok(plochy.slice(9).every(p=>Math.abs(p/plochy[0]-.25)<.01));
  // Čtyři čtvrtiny prvního čtverce a sedm dalších čtverců.
  assert.equal(domy.length,11);
});

test('Z mapy se převezme rok, podkroví i obchod v přízemí, úřední rok má přednost',()=>{
  const prvky=ctiOSM(pbf(1),[14,50]), p=[[0,0],[20,0],[20,20],[0,20]];
  const a={id:'a',h:5,p}, b={id:'b',h:5,p,rok:1890};
  assert.equal(doplnOSM([a,b],prvky),2);
  assert.deepEqual([a.typ,a.rok,a.rokZMapy,a.podkrovi,a.sObchodem],['residential',1905,true,true,true]);
  assert.deepEqual([b.rok,b.rokZMapy],[1890,undefined]);
});

test('Souřadnice daleko od počátku i přes 180. poledník skončí na správném místě',()=>{
  // Server udává počátek -400° a posun k prvnímu bodu v jednotkách sítě.
  const [d]=ctiOSM(pbf(1,false,[-400,50],[414e6,0]),[14,50]);
  assert.ok(Math.abs(d.x0)<.5 && Math.abs(d.x1-20)<.5,JSON.stringify([d.x0,d.x1]));
  const [e]=ctiOSM(pbf(1,false,[-179.999,50]),[179.999,50]);
  assert.ok(Math.abs(e.x0-.002*metry(50))<1,String(e.x0));
});
