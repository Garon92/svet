// Jednotlivé veřejné lokality s běžnými online podklady. Bez výslovného
// výběru se prohlížeč nespustí. Nezapisujeme odpovědi mapových služeb.
const {chromium}=require('playwright');
const {setTimeout:cekani}=require('node:timers/promises');
const body={
  haje:[14.52521,50.0318],praha:[14.4207,50.0872],viden:[16.3947,48.2166],
  brooklyn:[-73.9835,40.6719],jokohama:[139.6328,35.4546],sao:[-46.65798,-23.5648],
  benatky:[12.3397101,45.4336408],oslo:[10.759977983,59.911024131],cayenne:[-52.3290233,4.9381246],
};

async function prehled(bod){
  const w=new Worker('./assets/planeta/svet.js',{type:'module'});
  let cas;
  try{
    const {meta:m,domy}=await new Promise((ok,chyba)=>{
      cas=setTimeout(()=>chyba(Error('Dlouhé načítání oblasti')),60000);
      w.onerror=e=>chyba(Error(e.message));
      w.onmessage=({data})=>{
        if(data.druh==='zaklad')ok(data.data);
        else if(data.chyba || data.druh==='chyba')chyba(Error(data.chyba || 'Nedostupné podklady'));
      };
      w.postMessage({id:'online',bod,internet:true});
    });
    if(m.zaloha)return {zaloha:true};
    const otvory=domy.flatMap(d=>d.pruchod?[d.pruchod,...(d.pruchod.dalsi||[])]:[]);
    return {domy:domy.length,primo:otvory.filter(o=>o.primo).length,otvory:otvory.length,podloubi:m.podloubi,
      cilePruchodu:m.uzitecnaMista?.filter(a=>a.typ==='pruchod').length,cileHrist:m.hristeDeti,
      hrackyMapa:m.hrackyMapa,hrackyOdhad:m.hrackyOdhad,plotyMapa:m.plotyMapa,plotyOdhad:m.plotyOdhad,
      kominy:m.kominy,nastavby:m.nastavby,overpass:!!m.detailyOSM,esri:!!m.sportEsri,vt:!!m.versatiles};
  }finally{clearTimeout(cas);w.terminate()}
}

async function main(){
  const mista=[...new Set(process.argv.slice(2))];
  if(!mista.length || mista.some(k=>!Object.hasOwn(body,k))){
    console.log('Vyberte jedno nebo více míst z nabídky '+Object.keys(body).join(', ')+'.');
    return;
  }
  const adresa=new URL('mereni-okoli.html',process.env.PLANETA_URL || 'http://127.0.0.1:8762/');
  const b=await chromium.launch();
  try{
    const stranka=await b.newPage();
    await stranka.route(adresa.href,r=>r.fulfill({contentType:'text/html',body:'<body>'}));
    await stranka.goto(adresa.href);
    const vysledky={};
    for(const k of mista){
      if(k!==mista[0])await cekani(6200);
      vysledky[k]=await stranka.evaluate(prehled,body[k]);
    }
    console.table(vysledky);
  }finally{await b.close()}
}

main().catch(e=>{console.error(e);process.exitCode=1});
