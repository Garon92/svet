// Místní snímek mapových vrstev pro opakování se shodnými vstupy.
const {chromium}=require('playwright'),fs=require('node:fs');
const d=process.env.PLANETA_FOTO;
const url=new URL(process.env.PLANETA_URL);
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Použijte místní server');
const mista=Object.fromEntries(JSON.parse(fs.readFileSync(d+'/vzorek.json')).map(({key})=>{
 if(!/^[a-z0-9_-]+$/.test(key))throw Error('Nevhodný klíč');
 return [key,JSON.parse(fs.readFileSync(d+'/vstupy/'+key+'.json')).origin];
}));
fs.mkdirSync(d+'/mapy',{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,...process.platform==='darwin'?{channel:'chromium'}:{}});
 const p=await b.newPage({serviceWorkers:'block'});
 await p.route('**/preview.html' ,r=>r.fulfill({status:200,contentType:'text/html',body:'<body>'}));
 // Vysoká hustota budov může překročit přenosový limit hry.
 // Jen u místního zmrazení dovolíme dokončit stejných devět dlaždic.
 if(process.env.PLANETA_UPLNE==='1')await p.route('**/planeta/online.js*',async r=>{
  const response=await r.fetch(),src=await response.text();
  await r.fulfill({response,body:src.replace('prenos(8000000, 2800, 2700)','prenos(24000000, 8000, 6000)')});
 });
 await p.goto(new URL('preview.html',url).href);
 await p.evaluate(async()=>{
  const base=new URL('./assets/planeta/',location.href).href;
  const [{online},{atlas,oblast},{podrobneArealy,pripojArealy},{porost},{rozlisChodniky},{urciPrechody},{ramec,druzice},{dokonciPodrobnosti}]=await Promise.all(['online','oblasti','arealy-data','porost','chodniky','mostni-pole','snimky','podrobnosti'].map(n=>import(base+n+'.js')));
  const vrstvy=atlas();
  window.testuj=async origin=>{
   const sit=podrobneArealy(origin,vrstvy,false).catch(()=>{}),snimek=druzice(ramec(origin));
   const d=await online(origin);
   if(d.meta.zaloha)return null;
   await porost(d,true);dokonciPodrobnosti(d);
   pripojArealy(d,await sit);rozlisChodniky(d);urciPrechody(d.roads,d.obrysyMostu);
   d.rgb=await snimek;
   const profil=oblast(origin,'online',await vrstvy,d.heights[Math.floor(d.heights.length/2)]+d.waterLevel);
   const {size,step,meta,heights,waterLevel,cover,breh,roads,buildings,areas,ploty,hriste,obrysyMostu,uziti}=d;
   const uvnitr=q=>q.p.some(([x,z])=>Math.abs(x)<215&&Math.abs(z)<215);
   const pole=a=>a&&[...a];
   const vysky=(fn,n)=>fn&&Array.from({length:n*n},(_,i)=>fn((i%n-n/2)*2,(Math.floor(i/n)-n/2)*2));
   return JSON.stringify({
     tunely:d.tunely,porostMapy:pole(d.porostMapy),low:vysky(d.nizkaKoruna,320),pristavy:d.pristavy,
     origin,profil,size,step,meta,druhBrehu:pole(d.druhBrehu),ch:vysky(d.koruna,640),
     heights:pole(heights),waterLevel,cover:pole(cover),breh:pole(breh)??null,
     roads:roads.filter(uvnitr),buildings:buildings.filter(uvnitr),areas,ploty,hriste,obrysyMostu,
     rgb:pole(d.rgb),uziti:pole(uziti)
   });
  };
 });
 for(const key of (process.argv.length>2 ? process.argv.slice(2) : Object.keys(mista))){
  if(!Object.hasOwn(mista,key))throw Error('Chybí místo '+key);
  try{
   const c=await p.evaluate(o=>window.testuj(o),mista[key]);if(!c)throw Error('Nedostupná mapa')
   const d=JSON.parse(c);
   if(d.meta.vectorLoaded!==d.meta.vectorTiles)throw Error('Nedokončený výřez '+d.meta.vectorLoaded+'/'+d.meta.vectorTiles);
   fs.writeFileSync(process.env.PLANETA_FOTO+'/mapy/'+key+'.json',c);
   console.log(key,d.roads.length,d.hriste?.filter(x=>x.typ==='pitch').length,d.roads.filter(x=>x.most).length,d.buildings.length,d.profil.pas,d.meta.gem15?'gem':d.meta.usgs3dep?'usgs':d.meta.dmr5g?'dmr':'base');
  }catch(e){console.error(key,e.message);process.exitCode=1;continue}
 }
 await b.close();
})().catch(err=>{console.error(err);process.exit(1)});
