const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const dotyk=!!process.env.DOTYK;
 const b=process.env.WEBKIT?await webkit.launch():await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:dotyk?{width:360,height:800}:{width:1180,height:752},hasTouch:dotyk,reducedMotion:'reduce'});
   const chyby=[];p.on('pageerror',e=>chyby.push(String(e)));
   const klik=s=>dotyk?p.tap(s):p.click(s);
   await p.goto((process.env.PLANETA_URL||'http://127.0.0.1:8000/')+'?test=1',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.globus?.map?.loaded());
   await p.evaluate(()=>globus.map.jumpTo({center:[14.4271,50.081],zoom:18.55,bearing:0,pitch:0}));
   await klik('.pristani-start');
   await p.waitForFunction(()=>{const m=document.querySelector('#zp')?.mereni;return m?.startMs && !m.uvod && m.celkem && m.celkem===m.hotovo;},null,{timeout:108000});
   await klik('.zp-hlas');
   await p.waitForFunction(()=>document.querySelector('#zp').mereni.zvuk);
   await klik('.zp-hlas');
   await p.waitForFunction(()=>!document.querySelector('#zp').mereni.zvuk);
   await p.keyboard.press('w');
   for(const typ of ['pruchod','hriste']){
     if(dotyk){await klik('.zp-pomoc');await klik('[data-povel="okoli"]')}
     else await p.keyboard.press('n');
     const vyber='[data-cil="'+typ+'"]';
     console.log(await p.innerText('.zp-obsah'));
     assert(await p.locator(vyber).isVisible());
     await klik(vyber);
     await p.waitForSelector('.zp-cil',{timeout:14000});
     await p.waitForFunction(t=>document.querySelector('#zp').mereni.cil===t,typ);
     assert.match(await p.innerText('.zp-cil'),/\d+ m|jsi na místě/);
     assert(!(await p.locator('#zp').evaluate(d=>d.mereni.zvuk)));
     if(process.env.PLANETA_FOTO)await p.screenshot({path:process.env.PLANETA_FOTO+'/cil-'+(dotyk?'mobil-':'')+typ+'.jpg',quality:90});
     await klik('.zp-cil');
     await p.waitForSelector('.zp-cil',{state:'hidden'});
   }
   for(const typ of ['pruchod','hriste']){
     const cti=()=>p.locator('#zp').evaluate(d=>d.mereni);
     const od=await cti();
     await p.keyboard.press('n');
     await klik('[data-presun="'+typ+'"]');
     await p.waitForTimeout(1400);
     const u=await cti();
     assert.ok(Math.hypot(u.x-od.x,u.z-od.z)>2 && u.stoji && !u.leti);
     if(process.env.PLANETA_FOTO)await p.screenshot({path:process.env.PLANETA_FOTO+'/na-'+(dotyk?'mobil-':'')+typ+'.jpg',quality:90});
     if(typ==='pruchod'){
       await p.keyboard.down('w');
       await p.waitForFunction(([x,z])=>{
         const m=document.querySelector('#zp').mereni;
         return Math.hypot(m.x-x,m.z-z)>6;
       },[u.x,u.z],{timeout:12000});
       await p.keyboard.up('w');
       if(process.env.PLANETA_FOTO)await p.screenshot({path:process.env.PLANETA_FOTO+'/uvnitr-'+(dotyk?'mobil-':'')+typ+'.jpg',quality:90});
     }
   }
   assert.deepEqual(chyby,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
