// node --test tools/test_planeta_auta_modely.mjs – balík se skutečnými tvary aut, výběr tvaru
// podle druhu a stáří a výměna kreslených sítí za skutečné. Bez sítě i WebGL.
import { test } from 'node:test';
import assert from './tvrzeni.mjs';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as T from '../assets/vendor/three-187/three.module.js';
import { otevriBalik, rozdily, rozdily8, indexy, normaly } from '../assets/planeta/zivot-balik.js';
import { podobaVozu, pripravTvary, tvarVozu, vlozBalik, vuzZModelu, vzorVozu } from '../assets/planeta/zivot-vozy-modely.js';
import { vozy } from '../assets/planeta/zivot-vozy.js';
import { nahrada, model, zdrojeModelu } from '../assets/planeta/zivot-nahrada.js';

const soubor=new URL('../data/planeta/vozy.bin',import.meta.url);
const pole=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const syrovy=readFileSync(soubor), balik=otevriBalik(pole(syrovy));
const druhy=[...Object.keys(vozy),'dodavka','terenni'];

// Opačné pořadí kroků než ve čtečce, stejné jako v tools/planeta_sit.py.
function zabal(hlava,kusy) {
  const text=new TextEncoder().encode(JSON.stringify(hlava)), data=kusy.flatMap(k=>[...k]);
  const b=new Uint8Array(8+text.length+data.length), d=new DataView(b.buffer);
  b.set([90,80,66,49]);
  d.setUint32(4,text.length,true);
  b.set(text,8);
  b.set(data,8+text.length);
  return b.buffer;
}
const cikcak=v=>v<0 ? -2*v-1 : 2*v;
function sloupce(hodnoty,n,s) {
  const ven=[];
  for(let a=0;a<s;a++) {
    const r=Array.from({length:n},(_,i)=>cikcak(hodnoty[i*s+a]-(i ? hodnoty[(i-1)*s+a] : 0)));
    ven.push(...r.map(v=>v&255),...r.map(v=>v>>8));
  }
  return new Uint8Array(ven);
}

test('Balík modelů přečte hlavičku a proudy a pozná cizí nebo nedotažený soubor',()=>{
  const body=[0,0,0, 1500,-20,3, -900,700,3, 12000,-12000,2], proud=sloupce(body,4,3);
  const b=zabal({verze:1,p:[0,proud.length]},[proud]), {hlava,kus}=otevriBalik(b);
  assert.equal(hlava.verze,1);
  assert.deepEqual([...rozdily(kus(hlava.p),4,3)],body);
  assert.deepEqual([...rozdily(kus(hlava.p),4,3,undefined,.5)],body.map(v=>v/2));
  assert.throws(()=>rozdily(kus(hlava.p),5,3),/délku/);
  assert.throws(()=>kus([1,proud.length]),/celý/);
  assert.throws(()=>otevriBalik(b.slice(0,20)),/celý/);
  assert.throws(()=>otevriBalik(new TextEncoder().encode('<!doctype html>').buffer),/formát/);
  assert.throws(()=>otevriBalik(new ArrayBuffer(3)),/formát/);
});

test('Bajtové rozdíly běží v kruhu, trojúhelníky drží meze a normály mají délku jedna',()=>{
  assert.deepEqual([...rozdily8(new Uint8Array([250,10,246, 1,0,255]),3,2)],[250,1,4,1,250,0]);
  // Tři nové vrcholy, potom soused přes hranu 1–2.
  assert.deepEqual([...indexy(new Uint8Array([0,0,0,2,1,0, 0,0,0,0,0,0]),4)],[0,1,2,1,2,3]);
  assert.throws(()=>indexy(new Uint8Array([0,0,0,9,1,0, 0,0,0,0,0,0]),4),/mimo síť/);
  assert.throws(()=>indexy(new Uint8Array([0,0,0,0, 0,0,0,0]),3),/mimo síť/);
  const n=normaly(new Uint8Array([0,0, 127,0, 0,129, 64,64, 127,127]),5);
  assert.deepEqual([...n.slice(0,3)],[0,0,1]);
  assert.deepEqual([...n.slice(3,6)],[1,0,0]);
  assert.deepEqual([...n.slice(6,9)],[0,-1,0]);
  assert.ok(Math.abs(Math.hypot(...n.slice(9,12))-1)<1e-6);
  assert.deepEqual([...n.slice(12,15)],[0,0,-1]);
  // Tam a zpět na celé kouli, i na spodní polovině, která se při uložení překládá.
  for(let i=0;i<300;i++) {
    const z=1-2*(i+.5)/300, r=Math.sqrt(1-z*z), v=[r*Math.cos(2.4*i),r*Math.sin(2.4*i),z];
    const d=Math.abs(v[0])+Math.abs(v[1])+Math.abs(v[2]);
    let [x,y]=[v[0]/d,v[1]/d];
    if(z<0) [x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)];
    const m=normaly(new Uint8Array([Math.round(x*127)&255,Math.round(y*127)&255]),1);
    assert.ok(m[0]*v[0]+m[1]*v[1]+m[2]*v[2]>.9997,`normála ${v} → ${m}`);
  }
});

test('Balík aut se vejde do rozpočtu, tvary do počtu trojúhelníků a nenesou názvy značek ani obrázky',()=>{
  assert.ok(gzipSync(syrovy,{level:6}).length<=1.6e6);
  assert.ok(Object.keys(balik.hlava.auta).length>=12);
  for(const [jm,a] of Object.entries(balik.hlava.auta)) {
    const [blizko,daleko]=a.urovne;
    assert.ok(blizko.t<=6100 && blizko.t>=2500,`${jm} zblízka ${blizko.t}`);
    assert.ok(daleko.t<=1200 && daleko.t>=500,`${jm} z dálky ${daleko.t}`);
    assert.deepEqual(Object.keys(a).filter(k=>/obraz|text|jmeno|znacka/.test(k)),[]);
  }
});

// Plocha světlometů na jedné straně v průmětu dopředu, v metrech čtverečních.
function svitiVpred({position:p,index:ix,povrchZ},strana) {
  let ven=0;
  for(let t=0;t<ix.length;t+=3) {
    const [a,b,c]=[ix[t],ix[t+1],ix[t+2]];
    if(![4,60,64].includes(povrchZ[a]) || Math.sign(p[3*a])!==strana) continue;
    ven+=Math.max(0,((p[3*b+1]-p[3*a+1])*(p[3*c]-p[3*a])-(p[3*b]-p[3*a])*(p[3*c+1]-p[3*a+1]))/2);
  }
  return ven;
}
// Protne vodorovný paprsek napříč autem aspoň jeden trojúhelník?
function zakryto({position:p,index:ix},y,z) {
  for(let t=0;t<ix.length;t+=3) {
    const [a,b,c]=[3*ix[t],3*ix[t+1],3*ix[t+2]];
    const u=(i,j)=>(p[j+2]-p[i+2])*(y-p[i+1])-(p[j+1]-p[i+1])*(z-p[i+2]), q=u(a,b), r=u(b,c), s=u(c,a);
    if(q>=0 && r>=0 && s>=0 || q<=0 && r<=0 && s<=0) return true;
  }
  return false;
}

test('Každý druh vozu má skutečný tvar v rozměrech z tabulky, na kolech a natočený předkem k −Z',()=>{
  vlozBalik(balik);
  for(const druh of druhy) for(const [znak,stari] of [[.03,2],[.41,12],[.77,30]]) for(const daleko of [false,true]) {
    const podoba=podobaVozu(druh,znak,stari), v=tvarVozu(druh,podoba,daleko,'CZE'), [L,W,H]=v.rozmery, kde=`${druh}/${podoba}/${+daleko}`;
    if(vozy[druh]) assert.deepEqual([L,W,H],vozy[druh].slice(0,3),kde);
    const lo=[9,9,9], hi=[-9,-9,-9];
    for(let i=0;i<v.position.length;i++) {
      const x=v.position[i];
      assert.ok(Number.isFinite(x),kde);
      lo[i%3]=Math.min(lo[i%3],x); hi[i%3]=Math.max(hi[i%3],x);
    }
    // Zrcátka smí přesahovat, karoserie ne. Kola stojí na zemi.
    assert.ok(Math.abs(hi[2]-lo[2]-L)<.06,`${kde} délka ${hi[2]-lo[2]}`);
    assert.ok(hi[0]-lo[0]>W*.97 && hi[0]-lo[0]<W+.46,`${kde} šířka ${hi[0]-lo[0]}`);
    assert.ok(hi[1]>H*.96 && hi[1]<H+.12 && Math.abs(lo[1])<(daleko ? .02 : .004),`${kde} výška ${lo[1]}..${hi[1]}`);
    assert.ok(Math.max(...v.index)<v.position.length/3);
    // Přední kola mají v kloubu příznak řízení a jsou vpředu, tedy v záporném Z.
    const kola={6:[],19:[]};
    for(let i=0;i<v.kloub.length;i+=4) if(v.kloub[i+3]) kola[v.kloub[i+3]].push(v.kloub[i+2]);
    assert.ok(kola[19].length && kola[19].every(z=>z<-.8) && kola[6].every(z=>z>.8),kde);
    // Světlomety vpředu a na obou stranách dost velké, koncová světla jen vzadu.
    const polohy=id=>[...v.povrchZ.keys()].filter(i=>id.includes(v.povrchZ[i])).map(i=>v.position[3*i+2]);
    assert.ok(Math.max(...polohy([6]))>L*.38 && Math.min(...polohy([6]))>0,`${kde} zadní světla`);
    assert.ok(Math.max(...polohy([4,60,64]))<-L*.2,`${kde} bílé světlo jen vpředu`);
    for(const strana of [-1,1]) assert.ok(svitiVpred(v,strana)>.0055,`${kde} světlomet ${svitiVpred(v,strana)}`);
    // Podběhem nad kolem se nedá koukat skrz auto.
    for(const osa of new Set([...kola[19],...kola[6]])) for(const uhel of [30,60,90,120,150]) {
      const a=uhel*Math.PI/180, q=v.r+.045;
      assert.ok(zakryto(v,v.r+q*Math.sin(a),osa+q*Math.cos(a)),`${kde} průhled nad kolem ${osa} ${uhel}°`);
    }
  }
  // Volba je stálá a starší auto dostane starší tvar.
  assert.equal(podobaVozu('male',.31,3),podobaVozu('male',.31,3));
  for(let i=0;i<60;i++) {
    assert.equal(podobaVozu('male',i/60,3),'male_a');
    assert.ok(['male_b','male_c'].includes(podobaVozu('male',i/60,30)));
    assert.equal(podobaVozu('sedan',i/60,2),'sedan_a');
  }
  assert.equal(new Set(Array.from({length:60},(_,i)=>podobaVozu('suv',i/60,9))).size,3);
  assert.equal(podobaVozu('autobus',.2,3),null);
  assert.equal(podobaVozu('taxi',.2,3),null);
  vlozBalik(null);
});

test('Síť vozu má stejné vstupy jako kreslená, vrcholy sdílí a tabulka odpovídá zemi',async()=>{
  vlozBalik(balik);
  const spolecne={pocet:3,cas:{value:0},noc:{value:0},vlevo:false}, sklad=new Map();
  const a=vuzZModelu(T,{typ:'auto',druh:'suv',podoba:'suv_c',stat:'CZE',sklad,...spolecne});
  const b=vuzZModelu(T,{typ:'stani',druh:'suv',podoba:'suv_c',stat:'CZE',sklad,...spolecne});
  assert.equal(a.geometry.attributes.position,b.geometry.attributes.position);
  assert.notEqual(a.geometry.attributes.zivot,b.geometry.attributes.zivot);
  assert.equal(a.geometry.attributes.zivot.itemSize,3);
  assert.equal(a.geometry.attributes.provozZ.itemSize,4);
  assert.ok(a.castShadow && a.receiveShadow && a.count===0 && a.userData.polomerKola>.3);
  const modrych=stat=>{ const v=tvarVozu('sedan','sedan_a',false,stat); let n=0; for(let i=0;i<v.color.length;i+=4) n+=v.color[i]<10 && v.color[i+2]>60 && v.color[i+2]<90; return n; };
  assert.ok(modrych('CZE')>0);
  assert.equal(modrych('USA'),0);
  // Příprava jde po jednom tvaru a skončí, jakmile krajina zanikne.
  vlozBalik(balik);
  let kolik=0;
  await pripravTvary([{druh:'suv',barva:.2,stari:4},{druh:'male',barva:.2,stari:4}],'CZE',async()=>++kolik<3);
  assert.equal(kolik,3);
  vlozBalik(null);
});

test('Vzor pro přípravu shaderů má stejné vstupy jako skutečné auto a balík k němu není potřeba',()=>{
  const vstupy=sit=>Object.entries(sit.geometry.attributes).map(([jm,a])=>[jm,a.array.constructor.name,a.itemSize,a.normalized,!!a.isInstancedBufferAttribute]).sort();
  const okoli={cas:{value:0},noc:{value:0}};
  vlozBalik(null);
  const vzor=vzorVozu(T,okoli);
  vlozBalik(balik);
  const auto=vuzZModelu(T,{typ:'auto',druh:'sedan',podoba:podobaVozu('sedan',.3),pocet:9,...okoli});
  assert.deepEqual(vstupy(vzor),vstupy(auto));
  assert.equal(vzor.material.customProgramCacheKey(),auto.material.customProgramCacheKey());
  // Síť s místem pro jediný kus překládá karta jinak než síť pro víc kusů.
  assert.ok(vzor.instanceMatrix.count>1 && vzor.castShadow===auto.castShadow && vzor.receiveShadow===auto.receiveShadow);
  vlozBalik(null);
});

// Umělý čas a umělá grafika: scéna si řekne o snímek stejně jako skutečný vykreslovač.
function zkouska() {
  let ted=1000;
  const puvodni=performance.now, scena=new T.Scene(), zkompilovano=[];
  performance.now=()=>ted;
  const grafika={compileAsync:async skupina=>{ zkompilovano.push(...skupina.children); }};
  return {scena,zkompilovano,posun:ms=>{ ted+=ms; },konec:()=>{ performance.now=puvodni; },
    async dobehni(podminka) {
      for(let i=0;i<200 && !podminka();i++) {
        scena.onBeforeRender(grafika,scena,{});
        await new Promise(r=>setTimeout(r,5));
      }
      assert.ok(podminka());
    }};
}
const vzor=()=>new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),1);

test('Výměna začne až po přistání, proběhne jednou na začátku snímku a výpadek nechá kreslené tvary',async()=>{
  const z=zkouska(), deni=[];
  const vrstva=(jm,selze)=>({nacti:async()=>{ deni.push('nacti '+jm); if(selze) throw new Error('odpojeno'); return {jm}; },
    tvary:async(m,volno)=>{ if(await volno()) deni.push('tvary '+jm); },vzory:()=>[vzor()],
    nahraj:async()=>{ deni.push('nahraj '+jm); },vymen:m=>deni.push('vymen '+m.jm)});
  const n=nahrada(T,z.scena,{vada:vrstva('vada',true),dobra:vrstva('dobra')});
  try {
    for(let i=0;i<20;i++) { n.krok(false); z.posun(1000); }
    assert.deepEqual(deni,[],'bez dokreslené krajiny se nic nestahuje');
    n.krok(true); z.posun(900); n.krok(true);
    await new Promise(r=>setTimeout(r,20));
    assert.deepEqual(deni,[],'chvíli po přistání má ještě přednost hra');
    z.posun(400); n.krok(true);
    assert.equal(n.stav.vada,'nacita');
    await z.dobehni(()=>n.stav.dobra==='pripraveno');
    assert.equal(n.stav.vada,'kreslene');
    assert.match(n.stav.chyba,/odpojeno/);
    assert.deepEqual(deni,['nacti vada','nacti dobra','tvary dobra','nahraj dobra'],'síť se mění jen v kroku, ne uprostřed snímku');
    assert.equal(model('dobra').jm,'dobra');
    assert.equal(model('vada'),null);
    n.krok(true); n.krok(true);
    assert.deepEqual(deni.filter(d=>d.startsWith('vymen')),['vymen dobra']);
    assert.equal(n.stav.dobra,'hotovo');
    assert.equal(n.stav.dobraMs,21300);
    // Sousední výřez vzniká, dokud první ještě žije: vymění hned a bez stahování.
    const soused=nahrada(T,z.scena,{dobra:vrstva('dobra')});
    soused.krok(false);
    assert.equal(soused.stav.dobra,'hotovo');
    assert.equal(deni.filter(d=>d==='nacti dobra').length,1);
    soused.zrus();
    // Za letu vymění už při stavbě, v dalším kousku práce, a první krok na to nečeká.
    const predem=nahrada(T,z.scena,{dobra:vrstva('dobra')}), prace=predem.predem(), vymen=()=>deni.filter(d=>d==='vymen dobra').length, pred=vymen();
    prace.next();
    assert.equal(vymen(),pred);
    assert.ok(prace.next().done);
    assert.equal(predem.stav.dobra,'hotovo');
    predem.krok(false);
    assert.equal(vymen(),pred+1);
    predem.zrus();
  } finally { n.zrus(); z.konec(); }
});

test('Úsporný režim nic nestáhne a odchod z místa výměnu zruší',async()=>{
  const z=zkouska(), deni=[];
  const vrstva={nacti:async()=>{ deni.push('nacti'); return {uvolni:()=>deni.push('uvolni')}; },tvary:async()=>{},vzory:()=>[vzor()],vymen:()=>deni.push('vymen')};
  try {
    globalThis.document={documentElement:{classList:{contains:t=>t==='uspora'}}};
    const a=nahrada(T,z.scena,{auta:vrstva});
    a.krok(true); z.posun(2000); a.krok(true);
    assert.equal(a.stav.auta,'vypnuto');
    a.zrus();
    delete globalThis.document;
    const b=nahrada(T,z.scena,{auta:vrstva});
    b.krok(true); z.posun(2000); b.krok(true);
    await new Promise(r=>setTimeout(r,0));
    b.zrus();
    await new Promise(r=>setTimeout(r,40));
    assert.deepEqual(deni.filter(d=>d!=='uvolni'),['nacti']);
    assert.notEqual(b.stav.auta,'hotovo');
    // Po odchodu z posledního výřezu se uvolní i obrázky v grafické kartě.
    const c=nahrada(T,z.scena,{auta:vrstva});
    c.krok(true); z.posun(2000); c.krok(true);
    await z.dobehni(()=>c.stav.auta==='pripraveno');
    c.krok(true);
    const pred=deni.filter(d=>d==='uvolni').length;
    c.zrus();
    assert.equal(deni.filter(d=>d==='uvolni').length,pred+1);
  } finally { delete globalThis.document; z.konec(); }
});

test('Každý tvar i pohyb má v dokumentaci původ, autora a licenci a hra autory uvede, jen když modely ukazuje',()=>{
  const popis=readFileSync(new URL('../docs/planeta-zivot.md',import.meta.url),'utf8'), radky=popis.split('\n').filter(r=>r.startsWith('| `'));
  const pred=zdrojeModelu({auta:'nacita',lide:'kreslene'}), [[auta,odkaz],[lide]]=zdrojeModelu({auta:'hotovo',lide:'hotovo'});
  assert.deepEqual([pred,zdrojeModelu(undefined),zdrojeModelu({auta:'hotovo',lide:'nacita'}).length],[[],[],1]);
  for(const jm of Object.keys(balik.hlava.auta)) {
    const r=radky.find(r=>r.split('|')[1].includes('`'+jm+'`'));
    assert.ok(r,`${jm} nemá v dokumentaci původ`);
    const [,,model,autor]=r.split('|').map(v=>v.replace(/ \(Max-5532\)/,'').trim());
    assert.match(model,/^\[.+\]\(https:\/\/sketchfab\.com\/3d-models\/[0-9a-f]{32}\)$/,jm);
    assert.ok(auta.includes(autor),`${jm}: hra neuvádí autora ${autor}`);
  }
  for(const jm of ['Egunoff','ACCAD','CC BY 3.0','100STYLE','CC BY 4.0']) assert.ok(lide.includes(jm) && popis.includes(jm),jm);
  assert.match(auta,/CC BY 4\.0/);
  const kotva=decodeURIComponent(odkaz.split('#')[1]);
  assert.ok(popis.split('\n').some(r=>/^#+ /.test(r) && r.replace(/^#+ /,'').toLowerCase().replaceAll(' ','-')===kotva),`odkaz míří na ${kotva}`);
});

test('Tabulka leží tam, kde ji měl původní model, u dodávky na levých zadních dveřích',()=>{
  vlozBalik(balik);
  for(const [druh,jm] of [['dodavka','dodavka_a'],['sedan','sedan_a']]) {
    const v=tvarVozu(druh,jm,false,'CZE'), zad=balik.hlava.auta[jm].spz[1], cekany=zad[3]||0, x=[];
    // Bílé pole tabulky má jedinou barvu, kterou nic jiného na autě nemá.
    for(let i=0;i<v.color.length/4;i++) if([209,209,201].every((b,j)=>v.color[4*i+j]===b) && v.position[3*i+2]>0) x.push(v.position[3*i]);
    const stred=(Math.min(...x)+Math.max(...x))/2;
    assert.ok(x.length>=4 && Math.abs(stred-cekany)<.05,`${jm}: ${x.length} rohů, střed ${stred} místo ${cekany}`);
  }
  assert.ok(balik.hlava.auta.dodavka_a.spz[1][3]<-.3);
});
