import { vyrezSouboru } from './vyrezy.js?v=f9996463';
// Evropská komise, JRC, GHSL R2023A (CC BY 4.0), síť 3″ v EPSG:4326.
// Pesaresi a Politis, GHS-BUILT-H ANBH 2018, doi:10.2905/85005901-3A49-48DD-9D19-6261354F56FE
// Schiavina, Freire, Carioli a MacManus, GHS-POP 2020, doi:10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE
import { metry } from './prostor.js?v=f9996463';

const ROOT = 'https://jrc-ghsl.s3.eu-central-1.amazonaws.com/';
const vysky = {
  cesta:'ghs-built-h-anbh/r2023a/4326/3asec/2018/GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_4326_3ss_V1_0.tif',
  pozice:4416, delky:2826752, krok:4,
};
const lide = {
  cesta:'ghs-pop/r2023a/4326/3asec/2020/GHS_POP_E2020_GLOBE_R2023A_4326_3ss_V1_0.tif',
  pozice:2826, delky:2825162, krok:8,
};
const ZAPAD = -180.00041593133002, SEVER = 89.09208317767352;
const dx = .0008333333300325358, dy = .0008333333299793211;
const SLOUPCE = 844, BLOK = 512, HLAVICKA = 1400;

// Konkrétní vydání BigTIFF. Před dekódováním zkontrolujeme i georeferenci,
// aby přebalení velkého souboru nemohlo potichu posunout výřez jinam.
function over(d, vrstva) {
  const u64 = i=>Number(d.getBigUint64(i,true));
  if (d.getUint32(0,true)!==0x002b4949 || d.getUint32(4,true)!==8 || u64(8)!==200 || u64(200)!==19) return false;
  const tagy = new Map();
  for (let i=208;i<588;i+=20) {
    const tag = d.getUint16(i,true);
    if ((tag===324 || tag===325) && (u64(i+4)!==352792 || d.getUint16(i+2,true)!==(tag===324?16:4))) return false;
    tagy.set(tag,u64(i+12));
  }
  const nebyloPosunuto = (i,v) => Math.abs(d.getFloat64(i,true) - v)<1e-10;
  return tagy.get(256)===432002 && tagy.get(257)===213822 && tagy.get(259)===8 &&
    tagy.get(277)===1 && tagy.get(317)===1 && tagy.get(322)===BLOK && tagy.get(323)===BLOK &&
    tagy.get(324)===vrstva.pozice && tagy.get(325)===vrstva.delky &&
    tagy.get(339)===3 && tagy.get(258)===8*vrstva.krok &&
    nebyloPosunuto(tagy.get(33550),dx) && nebyloPosunuto(tagy.get(33550)+8,dy) &&
    nebyloPosunuto(tagy.get(33922)+24,ZAPAD) && nebyloPosunuto(tagy.get(33922)+32,SEVER);
}

async function rozbal(d, krok) {
  const proud = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const b = new Uint8Array(BLOK*BLOK*krok);
  let i=0;
  for (;;) {
    const {value,done} = await proud.read();
    if (done) return i===b.length ? new DataView(b.buffer) : undefined;
    if (i+value.length>b.length) { await proud.cancel(); return; }
    b.set(value,i);
    i+=value.length;
  }
}

async function vyrez([lon,lat], vrstva) {
  if (globalThis.navigator?.onLine===false || !globalThis.DecompressionStream ||
      !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon)>180 || Math.abs(lat)>=85) return;
  const kontrola = new AbortController();
  const cas = setTimeout(()=>kontrola.abort(), 1900);
  let plan=0, bajty=0, etag;
  async function cast(a,n) {
    if (!Number.isSafeInteger(a) || a<0 || !n || plan+n>1599000) throw new Error('Nevhodný rozsah GHSL');
    plan+=n;
    const { data:b,etag:verze } = await vyrezSouboru(ROOT+vrstva.cesta,a,n,kontrola.signal);
    etag ??= verze;
    if (verze!==etag) throw new Error('Změněná verze GHSL.');
    bajty+=n;
    return new DataView(b);
  }
  try {
    const mx=metry(lat)*dx, mz=111320*dy;
    const x0=(lon-ZAPAD)/dx, y0=(SEVER-lat)/dy;
    const id = (x,y)=>Math.floor(y/BLOK)*SLOUPCE+Math.floor(x/BLOK);
    // Požadujeme celé bloky, službě se neposílají přesné souřadnice.
    // Centrální má přednost, okraje mohou chybět při překročení limitu.
    const bloky = new Set([id(x0,y0)]);
    for (const x of [-1350,1350]) for (const z of [-1350,1350]) {
      const i=x0+x/mx, j=y0+z/mz;
      if (i>=0 && i<432002) bloky.add(id(i,j));
    }
    const a=Math.min(...bloky), n=Math.max(...bloky)-a+1;
    const [hl,poz,del] = await Promise.all([
      cast(0,HLAVICKA), cast(vrstva.pozice+a*8,n*8), cast(vrstva.delky+a*4,n*4),
    ]);
    if (!over(hl,vrstva)) return;
    const mapa = new Map(), krok = vrstva.krok;
    await Promise.allSettled(Array.from(bloky, async k=>{
      const zacatek=Number(poz.getBigUint64((k-a)*8,true)), delka=del.getUint32((k-a)*4,true);
      if (zacatek<vrstva.delky+352792*4) return;
      const blok = await rozbal(await cast(zacatek,delka),krok);
      if (blok) mapa.set(k,blok);
    }));
    if (!mapa.size) return;
    function bod(i,j) {
      if (i<0 || i>=432002 || j<0 || j>=213822) return;
      const b=mapa.get(id(i,j));
      if (!b) return;
      const k=(j%BLOK*BLOK+i%BLOK)*krok;
      const h=krok===4 ? b.getFloat32(k,true) : b.getFloat64(k,true);
      if (Number.isFinite(h) && h>=0) return h;
    }
    function vzorek(x,z) {
      const i=Math.floor(x0+x/mx), j=Math.floor(y0+z/mz);
      if (vrstva===vysky) {
        const h=bod(i,j);
        return h>0 && h<1000 ? h : 0;
      }
      // GHS-POP udává počet osob v buňce. Hustotu odhadujeme z okolí
      // 3 × 3 buněk včetně neobydlených. Plocha závisí na zeměpisné šířce.
      let soucet=0, pocet=0;
      for (let u=-1;u<=1;u++) for (let v=-1;v<=1;v++) {
        const h=bod(i+u,j+v);
        if (h!==undefined) { soucet+=h; pocet++; }
      }
      if (pocet) return soucet*1e6/(pocet*mx*mz);
    }
    vzorek.bajty=bajty;
    return vzorek;
  } catch { return undefined; }
  finally { clearTimeout(cas); kontrola.abort(); }
}

// Výška zástavby v dané buňce nad zemí (m). Nula značí chybějící odhad.
export async function vyskyDomu(origin) { return vyrez(origin,vysky); }
// Odhad hustoty obyvatel v okolí bodu (osob/km²). Nula je platnou hodnotou.
export async function obyvatelstvo(origin) { return vyrez(origin,lide); }
