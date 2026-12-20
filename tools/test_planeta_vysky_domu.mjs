import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { vyskyDomu, obyvatelstvo } from '../assets/planeta/vysky-domu.js';

const SEVER=89.09208317767352, ZAPAD=-180.00041593133002;
const dx=.0008333333300325358, dy=.0008333333299793211;
// Přesně na křížení 4 dlaždic GHSL.
const origin=[ZAPAD+410*512*dx,SEVER-209*512*dy];

function hlavicka(pop) {
  const b = Buffer.alloc(1400);
  b.writeUInt32LE(0x002b4949,0);
  b.writeUInt32LE(8,4);
  b.writeBigUInt64LE(200n,8);
  b.writeBigUInt64LE(19n,200);
  let i=208;
  for (const [k,v] of [[256,432002],[257,213822],[258,pop?64:32],[259,8],[277,1],
     [317,1],[322,512],[323,512],[324,pop?2826:4416],[325,pop?2825162:2826752],
     [339,3],[33550,1000],[33922,1040]]) {
    b.writeUInt16LE(k,i);
    b.writeUInt16LE(k===324?16:4,i+2);
    b.writeBigUInt64LE(k===324||k===325?352792n:1n,i+4);
    b.writeBigUInt64LE(BigInt(v),i+12);
    i+=20;
  }
  b.writeDoubleLE(dx,1000);
  b.writeDoubleLE(dy,1008);
  b.writeDoubleLE(ZAPAD,1064);
  b.writeDoubleLE(SEVER,1072);
  return b;
}

test('GHSL – přechody mezi bloky, offsety nad 4 GiB, částečný přenos, jednotky i chyba',async t=>{
  const prvni=5e9;
  const puvodni = globalThis.fetch;
  t.after(()=>{globalThis.fetch=puvodni;});
  let rezim, pocet=0;
  const vysky=[8,12,16,20].map(v=>deflateSync(Buffer.from(new Float32Array(512**2).fill(v).buffer)));
  const obyv=deflateSync(Buffer.from(new Float64Array(512**2).fill(10).buffer));
  globalThis.fetch = async (url,opt)=>{
    pocet++;
    assert.equal(opt.credentials,'omit');
    const pop = url.includes('ghs-pop');
    const p = pop?2826:4416, d=pop?2825162:2826752;
    const [,od,do_] = opt.headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number);
    const n = do_-od+1;
    const blok = k => pop ? obyv : vysky[(k%844)%2 + (Math.floor(k/844)%2)*2];
    let b=Buffer.alloc(n);
    if (!od) b=hlavicka(pop);
    else if (od>=prvni) b=blok((od-prvni)/10000);
    else if (od>=d) {
      for (let i=0;i<n;i+=4) b.writeUInt32LE(rezim==='limit'?1700000:blok((od-d+i)/4).length,i);
    } else {
      for (let i=0;i<n;i+=8) b.writeBigUInt64LE(BigInt(prvni+10000*(od-p+i)/8),i);
    }
    return new Response(b,{status:rezim==='cela'?200:206,headers:{
      'content-length':String(b.length), etag:rezim==='zmena'?String(pocet):'jedna-verze',
    }});
  };
  const h=await vyskyDomu(origin);
  assert.equal(pocet,7);
  assert.deepEqual([h(-50,-50),h(50,-50),h(-50,50),h(50,50)],[12,8,20,16]);
  assert.ok(h.bajty<1599000);
  const p=await obyvatelstvo(origin);
  const plocha=dx*dy*111320**2*Math.cos(origin[1]*Math.PI/180);
  assert.ok(Math.abs(p(0,0)-10e6/plocha)<1e-6);
  for (rezim of ['limit','cela','zmena']) {
    pocet=0;
    assert.equal(await vyskyDomu(origin),undefined);
    assert.equal(pocet,3);
  }
  pocet=0;
  assert.equal(await obyvatelstvo([0,90]),undefined);
  assert.equal(pocet,0);
});
