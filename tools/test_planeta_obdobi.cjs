// Ovládání v pohledu z ulice, roční období a vítr. Skutečné počasí
// si vyžádá jen ověření METEO=1, základní test používá známou odpověď.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async()=>{
  const dotyk=!!process.env.WEBKIT || !!process.env.DOTYK;
  const b=process.env.WEBKIT ? await webkit.launch() :
    await chromium.launch(process.platform==='darwin' ? { channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist'] } :
      {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:dotyk?{width:390,height:844}:{width:1366,height:768},hasTouch:dotyk,reducedMotion:'reduce'});
    const chyby=[], urls=[];
    p.on('pageerror',e=>chyby.push(String(e)));
    p.on('console',m=>{if(m.type()==='error' && /shader|THREE|WebGL|WebGPU/i.test(m.text()))chyby.push(m.text());});
    p.on('request',req=>{if(req.url().startsWith('https://api.open-meteo.com/') && req.url().includes('cloud_cover')) urls.push(req.url());});
    const klik=s=>dotyk?p.tap(s):p.click(s);
    const foto=async(n)=>{
      if(!process.env.PLANETA_FOTO) return;
      await p.mouse.move(1,1);
      const soubor=(dotyk?'mobil-':'pc-')+n+'.jpg';
      await p.screenshot({path:path.join(process.env.PLANETA_FOTO,soubor),quality:92});
    };
    if(!process.env.METEO) await p.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{
      current:{temperature_2m:6.4,wind_speed_10m:7.6,wind_direction_10m:135,weather_code:61,cloud_cover:84}
    }}));
    const zaklad=process.env.PLANETA_URL || 'http://127.0.0.1:8000/';
    await p.goto(zaklad+'?test=1',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.globus?.map?.loaded());
    await p.evaluate(()=>{globus.map.jumpTo({center:[14.421,50.0873],zoom:18.55,bearing:76,pitch:0});});
    await klik('.pristani-start');
    await p.waitForFunction(()=>{
      const m=document.querySelector('#zp')?.mereni;
      return m?.misto==='online' && m.celkem>0 && m.hotovo===m.celkem && m.uvod===0;
    },null,{timeout:50000});
    const mereni=()=>p.locator('#zp').evaluate(d=>d.mereni);
    await klik('.zp-oci');
    await klik('.zp-den');
    await foto('hodiny');
    assert(await p.locator('.zp-obsah').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    // V chladné části roku se hra sama zeptá na sníh, ale jen s bodem na desetiny stupně.
    const body=()=>urls.map(u=>{const q=new URL(u).searchParams;return q.get('latitude')+','+q.get('longitude');});
    assert(body().length<=1 && body().every(q=>q==='50.1,14.4'),`dotazy před stisknutím: ${body()}`);
    const samo=urls.length;
    await klik('.zp-meteo');
    await p.waitForFunction(()=>document.querySelector('.zp-meteo')?.disabled===false);
    assert.deepEqual(body().slice(samo),['50.09,14.42']);
    const meteo=await p.innerText('.zp-meteo');
    console.log(meteo);
    if(!process.env.METEO) assert.match(meteo,/7.6 m.s/);
    await klik('[data-obdobi=leto]');
    await klik('[data-hodina="12"]');
    await klik('.zp-vyhled');
    await p.waitForTimeout(1400);
    assert(!(await p.locator('.zp-horni').isVisible()));
    assert(await p.locator('.zp-zdroje').isVisible());
    assert.equal((await mereni()).obdobi,'leto');
    await foto('mistni');
    await klik('.zp-vrat-ovladani');
    for(const [hodina,obdobi,nebe] of [[7,'jaro','jasno'],[18,'podzim','dest'],[23,'zima','snih'],[12,'leto','jasno']]){
      await klik('.zp-den');
      await klik('[data-hodina="'+hodina+'"]');
      await klik('[data-obdobi='+obdobi+']');
      await klik('[data-pocasi='+nebe+']');
      await klik('.zp-potvrd');
      await p.waitForFunction(([h,o,n])=>{
        const m=document.querySelector('#zp').mereni;
        return m.hodina===h && m.obdobi===o && m.pocasi===n && !m.meteo;
      },[hodina,obdobi,nebe]);
      if(!dotyk) await p.keyboard.press('c');
      await p.waitForTimeout(1350);
      await foto(obdobi);
      if(!dotyk) await p.keyboard.press('c');
      console.log(obdobi,nebe,(await mereni()).fps,'FPS');
    }
    const pred=await mereni();
    if(pred.vrstvy.ulice && pred.misto==='online') {
      await klik('.zp-misto');
      await klik('.zp-ulice');
      await p.waitForFunction(([x,z])=>{
        const m=document.querySelector('#zp').mereni;
        return m.stoji && !m.leti && Math.hypot(m.x-x,m.z-z)>.3;
      },[pred.x,pred.z]);
      const po=await mereni();
      assert(Math.hypot(po.x-pred.x,po.z-pred.z)<=150.01);
      if(!dotyk) await p.keyboard.press('u');
      await p.waitForTimeout(1400);
      await foto('ulice');
    }
    await klik('.zp-horni .zp-zpet');
    await p.waitForSelector('#zp',{state:'detached'});
    assert.deepEqual(chyby,[]);
    console.log('Výhled, počasí, roční období a návrat v pořádku.');
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
