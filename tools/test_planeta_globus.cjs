// Ruční měření skutečné hry na síti, jeden výřez po druhém.
// Uzavřený plán vzniká ještě před prvním stažením. Neúspěšný bod se nenahrazuje.
// Příklady a význam výstupů viz docs/planeta-kontrola.md.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {gzipSync,gunzipSync}=require('node:zlib');
const {zmer,souhrn}=require('./kontrola_planety.cjs');
const staty=require('../data/staty_hruby.json');
const mesta=require('../data/mesta.json').features;
const info=require('../data/staty_info.json');
const reky=require('../data/reky.json');
const pohori=require('../data/pohori.json');
const kontinenty=['afrika','asie','evropa','jizni_amerika','oceanie','severni_amerika'];

async function vyber(seed) {
  const {generator,doMapy,zMapy,meze}=await import('../assets/planeta/prostor.js');
  const {najdi}=await import('../assets/planeta/oblasti.js');
  const rng=generator(['globus-1',seed]);
  const vyberZ=a=>a[Math.floor(rng()*a.length)];
  function zamichej(a) {
    for(let i=a.length-1;i>0;i--) {
      const j=Math.floor(rng()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function posun(bod,max) {
    const u=rng()*Math.PI*2,r=Math.sqrt(rng())*max;
    return doMapy(bod,Math.cos(u)*r,Math.sin(u)*r);
  }
  const zaokrouhli=bod=>bod.map(x=>+x.toFixed(6));
  const lons=[-180,180], sinMax=Math.sin(75*Math.PI/180);
  function koule() {
    // Stejná pravděpodobnost na jednotku plochy, včetně vysokých šířek.
    return [lons[0]+rng()*(lons[1]-lons[0]),Math.asin((rng()*2-1)*sinMax)*180/Math.PI];
  }
  const okraje=zamichej([...kontinenty]);
  const sada=[];
  for(const kontinent of kontinenty) {
    for(const vrstva of ['velke','mensi','sous',okraje.indexOf(kontinent)<3?'reka':'hory']) {
      const katalog=mesta.filter(m=>info[m.properties.id]?.kont===kontinent &&
        m.properties.id!=='CZE' && (m.properties.pop>=500000)===(vrstva==='velke'));
      let prijato=false;
      for(let pokus=0;pokus<40000;pokus++) {
        let bod,oznaceni=null,statMesta=null;
        if(vrstva==='velke'||vrstva==='mensi') {
          const m=vyberZ(katalog);
          bod=posun(m.geometry.coordinates,vrstva==='velke'?1150:520);
          oznaceni=m.properties.name;
          statMesta=m.properties.id;
        } else if(vrstva==='sous') bod=koule();
        else if(vrstva==='reka') {
          const f=vyberZ(reky.features);
          const p=vyberZ(f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates);
          bod=posun(vyberZ(p),180);
          oznaceni=f.properties.name;
        } else {
          const f=vyberZ(pohori.features);
          const p=vyberZ(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);
          const {x0,x1,z0,z1}=meze(p[0]);
          bod=[x0+(x1-x0)*rng(),z0+(z1-z0)*rng()];
          if(!najdi({features:[f]},bod)) continue;
          oznaceni=f.properties.name;
        }
        bod=zaokrouhli(bod);
        if(Math.abs(bod[1])>75 || Math.abs(bod[0])>180) continue;
        const stat=najdi(staty,bod);
        // Hranice atlasu jsou hrubé. Malé ostrovy a přístavní města
        // nevyřazujeme jen kvůli chybějícímu polygonu.
        if(stat?.id==='CZE' || (!statMesta && stat?.kont!==kontinent)) continue;
        if(vrstva==='sous' && mesta.some(m=>Math.hypot(...zMapy(bod,m.geometry.coordinates))<15000)) continue;
        if(sada.some(m=>Math.hypot(...zMapy(bod,m.bod))<5000)) continue;
        sada.push({kontinent,vrstva,bod,oznaceni,statMesta,statAtlas:stat?.id||null,azimut:Math.floor(360*rng())});
        prijato=true;
        break;
      }
      if(!prijato) throw Error('Nelze vylosovat '+kontinent+' / '+vrstva);
    }
  }
  return zamichej(sada).map((m,index)=>({index,...m}));
}

// Pozorovatel čte tutéž zprávu, kterou používá hlavní vlákno. Nemění
// zdrojové soubory hry, obsah odpovědí, kameru ani chování workeru.
function pozorovatel() {
  const WorkerHry=window.Worker;
  window.Worker=class extends WorkerHry {
    constructor(url,...zbytek) {
      super(url,...zbytek);
      const u=new URL(url,location.href);
      if(!u.pathname.endsWith('/planeta/svet.js')) return;
      this.addEventListener('message',({data:m})=>{
        if(m.druh==='zaklad') window.__kontrola={data:m.data,verze:u.searchParams.get('v')};
        if(m.druh==='chyba') window.__chybaSvet=m.chyba;
      });
    }
  };
}

// Kopírujeme pouze geometrické údaje a souhrn zdrojů, nikoli fotografie,
// adresy požadavků, klíče, názvy ulic ani údaje o návštěvníkovi.
function vzorek() {
  const {data:d,verze}=window.__kontrola;
  const {size,step,origin,waterLevel,heights,nabrezi,hloubky,oblast,meta}=d;
  const {terrainZoom,vectorZoom,vectorTiles,vectorLoaded,limited,zaloha,maska,version,bytes,cacheHits,domy,cesty,opravyTerenu,spad}=meta||{};
  return JSON.stringify({size,step,origin,waterLevel,verze,stat:oblast.stat,biom:oblast.nazev,
    meta:{terrainZoom,vectorZoom,vectorTiles,vectorLoaded,limited,zaloha,maska,version,bytes,cacheHits,domy,cesty,opravyTerenu,spad},
    heights:[...heights],nabrezi:nabrezi?[...nabrezi]:null,hloubky:spad && hloubky?[...hloubky]:null,
    domy:d.domy.map(o=>({p:o.p,diry:o.diry,zdroj:o.zdroj,vyska:o.vyska,vyskaOSM:o.vyskaOSM,y:o.y,
      hreben:o.hreben,min:o.min,podchod:o.podchod,krytina:o.krytina})),
    trasy:d.trasy.map(({p,trida,podtrida,most,niveleta,koleje})=>({p,trida,podtrida,most,niveleta:!!niveleta,koleje}))});
}

async function stranka(prohlizec,url) {
  const p=await prohlizec.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    await p.addInitScript(pozorovatel);
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.globus?.map?.loaded(),null,{timeout:35000});
    return p;
  } catch(e) {await p.close().catch(()=>{});throw e;}
}

async function pristani(p,m,slozka,kmen) {
  const chyby=[],sit={},start=Date.now();
  function zapis(r,stav) {
    const url=new URL(r.url());
    if(!/^https?:$/.test(url.protocol)) return;
    const k=url.host+' '+stav;
    sit[k]=(sit[k]||0)+1;
  }
  const odpoved=r=>{if(r.status()>=400) zapis(r,r.status());};
  const selhani=r=>zapis(r,'nedokončeno');
  const chyba=e=>chyby.push(String(e.message).slice(0,180));
  const konzole=m=>{if(m.type()==='error' && /shader|THREE|WebGL/i.test(m.text())) chyba({message:m.text()});};
  p.on('response',odpoved).on('requestfailed',selhani).on('pageerror',chyba).on('console',konzole);
  const radek={...m,zacatek:new Date().toISOString(),sit,chyby};
  try {
    await p.evaluate(({bod,azimut})=>{
      delete window.__kontrola;
      delete window.__chybaSvet;
      window.globus.map.jumpTo({center:bod,zoom:18,bearing:azimut,pitch:0});
    },m);
    await p.click('.pristani-start',{timeout:9000});
    await p.waitForFunction(()=>{
      const m=document.getElementById('zp')?.mereni;
      return window.__chybaSvet || m && m.startMs>0 && m.uvod===0 && m.celkem>0 && m.hotovo===m.celkem;
    },null,{timeout:45000});
    const stav=await p.evaluate(()=>({chyba:window.__chybaSvet,mereni:document.getElementById('zp')?.mereni}));
    if(stav.chyba) throw Error(stav.chyba);
    const {misto,origin,vrstvy,zaloha,startMs,fps,vyska,trojuhelniky}=stav.mereni;
    radek.hra={misto,origin,vrstvy,zaloha,startMs,fps,vyska,trojuhelniky};
    if(misto!=='online' || !origin.every((x,j)=>Math.abs(x-m.bod[j])<.00001))
      throw Error('Přistání mimo plánovaný výřez nebo balíček místo online mapy');
    if(!Number.isFinite(vyska)||vyska<0) chyby.push('Neplatná výška hráče');
    if(!await p.evaluate(()=>!!window.__kontrola)) throw Error('Chybí zpráva zaklad');
    const text=await p.evaluate(vzorek);
    const snimek=JSON.parse(text);
    if(!snimek.origin.every((x,j)=>Math.abs(x-m.bod[j])<.00001)) throw Error('Nesouhlasí poloha dat');
    if(process.env.PLANETA_RAW==='1') fs.writeFileSync(path.join(slozka,kmen+'.json.gz'),gzipSync(text,{level:2}));
    return {radek,snimek};
  } catch(e) {
    chyba(e);
    return {radek};
  } finally {
    p.off('response',odpoved).off('requestfailed',selhani).off('pageerror',chyba).off('console',konzole);
    radek.casMs=Date.now()-start;
    try {
      await p.screenshot({path:path.join(slozka,kmen+'.jpg'),quality:87,timeout:6500});
      radek.foto=kmen+'.jpg';
    } catch(e) { chyba(e); }
  }
}

// Statická galerie funguje i ze souboru bez serveru a připojení k síti.
function galerie(radky,data) {
  const text=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const typ={sous:'mimo města atlasu',velke:'velké město',mensi:'menší město',hory:'pohoří',reka:'okolí řeky'};
  const navesti={srazPct:'Terén nad 100 %',silniceSklonPct:'Silnice nad 25 %',stavbaNaVodePct:'Půdorys na vodě (%)',
    silniceVeVode:'Silnice na vodě (m)',husteNaHa:'Částí staveb na hektar',husteNaKm2:'Částí staveb na km²',
    vysokaStavbaM:'Výška stavby (m)',zakladyNaSvahuM:'Převýšení pod stavbou (m)',neplatnaVyska:'Chybná výška',
    neplatnyPudorys:'Chybný půdorys',uzelNeplatny:'Neplatný bod terénu',neplatnaTrasa:'Chybná trasa'};
  const c=data.celkem;
  const karty=radky.map(r=>{
    const m=r.mereni,b=m?.stavby,p=m?.podklady;
    const jmeno=nazev(r)+'.jpg';
    const foto=r.foto===jmeno?`<a href="${jmeno}"><img width="1280" height="720" loading="lazy"
      src="${jmeno}" alt="Herní pohled po přistání"></a>`:'<p>Bez snímku</p>';
    const kontroly=Object.entries(m?.varovani||{}).map(([k,n])=>
      `<li>${text(navesti[k]||k)} × ${n}<br><small>${m.priklady[k].map(a=>a.bod.join(', ')+' ('+a.hodnota+')').join(' · ')}</small></li>`).join('');
    const selhani=Object.entries(r.sit||{}).map(([k,n])=>text(k)+' × '+n);
    return `<article>${foto}<div><h2>${r.index} · ${text(r.oznaceni||r.statAtlas)} · ${typ[r.vrstva]}</h2>
      <small>${text(r.bod.join(', '))} · ${text(r.statMesta||r.statAtlas)} · ${text(r.kontinent.replaceAll('_',' '))}</small>
      ${m?`<p>Reliéf ${text(p.dem)} · vektory ${text(p.vektory)}${p.omezene?' · <b>omezeno</b>':''}<br>
      Voda ${m.relief.vodaPct??'–'} % uzlů · max. sklon na souši ${m.relief.maxSklonPct??'–'} %</p>
      <p>Části staveb ${b.celkem} · zapsaná výška ${b.primo} · odvozená ${b.odvozeno} · odhad ${b.odhad} · neznámá ${b.nezname}</p>`:'<b>Bez měření</b>'}
      ${kontroly?`<details open><summary>K ověření</summary><ul>${kontroly}</ul></details>`:''}
      ${selhani.length?`<details><summary>Výjimky přenosu</summary>${selhani.join('<br>')}</details>`:''}
      ${r.chyby.map(ch=>'<b>'+text(ch)+'</b>').join('<br>')}</div></article>`;
  }).join('\n');
  return `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>Kontrola Živé planety</title><style>
    body{font:16px/1.45 system-ui;color:#18323c;background:#edf2f2;margin:3vw}h1{font-size:1.55em}h2{font-size:1.1em;margin:0}
    main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(25rem,100%),1fr));gap:1em}
    article{border-radius:1em;overflow:hidden;background:white}img{width:100%;height:auto}div{padding:1em}
    details{cursor:pointer}small{color:#415e68}summary,b{color:#94411b}li{margin-bottom:.5em}</style>
    <h1>Živá planeta · ${text(data.seed)} · změřeno ${c.zmereno} z ${c.vybrano}</h1>
    <p>Jde o pokrytí v tomto vzorku. Přesnost vůči skutečnosti vyžaduje nezávislé srovnání.<br>
    Snímek zachycuje start. Varování se týkají celé plochy 2 × 2 km. Souřadnice uvádějí délku a šířku ve stupních.</p>
    <main>${karty}</main></html>`;
}

function souhrnDoSouboru(slozka,radky,nazev='souhrn') {
  const data=souhrn(radky);
  fs.writeFileSync(path.join(slozka,nazev+'.json'),JSON.stringify(data,null,2)+'\n');
  fs.writeFileSync(path.join(slozka,nazev+'.html'),galerie(radky,data));
  console.error(JSON.stringify(data.celkem));
}

function nazev({index,kontinent,vrstva}) {
  if(!Number.isInteger(index)||!kontinenty.includes(kontinent)||!['sous','hory','reka','velke','mensi'].includes(vrstva))
    throw Error('Neplatný bod plánu');
  return String(index).padStart(2,'0')+'-'+kontinent+'-'+vrstva;
}

// Volitelný druhý průchod bez připojení. Umožňuje zpřesnit diagnostiku
// na stejných podkladech i po změně některé dlaždice na serveru.
async function premer(slozka) {
  const radky=fs.readFileSync(path.join(slozka,'mereni.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
  for(const r of radky) {
    const soubor=path.join(slozka,nazev(r)+'.json.gz');
    if(!fs.existsSync(soubor) && !r.mereni) continue;
    if(!fs.existsSync(soubor)) throw Error('Chybí geometrie. Původní běh musí mít PLANETA_RAW=1.');
    const data=JSON.parse(gunzipSync(fs.readFileSync(soubor)));
    if(!data.origin.every((x,j)=>Math.abs(x-r.bod[j])<.00001)) throw Error('Jiná poloha u '+soubor);
    r.mereni=await zmer(data,r.hra);
  }
  const text=radky.map(r=>JSON.stringify(r)+'\n').join('');
  fs.writeFileSync(path.join(slozka,'premereno.jsonl'),text);
  souhrnDoSouboru(slozka,radky,'souhrn-premereno');
  process.stdout.write(text);
  if(radky.some(r=>r.chyby.length||!r.mereni)) process.exitCode=1;
}

async function beh() {
  const env=process.env,seed=env.PLANETA_SEED||'globus-1';
  if(env.PLANETA_OPAKOVAT) return premer(path.resolve(env.PLANETA_OPAKOVAT));
  const plan=await vyber(seed);
  if(env.PLANETA_PLAN==='1') {
    for(const bod of plan) console.log(JSON.stringify({seed,...bod}));
    return;
  }
  const od=Number(env.PLANETA_OD??0),do_=Number(env.PLANETA_DO??plan.length);
  if(!Number.isInteger(od)||!Number.isInteger(do_)||od<0||do_>plan.length||do_<=od)
    throw Error('Rozsah bodů musí být uvnitř 0 až '+plan.length);
  const url=new URL(env.PLANETA_URL||'http://127.0.0.1:8000/');
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password) throw Error('Chybná URL');
  url.search='?test=1';
  url.hash='';
  const slozka=env.PLANETA_FOTO ? path.resolve(env.PLANETA_FOTO) : fs.mkdtempSync(path.join(os.tmpdir(),'planeta-'));
  fs.mkdirSync(slozka,{recursive:true});
  if(fs.readdirSync(slozka).length) throw Error('Pro měření použijte prázdnou složku PLANETA_FOTO');
  const soubor=path.join(slozka,'mereni.jsonl');
  fs.writeFileSync(soubor,'',{flag:'wx'});
  fs.writeFileSync(path.join(slozka,'plan.json'),JSON.stringify({seed,plan},null,2));
  console.error('Výsledky v '+slozka);
  const {chromium}=require('playwright');
  const prohlizec=await chromium.launch(process.platform==='darwin' ?
    {channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']} :
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  let p;
  const radky=[];
  try {
    for(const m of plan.slice(od,do_)) {
      console.error('Bod '+(m.index+1)+'/'+plan.length+' '+m.kontinent+' '+m.vrstva+' '+(m.oznaceni||m.statAtlas));
      const kmen=nazev(m);
      let vysledek,selhalo=false;
      try {
        p ||= await stranka(prohlizec,url);
        vysledek=await pristani(p,m,slozka,kmen);
      } catch(e) {
        vysledek={radek:{...m,chyby:[String(e.message).slice(0,180)]}};
      }
      const {radek,snimek}=vysledek;
      Object.assign(radek,{seed,url:url.origin+url.pathname,chromium:prohlizec.version()});
      if(snimek) {
        try {
          radek.mereni=await zmer(snimek,radek.hra);
        } catch(e) { radek.chyby.push(String(e.message).slice(0,180)); }
      }
      if(radek.chyby.length || !snimek) {selhalo=true;process.exitCode=1;}
      const text=JSON.stringify(radek);
      fs.appendFileSync(soubor,text+'\n');
      radky.push(radek);
      console.log(text);
      if(!p) continue;
      if(!selhalo) try {
        await p.click('.zp-horni .zp-zpet',{timeout:5000});
        await p.waitForSelector('#zp',{state:'detached',timeout:6000});
      } catch {selhalo=true;}
      if(selhalo) {await p.close().catch(()=>{});p=null;}
    }
  } finally {
    await prohlizec.close();
    souhrnDoSouboru(slozka,radky);
  }
}

module.exports={vyber};
if(require.main===module) beh().catch(e=>{console.error(e);process.exitCode=1;});
