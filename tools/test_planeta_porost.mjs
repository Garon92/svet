// node tools/test_planeta_porost.mjs
import assert from 'node:assert/strict';
import { glad, radekTIFF } from '../assets/planeta/glad.js';
import { porost, spojPorost } from '../assets/planeta/porost.js';
import { trava } from '../assets/planeta/vegetace.js';

function svet(size) {
  return { size, step:8, origin:[14.42,50.08], heights:new Float32Array(size**2).fill(20),
    meta:{}, cover:new Uint8Array(size**2) };
}

const d = svet(4);
d.cover.set([0,10,41,95,101,102,80,10,0,0,0,0,0,0,0,0]);
d.heights[7] = -1;
spojPorost(d, [25,47,48,125,32,32,32,32,250,241,244,148,4,13,22,44],
   [10,10,50,30,10,10,10,10,10,0,0,0,0,0,0,50]);
assert.deepEqual([...d.cover],[10,10,41,95,101,102,80,10,10,60,40,10,60,20,30,50]);
assert.deepEqual([...d.koruny],[3,25,27,3,0,0,0,0,0,0,0,27,0,0,0,0]);
assert.deepEqual(d.meta,{porost:true,worldcover:true,pocetKorun:5});

// Pár zasněžených políček je světlá střecha nebo štěrk, ledovec jich má tisíce.
for (const [pocet, bila] of [[150,false],[250,true]]) {
  const h = svet(20), k = new Uint8Array(400).fill(30);
  h.cover.fill(30).fill(0,0,10);
  k.fill(70,0,pocet);
  spojPorost(h,undefined,k);
  assert.deepEqual([h.cover[0],h.cover[pocet-1],h.cover[399]],bila ? [70,70,30] : [60,30,30]);
}
// Sníh, který zná už mapa, zůstane i v malém kousku.
const jamka = svet(4);
jamka.cover.fill(70);
spojPorost(jamka,undefined,new Uint8Array(16).fill(70));
assert.ok(jamka.cover.every(v=>v===70));
// Mokřad bez rostlin je solná nebo bahnitá pláň, porostlý zůstane mokřadem.
const slanisko = svet(2);
slanisko.cover.fill(90);
spojPorost(slanisko,undefined,[60,90,30,0]);
assert.deepEqual([...slanisko.cover],[103,90,30,90]);

// Syntetická řádka TIFF. Opakování posledního kódu rozšiřuje slovník
// o dosud neviděné heslo a přejde přes hranici 9/10 bitů.
function strip(v) {
  const b = new Uint8Array(1024);
  let poz = 0, sirka = 9;
  function zapis(k) {
    for (let i=sirka-1;i>=0;i--,poz++) b[poz>>3] |= (k>>i & 1) << (7-(poz&7));
  }
  zapis(256);
  zapis(v);
  let n=1;
  for (let delka=2;delka+n<=40000;delka++) {
    zapis(delka+256);
    if (delka===254) sirka++;
    n+=delka;
  }
  while (n++<40000) zapis(v);
  zapis(257);
  return b.slice(0, Math.ceil(poz/8));
}
const radek = radekTIFF();
const test = strip(44);
assert.ok(radek(test).every(v=>v===44));
assert.throws(()=>radek(test.slice(0,-8)));

const hlavicka = new DataView(new ArrayBuffer(230));
hlavicka.setUint32(0,0x002a4949,true);
hlavicka.setUint32(4,8,true);
hlavicka.setUint16(8,18,true);
for (const [j,[k,v]] of [[256,40000],[257,40000],[258,8],[259,5],[273,160230],
    [277,1],[278,1],[279,230],[317,1]].entries()) {
  const i = 10+j*12;
  hlavicka.setUint16(i,k,true);
  hlavicka.setUint16(i+2,4,true);
  hlavicka.setUint32(i+4,40000,true);
  hlavicka.setUint32(i+8,v,true);
}
const vzorek = svet(7);
vzorek.origin=[179.99999,0];
const vysledek = await glad(vzorek,async (url,zacatek,delka)=>{
  if (!zacatek) return new Uint8Array(hlavicka.buffer);
  if (zacatek>=320230) {
    const b = new Uint8Array(delka);
    const v = url.endsWith('180W.tif') ? 29 : 44;
    for (let i=0;i<delka;i+=test.length) b.set(strip(v),i);
    return b;
  }
  const b = new DataView(new ArrayBuffer(delka));
  for (let i=0;i<delka;i+=4) b.setUint32(i,zacatek<160230 ? test.length :
    320230 + (delka-i-4)/4*test.length,true);
  return new Uint8Array(b.buffer);
});
assert.deepEqual([...vysledek],Array(7).fill([44,44,44,44,29,29,29]).flat());

const sit = globalThis.fetch;
let pocet=0;
globalThis.fetch = async ()=>{pocet++;return new Response('není rozsah',{status:200});};
try {
  const d = svet(321);
  await porost(d,false);
  d.meta.zaloha = true;
  await porost(d);
  assert.equal(pocet,0);
  d.meta.zaloha = false;
  await porost(d);
  assert.equal(pocet,4);
  assert.equal(d.meta.porostBajty,0);
  assert.ok(d.cover.every(v=>v===0));
  assert.equal(d.koruny,undefined);
} finally { globalThis.fetch=sit; }
const trs = trava({pas:'step'});
assert.equal(trs.index.count,18);
assert.ok(trs.attributes.position.array.every(Number.isFinite));
assert.ok(trs.attributes.uv.array.every(v=>v>=0 && v<=1));
console.log('Porost – GLAD TIFF, datová hranice, ESA, výšky korun, tráva a omezení sítě OK');
