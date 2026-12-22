// Medián bezoblačných snímků Sentinel-2 za rok 2021. Nezobrazuje
// dnešní stav, jednotlivý pixel zachycuje plochu přibližně 10 × 10 m.
import { metry, omez, vBudove } from './prostor.js?v=1d45c3c0';

export function ramec([lon,lat]) {
  // Zaokrouhlení zabrání odeslání přesného bodu hráče, i při změně zoomu.
  const x = Math.round(lon*250)/250, y = Math.round(lat*250)/250;
  const w = metry(lat), dx = (lon-x)*w, dz = (y-lat)*111320;
  const rozsah = r => [x-r/w, y-r/111320, x+r/w, y+r/111320];
  const [a,b,c,d] = rozsah(1536);
  if (b < -60 || d > 83 || a < -180 || c > 180) return null;
  const format = cisla => cisla.map(n => n.toFixed(5)).join(',');
  // Katalog upřednostňuje snímky uprostřed výřezu. Při shodném středu
  // s družicí často celá série mířila na ulici o dva bloky dál.
  const u=Math.round(lon*1000)/1000, v=Math.round(lat*1000)/1000;
  const r=105/metry(v), s=105/111320;
  return { dx, dz, ulice:format([u-r,v-s,u+r,v+s]), snimek:format([b,a,d,c]) };
}

export async function nacti(url, signal, limit, typ, referrerPolicy='no-referrer') {
  const r = await fetch(url,{signal, credentials:'omit', referrerPolicy, redirect:'error'});
  const mime=r.headers.get('content-type')||'';
  // Některé instance Panoramaxu posílají náhled z objektového úložiště
  // jako binární soubor. Před dekódováním vynutíme signaturu JPEG.
  const binarni=typ==='image/jpeg' && /^(?:application|binary)\/octet-stream(?:;|$)/i.test(mime);
  if (!r.ok || (!mime.startsWith(typ) && !binarni) || +r.headers.get('content-length') > limit) {
    // Na přečtení druhé větve klonované odpovědi nesmíme čekat.
    r.body?.cancel().catch(()=>{});
    throw Object.assign(new Error('Nevhodný snímek.'),{stav:r.status});
  }
  const cteni = r.body.getReader(), dily = [];
  let delka = 0;
  for (;;) {
    const {value,done} = await cteni.read();
    if (done) {
      const soubor=new Blob(dily,{type:typ});
      if(binarni){
        const h=new Uint8Array(await soubor.slice(0,3).arrayBuffer());
        if(h[0]!==255 || h[1]!==216 || h[2]!==255)throw Error('Chybí JPEG.');
      }
      return soubor;
    }
    delka += value.length;
    if (delka>limit) { await cteni.cancel(); throw new Error('Datový limit snímku.'); }
    dily.push(value);
  }
}

export async function rastr(blob, sirka, vyska, puvodni = false, pomer) {
  const obraz = await createImageBitmap(blob);
  try {
    if (puvodni && (obraz.width!==sirka || obraz.height!==vyska)) return;
    if (pomer && Math.abs(obraz.height/obraz.width-pomer)>.08*pomer) return;
    const g = new OffscreenCanvas(sirka,vyska).getContext('2d',{ willReadFrequently:true });
    g.drawImage(obraz,0,0,sirka,vyska);
    return g.getImageData(0,0,sirka,vyska).data;
  } finally { obraz.close(); }
}

export async function druzice(r) {
  if (!r) return;
  const konec = new AbortController(), cas = setTimeout(()=>konec.abort(),3000);
  try {
    const url = 'https://titiler.terrascope.be/wms?service=WMS&request=GetMap&version=1.3.0&layers=esa-worldcover-s2rgbnir-10m-2021-v2_tcc&styles=&format=image/png&width=384&height=384&crs=EPSG:4326&time=2021-01-01&bbox=' + r.snimek;
    const blob = await nacti(url,konec.signal,680000,'image/png');
    const rgba = await rastr(blob,384,384,true);
    if (!rgba) return;
    const x0 = Math.floor(32+r.dx/8), z0 = Math.floor(32+r.dz/8);
    const rgb = new Uint32Array(321*321);
    let ok = 0;
    for (let z=0;z<321;z++) for (let x=0;x<321;x++) {
      const i = 4*((z+z0)*384+x+x0);
      if (rgba[i+3]<192 || rgba[i]+rgba[i+1]+rgba[i+2]<40) continue;
      rgb[z*321+x] = (rgba[i]<<16) + (rgba[i+1]<<8) + rgba[i+2];
      ok++;
    }
    if (ok>80) return rgb;
  } catch { /* Původní povrch atlasu zůstává k dispozici. */ }
  finally { clearTimeout(cas); }
}

const rgb = (r,g,b) => (Math.round(omez(r,0,255))<<16) | (Math.round(omez(g,0,255))<<8) | Math.round(omez(b,0,255));
const svetlo = (r,g,b) => r*.26 + g*.59 + b*.15;

// Jediný pixel může obsahovat komín, stín či kus vozovky. Uvnitř střechy
// vyžadujeme více platných vzorků, bez zeleně. Dvůr není součást střechy.
export function strechaZeSnimku(obraz,d) {
  if (!obraz || d.barvaStrechy!=null || d.sklenik || d.kamen ||
      d.x1-d.x0<10 || d.z1-d.z0<10) return;
  let r=0, g=0, b=0, n=0;
  for (let j=Math.ceil(d.z0/8);j<=d.z1/8;j++) for (let i=Math.ceil(d.x0/8);i<=d.x1/8;i++) {
    if (!vBudove(d,i*8,j*8)) continue;
    const c=obraz[(j+160)*321+i+160], a=c>>16, t=c>>8&255, u=c&255;
    if (!c || t>a*1.08+3 || u>a*1.45+5 || t<40 || t>233 || a>t*2.7) continue;
    r+=a; g+=t; b+=u; n++;
  }
  if (n<2) return;
  const jas=svetlo(r,g,b)/n;
  // Snímek zachycuje i stíny. Osvětlení ve hře se mění s hodinou.
  const posun=(128-jas)*.38;
  return rgb(r/n+posun,g/n+posun,b/n+posun);
}

export function barvaPole(odstin,c,t) {
  const r=c>>16, g=c>>8&255, b=c&255;
  if (!c || (r>235 && g>235 && b>235) || g<20) return odstin;
  // Sníh, stín a mokrá místa mají modrý nádech, barvu půdy neukazují.
  const puda=omez((1.06-b/g)/.1,0,1);
  const vaha=puda*(t===50 || t===102 ? .16 : t===10 || t===95 ? .37 : t===101 ? .28 :
    (t===30 || t===41) ? (g>r*.98 && g>b*1.12 && g<172 ? .47 : .23) : .70);
  const jas = svetlo(r,g,b);
  // Z fyzikálně tmavého družicového snímku ponecháme rozdíly v půdě.
  // U měst neotiskujeme do dlažby tmavé obrysy domů a stíny korun.
  const stin = 43 - .13*jas;
  const slozka=(a,v) => a*(1-vaha)+(v+stin)*vaha;
  return rgb(slozka(odstin>>16,r),slozka(odstin>>8&255,g),slozka(odstin&255,b));
}
