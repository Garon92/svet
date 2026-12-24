// Dlouhé stíny: výšková mapa města, směr světla, dosah průchodů a tvar korun shora.
// Samotné kreslení porovnává s paprskem prohlížečový test_planeta_stiny.cjs.
import test from 'node:test';
import assert from './tvrzeni.mjs';
import { readFileSync } from 'node:fs';
import { BufferAttribute, BufferGeometry, Vector3 } from '../assets/vendor/three-187/three.module.js';
import { METRU_KORUN, PUL, vyskaVMape, vyskovaMapa, zabal } from '../assets/planeta/vyskova-mapa.js';
import { korunaShora, pocetPruchodu, ramStinu } from '../assets/planeta/dlouhe-stiny.js';
import { indexBudov, povrch } from '../assets/planeta/prostor.js';

const size=321, step=8;
const teren=f=>Float32Array.from({length:size*size},(_,k)=>f((k%size-160)*step,(Math.floor(k/size)-160)*step));
const obdelnik=(x,z,a,b,uhel=0)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+u*Math.cos(uhel)-v*Math.sin(uhel),z+u*Math.sin(uhel)+v*Math.cos(uhel)]);
const dum=(p,y,dalsi={})=>({p,y,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1])),...dalsi});
// Sousední body se liší i o metr, jinak by nebylo poznat, kudy vede úhlopříčka čtverce.
const kopce=teren((x,z)=>40+18*Math.sin(x/130)+11*Math.cos(z/90)+.02*x+Math.sin(x*1.7+z*2.9));
const nabrezi=teren((x,z)=>Math.abs(x+z)<60 ? 1.4 : 0);

test('Mapa si vedle střech nese i samotný terén',()=>{
  const data={size,step,heights:kopce,nabrezi}, domy=[dum(obdelnik(20,30,14,9,.4),71),dum(obdelnik(-90,40,30,22,1.1),83)], mapa=vyskovaMapa(domy,data), zem=povrch(data), prazdna=vyskovaMapa([],data);
  let podStrechou=0;
  for(let k=0;k<mapa.H.length;k+=97){
    if(mapa.zem[k]!==prazdna.H[k])assert.fail(`Bod ${k} má terén ${mapa.zem[k]} místo ${prazdna.H[k]}.`);
    if(mapa.H[k]>mapa.zem[k]+5)podStrechou++;
  }
  const k=Math.floor((20+PUL)/mapa.krok)+mapa.n*Math.floor((30+PUL)/mapa.krok);
  assert.ok(podStrechou>12 && Math.abs(mapa.H[k]-71)<.01 && Math.abs(mapa.zem[k]-zem(20.5,30.5))<.6,`${mapa.H[k]}, ${mapa.zem[k]}`);
});

test('Mapa po metru drží výšku terénu, střech, dvorů i nástaveb',()=>{
  const data={size,step,heights:kopce,nabrezi};
  const domy=[
    dum(obdelnik(20,30,14,9,.4),71),
    dum(obdelnik(-90,40,30,22,1.1),83,{diry:[obdelnik(-90,40,14,9,1.1)]}),
    dum(obdelnik(140,-60,12,7,2.2),66,{stit:true,hreben:4.5}),
    dum(obdelnik(100,120,11,6,.7),61,{stit:true,sedlo:0,hreben:5}),
    dum(obdelnik(150,60,6,10,.3),63,{stit:true,sedlo:1,hreben:4}),
    dum(obdelnik(-40,-150,18,18),90,{dosah:94,nastavby:[{x:-36,z:-149,r:3,s:2,dx:1,dz:0,vrch:94}]}),
  ];
  const vyska=vyskaVMape(vyskovaMapa(domy,data)), zem=povrch(data), strecha=indexBudov(domy);
  let bodu=0, spatne=0, naStrese=0;
  // Na metrové mřížce padne na hranu půdorysu jen hrstka středů, ty smí vyjít na druhou stranu.
  for(let z=-199.5;z<200;z++) for(let x=-199.5;x<200;x++) {
    const h=zem(x,z), s=strecha(x,z), presne=Math.max(h,s);
    bodu++; if(s>h) naStrese++;
    if(Math.abs(vyska(x,z)-presne)>.03) spatne++;
  }
  assert.ok(naStrese>3000,`na střechách ${naStrese}`);
  assert.ok(spatne<=bodu*1e-4,`jiná výška v ${spatne} bodech z ${bodu}`);
  assert.ok(Math.abs(vyska(-90,40)-zem(-90,40))<.4,'Dvůr zůstal zastřešený');
  assert.ok(vyska(-36.5,-149.5)>93.9,'Nástavba na střeše chybí');
});

test('Hrubší mapa pro telefon popisuje stejné město',()=>{
  const data={size,step,heights:kopce}, domy=[dum(obdelnik(20,30,14,9,.4),71)];
  const jemna=vyskaVMape(vyskovaMapa(domy,data)), hruba=vyskovaMapa(domy,data,2), v=vyskaVMape(hruba);
  assert.equal(hruba.n,PUL);
  for(const [x,z] of [[21,31],[300,-211],[-701,655]]) assert.ok(Math.abs(jemna(x,z)-v(x,z))<1.2);
  // Za okrajem platí krajní buňka, přechod do dalšího výřezu nesmí spadnout do nuly.
  assert.ok(Math.abs(v(PUL+40,0)-v(PUL-1,0))<1e-6);
});

test('Zabalená mapa udrží centimetry a nechá místo korunám',()=>{
  const mapa=vyskovaMapa([dum(obdelnik(0,0,15,15),412)],{size,step,heights:teren(x=>x>600 ? 900 : -3)},2);
  const {body,n,dno,rozsah}=zabal(mapa);
  let chyba=0, koruny=0;
  for(let i=0;i<n*n;i++) { chyba=Math.max(chyba,Math.abs(dno+(body[4*i]*256+body[4*i+1])/65535*rozsah-mapa.H[i])); koruny|=body[4*i+2]|body[4*i+3]; }
  assert.ok(chyba<.02,`chyba výšky ${chyba} m`);
  assert.equal(koruny,0);
  assert.ok(dno+rozsah>=900+METRU_KORUN-.01,'Strom na nejvyšším kopci by přetekl');
});

test('Rám stínu míří ke slunci, v noci k měsíci na opačné straně',()=>{
  const [x,z,t]=ramStinu(new Vector3(3,4,0).normalize());
  assert.ok(Math.abs(x-1)<1e-9 && Math.abs(z)<1e-9 && Math.abs(t-4/3)<1e-9);
  const noc=ramStinu(new Vector3(.6,-.5,-.3));
  assert.ok(noc[0]<0 && noc[1]>0 && noc[2]>0);
  // Slunce na obzoru by dalo nekonečný stín, slunce v nadhlavníku nemá směr.
  assert.ok(ramStinu(new Vector3(1,.0001,0))[2]>=.04);
  assert.ok(ramStinu(new Vector3(0,1,0)).every(Number.isFinite));
});

test('Průchodů je právě tolik, aby došly od nejvyšší střechy ke konci jejího stínu',()=>{
  for(const [rozsah,sklon,bod] of [[90,1,1],[120,.5,1],[300,.36,1],[64,2.4,2],[500,1.2,2]]) {
    const k=pocetPruchodu(rozsah,sklon,bod), potreba=rozsah/sklon/bod;
    assert.ok(2**k-1>=potreba-1e-9,`${k} průchodů nestačí na ${potreba} bodů`);
    assert.ok(k===1 || 2**(k-1)-1<potreba,`${k} průchodů je zbytečně moc`);
  }
  assert.equal(pocetPruchodu(3000,.045,1),10);
});

const koruna=(body,uv)=>new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(body.flat()),3)).setAttribute('uv',new BufferAttribute(new Float32Array(uv.flat()),2));
test('Smrk shora je kužel, holý kmen bez listí stín nemá',()=>{
  const body=[], uv=[], kmen=[.54,.46], list=[.1,.1];
  for(let i=0;i<=40;i++) for(let j=0;j<8;j++) { const r=4*i/40, u=j*Math.PI/4; body.push([r*Math.cos(u),20-4*r,r*Math.sin(u)]); uv.push(list); }
  for(let i=0;i<30;i++) { body.push([.2,i/2,0]); uv.push(kmen); }
  const {polomer,vrsky}=korunaShora(koruna(body,uv));
  assert.ok(polomer>3.4 && polomer<=4);
  for(let k=1;k<vrsky.length;k++) assert.ok(vrsky[k]<vrsky[k-1],`krok ${k}: ${[...vrsky]}`);
  assert.ok(vrsky[0]>19 && vrsky.at(-1)<7);
  assert.equal(korunaShora(koruna(Array(9).fill([0,1,0]),Array(9).fill(kmen))),null);
});

test('Prázdné místo uprostřed koruny díru ve stínu neudělá',()=>{
  const body=[], uv=[];
  for(let j=0;j<60;j++) { const u=j/60*2*Math.PI, r=3+(j%3)*.5; body.push([r*Math.cos(u),9,r*Math.sin(u)]); uv.push([.1,.1]); }
  assert.ok(korunaShora(koruna(body,uv)).vrsky.every(v=>v===9));
});

test('Pracovní vlákno kvůli stínům nenačítá celou Three.js',()=>{
  const zdroj=new URL('../assets/planeta/',import.meta.url), videne=new Set(), fronta=['svet.js'];
  while(fronta.length) {
    const f=fronta.pop();
    if(videne.has(f)) continue;
    videne.add(f);
    if(f.includes('vendor/')) continue;
    for(const [,cesta] of readFileSync(new URL(f,zdroj),'utf8').matchAll(/(?:from|import)\s*\(?'(\.{1,2}\/[^'?]+)/g)) fronta.push(cesta.replace(/^\.\//,''));
  }
  assert.ok(videne.size>50);
  assert.ok(![...videne].some(f=>f.endsWith('three.module.js')),'three.module.js je ve vlákně');
});
