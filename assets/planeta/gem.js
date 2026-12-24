// GEM-15 v1.1.0, Google, CC BY 4.0. This dataset is produced by Google.
// Experimentální model povrchu bez vegetace a budov, výšky nad EGM2008.
// Převod z místního UTM a interpolace do herního výřezu v metrech.
import { vyrezSouboru } from './vyrezy.js?v=8977c18a';
import { rozbalBlok } from './komprese.js?v=8977c18a';
import { souradnice } from './open-buildings.js?v=8977c18a';

const ROOT='https://storage.googleapis.com/download/storage/v1/b/climate-and-sustainability/o/';
const N=512, KROK=15, HLAVICKA=16384;
const znamenko=n=>n<0 ? 'm'+(-n) : 'p'+n;

export function cestaGEM(x,y) {
  const skupina=znamenko(Math.floor(y/10)*10)+'_'+znamenko(Math.floor(x/10)*10);
  const bunka=('w'+x+'s'+y).replaceAll('-','m');
  return ROOT+encodeURIComponent('gem-15_v1.1.0/'+skupina+'/'+bunka+'/dtm/zall/mosaic.tif')+'?alt=media';
}

// Pouze nativní pásmo 15 m. BigTIFF ukládá pozice i počty prvků v 64 bitech.
function hlavicka(buffer) {
  const d=new DataView(buffer);
  const u64=i=>Number(d.getBigUint64(i,true)), tag=new Map();
  if (d.getUint32(0,true)!==0x002b4949 || d.getUint32(4,true)!==8 || u64(8)!==200) return;
  const n=u64(200);
  if (n>32) return;
  for (let k=0;k<n;k++) {
    const i=208+20*k;
    tag.set(d.getUint16(i,true),u64(i+12));
  }
  const sirka=tag.get(256)/N, delka=tag.get(257)/N;
  if (!Number.isInteger(sirka) || !Number.isInteger(delka) || sirka>32 || delka>32 ||
      tag.get(258)!==32 || tag.get(259)!==8 || tag.get(277)!==1 || tag.get(317)!==1 ||
      tag.get(322)!==N || tag.get(323)!==N || tag.get(339)!==3 ||
      d.getFloat64(tag.get(33550),true)!==KROK || d.getFloat64(tag.get(33550)+8,true)!==KROK) return;
  const x0=d.getFloat64(tag.get(33922)+24,true), y0=d.getFloat64(tag.get(33922)+32,true);
  return {x0,y0,sirka,delka,od:k=>u64(tag.get(324)+k*8),n:k=>d.getUint32(tag.get(325)+k*4,true)};
}

export async function gem15(origin,signal) {
  if (!globalThis.DecompressionStream || origin[1]< -61 || origin[1]>=84) return;
  const x=Math.floor(origin[0]), y=Math.floor(origin[1]);
  const index=new URL('../../data/planeta/gem-15-v1.1.bin',import.meta.url);
  index.search=new URL(import.meta.url).search;
  const r=await fetch(index,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if (!r.ok || Number(r.headers.get('content-length'))>20000) return;
  const mapa=await rozbalBlok(await r.arrayBuffer(),360*180,'gzip');
  const zona=mapa?.[x+180+(y+90)*360];
  if (!zona) return;
  const url=cestaGEM(x,y);
  const {data,etag}=await vyrezSouboru(url,0,HLAVICKA,signal,true);
  const f=hlavicka(data);
  if (!f) return;
  const prevod=souradnice(origin,32600+zona);
  const [u,v]=prevod(0,0);
  const cx=(u-f.x0)/(N*KROK), cy=(f.y0-v)/(N*KROK);
  const plan=[], bloky=new Map();
  // Zóna se může proti zeměpisnému severu stáčet, proto rezerva u rohů.
  for (let j=Math.floor(cy-.19);j<=cy+.19;j++) for (let i=Math.floor(cx-.19);i<=cx+.19;i++) {
    if (i<0 || i>=f.sirka || j<0 || j>=f.delka) continue;
    const k=j*f.sirka+i;
    plan.push({k,cena:Math.hypot(i+.5-cx,j+.5-cy)});
  }
  let bajty=HLAVICKA, rezervace=bajty;
  const prace=[];
  for (const {k} of plan.sort((a,b)=>a.cena-b.cena)) {
    const od=f.od(k), n=f.n(k);
    if (od<HLAVICKA || !n || n>1055000 || n+rezervace>1950000) continue;
    rezervace+=n;
    prace.push((async ()=>{
      const q=await vyrezSouboru(url,od,n,signal,true);
      if (q.etag!==etag) return;
      const b=await rozbalBlok(q.data,N*N*4);
      if (b) { bloky.set(k,new DataView(b.buffer)); bajty+=n; }
    })());
  }
  await Promise.allSettled(prace);
  if (!bloky.size) return;
  function h(i,j) {
    if (i<0 || j<0 || i>=f.sirka*N || j>=f.delka*N) return NaN;
    const blok=bloky.get(Math.floor(i/N)+f.sirka*Math.floor(j/N));
    return blok?.getFloat32(((j%N)*N+i%N)*4,true);
  }
  function teren(x,z) {
    const [u,v]=prevod(x,z);
    const a=(u-f.x0)/KROK-.5, b=(f.y0-v)/KROK-.5;
    const i=Math.floor(a), j=Math.floor(b);
    const A=h(i,j), B=h(i+1,j), C=h(i,j+1), D=h(i+1,j+1);
    const vyska=(A+(B-A)*(a-i))*(1-b+j)+(C+(D-C)*(a-i))*(b-j);
    // Maska vod a sněhu v původních datech má hodnotu NaN.
    if (vyska>=-475 && vyska<9000) return vyska;
  }
  return {teren,bajty,gem:true};
}
