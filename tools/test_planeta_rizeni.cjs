// Skutečný start z glóbu. Bez přesouvání postavy zvenčí a bez úprav odpovědí serveru.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const dotyk=!!process.env.DOTYK;
  const b=process.env.WEBKIT ? await webkit.launch() : await chromium.launch(process.platform==='darwin' ?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']} :
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:dotyk?{width:390,height:844}:{width:1400,height:850},hasTouch:dotyk,reducedMotion:'reduce'});
  const chyby=[];
  p.on('pageerror',e=>chyby.push(String(e)));
  p.on('console',m=>{if(m.type()==='error' && /shader|THREE|WebGL/i.test(m.text()))chyby.push(m.text());});
  const klik=s=>dotyk?p.tap(s):p.click(s);
  const cti=()=>p.locator('#zp').evaluate(d=>d.mereni);
  const cekej=(k,ano=true)=>p.waitForFunction(([k,a])=>Boolean(document.querySelector('#zp').mereni[k])===a,[k,ano],{timeout:8000});
  const vyfot=async j=>{if(process.env.PLANETA_FOTO) await p.screenshot({path:process.env.PLANETA_FOTO+'/'+(dotyk?'mobil-':'pc-')+j+'.jpg',quality:92});};
  try {
    await p.goto((process.env.PLANETA_URL||'http://127.0.0.1:8000/')+'?test=1',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.globus?.map?.loaded());
    await p.evaluate(()=>window.globus.map.jumpTo({center:[-87.91784,43.05343],zoom:18.55,bearing:0,pitch:0}));
    await klik('.pristani-start');
    await p.waitForFunction(()=>{const m=document.querySelector('#zp')?.mereni;return m?.startMs && !m.uvod && m.celkem && m.celkem===m.hotovo;},null,{timeout:65000});
    const m=await cti();
    console.log('Start',m.vrstvy.parkoviste,m.vrstvy.stani,m.autoPobliz,m.smer,m.x,m.z);
    await vyfot('start');
    await klik('.zp-pomoc');
    assert.match(await p.innerText('.zp-obsah'),/Řízení auta/);
    const puvod='[data-povel="puvod"]';
    assert.equal(await p.innerText(puvod+' kbd'),'M');
    await vyfot('napoveda');
    await klik(puvod);
    assert.ok((await cti()).puvod);
    await klik('.zp-legenda');
    await cekej('autoPobliz');
    const prepni=()=>dotyk?klik('.zp-auto'):p.keyboard.press('e');
    await prepni();
    await cekej('ridi');
    const od=await cti();
    await vyfot('auto');
    await klik('.zp-den');
    await klik('[data-hodina="23"]');
    await klik('.zp-potvrd');
    await p.waitForFunction(()=>document.querySelector('#zp').mereni.hodina===23);
    await p.waitForTimeout(360);
    await vyfot('svetla');
    await klik('.zp-oci');
    await p.waitForTimeout(320);
    await vyfot('sedadlo');
    await klik('.zp-oci');
    let palec;
    if(dotyk) {
      const r=await p.locator('.zp-palec').boundingBox();
      palec=await p.context().newCDPSession(p);
      await palec.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.5,y:r.y+6}]});
    } else await p.keyboard.down('w');
    await p.waitForFunction(()=>Math.abs(document.querySelector('#zp').mereni.kmh)>4,null,{timeout:6500});
    await p.waitForTimeout(510);
    if(dotyk) await palec.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await p.keyboard.up('w');
    const po=await cti();
    console.log('Jízda',po.kmh,Math.hypot(po.x-od.x,po.z-od.z));
    assert(Math.hypot(po.x-od.x,po.z-od.z)>.12);
    await vyfot('jede');
    await prepni();
    await cekej('ridi',false);
    await cekej('autoPobliz');
    await prepni();
    await cekej('ridi');
    await prepni();
    await cekej('ridi',false);
    await klik('.zp-raketa');
    await cekej('leti');
    if(dotyk) await klik('.zp-rychle');
    else await p.keyboard.down('Shift');
    await p.keyboard.down('e');
    await p.waitForFunction(()=>document.querySelector('#zp').mereni.vyska>35);
    await p.keyboard.up('e');
    await p.keyboard.down('w');
    await p.waitForFunction(()=>document.querySelector('#zp').mereni.rychlost>119);
    await p.keyboard.up('w');
    console.log('Jetpack', (await cti()).vyska);
    if(dotyk) for(const [width,height] of [[320,600],[740,360],[540,360],[820,1180]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(320);
      await vyfot('let'+width);
      const prekryti=await p.locator('#zp').evaluate(d=>{
        const prvky=[...d.querySelectorAll('.zp-horni > *, .zp-dolni button, .zp-palec')].filter(e=>e.offsetWidth);
        return prvky.filter(e=>{const r=e.getBoundingClientRect();
          return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}).map(e=>e.className);
      });
      assert.deepEqual(prekryti,[],width+'px');
    }
    await klik('.zp-horni .zp-zpet');
    assert.deepEqual(chyby,[]);
  } catch(e) {console.error(chyby.slice(0,2));await vyfot('chyba');throw e;}
  finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
