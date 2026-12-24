// WRI a Meta CHMv2, © Meta / Data for Good. Cloudová úprava Taylor
// Geospatial Engine Labs, CC BY 4.0, https://source.coop/tge-labs/meta-chm-v2
// Původní rastr v blízkém okolí, vzdálenější lesy z jeho menšího náhledu.
import { vyrezSouboru } from './vyrezy.js?v=15fba436';
import { rozbalBlok } from './komprese.js?v=15fba436';
import { metry } from './prostor.js?v=15fba436';

const ROOT='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/tge-labs/meta-chm-v2/chm/';
const N=512, S=32768, Z=1024, HLAVICKA=90054;
const MAPA=40075016.68557849, TILE=MAPA/Z;

function quadkey(x,y) {
  let klic='';
  for (let k=9;k>=0;k--) klic+=String(((x>>k)&1)+2*((y>>k)&1));
  return klic;
}

async function pokryti(signal) {
  const url=new URL('../../data/planeta/chm-v2.bin',import.meta.url);
  url.search=new URL(import.meta.url).search;
  const r=await fetch(url,{signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'});
  if (!r.ok || +r.headers.get('content-length')>40000) return;
  return rozbalBlok(await r.arrayBuffer(), 128*1024, 'gzip');
}

// Adresa bloku v celé planetě i v daném souboru. Podél datové hranice
// se vodorovné číslování souborů přetočí, místní metry zůstanou spojité.
export function planCHM([lon,lat], maska, uspora=false) {
  const a=(lon+180)/360*Z, b=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*Z/2;
  const sirka=metry(lat)*360/Z;
  const soubory=new Map(), blizko=uspora ? 1 : 0;
  const daleko= Math.abs(lat)>67 ? 3 : 2;
  for (const uroven of [blizko,daleko]) {
    const n=S/(N<<uroven), rozmer=sirka/n;
    const polomer=uroven===blizko ? Math.min(300,.83*rozmer) : 1300;
    const sloupce=[Math.floor(a*n-polomer/rozmer),Math.floor(a*n+polomer/rozmer)];
    for (let j=Math.floor(b*n-polomer/rozmer);j<=Math.floor(b*n+polomer/rozmer);j++) {
      for (let i=sloupce[0];i<=sloupce[1];i++) {
        const x=(Math.floor(i/n)+Z)%Z, y=Math.floor(j/n);
        if (!(maska[y*128+(x>>3)] & 1<<(x&7))) continue;
        const id=y*Z+x;
        if (!soubory.has(id)) soubory.set(id,{x,y,url:ROOT+quadkey(x,y)+'.tif',radky:new Map()});
        const radky=soubory.get(id).radky, k=uroven*Z*n+j;
        const cena=Math.abs(j+.5-b*n)*rozmer+(uroven===blizko ? -1000 : 0);
        if (!radky.has(k)) radky.set(k,{uroven,j,cena,bloky:[]});
        radky.get(k).bloky.push({i,idx:(j%n)*n+((i%n+n)%n)});
      }
    }
  }
  return {soubory:[...soubory.values()],blizko,daleko, a,b,sirka};
}

// Každá úroveň má pásmo výšek v metrech a jednobitovou masku. Ověříme
// velikosti, geometrii Web Mercatoru i formát komprese podle IFD v TIFF.
function adresar(buffer,x,y) {
  const d=new DataView(buffer);
  const u32=i=>d.getUint32(i,true), u16=i=>d.getUint16(i,true);
  if (u32(0)!==0x002a4949) throw new Error('Nevhodný soubor CHMv2');
  const vrstvy=new Map();
  let i=u32(4);
  for (let k=0;k<16 && i && i<buffer.byteLength;k++) {
    const tag=new Map(), pocet=u16(i);
    if (pocet>40) break;
    for (let j=0;j<pocet;j++) tag.set(u16(i+2+j*12),u32(i+10+j*12));
    if (k===0) {
      const t=tag.get(33922);
      if (tag.get(256)!==S || !(Math.abs(d.getFloat64(tag.get(33550),true)-TILE/S)<1e-8 &&
          Math.abs(d.getFloat64(t+24,true)-(x-512)*TILE)<.01 &&
          Math.abs(d.getFloat64(t+32,true)-(512-y)*TILE)<.01)) throw new Error('Posunuté dlaždice CHMv2');
    }
    const sirka=tag.get(256), bits=tag.get(258);
    if (sirka===tag.get(257) && [1,8].includes(bits) && tag.get(259)===8 && tag.get(277)===1 &&
        tag.get(317)===1 && tag.get(322)===N && tag.get(323)===N) {
      vrstvy.set(sirka+'-'+bits,tag);
    }
    i=u32(i+2+pocet*12);
  }
  return (uroven,idx,bits)=>{
    const t=vrstvy.get((S>>uroven)+'-'+bits);
    if (!t) throw new Error('Chybí úroveň CHMv2');
    const od=u32(t.get(324)+idx*4), n=u32(t.get(325)+idx*4);
    if (od<HLAVICKA || n<1 || n>N*N*bits/8+4096) throw new Error('Chybná pozice bloku CHMv2');
    return [od,od+n];
  };
}

async function hlavicka({url,radky,x,y},signal) {
  const {data,etag}=await vyrezSouboru(url,0,HLAVICKA,signal,true);
  const pozice=adresar(data,x,y);
  const plan=[];
  for (const {uroven,j,cena,bloky} of radky.values()) {
    const blokyRadku=bloky.map(({i,idx})=>({
      i,j,uroven,h:pozice(uroven,idx,8),m:pozice(uroven,idx,1),
    }));
    // V COG jsou masky mezi odpovídajícími výškovými bloky.
    const od=blokyRadku[0].h[0], n=blokyRadku.at(-1).m[1]-od;
    if (n>0 && n<=1300000) plan.push({url,od,n,cena,blokyRadku,etag});
  }
  return plan;
}

async function ctiRadek({url,od,n,blokyRadku,etag},signal,cil) {
  const vysledek=await vyrezSouboru(url,od,n,signal,true);
  if (vysledek.etag!==etag) return 0;
  const rozbal=([a,b],v)=>a>=od && b<=od+n ?
    rozbalBlok(new Uint8Array(vysledek.data,a-od,b-a),v) : undefined;
  for (const {i,j,uroven,h,m} of blokyRadku) {
    const [vysky,maska]=await Promise.all([rozbal(h,N*N),rozbal(m,N*N/8)]);
    if (!vysky || !maska || !maska.some(Boolean)) continue;
    let pocet=0;
    for (let k=0;k<vysky.length;k++) {
      if (!(maska[k>>3] & (128>>(k&7))) || vysky[k]>100) vysky[k]=255;
      else if (vysky[k]>2) pocet++;
    }
    cil.set(uroven*1e10+j*1e5+i,{vysky,pocet});
  }
  return n;
}

function vzorkovac({a,b,sirka,blizko,daleko},bloky) {
  const k=1/sirka;
  function bod(u,v,l,les,podrost) {
    const n=S>>l;
    const i=Math.floor(u*n), j=Math.floor(v*n);
    const blok=bloky.get(l*1e10+Math.floor(j/N)*1e5+Math.floor(i/N));
    if (!blok) return;
    const p=(j&511)*512+(i&511);
    const h=blok.vysky[p];
    if (h===255) return;
    if (podrost) return h;
    // Nulový blok může také značit neznámou výšku. V takovém případě
    // zachováme mapové lesy. Nízké křoví nevyroste v dospělé stromy.
    if (h<3) return les && (!blok.pocet || h>0) ? undefined : 0;
    return h;
  }
  const koruna=(x,z,les=false,podrost=false)=>{
    const u=a+x*k, v=b+z*k;
    return bod(u,v,blizko,les,podrost) ?? bod(u,v,daleko,les,podrost);
  };
  // Nízkou zeleň po metru zná jen podrobná úroveň, hrubší náhled ji průměruje.
  koruna.ker=(x,z)=>bod(a+x*k,b+z*k,blizko,false,true);
  return koruna;
}

export async function chm(origin,signal,uspora=false) {
  if (!globalThis.DecompressionStream || Math.abs(origin[1])>=84) return;
  const maska=await pokryti(signal);
  if (!maska) return;
  const plan=planCHM(origin,maska,uspora);
  if (!plan.soubory.length) return;
  const casti=await Promise.allSettled(plan.soubory.map(s=>hlavicka(s,signal)));
  const radky=casti.flatMap(v=>v.value || []).sort((a,b)=>a.cena-b.cena);
  const prace=[], bloky=new Map();
  let suma=plan.soubory.length*HLAVICKA;
  // Přes svislou hranu COG potřebují stejné řádky dva dílčí přenosy.
  // Přidáme prostor pro tři rozdělené řádky bez zvýšení objemu dat.
  const maximum=uspora ? 4 : new Set(plan.soubory.map(s=>s.x)).size>1 ? 10 : 7;
  for (const r of radky) {
    if (suma+r.n>(uspora ? 900000 : 2048000)) continue;
    suma+=r.n;
    prace.push(ctiRadek(r,signal,bloky));
    if (prace.length>=maximum) break;
  }
  const hotovo=await Promise.allSettled(prace);
  if (!bloky.size) return;
  const bajty=plan.soubory.length*HLAVICKA+hotovo.reduce((n,r)=>n+(r.value||0),0);
  const koruna=vzorkovac(plan,bloky);
  // Při výpadku krajní řádky, neúplné masce nebo chybějícím sousedním
  // souboru nadále chceme i hrubší vrstvu GLAD. Testujeme i hrany scény.
  let plnaCHM=true;
  for (let z=-1280;z<=1280 && plnaCHM;z+=16) for (let x=-1280;x<=1280;x+=16) {
    if (koruna(x,z)==null) { plnaCHM=false; break; }
  }
  return {koruna, plnaCHM, bajty};
}
