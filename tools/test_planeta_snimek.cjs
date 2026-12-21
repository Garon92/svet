// Měříme skutečné snímky po celé herní smyčce, včetně změny rozlišení.
// Analyzátor měří interní signál hry, nepoužívá mikrofon.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const b=process.env.WEBKIT?await webkit.launch():await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1250,height:756},reducedMotion:'reduce',serviceWorkers:'block'});
 p.setDefaultTimeout(92000);
 const chyby=[];p.on('pageerror',e=>chyby.push(String(e)));
 await p.addInitScript(()=>{
   const orig=requestAnimationFrame;
   window.sledovat=false;window.udaje=[];
   const puvodni=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(o,...args){
      if(o===this.context.destination && this instanceof GainNode){
        window.merenyZvuk=this.context.createAnalyser();
        puvodni.call(this,merenyZvuk);
      }
      return puvodni.call(this,o,...args)
   };
   window.vzorek=()=>{
     if(!window.merenyZvuk)return null;
     const a=window.merenyZvuk,x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);
     return {stav:a.context.state,rms:Math.sqrt(x.reduce((s,z)=>s+z*z,0)/x.length)}
   }
   window.requestAnimationFrame=function(fn){
     if(fn.name!=='krok'||!String(fn).includes('grafika.render('))return orig.call(this,fn);
     return orig.call(this,t=>{
       if(!window.sledovat)return fn(t);
       const g=document.querySelector('.zp-svet');if(!g)return fn(t);
       const gl=g.getContext('webgl2'),w=g.width,h=g.height;
       // Stejné nízké FPS jako při náročné scéně. Vykresluje samotná hra.
       window.hodiny=Math.max((window.hodiny||0)+59,t);
       fn(window.hodiny);
       const a=new Uint8Array(4),vz=[];
       for(const y of [.12,.4,.7,.9])for(const x of [.16,.5,.84]){
          gl.readPixels(Math.round(x*g.width),Math.round(y*g.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);
          vz.push(a[0]+a[1]+a[2]);
       }
       udaje.push([g.width,g.height,Math.max(...vz),w!==g.width||h!==g.height]);
       if(udaje.length>=100)window.sledovat=false;
     })
   }
 });
 await p.goto((process.env.PLANETA_URL||'http://127.0.0.1:8000/')+'?test=1',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.globus?.map?.loaded());
 const ver=await p.locator('script[src*="assets/app.js"]').getAttribute('src');console.log(ver);
 await p.evaluate(()=>globus.map.jumpTo({center:[-87.91784,43.05343],zoom:18.55,bearing:0,pitch:0}));
 await p.click('.pristani-start');
 await p.waitForFunction(()=>{const m=document.querySelector('#zp')?.mereni;return m&&m.startMs>0&&!m.uvod&&m.hotovo>0&&m.hotovo===m.celkem},null,{timeout:130000});
 const m=()=>p.locator('#zp').evaluate(d=>d.mereni);
 assert.equal(!!(await m()).zvuk,false);
 await p.keyboard.press('e');
 await p.waitForFunction(()=>document.querySelector('#zp').mereni.ridi && window.vzorek()?.rms>.00001);
 console.log('Vůz',(await m()).motor,await p.evaluate(()=>vzorek()));
 await p.keyboard.down('s');await p.waitForTimeout(1250);await p.keyboard.up('s');
 console.log('Couvání',(await m()).kmh,(await m()).stupen,(await m()).otacky,await p.evaluate(()=>vzorek()));
 await p.keyboard.down('Space');await p.waitForTimeout(800);await p.keyboard.up('Space');
 await p.evaluate(()=>{window.sledovat=true;});
 await p.setViewportSize({width:1190,height:716});
 await p.waitForFunction(()=>udaje.length>=100,null,{timeout:85000});
 const data=await p.evaluate(()=>({pocet:udaje.length,cerne:udaje.filter(a=>!a[2]).length,zmeny:udaje.filter(a=>a[3]).length}));
 console.log(data);
 assert.equal(data.cerne,0);
 assert.ok(data.zmeny>0);
 await p.keyboard.press('z');
 await p.waitForFunction(()=>!document.querySelector('#zp').mereni.zvuk);
 await p.keyboard.press('w');await p.waitForTimeout(510);
 assert.equal((await m()).zvuk,false);
 await p.click('.zp-hlas');
 await p.waitForFunction(()=>document.querySelector('#zp').mereni.zvuk && window.vzorek()?.rms>.00001);
 assert.deepEqual(chyby,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
