// Google Open Buildings Temporal v1, 2023, obsahuje upravená data
// Copernicus Sentinel-2. ODbL 1.0, viz docs/planeta-podrobnosti.md.
// Manifesty i dlaždice čteme po částech přímo z Google Cloud Storage.
import { rozbalBlok } from './komprese.js?v=e7a19b01';
import { metry } from './prostor.js?v=e7a19b01';
import { vyrezSouboru } from './vyrezy.js?v=e7a19b01';

const GCS='https://storage.googleapis.com/download/storage/v1/b/open-buildings-temporal-data/o/';
const adresa = klic=>GCS+encodeURIComponent('v1/'+klic)+'?alt=media';
const RAD=Math.PI/180;
const zona = lon=>Math.min(60,Math.floor((lon+180)/6)+1);
const N=512, KROK=4, BLOK=N*KROK;

// S2 na úrovni 7. Na hranicích se obálky UTM překrývají, ale pro bod
// je příslušná právě jedna stěna krychle a jedna větev Hilbertovy křivky.
export function bunkaS2([lon,lat]) {
  const x=Math.cos(lat*RAD)*Math.cos(lon*RAD), y=Math.cos(lat*RAD)*Math.sin(lon*RAD), z=Math.sin(lat*RAD);
  const a=[x,y,z], m=Math.max(...a.map(Math.abs));
  const osa=a.findIndex(v=>Math.abs(v)===m), stena=osa+(a[osa]<0 ? 3 : 0);
  const [u,v]=[[y,z],[-x,z],[-x,-y],[-z,-y],[-z,x],[y,x]][stena];
  const poz=t=>Math.min(127, Math.floor(128*(t>0 ? .5*Math.sqrt(1+3*t/m) : 1-.5*Math.sqrt(1-3*t/m))));
  const i=poz(u), j=poz(v);
  let poradi=stena, zamen=stena&1, obrat=0;
  for (let k=6;k>=0;k--) {
    const p=(((zamen ? j : i)>>k)&1)^obrat, q=(((zamen ? i : j)>>k)&1)^obrat;
    const c=p ? 3-q : q;
    if (c===0 || c===3) zamen^=1;
    if (c===3) obrat^=1;
    poradi=poradi*4+c;
  }
  return poradi*8+4;
}

// Příčné Mercatorovo zobrazení WGS84 v dané zóně UTM. V samotné scéně
// stačí lineární aproximace za použití směrů lokálního východu a jihu.
export function utm([lon,lat], z=zona(lon), jih=lat<0) {
  const e=.0066943799901413165, k=e/(1-e), b=lat*RAD, c=Math.cos(b), t=Math.tan(b);
  const a=(lon-(z*6-183))*RAD*c, C=k*c*c, T=t*t;
  const n=6378137/Math.sqrt(1-e*Math.sin(b)**2);
  const m=6378137*((1-e/4-3*e**2/64-5*e**3/256)*b -
    (3*e/8+3*e**2/32+45*e**3/1024)*Math.sin(2*b) +
    (15*e**2/256+45*e**3/1024)*Math.sin(4*b) - 35*e**3/3072*Math.sin(6*b));
  return [500000+.9996*n*(a+(1-T+C)*a**3/6+(5-18*T+T*T+72*C-58*k)*a**5/120),
    (jih ? 1e7 : 0)+.9996*(m+n*t*(a*a/2+(5-T+9*C+4*C*C)*a**4/24+
      (61-58*T+T*T+600*C-330*k)*a**6/720))];
}

export function souradnice([lon,lat],epsg) {
  const bod=(x,z)=>utm([lon+x/metry(lat),lat-z/111320],epsg%100,epsg>=32700);
  const [u,v]=bod(0,0), [ax,ay]=bod(100,0), [bx,by]=bod(0,100);
  return (x,z)=>[u+((ax-u)*x+(bx-u)*z)/100,v+((ay-v)*x+(by-v)*z)/100];
}

// 10 B na skupinu sousedních odkazů, žádný obsah jednotlivých budov.
// Rozvržení v tools/build_planeta_open_buildings.py.
async function skupiny(origin,signal) {
  const [lon,lat]=origin, hledat=new Map();
  for (const x of [0,-1320,1320]) for (const z of [0,-1320,1320]) {
    const p=[lon+x/metry(lat),lat-z/111320];
    const epsg=(p[1]<0 ? 32700 : 32600)+zona(p[0]), s2=bunkaS2(p);
    const k=epsg*1048576+s2;
    if (!hledat.has(k)) hledat.set(k,hledat.size);
  }
  const url=new URL('../../data/planeta/open-buildings/v1-2023.bin',import.meta.url);
  const r=await fetch(url,{ signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error' });
  if (!r.ok || Number(r.headers.get('content-length'))>140000) return [];
  const index=await rozbalBlok(await r.arrayBuffer(),13988*10,'gzip');
  if (!index) return [];
  const d=new DataView(index.buffer);
  const zaznamy=[];
  for (let i=0;i<d.byteLength;i+=10) {
    const epsg=32600+d.getUint8(i), s2=d.getUint32(i+2,true)&0xffffff;
    const cena=hledat.get(epsg*1048576+s2);
    if (cena==null) continue;
    const token=d.getUint8(i+1).toString(16).padStart(2,'0');
    const url=adresa('manifests/'+token+'_EPSG_'+epsg+'_2023_06_30.json');
    zaznamy.push({cena,s2,epsg,url,od:d.getUint32(i+5,true)&0xffffff,n:d.getUint16(i+8,true)});
  }
  return zaznamy.sort((a,b)=>a.cena-b.cena).slice(0,3);
}

async function soubory(origin, skupina, cast) {
  const {s2,epsg,url,od,n,cena}=skupina;
  const bytes=await cast(url,od,n);
  const casti=JSON.parse('['+new TextDecoder().decode(bytes)+']');
  const body=souradnice(origin,epsg), [u,v]=body(0,0);
  const vysledek=[];
  for (const {uris,affineTransform:a,dimensions:d} of casti) {
    if (d.width!==25000 || d.height!==25000 || a.scaleX!==.5 || a.scaleY!==-.5) continue;
    const x0=a.translateX,z0=a.translateY;
    if (!(u>=x0-1380 && u<=x0+13880 && v<=z0+1380 && v>=z0-13880)) continue;
    const jmeno=uris[0].slice(-15);
    if (!/^[\w-]{11}\.tif$/.test(jmeno)) continue;
    const cesta='geotiffs/'+s2.toString(16).padStart(5,'0')+'_2023_06_30/tile_'+jmeno;
    const vzd=Math.max(0,x0-u,u-x0-12500,v-z0,z0-12500-v);
    vysledek.push({url:adresa(cesta),x0,z0,body,cena:vzd+cena*.1});
  }
  return vysledek;
}

// První zmenšenina odpovídající efektivnímu rozlišení je osminová.
// Použijeme výšku i sílu detekce, každá má vlastní bloky DEFLATE.
async function bloky(soubor,cast) {
  const {url,x0,z0,body}=soubor;
  const b=await cast(url,0,63500), d=new DataView(b);
  const u32=i=>d.getUint32(i,true), u16=i=>d.getUint16(i,true);
  if (u32(0)!==0x002a4949 || u32(4)!==8) return [];
  const [u,v]=body(0,0);
  let i=8;
  for (let krok=0;krok<16 && i;krok++) {
    const n=u16(i), tag=new Map();
    if (n>40) return [];
    for (let k=0;k<n;k++) tag.set(u16(i+2+k*12),u32(i+10+k*12));
    if (krok===0) {
      const adresa=tag.get(33922);
      if (tag.get(256)!==25000 || tag.get(257)!==25000 ||
          d.getFloat64(adresa+24,true)!==x0 || d.getFloat64(adresa+32,true)!==z0) return [];
    }
    if (tag.get(256)===3125 && tag.get(257)===3125) {
      if (tag.get(259)!==8 || tag.get(277)!==3 || tag.get(284)!==2 || tag.get(317)!==3 ||
          tag.get(322)!==N || tag.get(323)!==N) return [];
      for (let k=0;k<3;k++) {
        if (u16(tag.get(258)+k*2)!==32 || u16(tag.get(339)+k*2)!==3) return [];
      }
      const seznam=[];
      for (let z=0;z<7;z++) for (let x=0;x<7;x++) {
        const a=x0+x*BLOK, c=z0-z*BLOK;
        const vzdal=Math.hypot(Math.max(0,a-u,u-Math.min(a+BLOK,x0+12500)),
          Math.max(0,v-c,Math.max(c-BLOK,z0-12500)-v));
        if (vzdal>1330) continue;
        const rozsahy=[1,2].map(pas=>{
          const posun=(pas*49+z*7+x)*4;
          return [u32(tag.get(324)+posun),u32(tag.get(325)+posun)];
        });
        if (rozsahy.some(([od,n])=>od<63500 || n<1 || n>1100000)) continue;
        seznam.push({url,body,a,c,rozsahy,cena:vzdal+soubor.cena*.01});
      }
      return seznam;
    }
    i=u32(i+2+n*12);
  }
  return [];
}

// TIFF Predictor 3. Každý řádek obsahuje zvlášť nejvýznamnější bajty
// všech hodnot, pak druhé bajty atd. Rozdíly pokračují i mezi těmito pásy.
export async function poleF32(b) {
  const data=await rozbalBlok(b,N*N*4);
  if (!data) return;
  const hotovo=new Float32Array(N*N), slova=new Uint32Array(hotovo.buffer);
  for (let z=0;z<N;z++) {
    const i=z*N*4;
    for (let j=i+1;j<i+N*4;j++) data[j]+=data[j-1];
    for (let j=0,k=i;j<N;j++,k++) {
      slova[z*N+j]=data[k]<<24 | data[k+N]<<16 | data[k+2*N]<<8 | data[k+3*N];
    }
  }
  return hotovo;
}

async function nactiBlok({url,body,a,c,rozsahy},cast) {
  const [vysky,skore]=await Promise.all(rozsahy.map(async ([od,n])=>poleF32(await cast(url,od,n))));
  if (!vysky || !skore) return;
  return (x,z)=>{
    const [u,v]=body(x,z), i=Math.floor((u-a)/KROK), j=Math.floor((c-v)/KROK);
    if (i<0 || i>=N || j<0 || j>=N) return;
    const k=j*N+i;
    if (skore[k]>=.55 && vysky[k]>=2.2 && vysky[k]<=100) return vysky[k];
  };
}

const splnene = vysledky=>vysledky.flatMap(q=>q.value || []);

// Bloky kolem hráče mají přednost, zbytek výřezu se stahuje až po nich, aby se o linku nedělily.
const PREDNOST=2350000, CELKEM=8600000;
export async function openBuildings(origin,signal) {
  const [lon,lat]=origin;
  if (lat>38 || lat< -57 || lon< -119 || lon>142 || typeof DecompressionStream==='undefined') return;
  let plan=0, bajty=0;
  async function cast(url,od,n) {
    if (signal.aborted || plan+n>CELKEM) throw new Error('Velký výřez Open Buildings');
    plan+=n;
    const {data}=await vyrezSouboru(url,od,n,signal,true);
    bajty+=data.byteLength;
    return data;
  }
  const seznam=await skupiny(origin,signal);
  const tiffy=splnene(await Promise.allSettled(seznam.map(s=>soubory(origin,s,cast))));
  tiffy.sort((a,b)=>a.cena-b.cena);
  const dlazdice=splnene(await Promise.allSettled(tiffy.slice(0,4).map(t=>bloky(t,cast))));
  const vrstvy=[], zbyva=dlazdice.sort((a,b)=>a.cena-b.cena);
  for (const limit of [PREDNOST,CELKEM]) {
    const prace=[];
    for (let i=0;i<zbyva.length && !signal.aborted;) {
      const [v,s]=zbyva[i].rozsahy;
      if (plan+v[1]+s[1]>limit) { i++; continue; }
      prace.push(nactiBlok(zbyva.splice(i,1)[0],cast));
    }
    vrstvy.push(...splnene(await Promise.allSettled(prace)));
  }
  if (!vrstvy.length) return;
  function budova(x,z) {
    for (const vzorek of vrstvy) {
      const v=vzorek(x,z);
      if (v!=null) return v;
    }
  }
  return {budova,bajty};
}
