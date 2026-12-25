// Geometrie bez WebGL. Kontroly přímo používají generátor i výšky hry.
import assert from './tvrzeni.mjs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Color } from '../assets/vendor/three-187/three.core.js';
import { povrch, indexBudov, meze } from '../assets/planeta/prostor.js';
import { oblast } from '../assets/planeta/oblasti.js';
import { lzeZastresit, postavDomy, rozdelPruh } from '../assets/planeta/domy.js';

function blizko(a,b,eps = .00001) {
  assert.ok(Math.abs(a-b) < eps, a + ' se liší od ' + b);
}

test('Průřez cesty se shoduje s trojúhelníky svahu i přes hřeben', () => {
  const size = 25, step = 8;
  const heights = Array.from({length:size*size}, (_,i) => 4 + Math.sin(i*3.1)*3);
  const h = povrch({size, step, heights});
  for (const smer of [0, Math.PI/4, -Math.PI/4, .124, 1.18, 2.92]) {
    const u = Math.cos(smer), v = Math.sin(smer);
    const pruh = [[-44,-4],[44,-4],[44,4],[-44,4]].map(([x,z]) => [x*u-z*v, x*v+z*u, x,z]);
    let plocha = 0;
    rozdelPruh(pruh, step, p => {
      for (let i=2; i<p.length; i++) {
        const [[x,z],[a,b],[c,d]] = [p[0],p[i-1],p[i]];
        const trojuhelnik = ((a-x)*(d-z)-(b-z)*(c-x))/2;
        assert.ok(trojuhelnik >= -1e-8);
        plocha += trojuhelnik;
        blizko(h((x+a+c)/3,(z+b+d)/3), (h(x,z)+h(a,b)+h(c,d))/3);
      }
      for (const [x,z,r,s] of p) {
        blizko(x,r*u-s*v);
        blizko(z,r*v+s*u);
      }
    });
    blizko(plocha,88*8);
  }
});

test('Valba víceúhelníku drží cestovatele na každém dílu v obou detailech', () => {
  const obrys = [[-5,-2],[0,-4],[5,-2],[5,1],[0,4],[-5,1]];
  assert.ok(!lzeZastresit([[-4,-4],[4,-4],[4,-1],[-1,-1],[-1,4],[-4,4]],0,0));
  for (const p of [obrys, [...obrys].reverse()]) {
    assert.ok(lzeZastresit(p,0,0));
    const d = { ...meze(p), stit:true, min:-1.5, vyska:9.6, y:9.6, styl:.15, p };
    const h = indexBudov([d]);
    for (const detail of [false,true]) {
      const strecha = [];
      postavDomy([d],[],oblast([76,10],'kochi'),detail,(x,y,z,barva,u) => {
        if (u < -1000) strecha.push([x,y,z]);
      },hex => new Color(hex),()=>0);
      assert.equal(strecha.length,3*p.length);
      for (let i=0; i<strecha.length; i+=3) {
        const [x,y,z] = [0,1,2].map(j=>(strecha[i][j]+strecha[i+1][j]+strecha[i+2][j])/3);
        blizko(y,h(x,z));
      }
    }
  }
});

test('Fort Kochi – asfalt na hlavní ulici vystupuje 48 mm nad terén', async () => {
  const puvodni = globalThis.fetch;
  globalThis.fetch = async url => new Response(await readFile(url));
  globalThis.self = {};
  let odpoved;
  globalThis.postMessage = data => { odpoved = data; };
  try {
    await import('../assets/planeta/svet.js?test-cesta');
    await self.onmessage({data:{id:'kochi'}});
    assert.equal(odpoved.druh,'zaklad',odpoved.chyba);
    const h = povrch(odpoved.data);
    for (const detail of [true,false]) {
      await self.onmessage({data:{druh:'dil',x:-1,z:0,detail}});
      assert.equal(odpoved.druh,'dil',odpoved.chyba);
      const {uv,body,predmety} = odpoved, vjezdy = predmety.filter(p => p.druh==='vjezd');
      let pocet = 0;
      for (let i=0; i<uv.length; i+=6) {
        // Asfalt mívají i vjezdy k domům. Ty leží o dva milimetry výš než ulice.
        if (Math.abs(uv[i]+3) > .251 || vjezdy.some(p => i/6>=p.od && i/6<p.do)) continue;
        const k = i*1.5;
        const [x,y,z] = [0,1,2].map(j => (body[k+j]+body[k+j+3]+body[k+j+6])/3);
        blizko(y-h(x,z),.048,.0001);
        pocet++;
      }
      assert.ok(pocet>30);
      assert.equal(uv.some((v,i)=>i%2===0 && v===-10),detail);
    }
  } finally {
    globalThis.fetch = puvodni;
    delete globalThis.self;
    delete globalThis.postMessage;
  }
});

test('Volné přistání v koutě u zdi začne o pár kroků dál, na dvoře se nepohne', async () => {
  const size=321, svet=async (spawn,i)=>{
    const p=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    const data={ origin:[14.421,50.0873], size, step:8, waterLevel:0, heights:Array(size*size).fill(2), cover:Array(size*size).fill(50),
      spawn, dopad:{smer:0}, roads:[], areas:[], buildings:[{id:1,p:p(-14,-14,-.5,14),h:10},{id:2,p:p(-.5,-14,14,-.5),h:10}] };
    const puvodni=globalThis.fetch; let odpoved;
    globalThis.fetch=async()=>new Response(JSON.stringify(data)); globalThis.self={}; globalThis.postMessage=d=>{ odpoved=d; };
    try {
      await import(`../assets/planeta/svet.js?test-kout${i}`);
      await self.onmessage({data:{id:'test'}});
      assert.equal(odpoved.druh,'zaklad',odpoved.chyba);
      return odpoved.data.spawn;
    } finally { globalThis.fetch=puvodni; delete globalThis.self; delete globalThis.postMessage; }
  };
  const [x,z]=await svet([0,0],1);
  assert.ok(x>1.2 && z>1.2 && Math.hypot(x,z)<8,`${x} ${z}`);
  assert.deepEqual(await svet([8,8],2),[8,8]);
});

test('Mobiliář pouze zblízka, bez dvojníka přes hranici dílu, mimo vodu a dům', async () => {
  const size=321, voda=(160+10)*size+170;
  const heights=Array(size*size).fill(2);
  heights[voda]=-1;
  const data = { origin:[14.421,50.0873], size, step:8, waterLevel:0, heights,
    cover:Array(size*size).fill(50), spawn:[0,0], roads:[], areas:[],
    buildings:[{id:1,p:[[36,36],[44,36],[44,44],[36,44]],h:10}],
    vybaveni:[{x:.2,z:5,druh:'bollard'}, {x:9,z:5,druh:'waste_basket'},
      {x:12,z:5,druh:'bus'}, {x:15,z:5,druh:'bicycle_parking'},
      {x:-.2,z:5,druh:'bollard'}, {x:40,z:40,druh:'bus'}, {x:80,z:80,druh:'bus'}] };
  const puvodni = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(data));
  globalThis.self = {};
  let odpoved;
  globalThis.postMessage = d => { odpoved=d; };
  try {
    await import('../assets/planeta/svet.js?test-mobiliar');
    await self.onmessage({data:{id:'test'}});
    assert.equal(odpoved.druh,'zaklad',odpoved.chyba);
    async function dil(x,detail) {
      await self.onmessage({data:{druh:'dil',x,z:0,detail}});
      assert.equal(odpoved.druh,'dil',odpoved.chyba);
      return odpoved;
    }
    assert.equal((await dil(-1,true)).body.length,0);
    const {body,uv,predmety: vsechny}=await dil(0,true), rozsahy=vsechny.filter(p=>p.druh!=='plot');
    assert.equal(rozsahy.length,4);
    assert.ok(rozsahy.every((p,i) => p.od < p.do && p.do <= body.length/9 && (!i || rozsahy[i-1].do <= p.od)));
    assert.ok(body.every(Number.isFinite));
    const uZastavky=uv.filter((u,i)=>i%2===0 && u < -14 && u > -17);
    assert.equal(uZastavky.length,24);
    const predmety=body.filter((v,i)=>i%3===0 && v<25);
    for (const x of [.2,9,12,15]) assert.ok(predmety.some(v=>Math.abs(v-x)<1));
    assert.ok(predmety.length < 4*80*3);
    const daleko=await dil(0,false);
    assert.ok(daleko.body.every((v,i)=>i%3!==0 || v>25));
  } finally {
    globalThis.fetch=puvodni;
    delete globalThis.self;
    delete globalThis.postMessage;
  }
});
