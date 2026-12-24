// Delší průchod hrou na síti, mimo CI. Spouštět postupně, bez paralelního stahování.
// PLANETA_FOTO=/tmp/zabery PLANETA_URL=http://127.0.0.1:8000/ node tools/test_planeta_krajiny.cjs [jména...]
// Volitelně PLANETA_OD a PLANETA_DO indexují interval od 0 včetně, do konce bez posledního.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const mista=[
  ['amaz',-60.145,-2.613,85],
  ['prales',-59.948,-2.956,175],
  ['ladronka',14.35705,50.07857,85],
  ['ladronkav',14.3644,50.0787,263],
  ['ovocny',14.35401,50.077973,83],
  ['petrin',14.4003,50.08456,262],
  ['ves',14.27292,48.9687,270],
  ['tyn',14.421,50.0873,76],
  ['peking',116.39075,39.9147,0],
  ['chram',116.40658,39.88292,0],
  ['most',14.4111,50.08637,90],
  ['viden',16.36244,48.2062,0],
  ['park',-73.97,40.779,30],
  ['kena',36.4185,-0.772,235],
  ['ulicka',4.8937,52.3744,85],
  ['reka',-60.024,-3.108,30],
  ['kochi',76.242,9.9655,30],
  ['tokio',139.704,35.691,20],
  ['lima',-77.0546,-12.044,0],
  ['bali',115.272,-8.45,0],
  ['pole',15.135,50.01,45],
  ['teren',116.3909,39.9134,348],
  ['brno',16.608,49.191,94],
  ['hq',15.8326,50.2094,258],
  ['vesnice',14.187,49.09,310],
  ['litomysl',16.3104,49.8728,40],
  ['kopec',15.739,50.735,115],
  ['tatry',20.155,49.1959,200],
  ['krakov',19.9371,50.0616,179],
  ['berlin',13.3777,52.5162,98],
  ['pariz',2.295,48.874,0],
  ['londyn',-0.1267,51.50783,3],
  ['fjord',7.2065,62.1005,115],
  ['helsinky',24.953,60.169,28],
  ['island',-19.51,63.5333,25],
  ['faroe',-6.772,62.009,197],
  ['alpy',7.658,45.983,38],
  ['benatky',12.338,45.434,10],
  ['rim',12.492,41.889,314],
  ['barcelona',2.1744,41.402,247],
  ['lisabon',-9.136,38.708,230],
  ['atheny',23.725,37.972,36],
  ['bukurest',26.097,44.43,80],
  ['istanbul',28.977,41.006,82],
  ['kyjev',30.522,50.45,88],
  ['jeruzalem',35.232,31.776,103],
  ['amman',35.934,31.954,75],
  ['dubaj',55.275,25.195,85],
  ['indie',78.041,27.172,18],
  ['dilli',77.225,28.612,64],
  ['kathmandu',85.307,27.704,117],
  ['everest',86.9253,27.988,263],
  ['gobi',103.68,42.71,80],
  ['ulan',106.917,47.919,357],
  ['hk',114.17,22.298,90],
  ['korea',126.977,37.5765,3],
  ['kyoto',135.78,34.967,170],
  ['fuji',138.73,35.363,218],
  ['hanoj',105.852,21.029,220],
  ['ryze',103.78,22.29,100],
  ['bangkok',100.493,13.751,30],
  ['singapur',103.864,1.281,227],
  ['borneo',117.8,4.981,336],
  ['jakarta',106.827,-6.175,310],
  ['sibir',105.75,62.52,25],
  ['nairobi',36.822,-1.288,278],
  ['masai',35.2,-1.47,224],
  ['kilimanjaro',37.35,-3.06,50],
  ['zanzibar',39.189,-6.162,68],
  ['addis',38.757,9.015,110],
  ['nil',31.229,30.045,310],
  ['giza',31.137,29.977,0],
  ['sahara',12.76,25.5,145],
  ['marrakes',-7.99,31.625,185],
  ['dakar',-17.443,14.676,162],
  ['lagos',3.399,6.45,-5],
  ['kongo',22.39,-1.19,74],
  ['viktoria',25.852,-17.924,174],
  ['namib',15.32,-24.735,75],
  ['kapsko',18.421,-33.925,105],
  ['baobaby',44.42,-20.25,36],
  ['rio',-43.165,-22.955,190],
  ['sao',-46.655,-23.562,245],
  ['peru',-72.545,-13.164,41],
  ['kolumbie',-74.076,4.597,60],
  ['iguazu',-54.436,-25.695,283],
  ['buenos',-58.373,-34.608,0],
  ['andy',-70.66,-33.442,88],
  ['patagonie',-73.03,-49.34,130],
  ['atacama',-68.23,-22.91,263],
  ['jungle',-73.15,-3.69,262],
  ['mexiko',-99.133,19.432,8],
  ['yucatan',-88.567,20.682,135],
  ['havana',-82.35,23.135,178],
  ['miami',-80.13,25.781,163],
  ['chicago',-87.622,41.882,314],
  ['seattle',-122.341,47.609,232],
  ['sf',-122.478,37.819,17],
  ['utah',-109.58,38.687,65],
  ['kanon',-112.111,36.06,11],
  ['les',-119.59,37.746,200],
  ['kanada',-115.57,51.176,30],
  ['quebec',-71.207,46.813,0],
  ['gronsko',-51.741,64.174,132],
  ['aljaska',-149.91,61.217,314],
  ['hawai',-157.829,21.28,218],
  ['sydney',151.215,-33.858,0],
  ['melbourne',144.967,-37.817,252],
  ['uluru',131.036,-25.345,211],
  ['cairns',145.773,-16.92,71],
  ['daintree',145.43,-16.16,215],
  ['auckland',174.763,-36.845,77],
  ['fjords',167.92,-44.668,56],
  ['fiji',178.43,-18.14,227],
  ['tahiti',-149.57,-17.54,115],
  ['times',-73.985263,40.7578496,299.18],
  ['empire',-73.9854538,40.7488348,119.12],
  ['san',-122.4144308,37.7929584,170.96],
  ['wtc',-74.0091473,40.7108301,212.65],
  ['kampa',14.411496,50.086487,102],
  ['vit',14.399289,50.09046,60],
  ['kostel',14.752168,50.16636,105],
  ['rada',14.747774,50.16308,9],
  ['sid',14.341296,50.048756,130],
  ['jez',14.75399,50.16825,311],
  ['pevnina',14.75765,50.16906,19],
  ['vlak',14.76876,50.17204,57],
  ['mostek',14.750274,50.16634,354],
  ['amster',4.90308,52.36891,110],
  ['letna',14.42007,50.0968,145],
  ['svaty',14.40033,50.09033,5],
  ['japon',138.84232,35.42249,231],
  ['polana',20.178,49.12,319],
  ['ande',-70.632,-33.442,85],
  ['pristav',14.75776,50.1697,37],
  ['antarktida',166.668,-77.845,98],
];
const cil=process.env.PLANETA_FOTO;
const url=process.env.PLANETA_URL || 'http://127.0.0.1:8000/';
const nazvy=process.argv.slice(2);
const seznam=nazvy.length?mista.filter(m=>nazvy.includes(m[0])):mista.slice(+(process.env.PLANETA_OD||0),+(process.env.PLANETA_DO||mista.length));

// Čte zprávy workeru před odesláním dat do GPU. Žádné úpravy mapy ani souřadnic.
function kontrola(){
  const WorkerPuvodni=window.Worker;
  window.Worker=class extends WorkerPuvodni {
    constructor(url,opts){
      super(url,opts);
      if(!String(url).includes('/planeta/svet.js')) return;
      const test={chyby:[],dilu:0,stromy:0,naLouce:0,velke:0,travniku:0,les:0,mosty:0,
        palmy:0,liany:0,krovi:0,vysokaTrava:0,kmeny:[]};
      const moduly=Promise.all(['spad','prostor'].map(jm=>import(String(url).replace('/svet.js','/'+jm+'.js'))));
      // Břeh vede přesněji než osmimetrová mřížka povrchů, rozhoduje proto skutečná hloubka vody.
      window.stromyVeVode=async()=>{
        const [{hloubkaVody},{povrch}]=await moduly, voda=hloubkaVody(this.data), teren=povrch(this.data);
        return test.kmeny.filter(([x,z])=>voda ? voda(x,z)>.25 : teren(x,z)<-.05).length;
      };
      this.addEventListener('message',({data:d})=>{
        const over=(ok,n)=>{if(!ok && !test.chyby.includes(n))test.chyby.push(n);};
        if(d.druh==='chyba'){test.chyby.push(d.chyba);return;}
        if(d.druh==='zaklad'){
          window.vyrez=test;
          this.data=d.data;
          const {domy,trasy,heights,kod,size,step}=d.data;
          this.druhy={...d.data.oblast?.stromy,...d.data.oblast?.dalsiStromy};
          for(const prehled of [d.data.pohori,d.data.predhuri]){
            if(prehled) over(prehled.pole.length===prehled.n**2 && prehled.pole.every(Number.isFinite),'obzor');
          }
          over(heights.every(Number.isFinite),'výšky');
          over(d.teren.body.every(Number.isFinite) && d.teren.barvy.every(Number.isFinite),'terén');
          over(domy.every(b=>Number.isFinite(b.y) && Number.isFinite(b.min) && b.y>=b.min),'budovy');
          for(const c of trasy) if(c.niveleta){
            test.mosty++;
            over(c.niveleta.length===c.p.length && c.niveleta.every(v=>Number.isFinite(v) && v>0),'mosty');
          }
          test.travniku=kod.filter(t=>t===30||t===41).length;
          test.les=kod.filter(t=>t===10||t===95).length;
          test.stredVyska=heights[(heights.length-1)/2];
          test.stred=kod[(kod.length-1)/2]||0;
          this.pokryv=(x,z)=>kod[Math.round(x/step)+size*Math.round(z/step)+(size**2-1)/2];
        }
        if(d.druh==='dil'){
          test.dilu++;
          for(const a of [d.body,d.normaly,d.uv,d.les,d.detailZeme]) if(a) {
            for(let i=0;i<a.length;i++) if(!Number.isFinite(a[i])){over(false,'vrcholy');break;}
          }
          if(d.detail) for(let j=0;j<d.les.length;j+=7) {
            const x=d.les[j],z=d.les[j+2];
            const typ=d.les[j+5];
            if(typ===2 || x*x+z*z>10000) continue;
            if(typ===7) { test.vysokaTrava++; continue; }
            if(typ===5) { test.krovi++; continue; }
            if(typ===6) test.liany++;
            if(this.druhy?.[typ]==='palma') test.palmy++;
            test.stromy++;
            if(d.les[j+3]>.85) test.velke++;
            const t=this.pokryv(x,z);
            if(t===30) test.naLouce++;
            // Na dlažbě strom stát smí, koruny na náměstích dokládá výšková mapa vegetace.
            test.kmeny.push([x,z]);
          }
        }
      });
    }
  };
}
async function testuj(browser,seznam){
  const chyby=[];
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});
  p.on('pageerror',e=>chyby.push(e.message));
  p.on('console',m=>{ if(m.type()==='error' && /shader|THREE|WebGL/i.test(m.text())) chyby.push(m.text()); });
  // Vývojový náhled z externích PMTiles nemá být na veřejné doméně ani v sériovém testu.
  await p.route('**/overturemaps-extras-*/**',r=>r.abort());
  await p.goto(url+'?test=1',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.globus?.map?.loaded());
  await p.evaluate(kontrola);
  const cti=()=>p.locator('#zp').evaluate(d=>d.mereni);
  const vysledky=[];
  try{
    for(const [id,x,y,smer] of seznam){
      chyby.length=0;
      const foto=async pohled=>{
        if(cil) await p.screenshot({path:path.join(cil,id+'-'+pohled+'.jpg'),quality:83});
      };
      try{
        await p.evaluate(([x,y,a])=>{window.vyrez=null;globus.map.jumpTo({center:[x,y],zoom:18.55,bearing:a,pitch:0});},[x,y,smer]);
        await p.click('.pristani-start');
        await p.waitForFunction(()=>{
          const m=document.querySelector('#zp')?.mereni;
          return m?.startMs>0 && !m.uvod && m.celkem>0 && m.hotovo===m.celkem;
        },null,{timeout:40000});
        await p.keyboard.press('c');
        await p.mouse.move(1,1);
        await p.waitForTimeout(650);
        const m=await cti();
        // Tři uložené výpravy mají pevný počátek a hráče na lokálním posunu.
        if(m.misto==='online') assert.ok(Math.abs(m.origin[0]-x)<.00001 && Math.abs(m.origin[1]-y)<.00001);
        else {
          const {zMapy}=await import('../assets/planeta/prostor.js');
          const [a,b]=zMapy(m.origin,[x,y]);
          assert.ok(Math.hypot(m.x-a,m.z-b)<1.2,`Přistání mimo vybraný bod o ${Math.hypot(m.x-a,m.z-b)} m`);
        }
        assert.ok(Number.isFinite(m.vyska) && m.vyska>=-.002);
        const rez=await p.evaluate(()=>window.vyrez);
        assert.ok(rez?.dilu>0);
        const veVode=await p.evaluate(()=>window.stromyVeVode());
        if(veVode) rez.chyby.push('strom ve vodě: '+veVode);
        delete rez.kmeny;
        await foto('zem');
        await p.keyboard.press('v');
        await p.keyboard.down('w');
        await p.waitForTimeout(m.leti?160:560);
        await p.keyboard.up('w');
        await foto('oci');
        const po=await cti();
        const posun=Math.hypot(po.x-m.x,po.z-m.z);
        assert.ok(Number.isFinite(posun) && posun<30);
        if(!po.leti) await p.keyboard.press('j');
        await p.keyboard.down('e');
        try {
          await p.waitForFunction(()=>document.querySelector('#zp').mereni.vyska>=44,null,{timeout:5200});
        }catch{ /* Podchod má strop. Nízký průlet zaznamenáme ke kontrole. */ }
        await p.keyboard.up('e');
        await p.mouse.move(470,250);await p.mouse.down();await p.mouse.move(470,434,{steps:5});await p.mouse.up();
        await p.waitForTimeout(260);
        await foto('vys');
        const letadlo=await cti();
        assert.ok(Number.isFinite(letadlo.vyska) && letadlo.vyska>=-.002);
        const zaznam={id,x,y,ms:m.startMs,fps:po.fps,odZeme:m.stoji,zaloha:m.zaloha,
          chuze:+posun.toFixed(2),vyska:+letadlo.vyska.toFixed(2),...m.vrstvy,...rez,chyby:chyby.concat(rez.chyby)};
        console.log(JSON.stringify(zaznam));
        vysledky.push(zaznam);
      }catch(e){
        const zaznam={id,x,y,chyby:chyby.concat(e.message.slice(0,350))};
        console.log(JSON.stringify(zaznam)); vysledky.push(zaznam);
      }finally{
        for(const k of ['e','w']) await p.keyboard.up(k);
        if(await p.locator('#zp').count()){
          if(!await p.locator('.zp-horni .zp-zpet').isVisible()) await p.keyboard.press('c');
          await p.click('.zp-horni .zp-zpet',{timeout:5000});
          await p.waitForSelector('#zp',{state:'detached'});
        }
      }
    }
  }finally{await p.close();}
  return vysledky;
}

(async()=>{
  assert.ok(seznam.length);
  if(cil) fs.mkdirSync(cil,{recursive:true});
  const browser=await chromium.launch(process.platform==='darwin'?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const vysledky=[];
  try{
    for(let i=0;i<seznam.length;i+=12) vysledky.push(...await testuj(browser,seznam.slice(i,i+12)));
    const selhani=vysledky.filter(m=>m.chyby.length);
    assert.deepEqual(selhani.map(m=>m.id),[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
