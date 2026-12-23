import { prislo } from './sit.js?v=b17a4eac';

// Jednotlivé workery při přeletu sdílejí pouze výřezy veřejných verzovaných
// archivů. Žádné fotografie, metadata fotografů ani souřadnice přistání.
// Síťový Range se nikdy nesmí změnit na stažení celého souboru.
const JMENO = 'globus-planeta-vyrezy';
const MAX = 28 * 1024 * 1024;
let ukonceni = Promise.resolve();
async function uloz(c,klic,data,etag) {
  const headers = { 'content-length':String(data.byteLength), 'x-cas':String(Date.now()) };
  if (etag) headers.etag=etag;
  await c.put(klic,new Response(data,{headers}));
  const seznam = await c.keys();
  let celkem=0;
  const smazat=[];
  for(let i=seznam.length-1;i>=0;i--){
    celkem+=Number(new URL(seznam[i].url).searchParams.get('bajty'))||0;
    if (celkem>MAX || i<seznam.length-112) smazat.push(c.delete(seznam[i]));
  }
  await Promise.all(smazat);
}

export async function vyrezSouboru(url,od,n,signal,overRozsah=false) {
  if (!Number.isSafeInteger(od) || !Number.isSafeInteger(n) || od<0 || n<1 || n>2300000)
    throw new Error('Nevhodný rozsah.');
  const klic = url+(url.includes('?') ? '&' : '?')+'od='+od+'&bajty='+n;
  let cache;
  if (globalThis.caches) {
    try {
      cache=await caches.open(JMENO);
      const r=await cache.match(klic);
      if (r && Date.now()-Number(r.headers.get('x-cas')) < 7*86400000) {
        const data=await r.arrayBuffer();
        if (data.byteLength===n) return {data,etag:r.headers.get('etag')};
      }
    } catch { /* Náhled funguje i v prohlížeči bez místa na disku. */ }
  }
  const rozsah=od+'-'+(od+n-1);
  // Současná čtení různých částí jednoho TIFF nesmí čekat na zámek
  // celého souboru v HTTP cache. Výřezy má samostatná cache výše.
  const r=await fetch(url,{signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
    headers:{Range:'bytes='+rozsah}});
  if (r.status!==206 || Number(r.headers.get('content-length'))!==n ||
      (overRozsah && !r.headers.get('content-range')?.startsWith('bytes '+rozsah+'/'))) {
    // Pokud odpověď klonovala cache, dokončí se cancel() teprve po
    // dočtení druhé větve. Na tu zde čekat nesmíme.
    r.body?.cancel().catch(()=>{});
    throw new Error('Chybí část archivu.');
  }
  const etag=r.headers.get('etag'), blok=new Uint8Array(n), cteni=r.body.getReader();
  let i=0;
  for (;;) {
    const {value,done}=await cteni.read();
    if (done) break;
    prislo();
    if (i+value.length>n) { cteni.cancel().catch(()=>{}); throw new Error('Příliš velký blok.'); }
    blok.set(value,i);
    i+=value.length;
  }
  if (i!==n) throw new Error('Neúplný blok.');
  const data=blok.buffer;
  if (cache && !/no-store/i.test(r.headers.get('cache-control') || '')) {
    ukonceni=ukonceni.then(()=>uloz(cache,klic,data,etag)).catch(()=>{});
  }
  return {data,etag};
}
