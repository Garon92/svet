// Spouštět zvlášť proti výchozí a nové verzi na PLANETA_URL.
// Kamera stojí v místě snímku. Při střetu s domem ji neposuneme „na hezčí místo“.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {boky,rozhled}=require('./planeta_vyhledy.cjs');
const otocit=!!process.env.ROZHLED;
const d=process.env.PLANETA_FOTO, slozka=d+'/'+process.argv[2], pouze=process.argv.slice(3);
const vyber=JSON.parse(fs.readFileSync(d+'/vzorek.json')), sady=new Set(vyber.map(k=>k.sada));
const mimo=fs.existsSync(d+'/vyjimky.json')?JSON.parse(fs.readFileSync(d+'/vyjimky.json')):{};
fs.mkdirSync(slozka,{recursive:true});
(async()=>{
 const b=process.env.WEBKIT?await webkit.launch():await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let chyby=0;
 try{
 const kontext=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block'});
 if(process.env.PEVNE)await require('./planeta_opakovani.cjs').obnov(kontext,d,vyber,process.env.PLANETA_URL);
 let vynechano=0;
 await kontext.route('https://api.panoramax.xyz/api/search*',async r=>{
    try {
      const response=await r.fetch(), json=await response.json();
      const f=json.features;
      json.features=f.filter(q=>!sady.has(q.collection));
      vynechano+=f.length-json.features.length;
      await r.fulfill({response,json});
    } catch {await r.abort().catch(()=>{})}
 });
 await kontext.route('**/planeta/hra.js*',async r=>{
    const response=await r.fetch(),src=await response.text();
    const s=src.replace('scena.add(postava.model);','scena.add(postava.model); window.dataFoto=data;window.osvit=stav;window.hrac=fyzika;')
      .replace('svet.krok(model.position, kamera.position,',`if(window.foto){
        const {x,z,y,tilt,roll,heading,fov}=window.foto, rad=Math.PI/180;
        model.visible=false;
        kamera.rotation.set(tilt*rad,-heading*rad,roll*rad,'YXZ');
        kamera.position.set(x,y,z);
        kamera.fov=2*Math.atan(Math.tan(fov*rad/2)/kamera.aspect)/rad;
        kamera.updateProjectionMatrix();
      }
      svet.krok(model.position, kamera.position,`);
    assert(s.includes('window.foto'));await r.fulfill({response,body:s});
 });
 let p;
 for(const k of vyber){
   if(Object.hasOwn(mimo,k.key))continue;
   if(pouze.length?!pouze.includes(k.key):k.kontrola!==!!process.env.KONTROLA)continue;
   const uhly=process.env.PEVNE?[k,...boky(k)]:otocit?rozhled(k):process.env.BOKY?boky(k):[k];
   if(uhly.every(q=>fs.existsSync(slozka+'/'+q.key+'.json')&&!process.env.ZNOVU))continue;
   try{
    vynechano=0;
    const err=[];
    if(!p){
      p=await kontext.newPage();p.setDefaultTimeout(75000);
      if(process.env.PEVNE)p.on('console',m=>{if(m.text().includes('Chyba workeru'))console.log(m.text())});
      p.on('pageerror',e=>{p.chyba=String(e);console.log(String(e))});
      p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE/i.test(m.text())) {p.chyba=m.text();console.log(m.text().slice(-800))}});
      await p.goto(process.env.PLANETA_URL+'?test=1',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.globus?.map?.loaded());
      console.log(await p.locator('script[src*="assets/app.js"]').getAttribute('src'));
    }
    await p.setViewportSize({width:960,height:Math.round(960*k.ratio)});
    await p.evaluate(({lon,lat,heading})=>{window.foto=null;window.stromyTest?.clear();globus.map.jumpTo({center:[lon,lat],zoom:18.55,bearing:heading,pitch:0})},k);
    await p.click('.pristani-start');
    await p.waitForFunction(()=>{const m=document.querySelector('#zp')?.mereni;return m&&m.startMs>0&&!m.uvod&&m.hotovo>0&&m.hotovo===m.celkem},null,{timeout:process.env.PEVNE?30000:125000});
    const m=await p.locator('#zp').evaluate(d=>d.mereni);
    assert(!m.zaloha);
    await p.keyboard.press('c');await p.mouse.move(1,1);
    const detaily=await p.evaluate(async k=>{
      const {zMapy}=await import('./assets/planeta/prostor.js');
      const [x,z]=zMapy(dataFoto.origin,[k.lon,k.lat]);
      const obdobi=['zima','jaro','leto','podzim'][Math.floor(((+k.datum.slice(5,7)+(k.lat<0?6:0))%12)/3)];
      Object.assign(osvit,{hodina:k.hour,plyne:false,volba:'jasno',obdobi});
      const {povrch}=await import('./assets/planeta/prostor.js');
      const teren=povrch(dataFoto)(x,z);
      const {povrchCesty}=await import('./assets/planeta/meritko.js');
      const silnice=povrchCesty(dataFoto);
      const chodnik=Math.max(teren+silnice(x,z),silnice.most(x,z),0);
      const strop=hrac.zem(x,z);
      const kolize=strop>chodnik+2;
      const y=(kolize?chodnik:strop)+k.height;
      Object.assign(hrac.p,{x,z,y,smer:k.heading*Math.PI/180,leti:true,vyska:k.height,stoji:false});
      window.foto={...k,x,z,y};
      const stromy=window.stromyTest ? [...window.stromyTest.values()].flat() : undefined;
      return {x,z,y,obdobi,kolize,strop,meta:dataFoto.meta,stromy};
    },k);
    const {vectorLoaded,vectorTiles}=detaily.meta;
    assert.ok(vectorTiles && vectorTiles===vectorLoaded,
      'Chybí část mapy ('+vectorLoaded+'/'+vectorTiles+'). Záběr po výpadku zopakuj.');
    for(const kamera of uhly){
      await p.evaluate(k=>{Object.assign(window.foto,{heading:k.heading,tilt:k.tilt,roll:k.roll});
        window.hrac.p.smer=k.heading*Math.PI/180;},kamera);
      await p.waitForTimeout(otocit && kamera!==uhly[0]?760:1700);
      const soubor=slozka+'/'+kamera.key;
      await p.screenshot({path:soubor+'.jpg',quality:94});
      if(process.env.PEVNE)assert.ok(detaily.stromy && detaily.meta.fototest,'Nejsou použita zmrazená data');
      if(p.chyba)err.push(p.chyba);
      assert.deepEqual(err,[]);
      fs.writeFileSync(soubor+'.json',JSON.stringify({kamera,vynechano,vrstvy:m.vrstvy,origin:m.origin,...detaily}));
    }
    console.log(k.key,detaily.x,detaily.z,detaily.y,vynechano);
    await p.keyboard.press('c');await p.click('.zp-horni .zp-zpet');await p.waitForSelector('#zp',{state:'detached'});
   }catch(e){console.error(k.key,String(e).slice(-600));chyby++;await p?.close();p=null}
 }
 }finally{await b.close()}
 if(chyby)process.exitCode=1;
})().catch(err=>{console.error(err);process.exit(1)})
