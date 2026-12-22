// node --test tools/test_planeta_vodopady.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../assets/vendor/three-187/three.module.js';
import { VODOPADY, POPISY } from '../assets/planeta/vodopady-data.js';
import { hrana, vuciHrane, drahaVody, pripravVodopady, postavVodopady, vyhlidkaVodopadu, hodinaVodopadu } from '../assets/planeta/vodopady.js';
import { vodopady } from '../assets/planeta/vodopady-kresba.js';
import { pripravSpad, hloubkaVody, sitToku } from '../assets/planeta/spad.js';
import { povrch } from '../assets/planeta/prostor.js';

const atlas = JSON.parse(fs.readFileSync(new URL('../data/vodopady.json',import.meta.url))).features;
const N = 321, STEP = 8, uzel = (x,z) => Math.round(x/STEP)+160+N*(Math.round(z/STEP)+160);

// Řeka teče od severu k jihu a mapa výšek její útes rozmazala do 96 m svahu.
function krajina({ vyska=50, sirka=60, origin=[10,50], spad=true }={}) {
  const heights = new Float32Array(N*N), cover = new Uint8Array(N*N).fill(30);
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
    const x = (i-160)*STEP, z = (j-160)*STEP, k = i+j*N;
    const svah = Math.min(1,Math.max(0,(z+48)/96));
    heights[k] = 20+vyska*(1-svah)-.004*(z+1280)+6+.02*Math.max(0,Math.abs(x)-sirka/2);
    if (Math.abs(x)<=sirka/2) cover[k] = 80;
  }
  return { origin, size:N, step:STEP, heights, cover, waterLevel:0, meta:{ spad }, oblast:{ pas:'mirne' } };
}
const naHrane = (data,vic={}) => Object.assign(data,{ vodopadyMapy:[{ x:0, z:0, nazev:'Zkušební vodopád', vyska:50, sirka:60, ...vic }] });
function postav(data) {
  pripravVodopady(data);
  if (data.meta.spad) pripravSpad(data);
  const teren = povrch(data), voda = hloubkaVody(data);
  return { data, teren, voda, sit:postavVodopady(data,teren,voda) };
}

test('Každý vodopád z atlasu má v krajině svou hranu i větu', () => {
  assert.equal(VODOPADY.length,atlas.length);
  for (const { properties:p, geometry:{ coordinates:[lon,lat] } } of atlas) {
    const v = VODOPADY.find(q=>q.nazev===p.n);
    assert.ok(v,p.n);
    assert.equal(POPISY[p.n],p.z,p.n);
    const dal = Math.hypot((v.bod[0]-lon)*111320*Math.cos(lat*Math.PI/180),(v.bod[1]-lat)*111320);
    assert.ok(dal<600,`${p.n}: bod v atlasu je ${Math.round(dal)} m od hrany`);
    assert.ok(v.stupne.length>0 && v.stupne.length<5,p.n);
    for (const s of v.stupne) {
      assert.ok(s.p.length>1 && s.p.flat().every(Number.isFinite),p.n);
      assert.ok(s.v>4 && s.v<900 && s.sila>0 && s.sila<=1,p.n);
      if (s.nahore!=null && s.dole!=null) assert.ok(s.nahore-s.dole>4,p.n);
      const { body, delka } = hrana(s.p);
      assert.ok(delka>3 && delka<2500,p.n);
      for (const b of body) assert.ok(Math.abs(Math.hypot(b.nx,b.nz)-1)<1e-6,p.n);
    }
  }
});

test('Voda padá vpravo od směru, kterým je hrana zapsaná', () => {
  const h = hrana([[0,0],[40,0]]);
  assert.ok(Math.abs(h.body[3].nz-1)<1e-9 && Math.abs(h.body[3].nx)<1e-9);
  const po = vuciHrane(h,20,15), nad = vuciHrane(h,20,-15), bok = vuciHrane(h,60,0);
  assert.ok(po.t>14 && nad.t<-14 && po.bok===0);
  assert.ok(bok.bok>19 && bok.bok<21);
});

test('Pád trvá tak dlouho jako ve skutečnosti', () => {
  const body = drahaVody(()=>-500,0,300,200), dole = body.find(b=>b[1]<=-45);
  assert.ok(Math.abs(dole[2]-Math.sqrt(2*45/9.81))<.16,`${dole[2]} s`);
  // Odpor vzduchu rychlost zastropuje, voda nepadá čím dál rychleji.
  const konec = body.at(-1), pred = body.at(-11);
  assert.ok((pred[1]-konec[1])/(konec[2]-pred[2])<31);
  // Na svahu voda neproletí zemí a sjede až dolů.
  const svah = d => Math.max(-60,-1.6*d), klouze = drahaVody(svah,0,60,60);
  assert.ok(klouze.every(([d,y])=>y>=svah(d)));
  assert.ok(klouze.at(-1)[1]<-50);
});

test('Rozmazaný svah dostane zpátky svislou stěnu a nic kolem se nezboří', () => {
  const data = naHrane(krajina()), pred = Float32Array.from(data.heights);
  pripravVodopady(data);
  assert.equal(data.vodopady.length,1);
  const h = data.heights, skok = h[uzel(0,-8)]-h[uzel(0,16)];
  assert.ok(pred[uzel(0,-8)]-pred[uzel(0,16)]<15);
  assert.ok(skok>40,`skok jen ${skok.toFixed(1)} m`);
  assert.ok(h.every(Number.isFinite));
  // Daleko od hrany zůstane mapa výšek beze změny.
  for (const [x,z] of [[0,-400],[0,400],[500,0],[-700,900]]) assert.equal(h[uzel(x,z)],pred[uzel(x,z)]);
  assert.ok(data.bezStromu.length>0);
});

test('Mezi horní a dolní hladinou nezůstane šikmá řeka', () => {
  const { data } = postav(naHrane(krajina()));
  const { body, pole } = sitToku(data);
  let nejvic = 0;
  for (let i=0;i<pole.length;i+=3) {
    const y = [0,1,2].map(j=>body[pole[i+j]*3+1]);
    nejvic = Math.max(nejvic,Math.max(...y)-Math.min(...y));
  }
  assert.ok(nejvic<3.5,`trojúhelník hladiny má spád ${nejvic.toFixed(1)} m`);
  // Voda nad hranou i pod ní zůstala.
  assert.ok(data.hloubky[uzel(0,-40)]>0 && data.hloubky[uzel(0,60)]>0);
});

test('Padající voda navazuje na řeku nahoře i dole', () => {
  const { data, teren, voda, sit } = postav(naHrane(krajina()));
  const { body, tok, druh, pole, mlha, predmety } = sit;
  for (const a of [body,tok,druh,mlha]) assert.ok(a.length>0 && a.every(Number.isFinite));
  assert.ok(pole.every(i=>i<body.length/3));
  assert.equal(tok.length/4,body.length/3);
  assert.equal(predmety[0].nazev,'Zkušební vodopád');
  assert.equal(predmety[0].od,0);
  assert.equal(predmety[0].do,pole.length/3);
  const s = data.vodopady[0].stupne[0], hladina = (x,z)=>teren(x,z)+voda(x,z);
  assert.ok(Math.abs(s.vrch-hladina(0,-24))<1.5,`${s.vrch} ${hladina(0,-24)}`);
  assert.ok(Math.abs(s.pata-hladina(0,60))<2.5,`${s.pata} ${hladina(0,60)}`);
  // Hustota v krajích i na konci pěny klesne k nule, síť proto nemá ostrý okraj.
  for (let i=0;i<tok.length;i+=4) assert.ok(tok[i+2]>=0 && tok[i+2]<=1 && tok[i+3]>=0 && tok[i+3]<=1.01);
});

test('Vyhlídka ukáže vodopád, nestojí ve vodě a má slunce za zády', () => {
  const { data, teren, voda } = postav(naHrane(krajina()));
  // U vodopádu, který zná jen mapa, musí hráč mířit skoro přesně na něj.
  const nic = { stavba:()=>false, voda:()=>false };
  assert.ok(vyhlidkaVodopadu(data,teren,nic));
  assert.equal(vyhlidkaVodopadu(data,teren,nic,[0,220]),undefined);
  data.vodopady[0].zMapy = false;
  assert.ok(vyhlidkaVodopadu(data,teren,nic,[0,220]));
  const mokro = (x,z)=>voda(x,z)>0;
  const v = vyhlidkaVodopadu(data,teren,{ stavba:()=>false, voda:mokro });
  assert.ok(v.videt>.6);
  assert.ok(v.vzlet || !mokro(v.x,v.z));
  assert.ok(v.z>10,'stojí nad hranou');
  const cil = Math.atan2(-v.x,v.z);
  assert.ok(Math.abs(cil-v.smer)<.25);
  assert.ok(v.hodina>=8 && v.hodina<=17);
  // Daleko od vodopádu začíná hráč tam, kde přistál.
  assert.equal(vyhlidkaVodopadu(data,teren,{ stavba:()=>false, voda:mokro },[900,900]),undefined);
});

test('Vyhlídka nestojí za domem ani na lávce se zábradlím', () => {
  const { data, teren } = postav(naHrane(krajina())), nic = { stavba:()=>false, voda:()=>false };
  const volna = vyhlidkaVodopadu(data,teren,nic);
  // Dům těsně před nejlepším místem i lávka přes něj hráče posunou jinam.
  const dum = (x,z) => Math.abs(x-volna.x)<9 && z<volna.z-2 && z>volna.z-12;
  const zaDomem = vyhlidkaVodopadu(data,teren,{ ...nic, stavba:dum });
  assert.ok(Math.hypot(zaDomem.x-volna.x,zaDomem.z-volna.z)>4);
  const primo = { stavba:dum, voda:()=>false }, dx = Math.sin(zaDomem.smer), dz = -Math.cos(zaDomem.smer);
  for (let r=1;r<24;r++) assert.ok(!primo.stavba(zaDomem.x+dx*r,zaDomem.z+dz*r),`dům ${r} m před hráčem`);
  data.roads = [{ most:true, trida:'path', p:[[volna.x-40,volna.z],[volna.x+40,volna.z]] }];
  assert.ok(Math.abs(vyhlidkaVodopadu(data,teren,nic).z-volna.z)>=7);
});

test('Posunutá mapa výšek o vodopád nepřipraví, řeka mu dá šířku', () => {
  // Bod leží 70 m nad hranou. Známá výška pomůže najít útes, bez ní nic nehádáme.
  const vedle = naHrane(krajina(),{ z:-70, sirka:undefined });
  pripravVodopady(vedle);
  const s = vedle.vodopady[0].stupne[0], stred = s.body[s.body.length>>1];
  // Rozmazaný svah sahá od −48 do 48 m, hrana musí ležet v něm a skoro celá výška pod ní.
  assert.ok(Math.abs(stred.z)<48 && Math.abs(stred.x)<8,`${stred.x} ${stred.z}`);
  assert.ok(s.vyska>38,`skok ${s.vyska}`);
  assert.ok(s.delka>34 && s.delka<64,`šířka ${s.delka}`);
  const nezname = naHrane(krajina({ vyska:12 }),{ z:-70, vyska:undefined, sirka:undefined });
  pripravVodopady(nezname);
  assert.ok(!nezname.vodopady?.length);
  // Níž položené jezírko vedle řeky hranu nerozšíří.
  const jezirko = naHrane(krajina(),{ sirka:undefined });
  for (let z=-80;z<=80;z+=STEP) for (let x=40;x<=120;x+=STEP) { jezirko.cover[uzel(x,z)] = 82; jezirko.heights[uzel(x,z)] -= 14; }
  pripravVodopady(jezirko);
  assert.ok(jezirko.vodopady[0].stupne[0].delka<64);
});

test('Jeden vodopád zapsaný v mapě víckrát se nezdvojí, pojmenovaný má přednost', () => {
  const data = krajina();
  data.vodopadyMapy = [{ x:-20, z:4 },{ x:18, z:2, nazev:'Dvojitý', vyska:50 },{ x:-30, z:0, nazev:'Dvojitý', vyska:50 }];
  pripravVodopady(data);
  assert.deepEqual(data.vodopady.map(v=>v.nazev),['Dvojitý']);
});

test('Pěšinu po svislé stěně hra přeruší, most nechá celý', () => {
  const data = naHrane(krajina({ sirka:0 }),{ sirka:30 });
  const pesina = { trida:'path', w:1.6, p:[[4,-200],[4,200]] }, most = { trida:'path', most:true, p:[[-6,-200],[-6,200]] };
  data.roads = [pesina,most];
  pripravVodopady(data);
  const casti = data.roads.filter(t=>!t.most), teren = povrch(data);
  assert.ok(casti.length===2 && casti.every(t=>t.w===1.6 && t.p.length>1));
  assert.equal(casti[0].p[0][1],-200);
  assert.equal(casti[1].p.at(-1)[1],200);
  assert.deepEqual(data.roads.find(t=>t.most),most);
  for (const { p } of casti) for (let i=1;i<p.length;i++) {
    const kroku = Math.ceil(Math.abs(p[i][1]-p[i-1][1])/4);
    for (let j=0;j<kroku;j++) {
      const z = p[i-1][1]+(p[i][1]-p[i-1][1])*(j+.5)/kroku;
      assert.ok(Math.abs(teren(4,z+2)-teren(4,z-2))<9,`stěna u z ${z.toFixed(0)}`);
    }
  }
});

test('Hodinu volíme tak, aby vodopád nebyl v protisvětle', () => {
  // Stěna obrácená k východu má slunce dopoledne, k západu odpoledne.
  for (const lat of [50,-18,5,-43]) {
    assert.ok(hodinaVodopadu([0,lat],1,0,5,'mirne')<11.5);
    assert.ok(hodinaVodopadu([0,lat],-1,0,5,'mirne')>12.5);
  }
});

test('Mapa pozná vodopád jen tam, kde se terén opravdu láme', () => {
  const rovina = krajina({ vyska:0 });
  naHrane(rovina,{ vyska:undefined });
  pripravVodopady(rovina);
  assert.ok(!rovina.vodopady?.length);
  // Vodopád z atlasu mapa nezdvojí a u pólu ani v záloze se nic nehledá.
  const polarni = naHrane(krajina({ origin:[0,89] }));
  pripravVodopady(polarni);
  assert.equal(polarni.vodopady,undefined);
  const zaloha = naHrane(krajina());
  zaloha.meta.zaloha = true;
  pripravVodopady(zaloha);
  assert.equal(zaloha.vodopady,undefined);
});

test('Kresba sdílí světlo s oblohou a tříšť nepřekáží při poznávání', () => {
  const { sit } = postav(naHrane(krajina()));
  const scena = new T.Scene(), uniformy = { cas:{ value:0 }, sun:{ value:new T.Vector3(0,1,0) } };
  vodopady(scena,{ vodopady:sit },uniformy);
  const [voda,trist] = scena.children;
  assert.equal(voda.userData.druh,'vodopad');
  assert.equal(voda.material.uniforms.sun,uniformy.sun);
  assert.equal(trist.geometry.instanceCount,sit.mlha.length/8);
  assert.equal(voda.material.depthWrite || trist.material.depthWrite,false);
  const nalezene = [];
  new T.Raycaster(new T.Vector3(0,30,200),new T.Vector3(0,0,-1)).intersectObject(trist,false,nalezene);
  assert.equal(nalezene.length,0);
  // Krajina bez vodopádu nic nepřidá.
  const prazdna = new T.Scene();
  vodopady(prazdna,{},uniformy);
  assert.equal(prazdna.children.length,0);
});
