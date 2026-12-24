import {test} from 'node:test';
import assert from './tvrzeni.mjs';
import {gzipSync} from 'node:zlib';
import {archiv, adresar, poradi} from '../assets/planeta/archiv.js';
import {sektory, vlastnosti, nahrad} from '../assets/planeta/overture.js';
import {vyhled} from '../assets/planeta/meritko.js';
import {ramec, strechaZeSnimku, odstinStrech, barvaPole, bilaZeme, dolniSnih, zacelDiry} from '../assets/planeta/snimky.js';
import {kamera, zasah, shoda, pouzijFotky} from '../assets/planeta/fotopruskum.js';
import {vyrezSouboru} from '../assets/planeta/vyrezy.js';
import {ruch} from '../assets/planeta/zivot-okoli.js';
import {modelDomu} from '../assets/planeta/zastavba.js';

test('PMTiles v3 – Hilbertovo pořadí a chybějící ID mezi běhy',()=>{
  assert.equal(poradi(0,0,0),0);
  assert.deepEqual([[0,0],[0,1],[1,1],[1,0]].map(([x,y])=>poradi(1,x,y)),[1,2,3,4]);
  const find=adresar(Uint8Array.from([2,4,7,3,1,8,2,1,0]));
  assert.equal(find(6).od,0);
  assert.equal(find(7),undefined);
  assert.equal(find(11).od,8);
  assert.equal(find(12),undefined);
  assert.throws(()=>adresar(new Uint8Array([128])));
});
test('Načte jen hlavičku a vyžádaný kus. Ignorovaný Range se nikdy nečte',async t=>{
  const telo=gzipSync(Uint8Array.of(10,20));
  const index=gzipSync(Uint8Array.of(1,1,1,telo.length,1));
  const b=new Uint8Array(16384+telo.length), d=new DataView(b.buffer);
  b.set(new TextEncoder().encode('PMTiles'));b[7]=3;
  for(const [i,n] of [[8,127],[16,index.length],[56,16384]]) d.setBigUint64(i,BigInt(n),true);
  b.set([2,2,1,0,14],97);b.set(index,127);b.set(telo,16384);
  const puvodni=globalThis.fetch, cteni=[];
  t.after(()=>{globalThis.fetch=puvodni;});
  globalThis.fetch=async (url,{headers:{Range}})=>{
    cteni.push(Range);
    const [a,k]=Range.slice(6).split('-').map(Number);
    return new Response(b.slice(a,k+1),{status:206,headers:{'content-length':k+1-a,'content-range':'bytes '+a+'-'+k+'/'+b.length}});
  };
  const mapa=await archiv('https://example.invalid/a',null,16420);
  assert.deepEqual([...(await mapa.dlazdice(1,0,0))],[10,20]);
  assert.equal(cteni.length,2);
  globalThis.fetch=async()=>({status:200,body:{cancel:async()=>{}},arrayBuffer(){assert.fail();}});
  await assert.rejects(vyrezSouboru('https://example.invalid/a',300,14,null),/archivu/);
});
test('Vektorové sektory na obou stranách 180. poledníku, zachování souseda a prázdné mapy',()=>{
  const s=sektory([179.999,40]);
  assert(s.some(p=>p.x===0)&&s.some(p=>p.x===16383));
  const domy=[{p:[[-8,4],[8,4],[8,12],[-8,12]]}];
  const box=[0,0,16,16];
  assert.equal(nahrad(domy,{box,domy:[]}),domy);
  const po=nahrad(domy,{box,domy:[{id:7}]});
  assert.equal(po.length,2);
  assert(po[0].p.every(([x])=>x<=0));
  assert.equal(po[1].id,7);
});
test('Přímá výška a patra mají přednost před hustotou zástavby v rastru',()=>{
  const d={meta:{},vyskyDomu:()=>20};
  const profil={region:'zapad',valba:0};
  const model=t=>modelDomu({...vlastnosti(t),p:[[0,0],[20,0],[20,12],[0,12]]},d,profil,()=>1);
  assert.equal(model({height:5,'@height_source':'OpenStreetMap'}).vyskaOSM,5);
  assert.equal(model({num_floors:2}).zdroj,'patra');
  assert.equal(model({}).zdroj,'ghsl');
  assert.equal(model({facade_color:'#ffaa33'}).omitka,0xffaa33);
  assert.equal(model({height:15,'@height_source':'jiný'}).vyskaOSM,0);
  const ob={size:3,step:8,kod:new Uint8Array(9)};
  assert(ruch({...ob,populace:new Float32Array(1024).fill(15000)})(0,0)>ruch(ob)(0,0));
});
test('Shodné zaokrouhlení výřezů, mimo rozsah není žádný obrázek',()=>{
  assert.equal(ramec([14.4201,50]).ulice,ramec([14.4202,50]).ulice);
  assert.equal(ramec([0,86]),null);
  assert.equal(ramec([180,0]),null);
  const obraz=new Uint32Array(321**2), k=160*321+160;
  const d={x0:-11,z0:-11,x1:12,z1:12,p:[[-11,-11],[12,-11],[12,12],[-11,12]]};
  obraz[k]=0xbb6350;
  assert.equal(strechaZeSnimku(obraz,d),undefined);
  obraz[k+1]=0xbb6350;
  const vysledek=strechaZeSnimku(obraz,d);
  assert.ok((vysledek>>16)>(vysledek&255));
  assert.equal(strechaZeSnimku(obraz,{...d,barvaStrechy:0x555555}),undefined);
  assert.equal(strechaZeSnimku(obraz,{...d,diry:[[[-3,-3],[3,-3],[3,3],[-3,3]]]}),undefined);
  assert.equal(barvaPole(0xaa8741,0,40),0xaa8741);
});
test('Odstín půdy z družice nepřevezme sníh, stín ani střechy',()=>{
  const barva=(r,g,b)=>(r<<16)+(g<<8)+b, zem=0x8d7f69;
  // Modravý sníh, stín, růžová a červená střecha z Longyearbyenu.
  for(const c of [barva(150,200,235),barva(90,95,140),barva(230,170,190),barva(178,110,119),barva(250,250,250)])
    for(const t of [60,30,100]) assert.equal(barvaPole(zem,c,t),zem,c.toString(16));
  // Hlína, tráva i šedé město se počítají dál, rudá poušť zčervená.
  for(const [c,t] of [[barva(130,105,80),40],[barva(60,72,45),30],[barva(120,115,110),50]]) assert.notEqual(barvaPole(zem,c,t),zem);
  const poust=barvaPole(zem,barva(190,95,50),60);
  assert.ok((poust>>16)>(poust&255)*1.6);
});
test('Bílá holá země pod hranicí sněhu je sůl, výš sníh',()=>{
  const barva=(r,g,b)=>(r<<16)+(g<<8)+b, sul=barva(246,244,238), zem=0x8d7f69, plan=0xc9bda8;
  const slozky=c=>[c>>16,c>>8&255,c&255];
  for(const t of [60,103]){
    const c=slozky(barvaPole(t===60?zem:plan,sul,t,false));
    assert.ok(c.every((v,i)=>Math.abs(v-[238,236,229][i])<4),`pokryv ${t}: ${c}`);
    assert.equal(barvaPole(zem,sul,t),zem);
    assert.equal(bilaZeme(sul,t),1);
    assert.equal(bilaZeme(barva(188,186,180),t),0);
  }
  // Louka, les a město bílý bod nepřevezmou ani v teplé krajině.
  for(const t of [10,30,40,50]) assert.deepEqual([barvaPole(zem,sul,t,false),bilaZeme(sul,t)],[zem,0]);
  // Šedé bahno nezbělá, ale svou barvu dostane skoro celou.
  const bahno=slozky(barvaPole(plan,barva(70,60,45),103,false));
  assert.ok(bahno.every((v,i)=>Math.abs(v-[115,105,89][i])<5),`bahno ${bahno}`);
  // Uyuni leží v 3 650 metrech na dvacátém stupni, Alpy na čtyřicátém šestém.
  assert.ok(dolniSnih(-20)>8000 && dolniSnih(46)<1200 && dolniSnih(70)<0);
});
test('Díry v solné pláni se zacelí, moře bez dat a ostrovy zůstanou',()=>{
  const n=256, obraz=(f)=>{const o=new Uint8ClampedArray(n*n*4);for(let i=0;i<n*n;i++)o.set(f(i%n,Math.floor(i/n)),4*i);return o;};
  const v=(o,x,y)=>[...o.subarray(4*(y*n+x),4*(y*n+x)+4)];
  const kruh=(x,y,a,b,r)=>Math.hypot(x-a,y-b)<r;
  // Sůl světlejší k východu. Černá díra, průhledná díra, zašuměná díra z JPEG, hnědý ostrov a modré jezero.
  const plan=(x)=>[200+x/8,198+x/8,190+x/8,255];
  const o=obraz((x,y)=>kruh(x,y,60,60,20)?[0,0,0,255]:kruh(x,y,190,60,30)?[0,0,0,0]:kruh(x,y,60,190,3)?[18,20,19,255]:
    kruh(x,y,190,190,9)?[70,52,38,255]:kruh(x,y,128,128,8)?[12,26,48,255]:plan(x));
  assert.ok(zacelDiry(o,n)>.05);
  for(const [x,y] of [[60,60],[45,60],[190,60],[170,60],[212,60],[60,190],[62,191]]) {
    const c=v(o,x,y);
    assert.ok(c[3]===255 && plan(x).every((b,i)=>Math.abs(b-c[i])<9),`díra ${x},${y}: ${c}`);
  }
  assert.deepEqual([v(o,190,190),v(o,128,128),v(o,10,240)],[[70,52,38,255],[12,26,48,255],v(obraz(plan),10,240)]);
  // Půlka snímku je moře, které družice nesnímá. Pobřeží je tmavé.
  const more=obraz((x,y)=>x<128?[0,0,0,0]:[60,70,45,255]);
  zacelDiry(more,n);
  assert.ok(v(more,20,128)[3]===0 && v(more,60,128)[3]===0);
  assert.deepEqual(v(more,200,128),[60,70,45,255]);
  // I velká díra uprostřed soli se zacelí. Černý stín v lese zůstane stínem.
  const velka=obraz((x,y)=>kruh(x,y,128,128,72)?[0,0,0,0]:plan(x));
  zacelDiry(velka,n);
  assert.ok(v(velka,128,128)[3]===255 && plan(128).every((b,i)=>Math.abs(b-v(velka,128,128)[i])<12),`střed ${v(velka,128,128)}`);
  const les=obraz((x,y)=>kruh(x,y,60,190,3)?[18,20,19,255]:[60,70,45,255]), stin=les.slice();
  assert.equal(zacelDiry(les,n),0);
  assert.deepEqual(les,stin);
  // Bez děr se nic nemění.
  const cely=obraz(x=>plan(x)), pred=cely.slice();
  assert.equal(zacelDiry(cely,n),0);
  assert.deepEqual(cely,pred);
});
test('Fotky jen ze známého zdroje a s licencí, za první stěnu není vidět',()=>{
  const id='12345678-1234-1234-1234-1234567890ab';
  const f={id,collection:id,geometry:{type:'Point',coordinates:[0,0]},
    properties:{'geovisio:producer':'Autor','view:azimuth':0,'pers:interior_orientation':{sensor_array_dimensions:[1600,1000],field_of_view:70},license:'CC-BY-SA-4.0'},
    assets:{thumb:{href:'https://panoramax.openstreetmap.fr/derivates/12/34/'+id+'/thumb.jpg'}}};
  const k=kamera(f,[0,0]);
  assert(k);
  f.properties.license='proprietary';
  assert(!kamera(f,[0,0]));
  f.properties.license='CC-BY-SA-4.0';
  f.assets.thumb.href='https://example.invalid/derivates/12/34/'+id+'/thumb.jpg';
  assert(!kamera(f,[0,0]));
  const prvni={p:[[-12,-17],[12,-17],[12,-16],[-12,-16]]};
  const dalsi={p:[[-12,-30],[12,-30],[12,-29],[-12,-29]]};
  assert.equal(zasah(k,[dalsi,prvni],.5).dum,prvni);
  k.pixely=new Uint8ClampedArray(128*80*4).fill(185);
  const profil={snimky:{},fasady:[]};
  pouzijFotky({buildings:[dalsi,prvni]},[k],profil);
  assert.equal(profil.snimky.fasady,1);
  assert.equal(dalsi.omitka,undefined);
  const poz=[{x:0,z:0,vyska:12}];
  assert.equal(shoda(poz),undefined);
  assert.equal(shoda([...poz,{x:1,z:0,vyska:12}]),undefined);
  assert.equal(shoda([...poz,{x:7,z:0,vyska:24}]),undefined);
  assert.equal(shoda([...poz,{x:10,z:0,vyska:12.4}]),12.2);
});
test('Přistání před zdí zachová bod a otočí pohled do volného prostoru',()=>{
  const p={x:0,y:0,z:0,smer:0};
  assert.equal(vyhled(p,()=>0),0);
  const s=vyhled(p,(_x,z)=>z< -2 ? 10 : 0);
  assert(Math.cos(s)<.14);
  assert.deepEqual(p,{x:0,y:0,z:0,smer:0});
  // Hradby nejsou v domech, hlídají je překážky.
  const zem=()=>0; zem.naraz=(_x,z)=>z< -4 && z> -5;
  assert(Math.cos(vyhled(p,zem))<.5);
  // V úzké uličce zůstane místo pro kameru za zády.
  const ulicka=(x,z)=>Math.abs(x)>1.5 || z>2 && z<30 ? 10 : 0, u=vyhled({...p,smer:1.2},ulicka);
  assert(Math.cos(u)>.9,`směr ${u}`);
});

test('Náhled přes API musí patřit konkrétnímu snímku a ověřené službě',()=>{
  const id='12345678-1234-1234-1234-1234567890ab';
  const f={id,collection:id,geometry:{type:'Point',coordinates:[0,0]},
    properties:{'geovisio:producer':'Autor','view:azimuth':45,'pers:interior_orientation':{sensor_array_dimensions:[1600,800],field_of_view:360},license:'etalab-2.0'},
    assets:{thumb:{href:'https://panoramax.ign.fr/api/pictures/'+id+'/thumb.jpg'}}};
  assert.equal(kamera(f,[0,0]).src,'https://panoramax-storage-public-fast.s3.gra.perf.cloud.ovh.net/derivates/12/34/56/78/'+id.slice(9)+'/thumb.jpg');
  f.assets.thumb.href='https://panoramax.osm.tw/api/pictures/'+id+'/thumb.jpg';
  assert.equal(kamera(f,[0,0]).src,f.assets.thumb.href);
  for(const href of [f.assets.thumb.href+'?redirect',f.assets.thumb.href.replace(id,'0'+id.slice(1)),f.assets.thumb.href.replace('tw','tw.example.org')]){
    assert.equal(kamera({...f,assets:{thumb:{href}}},[0,0]),undefined);
  }
});

test('Nazelenalé střechy suchého kraje se posunou k hnědé, ve vlhkém zůstanou',()=>{
  const obraz=new Uint32Array(321*321).fill(0xb48c5f), dum=(i,krytina,letecky=true)=>({p:[[0,0],[24,0],[24,24],[0,24]].map(([a,b])=>[a+40*i,b]),diry:[],x0:40*i,x1:40*i+24,z0:0,z1:24,letecky,krytina});
  const mesto=()=>Array.from({length:12},(_,i)=>dum(i,i%3 ? 0x8c968c : 0xa0a096)).concat(dum(12,0x8c968c,false)), pomer=c=>[(c>>16)/(c>>8&255),(c&255)/(c>>8&255)];
  const poust=mesto(), vlhko=mesto(), malo=mesto().slice(0,5), polosucho=mesto();
  odstinStrech(poust,obraz,1); odstinStrech(vlhko,obraz,0); odstinStrech(malo,obraz,1); odstinStrech(polosucho,obraz,.5);
  assert.deepEqual(vlhko,mesto());
  assert.deepEqual(malo,mesto().slice(0,5),'z pár domů se odstín kraje nepozná');
  assert.equal(poust[12].krytina,0x8c968c,'střecha s barvou z družice se neposouvá');
  // Půl cesty mezi 0,93 a 1,29 u červené a mezi 0,93 a 0,68 u modré.
  const [r,b]=pomer(poust[1].krytina), [r2,b2]=pomer(polosucho[1].krytina);
  assert.ok(Math.abs(r-1.11)<.02 && Math.abs(b-.8)<.02,`${r} ${b}`);
  assert.ok(r2>.95 && r2<r-.05 && b2<.92 && b2>b+.05,`${r2} ${b2}`);
  assert.equal(poust[1].krytina>>8&255,0x96,'jas nese zelená složka');
  assert.ok(pomer(poust[0].krytina)[0]>r+.05,'rozdíly mezi střechami zůstanou');
});
