// Snímky hry kolmo dolů, z výšky a ze země pro srovnání se skutečným snímkem.
// PLANETA_URL  adresa webu (výchozí místní server na portu 8000)
// PLANETA_FOTO složka pro výstup, vždy mimo repozitář
// node tools/test_planeta_shora.cjs <varianta> [klíč…]   LETECKY=1 zapne snímky, VYKON=1 měří rychlost
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs');
const {prohlizec,stranka:otevri,pristan:pristanNa,opust,hotovo,postav,kolmo}=require('./planeta-zaber.cjs');
const letecky=process.env.LETECKY==='1'?1:0, hodina=+(process.env.HODINA||12);
const varianta=process.argv[2], pouze=process.argv.slice(3), vykon=process.env.VYKON==='1';
assert(process.env.PLANETA_FOTO && varianta,'Chybí PLANETA_FOTO nebo název varianty.');
const slozka=process.env.PLANETA_FOTO+'/'+varianta;
const mista=JSON.parse(fs.readFileSync(__dirname+'/planeta-shora.json')).filter(m=>!pouze.length||pouze.includes(m.klic));
fs.mkdirSync(slozka,{recursive:true});

const stranka=b=>otevri(b,{letecky,hodina}), pristan=(p,m)=>pristanNa(p,m.bod);
const uloz=(soubor,url)=>fs.writeFileSync(slozka+'/'+soubor,Buffer.from(url.slice(url.indexOf(',')+1),'base64'));
// Hra čeká na veřejné služby jen krátce. Porovnávají se jen úplná přistání,
// jinak by výpadek serveru vypadal jako změna vzhledu.
async function pristanUplne(p,m){
  for(let pokus=0;;pokus++){
    await pristan(p,m);
    const chybi=await p.evaluate(cesko=>{
      const {meta,oblast}=window.shora.data, stav=document.getElementById('zp').mereni.letecky;
      return [cesko&&!meta?.ortofoto&&'ortofoto',!oblast.snimky.druzice&&'druzice',!meta?.worldcover&&'worldcover',
        !meta?.vectorLoaded&&'mapa',(stav?.chyb>0||stav?.chybDruzice>0)&&'letecky'].filter(Boolean);
    },!!m.cesko);
    if(!chybi.length||pokus===3)return chybi;
    await opust(p);
    await p.waitForTimeout(1500);
  }
}

async function vyfot(p,m){
  const chybi=await pristanUplne(p,m);
  const {y,strop}=await postav(p);
  const zaklad=await p.evaluate(()=>{
    const {data}=window.shora;
    const {size,step,heights,hloubky}=data, s=(size-1)/2;
    const voda=(x,z)=>{const i=Math.round(x/step)+s,j=Math.round(z/step)+s;
      return i<0||j<0||i>=size||j>=size?0:+(heights[i+j*size]<=0||hloubky?.[i+j*size]>0);};
    const maska=(n,strana)=>Array.from({length:n},(_,j)=>Array.from({length:n},(_,i)=>
      voda(((i+.5)/n-.5)*strana,((j+.5)/n-.5)*strana)).join('')).join('');
    const stred=data.pohori&&(data.pohori.n-1)/2;
    const daleko=(x,z)=>{ if(Math.max(Math.abs(x),Math.abs(z))<1270||!stred) return voda(x,z);
      const q=data.pohori; return +(q.pole[Math.round(x/q.krok+stred)+q.n*Math.round(z/q.krok+stred)]-data.waterLevel<=.5); };
    return {origin:data.origin,meta:data.meta,pocetDomu:data.domy.length,
      voda400:maska(200,400),voda4000:Array.from({length:250},(_,j)=>Array.from({length:250},(_,i)=>daleko((i+.5)*16-2000,(j+.5)*16-2000)).join('')).join(''),
      domy:data.domy.filter(d=>d.x1>-200&&d.x0<200&&d.z1>-200&&d.z0<200)
        .map(d=>({p:d.p,diry:d.diry,vyska:d.vyska,barva:d.krytina,posun:d.naklon&&d.naklon.map(v=>v*(d.vyska+(d.hreben||0)*.4))}))};
  });
  await p.waitForTimeout(1200);
  await p.waitForFunction(hotovo,null,{timeout:120000});
  await p.waitForTimeout(1300);
  uloz(m.klic+'-shora400.png',await kolmo(p,400,Math.max(250,strop-y+60)));
  uloz(m.klic+'-shora4000.png',await kolmo(p,4000,3000));
  for(const [nazev,vyska,sklon] of [['vzduch',97,-20],['zem',1.65,0]]) for(const smer of [0,90,180,270]){
    await p.evaluate(([y,smer,sklon])=>{window.pohledShora={x:0,y,z:0,smer:smer*Math.PI/180,sklon:sklon*Math.PI/180}},[y+vyska,smer,sklon]);
    await p.waitForTimeout(260);
    uloz(m.klic+'-'+nazev+smer+'.jpg',await p.evaluate(()=>window.shora.snimek(960,540)));
    // Kde je v záběru krajina za výřezem a jak je daleko: zelená = vzdálenost po 400 m.
    if(nazev==='vzduch')uloz(m.klic+'-maska'+smer+'.png',await p.evaluate(()=>window.shora.snimek(960,540,null,(scena,T)=>{
      let sit; scena.traverse(o=>{if(o.userData.druh==='obzor')sit=o});
      const puvodni=sit.material, znacka=new T.MeshBasicMaterial({fog:false,toneMapped:false});
      znacka.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 kde;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkde=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader='varying vec3 kde;\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor=vec4(1.,min(1.,distance(kde,cameraPosition)/102000.),1.,1.);');
      };
      sit.material=znacka;
      return ()=>{sit.material=puvodni;znacka.dispose()};
    })));
  }
  // Koruny vznikají až po dílech, jejich místa proto čteme z hotové scény.
  zaklad.stromy=await p.evaluate(()=>{
    const pole=[], {T,scena,pocatek}=window.shora, m=new T.Matrix4(), v=new T.Vector3();
    scena.traverse(o=>{
      if(!o.isInstancedMesh||o.userData.druh!=='strom')return;
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m); v.setFromMatrixPosition(m.premultiply(o.matrixWorld)).add(pocatek);
        if(Math.abs(v.x)<194&&Math.abs(v.z)<194)pole.push([v.x,v.z].map(q=>+q.toFixed(1)));
      }
    });
    return pole;
  });
  const mereni=await p.evaluate(()=>{const {vrstvy,startMs,letecky}=document.getElementById('zp').mereni;return {vrstvy,startMs,letecky}});
  fs.writeFileSync(slozka+'/'+m.klic+'.json',JSON.stringify({klic:m.klic,bod:m.bod,chybi,y,strop,...zaklad,mereni}));
  console.log(m.klic,'· domů',zaklad.pocetDomu,chybi.length?'· chybí '+chybi:'','·',JSON.stringify(mereni.letecky||null));
}

// Tři studené starty, stání a pevný let. Přenos se sčítá podle serveru z odpovědí v prohlížeči.
async function zmer(b,m){
  const starty=[]; let vysledek;
  for(let i=0;i<3;i++){
    const {kontext,p}=await stranka(b);
    const bajty={}, dotazy={};
    const cdp=await kontext.newCDPSession(p); await cdp.send('Network.enable');
    const hostitel={};
    cdp.on('Network.responseReceived',e=>{hostitel[e.requestId]=new URL(e.response.url).host});
    cdp.on('Network.loadingFinished',e=>{const h=hostitel[e.requestId];if(h){bajty[h]=(bajty[h]||0)+e.encodedDataLength;dotazy[h]=(dotazy[h]||0)+1}});
    await p.waitForTimeout(1500);
    for(const k of Object.keys(bajty)) delete bajty[k], delete dotazy[k];
    await pristan(p,m);
    starty.push(await p.evaluate(()=>document.getElementById('zp').mereni.startMs));
    if(i===2){
      const mereni=async(ms)=>p.evaluate(ms=>new Promise(ok=>{
        const m=document.getElementById('zp').mereni, od=performance.now(); let n=0,dlouhe=0,pred=od,nej=0;
        const casy=[];
        (function krok(t){const d=t-pred;pred=t;if(n++){casy.push(d);if(d>50)dlouhe++;nej=Math.max(nej,d)}
          if(t-od<ms)requestAnimationFrame(krok);else{casy.sort((a,b)=>a-b);
            ok({fps:+(casy.length*1000/casy.reduce((a,b)=>a+b,0)).toFixed(1),p95:+casy[Math.floor(casy.length*.95)].toFixed(1),nej:Math.round(nej),dlouhe,textury:m.textury,pametMB:m.pametMB,detail:m.detail,sirka:m.sirka})}})(performance.now());
      }),ms);
      await p.waitForTimeout(1500);
      const stani=await mereni(6000);
      await p.evaluate(()=>{const {fyzika}=window.shora;Object.assign(fyzika.p,{leti:true,vyska:60,y:fyzika.p.y+60,stoji:false,smer:Math.PI/4,sklon:-.2})});
      await p.keyboard.down('KeyW');
      const let_=await mereni(14000);
      await p.keyboard.up('KeyW');
      const konec=await p.evaluate(()=>{const {x,z,prechody,letecky}=document.getElementById('zp').mereni;return {x,z,prechody,letecky}});
      vysledek={stani,let:let_,konec,bajty:Object.fromEntries(Object.entries(bajty).map(([k,v])=>[k,[dotazy[k],Math.round(v/1000)]]))};
    }
    await kontext.close();
  }
  starty.sort((a,b)=>a-b);
  const zapis={klic:m.klic,startMs:starty[1],starty,...vysledek};
  fs.writeFileSync(slozka+'/'+m.klic+'-vykon.json',JSON.stringify(zapis));
  console.log(m.klic,'· start',starty.join('/'),'ms · stání',JSON.stringify(zapis.stani),'· let',JSON.stringify(zapis.let));
}

(async()=>{
  const b=await prohlizec(chromium);
  let chyby=0;
  // Rychlost se měří po jednom místě, snímky mohou vznikat ve více kartách najednou.
  async function fronta(){
    let relace;
    for(let m;(m=mista.shift());) try{
      if(vykon){await zmer(b,m);continue}
      relace??=await stranka(b);
      await vyfot(relace.p,m);
      assert.deepEqual(relace.p.chyby,[]);
      fs.rmSync(slozka+'/'+m.klic+'-chyba.txt',{force:true});
      await opust(relace.p);
    }catch(e){
      console.error(m.klic,String(e).slice(0,900)); chyby++;
      fs.writeFileSync(slozka+'/'+m.klic+'-chyba.txt',String(e).slice(0,900));
      await relace?.kontext.close(); relace=null;
    }
    await relace?.kontext.close();
  }
  try{await Promise.all(Array.from({length:vykon?1:+process.env.SOUBEZNE||3},fronta))}
  finally{await b.close()}
  if(chyby)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
