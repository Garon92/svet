// Ruční test na síti. Osm reprodukovatelných přistání bez seznamu výprav.
// PLANETA_SEED volí sadu. PLANETA_FOTO může být existující složka mimo web.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const staty = require('../data/staty_hruby.json');
const mesta = require('../data/mesta.json').features;
async function body() {
  const {generator,doMapy} = await import('../assets/planeta/prostor.js');
  const {najdi} = await import('../assets/planeta/oblasti.js');
  const los = generator(['prurez',process.env.PLANETA_SEED || '20261220']);
  const list=[];
  for(let i=0;i<4;i++) {
    for(let n=0;n<200;n++) {
      const o=[los()*358-179, Math.asin(los()*1.8-.9)*180/Math.PI];
      if(najdi(staty,o)) { list.push(o); break; }
    }
    const m=mesta[Math.floor(los()*mesta.length)];
    list.push(doMapy(m.geometry.coordinates, (los()-.5)*1400,(los()-.5)*1400));
  }
  return list;
}
(async()=>{
  const soubor = await body();
  const b=await chromium.launch(process.platform==='darwin' ?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']} :
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    const chyby=[];
    p.on('pageerror',e=>chyby.push(e.message));
    p.on('console',m=>{ if(m.type()==='error' && /shader|THREE|WebGL/i.test(m.text())) chyby.push(m.text()); });
    await p.goto((process.env.PLANETA_URL || 'http://127.0.0.1:8000/')+'?test=1',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.globus?.map?.loaded());
    for(const [i,bod] of soubor.entries()){
      await p.evaluate(center=>{globus.map.jumpTo({center,zoom:18,bearing:0,pitch:0});},bod);
      await p.click('.pristani-start');
      await p.waitForFunction(()=>{
        const m=document.getElementById('zp')?.mereni;
        return m && m.startMs>0 && m.uvod===0 && m.celkem>0 && m.hotovo===m.celkem;
      },null,{timeout:50000});
      await p.waitForTimeout(1250);
      const m=await p.locator('#zp').evaluate(d=>d.mereni);
      console.log(JSON.stringify({i,bod,ms:m.startMs,fps:m.fps,zaloha:m.zaloha,...m.vrstvy}));
      assert.ok(m.origin.every((v,k)=>Math.abs(v-bod[k])<.00001));
      assert.ok(!m.zaloha && Number.isFinite(m.vyska) && m.vyska>=0);
      assert.equal(m.vrstvy.domy>=m.vrstvy.overture,true);
      assert.deepEqual(chyby,[]);
      if(process.env.PLANETA_FOTO) await p.screenshot({path:path.join(process.env.PLANETA_FOTO,'vyrez-'+i+'.jpg'),quality:88});
      await p.click('.zp-horni .zp-zpet');
      await p.waitForSelector('#zp',{state:'detached'});
    }
    assert.equal(soubor.length,8);
  } finally { await b.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
