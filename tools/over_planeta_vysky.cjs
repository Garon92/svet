// Nezávislé srovnání odhadů na stejných, dočasně skrytých výškách.
// Spouštět zvlášť, sekvenčně. Vyžaduje místní server a Playwright.
// PLANETA_URL=http://127.0.0.1:8751/ node tools/over_planeta_vysky.cjs [tokio hk ...]
// Volitelně PLANETA_PRED udává soubor zastavba.js z předchozí verze.
// PLANETA_BLOKY=1 skryje čtverce 500 × 500 m místo jednotlivých domů.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

const sady=[
  [['park',-73.97,40.779],['tokio',139.704,35.691],['hk',114.17,22.298],
   ['helsinky',24.953,60.169],['nairobi',36.822,-1.288],['lima',-77.0546,-12.044],
   ['dakar',-17.443,14.676],['chicago',-87.622,41.882],['singapur',103.864,1.281],
   ['mexiko',-99.133,19.432],['lisabon',-9.136,38.708],['kathmandu',85.307,27.704],
   ['sao',-46.655,-23.562]],
  [['melbourne',144.967,-37.817],['dilli',77.225,28.612],['dubaj',55.275,25.195],
   ['san',-122.4144308,37.7929584],['buenos',-58.373,-34.608],['londyn',-.1267,51.50783],
   ['berlin',13.3777,52.5162],['bali',115.272,-8.45],['kapsko',18.421,-33.925],
   ['peking',116.39075,39.9147],['krakov',19.9371,50.0616]],
];
const typy=new Set(['house','residential','apartments','office','hotel','commercial','retail',
  'yes','building','detached','dormitory',undefined]);
const bloky=process.env.PLANETA_BLOKY==='1';

async function priprav(stranka) {
  // Z běžné cesty načítání převezmeme jeden snímek těsně před modelováním.
  // Pro oba algoritmy platí stejný seznam domů včetně neúplných záznamů.
  await stranka.route('**/svet.js*',async r=>{
    const odp=await r.fetch(), puvodni=await odp.text();
    const zacatek='const domy = [], okoli = okoliDomu(buildings);';
    assert(puvodni.includes(zacatek),'Změnilo se místo předání dat do modelu.');
    const body=puvodni.replace(zacatek,`
      const podklady=buildings.map(b=>{
        const xs=b.p.map(q=>q[0]),zs=b.p.map(q=>q[1]);
        const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
        return {...b,GHSL:data.vyskyDomu?.(x,z)};
      });
      postMessage({p:profil,b:podklady,origin:data.origin,meta:data.meta});
      return;`+zacatek);
    await r.fulfill({response:odp,body});
  });
  const str=new URL('mereni-vysek.html',process.env.PLANETA_URL || 'http://127.0.0.1:8751/');
  await stranka.route(str.href,r=>r.fulfill({contentType:'text/html',body:'<body>'}));
  await stranka.goto(str.href);
}

async function vyrez(stranka,jmeno,origin) {
  if(process.env.PLANETA_VZORKY) {
    return JSON.parse(fs.readFileSync(path.join(process.env.PLANETA_VZORKY,jmeno+'.json'),'utf8'));
  }
  const obsah=await stranka.evaluate(async bod=>{
    const w=new Worker('./assets/planeta/svet.js',{type:'module'});
    try {
      return await new Promise((ok,chyba)=>{
        w.onmessage=e=>e.data.chyba ? chyba(Error(e.data.chyba)) : ok(JSON.stringify(e.data));
        w.onerror=e=>chyba(Error(e.message));
        w.postMessage({id:'online',bod,internet:true});
      });
    } finally { w.terminate(); }
  },origin);
  return JSON.parse(obsah);
}

function over({b,p,origin,meta},modely) {
  assert(b?.length && !meta?.zaloha,'Podklady pro oblast nejsou dostupné.');
  const kontrola=[], rastr=new Map();
  for(let i=0;i<b.length;i++) {
    const d=b[i];
    const xs=d.p.map(q=>q[0]),zs=d.p.map(q=>q[1]);
    const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
    rastr.set(x+','+z,d.GHSL);
    delete d.GHSL;
    // Při blokovém výběru odstraníme veškeré výšky uvnitř čtverců,
    // včetně těch, které nesplňují požadavky na kontrolní stavbu.
    const skryj=()=>{b[i]={...d,h:0,levels:null,mereni:false,zdroj:null,vyskaOSM:0,rozsahPater:null};};
    if(bloky) {
      if(Math.floor((x+250)/500)%2 || Math.floor((z+250)/500)%2) continue;
      skryj();
    } else if(i%4) continue;
    const a=modely[0].plocha(d.p);
    if(a<38 || a>6600 || d.dmp || d.openBuildings || d.rodic || d.greenhouse ||
      d.spodek || d.fotoVyska || d.kamen || !typy.has(d.typ) ||
      !(d.h>2.65 && d.h<230) || d.h===5 && !d.mereni) continue;
    kontrola.push({i,vyska:d.h,primo:!!d.mereni,chyby:[]});
    if(!bloky) skryj();
  }
  for(const m of modely) {
    const data={origin,meta:{},vyskyDomu:(x,z)=>rastr.get(x+','+z)};
    // Zaslepení před sestavením indexu, kalibrací i opravou hrubého rastru.
    const okoli=m.okoliDomu(b);
    for(const k of kontrola) {
      const d=m.modelDomu(b[k.i],data,p,()=>0,okoli);
      const vyska=d.vyska+d.hreben;
      assert(Number.isFinite(vyska) && !d.vyskaOSM);
      k.chyby.push(Math.abs(vyska-k.vyska));
    }
  }
  return kontrola;
}

function vysledky(popis,a) {
  const hodnoty=[];
  for(let i=0;i<(a[0]?.chyby.length || 0);i++) {
    const b=a.map(v=>v.chyby[i]).sort((x,y)=>x-y);
    const median=(b[(b.length-1)>>1]+b[b.length>>1])*.5;
    hodnoty.push(median.toFixed(2)+' / '+(b.reduce((x,y)=>x+y,0)/b.length).toFixed(2));
  }
  console.log(popis,a.length,hodnoty.join(' → ') || '–');
}

async function main() {
  const modely=[await import('../assets/planeta/zastavba.js')];
  if(process.env.PLANETA_PRED) {
    const adresar=pathToFileURL(path.resolve(__dirname,'../assets/planeta')+path.sep).href;
    const stary=fs.readFileSync(process.env.PLANETA_PRED,'utf8').replaceAll("from './","from '"+adresar);
    modely.unshift(await import('data:text/javascript;base64,'+Buffer.from(stary).toString('base64')));
  }
  const jmena=process.argv.slice(2);
  assert(jmena.every(j=>sady.flat().some(([id])=>j===id)),'Neznámé místo.');
  const prohlizec=process.env.PLANETA_VZORKY ? null : await require('playwright').chromium.launch();
  try {
    const stranka=await prohlizec?.newPage({serviceWorkers:'block'});
    if(stranka) await priprav(stranka);
    console.log(bloky?'Celé bloky, 500 × 500 m':'Jednotlivé budovy');
    console.log('Výřez, počet kontrol, medián / průměr absolutní odchylky [m]');
    for(const [i,sada] of sady.entries()) {
      const vysl=[];
      for(const [id,x,z] of sada) {
        if(jmena.length && !jmena.includes(id)) continue;
        const vzorky=over(await vyrez(stranka,id,[x,z]),modely);
        vysledky(id,vzorky);
        vysl.push(...vzorky);
      }
      if(vysl.length) {
        vysledky('Sada '+(i+1),vysl);
        vysledky('Přímá výška',vysl.filter(v=>v.primo));
      }
    }
  } finally { await prohlizec?.close(); }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
