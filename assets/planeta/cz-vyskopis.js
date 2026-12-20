// DMR 5G (terén) a DMP OK (povrch včetně objektů). © ČÚZK, CC BY 4.0.
// Používáme výřez veřejné služby exportImage, bez výchozího stínování.
// Při každém přistání dvě souběžné žádosti o zaokrouhlené okolí bodu.
import { ramec, nacti } from './snimky.js?v=dab74465';
import { radekTIFF } from './glad.js?v=dab74465';

const SLUZBA = 'https://ags.cuzk.gov.cz/arcgis2/rest/services/';
const BLOK = 128, POLOVINA = 1536;

function over(ok) {
  if (!ok) throw new Error('Nevhodný formát výškopisu ČÚZK');
}

// Pouze jedno pásmo F32 nebo U16 v dlaždicích TIFF 128 × 128, little endian.
// Kontrola geografických mezí brání posunu, pokud server změní projekci.
export function rozbalCZ(b, n, typ, bbox) {
  const d = new DataView(b);
  over(d.getUint32(0,true)===0x002a4949 && d.getUint32(4,true)===8);
  const pocet = d.getUint16(8,true), tag = new Map(), bloky = (n/BLOK)**2;
  over(pocet<=32 && [384,768,1024,1536].includes(n));
  for (let k=0;k<pocet;k++) {
    const i=10+k*12, id=d.getUint16(i,true);
    if (id===324 || id===325) over(d.getUint16(i+2,true)===4 && d.getUint32(i+4,true)===bloky);
    tag.set(id,d.getUint32(i+8,true));
  }
  const krok = typ==='U16' ? 2 : 4;
  over(tag.get(256)===n && tag.get(257)===n && tag.get(258)===krok*8 &&
    tag.get(277)===1 && tag.get(339)===(krok===2 ? 1 : 3) && (tag.get(317) || 1)===1 &&
    tag.get(322)===BLOK && tag.get(323)===BLOK && [1,5].includes(tag.get(259)));
  const [w,s,e,north] = bbox;
  const shoda = (i,v) => Math.abs(d.getFloat64(i,true)-v)<1e-10;
  over(shoda(tag.get(33550),(e-w)/n) && shoda(tag.get(33550)+8,(north-s)/n) &&
    shoda(tag.get(33922)+24,w) && shoda(tag.get(33922)+32,north));
  const hodnoty = krok===2 ? new Uint16Array(n*n) : new Float32Array(n*n);
  const rozbal = radekTIFF(BLOK*BLOK*krok);
  for (let k=0;k<bloky;k++) {
    const zacatek=d.getUint32(tag.get(324)+k*4,true), delka=d.getUint32(tag.get(325)+k*4,true);
    over(delka>0 && delka<131072 && zacatek+delka<=b.byteLength);
    const bytes=new Uint8Array(b,zacatek,delka);
    const radky = tag.get(259)===5 ? rozbal(bytes) : bytes;
    over(radky.length===BLOK*BLOK*krok);
    const blok = new DataView(radky.buffer,radky.byteOffset,radky.byteLength);
    const x0=k%(n/BLOK)*BLOK, z0=Math.floor(k/(n/BLOK))*BLOK;
    for (let j=0;j<BLOK;j++) {
      const od=x0+(z0+j)*n;
      for (let i=0;i<BLOK;i++) {
        const a=(j*BLOK+i)*krok;
        hodnoty[od+i]=krok===2 ? blok.getUint16(a,true) : blok.getFloat32(a,true);
      }
    }
  }
  return hodnoty;
}

// Přibližná obálka odřadí téměř všechny body sousedních států. Dostupnost
// v blízkosti hranic pak určují platné vzorky výškopisu na české straně.
export function oblastCZ([lon,lat]) {
  if (lon<12.07 || lon>18.91 || lat<48.53 || lat>51.08) return false;
  return lat>=48.53+Math.max(0,13.8-lon)*.76 && lat>=48.53+Math.max(0,lon-17)*.45 &&
    lat<=51.08-Math.max(0,14.4-lon)*.29 && lat<=51.08-Math.max(0,lon-15.35)*.27;
}

async function vrstva(co,r,n,typ,limit,signal) {
  const [s,w,north,e]=r.snimek.split(',');
  const bbox=[w,s,e,north];
  const param = new URLSearchParams({ f:'image', size:n+','+n, bbox:bbox.join(','), bboxSR:'4326',
    imageSR:'4326', format:'tiff', pixelType:typ, compression:'LZ77', renderingRule:'{"rasterFunction":"None"}',
    interpolation:'RSP_BilinearInterpolation', adjustAspectRatio:'false' });
  const soubor = await nacti(SLUZBA+co+'/ImageServer/exportImage?'+param, signal, limit, 'image/tiff');
  const a=rozbalCZ(await soubor.arrayBuffer(),n,typ,bbox.map(Number));
  const m=POLOVINA*2/n;
  const u=(POLOVINA+r.dx)/m-.5, v=(POLOVINA+r.dz)/m-.5;
  // Rozsah ČR. Vyloučí i průhledné části zahraničí, záporné značky a NaN.
  const platny = h=>h>=90 && h<=1750;
  if (!a.some(platny)) return;
  function vyska(x,z) {
    const i=x/m+u, j=z/m+v, X=Math.floor(i), Z=Math.floor(j);
    if (X<0 || Z<0 || X>=n-1 || Z>=n-1) return;
    const k=Z*n+X, A=a[k], B=a[k+1], C=a[k+n], D=a[k+n+1];
    if (!platny(A) || !platny(B) || !platny(C) || !platny(D)) return;
    const rx=i-X, rz=j-Z;
    return (A+(B-A)*rx)*(1-rz)+(C+(D-C)*rx)*rz;
  }
  return {vyska, krok:m, bajty:soubor.size};
}

export async function ceskyVyskopis(origin,uspora=false) {
  const r = ramec(origin);
  if (!r || !oblastCZ(origin)) return;
  const kontrola=new AbortController(), signal=kontrola.signal;
  const cas=setTimeout(()=>kontrola.abort(), 3400);
  try {
    const [dmr,dmp]=await Promise.allSettled([
      vrstva('dmr5g',r,384,'F32',850000,signal),
      vrstva('dmp',r,uspora ? 768 : 1536,'U16',uspora ? 950000 : 2350000,signal),
    ]);
    if (!dmr.value) return;
    const teren=dmr.value.vyska, povrch=dmp.value?.vyska;
    return { teren, krok:dmp.value?.krok, bajty:dmr.value.bajty+(dmp.value?.bajty || 0),
      nadZemi:povrch && ((x,z)=>{
        const h=povrch(x,z)-teren(x,z);
        if (h>=-4 && h<270) return Math.max(0,h);
      }) };
  } finally { clearTimeout(cas); kontrola.abort(); }
}
